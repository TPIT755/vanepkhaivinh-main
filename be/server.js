require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();

// ✅ 1. CORS PHẢI ĐẶT TRƯỚC TIÊN - QUAN TRỌNG NHẤT!
app.use(cors({
  origin: ['http://localhost:3001', 'http://localhost:3000','http://localhost:3002'], 
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Authorization'],
  optionsSuccessStatus: 200
}));

// ✅ 2. Body parser
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/images', express.static(path.join(__dirname, 'images')));

// ✅ 3. Logging middleware - Debug requests
app.use((req, res, next) => {
  
  next();
});

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      posts: '/api/v1/posts',
      categories: '/api/v1/categories',
      contacts: '/api/v1/contacts',
      products: '/api/v1/products',
      banners: '/api/v1/banners',
      auth: '/api/v1/auth',
    }
  });
});

// Routes
try {
  const postRoutes = require('./src/routes/postRoutes');
  const categoryRoutes = require('./src/routes/categoryRoutes');
  const productRoutes = require('./src/routes/productRoutes');
  const bannerRoutes = require('./src/routes/bannerRoutes');
  const authRoutes = require('./src/routes/authRoutes');
  const userRoutes = require('./src/routes/userRoutes');
  const quoteRoutes = require('./src/routes/quoteRoutes');
  const subscriberRoutes = require('./src/routes/subscriberRoutes');

  app.use('/api/v1/subscribers', subscriberRoutes);
  app.use('/api/v1/posts', postRoutes);
  app.use('/api/v1/categories', categoryRoutes);
  app.use('/api/v1/products', productRoutes);
  app.use('/api/v1/banners', bannerRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/quotes', quoteRoutes);

  console.log(' All routes loaded successfully');
} catch (error) {
  console.error(' Error loading routes:', error.message);
  console.error(error.stack);
}

// 404 handler
app.use((req, res) => {
  console.log(' 404 Not Found:', req.method, req.path);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// ✅ Error handling - ĐẢM BẢO LUÔN TRẢ VỀ JSON
app.use((err, req, res, next) => {

  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  
});

module.exports = app;