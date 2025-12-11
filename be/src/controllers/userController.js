const User = require('../models/userModel');

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private/Admin
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll(req.query);
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user
// @route   GET /api/v1/users/:id
// @access  Private/Admin
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create user
// @route   POST /api/v1/users
// @access  Private/Admin
exports.createUser = async (req, res, next) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.message === 'Email đã tồn tại trong hệ thống') {
      return res.status(400).json({ 
        success: false, 
        message: error.message 
      });
    }
    if (error.message === 'Tên, email và mật khẩu là bắt buộc') {
      return res.status(400).json({ 
        success: false, 
        message: error.message 
      });
    }
    next(error);
  }
};

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.update(req.params.id, req.body);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    // Xử lý các lỗi cụ thể
    if (error.message === 'Old password is required to change password') {
      return res.status(400).json({ 
        success: false, 
        message: 'Vui lòng nhập mật khẩu cũ để đổi mật khẩu' 
      });
    }
    if (error.message === 'Old password is incorrect') {
      return res.status(400).json({ 
        success: false, 
        message: 'Mật khẩu cũ không đúng' 
      });
    }
    if (error.message === 'Email đã tồn tại trong hệ thống') {
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res, next) => {
  try {
    const success = await User.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};