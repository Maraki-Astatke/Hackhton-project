import { query } from './config/database.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runNotificationsMigration() {
  try {
    console.log('🔄 Running migration: create_notifications_table.sql');
    
    // First check if table exists
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications'
      );
    `);
    
    if (tableCheck.rows[0].exists) {
      console.log('✅ Notifications table already exists');
      
      // Check table structure
      const columns = await query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'notifications'
        ORDER BY ordinal_position;
      `);
      
      console.log('📋 Table structure:');
      columns.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type}${col.is_nullable === 'YES' ? ' (nullable)' : ''}${col.column_default ? ` default: ${col.column_default}` : ''}`);
      });
    } else {
      console.log('📝 Creating notifications table...');
    }
    
    const migrationPath = join(__dirname, 'migrations', 'create_notifications_table.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await query(migrationSQL);
    
    console.log('✅ Notifications table migration completed successfully!');
    
    // Verify table exists and has correct structure
    const verifyCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns
      WHERE table_name = 'notifications'
      ORDER BY ordinal_position;
    `);
    
    const expectedColumns = ['id', 'user_id', 'title', 'message', 'type', 'related_entity_type', 'related_entity_id', 'action_url', 'is_read', 'created_at', 'expires_at'];
    const actualColumns = verifyCheck.rows.map(r => r.column_name);
    
    console.log('📋 Verified columns:', actualColumns.join(', '));
    
    const missingColumns = expectedColumns.filter(col => !actualColumns.includes(col));
    if (missingColumns.length > 0) {
      console.warn('⚠️ Warning: Some expected columns are missing:', missingColumns.join(', '));
    } else {
      console.log('✅ All expected columns are present');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
}

runNotificationsMigration();
