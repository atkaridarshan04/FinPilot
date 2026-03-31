const router = require('express').Router();
const { register, login, getMe, updateProfile, updateSettings, changePassword, sendOtp, verifyOtp } = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);
router.put('/settings', verifyToken, updateSettings);
router.put('/change-password', verifyToken, changePassword);

module.exports = router;
