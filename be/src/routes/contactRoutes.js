// const express = require('express');
// const router = express.Router();
// const {
//   sendContact,
//   getAllContacts,
//   getContactById,
//   updateContactStatus,
//   replyContact,
//   deleteContact,
//   getStatistics,
//   getRecentContacts,
//   markAsRead,
//   archiveContact
// } = require('../controllers/contactController');

// const { validateContact } = require('../middlewares/validator');
// // const { protect, authorize } = require('../middlewares/auth'); // Uncomment khi có auth

// // Public routes
// router.post('/', validateContact, sendContact);

// // Admin routes (thêm protect và authorize middleware khi có auth)
// router.get('/', getAllContacts); // protect, authorize('admin')
// router.get('/statistics', getStatistics); // protect, authorize('admin')
// router.get('/recent', getRecentContacts); // protect, authorize('admin')
// router.get('/:id', getContactById); // protect, authorize('admin')
// router.patch('/:id/status', updateContactStatus); // protect, authorize('admin')
// router.patch('/:id/read', markAsRead); // protect, authorize('admin')
// router.patch('/:id/archive', archiveContact); // protect, authorize('admin')
// router.post('/:id/reply', replyContact); // protect, authorize('admin')
// router.delete('/:id', deleteContact); // protect, authorize('admin')

// module.exports = router;