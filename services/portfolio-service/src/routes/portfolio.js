const router = require('express').Router();
const { getPortfolio, getDebts, getSavingsGoals, getNetWorthHistory, updateAllocation, seedPortfolio } = require('../controllers/portfolioController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getPortfolio);
router.get('/debts', getDebts);
router.get('/goals', getSavingsGoals);
router.get('/net-worth', getNetWorthHistory);
router.put('/allocations/:id', updateAllocation);
router.post('/seed', seedPortfolio);

module.exports = router;
