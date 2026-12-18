import { Router } from 'express';
import authRoutes from './auth.routes';
import dashboardRoutes from './dashboard.routes';
import masterDataRoutes from './masterData.routes';
import facultyPortalRoutes from './facultyPortal.routes';

const router = Router();

// Health check
router.get('/health', async (_req, res) => {
  try {
    const { prisma } = await import('../lib/prisma');
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      data: {
        status: 'healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
      },
    });
  } catch {
    res.status(503).json({
      success: false,
      data: {
        status: 'unhealthy',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      },
    });
  }
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/master', masterDataRoutes);
router.use('/faculty-portal', facultyPortalRoutes);

export default router;
