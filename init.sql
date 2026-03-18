-- Run this script to initialize all databases
CREATE DATABASE IF NOT EXISTS finpilot_auth;
CREATE DATABASE IF NOT EXISTS finpilot_accounts;
CREATE DATABASE IF NOT EXISTS finpilot_transactions;
CREATE DATABASE IF NOT EXISTS finpilot_portfolio;

CREATE USER IF NOT EXISTS 'finpilot'@'%' IDENTIFIED BY 'finpilot123';
GRANT ALL PRIVILEGES ON finpilot_auth.* TO 'finpilot'@'%';
GRANT ALL PRIVILEGES ON finpilot_accounts.* TO 'finpilot'@'%';
GRANT ALL PRIVILEGES ON finpilot_transactions.* TO 'finpilot'@'%';
GRANT ALL PRIVILEGES ON finpilot_portfolio.* TO 'finpilot'@'%';
FLUSH PRIVILEGES;
