const User = require('../models/userModel');
const jwt = require('jsonwebtoken');

// Hàm tạo token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Login
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide email and password' 
      });
    }

    // Tìm user
    const user = await User.findByEmail(email);

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const isMatch = await User.matchPassword(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Tạo token
    const token = generateToken(user.id);
    
    // Lấy user profile
    const userProfile = await User.findById(user.id);

    const responseData = {
      success: true,
      token,
      data: userProfile,
    };

    return res.status(200).json(responseData);
  } catch (error) {
    console.error('❌ LOGIN ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Register
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    console.log('📝 REGISTER REQUEST:', req.body);
    
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    const userExists = await User.findByEmail(email);
    if (userExists) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user.id);

    console.log('✅ User registered:', user);

    return res.status(201).json({
      success: true,
      token,
      data: user,
    });
  } catch (error) {
    console.error('❌ REGISTER ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get Me
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    console.log('👤 GET ME REQUEST, User ID:', req.user?.id);
    
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('❌ GET ME ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
}; // ← ĐÃ SỬA: Đóng đúng hàm getMe

// @desc    Update Profile
// @route   PUT /api/v1/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    console.log('📝 UPDATE PROFILE REQUEST:', req.body);
    console.log('👤 User ID:', req.user.id);
    
    const { name, phone, address } = req.body;

    // Validate
    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Name is required',
      });
    }

    // Chuẩn bị data update
    const updateData = {
      name: name.trim(),
    };

    // Optional fields
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (address !== undefined) updateData.address = address?.trim() || null;

    // Update user
    const updatedUser = await User.updateProfile(req.user.id, updateData);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    console.log('✅ Profile updated:', updatedUser);

    return res.status(200).json({
      success: true,
      data: updatedUser,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('❌ UPDATE PROFILE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Change Password
// @route   POST /api/v1/auth/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    console.log('🔒 CHANGE PASSWORD REQUEST');
    console.log('👤 User ID:', req.user.id);
    
    const { currentPassword, newPassword } = req.body;

    // Validate
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current password and new password',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
    }

    // Get user with password
    const user = await User.findByIdWithPassword(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Verify current password
    const isMatch = await User.matchPassword(currentPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Update password
    await User.updatePassword(req.user.id, newPassword);

    console.log('✅ Password changed successfully');

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('❌ CHANGE PASSWORD ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};