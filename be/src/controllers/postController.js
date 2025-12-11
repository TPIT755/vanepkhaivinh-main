const Post = require('../models/postModel');
const slugify = require('slugify');
const fs = require('fs').promises;
const path = require('path');

// @desc    Lấy tất cả bài viết
// @route   GET /api/v1/posts
// @access  Public
exports.getAllPosts = async (req, res, next) => {
  try {
    const { page, limit, status, search, sortBy, sortOrder } = req.query;

    const result = await Post.findAll({
      page: page || 1,
      limit: limit || 10,
      status,
      search,
      sortBy,
      sortOrder
    });

    res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết theo ID
// @route   GET /api/v1/posts/:id
// @access  Public
exports.getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Tăng view count
    await Post.incrementViewCount(id);

    res.status(200).json({
      success: true,
      data: post
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết theo slug
// @route   GET /api/v1/posts/slug/:slug
// @access  Public
exports.getPostBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const post = await Post.findBySlug(slug);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Tăng view count
        await Post.incrementViewCount(post.id);

    res.status(200).json({
      success: true,
      data: post
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo bài viết mới
// @route   POST /api/v1/posts
// @access  Private
exports.createPost = async (req, res, next) => {
  try {
    const { title, excerpt, content, author, status, seo_title, seo_description, seo_keywords } = req.body;

    // Validate required fields
    if (!title || !content || !author) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ thông tin: title, content, author'
      });
    }

    // Tạo slug từ title
    let slug = slugify(title, {
      lower: true,
      strict: true,
      locale: 'vi'
    });

    // Kiểm tra slug đã tồn tại chưa
    const existingPost = await Post.findBySlug(slug);
    if (existingPost) {
      slug = `${slug}-${Date.now()}`;
    }

    // Xử lý cover image nếu có
    let cover_image = null;
    if (req.file) {
      cover_image = `/images/posts/${req.file.filename}`;
    }

    const postData = {
      title,
      slug,
      excerpt,
      content,
      cover_image,
      author,
      status: status || 'draft',
      seo_title: seo_title || title,
      seo_description: seo_description || excerpt,
      seo_keywords
    };

    const newPost = await Post.create(postData);

    res.status(201).json({
      success: true,
      message: 'Tạo bài viết thành công',
      data: newPost
    });
  } catch (error) {
    // Xóa file nếu có lỗi
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Cập nhật bài viết
// @route   PUT /api/v1/posts/:id
// @access  Private
exports.updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, excerpt, content, author, status, seo_title, seo_description, seo_keywords } = req.body;

    // Kiểm tra bài viết có tồn tại không
    const existingPost = await Post.findById(id);
    if (!existingPost) {
      if (req.file) {
        await fs.unlink(req.file.path).catch(err => console.error(err));
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Tạo slug mới nếu title thay đổi
    let slug = existingPost.slug;
    if (title && title !== existingPost.title) {
      slug = slugify(title, {
        lower: true,
        strict: true,
        locale: 'vi'
      });

      // Kiểm tra slug mới đã tồn tại chưa
      const slugExists = await Post.findBySlug(slug);
      if (slugExists && slugExists.id !== parseInt(id)) {
        slug = `${slug}-${Date.now()}`;
      }
    }

    // Xử lý cover image
    let cover_image = existingPost.cover_image;
    if (req.file) {
      // Xóa ảnh cũ nếu có
      if (existingPost.cover_image) {
        const oldImagePath = path.join(__dirname, '../../', existingPost.cover_image);
        await fs.unlink(oldImagePath).catch(err => console.error('Error deleting old image:', err));
      }
      cover_image = `/images/posts/${req.file.filename}`;
    }

    const postData = {
      title: title || existingPost.title,
      slug,
      excerpt: excerpt !== undefined ? excerpt : existingPost.excerpt,
      content: content || existingPost.content,
      cover_image,
      author: author || existingPost.author,
      status: status || existingPost.status,
      seo_title: seo_title || existingPost.seo_title,
      seo_description: seo_description || existingPost.seo_description,
      seo_keywords: seo_keywords !== undefined ? seo_keywords : existingPost.seo_keywords
    };

    const updatedPost = await Post.update(id, postData);

    res.status(200).json({
      success: true,
      message: 'Cập nhật bài viết thành công',
      data: updatedPost
    });
  } catch (error) {
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Xóa bài viết
// @route   DELETE /api/v1/posts/:id
// @access  Private
exports.deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Xóa ảnh cover nếu có
    if (post.cover_image) {
      const imagePath = path.join(__dirname, '../../', post.cover_image);
      await fs.unlink(imagePath).catch(err => console.error('Error deleting image:', err));
    }

    await Post.delete(id);

    res.status(200).json({
      success: true,
      message: 'Xóa bài viết thành công'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết phổ biến
// @route   GET /api/v1/posts/popular
// @access  Public
// @desc    Lấy bài viết phổ biến
// @route   GET /api/v1/posts/popular
// @access  Public
exports.getPopularPosts = async (req, res, next) => {
  try {
    const { limit } = req.query;
    
    // Đảm bảo limit là số nguyên
    const parsedLimit = limit ? parseInt(limit) : 5;
    
    const posts = await Post.getPopular(parsedLimit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết mới nhất
// @route   GET /api/v1/posts/latest
// @access  Public
exports.getLatestPosts = async (req, res, next) => {
  try {
    const { limit } = req.query;
    
    // Đảm bảo limit là số nguyên
    const parsedLimit = limit ? parseInt(limit) : 5;
    
    const posts = await Post.getLatest(parsedLimit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết liên quan
// @route   GET /api/v1/posts/:id/related
// @access  Public
exports.getRelatedPosts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    
    const parsedLimit = limit ? parseInt(limit) : 4;
    
    const posts = await Post.getRelatedPosts(id, parsedLimit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tìm kiếm bài viết
// @route   GET /api/v1/posts/search
// @access  Public
exports.searchPosts = async (req, res, next) => {
  try {
    const { q, limit } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Please provide search keyword'
      });
    }

    const parsedLimit = limit ? parseInt(limit) : 10;
    const posts = await Post.search(q, parsedLimit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy bài viết trending
// @route   GET /api/v1/posts/trending
// @access  Public
exports.getTrendingPosts = async (req, res, next) => {
  try {
    const { limit } = req.query;
    
    const parsedLimit = limit ? parseInt(limit) : 5;
    const posts = await Post.getTrending(parsedLimit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};