import bcrypt from 'bcryptjs';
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

async function createAdminUser() {
  try {
    // Check if arguments are provided via command line
    const args = process.argv.slice(2);
    let email, username, password;
    
    if (args.length === 3) {
      // Use command line arguments
      email = args[0];
      username = args[1];
      password = args[2];
    } else {
      // Interactive mode
      console.log('🔐 Create Admin User\n');
      console.log('This script will create a new admin user in the database.\n');
      console.log('Usage: node create-admin-user.js <email> <username> <password>\n');
      console.log('Or run without arguments for interactive mode.\n');
      
      email = await question('Enter admin email: ');
      username = await question('Enter admin username: ');
      password = await question('Enter admin password: ');
    }
    
    if (!email || !username || !password) {
      console.error('❌ All fields are required!');
      process.exit(1);
    }
    
    if (password.length < 6) {
      console.error('❌ Password must be at least 6 characters long!');
      process.exit(1);
    }
    
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();
    
    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($2)',
      [trimmedEmail, trimmedUsername]
    );
    
    if (existingUser.rows.length > 0) {
      console.error('❌ User already exists with this email or username!');
      process.exit(1);
    }
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create admin user
    const result = await query(
      `INSERT INTO users (email, password_hash, username, role, is_approved) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, email, username, role, created_at`,
      [trimmedEmail, hashedPassword, trimmedUsername, 'admin', true]
    );
    
    const user = result.rows[0];
    
    console.log('\n✅ Admin user created successfully!\n');
    console.log('📋 User Details:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Username: ${user.username}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Created: ${user.created_at}\n`);
    console.log('🔑 You can now login with these credentials at /login\n');
    
    if (rl) rl.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    console.error('Stack:', error.stack);
    if (rl) rl.close();
    process.exit(1);
  }
}

createAdminUser();
