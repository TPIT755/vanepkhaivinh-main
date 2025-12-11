# Backend API for Admin Panel

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment

Create `.env` file in the root directory:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
```

### 3. Create Database Tables

Run this SQL to create the users table:

```sql
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') DEFAULT 'user',
  phone VARCHAR(20),
  address TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### 4. Create Test Admin User

You can create a test admin user in two ways:

#### Option A: Using API (Recommended)

1. Start the server:
```bash
npm run dev
```

2. Register a new admin user via API:
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@test.com",
    "password": "123456",
    "role": "admin"
  }'
```

#### Option B: Direct Database Insert

Run this SQL (password is hashed for "123456"):

```sql
INSERT INTO users (name, email, password, role, is_active) 
VALUES (
  'Admin User',
  'admin@test.com',
  '$2a$10$YourHashedPasswordHere',
  'admin',
  true
);
```

Note: The password needs to be bcrypt hashed. Use the API method instead.

### 5. Start Backend Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Server will run on: `http://localhost:3000`

## 📋 API Endpoints for Admin Panel

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/auth/me` - Get current user (requires auth)
- `PUT /api/v1/auth/profile` - Update profile (requires auth)
- `POST /api/v1/auth/change-password` - Change password (requires auth)

### Users Management (Admin)
- `GET /api/v1/users` - Get all users
- `GET /api/v1/users/:id` - Get user by ID
- `POST /api/v1/users` - Create user
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Posts
- `GET /api/v1/posts` - Get all posts
- `GET /api/v1/posts/:id` - Get post by ID
- `POST /api/v1/posts` - Create post
- `PUT /api/v1/posts/:id` - Update post
- `DELETE /api/v1/posts/:id` - Delete post

### Products
- `GET /api/v1/products` - Get all products
- `GET /api/v1/products/:id` - Get product by ID
- `POST /api/v1/products` - Create product
- `PUT /api/v1/products/:id` - Update product
- `DELETE /api/v1/products/:id` - Delete product

### Categories
- `GET /api/v1/categories` - Get all categories
- `GET /api/v1/categories/:id` - Get category by ID
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/:id` - Update category
- `DELETE /api/v1/categories/:id` - Delete category

### Banners
- `GET /api/v1/banners` - Get all banners
- `DELETE /api/v1/banners/:id` - Delete banner

### Quotes
- `GET /api/v1/quotes` - Get all quote requests
- `PUT /api/v1/quotes/:id` - Update quote status
- `DELETE /api/v1/quotes/:id` - Delete quote

### Subscribers
- `GET /api/v1/subscribers` - Get all subscribers
- `DELETE /api/v1/subscribers/:id` - Delete subscriber

## 🔒 Authentication

Protected routes require JWT token in header:
```
Authorization: Bearer <your-jwt-token>
```

The admin panel automatically handles this.

## 🧪 Testing the API

### Test Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "123456"
  }'
```

Expected response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "id": 1,
    "name": "Admin User",
    "email": "admin@test.com",
    "role": "admin",
    ...
  }
}
```

### Test Protected Route
```bash
curl -X GET http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🐛 Troubleshooting

### CORS Issues
The backend is configured to allow requests from:
- `http://localhost:3000` (frontend)
- `http://localhost:3001` (admin)
- `http://localhost:3002` (other)

If you need to add more origins, edit `app.js`:
```javascript
app.use(cors({
  origin: ['http://localhost:3001', 'http://your-domain.com'],
  credentials: true,
}));
```

### Database Connection Failed
- Check MySQL is running
- Verify credentials in `.env`
- Ensure database exists

### JWT Token Invalid
- Check `JWT_SECRET` is set in `.env`
- Token expires after 7 days by default
- Change `JWT_EXPIRE` in `.env` if needed

## 📝 Notes

- Default JWT expiration: 7 days
- Passwords are hashed with bcrypt (10 rounds)
- User roles: 'user' or 'admin'
- CORS is enabled for local development

## 🚀 Production Deployment

1. Set `NODE_ENV=production` in `.env`
2. Use strong `JWT_SECRET`
3. Configure proper CORS origins
4. Use environment variables for sensitive data
5. Enable HTTPS
6. Set up proper database backups



