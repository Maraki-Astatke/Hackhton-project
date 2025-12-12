import { query } from './config/database.js';
import { createNotification } from './controllers/notificationController.js';

/**
 * Backfill notifications for existing connection requests
 * This will create notifications for:
 * 1. Connection requests that were sent (notify participants/teams)
 * 2. Connection requests that were approved (notify sponsors)
 * 3. Connection requests that were declined (notify sponsors)
 */
async function backfillNotifications() {
  try {
    console.log('🔄 Starting notification backfill for connection requests...\n');
    
    // Get all connection requests
    const requests = await query(`
      SELECT 
        cr.id,
        cr.sponsor_id,
        cr.target_type,
        cr.target_id,
        cr.status,
        cr.created_at,
        u.username as sponsor_username
      FROM connection_requests cr
      JOIN users u ON cr.sponsor_id = u.id
      ORDER BY cr.created_at DESC
    `);
    
    console.log(`📋 Found ${requests.rows.length} connection requests to process\n`);
    
    let createdCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    
    for (const request of requests.rows) {
      console.log(`\n📝 Processing request ${request.id}:`);
      console.log(`   Sponsor: ${request.sponsor_id} (${request.sponsor_username})`);
      console.log(`   Target: ${request.target_type} ${request.target_id}`);
      console.log(`   Status: ${request.status}`);
      
      // 1. Create notification for the target (participant/team) about the request
      try {
        // Check if notification already exists
        const existingNotif = await query(
          `SELECT id FROM notifications 
           WHERE type = 'connection_request' 
           AND related_entity_type = 'connection_request'
           AND related_entity_id = $1`,
          [request.id]
        );
        
        if (existingNotif.rows.length > 0) {
          console.log(`   ⏭️  Notification already exists for request ${request.id}, skipping...`);
          skippedCount++;
          continue;
        }
        
        if (request.target_type === 'team') {
          // Get all team members
          const teamMembers = await query(
            'SELECT user_id, role FROM team_members WHERE team_id = $1',
            [request.target_id]
          );
          
          console.log(`   👥 Found ${teamMembers.rows.length} team members`);
          
          for (const member of teamMembers.rows) {
            try {
              const notification = await createNotification(member.user_id, {
                title: 'New Connection Request',
                message: `${request.sponsor_username} wants to connect with your team`,
                type: 'connection_request',
                related_entity_type: 'connection_request',
                related_entity_id: request.id,
                action_url: `/teams/${request.target_id}?tab=requests`
              });
              
              console.log(`   ✅ Created notification for team member ${member.user_id} (ID: ${notification.id})`);
              createdCount++;
            } catch (error) {
              console.error(`   ❌ Failed to notify team member ${member.user_id}:`, error.message);
              errorCount++;
            }
          }
        } else {
          // Notify participant
          const notification = await createNotification(request.target_id, {
            title: 'New Connection Request',
            message: `${request.sponsor_username} wants to connect with you`,
            type: 'connection_request',
            related_entity_type: 'connection_request',
            related_entity_id: request.id,
            action_url: `/profile?tab=requests`
          });
          
          console.log(`   ✅ Created notification for participant ${request.target_id} (ID: ${notification.id})`);
          createdCount++;
        }
      } catch (error) {
        console.error(`   ❌ Error creating request notification:`, error.message);
        errorCount++;
      }
      
      // 2. If request was approved or declined, create notification for sponsor
      if (request.status === 'approved' || request.status === 'declined') {
        try {
          // Check if notification already exists
          const existingNotif = await query(
            `SELECT id FROM notifications 
             WHERE type = $1
             AND related_entity_type = 'connection_request'
             AND related_entity_id = $2
             AND user_id = $3`,
            [
              request.status === 'approved' ? 'connection_approved' : 'connection_declined',
              request.id,
              request.sponsor_id
            ]
          );
          
          if (existingNotif.rows.length > 0) {
            console.log(`   ⏭️  ${request.status} notification already exists for sponsor, skipping...`);
            continue;
          }
          
          // Get target name
          let targetName;
          if (request.target_type === 'team') {
            const teamResult = await query('SELECT name FROM teams WHERE id = $1', [request.target_id]);
            targetName = teamResult.rows[0]?.name || `Team ${request.target_id}`;
          } else {
            const userResult = await query('SELECT username FROM users WHERE id = $1', [request.target_id]);
            targetName = userResult.rows[0]?.username || `User ${request.target_id}`;
          }
          
          const notification = await createNotification(request.sponsor_id, {
            title: request.status === 'approved' 
              ? 'Connection Request Approved'
              : 'Connection Request Declined',
            message: request.status === 'approved'
              ? `Your connection request to ${targetName} has been approved`
              : `Your connection request to ${targetName} has been declined`,
            type: request.status === 'approved' ? 'connection_approved' : 'connection_declined',
            related_entity_type: 'connection_request',
            related_entity_id: request.id,
            action_url: request.target_type === 'team' 
              ? `/teams/${request.target_id}?chat=true`
              : `/profile/${request.target_id}?chat=true`
          });
          
          console.log(`   ✅ Created ${request.status} notification for sponsor ${request.sponsor_id} (ID: ${notification.id})`);
          createdCount++;
        } catch (error) {
          console.error(`   ❌ Error creating ${request.status} notification:`, error.message);
          errorCount++;
        }
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 Backfill Summary:');
    console.log(`   ✅ Created: ${createdCount} notifications`);
    console.log(`   ⏭️  Skipped: ${skippedCount} (already exist)`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log('='.repeat(50));
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Backfill failed:', error);
    process.exit(1);
  }
}

backfillNotifications();
