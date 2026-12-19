import { Router } from 'express';
import { mediaRoutes } from './modules/media/media.routes.ts';

import { adminRoutes } from './modules/admin/admin.routes.ts';
import { attendanceRoutes } from './modules/attendance/attendance.routes.ts';
import { authRoutes } from './modules/auth/auth.routes.ts';
import { batchesRoutes } from './modules/batches/batches.routes.ts';
import { feesRoutes } from './modules/fees/fees.routes.ts';
import { lessonsRoutes } from './modules/lessons/lessons.routes.ts';
import { holidaysRoutes } from './modules/holidays/holidays.routes.ts';
import { galleryRoutes } from './modules/gallery/gallery.routes.ts';
import { parentsRoutes } from './modules/parents/parents.routes.ts';
import { pickupRoutes } from './modules/pickups/pickup.routes.ts';
import { projectsRoutes } from './modules/projects/projects.routes.ts';
import { pushRoutes } from './modules/push/push.routes.ts';
import { signupTimeSlotsRoutes } from './modules/signup-time-slots/signup-time-slots.routes.ts';
import { tasksRoutes } from './modules/tasks/tasks.routes.ts';
import { usersRoutes } from './modules/users/users.routes.ts';
import { videosRoutes } from './modules/videos/videos.routes.ts';

export const apiRouter = Router()
  .get('/health', (_req, res) => {
    res.json({ data: { status: 'ok', time: new Date().toISOString() } });
  })
  .use('/media', mediaRoutes)
  .use('/auth', authRoutes)
  .use('/push', pushRoutes)
  .use('/signup-time-slots', signupTimeSlotsRoutes)
  .use('/admin', adminRoutes)
  .use('/users', usersRoutes)
  .use('/parents', parentsRoutes)
  .use('/pickups', pickupRoutes)
  .use('/batches', batchesRoutes)
  .use('/attendance', attendanceRoutes)
  .use('/fees', feesRoutes)
  .use('/gallery', galleryRoutes)
  .use('/projects', projectsRoutes)
  .use('/holidays', holidaysRoutes)
  .use('/lessons', lessonsRoutes)
  .use('/tasks', tasksRoutes)
  .use('/videos', videosRoutes);
