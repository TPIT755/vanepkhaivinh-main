const cron = require('node-cron');
const Banner = require('../src/models/bannerModel');

// Chạy mỗi giờ để kiểm tra và cập nhật scheduled banners
const scheduleBannerUpdates = () => {
  // Chạy vào phút 0 của mỗi giờ (0 * * * *)
  cron.schedule('0 * * * *', async () => {
    try {
      console.log(' Running scheduled banner status update...');
      await Banner.updateScheduledBanners();
      console.log('Banner status updated successfully');
    } catch (error) {
      console.error(' Error updating banner status:', error);
    }
  });

  
};

module.exports = { scheduleBannerUpdates };