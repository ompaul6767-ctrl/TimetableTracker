import { Router } from 'express';
import {
  getFacultyList,
  getSubjectsList,
  getRoomsAndLabs,
  getDivisionsList,
  getTimeSlotsList,
  getTeachingAssignments,
  getAvailabilityOverview,
  getAuditLogs,
} from '../controllers/masterData.controller';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/time-slots', requireRole(['ADMIN', 'COORDINATOR', 'FACULTY']), getTimeSlotsList);

router.use(requireRole(['ADMIN', 'COORDINATOR']));
router.get('/faculty', getFacultyList);
router.get('/subjects', getSubjectsList);
router.get('/rooms-labs', getRoomsAndLabs);
router.get('/divisions', getDivisionsList);
router.get('/teaching-assignments', getTeachingAssignments);
router.get('/availability', getAvailabilityOverview);
router.get('/audit-logs', getAuditLogs);

export default router;
