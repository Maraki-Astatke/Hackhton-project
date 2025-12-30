// Run certificate_url constraint migration script
import { query } from './config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  try {
    console.log('🔄 Running migration: fix_certificates_certificate_url_constraint.sql');
    
    const migrationPath = path.join(__dirname, 'migrations', 'fix_certificates_certificate_url_constraint.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await query(migrationSQL);
    
    console.log('✅ Migration completed successfully!');
    console.log('✅ Certificate URL now supports: NULL, empty strings, full URLs, and relative paths');
    
    // Verify the constraint
    const verifyResult = await query(
      `SELECT conname, pg_get_constraintdef(oid) as definition 
       FROM pg_constraint 
       WHERE conrelid = 'certificates'::regclass 
       AND conname = 'certificates_certificate_url_check'`
    );
    
    if (verifyResult.rows.length > 0) {
      console.log('✅ Constraint verified:', verifyResult.rows[0].definition);
    } else {
      console.warn('⚠️  Constraint not found - may need to check manually');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();

