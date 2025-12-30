import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { query } from './config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runPaymentMigration() {
  try {
    console.log('🔄 Running migration: add_payment_support_to_sponsorships.sql');
    
    const migrationPath = join(__dirname, 'migrations', 'add_payment_support_to_sponsorships.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    // Split SQL into individual statements and execute them one by one
    // Remove comments and empty lines, then split by semicolon
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      try {
        await query(statement);
        console.log(`✅ Statement ${i + 1}/${statements.length} executed`);
      } catch (error) {
        // Some statements might fail if they already exist (IF NOT EXISTS), which is okay
        if (error.message.includes('already exists') || error.message.includes('does not exist')) {
          console.log(`⚠️  Statement ${i + 1}/${statements.length} skipped (already exists or not needed):`, error.message);
        } else {
          throw error;
        }
      }
    }
    
    console.log('✅ Payment support migration completed successfully!');
    console.log('📋 Added payment columns to hackathon_sponsors table');
    console.log('📋 Created payments table for transaction history');
    
    // Verify the columns were added
    const columnsCheck = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'hackathon_sponsors' 
      AND column_name LIKE 'payment%'
      ORDER BY column_name
    `);
    
    console.log('📊 Payment columns in hackathon_sponsors:');
    columnsCheck.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type})`);
    });
    
    // Verify payments table exists
    const paymentsTableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'payments'
      )
    `);
    
    if (paymentsTableCheck.rows[0].exists) {
      console.log('✅ Payments table created successfully');
      
      const paymentsColumns = await query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'payments'
        ORDER BY ordinal_position
      `);
      
      console.log('📊 Payments table columns:');
      paymentsColumns.rows.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
    } else {
      console.warn('⚠️ Warning: Payments table may not have been created');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
}

runPaymentMigration();

