const slugify = require('slugify');

// Tạo slug từ tiếng Việt
exports.createSlug = (text) => {
  return slugify(text, {
    lower: true,
    strict: true,
    locale: 'vi',
    remove: /[*+~.()'"!:@]/g
  });
};

// Format date
exports.formatDate = (date) => {
  return new Date(date).toLocaleDateString('vi-VN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Tạo excerpt từ content
exports.createExcerpt = (content, length = 200) => {
  const plainText = content.replace(/<[^>]+>/g, ''); // Remove HTML tags
  return plainText.length > length 
    ? plainText.substring(0, length) + '...' 
    : plainText;
};

// Validate email
exports.isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Generate random string
exports.generateRandomString = (length = 10) => {
  return Math.random().toString(36).substring(2, length + 2);
};

// Parse và validate limit
exports.parseLimit = (limit, defaultLimit = 10, maxLimit = 100) => {
  const parsed = parseInt(limit);
  
  if (isNaN(parsed) || parsed < 1) {
    return defaultLimit;
  }
  
  return Math.min(parsed, maxLimit);
};

// Parse page number
exports.parsePage = (page, defaultPage = 1) => {
  const parsed = parseInt(page);
  
  if (isNaN(parsed) || parsed < 1) {
    return defaultPage;
  }
  
  return parsed;
};