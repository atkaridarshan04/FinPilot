const router = require('express').Router();
const { getStats, getUsers, updateUserStatus, getSystemLogs } = require('../controllers/adminController');
const { verifyToken, requireAdmin } = require('../middleware/auth');

router.use(verifyToken, requireAdmin);
router.get('/stats', getStats);
router.get('/users', getUsers);
router.put('/users/:id/status', updateUserStatus);
router.get('/logs', getSystemLogs);

module.exports = router;
