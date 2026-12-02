import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../../config/supabase.ts';
import { authenticate, requirePermission, requireTenantContext } from '../../middleware/auth.ts';
import { validateBody } from '../../middleware/security.ts';
import { AuthRequest } from '../../types/express.ts';
import { sanitizePostgrestError, sendSuccess } from '../../utils/errors.ts';

const createSlotSchema = z.object({
  className: z.string().min(1).max(60),
  section: z.string().min(1).max(20).default('A'),
  day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']),
  period: z.number().int().min(1).max(12),
  timeRange: z.string().min(3).max(40),
  subject: z.string().min(1).max(80),
  teacherName: z.string().min(1).max(120),
  room: z.string().max(40).default(''),
});

export const timetableRouter = Router();
timetableRouter.use(authenticate, requireTenantContext);

timetableRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('timetable_slots')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .order('day', { ascending: true })
      .order('period', { ascending: true });

    if (typeof req.query.className === 'string' && req.query.className.trim()) {
      query = query.eq('class_name', req.query.className.trim());
    }

    const { data, error } = await query;
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

timetableRouter.post(
  '/',
  requirePermission('timetable'),
  validateBody(createSlotSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('timetable_slots')
        .insert({
          school_id: req.activeSchoolId!,
          class_name: b.className,
          section: b.section,
          day: b.day,
          period: b.period,
          time_range: b.timeRange,
          subject: b.subject,
          teacher_name: b.teacherName,
          room: b.room,
        })
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Timetable slot added.', 201);
    } catch (err) {
      next(err);
    }
  }
);

timetableRouter.delete(
  '/:id',
  requirePermission('timetable'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('timetable_slots')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!);
      if (error) throw sanitizePostgrestError(error);
      sendSuccess(res, { deleted: true }, 'Timetable slot removed.');
    } catch (err) {
      next(err);
    }
  }
);
