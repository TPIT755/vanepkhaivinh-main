// const Contact = require('../models/contactModel');
// const emailService = require('../../utils/emailService');

// // @desc    Gửi tin nhắn liên hệ (Public - từ form website)
// // @route   POST /api/v1/contacts
// // @access  Public
// exports.sendContact = async (req, res, next) => {
//   try {
//     const { full_name, email, phone, subject, message } = req.body;

//     // Validate required fields
//     if (!full_name || !email || !subject || !message) {
//       return res.status(400).json({
//         success: false,
//         message: 'Vui lòng điền đầy đủ thông tin: Họ tên, Email, Chủ đề và Nội dung'
//       });
//     }

//     // Lấy IP address và User Agent
//     const ip_address = req.ip || req.connection.remoteAddress;
//     const user_agent = req.get('user-agent');

//     const contactData = {
//       full_name,
//       email,
//       phone,
//       subject,
//       message,
//       ip_address,
//       user_agent
//     };

//     // Lưu vào database
//     const newContact = await Contact.create(contactData);

//     // Gửi email thông báo cho admin (async, không chờ)
//     emailService.sendContactNotificationToAdmin(contactData)
//       .catch(err => console.error('Error sending admin notification:', err));

//     // Gửi email xác nhận cho khách hàng (async, không chờ)
//     emailService.sendConfirmationToCustomer(contactData)
//       .catch(err => console.error('Error sending customer confirmation:', err));

//     res.status(201).json({
//       success: true,
//       message: 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm nhất có thể.',
//       data: {
//         id: newContact.id,
//         full_name: newContact.full_name,
//         email: newContact.email,
//         subject: newContact.subject,
//         created_at: newContact.created_at
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Lấy tất cả tin nhắn (Admin)
// // @route   GET /api/v1/contacts
// // @access  Private/Admin
// exports.getAllContacts = async (req, res, next) => {
//   try {
//     const { page, limit, status, search, sortBy, sortOrder } = req.query;

//     const result = await Contact.findAll({
//       page,
//       limit,
//       status,
//       search,
//       sortBy,
//       sortOrder
//     });

//     res.status(200).json({
//       success: true,
//       ...result
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Lấy tin nhắn theo ID (Admin)
// // @route   GET /api/v1/contacts/:id
// // @access  Private/Admin
// exports.getContactById = async (req, res, next) => {
//   try {
//     const { id } = req.params;
//     const contact = await Contact.findById(id);

//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     // Tự động đánh dấu đã đọc nếu status là 'new'
//     if (contact.status === 'new') {
//       await Contact.markAsRead(id);
//       contact.status = 'read';
//     }

//     res.status(200).json({
//       success: true,
//       data: contact
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Cập nhật trạng thái tin nhắn (Admin)
// // @route   PATCH /api/v1/contacts/:id/status
// // @access  Private/Admin
// exports.updateContactStatus = async (req, res, next) => {
//   try {
//     const { id } = req.params;
//     const { status } = req.body;

//     // Validate status
//     const validStatuses = ['new', 'read', 'replied', 'archived'];
//     if (!status || !validStatuses.includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Trạng thái không hợp lệ. Chỉ chấp nhận: new, read, replied, archived'
//       });
//     }

//     const contact = await Contact.findById(id);
//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     const updatedContact = await Contact.updateStatus(id, status);

//     res.status(200).json({
//       success: true,
//       message: 'Cập nhật trạng thái thành công',
//       data: updatedContact
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Trả lời tin nhắn (Admin)
// // @route   POST /api/v1/contacts/:id/reply
// // @access  Private/Admin
// exports.replyContact = async (req, res, next) => {
//   try {
//     const { id } = req.params;
//     const { reply_message } = req.body;

//     if (!reply_message) {
//       return res.status(400).json({
//         success: false,
//         message: 'Vui lòng nhập nội dung trả lời'
//       });
//     }

//     const contact = await Contact.findById(id);
//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     // Gửi email trả lời
//     await emailService.sendReplyToCustomer(contact, reply_message);

//     // Cập nhật trạng thái sang 'replied'
//     const updatedContact = await Contact.markAsReplied(id);

//     res.status(200).json({
//       success: true,
//       message: 'Đã gửi email trả lời thành công',
//       data: updatedContact
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Xóa tin nhắn (Admin)
// // @route   DELETE /api/v1/contacts/:id
// // @access  Private/Admin
// exports.deleteContact = async (req, res, next) => {
//   try {
//     const { id } = req.params;

//     const contact = await Contact.findById(id);
//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     await Contact.delete(id);

//     res.status(200).json({
//       success: true,
//       message: 'Xóa tin nhắn thành công'
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Lấy thống kê tin nhắn (Admin)
// // @route   GET /api/v1/contacts/statistics
// // @access  Private/Admin
// exports.getStatistics = async (req, res, next) => {
//   try {
//     const stats = await Contact.getStatistics();

//     res.status(200).json({
//       success: true,
//       data: stats
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Lấy tin nhắn mới nhất (Admin)
// // @route   GET /api/v1/contacts/recent
// // @access  Private/Admin
// exports.getRecentContacts = async (req, res, next) => {
//   try {
//     const { limit } = req.query;
//     const contacts = await Contact.getRecent(limit || 5);

//     res.status(200).json({
//       success: true,
//       count: contacts.length,
//       data: contacts
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Đánh dấu đã đọc (Admin)
// // @route   PATCH /api/v1/contacts/:id/read
// // @access  Private/Admin
// exports.markAsRead = async (req, res, next) => {
//   try {
//     const { id } = req.params;

//     const contact = await Contact.findById(id);
//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     const updatedContact = await Contact.markAsRead(id);

//     res.status(200).json({
//       success: true,
//       message: 'Đã đánh dấu đã đọc',
//       data: updatedContact
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Lưu trữ tin nhắn (Admin)
// // @route   PATCH /api/v1/contacts/:id/archive
// // @access  Private/Admin
// exports.archiveContact = async (req, res, next) => {
//   try {
//     const { id } = req.params;

//     const contact = await Contact.findById(id);
//     if (!contact) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy tin nhắn'
//       });
//     }

//     const updatedContact = await Contact.archive(id);

//     res.status(200).json({
//       success: true,
//       message: 'Đã lưu trữ tin nhắn',
//       data: updatedContact
//     });
//   } catch (error) {
//     next(error);
//   }
// };