const { pool } = require("../../shared/db/pool");

async function findById(id) {
  const result = await pool.query(
    `SELECT id, email, role, provider, provider_id AS "providerId",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function upsertByProvider({ provider, providerId, email, role }) {
  const result = await pool.query(
    `INSERT INTO users (email, role, provider, provider_id)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (provider, provider_id)
     DO UPDATE SET
       email = EXCLUDED.email,
       role = EXCLUDED.role,
       updated_at = NOW()
     RETURNING id, email, role, provider, provider_id AS "providerId",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [email, role, provider, providerId]
  );
  return result.rows[0];
}

module.exports = { findById, upsertByProvider };
