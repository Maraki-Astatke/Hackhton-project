import express from 'express';
import {
  getParticipantSessions,
  getMentorAvailabilityForParticipants
} from '../controllers/mentorController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// All routes require participant role (or any authenticated user can be a participant)
// Participants can be regular users, so we don't restrict by role here
// But we could add requireRole(['participant']) if needed

// Get sessions for participant's teams
router.get('/sessions', getParticipantSessions);

// Get mentor availability for hackathons participant is registered in
router.get('/mentors/availability', getMentorAvailabilityForParticipants);

export default router;

