const express = require('express');
const router = express.Router();
const {
  subscribe,
  getAllSubscribers,
} = require('../controllers/subscriberController');

// const { protect, authorize } = require('../middlewares/auth');

// Public route để đăng ký
router.post('/subscribe', subscribe);

// Admin route để xem danh sách
router.get('/', /*protect, authorize('admin'),*/ getAllSubscribers);

module.exports = router;