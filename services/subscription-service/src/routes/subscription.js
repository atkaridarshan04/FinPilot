const router = require('express').Router();
const { getPlans, getMySubscription, createCheckout, verifyPayment, cancelSubscription, resumeSubscription } = require('../controllers/subscriptionController');
const { verifyToken } = require('../middleware/auth');

router.get('/plans', getPlans);
router.get('/me', verifyToken, getMySubscription);
router.post('/checkout', verifyToken, createCheckout);
router.post('/verify', verifyToken, verifyPayment);
router.post('/cancel', verifyToken, cancelSubscription);
router.post('/resume', verifyToken, resumeSubscription);

module.exports = router;
