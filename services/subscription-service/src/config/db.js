const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

const initDB = async (retries = 10, delay = 3000) => {
  let conn;
  for (let i = 0; i < retries; i++) {
    try {
      conn = await pool.getConnection();
      break;
    } catch (err) {
      console.log(`DB not ready, retrying in ${delay}ms... (${i + 1}/${retries})`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  if (!conn) throw new Error('Could not connect to MySQL after retries');


  await conn.execute(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      name VARCHAR(50) NOT NULL,
      price_monthly DECIMAL(10,2) NOT NULL,
      price_yearly DECIMAL(10,2) NOT NULL,
      features JSON NOT NULL,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS user_subscriptions (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL UNIQUE,
      plan_id VARCHAR(36) NOT NULL,
      razorpay_order_id VARCHAR(255),
      razorpay_payment_id VARCHAR(255),
      status ENUM('active','cancelled','free') DEFAULT 'free',
      billing_cycle ENUM('monthly','yearly') DEFAULT 'monthly',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user (user_id),
      FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
    )
  `);

  // Seed default plans if not present
  const [plans] = await conn.execute('SELECT id FROM subscription_plans LIMIT 1');
  if (!plans.length) {
    await conn.execute(`
      INSERT INTO subscription_plans (name, price_monthly, price_yearly, features) VALUES
      ('Free', 0, 0, '["Basic dashboard","Up to 2 accounts","30-day transaction history","Basic insights"]'),
      ('Pro', 499, 4999, '["Everything in Free","Unlimited accounts","1-year transaction history","Advanced insights","Debt planner","Portfolio tracking","Priority support"]'),
      ('Premium', 1299, 12999, '["Everything in Pro","Unlimited history","AI-powered recommendations","Tax reports","Dedicated advisor","API access","White-glove onboarding"]')
    `);
  }

  conn.release();
};

module.exports = { pool, initDB };
