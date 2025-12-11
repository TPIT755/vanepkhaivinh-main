const Banner = require('../models/bannerModel');
const fs = require('fs').promises;
const path = require('path');

// @desc    Lấy tất cả banners (Admin)
// @route   GET /api/v1/banners
// @access  Private/Admin
exports.getAllBanners = async (req, res, next) => {
  try {
    const { page, limit, position, status, search, sortBy, sortOrder } = req.query;

    const result = await Banner.findAll({
      page,
      limit,
      position,
      status,
      search,
      sortBy,
      sortOrder
    });

    res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy banners theo position (Public)
// @route   GET /api/v1/banners/position/:position
// @access  Public
exports.getBannersByPosition = async (req, res, next) => {
  try {
    const { position } = req.params;
    const banners = await Banner.findByPosition(position);

    // Increment view count
    for (const banner of banners) {
      await Banner.incrementViewCount(banner.id);
    }

    res.status(200).json({
      success: true,
      count: banners.length,
      data: banners
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy banner theo ID
// @route   GET /api/v1/banners/:id
// @access  Private/Admin
exports.getBannerById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const banner = await Banner.findById(id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy banner'
      });
    }

    res.status(200).json({
      success: true,
      data: banner
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo banner mới
// @route   POST /api/v1/banners
// @access  Private/Admin
exports.createBanner = async (req, res, next) => {
  try {
    const { title, link, position, order_index, status, start_date, end_date } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp tiêu đề banner'
      });
    }

    let image_url = null;
    if (req.file) {
      image_url = `/images/banners/${req.file.filename}`;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng upload ảnh banner'
      });
    }

    const bannerData = {
      title,
      image_url,
      link,
      position: position || 'home_hero',
      order_index: order_index || 0,
      status: status || 'active',
      start_date: start_date || null,
      end_date: end_date || null
    };

    const newBanner = await Banner.create(bannerData);

    res.status(201).json({
      success: true,
      message: 'Tạo banner thành công',
      data: newBanner
    });
  } catch (error) {
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Cập nhật banner
// @route   PUT /api/v1/banners/:id
// @access  Private/Admin
exports.updateBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, link, position, order_index, status, start_date, end_date } = req.body;

    const existingBanner = await Banner.findById(id);
    if (!existingBanner) {
      if (req.file) {
        await fs.unlink(req.file.path).catch(err => console.error(err));
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy banner'
      });
    }

    let image_url = existingBanner.image_url;
    if (req.file) {
      if (existingBanner.image_url) {
        const oldImagePath = path.join(__dirname, '../../', existingBanner.image_url);
        await fs.unlink(oldImagePath).catch(err => console.error(err));
      }
      image_url = `/images/banners/${req.file.filename}`;
    }

    const bannerData = {
      title: title || existingBanner.title,
      image_url,
      link: link !== undefined ? link : existingBanner.link,
      position: position || existingBanner.position,
      order_index: order_index !== undefined ? order_index : existingBanner.order_index,
      status: status || existingBanner.status,
      start_date: start_date !== undefined ? start_date : existingBanner.start_date,
      end_date: end_date !== undefined ? end_date : existingBanner.end_date
    };

    const updatedBanner = await Banner.update(id, bannerData);

    res.status(200).json({
      success: true,
      message: 'Cập nhật banner thành công',
      data: updatedBanner
    });
  } catch (error) {
    if (req.file) {
      await fs.unlink(req.file.path).catch(err => console.error(err));
    }
    next(error);
  }
};

// @desc    Xóa banner
// @route   DELETE /api/v1/banners/:id
// @access  Private/Admin
exports.deleteBanner = async (req, res, next) => {
  try {
    const { id } = req.params;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy banner'
      });
    }

    if (banner.image_url) {
      const imagePath = path.join(__dirname, '../../', banner.image_url);
      await fs.unlink(imagePath).catch(err => console.error(err));
    }

    await Banner.delete(id);

    res.status(200).json({
      success: true,
      message: 'Xóa banner thành công'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Track click
// @route   POST /api/v1/banners/:id/click
// @access  Public
exports.trackClick = async (req, res, next) => {
  try {
    const { id } = req.params;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy banner'
      });
    }

    await Banner.incrementClickCount(id);

    res.status(200).json({
      success: true,
      message: 'Tracked click successfully',
      redirect_url: banner.link
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder banners
// @route   PUT /api/v1/banners/reorder
// @access  Private/Admin
exports.reorderBanners = async (req, res, next) => {
  try {
    const { orders } = req.body;

    if (!orders || !Array.isArray(orders)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp danh sách thứ tự'
      });
    }

    await Banner.reorder(orders);

    res.status(200).json({
      success: true,
      message: 'Cập nhật thứ tự thành công'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy thống kê banners
// @route   GET /api/v1/banners/statistics
// @access  Private/Admin
exports.getStatistics = async (req, res, next) => {
  try {
    const stats = await Banner.getStatistics();

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy top performing banners
// @route   GET /api/v1/banners/top-performing
// @access  Private/Admin
exports.getTopPerforming = async (req, res, next) => {
  try {
    const { limit } = req.query;
    const banners = await Banner.getTopPerforming(limit || 5);

    res.status(200).json({
      success: true,
      count: banners.length,
      data: banners
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update scheduled banners status
// @route   POST /api/v1/banners/update-scheduled
// @access  Private/Admin
exports.updateScheduledBanners = async (req, res, next) => {
  try {
    await Banner.updateScheduledBanners();

    res.status(200).json({
      success: true,
      message: 'Cập nhật trạng thái banner thành công'
    });
  } catch (error) {
    next(error);
  }
};