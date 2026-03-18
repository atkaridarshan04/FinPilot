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
    CREATE TABLE IF NOT EXISTS accounts (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      type ENUM('Savings','Current','Deposit','Foreign','Crypto') NOT NULL,
      balance DECIMAL(15,2) DEFAULT 0,
      currency VARCHAR(10) DEFAULT 'INR',
      institution VARCHAR(255) NOT NULL,
      account_number VARCHAR(50),
      status ENUM('Active','Inactive','Pending') DEFAULT 'Active',
      last_synced TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS consents (
      id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
      user_id VARCHAR(36) NOT NULL,
      provider VARCHAR(255) NOT NULL,
      data_types JSON NOT NULL,
      granted_date DATE NOT NULL,
      expiry_date DATE NOT NULL,
      status ENUM('active','revoked','expired') DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )
  `);

  conn.release();
};

module.exports = { pool, initDB };
