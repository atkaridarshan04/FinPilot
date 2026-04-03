const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { pool } = require('../config/db');
const { publish } = require('../config/rabbitmq');

const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const sendOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  try {
    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Invalidate previous OTPs for this email
    await pool.execute('UPDATE otp_verifications SET used = TRUE WHERE email = ?', [email]);

    await pool.execute(
      'INSERT INTO otp_verifications (email, otp_hash, expires_at) VALUES (?, ?, ?)',
      [email, otpHash, expiresAt]
    );

    await mailer.sendMail({
      from: `"FinPilot" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Your FinPilot Verification Code',
      html: `
        <div style="font-family:sans-serif;max-width:400px;margin:auto">
          <h2>Email Verification</h2>
          <p>Your one-time verification code is:</p>
          <h1 style="letter-spacing:8px;color:#6366f1">${otp}</h1>
          <p>This code expires in <strong>10 minutes</strong>.</p>
          <p style="color:#888;font-size:12px">If you didn't request this, please ignore this email.</p>
        </div>
      `,
    });

    res.json({ message: 'OTP sent to email' });
  } catch (err) {
    console.error('[OTP] Send error:', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
};

const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required' });

  try {
    const [rows] = await pool.execute(
      'SELECT * FROM otp_verifications WHERE email = ? AND used = FALSE AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [email]
    );

    if (!rows.length) return res.status(400).json({ error: 'OTP expired or not found' });

    const valid = await bcrypt.compare(otp, rows[0].otp_hash);
    if (!valid) return res.status(400).json({ error: 'Invalid OTP' });

    await pool.execute('UPDATE otp_verifications SET used = TRUE WHERE id = ?', [rows[0].id]);
    await pool.execute('UPDATE users SET is_verified = TRUE WHERE email = ?', [email]);

    res.json({ message: 'Email verified successfully' });
  } catch (err) {
    console.error('[OTP] Verify error:', err);
    res.status(500).json({ error: 'OTP verification failed' });
  }
};

const register = async (req, res) => {
  const { email, password, name, role } = req.body;
  try {
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 12);
    await pool.execute(
      'INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)',
      [email, name, hash, role || 'professional']
    );

    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    await pool.execute('INSERT INTO user_settings (user_id) VALUES (?)', [user.id]);

    publish('user.registered', { userId: user.id, email: user.email, name: user.name, role: user.role });

    res.status(201).json({ message: 'Registration successful. Please verify your email.' });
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

    if (!user.is_verified) return res.status(403).json({ error: 'Email not verified', requiresVerification: true });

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
  const { name, role } = req.body;
  const validRoles = ['student', 'professional', 'high_networth', 'retiree'];
  try {
    if (role && validRoles.includes(role)) {
      await pool.execute('UPDATE users SET name = ?, role = ? WHERE id = ?', [name, role, req.user.id]);
    } else {
      await pool.execute('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    }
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

module.exports = { register, login, getMe, updateProfile, updateSettings, changePassword, sendOtp, verifyOtp };
