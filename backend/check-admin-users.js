import { query } from './config/database.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkAdminUsers() {
  try {
    console.log('🔍 Checking for admin users in the database...\n');
    
    // Check for admin users
    const adminUsers = await query(`
      SELECT id, email, username, role, created_at, is_approved
      FROM users
      WHERE role = 'admin'
      ORDER BY created_at DESC;
    `);
    
    if (adminUsers.rows.length === 0) {
      console.log('❌ No admin users found in the database.\n');
      console.log('📝 To create an admin user, you can:');
      console.log('   1. Update an existing user: UPDATE users SET role = \'admin\' WHERE email = \'your-email@example.com\';');
      console.log('   2. Or create a new admin user directly in the database\n');
    } else {
      console.log(`✅ Found ${adminUsers.rows.length} admin user(s):\n`);
      adminUsers.rows.forEach((user, index) => {
        console.log(`   ${index + 1}. Email: ${user.email}`);
        console.log(`      Username: ${user.username}`);
        console.log(`      ID: ${user.id}`);
        console.log(`      Created: ${user.created_at}`);
        console.log(`      Approved: ${user.is_approved ? 'Yes' : 'No'}\n`);
      });
    }
    
    // Also show all users with their roles for reference
    const allUsers = await query(`
      SELECT email, username, role, created_at
      FROM users
      ORDER BY role, created_at DESC
      LIMIT 10;
    `);
    
    if (allUsers.rows.length > 0) {
      console.log('📋 Sample of all users (first 10):');
      allUsers.rows.forEach((user) => {
        console.log(`   - ${user.email} (${user.username}) - Role: ${user.role}`);
      });
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking admin users:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

checkAdminUsers();
