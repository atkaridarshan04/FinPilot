const { pool } = require('../config/db');
const redis = require('../config/redis');
const { publish } = require('../config/rabbitmq');
const TTL = parseInt(process.env.CACHE_TTL) || 300;

// Role-based default profiles
const roleDefaults = {
  student: {
    allocations: [
      { asset_class: 'SIP Mutual Funds', current_percent: 70, target_percent: 70, color: 'hsl(217, 91%, 60%)', cagr: 12.5, current_value: 8400 },
      { asset_class: 'Fixed Deposits', current_percent: 30, target_percent: 30, color: 'hsl(142, 71%, 45%)', cagr: 6.5, current_value: 3600 },
    ],
    debts: [{ name: 'Education Loan', total_amount: 15000, emi: 2500, interest_rate: 8.5 }],
    goals: [
      { name: 'Emergency Fund', target: 25000, current: 8000, color: 'hsl(217, 91%, 60%)' },
      { name: 'Laptop Fund', target: 80000, current: 6000, color: 'hsl(142, 71%, 45%)' },
    ],
    netWorth: [8000, 10500, 12200, 13800, 14500, 15000],
  },
  professional: {
    allocations: [
      { asset_class: 'Equity Mutual Funds', current_percent: 45, target_percent: 45, color: 'hsl(217, 91%, 60%)', cagr: 14.2, current_value: 246600 },
      { asset_class: 'ELSS', current_percent: 20, target_percent: 20, color: 'hsl(142, 71%, 45%)', cagr: 13.8, current_value: 109600 },
      { asset_class: 'Debt Funds', current_percent: 25, target_percent: 25, color: 'hsl(38, 92%, 50%)', cagr: 8.5, current_value: 137000 },
      { asset_class: 'Gold ETF', current_percent: 10, target_percent: 10, color: 'hsl(280, 100%, 70%)', cagr: 6.8, current_value: 54800 },
    ],
    debts: [
      { name: 'Home Loan', total_amount: 3200000, emi: 44986, interest_rate: 8.5 },
      { name: 'Car Loan', total_amount: 450000, emi: 15200, interest_rate: 9.2 },
      { name: 'Credit Card', total_amount: 85000, emi: 8500, interest_rate: 18.0 },
    ],
    goals: [
      { name: 'House Down Payment', target: 1500000, current: 850000, color: 'hsl(217, 91%, 60%)' },
      { name: 'Emergency Fund', target: 500000, current: 380000, color: 'hsl(142, 71%, 45%)' },
    ],
    netWorth: [450000, 475000, 462000, 495000, 520000, 548000],
  },
  high_networth: {
    allocations: [
      { asset_class: 'Equity Portfolio', current_percent: 45, target_percent: 45, color: 'hsl(217, 91%, 60%)', cagr: 16.2, current_value: 13590000 },
      { asset_class: 'Real Estate', current_percent: 25, target_percent: 25, color: 'hsl(142, 71%, 45%)', cagr: 9.5, current_value: 7550000 },
      { asset_class: 'Fixed Income', current_percent: 15, target_percent: 15, color: 'hsl(38, 92%, 50%)', cagr: 7.8, current_value: 4530000 },
      { asset_class: 'Alternative Investments', current_percent: 10, target_percent: 10, color: 'hsl(280, 100%, 70%)', cagr: 12.5, current_value: 3020000 },
      { asset_class: 'International Assets', current_percent: 5, target_percent: 5, color: 'hsl(0, 84%, 60%)', cagr: 11.2, current_value: 1510000 },
    ],
    debts: [
      { name: 'Property Loan', total_amount: 6500000, emi: 85000, interest_rate: 7.5 },
      { name: 'Business Loan', total_amount: 2000000, emi: 35000, interest_rate: 9.5 },
    ],
    goals: [
      { name: 'Retirement Corpus', target: 100000000, current: 85000000, color: 'hsl(217, 91%, 60%)' },
      { name: 'Legacy Planning', target: 50000000, current: 30000000, color: 'hsl(142, 71%, 45%)' },
    ],
    netWorth: [25000000, 26200000, 25800000, 27500000, 28900000, 30200000],
  },
  retiree: {
    allocations: [
      { asset_class: 'Fixed Deposits', current_percent: 40, target_percent: 40, color: 'hsl(217, 91%, 60%)', cagr: 6.5, current_value: 1090000 },
      { asset_class: 'Debt Mutual Funds', current_percent: 30, target_percent: 30, color: 'hsl(142, 71%, 45%)', cagr: 7.2, current_value: 817500 },
      { asset_class: 'Dividend Stocks', current_percent: 20, target_percent: 20, color: 'hsl(38, 92%, 50%)', cagr: 8.5, current_value: 545000 },
      { asset_class: 'Gold', current_percent: 10, target_percent: 10, color: 'hsl(280, 100%, 70%)', cagr: 6.8, current_value: 272500 },
    ],
    debts: [],
    goals: [
      { name: 'Healthcare Reserve', target: 1000000, current: 800000, color: 'hsl(217, 91%, 60%)' },
      { name: 'Emergency Fund', target: 500000, current: 480000, color: 'hsl(142, 71%, 45%)' },
    ],
    netWorth: [2800000, 2785000, 2770000, 2755000, 2740000, 2725000],
  },
  admin: {
    allocations: [
      { asset_class: 'Tech Stocks', current_percent: 50, target_percent: 50, color: 'hsl(217, 91%, 60%)', cagr: 18.5, current_value: 425000 },
      { asset_class: 'Index Funds', current_percent: 30, target_percent: 30, color: 'hsl(142, 71%, 45%)', cagr: 12.2, current_value: 255000 },
      { asset_class: 'Bonds', current_percent: 20, target_percent: 20, color: 'hsl(38, 92%, 50%)', cagr: 7.5, current_value: 170000 },
    ],
    debts: [{ name: 'Home Loan', total_amount: 1200000, emi: 18000, interest_rate: 8.0 }],
    goals: [
      { name: 'Tech Investments', target: 500000, current: 350000, color: 'hsl(217, 91%, 60%)' },
      { name: 'Emergency Fund', target: 300000, current: 300000, color: 'hsl(142, 71%, 45%)' },
    ],
    netWorth: [720000, 750000, 780000, 810000, 830000, 850000],
  },
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const seedPortfolio = async (req, res) => {
  const { role } = req.query;
  const userId = req.user.id;
  const defaults = roleDefaults[role] || roleDefaults.professional;

  try {
    const [existing] = await pool.execute('SELECT COUNT(*) as cnt FROM portfolio_allocations WHERE user_id = ?', [userId]);
    if (existing[0].cnt > 0) return res.json({ message: 'Already seeded' });

    for (const a of defaults.allocations) {
      await pool.execute(
        'INSERT INTO portfolio_allocations (user_id, asset_class, current_value, current_percent, target_percent, color, cagr) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [userId, a.asset_class, a.current_value, a.current_percent, a.target_percent, a.color, a.cagr]
      );
    }
    for (const d of defaults.debts) {
      await pool.execute(
        'INSERT INTO debts (user_id, name, total_amount, emi, interest_rate) VALUES (?, ?, ?, ?, ?)',
        [userId, d.name, d.total_amount, d.emi, d.interest_rate]
      );
    }
    for (const g of defaults.goals) {
      await pool.execute(
        'INSERT INTO savings_goals (user_id, name, target, current, color) VALUES (?, ?, ?, ?, ?)',
        [userId, g.name, g.target, g.current, g.color]
      );
    }
    for (let i = 0; i < months.length; i++) {
      await pool.execute(
        'INSERT INTO net_worth_history (user_id, month, value) VALUES (?, ?, ?)',
        [userId, months[i], defaults.netWorth[i]]
      );
    }

    await redis.del(`portfolio:${userId}`, `debts:${userId}`, `goals:${userId}`, `networth:${userId}`);
    res.json({ message: 'Portfolio seeded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Seed failed' });
  }
};

const getPortfolio = async (req, res) => {
  const cacheKey = `portfolio:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute('SELECT * FROM portfolio_allocations WHERE user_id = ?', [req.user.id]);
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
};

const getDebts = async (req, res) => {
  const cacheKey = `debts:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute('SELECT * FROM debts WHERE user_id = ?', [req.user.id]);
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch debts' });
  }
};

const getSavingsGoals = async (req, res) => {
  const cacheKey = `goals:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute('SELECT * FROM savings_goals WHERE user_id = ?', [req.user.id]);
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
};

const getNetWorthHistory = async (req, res) => {
  const cacheKey = `networth:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute('SELECT month, value FROM net_worth_history WHERE user_id = ? ORDER BY id', [req.user.id]);
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch net worth history' });
  }
};

const updateAllocation = async (req, res) => {
  const { id } = req.params;
  const { current_value, current_percent, target_percent } = req.body;
  try {
    await pool.execute(
      'UPDATE portfolio_allocations SET current_value=?, current_percent=?, target_percent=? WHERE id=? AND user_id=?',
      [current_value, current_percent, target_percent, id, req.user.id]
    );
    await redis.del(`portfolio:${req.user.id}`);
    publish('portfolio.rebalanced', { userId: req.user.id, allocationId: id });
    res.json({ message: 'Allocation updated' });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
};

module.exports = { getPortfolio, getDebts, getSavingsGoals, getNetWorthHistory, updateAllocation, seedPortfolio };
