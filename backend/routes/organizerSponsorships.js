import express from 'express';
import {
  getAllSponsors,
  getSponsorshipRequests,
  approveSponsorshipRequest,
  rejectSponsorshipRequest,
  addSponsorToHackathon
} from '../controllers/sponsorController.js';
import { authenticateToken, requireRole, requireApprovedOrganizer } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// All routes require organizer role
router.use(requireRole(['organizer']));

// All routes require approved organizer
router.use(requireApprovedOrganizer);

// Get all sponsors (for selecting when adding sponsors)
router.get('/sponsors', getAllSponsors);

// Get sponsorship requests for organizer's hackathons
router.get('/requests', getSponsorshipRequests);

// Approve sponsorship request
router.post('/requests/:requestId/approve', approveSponsorshipRequest);

// Reject sponsorship request
router.post('/requests/:requestId/reject', rejectSponsorshipRequest);

// Add sponsor directly to hackathon
router.post('/add', addSponsorToHackathon);

export default router;

