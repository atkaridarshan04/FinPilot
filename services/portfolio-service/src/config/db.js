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
    CREATE TABLE IF NOT EXISTS portfolio_allocations (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      asset_class VARCHAR(100) NOT NULL,
      current_value DECIMAL(15,2) DEFAULT 0,
      current_percent DECIMAL(5,2) DEFAULT 0,
      target_percent DECIMAL(5,2) DEFAULT 0,
      color VARCHAR(50),
      cagr DECIMAL(5,2) DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS net_worth_history (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      month VARCHAR(10) NOT NULL,
      value DECIMAL(15,2) NOT NULL,
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS debts (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      total_amount DECIMAL(15,2) NOT NULL,
      emi DECIMAL(10,2) NOT NULL,
      interest_rate DECIMAL(5,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS savings_goals (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      target DECIMAL(15,2) NOT NULL,
      current DECIMAL(15,2) DEFAULT 0,
      color VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  conn.release();
};

module.exports = { pool, initDB };
