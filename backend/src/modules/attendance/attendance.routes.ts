import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../../config/supabase.ts';
import {
  assertTeacherClassScope,
  authenticate,
  requirePermission,
  requireTenantContext,
} from '../../middleware/auth.ts';
import { validateBody } from '../../middleware/security.ts';
import { recordAuditLog } from '../../services/audit.service.ts';
import { AuthRequest } from '../../types/express.ts';
import { AppError, sanitizePostgrestError, sendSuccess } from '../../utils/errors.ts';

const markStudentAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  entries: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        status: z.enum(['Present', 'Absent', 'Late', 'Leave']),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1)
    .max(300),
});

const markStaffAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  memberId: z.string().min(1),
  memberType: z.enum(['teacher', 'staff']).default('teacher'),
  status: z.enum(['Present', 'Absent', 'Late', 'Leave']),
});

export const attendanceRouter = Router();
attendanceRouter.use(authenticate, requireTenantContext);

attendanceRouter.get('/students', async (req: AuthRequest, res, next) => {
  try {
    const date =
      typeof req.query.date === 'string' && req.query.date.trim()
        ? req.query.date.trim()
        : new Date().toISOString().slice(0, 10);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('student_attendance')
      .select('*, students!inner(id, name, class_name, section)')
      .eq('school_id', req.activeSchoolId!)
      .eq('attendance_date', date);

    if (error) throw sanitizePostgrestError(error);

    let rows = data || [];
    if (!req.isSuperAdmin && req.activeMembership?.roleName === 'Teacher') {
      const allowed = new Set(req.activeMembership.assignedClasses || []);
      rows = rows.filter((r: Record<string, unknown>) => {
        const st = r.students as { class_name?: string } | undefined;
        return st?.class_name ? allowed.has(st.class_name) : false;
      });
    }

    sendSuccess(res, { date, records: rows });
  } catch (err) {
    next(err);
  }
});

attendanceRouter.post(
  '/students',
  requirePermission('attendance'),
  validateBody(markStudentAttendanceSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const date = req.body.date || new Date().toISOString().slice(0, 10);
      const studentIds = req.body.entries.map((e: { studentId: string }) => e.studentId);

      // Verify ALL students belong strictly to this school (and teacher's assigned classes)
      const { data: validStudents, error: stErr } = await supabase
        .from('students')
        .select('id, class_name')
        .eq('school_id', req.activeSchoolId!)
        .in('id', studentIds);

      if (stErr) throw sanitizePostgrestError(stErr);
      if (!validStudents || validStudents.length !== studentIds.length) {
        throw new AppError(
          403,
          'CROSS_TENANT_ACCESS_DENIED',
          'One or more students do not belong to your authorized school.'
        );
      }

      for (const st of validStudents) {
        assertTeacherClassScope(req, st.class_name);
      }

      const rows = req.body.entries.map(
        (e: { studentId: string; status: string; notes?: string }) => ({
          school_id: req.activeSchoolId!,
          student_id: e.studentId,
          attendance_date: date,
          status: e.status,
          notes: e.notes || '',
          marked_by: req.user!.id,
        })
      );

      const { data, error } = await supabase
        .from('student_attendance')
        .upsert(rows, { onConflict: 'school_id,student_id,attendance_date' })
        .select('*');

      if (error) throw sanitizePostgrestError(error);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Staff',
        module: 'Attendance',
        action: `Recorded student attendance for ${rows.length} student(s) on ${date}`,
        req,
      });

      sendSuccess(res, { date, updatedCount: (data || []).length, records: data || [] }, 'Attendance saved.');
    } catch (err) {
      next(err);
    }
  }
);

attendanceRouter.get('/staff', requirePermission('attendance'), async (req: AuthRequest, res, next) => {
  try {
    const date =
      typeof req.query.date === 'string' && req.query.date.trim()
        ? req.query.date.trim()
        : new Date().toISOString().slice(0, 10);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_attendance')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .eq('attendance_date', date);

    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, { date, records: data || [] });
  } catch (err) {
    next(err);
  }
});

attendanceRouter.post(
  '/staff',
  requirePermission('attendance'),
  validateBody(markStaffAttendanceSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const date = req.body.date || new Date().toISOString().slice(0, 10);
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('staff_attendance')
        .upsert(
          {
            school_id: req.activeSchoolId!,
            member_id: req.body.memberId,
            member_type: req.body.memberType,
            attendance_date: date,
            status: req.body.status,
            marked_by: req.user!.id,
          },
          { onConflict: 'school_id,member_id,attendance_date' }
        )
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Staff attendance saved.');
    } catch (err) {
      next(err);
    }
  }
);
