const db = require('../config/database');

class Product {
  // Lấy tất cả sản phẩm với phân trang
  static async findAll(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 12, 
        category_id = null,
        status = null,
        search = null,
        min_price = null,
        max_price = null,
        color = null,
        material = null,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = options;

      const offset = (page - 1) * limit;
      
      let query = `
        SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug,
          (SELECT image_url FROM product_images WHERE product_id = p.id AND is_main = TRUE LIMIT 1) as main_image,
          (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) as image_count
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE 1=1
      `;
      const params = [];

      // Filter by category
      if (category_id) {
        query += ' AND p.category_id = ?';
        params.push(category_id);
      }

      // Filter by status
      if (status) {
        query += ' AND p.status = ?';
        params.push(status);
      }

      // Search
      if (search) {
        query += ' AND (p.name LIKE ? OR p.code LIKE ? OR p.description LIKE ? OR p.material LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      // Filter by price range
      if (min_price) {
        query += ' AND p.price >= ?';
        params.push(parseFloat(min_price));
      }
      if (max_price) {
        query += ' AND p.price <= ?';
        params.push(parseFloat(max_price));
      }

      // Filter by color
      if (color) {
        query += ' AND p.color = ?';
        params.push(color);
      }

      // Filter by material
      if (material) {
        query += ' AND p.material = ?';
        params.push(material);
      }

      // Sorting
      const allowedSortFields = ['id', 'name', 'price', 'created_at', 'stock'];
      const sortField = allowedSortFields.includes(sortBy) ? `p.${sortBy}` : 'p.created_at';
      const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      query += ` ORDER BY ${sortField} ${order}`;

      // Pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);

      // Count total
      let countQuery = `
        SELECT COUNT(*) as total 
        FROM products p
        WHERE 1=1
      `;
      const countParams = [];

      if (category_id) {
        countQuery += ' AND p.category_id = ?';
        countParams.push(category_id);
      }

      if (status) {
        countQuery += ' AND p.status = ?';
        countParams.push(status);
      }

      if (search) {
        countQuery += ' AND (p.name LIKE ? OR p.code LIKE ? OR p.description LIKE ? OR p.material LIKE ?)';
        const searchPattern = `%${search}%`;
        countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      if (min_price) {
        countQuery += ' AND p.price >= ?';
        countParams.push(parseFloat(min_price));
      }

      if (max_price) {
        countQuery += ' AND p.price <= ?';
        countParams.push(parseFloat(max_price));
      }

      if (color) {
        countQuery += ' AND p.color = ?';
        countParams.push(color);
      }

      if (material) {
        countQuery += ' AND p.material = ?';
        countParams.push(material);
      }

      const [countResult] = await db.query(countQuery, countParams);
      const total = countResult[0].total;

      return {
        data: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw error;
    }
  }

  // Lấy sản phẩm theo ID với images
  static async findById(id) {
    try {
      const [rows] = await db.query(`
        SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = ?
      `, [id]);

      if (rows.length === 0) return null;

      const product = rows[0];

      // Lấy tất cả images
      const [images] = await db.query(
        'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_main DESC, display_order ASC',
        [id]
      );

      product.images = images;

      return product;
    } catch (error) {
      throw error;
    }
  }

  // Lấy sản phẩm theo code
  static async findByCode(code) {
    try {
      const [rows] = await db.query(`
        SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.code = ?
      `, [code]);

      if (rows.length === 0) return null;

      const product = rows[0];

      // Lấy images
      const [images] = await db.query(
        'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_main DESC, display_order ASC',
        [product.id]
      );

      product.images = images;

      return product;
    } catch (error) {
      throw error;
    }
  }

  // Thêm method tìm theo slug
  static async findBySlug(slug) {
    try {
      const [rows] = await db.query(`
        SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.slug = ?
      `, [slug]);

      if (rows.length === 0) return null;

      const product = rows[0];

      // Lấy images
      const [images] = await db.query(
        'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_main DESC, display_order ASC',
        [product.id]
      );

      product.images = images;

      return product;
    } catch (error) {
      throw error;
    }
  }

  // Tạo sản phẩm mới
  static async create(productData) {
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
      } = productData;

      const query = `
        INSERT INTO products 
        (category_id, name, code, price, unit, size, color, material, thickness, description, stock, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.query(query, [
        category_id || null,
        name,
        code,
        price || 0,
        unit || null,
        size || null,
        color || null,
        material || null,
        thickness || null,
        description || null,
        stock || 0,
        status || 'active'
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật sản phẩm
  static async update(id, productData) {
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
      } = productData;

      const query = `
        UPDATE products 
        SET category_id = ?, name = ?, code = ?, price = ?, unit = ?, 
            size = ?, color = ?, material = ?, thickness = ?, description = ?, 
            stock = ?, status = ?
        WHERE id = ?
      `;

      await db.query(query, [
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
        status,
        id
      ]);

      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa sản phẩm
  static async delete(id) {
    try {
      // Images sẽ tự động xóa do ON DELETE CASCADE
      const [result] = await db.query('DELETE FROM products WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật stock
  static async updateStock(id, stock) {
    try {
      await db.query('UPDATE products SET stock = ? WHERE id = ?', [stock, id]);
      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Lấy sản phẩm liên quan
 static async getRelatedProducts(productId, limit = 4) {
    try {
      const product = await this.findById(productId);
      if (!product || !product.category_id) return []; // Thêm kiểm tra category_id

      const query = `
        SELECT 
          p.id, p.name, p.slug, p.price, p.unit, -- Chỉ lấy các cột cần thiết
          (SELECT image_url FROM product_images WHERE product_id = p.id AND is_main = TRUE LIMIT 1) as main_image
        FROM products p
        WHERE p.category_id = ? AND p.id != ? AND p.status = 'active'
        ORDER BY RAND()
        LIMIT ?
      `;

      // ✅ ĐẢM BẢO LIMIT LÀ SỐ NGUYÊN
      const parsedLimit = parseInt(limit, 10);

      const [rows] = await db.query(query, [
        product.category_id,
        parseInt(productId, 10), // Đảm bảo productId cũng là số
        parsedLimit
      ]);
      
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy sản phẩm nổi bật
  static async getFeaturedProducts(limit = 8) {
    try {
      const query = `
        SELECT 
          p.*,
          c.name as category_name,
          (SELECT image_url FROM product_images WHERE product_id = p.id AND is_main = TRUE LIMIT 1) as main_image
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.status = 'active' AND p.stock > 0
        ORDER BY p.created_at DESC
        LIMIT ?
      `;

      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy filter options (colors, materials, etc.)
  static async getFilterOptions() {
    try {
      const [colors] = await db.query(
        'SELECT DISTINCT color FROM products WHERE color IS NOT NULL AND status = "active" ORDER BY color'
      );

      const [materials] = await db.query(
        'SELECT DISTINCT material FROM products WHERE material IS NOT NULL AND status = "active" ORDER BY material'
      );

      const [priceRange] = await db.query(
        'SELECT MIN(price) as min_price, MAX(price) as max_price FROM products WHERE status = "active"'
      );

      return {
        colors: colors.map(c => c.color),
        materials: materials.map(m => m.material),
        price_range: priceRange[0]
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Product;