const db = require('../config/database');

class Post {
  // Lấy tất cả bài viết với phân trang
  static async findAll(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        status = null, 
        search = null,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = options;

      const offset = (page - 1) * limit;
      
      let query = 'SELECT * FROM posts WHERE 1=1';
      const params = [];

      // Filter by status
      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      // Search
      if (search) {
        query += ' AND (title LIKE ? OR content LIKE ? OR author LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern);
      }

      // Sorting
      const allowedSortFields = ['id', 'title', 'created_at', 'updated_at', 'view_count'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
      const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      query += ` ORDER BY ${sortField} ${order}`;

      // Pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);

      // Count total
      let countQuery = 'SELECT COUNT(*) as total FROM posts WHERE 1=1';
      const countParams = [];

      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
      }

      if (search) {
        countQuery += ' AND (title LIKE ? OR content LIKE ? OR author LIKE ?)';
        const searchPattern = `%${search}%`;
        countParams.push(searchPattern, searchPattern, searchPattern);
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

  // Lấy bài viết theo ID
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết theo slug
  static async findBySlug(slug) {
    try {
      const [rows] = await db.query('SELECT * FROM posts WHERE slug = ?', [slug]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Tạo bài viết mới
  static async create(postData) {
    try {
      const {
        title,
        slug,
        excerpt,
        content,
        cover_image,
        author,
        status,
        seo_title,
        seo_description,
        seo_keywords
      } = postData;

      const query = `
        INSERT INTO posts 
        (title, slug, excerpt, content, cover_image, author, status, seo_title, seo_description, seo_keywords) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.query(query, [
        title,
        slug,
        excerpt || null,
        content,
        cover_image || null,
        author,
        status || 'draft',
        seo_title || title,
        seo_description || excerpt,
        seo_keywords || null
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật bài viết
  static async update(id, postData) {
    try {
      const {
        title,
        slug,
        excerpt,
        content,
        cover_image,
        author,
        status,
        seo_title,
        seo_description,
        seo_keywords
      } = postData;

      const query = `
        UPDATE posts 
        SET title = ?, slug = ?, excerpt = ?, content = ?, cover_image = ?, 
            author = ?, status = ?, seo_title = ?, seo_description = ?, seo_keywords = ?
        WHERE id = ?
      `;

      await db.query(query, [
        title,
        slug,
        excerpt,
        content,
        cover_image,
        author,
        status,
        seo_title,
        seo_description,
        seo_keywords,
        id
      ]);

      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa bài viết
  static async delete(id) {
    try {
      const [result] = await db.query('DELETE FROM posts WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Tăng view count
  static async incrementViewCount(id) {
    try {
      await db.query('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết phổ biến
static async getRelatedProducts(productId, limit = 4) {
    try {
      const product = await this.findById(productId);
      if (!product) return [];

      const query = `
        SELECT 
          p.*,
          c.name as category_name,
          (SELECT image_url FROM product_images WHERE product_id = p.id AND is_main = TRUE LIMIT 1) as main_image
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.category_id = ? AND p.id != ? AND p.status = 'active'
        ORDER BY RAND()
        LIMIT ?
      `;

      const [rows] = await db.query(query, [product.category_id, productId, parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết phổ biến
  static async getPopular(limit = 5) {
    try {
      const query = `
        SELECT * FROM posts 
        WHERE status = 'published' 
        ORDER BY view_count DESC 
        LIMIT ?
      `;
      const [rows] = await db.query(query, [parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết mới nhất
  static async getLatest(limit = 5) {
    try {
      const query = `
        SELECT * FROM posts 
        WHERE status = 'published' 
        ORDER BY created_at DESC 
        LIMIT ?
      `;
      const [rows] = await db.query(query, [parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết liên quan (cùng category)
  static async getRelatedPosts(postId, limit = 4) {
    try {
      const post = await this.findById(postId);
      if (!post) return [];

      const query = `
        SELECT * FROM posts 
        WHERE category_id = ? AND id != ? AND status = 'published'
        ORDER BY created_at DESC 
        LIMIT ?
      `;

      const [rows] = await db.query(query, [post.category_id, postId, parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Tìm kiếm bài viết
  static async search(keyword, limit = 10) {
    try {
      const query = `
        SELECT * FROM posts 
        WHERE status = 'published' 
        AND (title LIKE ? OR content LIKE ? OR excerpt LIKE ?)
        ORDER BY created_at DESC 
        LIMIT ?
      `;
      
      const searchPattern = `%${keyword}%`;
      const [rows] = await db.query(query, [
        searchPattern, 
        searchPattern, 
        searchPattern, 
        parseInt(limit)
      ]);
      
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết theo category
  static async getByCategory(categoryId, limit = 10) {
    try {
      const query = `
        SELECT * FROM posts 
        WHERE category_id = ? AND status = 'published'
        ORDER BY created_at DESC 
        LIMIT ?
      `;
      
      const [rows] = await db.query(query, [categoryId, parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy bài viết trending (nhiều view trong 7 ngày qua)
  static async getTrending(limit = 5) {
    try {
      const query = `
        SELECT * FROM posts 
        WHERE status = 'published' 
        AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY view_count DESC 
        LIMIT ?
      `;
      
      const [rows] = await db.query(query, [parseInt(limit)]);
      return rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Post;