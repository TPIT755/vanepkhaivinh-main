const Category = require('../models/categoryModel');
const slugify = require('slugify');
const fs = require('fs').promises;
const path = require('path');

// @desc    Lấy tất cả danh mục
// @route   GET /api/v1/categories
// @access  Public
exports.getAllCategories = async (req, res, next) => {
  try {
    const { page, limit, search, isActive, parentId, sortBy, sortOrder } = req.query;

    const result = await Category.findAll({
      page,
      limit,
      search,
      isActive,
      parentId,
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

// @desc    Lấy danh mục theo ID
// @route   GET /api/v1/categories/:id
// @access  Public
exports.getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục'
      });
    }

    // Lấy số lượng bài viết
    const postCount = await Category.getPostCount(id);

    res.status(200).json({
      success: true,
      data: {
        ...category,
        post_count: postCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh mục theo slug
// @route   GET /api/v1/categories/slug/:slug
// @access  Public
exports.getCategoryBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const category = await Category.findBySlug(slug);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục'
      });
    }

    // Lấy số lượng bài viết
    const postCount = await Category.getPostCount(category.id);

    res.status(200).json({
      success: true,
      data: {
        ...category,
        post_count: postCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh mục cha
// @route   GET /api/v1/categories/parents
// @access  Public
exports.getParentCategories = async (req, res, next) => {
  try {
    const categories = await Category.getParentCategories();

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh mục con
// @route   GET /api/v1/categories/:id/children
// @access  Public
exports.getChildrenCategories = async (req, res, next) => {
  try {
    const { id } = req.params;
    const categories = await Category.getChildrenCategories(id);

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy cây danh mục
// @route   GET /api/v1/categories/tree
// @access  Public
exports.getCategoryTree = async (req, res, next) => {
  try {
    const tree = await Category.getCategoryTree();

    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh mục với số lượng bài viết
// @route   GET /api/v1/categories/with-post-count
// @access  Public
exports.getCategoriesWithPostCount = async (req, res, next) => {
  try {
    const categories = await Category.getCategoriesWithPostCount();

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo danh mục mới
// @route   POST /api/v1/categories
// @access  Private
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, parent_id, is_active, display_order } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp tên danh mục'
      });
    }

    // Tạo slug từ name
    let slug = slugify(name, {
      lower: true,
      strict: true,
      locale: 'vi'
    });

    // Kiểm tra slug đã tồn tại chưa
    const existingCategory = await Category.findBySlug(slug);
    if (existingCategory) {
      slug = `${slug}-${Date.now()}`;
    }

    // Kiểm tra parent_id có hợp lệ không
    if (parent_id) {
      const parentCategory = await Category.findById(parent_id);
      if (!parentCategory) {
        return res.status(400).json({
          success: false,
          message: 'Danh mục cha không tồn tại'
        });
      }
    }

    // Xử lý image nếu có
    let image = null;
    if (req.file) {
      image = `/images/categories/${req.file.filename}`;
    }

    const categoryData = {
      name,
      slug,
      description,
      parent_id: parent_id || null,
      image,
      is_active: is_active !== undefined ? is_active : true,
      display_order: display_order || 0
    };

    const newCategory = await Category.create(categoryData);

    res.status(201).json({
      success: true,
      message: 'Tạo danh mục thành công',
      data: newCategory
    });
  } catch (error) {
    // Xóa file nếu có lỗi
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Cập nhật danh mục
// @route   PUT /api/v1/categories/:id
// @access  Private
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, parent_id, is_active, display_order } = req.body;

    // Kiểm tra danh mục có tồn tại không
    const existingCategory = await Category.findById(id);
    if (!existingCategory) {
      if (req.file) {
        await fs.unlink(req.file.path).catch(err => console.error(err));
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục'
      });
    }

    // Kiểm tra không cho phép set parent_id là chính nó
    if (parent_id && parseInt(parent_id) === parseInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Danh mục không thể là cha của chính nó'
      });
    }

    // Kiểm tra parent_id có hợp lệ không
    if (parent_id) {
      const parentCategory = await Category.findById(parent_id);
      if (!parentCategory) {
        return res.status(400).json({
          success: false,
          message: 'Danh mục cha không tồn tại'
        });
      }
    }

    // Tạo slug mới nếu name thay đổi
    let slug = existingCategory.slug;
    if (name && name !== existingCategory.name) {
      slug = slugify(name, {
        lower: true,
        strict: true,
        locale: 'vi'
      });

      // Kiểm tra slug mới đã tồn tại chưa
      const slugExists = await Category.findBySlug(slug);
      if (slugExists && slugExists.id !== parseInt(id)) {
        slug = `${slug}-${Date.now()}`;
      }
    }

    // Xử lý image
    let image = existingCategory.image;
    if (req.file) {
      // Xóa ảnh cũ nếu có
      if (existingCategory.image) {
        const oldImagePath = path.join(__dirname, '../../', existingCategory.image);
        await fs.unlink(oldImagePath).catch(err => console.error('Error deleting old image:', err));
      }
      image = `/images/categories/${req.file.filename}`;
    }

    const categoryData = {
      name: name || existingCategory.name,
      slug,
      description: description !== undefined ? description : existingCategory.description,
      parent_id: parent_id !== undefined ? parent_id : existingCategory.parent_id,
      image,
      is_active: is_active !== undefined ? is_active : existingCategory.is_active,
      display_order: display_order !== undefined ? display_order : existingCategory.display_order
    };

    const updatedCategory = await Category.update(id, categoryData);

    res.status(200).json({
      success: true,
      message: 'Cập nhật danh mục thành công',
      data: updatedCategory
    });
  } catch (error) {
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Xóa danh mục
// @route   DELETE /api/v1/categories/:id
// @access  Private
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục'
      });
    }

    // Xóa ảnh nếu có
    if (category.image) {
      const imagePath = path.join(__dirname, '../../', category.image);
      await fs.unlink(imagePath).catch(err => console.error('Error deleting image:', err));
    }

    await Category.delete(id);

    res.status(200).json({
      success: true,
      message: 'Xóa danh mục thành công'
    });
  } catch (error) {
    next(error);
  }
};