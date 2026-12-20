import assert from "node:assert/strict";
import { test } from "node:test";
import { digestToken, hashPassword, issueToken, verifyPassword } from "./identity-secrets.ts";

test("hashes credentials with an independent salt and verifies without storing the password", async () => {
  const password = "integration test passphrase";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(first.includes(password), false);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("different passphrase", first), false);
  assert.equal(await verifyPassword(password, first + "$invalid"), false);
  await assert.rejects(hashPassword("short"), RangeError);
});

test("issues independent 256-bit tokens with deterministic storage digests", () => {
  const a = issueToken();
  const b = issueToken();
  assert.equal(Buffer.from(a.token, "base64url").length, 32);
  assert.notEqual(a.token, b.token);
  assert.notEqual(a.token, a.digest);
  assert.equal(digestToken(a.token), a.digest);
});
