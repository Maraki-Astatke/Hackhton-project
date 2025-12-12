import { query } from './config/database.js';
import { createNotification } from './controllers/notificationController.js';

async function testNotification() {
  try {
    console.log('🧪 Testing notification creation...');
    
    // Get a real user ID from the database
    const userResult = await query('SELECT id FROM users LIMIT 1');
    if (userResult.rows.length === 0) {
      console.error('❌ No users found in database');
      process.exit(1);
    }
    
    const userId = userResult.rows[0].id;
    console.log('📝 Using user ID:', userId);
    
    // Test creating a connection_request notification
    const notification = await createNotification(userId, {
      title: 'Test Connection Request',
      message: 'This is a test notification for connection requests',
      type: 'connection_request',
      related_entity_type: 'connection_request',
      related_entity_id: 1,
      action_url: '/test'
    });
    
    console.log('✅ Test notification created successfully!');
    console.log('   ID:', notification.id);
    console.log('   User ID:', notification.user_id);
    console.log('   Type:', notification.type);
    console.log('   Title:', notification.title);
    
    // Clean up
    await query('DELETE FROM notifications WHERE id = $1', [notification.id]);
    console.log('✅ Test notification cleaned up');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Error details:', {
      code: error.code,
      detail: error.detail,
      constraint: error.constraint
    });
    process.exit(1);
  }
}

testNotification();
