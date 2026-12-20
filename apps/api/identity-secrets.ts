import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const parameters = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const version = "scrypt-32768-8-3";

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, parameters, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || Buffer.byteLength(password) > 512) {
    throw new RangeError("Password must contain at least 12 characters and at most 512 bytes");
  }
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return [version, salt.toString("hex"), key.toString("hex")].join("$");
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, salt, hash, extra] = encoded.split("$");
  if (algorithm !== version || !/^[0-9a-f]{32}$/.test(salt) ||
      !/^[0-9a-f]{128}$/.test(hash) || extra !== undefined || Buffer.byteLength(password) > 512) {
    return false;
  }
  const key = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(key, Buffer.from(hash, "hex"));
}

export function digestToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function issueToken(): { token: string; digest: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, digest: digestToken(token) };
}
