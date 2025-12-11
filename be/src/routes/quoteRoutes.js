// src/routes/quoteRoutes.js
const express = require('express');
const router = express.Router();
const {
  createQuote,
  getAllQuotes,
  getQuoteById,
  updateQuoteStatus,
  deleteQuote
} = require('../controllers/quoteController');

// const { protect, authorize } = require('../middlewares/auth');

// Public route to submit a quote request
router.post('/', createQuote);

// Admin routes (should be protected)
// router.use(protect, authorize('admin')); // Bỏ comment khi có auth

router.get('/', getAllQuotes);
router.get('/:id', getQuoteById);
router.patch('/:id/status', updateQuoteStatus);
router.delete('/:id', deleteQuote);

module.exports = router;