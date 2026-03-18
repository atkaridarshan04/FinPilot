const { pool } = require('../config/db');
const redis = require('../config/redis');
const TTL = parseInt(process.env.CACHE_TTL) || 60;

const getStats = async (req, res) => {
  const cacheKey = 'admin:stats';
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [total] = await pool.execute('SELECT COUNT(*) as total FROM users');
    const [byRole] = await pool.execute('SELECT role, COUNT(*) as count FROM users GROUP BY role');
    const [active] = await pool.execute("SELECT COUNT(*) as active FROM users WHERE is_active = TRUE");
    const [recent] = await pool.execute("SELECT COUNT(*) as new_this_month FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");

    const stats = {
      total_users: total[0].total,
      active_users: active[0].active,
      new_this_month: recent[0].new_this_month,
      by_role: byRole,
      system_uptime: '99.8%',
      compliance_status: 'Active',
      active_alerts: 3,
    };

    await redis.setex(cacheKey, TTL, JSON.stringify(stats));
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

const getUsers = async (req, res) => {
  const { page = 1, limit = 20, role, status } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  let query = 'SELECT id, name, email, role, is_active, created_at, last_login FROM users WHERE 1=1';
  const params = [];
  if (role) { query += ' AND role = ?'; params.push(role); }
  if (status === 'active') { query += ' AND is_active = TRUE'; }
  if (status === 'inactive') { query += ' AND is_active = FALSE'; }
  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);
  try {
    const [rows] = await pool.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

const updateUserStatus = async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  try {
    await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [is_active, id]);
    await redis.del('admin:stats');
    res.json({ message: 'User status updated' });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
};

const getSystemLogs = async (req, res) => {
  // Static system activity logs (in production these would come from a log store)
  res.json([
    { type: 'success', title: 'Crypto API Sync Completed', description: 'All wallet balances updated successfully', time: '2 min ago' },
    { type: 'info', title: 'Account Aggregator Refresh', description: 'Bank account data synchronized for 1,250 users', time: '15 min ago' },
    { type: 'warning', title: 'Compliance Check Alert', description: 'SEBI regulation update requires review', time: '1 hour ago' },
  ]);
};

module.exports = { getStats, getUsers, updateUserStatus, getSystemLogs };
