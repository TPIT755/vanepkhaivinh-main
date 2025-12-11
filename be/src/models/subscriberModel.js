const db = require('../config/database');

class Subscriber {
  /**
   * Thêm một email mới hoặc cập nhật trạng thái nếu đã tồn tại.
   * @param {string} email
   * @param {string} source
   * @returns {Promise<{subscriber: object, isNew: boolean}>}
   */
  static async subscribe(email, source = 'website') {
    try {
      const query = `
        INSERT INTO subscribers (email, status, source)
        VALUES (?, 'subscribed', ?)
        ON DUPLICATE KEY UPDATE
          status = 'subscribed',
          subscribed_at = CURRENT_TIMESTAMP,
          source = VALUES(source)
      `;
      
      const [result] = await db.query(query, [email, source]);
      
      const [rows] = await db.query('SELECT * FROM subscribers WHERE email = ?', [email]);
      
      return {
        subscriber: rows[0],
        isNew: result.affectedRows === 1, // 1 for INSERT, 2 for UPDATE
      };

    } catch (error) {
      throw error;
    }
  }

  /**
   * Lấy tất cả người đăng ký (cho Admin).
   * @param {object} options
   * @returns {Promise<Array>}
   */
  static async findAll(options = {}) {
    try {
      const { page = 1, limit = 50, status = 'subscribed', search = null } = options;
      const offset = (page - 1) * limit;

      let query = 'SELECT * FROM subscribers WHERE status = ?';
      const params = [status];

      if (search) {
        query += ' AND email LIKE ?';
        params.push(`%${search}%`);
      }

      query += ' ORDER BY subscribed_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Subscriber;