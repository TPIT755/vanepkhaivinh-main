const db = require('../config/database');

class Banner {
  // Lấy tất cả banners với filter
  static async findAll(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 20, 
        position = null,
        status = null,
        search = null,
        sortBy = 'order_index',
        sortOrder = 'ASC'
      } = options;

      const offset = (page - 1) * limit;
      
      let query = 'SELECT * FROM banners WHERE 1=1';
      const params = [];

      // Filter by position
      if (position) {
        query += ' AND position = ?';
        params.push(position);
      }

      // Filter by status
      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      // Auto filter active banners by date
      if (status === 'active') {
        query += ' AND (start_date IS NULL OR start_date <= NOW())';
        query += ' AND (end_date IS NULL OR end_date >= NOW())';
      }

      // Search
      if (search) {
        query += ' AND (title LIKE ? OR link LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern);
      }

      // Sorting
      const allowedSortFields = ['id', 'title', 'order_index', 'created_at', 'view_count', 'click_count'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'order_index';
      const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${sortField} ${order}`;

      // Pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);

      // Count total
      let countQuery = 'SELECT COUNT(*) as total FROM banners WHERE 1=1';
      const countParams = [];

      if (position) {
        countQuery += ' AND position = ?';
        countParams.push(position);
      }

      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
        
        if (status === 'active') {
          countQuery += ' AND (start_date IS NULL OR start_date <= NOW())';
          countQuery += ' AND (end_date IS NULL OR end_date >= NOW())';
        }
      }

      if (search) {
        countQuery += ' AND (title LIKE ? OR link LIKE ?)';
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

  // Lấy banners theo position (Public - for display)
  static async findByPosition(position) {
    try {
      const query = `
        SELECT * FROM banners 
        WHERE position = ? 
        AND status = 'active'
        AND (start_date IS NULL OR start_date <= NOW())
        AND (end_date IS NULL OR end_date >= NOW())
        ORDER BY order_index ASC
      `;
      const [rows] = await db.query(query, [position]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy banner theo ID
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM banners WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Tạo banner mới
  static async create(bannerData) {
    try {
      const {
        title,
        image_url,
        link,
        position,
        order_index,
        status,
        start_date,
        end_date
      } = bannerData;

      const query = `
        INSERT INTO banners 
        (title, image_url, link, position, order_index, status, start_date, end_date) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.query(query, [
        title,
        image_url,
        link || null,
        position || 'home_hero',
        order_index || 0,
        status || 'active',
        start_date || null,
        end_date || null
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật banner
  static async update(id, bannerData) {
    try {
      const {
        title,
        image_url,
        link,
        position,
        order_index,
        status,
        start_date,
        end_date
      } = bannerData;

      const query = `
        UPDATE banners 
        SET title = ?, image_url = ?, link = ?, position = ?, 
            order_index = ?, status = ?, start_date = ?, end_date = ?
        WHERE id = ?
      `;

      await db.query(query, [
        title,
        image_url,
        link,
        position,
        order_index,
        status,
        start_date,
        end_date,
        id
      ]);

      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa banner
  static async delete(id) {
    try {
      const [result] = await db.query('DELETE FROM banners WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Tăng view count
  static async incrementViewCount(id) {
    try {
      await db.query('UPDATE banners SET view_count = view_count + 1 WHERE id = ?', [id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Tăng click count
  static async incrementClickCount(id) {
    try {
      await db.query('UPDATE banners SET click_count = click_count + 1 WHERE id = ?', [id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật thứ tự (reorder)
  static async reorder(orders) {
    try {
      const connection = await db.getConnection();
      await connection.beginTransaction();

      try {
        for (const order of orders) {
          await connection.query(
            'UPDATE banners SET order_index = ? WHERE id = ?',
            [order.order_index, order.id]
          );
        }

        await connection.commit();
        connection.release();
        return true;
      } catch (error) {
        await connection.rollback();
        connection.release();
        throw error;
      }
    } catch (error) {
      throw error;
    }
  }

  // Lấy thống kê
  static async getStatistics() {
    try {
      const query = `
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive_count,
          SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled_count,
          SUM(view_count) as total_views,
          SUM(click_count) as total_clicks,
          AVG(click_count / NULLIF(view_count, 0) * 100) as avg_ctr
        FROM banners
      `;
      const [result] = await db.query(query);
      return result[0];
    } catch (error) {
      throw error;
    }
  }

  // Lấy banner có hiệu suất cao nhất
 static async getTopPerforming(limit = 5) {
  try {
    // Ép kiểu và validate limit (phải là số nguyên dương)
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 5));

    const query = `
      SELECT *,
             (click_count / NULLIF(view_count, 0) * 100) as ctr,
             click_count + view_count as engagement
      FROM banners
      WHERE status = 'active'
      ORDER BY engagement DESC
      LIMIT ?
    `;

    const [rows] = await db.query(query, [safeLimit]);
    return rows;
  } catch (error) {
    console.error('Error in getTopPerforming:', error);
    throw new Error('Failed to fetch top performing banners');
  }
}

  // Kiểm tra và cập nhật status tự động (scheduled -> active/inactive)
  static async updateScheduledBanners() {
    try {
      // Activate banners that should be active now
      await db.query(`
        UPDATE banners 
        SET status = 'active' 
        WHERE status = 'scheduled' 
        AND start_date <= NOW() 
        AND (end_date IS NULL OR end_date >= NOW())
      `);

      // Deactivate expired banners
      await db.query(`
        UPDATE banners 
        SET status = 'inactive' 
        WHERE status = 'active' 
        AND end_date IS NOT NULL 
        AND end_date < NOW()
      `);

      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Banner;