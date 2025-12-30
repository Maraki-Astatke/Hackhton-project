import express from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import {
  getPendingOrganizers,
  getAllOrganizers,
  approveOrganizer,
  rejectOrganizer,
  getSystemStats,
  getAllAdvertisements,
  approveAdvertisement,
  rejectAdvertisement,
  getAdvertisementStats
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

// Advertisement management
router.get('/advertisements', getAllAdvertisements);
router.get('/advertisements/stats', getAdvertisementStats);
router.post('/advertisements/:id/approve', approveAdvertisement);
router.post('/advertisements/:id/reject', rejectAdvertisement);

export default router;
