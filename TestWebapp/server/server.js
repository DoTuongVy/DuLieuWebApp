const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

require('dotenv').config();
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'NOT SET');

// Import routes
const userRoutes = require('./routes/users');

// Khởi tạo Express app
const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors({
  origin: true, // Cho phép tất cả origin
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

app.use(bodyParser.json({ limit: '10mb' })); // Tăng limit để xử lý dữ liệu lớn
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files từ thư mục User (nằm cùng cấp với server)
app.use(express.static(path.join(__dirname, '../User')));

// API Routes
app.use('/api/users', userRoutes);

// Root route - redirect to user.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../User', 'user.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API status endpoint
app.get('/api/status', async (req, res) => {
  try {
    // Import db here để tránh circular dependency
    const { db } = require('./db');
    
    // Test database connection
    const dbTest = await db.testConnection();
    
    res.json({
      api: 'OK',
      database: dbTest ? 'Connected' : 'Disconnected',
      timestamp: new Date().toISOString(),
      server: 'Express',
      version: '1.0.0'
    });
  } catch (error) {
    res.status(500).json({
      api: 'OK',
      database: 'Error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 404 handler cho API routes - Sửa lại cho Express 5
app.use((req, res, next) => {
  // Chỉ xử lý 404 cho API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      error: 'API endpoint không tồn tại',
      path: req.path,
      method: req.method
    });
  }
  next();
});

// 404 handler cho tất cả các route khác - Sửa lại cho Express 5
app.use((req, res, next) => {
  // Nếu không phải file static và không phải API route
  if (!req.path.includes('.')) {
    return res.status(404).sendFile(path.join(__dirname, '../User', 'user.html'));
  }
  res.status(404).send('File not found');
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('💥 Server Error:', err.stack);
  
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n🔔 Received ${signal}, shutting down gracefully...`);
  
  try {
    // Import và đóng database connection
    const { db } = require('./db');
    await db.close();
  } catch (error) {
    console.error('❌ Error during shutdown:', error.message);
  }
  
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Khởi động server
app.listen(PORT, '0.0.0.0', () => {
  console.log('\n🎉 ================================');
  console.log(`🚀 Server đang chạy tại:`);
  console.log(`   👉 http://localhost:${PORT}`);
  console.log(`   👉 http://127.0.0.1:${PORT}`);
  console.log('🎉 ================================\n');
  
  console.log('📡 Available endpoints:');
  console.log(`   GET    /              -> Frontend HTML`);
  console.log(`   GET    /health        -> Health check`);
  console.log(`   GET    /api/status    -> API status`);
  console.log(`   GET    /api/users     -> Get all users`);
  console.log(`   POST   /api/users     -> Create user`);
  console.log(`   GET    /api/users/:id -> Get user by ID`);
  console.log(`   PUT    /api/users/:id -> Update user`);
  console.log(`   DELETE /api/users/:id -> Delete user\n`);
});

module.exports = app;