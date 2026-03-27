const router = require('express').Router();
const { getPlans, getMySubscription, createCheckout, createPortalSession, handleWebhook } = require('../controllers/subscriptionController');
const { verifyToken } = require('../middleware/auth');

// Stripe webhook needs raw body — mounted before express.json() in index.js
router.post('/webhook', handleWebhook);

router.get('/plans', getPlans);
router.get('/me', verifyToken, getMySubscription);
router.post('/checkout', verifyToken, createCheckout);
router.post('/portal', verifyToken, createPortalSession);

module.exports = router;
