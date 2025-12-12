import { query } from './config/database.js';
import { createNotification } from './controllers/notificationController.js';

async function testNotificationFlow() {
  try {
    console.log('🧪 Testing notification flow...\n');
    
    // 1. Check if notifications table exists and has data
    console.log('1️⃣ Checking notifications table...');
    const tableCheck = await query(`
      SELECT COUNT(*) as count 
      FROM notifications
    `);
    console.log(`   Total notifications in database: ${tableCheck.rows[0].count}`);
    
    // 2. Get some users
    console.log('\n2️⃣ Getting users...');
    const users = await query(`
      SELECT id, username, role 
      FROM users 
      WHERE role IN ('sponsor', 'participant')
      LIMIT 3
    `);
    console.log(`   Found ${users.rows.length} users:`);
    users.rows.forEach(u => {
      console.log(`   - User ${u.id} (${u.username}): ${u.role}`);
    });
    
    if (users.rows.length < 2) {
      console.error('❌ Need at least 2 users (sponsor and participant) to test');
      process.exit(1);
    }
    
    const sponsor = users.rows.find(u => u.role === 'sponsor') || users.rows[0];
    const participant = users.rows.find(u => u.role === 'participant') || users.rows[1];
    
    console.log(`\n   Using sponsor: ${sponsor.id} (${sponsor.username})`);
    console.log(`   Using participant: ${participant.id} (${participant.username})`);
    
    // 3. Test creating a connection_request notification
    console.log('\n3️⃣ Testing connection_request notification creation...');
    try {
      const notification1 = await createNotification(participant.id, {
        title: 'Test Connection Request',
        message: `${sponsor.username} wants to connect with you`,
        type: 'connection_request',
        related_entity_type: 'connection_request',
        related_entity_id: 999,
        action_url: '/profile?tab=requests'
      });
      console.log(`   ✅ Created notification ID: ${notification1.id}`);
      
      // Verify it was saved
      const verify1 = await query(
        'SELECT * FROM notifications WHERE id = $1',
        [notification1.id]
      );
      if (verify1.rows.length > 0) {
        console.log(`   ✅ Verified notification exists in database`);
        console.log(`   - User ID: ${verify1.rows[0].user_id}`);
        console.log(`   - Type: ${verify1.rows[0].type}`);
        console.log(`   - Title: ${verify1.rows[0].title}`);
      }
      
      // Clean up
      await query('DELETE FROM notifications WHERE id = $1', [notification1.id]);
      console.log(`   ✅ Test notification cleaned up`);
    } catch (error) {
      console.error(`   ❌ Failed: ${error.message}`);
      console.error(`   Error code: ${error.code}`);
      console.error(`   Error detail: ${error.detail}`);
    }
    
    // 4. Test creating a connection_approved notification
    console.log('\n4️⃣ Testing connection_approved notification creation...');
    try {
      const notification2 = await createNotification(sponsor.id, {
        title: 'Connection Request Approved',
        message: `Your connection request to ${participant.username} has been approved`,
        type: 'connection_approved',
        related_entity_type: 'connection_request',
        related_entity_id: 999,
        action_url: '/profile/999?chat=true'
      });
      console.log(`   ✅ Created notification ID: ${notification2.id}`);
      
      // Clean up
      await query('DELETE FROM notifications WHERE id = $1', [notification2.id]);
      console.log(`   ✅ Test notification cleaned up`);
    } catch (error) {
      console.error(`   ❌ Failed: ${error.message}`);
      console.error(`   Error code: ${error.code}`);
      console.error(`   Error detail: ${error.detail}`);
    }
    
    // 5. Check existing connection requests
    console.log('\n5️⃣ Checking existing connection requests...');
    const requests = await query(`
      SELECT id, sponsor_id, target_type, target_id, status, created_at
      FROM connection_requests
      ORDER BY created_at DESC
      LIMIT 5
    `);
    console.log(`   Found ${requests.rows.length} connection requests`);
    requests.rows.forEach(r => {
      console.log(`   - Request ${r.id}: Sponsor ${r.sponsor_id} → ${r.target_type} ${r.target_id} (${r.status})`);
    });
    
    // 6. Check if there are notifications for these requests
    if (requests.rows.length > 0) {
      console.log('\n6️⃣ Checking for notifications related to these requests...');
      const requestIds = requests.rows.map(r => r.id);
      const relatedNotifications = await query(
        `SELECT id, user_id, type, related_entity_id, created_at
         FROM notifications
         WHERE related_entity_type = 'connection_request'
         AND related_entity_id = ANY($1::int[])
         ORDER BY created_at DESC`,
        [requestIds]
      );
      console.log(`   Found ${relatedNotifications.rows.length} related notifications`);
      if (relatedNotifications.rows.length === 0) {
        console.log('   ⚠️  No notifications found for existing connection requests!');
        console.log('   This suggests notifications were not created when requests were processed.');
      } else {
        relatedNotifications.rows.forEach(n => {
          console.log(`   - Notification ${n.id}: User ${n.user_id}, Type: ${n.type}, Related to request ${n.related_entity_id}`);
        });
      }
    }
    
    console.log('\n✅ Notification flow test completed!');
    console.log('\n📝 Next steps:');
    console.log('   1. Create a new connection request and check server logs');
    console.log('   2. Approve/decline a connection request and check server logs');
    console.log('   3. Check the server console for the detailed logs I added');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testNotificationFlow();
