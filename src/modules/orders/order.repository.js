const { pool } = require("../../shared/db/pool");

const ORDER_RETURNING = `id, user_id AS "userId", status, total,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

const ORDER_COLUMNS = `o.id, o.user_id AS "userId", o.status, o.total,
  o.created_at AS "createdAt", o.updated_at AS "updatedAt"`;

const ITEM_COLUMNS = `oi.id, oi.product_id AS "productId", p.name AS "productName",
  oi.quantity, oi.unit_price AS "unitPrice"`;

async function fetchItemsForOrders(orderIds) {
  if (orderIds.length === 0) {
    return new Map();
  }

  const result = await pool.query(
    `SELECT oi.order_id AS "orderId", ${ITEM_COLUMNS}
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ANY($1::int[])
     ORDER BY oi.id`,
    [orderIds]
  );

  const itemsByOrder = new Map();
  for (const row of result.rows) {
    const { orderId, ...item } = row;
    if (!itemsByOrder.has(orderId)) {
      itemsByOrder.set(orderId, []);
    }
    itemsByOrder.get(orderId).push(item);
  }

  return itemsByOrder;
}

async function findById(id) {
  const orderResult = await pool.query(
    `SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.id = $1`,
    [id]
  );

  if (orderResult.rows.length === 0) {
    return null;
  }

  const order = orderResult.rows[0];
  const itemsByOrder = await fetchItemsForOrders([order.id]);

  return {
    order,
    items: itemsByOrder.get(order.id) || [],
  };
}

async function findByUserId(userId, { page, limit }) {
  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders WHERE user_id = $1`,
    [userId]
  );
  const total = countResult.rows[0].total;

  const listResult = await pool.query(
    `SELECT ${ORDER_COLUMNS},
            COUNT(oi.id)::int AS "itemCount"
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  return {
    items: listResult.rows,
    total,
  };
}

async function findAll({ status, dateFrom, dateTo, page, limit }) {
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }

  if (dateFrom) {
    params.push(dateFrom);
    conditions.push(`o.created_at >= $${params.length}`);
  }

  if (dateTo) {
    params.push(dateTo);
    conditions.push(`o.created_at <= $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders o ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const listParams = [...params, limit, offset];
  const limitIndex = params.length + 1;
  const offsetIndex = params.length + 2;

  const listResult = await pool.query(
    `SELECT ${ORDER_COLUMNS},
            COUNT(oi.id)::int AS "itemCount"
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereClause}
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
    listParams
  );

  return {
    items: listResult.rows,
    total,
  };
}

async function createOrderWithItems({ userId, lineItems, total }) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, status, total)
       VALUES ($1, 'PENDING', $2)
       RETURNING ${ORDER_RETURNING}`,
      [userId, total]
    );

    const order = orderResult.rows[0];
    const items = [];

    for (const lineItem of lineItems) {
      const itemResult = await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)
         RETURNING id, product_id AS "productId", quantity, unit_price AS "unitPrice"`,
        [order.id, lineItem.productId, lineItem.quantity, lineItem.unitPrice]
      );

      items.push({
        ...itemResult.rows[0],
        productName: lineItem.productName,
      });
    }

    await client.query("COMMIT");

    return { order, items };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function updateStatus(id, status) {
  const result = await pool.query(
    `UPDATE orders
     SET status = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING ${ORDER_RETURNING}`,
    [id, status]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const order = result.rows[0];
  const itemsByOrder = await fetchItemsForOrders([order.id]);

  return {
    order,
    items: itemsByOrder.get(order.id) || [],
  };
}

module.exports = {
  findById,
  findByUserId,
  findAll,
  createOrderWithItems,
  updateStatus,
};
