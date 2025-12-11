const db = require('../config/database');

class Category {
  // Lấy tất cả danh mục
  static async findAll(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 20, 
        search = null,
        isActive = null,
        parentId = null,
        sortBy = 'display_order',
        sortOrder = 'ASC'
      } = options;

      const offset = (page - 1) * limit;
      
      let query = 'SELECT * FROM categories WHERE 1=1';
      const params = [];

      // Filter by active status
      if (isActive !== null) {
        query += ' AND is_active = ?';
        params.push(isActive);
      }

      // Filter by parent_id
      if (parentId !== null) {
        if (parentId === 'null' || parentId === 0) {
          query += ' AND parent_id IS NULL';
        } else {
          query += ' AND parent_id = ?';
          params.push(parentId);
        }
      }

      // Search
      if (search) {
        query += ' AND (name LIKE ? OR description LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern);
      }

      // Sorting
      const allowedSortFields = ['id', 'name', 'display_order', 'created_at'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'display_order';
      const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${sortField} ${order}`;

      // Pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);

      // Count total
      let countQuery = 'SELECT COUNT(*) as total FROM categories WHERE 1=1';
      const countParams = [];

      if (isActive !== null) {
        countQuery += ' AND is_active = ?';
        countParams.push(isActive);
      }

      if (parentId !== null) {
        if (parentId === 'null' || parentId === 0) {
          countQuery += ' AND parent_id IS NULL';
        } else {
          countQuery += ' AND parent_id = ?';
          countParams.push(parentId);
        }
      }

      if (search) {
        countQuery += ' AND (name LIKE ? OR description LIKE ?)';
        const searchPattern = `%${search}%`;
        countParams.push(searchPattern, searchPattern);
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

  // Lấy danh mục theo ID
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Lấy danh mục theo slug
  static async findBySlug(slug) {
    try {
      const [rows] = await db.query('SELECT * FROM categories WHERE slug = ?', [slug]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Lấy danh mục cha (parent categories)
  static async getParentCategories() {
    try {
      const query = `
        SELECT * FROM categories 
        WHERE parent_id IS NULL AND is_active = TRUE
        ORDER BY display_order ASC
      `;
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy danh mục con (children categories)
  static async getChildrenCategories(parentId) {
    try {
      const query = `
        SELECT * FROM categories 
        WHERE parent_id = ? AND is_active = TRUE
        ORDER BY display_order ASC
      `;
      const [rows] = await db.query(query, [parentId]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy cây danh mục (category tree)
  static async getCategoryTree() {
    try {
      // Lấy tất cả danh mục
      const [categories] = await db.query(
        'SELECT * FROM categories WHERE is_active = TRUE ORDER BY display_order ASC'
      );

      // Tạo map để tra cứu nhanh
      const categoryMap = {};
      categories.forEach(cat => {
        categoryMap[cat.id] = { ...cat, children: [] };
      });

      // Xây dựng cây
      const tree = [];
      categories.forEach(cat => {
        if (cat.parent_id === null) {
          tree.push(categoryMap[cat.id]);
        } else if (categoryMap[cat.parent_id]) {
          categoryMap[cat.parent_id].children.push(categoryMap[cat.id]);
        }
      });

      return tree;
    } catch (error) {
      throw error;
    }
  }

  // Tạo danh mục mới
  static async create(categoryData) {
    try {
      const {
        name,
        slug,
        description,
        parent_id,
        image,
        is_active,
        display_order
      } = categoryData;

      const query = `
        INSERT INTO categories 
        (name, slug, description, parent_id, image, is_active, display_order) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.query(query, [
        name,
        slug,
        description || null,
        parent_id || null,
        image || null,
        is_active !== undefined ? is_active : true,
        display_order || 0
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật danh mục
  static async update(id, categoryData) {
    try {
      const {
        name,
        slug,
        description,
        parent_id,
        image,
        is_active,
        display_order
      } = categoryData;

      const query = `
        UPDATE categories 
        SET name = ?, slug = ?, description = ?, parent_id = ?, 
            image = ?, is_active = ?, display_order = ?
        WHERE id = ?
      `;

      await db.query(query, [
        name,
        slug,
        description,
        parent_id,
        image,
        is_active,
        display_order,
        id
      ]);

      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa danh mục
  static async delete(id) {
    try {
      // Kiểm tra xem có danh mục con không
      const [children] = await db.query(
        'SELECT COUNT(*) as count FROM categories WHERE parent_id = ?',
        [id]
      );

      if (children[0].count > 0) {
        throw new Error('Không thể xóa danh mục có danh mục con');
      }

      // Kiểm tra xem có bài viết nào thuộc danh mục này không
      const [posts] = await db.query(
        'SELECT COUNT(*) as count FROM posts WHERE category_id = ?',
        [id]
      );

      if (posts[0].count > 0) {
        throw new Error('Không thể xóa danh mục đang có bài viết');
      }

      const [result] = await db.query('DELETE FROM categories WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Đếm số bài viết theo danh mục
  static async getPostCount(categoryId) {
    try {
      const query = `
        SELECT COUNT(*) as post_count 
        FROM posts 
        WHERE category_id = ? AND status = 'published'
      `;
      const [result] = await db.query(query, [categoryId]);
      return result[0].post_count;
    } catch (error) {
      throw error;
    }
  }

  // Lấy danh mục với số lượng bài viết
  static async getCategoriesWithPostCount() {
    try {
      const query = `
        SELECT 
          c.*,
          COUNT(p.id) as post_count
        FROM categories c
        LEFT JOIN posts p ON c.id = p.category_id AND p.status = 'published'
        WHERE c.is_active = TRUE
        GROUP BY c.id
        ORDER BY c.display_order ASC
      `;
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Category;