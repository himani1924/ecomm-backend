const { pool } = require("../../shared/db/pool");

const PRODUCT_COLUMNS = `id, name, description, price, category,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

async function findAll({ page, limit, search }) {
  const offset = (page - 1) * limit;
  const params = [];
  let whereClause = "";

  if (search) {
    params.push(`%${search}%`);
    whereClause = `WHERE name ILIKE $1 OR description ILIKE $1 OR category ILIKE $1`;
  }

  const countQuery = `SELECT COUNT(*)::int AS total FROM products ${whereClause}`;
  const countResult = await pool.query(countQuery, params);
  const total = countResult.rows[0].total;

  const listParams = [...params, limit, offset];
  const limitIndex = params.length + 1;
  const offsetIndex = params.length + 2;

  const listQuery = `
    SELECT ${PRODUCT_COLUMNS}
    FROM products
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${limitIndex} OFFSET $${offsetIndex}
  `;

  const listResult = await pool.query(listQuery, listParams);

  return {
    items: listResult.rows,
    total,
  };
}

async function findById(id) {
  const result = await pool.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function findByIds(ids) {
  if (ids.length === 0) {
    return [];
  }

  const result = await pool.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ANY($1::int[])`,
    [ids]
  );
  return result.rows;
}

async function create({ name, description, price, category }) {
  const result = await pool.query(
    `INSERT INTO products (name, description, price, category)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PRODUCT_COLUMNS}`,
    [name, description || null, price, category || null]
  );
  return result.rows[0];
}

async function update(id, { name, description, price, category }) {
  const result = await pool.query(
    `UPDATE products
     SET name = $2,
         description = $3,
         price = $4,
         category = $5,
         updated_at = NOW()
     WHERE id = $1
     RETURNING ${PRODUCT_COLUMNS}`,
    [id, name, description || null, price, category || null]
  );
  return result.rows[0] || null;
}

async function remove(id) {
  const result = await pool.query(
    `DELETE FROM products WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  findAll,
  findById,
  findByIds,
  create,
  update,
  remove,
};
