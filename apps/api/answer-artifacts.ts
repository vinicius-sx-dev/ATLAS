import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Pool } from "pg";

const execute = promisify(execFile);
type ImageType = "image/png" | "image/jpeg" | "image/webp";
export type ArtifactType = ImageType | "application/pdf";

export function identifyArtifact(bytes: Buffer): ArtifactType {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  throw new RangeError("UNSUPPORTED_ANSWER_FILE");
}

export async function saveArtifact(pool: Pool, user: string, bytes: Buffer, declared: string) {
  if (!bytes.length || bytes.length > 8_388_608) throw new RangeError("ANSWER_FILE_SIZE");
  const mime = identifyArtifact(bytes);
  if (mime !== declared) throw new RangeError("ANSWER_FILE_MISMATCH");
  if (mime !== "application/pdf" && bytes.length > 4_000_000) throw new RangeError("ANSWER_FILE_SIZE");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const { rows: [file] } = await pool.query<{id:string;mime:ArtifactType}>(`
    INSERT INTO private_answer_artifact(owner_id,sha256,mime,payload) VALUES ($1,$2,$3,$4)
    ON CONFLICT(owner_id,sha256) DO UPDATE SET sha256 = excluded.sha256 RETURNING id,mime
  `, [user,sha256,mime,bytes]);
  return file;
}

export async function rasterizeArtifact(mime: ArtifactType, bytes: Buffer): Promise<{mime:ImageType;bytes:Buffer}[]> {
  if (mime !== "application/pdf") return [{ mime, bytes }];
  const dir = await mkdtemp(join(tmpdir(), "atlas-answer-"));
  const input = join(dir, "document.pdf");
  try {
    await writeFile(input, bytes, { mode: 0o600 });
    const settings = { timeout: 8000, maxBuffer: 128 * 1024, env: { PATH: process.env.PATH, LC_ALL: "C" } };
    const { stdout } = await execute("pdfinfo", [input], settings);
    const pageCount = Number(/^Pages:\s+(\d+)\s*$/m.exec(stdout)?.[1]);
    if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 8) throw new RangeError("ANSWER_PDF_PAGE_LIMIT");
    const prefix = join(dir, "page");
    await execute("pdftoppm", ["-f", "1", "-l", String(pageCount), "-scale-to", "1350", "-jpeg", input, prefix], settings);
    const images: {mime:ImageType;bytes:Buffer}[] = [];
    for (let page = 1; page <= pageCount; page++) {
      const file = prefix + "-" + page + ".jpg";
      if ((await stat(file)).size > 4_000_000) throw new RangeError("ANSWER_PDF_PAGE_SIZE");
      images.push({ mime: "image/jpeg", bytes: await readFile(file) });
    }
    return images;
  } catch (error) {
    if (error instanceof RangeError) throw error;
    throw new RangeError("ANSWER_PDF_UNREADABLE");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
