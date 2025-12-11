require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');


const app = express();

// CORS configuration - allow admin panel and frontend
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'], // FE + Admin FE
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Authorization'],
  optionsSuccessStatus: 200
}));
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/images', express.static(path.join(__dirname, 'images')));

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    version: '1.0.0',
    endpoints: {
      posts: '/api/v1/posts',
      categories: '/api/v1/categories',
      contacts: '/api/v1/contacts',
      products: '/api/v1/products',
      banners: '/api/v1/banners',
      auth : '/api/v1/auth',
    }
  });
});

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
try {
  const postRoutes = require('./src/routes/postRoutes');
  const categoryRoutes = require('./src/routes/categoryRoutes');
  // const contactRoutes = require('./src/routes/contactRoutes');
  const productRoutes = require('./src/routes/productRoutes');
  const bannerRoutes = require('./src/routes/bannerRoutes');
  const authRoutes = require('./src/routes/authRoutes');
  const userRoutes = require('./src/routes/userRoutes');
  const quoteRoutes = require('./src/routes/quoteRoutes');
  const subscriberRoutes = require('./src/routes/subscriberRoutes');
  
  app.use('/api/v1/subscribers', subscriberRoutes);
  app.use('/api/v1/posts', postRoutes);
  app.use('/api/v1/categories', categoryRoutes);
  // app.use('/api/v1/contacts', contactRoutes); 
  app.use('/api/v1/products', productRoutes);
  app.use('/api/v1/banners', bannerRoutes);
  app.use('/api/v1/auth', authRoutes); // Cho đăng ký, đăng nhập
  app.use('/api/v1/users', userRoutes); // Cho admin quản lý
  app.use('/api/v1/quotes', quoteRoutes); // Cho quản lý yêu cầu báo giá


  console.log(' All routes loaded successfully');
} catch (error) {
  console.error(' Error loading routes:', error.message);
  console.error(error.stack);
}

// 404 handler
app.use((req, res) => {
  console.log('404 - Route not found:', req.method, req.path);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// Error handling
const errorHandler = require('./src/middlewares/errorHandler');
app.use(errorHandler);

module.exports = app;