import express from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import {
  getPendingOrganizers,
  getAllOrganizers,
  approveOrganizer,
  rejectOrganizer,
  getSystemStats
} from '../controllers/adminController.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireRole(['admin']));

// Get pending organizer requests
router.get('/organizers/pending', getPendingOrganizers);

// Get all organizers (with optional status filter: ?status=pending|approved|all)
router.get('/organizers', getAllOrganizers);

// Approve organizer
router.post('/organizers/:id/approve', approveOrganizer);

// Reject organizer
router.post('/organizers/:id/reject', rejectOrganizer);

// Get system statistics
router.get('/stats', getSystemStats);

export default router;
