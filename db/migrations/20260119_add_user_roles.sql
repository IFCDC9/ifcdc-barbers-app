-- Add role column to users table with constraint
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS role VARCHAR(32) NOT NULL DEFAULT 'client';

-- Add constraint to enforce valid roles
ALTER TABLE users 
ADD CONSTRAINT users_role_check 
CHECK (role IN ('client', 'barber', 'admin', 'super_admin'));

-- Create index for role-based queries
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
