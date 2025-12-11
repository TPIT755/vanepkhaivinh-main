const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Tạo các thư mục nếu chưa tồn tại
const createUploadDirs = () => {
  const dirs = ['./images/posts', './images/categories', './images/products', './images/banners'];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

createUploadDirs();

// Cấu hình storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = './images/posts';
    
    if (req.baseUrl.includes('/categories')) {
      uploadPath = './images/categories';
    } else if (req.baseUrl.includes('/products')) {
      uploadPath = './images/products';
    } else if (req.baseUrl.includes('/banners')) {
      uploadPath = './images/banners';
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    let prefix = 'post-';
    
    if (req.baseUrl.includes('/categories')) {
      prefix = 'category-';
    } else if (req.baseUrl.includes('/products')) {
      prefix = 'product-';
    } else if (req.baseUrl.includes('/banners')) {
      prefix = 'banner-';
    }
    
    cb(null, prefix + uniqueSuffix + ext);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file ảnh (jpeg, jpg, png, gif, webp, svg)'));
  }
};

// Upload middleware
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
    files: 10
  },
  fileFilter: fileFilter
});

module.exports = upload;