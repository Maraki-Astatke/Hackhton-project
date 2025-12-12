import { query } from './config/database.js';
import dotenv from 'dotenv';
import readline from 'readline';

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function makeUserAdmin() {
  try {
    console.log('👤 Convert User to Admin\n');
    console.log('This script will convert an existing user to admin role.\n');
    
    const email = await question('Enter user email to make admin: ');
    
    if (!email) {
      console.error('❌ Email is required!');
      process.exit(1);
    }
    
    const trimmedEmail = email.trim().toLowerCase();
    
    // Check if user exists
    const userCheck = await query(
      'SELECT id, email, username, role FROM users WHERE LOWER(email) = LOWER($1)',
      [trimmedEmail]
    );
    
    if (userCheck.rows.length === 0) {
      console.error('❌ User not found with this email!');
      process.exit(1);
    }
    
    const user = userCheck.rows[0];
    
    if (user.role === 'admin') {
      console.log('✅ User is already an admin!');
      rl.close();
      process.exit(0);
    }
    
    // Update user to admin
    const result = await query(
      `UPDATE users 
       SET role = 'admin', is_approved = true
       WHERE id = $1
       RETURNING id, email, username, role`,
      [user.id]
    );
    
    const updatedUser = result.rows[0];
    
    console.log('\n✅ User converted to admin successfully!\n');
    console.log('📋 Updated User Details:');
    console.log(`   ID: ${updatedUser.id}`);
    console.log(`   Email: ${updatedUser.email}`);
    console.log(`   Username: ${updatedUser.username}`);
    console.log(`   Role: ${updatedUser.role}\n`);
    console.log('🔑 You can now login with this user at /login\n');
    
    rl.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error converting user to admin:', error.message);
    console.error('Stack:', error.stack);
    rl.close();
    process.exit(1);
  }
}

makeUserAdmin();
