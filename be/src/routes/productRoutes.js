const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProductById,
  getProductByCode,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  getRelatedProducts,
  getFeaturedProducts,
  getFilterOptions,
  addProductImages,
  setMainImage,
  deleteProductImage
} = require('../controllers/productController');

const upload = require('../middlewares/upload');
const { validateProduct } = require('../middlewares/validator');

// Public routes
router.get('/', getAllProducts);
router.get('/featured', getFeaturedProducts);
router.get('/filters/options', getFilterOptions);
router.get('/code/:code', getProductByCode);
router.get('/:id', getProductById);
router.get('/:id/related', getRelatedProducts);

// Private routes (Admin)
router.post('/', upload.array('images', 10), validateProduct, createProduct);
router.put('/:id', upload.array('images', 10), updateProduct); // ✅ Bỏ validateProduct ở update
router.delete('/:id', deleteProduct);
router.patch('/:id/stock', updateStock);

// Product Images routes
router.post('/:id/images', upload.array('images', 10), addProductImages);
router.patch('/images/:imageId/set-main', setMainImage);
router.delete('/images/:imageId', deleteProductImage);

module.exports = router;