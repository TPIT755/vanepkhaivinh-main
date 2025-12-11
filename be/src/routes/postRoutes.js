const express = require('express');
const router = express.Router();
const {
  getAllPosts,
  getPostById,
  getPostBySlug,
  createPost,
  updatePost,
  deletePost,
  getPopularPosts,
  getLatestPosts,
  getRelatedPosts,
  searchPosts,
  getTrendingPosts
} = require('../controllers/postController');

const upload = require('../middlewares/upload');
const { validatePost } = require('../middlewares/validator');

// Public routes - ĐẶT ROUTES CỤ THỂ TRƯỚC ROUTES DYNAMIC
router.get('/popular', getPopularPosts);
router.get('/latest', getLatestPosts);
router.get('/trending', getTrendingPosts);
router.get('/search', searchPosts);
router.get('/slug/:slug', getPostBySlug);
router.get('/:id/related', getRelatedPosts);
router.get('/', getAllPosts);
router.get('/:id', getPostById);

// Private routes (thêm middleware auth nếu cần)
router.post('/', upload.single('cover_image'), validatePost, createPost);
router.put('/:id', upload.single('cover_image'), updatePost);
router.delete('/:id', deletePost);

module.exports = router;