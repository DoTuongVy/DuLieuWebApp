const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET /api/users - Lấy danh sách tất cả users
router.get('/', async (req, res) => {
  try {
    console.log('📋 Getting all users...');
    const users = await db.allAsync(`
      SELECT id, name, email, phone, created_at, updated_at 
      FROM users 
      ORDER BY created_at DESC
    `);
    
    console.log(`✅ Found ${users.length} users`);
    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('❌ Error getting users:', error.message);
    res.status(500).json({
      success: false,
      error: 'Không thể lấy danh sách users',
      details: error.message
    });
  }
});

// GET /api/users/:id - Lấy user theo ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🔍 Getting user with ID: ${id}`);
    
    const user = await db.getAsync(`
      SELECT id, name, email, phone, created_at, updated_at 
      FROM users 
      WHERE id = ?
    `, [id]);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User không tồn tại'
      });
    }
    
    console.log(`✅ Found user: ${user.name}`);
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('❌ Error getting user:', error.message);
    res.status(500).json({
      success: false,
      error: 'Không thể lấy thông tin user',
      details: error.message
    });
  }
});

// POST /api/users - Tạo user mới
router.post('/', async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    
    // Validation
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Name và Email là bắt buộc'
      });
    }
    
    // Kiểm tra email trùng lặp
    const existingUser = await db.getAsync(`
      SELECT id FROM users WHERE email = ?
    `, [email]);
    
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'Email đã tồn tại trong hệ thống'
      });
    }
    
    console.log(`👤 Creating new user: ${name} (${email})`);
    
    // Insert user mới
    const result = await db.runAsync(`
      INSERT INTO users (name, email, phone, created_at, updated_at)
      VALUES (?, ?, ?, NOW(), NOW())
    `, [name, email, phone || null]);
    
    // Lấy thông tin user vừa tạo
    const newUser = await db.getAsync(`
      SELECT id, name, email, phone, created_at, updated_at 
      FROM users 
      WHERE id = ?
    `, [result.lastID]);
    
    console.log(`✅ User created successfully with ID: ${result.lastID}`);
    res.status(201).json({
      success: true,
      message: 'User đã được tạo thành công',
      data: newUser
    });
    
  } catch (error) {
    console.error('❌ Error creating user:', error.message);
    res.status(500).json({
      success: false,
      error: 'Không thể tạo user mới',
      details: error.message
    });
  }
});

// PUT /api/users/:id - Cập nhật user
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone } = req.body;
    
    // Kiểm tra user tồn tại
    const existingUser = await db.getAsync(`
      SELECT id FROM users WHERE id = ?
    `, [id]);
    
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User không tồn tại'
      });
    }
    
    // Validation
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Name và Email là bắt buộc'
      });
    }
    
    // Kiểm tra email trùng với user khác
    const duplicateEmail = await db.getAsync(`
      SELECT id FROM users WHERE email = ? AND id != ?
    `, [email, id]);
    
    if (duplicateEmail) {
      return res.status(409).json({
        success: false,
        error: 'Email đã được sử dụng bởi user khác'
      });
    }
    
    console.log(`📝 Updating user ID: ${id}`);
    
    // Update user
    await db.runAsync(`
      UPDATE users 
      SET name = ?, email = ?, phone = ?, updated_at = NOW()
      WHERE id = ?
    `, [name, email, phone || null, id]);
    
    // Lấy thông tin user sau khi update
    const updatedUser = await db.getAsync(`
      SELECT id, name, email, phone, created_at, updated_at 
      FROM users 
      WHERE id = ?
    `, [id]);
    
    console.log(`✅ User updated successfully: ${updatedUser.name}`);
    res.json({
      success: true,
      message: 'User đã được cập nhật thành công',
      data: updatedUser
    });
    
  } catch (error) {
    console.error('❌ Error updating user:', error.message);
    res.status(500).json({
      success: false,
      error: 'Không thể cập nhật user',
      details: error.message
    });
  }
});

// DELETE /api/users/:id - Xóa user
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Kiểm tra user tồn tại
    const existingUser = await db.getAsync(`
      SELECT id, name FROM users WHERE id = ?
    `, [id]);
    
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User không tồn tại'
      });
    }
    
    console.log(`🗑️ Deleting user: ${existingUser.name} (ID: ${id})`);
    
    // Xóa user
    const result = await db.runAsync(`
      DELETE FROM users WHERE id = ?
    `, [id]);
    
    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        error: 'Không thể xóa user'
      });
    }
    
    console.log(`✅ User deleted successfully: ${existingUser.name}`);
    res.json({
      success: true,
      message: `User ${existingUser.name} đã được xóa thành công`
    });
    
  } catch (error) {
    console.error('❌ Error deleting user:', error.message);
    res.status(500).json({
      success: false,
      error: 'Không thể xóa user',
      details: error.message
    });
  }
});

module.exports = router;