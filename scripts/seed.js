require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const { Pool } = require("pg");
const { hashPassword } = require("../src/shared/auth/password");

const SAMPLE_PRODUCTS = [
  {
    name: "Wireless Mouse",
    description: "Ergonomic wireless mouse",
    price: 29.99,
    category: "Electronics",
  },
  {
    name: "Mechanical Keyboard",
    description: "RGB mechanical keyboard",
    price: 89.99,
    category: "Electronics",
  },
  {
    name: "USB-C Hub",
    description: "7-in-1 USB-C adapter",
    price: 49.99,
    category: "Accessories",
  },
];

async function seedAdmin(pool) {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "admin123456";

  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters");
  }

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

  console.log(
    `Admin user seeded: id=${result.rows[0].id} email=${result.rows[0].email} role=${result.rows[0].role}`
  );

  return result.rows[0];
}

async function seedUser(pool) {
  const email = (process.env.SEED_USER_EMAIL || "user@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.SEED_USER_PASSWORD || "user123456";

  if (password.length < 8) {
    throw new Error("SEED_USER_PASSWORD must be at least 8 characters");
  }

  const passwordHash = hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (email, role, provider, provider_id, password_hash)
     VALUES ($1, 'USER', 'local', $1, $2)
     ON CONFLICT (email)
     DO UPDATE SET
       role = 'USER',
       provider = 'local',
       provider_id = EXCLUDED.provider_id,
       password_hash = EXCLUDED.password_hash,
       updated_at = NOW()
     RETURNING id, email, role`,
    [email, passwordHash]
  );

  console.log(
    `User seeded: id=${result.rows[0].id} email=${result.rows[0].email} role=${result.rows[0].role}`
  );

  return result.rows[0];
}

async function seedProducts(pool) {
  const products = [];

  for (const product of SAMPLE_PRODUCTS) {
    const existing = await pool.query(
      `SELECT id, name, price FROM products WHERE name = $1`,
      [product.name]
    );

    if (existing.rows.length > 0) {
      products.push(existing.rows[0]);
      continue;
    }

    const result = await pool.query(
      `INSERT INTO products (name, description, price, category)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, price`,
      [product.name, product.description, product.price, product.category]
    );
    products.push(result.rows[0]);
  }

  console.log(`Products seeded: ${products.length} available`);
  return products;
}

async function seedOrders(pool, user, products) {
  const existingOrders = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders WHERE user_id = $1`,
    [user.id]
  );

  if (existingOrders.rows[0].total >= 2) {
    console.log("Sample orders already exist — skipping");
    return;
  }

  const sampleOrders = [
    {
      status: "PENDING",
      items: [
        { product: products[0], quantity: 2 },
        { product: products[2], quantity: 1 },
      ],
    },
    {
      status: "CONFIRMED",
      items: [{ product: products[1], quantity: 1 }],
    },
  ];

  for (const sample of sampleOrders) {
    const total = sample.items.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const orderResult = await client.query(
        `INSERT INTO orders (user_id, status, total)
         VALUES ($1, $2, $3)
         RETURNING id, status, total`,
        [user.id, sample.status, total]
      );

      const order = orderResult.rows[0];

      for (const item of sample.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
          [order.id, item.product.id, item.quantity, item.product.price]
        );
      }

      await client.query("COMMIT");
      console.log(
        `Order seeded: id=${order.id} status=${order.status} total=${order.total}`
      );
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    await seedAdmin(pool);
    const user = await seedUser(pool);
    const products = await seedProducts(pool);
    await seedOrders(pool, user, products);
    console.log("Seed complete.");
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
