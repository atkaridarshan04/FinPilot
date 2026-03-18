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
    CREATE TABLE IF NOT EXISTS transactions (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      account_id VARCHAR(36),
      merchant VARCHAR(255) NOT NULL,
      category ENUM('Food','Transport','Shopping','Entertainment','Healthcare','Utilities','Income','Others') NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      type ENUM('credit','debit') NOT NULL,
      status ENUM('completed','pending','failed') DEFAULT 'completed',
      account_name VARCHAR(100) DEFAULT 'HDFC Savings',
      mcc VARCHAR(10),
      date TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id),
      INDEX idx_date (date),
      INDEX idx_category (category)
    )
  `);
  conn.release();
};

module.exports = { pool, initDB };
