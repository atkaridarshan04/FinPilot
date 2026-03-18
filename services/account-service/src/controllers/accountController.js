const { pool } = require('../config/db');
const redis = require('../config/redis');
const { publish } = require('../config/rabbitmq');
const TTL = parseInt(process.env.CACHE_TTL) || 300;

const getAccounts = async (req, res) => {
  const cacheKey = `accounts:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute('SELECT * FROM accounts WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
};

const addAccount = async (req, res) => {
  const { name, type, balance, currency, institution, account_number } = req.body;
  try {
    await pool.execute(
      'INSERT INTO accounts (user_id, name, type, balance, currency, institution, account_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, type, balance || 0, currency || 'INR', institution, account_number]
    );
    await redis.del(`accounts:${req.user.id}`);
    publish('account.connected', { userId: req.user.id, institution, type });
    res.status(201).json({ message: 'Account added' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add account' });
  }
};

const syncAccount = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.execute('UPDATE accounts SET last_synced = NOW() WHERE id = ? AND user_id = ?', [id, req.user.id]);
    await redis.del(`accounts:${req.user.id}`);
    publish('account.synced', { userId: req.user.id, accountId: id, timestamp: new Date().toISOString() });
    res.json({ message: 'Account synced' });
  } catch (err) {
    res.status(500).json({ error: 'Sync failed' });
  }
};

const getAccountSummary = async (req, res) => {
  const cacheKey = `account_summary:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_accounts,
        SUM(CASE WHEN currency='INR' THEN balance ELSE 0 END) as total_inr,
        SUM(CASE WHEN currency='USD' THEN balance ELSE 0 END) as total_usd,
        SUM(CASE WHEN status='Active' THEN 1 ELSE 0 END) as active_accounts
       FROM accounts WHERE user_id = ?`,
      [req.user.id]
    );
    await redis.setex(cacheKey, TTL, JSON.stringify(rows[0]));
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
};

// Consent management
const getConsents = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM consents WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch consents' });
  }
};

const revokeConsent = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.execute("UPDATE consents SET status = 'revoked' WHERE id = ? AND user_id = ?", [id, req.user.id]);
    publish('consent.revoked', { userId: req.user.id, consentId: id, timestamp: new Date().toISOString() });
    res.json({ message: 'Consent revoked' });
  } catch (err) {
    res.status(500).json({ error: 'Revoke failed' });
  }
};

const seedConsents = async (req, res) => {
  // Seeds default consents for a new user (called after registration)
  const userId = req.user.id;
  const defaults = [
    { provider: 'HDFC Bank', data_types: ['Account Balance', 'Transaction History', 'Profile Information'], granted: '2024-12-15', expiry: '2025-12-15' },
    { provider: 'ICICI Bank', data_types: ['Account Balance', 'Transaction History'], granted: '2024-11-20', expiry: '2025-11-20' },
    { provider: 'State Bank of India', data_types: ['Fixed Deposit Details', 'Interest Rates'], granted: '2024-10-10', expiry: '2025-10-10' },
  ];
  try {
    for (const c of defaults) {
      await pool.execute(
        'INSERT IGNORE INTO consents (user_id, provider, data_types, granted_date, expiry_date) VALUES (?, ?, ?, ?, ?)',
        [userId, c.provider, JSON.stringify(c.data_types), c.granted, c.expiry]
      );
    }
    res.json({ message: 'Consents seeded' });
  } catch (err) {
    res.status(500).json({ error: 'Seed failed' });
  }
};

module.exports = { getAccounts, addAccount, syncAccount, getAccountSummary, getConsents, revokeConsent, seedConsents };
