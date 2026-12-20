import { Pool } from "pg";
import { hashPassword } from "./identity-secrets.ts";

const { DATABASE_URL, ATLAS_STAFF_EMAIL, ATLAS_STAFF_PASSWORD, ATLAS_STAFF_ROLE } = process.env;
const email = ATLAS_STAFF_EMAIL?.trim().toLowerCase() ?? "";
if (!DATABASE_URL || !ATLAS_STAFF_PASSWORD ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    (ATLAS_STAFF_ROLE !== "editor" && ATLAS_STAFF_ROLE !== "reviewer" && ATLAS_STAFF_ROLE !== "admin")) {
  throw new Error("Set DATABASE_URL, ATLAS_STAFF_EMAIL, ATLAS_STAFF_PASSWORD and a valid ATLAS_STAFF_ROLE");
}

const pool = new Pool({ connectionString: DATABASE_URL });
try {
  const result = await pool.query(`
    INSERT INTO atlas_user(email,password_hash,role,verified_at)
    VALUES ($1,$2,$3,now()) ON CONFLICT (email) DO NOTHING
  `, [email, await hashPassword(ATLAS_STAFF_PASSWORD), ATLAS_STAFF_ROLE]);
  if (result.rowCount !== 1) throw new Error("A matching account already exists");
  console.log("Staff account provisioned.");
} finally {
  await pool.end();
}
