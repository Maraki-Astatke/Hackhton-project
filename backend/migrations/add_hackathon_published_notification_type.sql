-- Add 'hackathon_published' notification type to allow notifications when hackathons are published
-- This migration updates the CHECK constraint to include the new notification type

-- Drop the existing constraint
ALTER TABLE notifications 
DROP CONSTRAINT IF EXISTS notifications_type_check;

-- Recreate the constraint with the new 'hackathon_published' type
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
  'sponsor_team_chat_message',
  'hackathon_published'
));

-- Verify the constraint was added successfully
-- You can verify with: 
-- SELECT conname, pg_get_constraintdef(oid) 
-- FROM pg_constraint 
-- WHERE conrelid = 'notifications'::regclass 
-- AND conname = 'notifications_type_check';

