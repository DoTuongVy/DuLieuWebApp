// API Configuration
const API_BASE = 'http://localhost:8000/api';

// Hiển thị thông báo
function showAlert(message, type = 'success') {
    const alertContainer = document.getElementById('alertContainer');
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    
    alertContainer.innerHTML = `
        <div class="alert ${alertClass}">
            ${message}
        </div>
    `;
    
    // Tự động ẩn sau 5 giây
    setTimeout(() => {
        alertContainer.innerHTML = '';
    }, 5000);
}

// Tải danh sách users từ API
async function loadUsers() {
    try {
        console.log('🔄 Loading users from API...');
        
        // Show loading state
        document.getElementById('usersContainer').innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <div>Đang tải danh sách users...</div>
            </div>
        `;
        
        const response = await fetch(`${API_BASE}/users`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Không thể tải users');
        }
        
        console.log(`✅ Loaded ${result.data.length} users`);
        
        // Cập nhật thống kê
        document.getElementById('totalUsers').textContent = result.count || 0;
        document.getElementById('lastUserId').textContent = 
            result.data.length > 0 ? result.data[0].id : '-';
        
        // Hiển thị users
        const container = document.getElementById('usersContainer');
        
        if (result.data.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #666;">
                    <h3>📭 Chưa có users nào</h3>
                    <p>Hãy tạo user đầu tiên bằng form bên trên!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = result.data.map(user => `
            <div class="user-card" id="user-${user.id}">
                <div class="user-info">
                    <div class="user-detail">
                        <strong>Họ Tên</strong>
                        <span>${user.name}</span>
                    </div>
                    <div class="user-detail">
                        <strong>Email</strong>
                        <span>${user.email}</span>
                    </div>
                    <div class="user-detail">
                        <strong>Điện Thoại</strong>
                        <span>${user.phone || 'Chưa có'}</span>
                    </div>
                    <div class="user-detail">
                        <button class="btn btn-danger" onclick="deleteUser(${user.id}, '${user.name}')">
                            🗑️ Xóa
                        </button>
                    </div>
                </div>
                <div class="user-meta">
                    <strong>ID:</strong> ${user.id} | 
                    <strong>Tạo:</strong> ${new Date(user.created_at).toLocaleString('vi-VN')}
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('❌ Error loading users:', error);
        document.getElementById('usersContainer').innerHTML = `
            <div class="alert alert-error">
                <strong>Lỗi tải dữ liệu:</strong> ${error.message}
                <br><small>Kiểm tra console và đảm bảo server đang chạy</small>
            </div>
        `;
    }
}

// Tạo user mới
async function createUser(userData) {
    try {
        console.log('👤 Creating user:', userData);
        
        const response = await fetch(`${API_BASE}/users`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Không thể tạo user');
        }
        
        console.log('✅ User created:', result.data);
        showAlert(`✅ Tạo user "${result.data.name}" thành công!`, 'success');
        
        // Reset form và reload users
        document.getElementById('userForm').reset();
        await loadUsers();
        
        return result.data;
        
    } catch (error) {
        console.error('❌ Error creating user:', error);
        showAlert(`❌ Lỗi: ${error.message}`, 'error');
        throw error;
    }
}

// Xóa user
async function deleteUser(userId, userName) {
    if (!confirm(`Bạn có chắc muốn xóa user "${userName}"?`)) {
        return;
    }
    
    try {
        console.log(`🗑️ Deleting user ${userId}...`);
        
        const response = await fetch(`${API_BASE}/users/${userId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Không thể xóa user');
        }
        
        console.log('✅ User deleted successfully');
        showAlert(`✅ ${result.message}`, 'success');
        
        // Animation xóa card
        const userCard = document.getElementById(`user-${userId}`);
        if (userCard) {
            userCard.style.transition = 'all 0.3s ease';
            userCard.style.transform = 'translateX(-100%)';
            userCard.style.opacity = '0';
            
            setTimeout(() => {
                loadUsers();
            }, 300);
        }
        
    } catch (error) {
        console.error('❌ Error deleting user:', error);
        showAlert(`❌ Lỗi: ${error.message}`, 'error');
    }
}

// Test API connection và cập nhật status
async function testConnection() {
    try {
        console.log('🔍 Testing API connection...');
        const response = await fetch(`${API_BASE}/users`);
        
        if (response.ok) {
            console.log('✅ API connection successful');
            document.getElementById('serverStatus').textContent = '🟢';
            return true;
        } else {
            console.warn(`⚠️ API responded with status: ${response.status}`);
            document.getElementById('serverStatus').textContent = '🟡';
            return false;
        }
    } catch (error) {
        console.error('❌ API connection failed:', error.message);
        document.getElementById('serverStatus').textContent = '🔴';
        
        // Show connection error in UI
        document.getElementById('usersContainer').innerHTML = `
            <div class="alert alert-error">
                <strong>🔌 Không thể kết nối server!</strong><br>
                Đảm bảo server đang chạy tại: <code>http://localhost:8000</code><br>
                <small>Chi tiết lỗi: ${error.message}</small>
                <br><br>
                <button class="btn" onclick="testConnection().then(connected => connected && loadUsers())">
                    🔄 Thử Lại
                </button>
            </div>
        `;
        return false;
    }
}

// Form submit handler
document.addEventListener('DOMContentLoaded', function() {
    const userForm = document.getElementById('userForm');
    
    if (userForm) {
        userForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const submitBtn = document.getElementById('submitBtn');
            const originalText = submitBtn.textContent;
            
            // Show loading state
            submitBtn.textContent = '⏳ Đang tạo...';
            submitBtn.disabled = true;
            
            try {
                const formData = new FormData(e.target);
                const userData = {
                    name: formData.get('name').trim(),
                    email: formData.get('email').trim(),
                    phone: formData.get('phone').trim()
                };
                
                // Validation phía client
                if (!userData.name || !userData.email) {
                    throw new Error('Họ tên và Email là bắt buộc');
                }
                
                if (userData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.email)) {
                    throw new Error('Email không hợp lệ');
                }
                
                console.log('📝 Form data prepared:', userData);
                await createUser(userData);
                
            } catch (error) {
                console.error('❌ Form submission error:', error);
                showAlert(`❌ ${error.message}`, 'error');
            } finally {
                // Reset button state
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});

// Initialize app khi page load
async function initApp() {
    console.log('🚀 Initializing User Management App...');
    console.log('📂 Frontend: User/user.html + user.js');
    console.log('🖥️ Backend: server/server.js + routes/users.js'); 
    console.log('🗄️ Database: MySQL via db.js');
    
    const connected = await testConnection();
    if (connected) {
        await loadUsers();
    }
    
    console.log('✅ App initialization complete');
}

// Start app when page loads
document.addEventListener('DOMContentLoaded', initApp);

// Auto refresh every 30 seconds
setInterval(async () => {
    const connected = await testConnection();
    if (connected) {
        await loadUsers();
    }
}, 30000);

// Utility function để log data flow steps
function logDataFlow(step, data) {
    console.log(`🔄 Data Flow Step ${step}:`, data);
}