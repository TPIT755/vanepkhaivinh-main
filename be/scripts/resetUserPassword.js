/**
 * Script để reset/hash lại password cho user
 * Usage: node scripts/resetUserPassword.js <email> <newPassword>
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../src/config/database');

async function resetUserPassword(email, newPassword) {
  try {
    console.log('🔍 Finding user with email:', email);
    
    // Tìm user
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (!users || users.length === 0) {
      console.log('❌ User not found');
      return;
    }
    
    const user = users[0];
    console.log('✅ User found:', {
      id: user.id,
      email: user.email,
      name: user.name,
      currentPasswordFormat: user.password ? user.password.substring(0, 20) + '...' : 'none'
    });
    
    // Hash password mới
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    console.log('🔐 Hashing new password...');
    
    // Update password
    await db.query('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?', [
      hashedPassword,
      user.id
    ]);
    
    console.log('✅ Password updated successfully!');
    console.log('📝 New password hash:', hashedPassword.substring(0, 30) + '...');
    
    // Verify password
    const verifyMatch = await bcrypt.compare(newPassword, hashedPassword);
    console.log('✅ Password verification:', verifyMatch ? 'PASSED' : 'FAILED');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Get arguments from command line
const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.log('Usage: node scripts/resetUserPassword.js <email> <newPassword>');
  console.log('Example: node scripts/resetUserPassword.js sonqqq@gmail.com 123456');
  process.exit(1);
}

resetUserPassword(email, newPassword);

