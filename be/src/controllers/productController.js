const Product = require('../models/productModel');
const ProductImage = require('../models/productImageModel');
const slugify = require('slugify');
const fs = require('fs').promises;
const path = require('path');

// @desc    Lấy tất cả sản phẩm
// @route   GET /api/v1/products
// @access  Public
exports.getAllProducts = async (req, res, next) => {
  try {
    const { 
      page, 
      limit, 
      category_id, 
      status, 
      search, 
      min_price, 
      max_price,
      color,
      material,
      sortBy, 
      sortOrder 
    } = req.query;

    const result = await Product.findAll({
      page,
      limit,
      category_id,
      status,
      search,
      min_price,
      max_price,
      color,
      material,
      sortBy,
      sortOrder
    });

    // ✅ Trả về format đúng cho frontend
    res.status(200).json({
      success: true,
      data: result.data,
      page: result.pagination.page,
      limit: result.pagination.limit,
      total: result.pagination.total,
      totalPages: result.pagination.totalPages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy sản phẩm theo ID
// @route   GET /api/v1/products/:id
// @access  Public
exports.getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy sản phẩm theo code
// @route   GET /api/v1/products/code/:code
// @access  Public
exports.getProductByCode = async (req, res, next) => {
  try {
    const { code } = req.params;
    const product = await Product.findByCode(code);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo sản phẩm mới
// @route   POST /api/v1/products
// @access  Private/Admin
exports.createProduct = async (req, res, next) => {
  try {
    const {
      category_id,
      name,
      code,
      price,
      unit,
      size,
      color,
      material,
      thickness,
      description,
      stock,
      status
    } = req.body;

    // Validate required fields
    if (!name || !code || !price) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp: Tên sản phẩm, Mã sản phẩm và Giá'
      });
    }

    // Check if code exists
    const existingProduct = await Product.findByCode(code);
    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: 'Mã sản phẩm đã tồn tại'
      });
    }

    const productData = {
      category_id,
      name,
      slug: slugify(name, { lower: true, strict: true, locale: 'vi' }),
      code: code.toUpperCase(),
      price,
      unit,
      size,
      color,
      material,
      thickness,
      description,
      stock: stock || 0,
      status: status || 'active'
    };

    const newProduct = await Product.create(productData);

    // Xử lý upload nhiều ảnh
    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        await ProductImage.create({
          product_id: newProduct.id,
          image_url: `/images/products/${file.filename}`,
          is_main: i === 0, // Ảnh đầu tiên là main
          display_order: i + 1
        });
      }
    }

    // Lấy lại product với images
    const product = await Product.findById(newProduct.id);

    res.status(201).json({
      success: true,
      message: 'Tạo sản phẩm thành công',
      data: product
    });
  } catch (error) {
    // Xóa files nếu có lỗi
    if (req.files) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(err => console.error(err));
      }
    }
    next(error);
  }
};

// @desc    Cập nhật sản phẩm
// @route   PUT /api/v1/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      category_id,
      name,
      code,
      price,
      unit,
      size,
      color,
      material,
      thickness,
      description,
      stock,
      status
    } = req.body;

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      // Dọn dẹp file đã upload nếu sản phẩm không tồn tại
      if (req.files) {
        for (const file of req.files) {
          await fs.unlink(file.path).catch(err => console.error(err));
        }
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    // Kiểm tra mã sản phẩm mới (nếu có thay đổi)
    if (code && code !== existingProduct.code) {
      const codeExists = await Product.findByCode(code);
      if (codeExists) {
        return res.status(400).json({
          success: false,
          message: 'Mã sản phẩm đã tồn tại'
        });
      }
    }

    // ✅ TỰ ĐỘNG CẬP NHẬT SLUG KHI TÊN THAY ĐỔI
    let newSlug = existingProduct.slug;
    if (name && name !== existingProduct.name) {
      newSlug = slugify(name, { lower: true, strict: true, locale: 'vi' });
      // Kiểm tra xem slug mới đã tồn tại chưa (trừ chính sản phẩm này)
      const slugExists = await Product.findBySlug(newSlug);
      if (slugExists && slugExists.id !== parseInt(id)) {
        // Nếu slug đã có, thêm timestamp để nó là duy nhất
        newSlug = `${newSlug}-${Date.now()}`;
      }
    }

    // Chuẩn bị dữ liệu để cập nhật
    const productData = {
      category_id: category_id !== undefined ? category_id : existingProduct.category_id,
      name: name || existingProduct.name,
      slug: newSlug, // <-- Sử dụng slug mới
      code: code ? code.toUpperCase() : existingProduct.code,
      price: price !== undefined ? price : existingProduct.price,
      unit: unit !== undefined ? unit : existingProduct.unit,
      size: size !== undefined ? size : existingProduct.size,
      color: color !== undefined ? color : existingProduct.color,
      material: material !== undefined ? material : existingProduct.material,
      thickness: thickness !== undefined ? thickness : existingProduct.thickness,
      description: description !== undefined ? description : existingProduct.description,
      stock: stock !== undefined ? stock : existingProduct.stock,
      status: status || existingProduct.status
    };

    // Gọi hàm update trong model
    await Product.update(id, productData);

    // Xử lý upload ảnh mới (nếu có)
    if (req.files && req.files.length > 0) {
      // XÓA TẤT CẢ ẢNH CŨ trước khi thêm ảnh mới
      const currentImages = await ProductImage.findByProductId(id);
      
      // Xóa file vật lý và database
      for (const img of currentImages) {
        // Xóa file
        const filePath = path.join(__dirname, '../../', img.image_url);
        await fs.unlink(filePath).catch(err => console.log('File not found or already deleted'));
        
        // Xóa record trong database
        await ProductImage.delete(img.id);
      }

      // THÊM ẢNH MỚI
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        await ProductImage.create({
          product_id: id,
          image_url: `/images/products/${file.filename}`,
          is_main: i === 0, // Ảnh đầu tiên là main
          display_order: i + 1
        });
      }
      
      console.log(`✅ Đã thay thế ${currentImages.length} ảnh cũ bằng ${req.files.length} ảnh mới`);
    }

    // Lấy lại thông tin sản phẩm đầy đủ sau khi cập nhật
    const finalProduct = await Product.findById(id);

    res.status(200).json({
      success: true,
      message: 'Cập nhật sản phẩm thành công',
      data: finalProduct
    });
  } catch (error) {
    // Dọn dẹp file nếu có lỗi xảy ra
    if (req.files) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(err => console.error(err));
      }
    }
    next(error);
  }
};

// @desc    Xóa sản phẩm
// @route   DELETE /api/v1/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    // Xóa tất cả ảnh
    if (product.images && product.images.length > 0) {
      for (const image of product.images) {
        const imagePath = path.join(__dirname, '../../', image.image_url);
        await fs.unlink(imagePath).catch(err => console.error('Error deleting image:', err));
      }
    }

    await Product.delete(id);

    res.status(200).json({
      success: true,
      message: 'Xóa sản phẩm thành công'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cập nhật stock
// @route   PATCH /api/v1/products/:id/stock
// @access  Private/Admin
exports.updateStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    if (stock === undefined || stock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock phải là số không âm'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    const updatedProduct = await Product.updateStock(id, stock);

    res.status(200).json({
      success: true,
      message: 'Cập nhật tồn kho thành công',
      data: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy sản phẩm liên quan
// @route   GET /api/v1/products/:id/related
// @access  Public
exports.getRelatedProducts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;

    const products = await Product.getRelatedProducts(id, limit || 4);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy sản phẩm nổi bật
// @route   GET /api/v1/products/featured
// @access  Public
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const { limit } = req.query;
    const products = await Product.getFeaturedProducts(limit || 8);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy filter options
// @route   GET /api/v1/products/filters/options
// @access  Public
exports.getFilterOptions = async (req, res, next) => {
  try {
    const options = await Product.getFilterOptions();

    res.status(200).json({
      success: true,
      data: options
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PRODUCT IMAGES ====================

// @desc    Thêm ảnh cho sản phẩm
// @route   POST /api/v1/products/:id/images
// @access  Private/Admin
exports.addProductImages = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      if (req.files) {
        for (const file of req.files) {
          await fs.unlink(file.path).catch(err => console.error(err));
        }
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ít nhất 1 ảnh'
      });
    }

    const currentImages = await ProductImage.findByProductId(id);
    const images = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const image = await ProductImage.create({
        product_id: id,
        image_url: `/images/products/${file.filename}`,
        is_main: currentImages.length === 0 && i === 0,
        display_order: currentImages.length + i + 1
      });
      images.push(image);
    }

    res.status(201).json({
      success: true,
      message: 'Thêm ảnh thành công',
      data: images
    });
  } catch (error) {
    if (req.files) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(err => console.error(err));
      }
    }
    next(error);
  }
};

// @desc    Set ảnh chính
// @route   PATCH /api/v1/products/images/:imageId/set-main
// @access  Private/Admin
exports.setMainImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;

    const image = await ProductImage.setMainImage(imageId);
    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy ảnh'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Đã set ảnh chính',
      data: image
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa ảnh
// @route   DELETE /api/v1/products/images/:imageId
// @access  Private/Admin
exports.deleteProductImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;

    const image = await ProductImage.findById(imageId);
    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy ảnh'
      });
    }

    // Xóa file
    const imagePath = path.join(__dirname, '../../', image.image_url);
    await fs.unlink(imagePath).catch(err => console.error('Error deleting image:', err));

    // Xóa record
    await ProductImage.delete(imageId);

    res.status(200).json({
      success: true,
      message: 'Xóa ảnh thành công'
    });
  } catch (error) {
    next(error);
  }
};