const router = require('express').Router();
const { getAccounts, addAccount, syncAccount, getAccountSummary, getConsents, revokeConsent, seedConsents } = require('../controllers/accountController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getAccounts);
router.post('/', addAccount);
router.post('/:id/sync', syncAccount);
router.get('/summary', getAccountSummary);
router.get('/consents', getConsents);
router.post('/consents/seed', seedConsents);
router.put('/consents/:id/revoke', revokeConsent);

module.exports = router;
