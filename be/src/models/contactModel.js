const db = require('../config/database');

class Contact {
  // Lấy tất cả tin nhắn với phân trang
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
      
      let query = 'SELECT * FROM contact_messages WHERE 1=1';
      const params = [];

      // Filter by status
      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      // Search
      if (search) {
        query += ' AND (full_name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      // Sorting
      const allowedSortFields = ['id', 'full_name', 'email', 'created_at', 'status'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
      const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      query += ` ORDER BY ${sortField} ${order}`;

      // Pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);

      // Count total
      let countQuery = 'SELECT COUNT(*) as total FROM contact_messages WHERE 1=1';
      const countParams = [];

      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
      }

      if (search) {
        countQuery += ' AND (full_name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)';
        const searchPattern = `%${search}%`;
        countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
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

  // Lấy tin nhắn
    // Lấy tin nhắn theo ID
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM contact_messages WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Tạo tin nhắn mới
  static async create(contactData) {
    try {
      const {
        full_name,
        email,
        phone,
        subject,
        message,
        ip_address,
        user_agent
      } = contactData;

      const query = `
        INSERT INTO contact_messages 
        (full_name, email, phone, subject, message, ip_address, user_agent, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, 'new')
      `;

      const [result] = await db.query(query, [
        full_name,
        email,
        phone || null,
        subject,
        message,
        ip_address || null,
        user_agent || null
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật trạng thái
  static async updateStatus(id, status) {
    try {
      const query = 'UPDATE contact_messages SET status = ? WHERE id = ?';
      await db.query(query, [status, id]);
      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa tin nhắn
  static async delete(id) {
    try {
      const [result] = await db.query('DELETE FROM contact_messages WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Thống kê theo status
  static async getStatistics() {
    try {
      const query = `
        SELECT 
          status,
          COUNT(*) as count
        FROM contact_messages
        GROUP BY status
      `;
      const [rows] = await db.query(query);
      
      const stats = {
        new: 0,
        read: 0,
        replied: 0,
        archived: 0,
        total: 0
      };

      rows.forEach(row => {
        stats[row.status] = row.count;
        stats.total += row.count;
      });

      return stats;
    } catch (error) {
      throw error;
    }
  }

  // Lấy tin nhắn mới nhất
  static async getRecent(limit = 5) {
    try {
      const query = `
        SELECT * FROM contact_messages 
        ORDER BY created_at DESC 
        LIMIT ?
      `;
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Đánh dấu đã đọc
  static async markAsRead(id) {
    try {
      return await this.updateStatus(id, 'read');
    } catch (error) {
      throw error;
    }
  }

  // Đánh dấu đã trả lời
  static async markAsReplied(id) {
    try {
      return await this.updateStatus(id, 'replied');
    } catch (error) {
      throw error;
    }
  }

  // Lưu trữ (archive)
  static async archive(id) {
    try {
      return await this.updateStatus(id, 'archived');
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Contact;