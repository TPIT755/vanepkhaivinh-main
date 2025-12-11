// src/models/quoteModel.js
const db = require('../config/database');

class Quote {
  // Tạo yêu cầu báo giá mới (gồm cả quote items)
  static async create(quoteData) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert vào bảng quotes
      const {
        fullName, email, phone, company, address,
        projectType, projectScale, expectedDate, budget,
        message, products, totalEstimate, submittedAt
      } = quoteData;

      const quoteQuery = `
        INSERT INTO quotes (full_name, email, phone, company, address, project_type, project_scale, expected_date, budget, message, total_estimate, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const [quoteResult] = await connection.query(quoteQuery, [
        fullName, email, phone, company || null, address || null,
        projectType || null, projectScale || null, expectedDate || null, budget || null,
        message || null, totalEstimate || 0, submittedAt
      ]);

      const quoteId = quoteResult.insertId;

      // 2. Insert vào bảng quote_items
      if (products && products.length > 0) {
        const itemsQuery = `
          INSERT INTO quote_items (quote_id, product_id, quantity, note)
          VALUES ?
        `;
        const itemsValues = products.map(item => [
          quoteId,
          item.productId,
          item.quantity,
          item.note || null
        ]);
        await connection.query(itemsQuery, [itemsValues]);
      }

      await connection.commit();
      return await this.findById(quoteId);

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Lấy yêu cầu báo giá theo ID (gồm cả items)
static async findById(id) {
    try {
      const [quoteRows] = await db.query('SELECT * FROM quotes WHERE id = ?', [id]);
      if (quoteRows.length === 0) return null;

      const quote = quoteRows[0];

      // ✅ Lấy thông tin products cho quote items với image từ product_images
      const [itemRows] = await db.query(`
        SELECT 
            qi.*, 
            p.name as product_name,
            p.slug as product_sku,
            p.price as product_price,
            (SELECT image_url FROM product_images WHERE product_id = p.id AND is_main = TRUE LIMIT 1) as product_image
        FROM quote_items qi
        LEFT JOIN products p ON qi.product_id = p.id
        WHERE qi.quote_id = ?
      `, [id]);

      quote.products = itemRows;
      return quote;
    } catch (error) {
      // Ném lỗi để controller có thể bắt và xử lý
      throw error;
    }
  }

  // Lấy tất cả yêu cầu báo giá (Admin)
  static async findAll(options = {}) {
    try {
      const { page = 1, limit = 10, status = null, search = null } = options;
      const offset = (page - 1) * limit;

      let query = 'SELECT * FROM quotes WHERE 1=1';
      const params = [];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }
      if (search) {
        query += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern);
      }

      query += ' ORDER BY submitted_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật trạng thái
  static async updateStatus(id, status) {
    try {
      const query = 'UPDATE quotes SET status = ? WHERE id = ?';
      await db.query(query, [status, id]);
      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // Xóa yêu cầu báo giá
  static async delete(id) {
    try {
      // quote_items sẽ tự xóa do ON DELETE CASCADE
      const [result] = await db.query('DELETE FROM quotes WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Quote;