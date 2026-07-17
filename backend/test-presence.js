const io = require('socket.io-client');
const jwt = require('jsonwebtoken');

// Test the presence system
async function testPresenceSystem() {
  console.log('🧪 Testing Presence System...');
  
  // Create test token for su-admin
  const token = jwt.sign(
    { id: 'test-user-id', username: 'su-admin' },
    process.env.JWT_SECRET || 'supersecretkey',
    { expiresIn: '1h' }
  );
  
  // Connect to socket
  const socket = io('http://localhost:3002', {
    auth: { token },
    transports: ['websocket', 'polling']
  });
  
  socket.on('connect', () => {
    console.log('✅ Connected to socket server');
  });
  
  socket.on('presence:list', (data) => {
    console.log('📋 Received presence list:', data);
    console.log(`  - Project ID: ${data.projectId}`);
    console.log(`  - Users count: ${data.users?.length || 0}`);
    if (data.users) {
      data.users.forEach(user => {
        console.log(`    - ${user.username} (${user.status})`);
      });
    }
  });
  
  socket.on('presence:update', (data) => {
    console.log('🔄 Received presence update:', data);
  });
  
  socket.on('presence:remove', (data) => {
    console.log('❌ Received presence remove:', data);
  });
  
  socket.on('disconnect', () => {
    console.log('🔌 Disconnected from socket server');
  });
  
  socket.on('connect_error', (err) => {
    console.error('❌ Connection error:', err.message);
  });
  
  // Test presence update
  setTimeout(() => {
    console.log('🔄 Testing presence update...');
    socket.emit('presence:update', {
      projectId: '9c5ae91b-2bab-4b70-b7ef-30c45768d33d',
      status: 'away'
    });
  }, 2000);
  
  // Disconnect after 5 seconds
  setTimeout(() => {
    console.log('🔌 Disconnecting...');
    socket.disconnect();
  }, 5000);
}

// Run the test
testPresenceSystem().catch(console.error); 