const db = require('../config/database');

class ProductImage {
  // Lấy tất cả images của 1 product
  static async findByProductId(productId) {
    try {
      const [rows] = await db.query(
        'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_main DESC, display_order ASC',
        [productId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Lấy image theo ID
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM product_images WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Thêm image mới
  static async create(imageData) {
    try {
      const { product_id, image_url, is_main, display_order } = imageData;

      // Nếu là main image, set tất cả images khác của product này thành non-main
      if (is_main) {
        await db.query(
          'UPDATE product_images SET is_main = FALSE WHERE product_id = ?',
          [product_id]
        );
      }

      const query = `
        INSERT INTO product_images 
        (product_id, image_url, is_main, display_order) 
        VALUES (?, ?, ?, ?)
      `;

      const [result] = await db.query(query, [
        product_id,
        image_url,
        is_main || false,
        display_order || 0
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  // Set main image
  static async setMainImage(imageId) {
    try {
      const image = await this.findById(imageId);
      if (!image) return null;

      // Set all images of this product to non-main
      await db.query(
        'UPDATE product_images SET is_main = FALSE WHERE product_id = ?',
        [image.product_id]
      );

      // Set this image as main
      await db.query(
        'UPDATE product_images SET is_main = TRUE WHERE id = ?',
        [imageId]
      );

      return await this.findById(imageId);
    } catch (error) {
      throw error;
    }
  }

  // Xóa image
  static async delete(id) {
    try {
      const [result] = await db.query('DELETE FROM product_images WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Xóa tất cả images của 1 product
  static async deleteByProductId(productId) {
    try {
      const [result] = await db.query('DELETE FROM product_images WHERE product_id = ?', [productId]);
      return result.affectedRows;
    } catch (error) {
      throw error;
    }
  }

  // Cập nhật display order
  static async updateDisplayOrder(imageId, displayOrder) {
    try {
      await db.query(
        'UPDATE product_images SET display_order = ? WHERE id = ?',
        [displayOrder, imageId]
      );
      return await this.findById(imageId);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ProductImage;