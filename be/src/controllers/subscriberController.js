const Subscriber = require('../models/subscriberModel');

/**
 * @desc    Đăng ký nhận tin mới
 * @route   POST /api/v1/subscribers/subscribe
 * @access  Public
 */
exports.subscribe = async (req, res, next) => {
  try {
    const { email, source } = req.body;

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp một địa chỉ email hợp lệ.'
      });
    }

    const { subscriber, isNew } = await Subscriber.subscribe(email, source || 'website');

    const message = isNew
      ? 'Cảm ơn bạn đã đăng ký! Chúng tôi sẽ gửi những thông tin mới nhất đến bạn.'
      : 'Email này đã được đăng ký trước đó. Chào mừng bạn quay trở lại!';
      
    const statusCode = isNew ? 201 : 200;

    res.status(statusCode).json({
      success: true,
      message: message,
      isNew: isNew,
      data: subscriber,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy tất cả người đăng ký (Admin)
 * @route   GET /api/v1/subscribers
 * @access  Private/Admin
 */
exports.getAllSubscribers = async (req, res, next) => {
  try {
    const subscribers = await Subscriber.findAll(req.query);
    res.status(200).json({
      success: true,
      count: subscribers.length,
      data: subscribers,
    });
  } catch (error) {
    next(error);
  }
};