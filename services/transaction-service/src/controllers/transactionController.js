const { pool } = require('../config/db');
const { SpendingAnalytics } = require('../config/mongo');
const redis = require('../config/redis');
const { publish } = require('../config/rabbitmq');
const TTL = parseInt(process.env.CACHE_TTL) || 120;

// Rebuild MongoDB analytics for a user-month
const rebuildAnalytics = async (userId, year, month) => {
  const [rows] = await pool.execute(
    `SELECT category, merchant, amount, type FROM transactions 
     WHERE user_id = ? AND YEAR(date) = ? AND MONTH(date) = ?`,
    [userId, year, month]
  );

  const totalIncome = rows.filter(r => r.type === 'credit').reduce((s, r) => s + parseFloat(r.amount), 0);
  const totalExpenses = rows.filter(r => r.type === 'debit').reduce((s, r) => s + Math.abs(parseFloat(r.amount)), 0);

  const catMap = {};
  const merchantMap = {};
  for (const r of rows) {
    if (r.type === 'debit') {
      catMap[r.category] = catMap[r.category] || { amount: 0, count: 0 };
      catMap[r.category].amount += Math.abs(parseFloat(r.amount));
      catMap[r.category].count += 1;
      merchantMap[r.merchant] = (merchantMap[r.merchant] || 0) + Math.abs(parseFloat(r.amount));
    }
  }

  const categoryBreakdown = Object.entries(catMap).map(([category, v]) => ({ category, ...v }));
  const topMerchants = Object.entries(merchantMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([merchant, amount]) => ({ merchant, amount }));

  await SpendingAnalytics.findOneAndUpdate(
    { userId, year, month },
    { userId, year, month, totalIncome, totalExpenses, categoryBreakdown, topMerchants, updatedAt: new Date() },
    { upsert: true }
  );
};

const getTransactions = async (req, res) => {
  const { month, category, search, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = 'SELECT * FROM transactions WHERE user_id = ?';
  const params = [req.user.id];

  if (month && month !== 'all') {
    query += ' AND MONTH(date) = ?';
    params.push(parseInt(month));
  }
  if (category && category !== 'all') {
    query += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND (merchant LIKE ? OR category LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
  const countParams = [...params];
  const limitNum = Number(limit);
  const offsetNum = Number(offset);
  query += ` ORDER BY date DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

  try {
    const [rows] = await pool.execute(query, params);
    const [countRows] = await pool.execute(countQuery, countParams);
    res.json({ transactions: rows, total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

const getTransactionSummary = async (req, res) => {
  const cacheKey = `txn_summary:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_transactions,
        SUM(CASE WHEN type='credit' THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type='debit' THEN ABS(amount) ELSE 0 END) as total_expenses
       FROM transactions WHERE user_id = ?`,
      [req.user.id]
    );
    await redis.setex(cacheKey, TTL, JSON.stringify(rows[0]));
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
};

const getMonthlyTrends = async (req, res) => {
  const cacheKey = `monthly_trends:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute(
      `SELECT 
        MONTH(date) as month_num,
        MONTHNAME(date) as month,
        SUM(CASE WHEN type='credit' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type='debit' THEN ABS(amount) ELSE 0 END) as expenses
       FROM transactions WHERE user_id = ? AND date >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY MONTH(date), MONTHNAME(date)
       ORDER BY month_num`,
      [req.user.id]
    );
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
};

const getCategoryBreakdown = async (req, res) => {
  const cacheKey = `cat_breakdown:${req.user.id}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [rows] = await pool.execute(
      `SELECT category, SUM(ABS(amount)) as amount, COUNT(*) as count
       FROM transactions WHERE user_id = ? AND type='debit'
       GROUP BY category ORDER BY amount DESC`,
      [req.user.id]
    );
    await redis.setex(cacheKey, TTL, JSON.stringify(rows));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch breakdown' });
  }
};

const getSpendingAnalytics = async (req, res) => {
  const { year = new Date().getFullYear(), month = new Date().getMonth() + 1 } = req.query;
  try {
    let doc = await SpendingAnalytics.findOne({ userId: req.user.id, year: parseInt(year), month: parseInt(month) });
    if (!doc) {
      await rebuildAnalytics(req.user.id, parseInt(year), parseInt(month));
      doc = await SpendingAnalytics.findOne({ userId: req.user.id, year: parseInt(year), month: parseInt(month) });
    }
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

const seedTransactions = async (req, res) => {
  const userId = req.user.id;
  const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Income'];
  const merchants = {
    Food: ['Swiggy', 'Zomato', "McDonald's", 'Starbucks', 'Local Restaurant'],
    Transport: ['Uber', 'Ola', 'Metro Card', 'Petrol Pump', 'Bus Pass'],
    Shopping: ['Amazon', 'Flipkart', 'Big Bazaar', 'Reliance Digital', 'Local Store'],
    Entertainment: ['BookMyShow', 'Netflix', 'Spotify', 'Gaming Store', 'Mall'],
    Healthcare: ['Apollo Pharmacy', 'Hospital', 'Clinic', 'Lab Test', 'Medicine'],
    Utilities: ['Electricity Bill', 'Water Bill', 'Internet Bill', 'Mobile Bill', 'Gas Bill'],
    Income: ['Salary Credit', 'Bonus', 'Freelance Payment', 'Interest Credit', 'Dividend'],
  };

  try {
    const [existing] = await pool.execute('SELECT COUNT(*) as cnt FROM transactions WHERE user_id = ?', [userId]);
    if (existing[0].cnt > 0) return res.json({ message: 'Already seeded' });

    const values = [];
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 1);

    for (let i = 0; i < 365; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const daily = Math.floor(Math.random() * 4) + 1;
      for (let j = 0; j < daily; j++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const merchant = merchants[cat][Math.floor(Math.random() * merchants[cat].length)];
        const amount = cat === 'Income'
          ? (Math.floor(Math.random() * 50000) + 10000)
          : -(Math.floor(Math.random() * 5000) + 100);
        const type = amount > 0 ? 'credit' : 'debit';
        values.push([userId, merchant, cat, amount, type, date.toISOString().slice(0, 19).replace('T', ' ')]);
      }
    }

    // Batch insert in chunks of 100
    for (let i = 0; i < values.length; i += 100) {
      const chunk = values.slice(i, i + 100);
      const placeholders = chunk.map(() => '(UUID(), ?, ?, ?, ?, ?, ?)').join(',');
      await pool.execute(
        `INSERT INTO transactions (id, user_id, merchant, category, amount, type, date) VALUES ${placeholders}`,
        chunk.flat()
      );
    }

    // Rebuild analytics for last 12 months
    const now = new Date();
    for (let m = 0; m < 12; m++) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      await rebuildAnalytics(userId, d.getFullYear(), d.getMonth() + 1);
    }

    await redis.del(`txn_summary:${userId}`, `monthly_trends:${userId}`, `cat_breakdown:${userId}`);
    res.json({ message: 'Transactions seeded', count: values.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Seed failed' });
  }
};

module.exports = { getTransactions, getTransactionSummary, getMonthlyTrends, getCategoryBreakdown, getSpendingAnalytics, seedTransactions };
