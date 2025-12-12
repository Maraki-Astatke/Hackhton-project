-- Create notifications table if it doesn't exist
-- This table stores notifications for users (sponsors, participants, organizers, etc.)

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    related_entity_type VARCHAR(50),
    related_entity_id INTEGER,
    action_url TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_related_entity ON notifications(related_entity_type, related_entity_id) WHERE related_entity_type IS NOT NULL;

-- Add CHECK constraint for notification types
ALTER TABLE notifications 
DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications 
ADD CONSTRAINT notifications_type_check 
CHECK (type IN (
  'team_invite',
  'team_request',
  'team_request_accepted',
  'team_request_rejected',
  'team_member_joined',
  'event_update',
  'project_feedback',
  'sponsorship_offer',
  'sponsorship_request',
  'sponsorship_approved',
  'sponsorship_rejected',
  'sponsorship_cancelled',
  'chat_message',
  'system_alert',
  'connection_request',
  'connection_approved',
  'connection_declined',
  'sponsor_team_chat_message'
));

-- Add CHECK constraint for related_entity_type
ALTER TABLE notifications 
DROP CONSTRAINT IF EXISTS notifications_related_entity_type_check;

ALTER TABLE notifications 
ADD CONSTRAINT notifications_related_entity_type_check 
CHECK (related_entity_type IS NULL OR related_entity_type IN (
  'hackathon',
  'team',
  'project',
  'sponsorship',
  'connection_request'
));

-- Add comments for documentation
COMMENT ON TABLE notifications IS 'Stores notifications for users across the platform';
COMMENT ON COLUMN notifications.type IS 'Type of notification (team_invite, connection_request, etc.)';
COMMENT ON COLUMN notifications.related_entity_type IS 'Type of entity this notification relates to (hackathon, team, project, etc.)';
COMMENT ON COLUMN notifications.related_entity_id IS 'ID of the related entity';
COMMENT ON COLUMN notifications.action_url IS 'URL to navigate to when notification is clicked';
COMMENT ON COLUMN notifications.expires_at IS 'Optional expiration date for the notification';
