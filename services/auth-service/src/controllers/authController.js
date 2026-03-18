const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { publish } = require('../config/rabbitmq');

const register = async (req, res) => {
  const { email, password, name, role } = req.body;
  try {
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)',
      [email, name, hash, role || 'professional']
    );

    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    await pool.execute('INSERT INTO user_settings (user_id) VALUES (?)', [user.id]);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    publish('user.registered', { userId: user.id, email: user.email, name: user.name, role: user.role });

    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, isActive: user.is_active, createdAt: user.created_at }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? AND is_active = TRUE', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    await pool.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    publish('user.login', { userId: user.id, email: user.email, timestamp: new Date().toISOString() });

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, isActive: user.is_active, createdAt: user.created_at, lastLogin: new Date().toISOString() }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
};

const getMe = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT u.*, us.mfa_enabled, us.biometric_enabled, us.transaction_alerts, us.unusual_activity_alerts, us.budget_alerts, us.insights_tips, us.auto_refresh FROM users u LEFT JOIN user_settings us ON u.id = us.user_id WHERE u.id = ?',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const u = rows[0];
    delete u.password_hash;
    res.json(u);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

const updateProfile = async (req, res) => {
  const { name, phone, pan } = req.body;
  try {
    await pool.execute('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    res.json({ message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
};

const updateSettings = async (req, res) => {
  const { mfa_enabled, biometric_enabled, transaction_alerts, unusual_activity_alerts, budget_alerts, insights_tips, auto_refresh } = req.body;
  try {
    await pool.execute(
      `UPDATE user_settings SET mfa_enabled=?, biometric_enabled=?, transaction_alerts=?, unusual_activity_alerts=?, budget_alerts=?, insights_tips=?, auto_refresh=? WHERE user_id=?`,
      [mfa_enabled, biometric_enabled, transaction_alerts, unusual_activity_alerts, budget_alerts, insights_tips, auto_refresh, req.user.id]
    );
    res.json({ message: 'Settings updated' });
  } catch (err) {
    res.status(500).json({ error: 'Settings update failed' });
  }
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: 'Current password incorrect' });
    const hash = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password changed' });
  } catch (err) {
    res.status(500).json({ error: 'Password change failed' });
  }
};

module.exports = { register, login, getMe, updateProfile, updateSettings, changePassword };
