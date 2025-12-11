const express = require('express');
const router = express.Router();

// Import controller
const bannerController = require('../controllers/bannerController');

// Import middlewares
const upload = require('../middlewares/upload');
const { validateBanner } = require('../middlewares/validator');

// ============================================
// PUBLIC ROUTES
// ============================================

// Get banners by position (for display on website)
router.get('/position/:position', bannerController.getBannersByPosition);

// Track banner click
router.post('/:id/click', bannerController.trackClick);

// ============================================
// ADMIN ROUTES (Protected - add auth middleware later)
// ============================================

// IMPORTANT: Đặt các routes CỤ THỂ (không có params) TRƯỚC routes có :id

// Statistics
router.get('/statistics', bannerController.getStatistics);

// Top performing banners
router.get('/top-performing', bannerController.getTopPerforming);

// Update scheduled banners
router.post('/update-scheduled', bannerController.updateScheduledBanners);

// Reorder banners
router.put('/reorder', bannerController.reorderBanners);

// Get all banners (with filters)
router.get('/', bannerController.getAllBanners);

// Create new banner
router.post(
    '/',
    upload.single('image'),
    validateBanner,
    bannerController.createBanner
);

// Get banner by ID (đặt sau các routes cụ thể)
router.get('/:id', bannerController.getBannerById);

// Update banner
router.put(
    '/:id',
    upload.single('image'),
    bannerController.updateBanner
);

// Delete banner
router.delete('/:id', bannerController.deleteBanner);

module.exports = router;