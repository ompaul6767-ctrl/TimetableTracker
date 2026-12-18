import { Router } from 'express';
import {
  getMyFacultyPortalData,
  saveMyAvailability,
  saveMyPreferences,
} from '../controllers/facultyPortal.controller';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticateToken, requireRole(['FACULTY', 'COORDINATOR', 'ADMIN']));

router.get('/me', getMyFacultyPortalData);
router.put('/availability', saveMyAvailability);
router.put('/preferences', saveMyPreferences);

export default router;
