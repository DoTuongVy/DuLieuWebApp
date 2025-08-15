const { db } = require('./db');

// Hàm tạo bảng users
async function createUsersTable() {
  try {
    console.log('📋 Creating users table...');
    
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(20) NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✅ Users table created successfully');
    return true;
  } catch (error) {
    console.error('❌ Error creating users table:', error.message);
    throw error;
  }
}

// Hàm tạo dữ liệu mẫu
async function createSampleData() {
  try {
    console.log('👥 Creating sample users...');
    
    // Kiểm tra xem đã có data chưa
    const existingUsers = await db.allAsync('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count > 0) {
      console.log('ℹ️ Sample data already exists, skipping...');
      return;
    }
    
    const sampleUsers = [
      {
        name: 'Nguyễn Văn An',
        email: 'nguyenvanan@example.com',
        phone: '0901234567'
      },
      {
        name: 'Trần Thị Bình', 
        email: 'tranthibinh@example.com',
        phone: '0912345678'
      },
      {
        name: 'Lê Hoàng Cường',
        email: 'lehoangcuong@example.com',
        phone: '0923456789'
      },
      {
        name: 'Phạm Thị Dung',
        email: 'phamthidung@example.com',
        phone: null // Test null phone
      },
      {
        name: 'Võ Minh Đức',
        email: 'vominhduc@example.com',
        phone: '0945678901'
      }
    ];
    
    for (const user of sampleUsers) {
      try {
        await db.runAsync(`
          INSERT INTO users (name, email, phone, created_at, updated_at)
          VALUES (?, ?, ?, NOW(), NOW())
        `, [user.name, user.email, user.phone]);
        
        console.log(`✅ Created sample user: ${user.name}`);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`ℹ️ User ${user.email} already exists, skipping...`);
        } else {
          console.error(`❌ Error creating user ${user.name}:`, error.message);
        }
      }
    }
    
    console.log('✅ Sample data creation completed');
    
  } catch (error) {
    console.error('❌ Error creating sample data:', error.message);
    throw error;
  }
}

// Hàm kiểm tra và hiển thị thông tin database
async function showDatabaseInfo() {
  try {
    console.log('\n📊 === DATABASE INFORMATION ===');
    
    // Thông tin bảng users
    const tableInfo = await db.allAsync(`
      DESCRIBE users
    `);
    
    console.log('📋 Users table structure:');
    tableInfo.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? '(NOT NULL)' : '(NULLABLE)'} ${col.Key ? `[${col.Key}]` : ''}`);
    });
    
    // Đếm users
    const userCount = await db.getAsync('SELECT COUNT(*) as total FROM users');
    console.log(`\n👥 Total users: ${userCount.total}`);
    
    // Hiển thị 3 users mới nhất
    if (userCount.total > 0) {
      const recentUsers = await db.allAsync(`
        SELECT id, name, email, created_at 
        FROM users 
        ORDER BY created_at DESC 
        LIMIT 3
      `);
      
      console.log('\n🕐 Recent users:');
      recentUsers.forEach(user => {
        console.log(`  - [${user.id}] ${user.name} (${user.email}) - ${new Date(user.created_at).toLocaleString('vi-VN')}`);
      });
    }
    
    console.log('\n================================\n');
    
  } catch (error) {
    console.error('❌ Error showing database info:', error.message);
  }
}

// Hàm khởi tạo database hoàn chỉnh
async function initializeDatabase() {
  console.log('\n🚀 === DATABASE INITIALIZATION START ===');
  
  try {
    // Bước 1: Test connection
    console.log('🔍 Step 1: Testing database connection...');
    const connectionTest = await db.testConnection();
    if (!connectionTest) {
      throw new Error('Database connection test failed');
    }
    console.log('✅ Database connection successful');
    
    // Bước 2: Tạo bảng
    console.log('🔨 Step 2: Creating tables...');
    await createUsersTable();
    
    // Bước 3: Tạo dữ liệu mẫu
    console.log('📝 Step 3: Creating sample data...');
    await createSampleData();
    
    // Bước 4: Hiển thị thông tin
    console.log('📊 Step 4: Showing database info...');
    await showDatabaseInfo();
    
    console.log('🎉 === DATABASE INITIALIZATION COMPLETE ===\n');
    console.log('💡 Next steps:');
    console.log('   1. Start server: node server.js');
    console.log('   2. Open browser: http://localhost:8000');
    console.log('   3. Test the user management interface\n');
    
    return true;
    
  } catch (error) {
    console.error('\n💥 === DATABASE INITIALIZATION FAILED ===');
    console.error('❌ Error:', error.message);
    
    if (error.code === 'ER_MALFORMED_PACKET') {
      console.error(`
🔧 MALFORMED PACKET Error - Solutions:

1. MySQL Server Configuration (/etc/mysql/my.cnf):
   [mysqld]
   max_allowed_packet = 64M
   net_read_timeout = 600
   net_write_timeout = 600
   
2. Restart MySQL:
   sudo systemctl restart mysql
   
3. Or set session variables:
   SET GLOBAL max_allowed_packet = 67108864;
      `);
    }
    
    console.error('\n================================================\n');
    return false;
  }
}

// Export functions để có thể sử dụng từ file khác
module.exports = {
  initializeDatabase,
  createUsersTable,
  createSampleData,
  showDatabaseInfo
};

// Tự động chạy nếu file được execute trực tiếp
if (require.main === module) {
  initializeDatabase()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('💥 Fatal initialization error:', error);
      process.exit(1);
    });
}