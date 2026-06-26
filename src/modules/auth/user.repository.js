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

async function findByEmail(email) {
  const result = await pool.query(
    `SELECT id, email, role, provider, provider_id AS "providerId",
            password_hash AS "passwordHash",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM users
     WHERE email = $1`,
    [email.toLowerCase()]
  );
  return result.rows[0] || null;
}

async function findLocalByEmail(email) {
  const result = await pool.query(
    `SELECT id, email, role, provider, provider_id AS "providerId",
            password_hash AS "passwordHash",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM users
     WHERE email = $1 AND provider = 'local'`,
    [email.toLowerCase()]
  );
  return result.rows[0] || null;
}

async function createLocalUser({ email, passwordHash, role }) {
  const normalizedEmail = email.toLowerCase();
  const result = await pool.query(
    `INSERT INTO users (email, role, provider, provider_id, password_hash)
     VALUES ($1, $2, 'local', $1, $3)
     RETURNING id, email, role, provider, provider_id AS "providerId",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [normalizedEmail, role, passwordHash]
  );
  return result.rows[0];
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

module.exports = {
  findById,
  findByEmail,
  findLocalByEmail,
  createLocalUser,
  upsertByProvider,
};
