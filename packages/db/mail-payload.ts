import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function readMailKey(env: NodeJS.ProcessEnv = process.env): Buffer {
  const encoded = env.MAIL_PAYLOAD_KEY;
  if (!encoded || !/^[0-9a-f]{64}$/i.test(encoded)) {
    throw new Error("MAIL_PAYLOAD_KEY must be a 32-byte hexadecimal key");
  }
  return Buffer.from(encoded, "hex");
}

export function sealMailToken(key: Buffer, jobId: string, token: string): Buffer {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(jobId, "utf8"));
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]);
}

export function openMailToken(key: Buffer, jobId: string, payload: Buffer): string {
  if (payload.length < 29) throw new Error("Invalid encrypted mail payload");
  const decipher = createDecipheriv("aes-256-gcm", key, payload.subarray(0, 12));
  decipher.setAAD(Buffer.from(jobId, "utf8"));
  decipher.setAuthTag(payload.subarray(12, 28));
  return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8");
}
