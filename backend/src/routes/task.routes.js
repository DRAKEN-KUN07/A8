import { Router } from 'express';
import {
  clearCompletedTasks,
  createTask,
  deleteTask,
  getTask,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/task.controller.js';
import {
  validateCreateTask,
  validateListQuery,
  validateObjectId,
  validateUpdateStatus,
  validateUpdateTask,
} from '../middlewares/validate.middleware.js';

const router = Router();

router.get('/', validateListQuery, getTasks);
router.post('/', validateCreateTask, createTask);
router.delete('/completed', clearCompletedTasks);
router.get('/:id', validateObjectId('id'), getTask);
router.put('/:id', validateObjectId('id'), validateUpdateTask, updateTask);
router.patch('/:id', validateObjectId('id'), validateUpdateTask, updateTask);
router.patch('/:id/status', validateObjectId('id'), validateUpdateStatus, updateTaskStatus);
router.delete('/:id', validateObjectId('id'), deleteTask);

export default router;
