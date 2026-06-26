require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const migrationsDir = path.join(
  __dirname,
  "../src/shared/db/migrations"
);

async function migrate() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`Running migration: ${file}`);
      await pool.query(sql);
    }

    console.log("Migrations complete.");
  } finally {
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err.message);
  if (err.message.includes('role "ecomm" does not exist')) {
    console.error(
      "Hint: local Postgres may be using port 5432. Use Docker on port 5433 (see docker-compose.yml) or update DATABASE_URL."
    );
  }
  process.exit(1);
});
