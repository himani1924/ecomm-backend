require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const { Pool } = require("pg");
const { hashPassword } = require("../src/shared/auth/password");

async function seed() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "admin123456";

  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    const passwordHash = hashPassword(password);

    const result = await pool.query(
      `INSERT INTO users (email, role, provider, provider_id, password_hash)
       VALUES ($1, 'ADMIN', 'local', $1, $2)
       ON CONFLICT (email)
       DO UPDATE SET
         role = 'ADMIN',
         provider = 'local',
         provider_id = EXCLUDED.provider_id,
         password_hash = EXCLUDED.password_hash,
         updated_at = NOW()
       RETURNING id, email, role`,
      [email, passwordHash]
    );

    const user = result.rows[0];
    console.log(`Admin user seeded: id=${user.id} email=${user.email} role=${user.role}`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
