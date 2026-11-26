import { Router } from 'express';
import mongoose from 'mongoose';
import taskRoutes from './task.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = dbStates[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    success: true,
    status: 'ok',
    database: state,
    timestamp: new Date().toISOString(),
  });
});

router.use('/tasks', taskRoutes);

export default router;
