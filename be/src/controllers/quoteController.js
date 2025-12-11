// src/controllers/quoteController.js
const Quote = require('../models/quoteModel');

// @desc    Tạo yêu cầu báo giá mới
// @route   POST /api/v1/quotes
// @access  Public
exports.createQuote = async (req, res, next) => {
  try {
    const { fullName, email, phone, projectType, products } = req.body;
    if (!fullName || !email || !phone || !projectType || !products || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ thông tin bắt buộc và chọn ít nhất một sản phẩm.'
      });
    }
    
    // ✅ CHUẨN BỊ DỮ LIỆU TRƯỚC KHI GỌI MODEL
    const quoteData = {
      ...req.body,
      submittedAt: new Date(), // Sử dụng new Date() để server tự quyết định thời gian
      // Hoặc nếu muốn dùng thời gian từ client
      // submittedAt: req.body.submittedAt ? new Date(req.body.submittedAt) : new Date(),
      // expectedDate: req.body.expectedDate ? new Date(req.body.expectedDate) : null
    };

    const newQuote = await Quote.create(quoteData);

    res.status(201).json({
      success: true,
      message: 'Gửi yêu cầu báo giá thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất.',
      data: newQuote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy tất cả yêu cầu báo giá (Admin)
// @route   GET /api/v1/quotes
// @access  Private/Admin
exports.getAllQuotes = async (req, res, next) => {
  try {
    const quotes = await Quote.findAll(req.query);
    res.status(200).json({
      success: true,
      count: quotes.length,
      data: quotes
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy yêu cầu báo giá theo ID (Admin)
// @route   GET /api/v1/quotes/:id
// @access  Private/Admin
exports.getQuoteById = async (req, res, next) => {
  try {
    const quote = await Quote.findById(req.params.id);
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
    }
    res.status(200).json({
      success: true,
      data: quote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cập nhật trạng thái (Admin)
// @route   PATCH /api/v1/quotes/:id/status
// @access  Private/Admin
exports.updateQuoteStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['new', 'contacted', 'quoted', 'completed', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ.' });
    }
    
    const updatedQuote = await Quote.updateStatus(req.params.id, status);
    if (!updatedQuote) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật trạng thái thành công.',
      data: updatedQuote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa yêu cầu báo giá (Admin)
// @route   DELETE /api/v1/quotes/:id
// @access  Private/Admin
exports.deleteQuote = async (req, res, next) => {
  try {
    const success = await Quote.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
    }
    res.status(200).json({
      success: true,
      message: 'Xóa yêu cầu báo giá thành công.'
    });
  } catch (error) {
    next(error);
  }
};