// models/userModel.js

const db = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  /**
   * Tạo user mới (có phone, address)
   */
  static async create(userData) {
    try {
      const { name, email, password, role, phone, address, status } = userData;

      console.log('📝 Creating user with role:', role);

      // Validate required fields
      if (!name || !email || !password) {
        throw new Error('Tên, email và mật khẩu là bắt buộc');
      }

      // Chuyển đổi status sang is_active
      const is_active = status === 'inactive' ? false : true;

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const query = `
        INSERT INTO users (name, email, password, role, phone, address, is_active) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      const roleValue = role || 'user'; // Default to 'user' if not provided

      console.log('📝 Inserting user with role value:', roleValue);

      const [result] = await db.query(query, [
        name,
        email,
        hashedPassword,
        roleValue,
        phone || null,
        address || null,
        is_active
      ]);

      return await this.findById(result.insertId);
    } catch (error) {
      console.error('❌ Create user error:', error.message);
      // Bắt lỗi trùng email
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('Email đã tồn tại trong hệ thống');
      }
      throw error;
    }
  }

  /**
   * Tìm user theo ID (Lấy tất cả các cột, xóa password)
   */
  static async findById(id) {
    try {
      const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
      if (rows[0]) {
        delete rows[0].password; // Rất quan trọng: Không bao giờ gửi password về client
        
        // Chuyển đổi is_active (boolean) sang status (string) cho frontend
        if (rows[0].is_active !== undefined) {
          rows[0].status = rows[0].is_active ? 'active' : 'inactive';
        }
      }
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Tìm user theo email (Lấy tất cả các cột, giữ password để so sánh)
   */
  static async findByEmail(email) {
    try {
      const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * So sánh password
   */
  static async matchPassword(enteredPassword, userPassword) {
    if (!userPassword) return false;
    return await bcrypt.compare(enteredPassword, userPassword);
  }
  
  /**
   * Lấy tất cả users (Admin)
   */
  static async findAll(options = {}) {
    try {
      const { page = 1, limit = 10, search = null } = options;
      const offset = (page - 1) * limit;

      let query = 'SELECT id, name, email, role, is_active, last_login, created_at, phone, address FROM users WHERE 1=1';
      const params = [];

      if (search) {
        query += ' AND (name LIKE ? OR email LIKE ?)';
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern);
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await db.query(query, params);
      
      // Chuyển đổi is_active sang status cho tất cả users
      const usersWithStatus = rows.map(user => ({
        ...user,
        status: user.is_active ? 'active' : 'inactive'
      }));
      
      return usersWithStatus;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Cập nhật thông tin user (Admin - quyền cao hơn)
   */
  static async update(id, userData) {
    try {
      // Lấy tất cả các trường có thể có từ request body
      const { name, email, role, status, phone, address, password, oldPassword } = userData;

      console.log('📝 Updating user with role:', role);

      // Chuyển đổi status từ frontend sang is_active cho database
      const is_active = status === 'active' ? true : status === 'inactive' ? false : undefined;

      // Lấy user hiện tại (cần password để verify nếu đổi password)
      const [userRows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
      const currentUser = userRows[0];
      
      if (!currentUser) return null;

      // Nếu muốn đổi password
      if (password) {
        // Phải có oldPassword
        if (!oldPassword) {
          throw new Error('Old password is required to change password');
        }

        // Verify oldPassword
        const isPasswordMatch = await bcrypt.compare(oldPassword, currentUser.password);
        if (!isPasswordMatch) {
          throw new Error('Old password is incorrect');
        }

        // Hash password mới
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Update với password mới
        const query = `
          UPDATE users SET 
            name = ?, email = ?, role = ?, is_active = ?, phone = ?, address = ?, password = ?
          WHERE id = ?
        `;

        await db.query(query, [
          name !== undefined ? name : currentUser.name,
          email !== undefined ? email : currentUser.email,
          role !== undefined ? role : currentUser.role,
          is_active !== undefined ? is_active : currentUser.is_active,
          phone !== undefined ? phone : currentUser.phone,
          address !== undefined ? address : currentUser.address,
          hashedPassword,
          id
        ]);
      } else {
        // Update không đổi password
        const query = `
          UPDATE users SET 
            name = ?, email = ?, role = ?, is_active = ?, phone = ?, address = ?
          WHERE id = ?
        `;

        const finalRole = role !== undefined ? role : currentUser.role;
        console.log('📝 Final role value for update:', finalRole);

        await db.query(query, [
          name !== undefined ? name : currentUser.name,
          email !== undefined ? email : currentUser.email,
          finalRole,
          is_active !== undefined ? is_active : currentUser.is_active,
          phone !== undefined ? phone : currentUser.phone,
          address !== undefined ? address : currentUser.address,
          id
        ]);
      }

      return await this.findById(id);
    } catch (error) {
      console.error('❌ Update user error:', error.message);
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('Email đã tồn tại trong hệ thống');
      }
      throw error;
    }
  }

  /**
   * Xóa user (Admin)
   */
  static async delete(id) {
    try {
        const [result] = await db.query('DELETE FROM users WHERE id = ?', [id]);
        return result.affectedRows > 0;
    } catch (error) {
        throw error;
    }
  }

  // --- Các hàm cho Profile (đã có từ trước) ---
  
  static async findByIdWithPassword(id) {
    try {
      const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  static async updateProfile(id, userData) {
    try {
      const fields = [];
      const values = [];

      Object.keys(userData).forEach(key => {
        if (['name', 'phone', 'address'].includes(key)) {
          fields.push(`${key} = ?`);
          values.push(userData[key]);
        }
      });
  
      if (fields.length === 0) {
        // Trả về user hiện tại nếu không có gì để update
        return await this.findById(id);
      }
  
      fields.push('updated_at = NOW()');
      values.push(id);
  
      const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
      
      await db.query(query, values);
      
      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }
  
  static async updatePassword(id, newPassword) {
    try {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);
  
      const query = 'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?';
      await db.query(query, [hashedPassword, id]);
      
      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;