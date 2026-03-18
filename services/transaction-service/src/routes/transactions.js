const router = require('express').Router();
const { getTransactions, getTransactionSummary, getMonthlyTrends, getCategoryBreakdown, getSpendingAnalytics, seedTransactions } = require('../controllers/transactionController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getTransactions);
router.get('/summary', getTransactionSummary);
router.get('/monthly-trends', getMonthlyTrends);
router.get('/category-breakdown', getCategoryBreakdown);
router.get('/analytics', getSpendingAnalytics);
router.post('/seed', seedTransactions);

module.exports = router;
