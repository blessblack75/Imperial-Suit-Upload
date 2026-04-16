-- Database Migration Script for Imperial Suits
-- Purpose: Add security columns and indexes
-- Run this BEFORE deploying new backend code
-- Backup database first: pg_dump imperial_db > backup_$(date +%Y%m%d_%H%M%S).sql

-- ============================================================================
-- PHASE 1: Add Security Columns
-- ============================================================================

-- Add admin password hash column to settings table
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS admin_password_hash VARCHAR(255);

-- Add session timeout config
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS session_timeout_minutes INTEGER DEFAULT 60;

-- Add last_updated timestamp for audit
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- ============================================================================
-- PHASE 2: Add Security Indexes
-- ============================================================================

-- Index for faster settings lookups
CREATE INDEX IF NOT EXISTS idx_settings_id ON settings(id);

-- Index for testimonials filtering by active status
CREATE INDEX IF NOT EXISTS idx_testimonials_active ON testimonials(active);

-- Index for products category filtering
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- Index for delivery fees city lookups
CREATE INDEX IF NOT EXISTS idx_delivery_fees_city ON delivery_fees(city);

-- ============================================================================
-- PHASE 3: Add Audit Logging (Optional but Recommended)
-- ============================================================================

-- Create audit log table
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  admin_user VARCHAR(100),
  ip_address INET,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);

-- ============================================================================
-- PHASE 4: Add Admin Sessions Table (Optional but Recommended)
-- ============================================================================

-- Create sessions table for tracking active admin sessions
CREATE TABLE IF NOT EXISTS admin_sessions (
  id SERIAL PRIMARY KEY,
  token VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  ip_address INET,
  user_agent TEXT,
  active BOOLEAN DEFAULT true
);

-- Index for session lookups
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

-- ============================================================================
-- PHASE 5: Verify Existing Data Integrity
-- ============================================================================

-- Ensure settings table has required record
INSERT INTO settings (id, store_name, whatsapp_number)
VALUES (1, 'Mabief Imperial Suits', '237675785003')
ON CONFLICT (id) DO NOTHING;

-- Count products and testimonials
SELECT COUNT(*) as product_count FROM products;
SELECT COUNT(*) as testimonial_count FROM testimonials;
SELECT COUNT(*) as fee_count FROM delivery_fees;

-- ============================================================================
-- PHASE 6: Cleanup Old Data (Run with Caution)
-- ============================================================================

-- OPTIONAL: Remove inactive testimonials older than 1 year
-- DELETE FROM testimonials WHERE active = false AND created_at < NOW() - INTERVAL '1 year';

-- ============================================================================
-- VERIFICATION QUERIES (Run to confirm migration success)
-- ============================================================================

-- Check settings table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'settings' 
ORDER BY ordinal_position;

-- Check all indexes created
SELECT indexname FROM pg_indexes WHERE tablename != 'pg_toast'
ORDER BY indexname;

-- Check audit_logs table exists
SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs');

-- Check admin_sessions table exists
SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'admin_sessions');

-- ============================================================================
-- ROLLBACK PROCEDURES (If something goes wrong)
-- ============================================================================

-- Rollback: Remove columns
-- ALTER TABLE settings DROP COLUMN IF EXISTS admin_password_hash;
-- ALTER TABLE settings DROP COLUMN IF EXISTS session_timeout_minutes;
-- ALTER TABLE settings DROP COLUMN IF EXISTS updated_at;

-- Rollback: Remove indexes
-- DROP INDEX IF EXISTS idx_settings_id;
-- DROP INDEX IF EXISTS idx_testimonials_active;
-- DROP INDEX IF EXISTS idx_products_category;
-- DROP INDEX IF EXISTS idx_delivery_fees_city;

-- Rollback: Remove audit table
-- DROP TABLE IF EXISTS audit_logs;

-- Rollback: Remove sessions table
-- DROP TABLE IF EXISTS admin_sessions;

-- ============================================================================
-- NOTES
-- ============================================================================

-- 1. This migration is non-breaking - all changes are additive
-- 2. Indexes improve performance; you can add them anytime
-- 3. Audit logs are optional but recommended for production
-- 4. Sessions table enables multi-device admin access
-- 5. Backup your database before running this script!

-- Command to run this file:
-- psql -U postgres -d imperial_db -f DATABASE_MIGRATION.sql

-- Or from within psql:
-- imperial_db=# \i DATABASE_MIGRATION.sql

-- ============================================================================
-- END OF MIGRATION SCRIPT
-- ============================================================================
