const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  getParentCategories,
  getChildrenCategories,
  getCategoryTree,
  getCategoriesWithPostCount,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');

const upload = require('../middlewares/upload');
const { validateCategory } = require('../middlewares/validator');

// Public routes
router.get('/', getAllCategories);
router.get('/tree', getCategoryTree);
router.get('/parents', getParentCategories);
router.get('/with-post-count', getCategoriesWithPostCount);
router.get('/slug/:slug', getCategoryBySlug);
router.get('/:id', getCategoryById);
router.get('/:id/children', getChildrenCategories);

// Private routes (thêm middleware auth nếu cần)
router.post('/', upload.single('image'), validateCategory, createCategory);
router.put('/:id', upload.single('image'), updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;