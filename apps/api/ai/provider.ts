import { setTimeout } from "node:timers/promises";

type JsonRecord = Record<string, unknown>;
type Input = JsonRecord[];
type Tool = { type: "function"; name: string; description: string; parameters: JsonRecord; strict: true };
type ToolCall = { id: string; name: string; arguments: JsonRecord };
type ModelResult = { text: string; calls: ToolCall[] };
type Decoder<T> = { name: string; schema: JsonRecord; parse(value: unknown): T };

export interface ChatProvider {
  chat(input: Input, tools?: Tool[]): Promise<ModelResult>;
}
export interface VisionProvider {
  vision<T>(prompt: string, images: { mime: "image/png" | "image/jpeg" | "image/webp"; bytes: Buffer }[], decoder: Decoder<T>): Promise<T>;
}
export interface EmbeddingProvider {
  embed(inputs: string[]): Promise<number[][]>;
}
export interface StructuredOutputProvider {
  structured<T>(input: Input, decoder: Decoder<T>): Promise<T>;
}

export class ProviderError extends Error {}
class RetryableProviderError extends ProviderError {}

function object(value: unknown): JsonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ProviderError("Invalid provider object");
  return value as JsonRecord;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new ProviderError("Invalid provider list");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length > 250_000) throw new ProviderError("Invalid provider text");
  return value;
}

function numberEnv(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) throw new ProviderError("Invalid AI limits");
  return parsed;
}

async function parseResponse(response: Response): Promise<JsonRecord> {
  if (!response.body || !/^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type") ?? "")) {
    throw new ProviderError("Invalid provider media type");
  }
  const chunks: Buffer[] = [];
  let total = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      total += chunk.value.length;
      if (total > 2_000_000) throw new ProviderError("Provider response exceeds size limit");
      chunks.push(Buffer.from(chunk.value));
    }
    return object(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function parseModel(response: JsonRecord): ModelResult {
  if (response.status !== "completed") throw new ProviderError("Provider response incomplete");
  const output: string[] = [];
  const calls: ToolCall[] = [];
  for (const item of list(response.output).map(object)) {
    if (item.type === "function_call") {
      calls.push({ id: text(item.call_id), name: text(item.name), arguments: object(JSON.parse(text(item.arguments))) });
    } else if (item.type === "message") {
      for (const part of list(item.content).map(object)) {
        if (part.type === "refusal") throw new ProviderError("Provider refused request");
        if (part.type === "output_text") output.push(text(part.text));
      }
    }
  }
  if (!output.length && !calls.length) throw new ProviderError("Provider produced no result");
  return { text: output.join("\n"), calls };
}

export function createAiProvider(env: NodeJS.ProcessEnv = process.env):
  (ChatProvider & VisionProvider & EmbeddingProvider & StructuredOutputProvider) | null {
  if (env.AI_ENABLED === "false" || env.AI_ENABLED === undefined) return null;
  if (env.AI_ENABLED !== "true" || env.AI_PROVIDER !== "openai-compatible" || !env.AI_BASE_URL || !env.AI_API_KEY ||
      !env.AI_CHAT_MODEL || !env.AI_VISION_MODEL || !env.AI_EMBEDDING_MODEL) {
    throw new ProviderError("Incomplete AI configuration");
  }
  const endpoint = new URL(env.AI_BASE_URL);
  const harness = ["localhost", "127.0.0.1", "[::1]", "ai-harness"].includes(endpoint.hostname);
  const production = env.NODE_ENV === "production";
  if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
      (endpoint.protocol !== "https:" && (endpoint.protocol !== "http:" || !harness || production)) ||
      (production && (harness || /^test(?:-|$)/i.test(env.AI_API_KEY)))) {
    throw new ProviderError("Invalid AI endpoint configuration");
  }
  endpoint.pathname = endpoint.pathname.replace(/\/?$/, "/");
  const timeout = numberEnv(env.AI_TIMEOUT_MS, 30_000, 50, 120_000);
  const retries = numberEnv(env.AI_MAX_RETRIES, 2, 0, 3);
  const tokens = numberEnv(env.AI_MAX_OUTPUT_TOKENS, 2048, 32, 16_384);
  const authorization = `Bearer ${env.AI_API_KEY}`;
  let consecutiveFailures = 0;
  let circuitUntil = 0;

  async function call<T>(path: string, body: JsonRecord, decode: (value: JsonRecord) => T): Promise<T> {
    if (Date.now() < circuitUntil) throw new ProviderError("Provider temporarily unavailable");
    const encoded = JSON.stringify(body);
    if (Buffer.byteLength(encoded) > 16_000_000) throw new ProviderError("Provider request exceeds size limit");
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(new URL(path, endpoint), {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(timeout),
          headers: { authorization, "content-type": "application/json" }, body: encoded,
        });
        if (!response.ok) {
          await response.body?.cancel();
          if (response.status === 429 || response.status >= 500) throw new RetryableProviderError("Provider temporarily unavailable");
          throw new ProviderError("Provider rejected request");
        }
        const payload = await parseResponse(response);
        let result: T;
        try {
          result = decode(payload);
        } catch {
          throw new ProviderError("Provider response rejected by schema");
        }
        consecutiveFailures = 0;
        return result;
      } catch (error) {
        if (error instanceof ProviderError && !(error instanceof RetryableProviderError)) throw error;
        if (!(error instanceof RetryableProviderError || error instanceof TypeError ||
              (error instanceof DOMException && error.name === "TimeoutError"))) {
          throw new ProviderError("Invalid provider response");
        }
        if (attempt < retries) await setTimeout(100 * 2 ** attempt);
      }
    }
    if (++consecutiveFailures >= 3) {
      circuitUntil = Date.now() + 30_000;
      consecutiveFailures = 0;
    }
    throw new ProviderError("Provider temporarily unavailable");
  }

  function respond<T>(model: string | undefined, input: Input, extra: JsonRecord, decode: (result: ModelResult) => T) {
    return call("responses", { model, input, store: false, max_output_tokens: tokens, ...extra }, (value) => decode(parseModel(value)));
  }

  function structured<T>(model: string | undefined, input: Input, decoder: Decoder<T>): Promise<T> {
    return respond(model, input, {
      text: { format: { type: "json_schema", name: decoder.name, schema: decoder.schema, strict: true } },
    }, (result) => {
      if (result.calls.length) throw new ProviderError("Unexpected tool output");
      return decoder.parse(JSON.parse(result.text));
    });
  }

  return {
    chat: (input, tools = []) => respond(env.AI_CHAT_MODEL, input, { tools, parallel_tool_calls: false }, (result) => result),
    structured: (input, decoder) => structured(env.AI_CHAT_MODEL, input, decoder),
    vision: (prompt, images, decoder) => {
      if (!images.length || images.length > 8 || images.some(({ bytes }) => !bytes.length || bytes.length > 4_000_000)) {
        throw new ProviderError("Invalid image payload");
      }
      return structured(env.AI_VISION_MODEL, [{
        role: "user", content: [{ type: "input_text", text: prompt }, ...images.map(({ mime, bytes }) => ({
          type: "input_image", image_url: `data:${mime};base64,${bytes.toString("base64")}`, detail: "high",
        }))],
      }], decoder);
    },
    embed: (inputs) => {
      if (!inputs.length || inputs.length > 32 || inputs.some((value) => !value.trim() || value.length > 20_000)) {
        throw new ProviderError("Invalid embedding input");
      }
      return call("embeddings", { model: env.AI_EMBEDDING_MODEL, input: inputs, encoding_format: "float" }, (response) => {
        const rows = list(response.data).map(object);
        const vectors = rows.map((row, index) => {
          const vector = list(row.embedding);
          if (row.index !== index || !vector.length || vector.length > 8192 ||
              !vector.every((value) => typeof value === "number" && Number.isFinite(value))) {
            throw new ProviderError("Invalid embedding vector");
          }
          return vector as number[];
        });
        if (vectors.length !== inputs.length || vectors.some((vector) => vector.length !== vectors[0]?.length)) {
          throw new ProviderError("Invalid embedding dimensions");
        }
        return vectors;
      });
    },
  };
}
