const { body, validationResult } = require('express-validator');

exports.validatePost = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title không được để trống')
    .isLength({ min: 3, max: 255 })
    .withMessage('Title phải từ 3-255 ký tự'),
  
  body('content')
    .notEmpty()
    .withMessage('Content không được để trống')
    .custom((value) => {
      // Strip HTML tags để kiểm tra độ dài thực tế
      const textOnly = value.replace(/<[^>]*>/g, '').trim();
      if (textOnly.length < 10) {
        throw new Error('Content phải có ít nhất 10 ký tự');
      }
      return true;
    }),
  
  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author không được để trống')
    .isLength({ max: 100 })
    .withMessage('Author không được quá 100 ký tự'),
  
  body('status')
    .optional()
    .isIn(['draft', 'published', 'archived'])
    .withMessage('Status phải là: draft, published hoặc archived'),
  
  body('excerpt')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Excerpt không được quá 500 ký tự'),
  
  body('seo_title')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('SEO Title không được quá 255 ký tự'),
  
  body('seo_description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('SEO Description không được quá 500 ký tự'),
  
  body('seo_keywords')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('SEO Keywords không được quá 255 ký tự'),

  // Middleware kiểm tra kết quả validation
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('❌ Validation errors:', errors.array());
      console.error('📦 Request body:', req.body);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
          value: err.value
        }))
      });
    }
    next();
  }
];

exports.validateCategory = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Tên danh mục không được để trống')
    .isLength({ min: 2, max: 100 })
    .withMessage('Tên danh mục phải từ 2-100 ký tự'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Mô tả không được quá 500 ký tự'),
  
  body('parent_id')
    .optional()
    .isInt()
    .withMessage('Parent ID phải là số nguyên'),
  
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active phải là boolean'),
  
  body('display_order')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Display order phải là số nguyên không âm'),

  // Middleware kiểm tra kết quả validation
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    }
    next();
  }
];

exports.validateContact = [
  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Họ tên không được để trống')
    .isLength({ min: 2, max: 100 })
        .matches(/^[a-zA-ZÀ-ỹ\s]+$/)
    .withMessage('Họ tên chỉ được chứa chữ cái và khoảng trắng'),
  
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email không được để trống')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),
  
  body('phone')
    .optional()
    .trim()
    .matches(/^[0-9+\-\s()]+$/)
    .withMessage('Số điện thoại không hợp lệ')
    .isLength({ min: 10, max: 20 })
    .withMessage('Số điện thoại phải từ 10-20 ký tự'),
  
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Chủ đề không được để trống')
    .isLength({ min: 5, max: 255 })
    .withMessage('Chủ đề phải từ 5-255 ký tự'),
  
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Nội dung tin nhắn không được để trống')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Nội dung tin nhắn phải từ 10-5000 ký tự'),

  // Middleware kiểm tra kết quả validation
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    }
    next();
  }
];

exports.validateProduct = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Tên sản phẩm không được để trống')
    .isLength({ min: 3, max: 255 })
    .withMessage('Tên sản phẩm phải từ 3-255 ký tự'),
  
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Mã sản phẩm không được để trống')
    .isLength({ min: 2, max: 50 })
    .withMessage('Mã sản phẩm phải từ 2-50 ký tự')
    .customSanitizer(value => value ? value.toUpperCase() : value)
    .matches(/^[A-Za-z0-9\-]+$/)
    .withMessage('Mã sản phẩm chỉ được chứa chữ cái, số và dấu gạch ngang'),
  
  body('price')
    .notEmpty()
    .withMessage('Giá sản phẩm không được để trống')
    .customSanitizer(value => {
      if (typeof value === 'string') {
        return parseFloat(value);
      }
      return value;
    })
    .isFloat({ min: 0 })
    .withMessage('Giá sản phẩm phải là số không âm'),

  body('stock')
    .optional()
    .customSanitizer(value => {
      if (typeof value === 'string') {
        return parseInt(value);
      }
      return value;
    })
    .isInt({ min: 0 })
    .withMessage('Số lượng tồn kho phải là số nguyên không âm'),

  body('category_id')
    .optional({ nullable: true })
    .customSanitizer(value => {
      if (value === '' || value === 'null' || value === 'undefined') return null;
      return value;
    }),

  // Middleware kiểm tra kết quả validation
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    }
    next();
  }
];

exports.validateBanner = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề banner không được để trống')
    .isLength({ min: 3, max: 255 })
    .withMessage('Tiêu đề phải từ 3-255 ký tự'),
  
  body('link')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Link không được quá 255 ký tự'),
  
  body('position')
    .optional()
    .isIn(['home_hero', 'home_middle', 'sidebar', 'footer', 'popup'])
    .withMessage('Position phải là: home_hero, home_middle, sidebar, footer hoặc popup'),
  
  body('order_index')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Order index phải là số nguyên không âm'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'scheduled'])
    .withMessage('Status phải là: active, inactive hoặc scheduled'),
  
  body('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date phải là định dạng ngày hợp lệ'),
  
  body('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date phải là định dạng ngày hợp lệ')
    .custom((value, { req }) => {
      if (req.body.start_date && value) {
        const start = new Date(req.body.start_date);
        const end = new Date(value);
        if (end <= start) {
          throw new Error('End date phải sau start date');
        }
      }
      return true;
    }),

  // Middleware kiểm tra kết quả validation
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    }
    next();
  }
];