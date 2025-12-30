import express from 'express';
import {
  getMyCertificates,
  getCertificateById,
  getHackathonCertificates,
  generateCertificate,
  verifyCertificate,
  bulkGenerateCertificates,
  autoGenerateCertificates,
  downloadCertificate
} from '../controllers/certificateController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Public route (no authentication required)
router.get('/verify/:certificateNumber', verifyCertificate);

// Protected routes (require authentication)
router.get('/', authenticateToken, getMyCertificates);
router.get('/hackathon/:hackathonId', authenticateToken, getHackathonCertificates);
router.get('/:id/download', authenticateToken, downloadCertificate);
router.get('/:id', authenticateToken, getCertificateById);
router.post('/', authenticateToken, generateCertificate);
router.post('/bulk', authenticateToken, bulkGenerateCertificates);
router.post('/auto-generate', authenticateToken, autoGenerateCertificates);

export default router;

