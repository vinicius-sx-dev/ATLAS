import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createAiProvider, ProviderError } from "./provider.ts";

test("real HTTP harness exercises vision, embedding, tool calls and bounded retry", async () => {
  let responses = 0;
  const requests: { path: string; auth: string | undefined; body: Record<string, unknown> }[] = [];
  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    requests.push({ path: request.url ?? "", auth: request.headers.authorization, body });
    response.setHeader("content-type", "application/json");
    if (request.url === "/v1/embeddings") {
      response.end(JSON.stringify({ data: [{ index: 0, embedding: [0.1, -0.2] }] }));
    } else if (++responses === 1) {
      response.writeHead(429).end("{}");
    } else if (body.model === "vision-fixture") {
      response.end(JSON.stringify({
        status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: '{"needsConfirmation":true}' }] }],
      }));
    } else if (responses === 3) {
      response.end(JSON.stringify({
        status: "completed", output: [{ type: "function_call", call_id: "fixture-1", name: "study_hours", arguments: "{}" }],
      }));
    } else {
      response.end(JSON.stringify({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] }));
    }
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const provider = createAiProvider({
      NODE_ENV: "test", AI_ENABLED: "true", AI_PROVIDER: "openai-compatible",
      AI_BASE_URL: `http://127.0.0.1:${address.port}/v1`, AI_API_KEY: "test-harness",
      AI_CHAT_MODEL: "chat-fixture", AI_VISION_MODEL: "vision-fixture", AI_EMBEDDING_MODEL: "embedding-fixture",
      AI_MAX_RETRIES: "1",
    });
    assert.ok(provider);
    assert.equal(await provider.vision("Read image", [{
      mime: "image/png",
      bytes: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lYQAAAAASUVORK5CYII=", "base64"),
    }], {
      name: "transcription", schema: {
        type: "object", properties: { needsConfirmation: { type: "boolean" } },
        required: ["needsConfirmation"], additionalProperties: false,
      },
      parse(value) {
        assert.deepEqual(value, { needsConfirmation: true });
        return true;
      },
    }), true);
    assert.deepEqual(await provider.chat([{ role: "user", content: "Study hours" }], [{
      type: "function", name: "study_hours", description: "Returns persisted study time",
      parameters: { type: "object", properties: {}, additionalProperties: false }, strict: true,
    }]), { text: "", calls: [{ id: "fixture-1", name: "study_hours", arguments: {} }] });
    assert.deepEqual(await provider.embed(["integration fixture"]), [[0.1, -0.2]]);
    await assert.rejects(provider.chat([{ role: "user", content: "other request" }]), ProviderError);
    assert.equal(requests.length, 5);
    assert.ok(requests.every(({ auth }) => auth === "Bearer test-harness"));
    assert.match(JSON.stringify(requests[1].body), /data:image\/png;base64,/);
    assert.ok(requests.filter(({ path }) => path === "/v1/responses").every(({ body }) => body.store === false));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("disabled integration and rejected production HTTP configuration", () => {
  assert.equal(createAiProvider({ AI_ENABLED: "false" }), null);
  assert.throws(() => createAiProvider({
    NODE_ENV: "production", AI_ENABLED: "true", AI_PROVIDER: "openai-compatible",
    AI_BASE_URL: "http://127.0.0.1:1234/v1", AI_API_KEY: "test-harness",
    AI_CHAT_MODEL: "chat", AI_VISION_MODEL: "vision", AI_EMBEDDING_MODEL: "embed",
  }), ProviderError);
});
