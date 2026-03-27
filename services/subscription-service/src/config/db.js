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

const initDB = async () => {
  const conn = await pool.getConnection();

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      name VARCHAR(50) NOT NULL,
      price_monthly DECIMAL(10,2) NOT NULL,
      price_yearly DECIMAL(10,2) NOT NULL,
      stripe_price_monthly VARCHAR(255),
      stripe_price_yearly VARCHAR(255),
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
      stripe_customer_id VARCHAR(255),
      stripe_subscription_id VARCHAR(255),
      status ENUM('active','cancelled','past_due','trialing','free') DEFAULT 'free',
      billing_cycle ENUM('monthly','yearly') DEFAULT 'monthly',
      current_period_start TIMESTAMP NULL,
      current_period_end TIMESTAMP NULL,
      cancel_at_period_end BOOLEAN DEFAULT FALSE,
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
      ('Pro', 9.99, 99.99, '["Everything in Free","Unlimited accounts","1-year transaction history","Advanced insights","Debt planner","Portfolio tracking","Priority support"]'),
      ('Premium', 24.99, 249.99, '["Everything in Pro","Unlimited history","AI-powered recommendations","Tax reports","Dedicated advisor","API access","White-glove onboarding"]')
    `);
  }

  conn.release();
};

module.exports = { pool, initDB };
