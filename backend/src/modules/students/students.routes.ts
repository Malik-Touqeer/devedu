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
import {
  AppError,
  parsePagination,
  sanitizePostgrestError,
  sendPaginated,
  sendSuccess,
} from '../../utils/errors.ts';

const createStudentSchema = z.object({
  admissionNo: z.string().min(1).max(60),
  registrationNo: z.string().max(60).optional(),
  name: z.string().min(2).max(140),
  gender: z.enum(['Male', 'Female']).optional(),
  dob: z.string().optional(),
  className: z.string().min(1).max(60),
  section: z.string().min(1).max(20).default('A'),
  academicSession: z.string().max(40).default('2026–2027'),
  guardianName: z.string().min(2).max(140),
  guardianRelation: z.string().max(40).optional(),
  guardianEmail: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(4).max(40),
  emergencyPhone: z.string().max(40).optional(),
  address: z.string().max(300).optional(),
  photoPath: z.string().optional(),
  photoUrl: z.string().optional(),
  previousSchool: z.string().max(160).optional(),
  feeStatus: z.enum(['Paid', 'Pending', 'Partial']).default('Pending'),
  attendanceRate: z.number().min(0).max(100).default(100),
  admissionDate: z.string().optional(),
  status: z.enum(['Active', 'Pending Approval', 'Withdrawn', 'Inactive']).default('Active'),
});

const updateStudentSchema = createStudentSchema.partial();

const promoteSchema = z.object({
  fromClass: z.string().min(1),
  toClass: z.string().min(1),
  newSession: z.string().min(1),
});

const bulkImportSchema = z.object({
  students: z.array(createStudentSchema).min(1).max(500),
});

function toDbStudent(schoolId: string, b: z.infer<typeof createStudentSchema>) {
  return {
    school_id: schoolId,
    admission_no: b.admissionNo,
    registration_no: b.registrationNo || null,
    name: b.name,
    gender: b.gender || null,
    dob: b.dob || null,
    class_name: b.className,
    section: b.section,
    academic_session: b.academicSession,
    guardian_name: b.guardianName,
    guardian_relation: b.guardianRelation || 'Father',
    guardian_email: b.guardianEmail || null,
    phone: b.phone,
    emergency_phone: b.emergencyPhone || null,
    address: b.address || '',
    photo_path: b.photoPath || null,
    photo_url: b.photoUrl || null,
    previous_school: b.previousSchool || null,
    fee_status: b.feeStatus,
    attendance_rate: b.attendanceRate,
    admission_date: b.admissionDate || new Date().toISOString().slice(0, 10),
    status: b.status,
  };
}

export const studentsRouter = Router();
studentsRouter.use(authenticate, requireTenantContext);

studentsRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const pg = parsePagination(req, ['created_at', 'name', 'admission_no', 'class_name']);
    const supabase = getSupabaseClient();
    const schoolId = req.activeSchoolId!;
    const role = req.activeMembership?.roleName;

    let query = supabase
      .from('students')
      .select('*', { count: 'exact' })
      .eq('school_id', schoolId)
      .order(pg.sortBy, { ascending: pg.sortOrder === 'asc' })
      .range(pg.offset, pg.offset + pg.limit - 1);

    // Enforce teacher class-level scoping
    if (!req.isSuperAdmin && role === 'Teacher') {
      const assigned = req.activeMembership?.assignedClasses || [];
      if (assigned.length === 0) return sendPaginated(res, [], 0, pg);
      query = query.in('class_name', assigned);
    }

    // Enforce parent/student personal scoping
    if (!req.isSuperAdmin && (role === 'Parent' || role === 'Student')) {
      const linked = req.activeMembership?.linkedStudentIds || [];
      if (linked.length === 0) return sendPaginated(res, [], 0, pg);
      query = query.in('id', linked);
    }

    if (typeof req.query.className === 'string' && req.query.className.trim()) {
      query = query.eq('class_name', req.query.className.trim());
    }
    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      query = query.eq('status', req.query.status.trim());
    }
    if (pg.search) {
      query = query.or(
        `name.ilike.%${pg.search}%,admission_no.ilike.%${pg.search}%,guardian_name.ilike.%${pg.search}%`
      );
    }

    const { data, count, error } = await query;
    if (error) throw sanitizePostgrestError(error);
    sendPaginated(res, data || [], count || 0, pg);
  } catch (err) {
    next(err);
  }
});

studentsRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', req.params.id)
      .eq('school_id', req.activeSchoolId!)
      .maybeSingle();

    if (error) throw sanitizePostgrestError(error);
    if (!data) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found in your school.');

    assertTeacherClassScope(req, data.class_name);
    if (
      !req.isSuperAdmin &&
      (req.activeMembership?.roleName === 'Parent' || req.activeMembership?.roleName === 'Student')
    ) {
      if (!(req.activeMembership?.linkedStudentIds || []).includes(data.id)) {
        throw new AppError(403, 'FORBIDDEN', 'You can only view your linked student profile.');
      }
    }

    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

studentsRouter.post(
  '/',
  requirePermission('students'),
  validateBody(createStudentSchema),
  async (req: AuthRequest, res, next) => {
    try {
      assertTeacherClassScope(req, req.body.className);
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('students')
        .insert(toDbStudent(req.activeSchoolId!, req.body))
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Admin',
        module: 'Students',
        action: `Enrolled student ${data.name} (${data.admission_no})`,
        targetEntity: 'student',
        targetId: data.id,
        req,
      });

      sendSuccess(res, data, 'Student enrolled successfully.', 201);
    } catch (err) {
      next(err);
    }
  }
);

studentsRouter.post(
  '/bulk-import',
  requirePermission('students'),
  validateBody(bulkImportSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const rows = req.body.students.map((s: z.infer<typeof createStudentSchema>) =>
        toDbStudent(req.activeSchoolId!, s)
      );
      const { data, error } = await supabase.from('students').insert(rows).select('*');
      if (error) throw sanitizePostgrestError(error);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Admin',
        module: 'Students',
        action: `Bulk imported ${(data || []).length} students`,
        targetEntity: 'student',
        req,
      });

      sendSuccess(res, { importedCount: (data || []).length, students: data || [] }, 'Students imported.', 201);
    } catch (err) {
      next(err);
    }
  }
);

studentsRouter.post(
  '/promote',
  requirePermission('academics', 'students'),
  validateBody(promoteSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('students')
        .update({
          class_name: req.body.toClass,
          academic_session: req.body.newSession,
        })
        .eq('school_id', req.activeSchoolId!)
        .eq('class_name', req.body.fromClass)
        .eq('status', 'Active')
        .select('id');

      if (error) throw sanitizePostgrestError(error);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Admin',
        module: 'Academics',
        action: `Promoted ${(data || []).length} students from ${req.body.fromClass} to ${req.body.toClass}`,
        req,
      });

      sendSuccess(res, { promotedCount: (data || []).length }, 'Students promoted successfully.');
    } catch (err) {
      next(err);
    }
  }
);

studentsRouter.patch(
  '/:id',
  requirePermission('students'),
  validateBody(updateStudentSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data: existing, error: findErr } = await supabase
        .from('students')
        .select('id, class_name')
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .maybeSingle();

      if (findErr) throw sanitizePostgrestError(findErr);
      if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student not found in your school.');
      assertTeacherClassScope(req, existing.class_name);

      const b = req.body;
      const updates: Record<string, unknown> = {};
      if (b.name !== undefined) updates.name = b.name;
      if (b.gender !== undefined) updates.gender = b.gender;
      if (b.dob !== undefined) updates.dob = b.dob;
      if (b.className !== undefined) updates.class_name = b.className;
      if (b.section !== undefined) updates.section = b.section;
      if (b.academicSession !== undefined) updates.academic_session = b.academicSession;
      if (b.guardianName !== undefined) updates.guardian_name = b.guardianName;
      if (b.guardianRelation !== undefined) updates.guardian_relation = b.guardianRelation;
      if (b.guardianEmail !== undefined) updates.guardian_email = b.guardianEmail;
      if (b.phone !== undefined) updates.phone = b.phone;
      if (b.emergencyPhone !== undefined) updates.emergency_phone = b.emergencyPhone;
      if (b.address !== undefined) updates.address = b.address;
      if (b.photoPath !== undefined) updates.photo_path = b.photoPath;
      if (b.photoUrl !== undefined) updates.photo_url = b.photoUrl;
      if (b.feeStatus !== undefined) updates.fee_status = b.feeStatus;
      if (b.attendanceRate !== undefined) updates.attendance_rate = b.attendanceRate;
      if (b.status !== undefined) updates.status = b.status;

      const { data, error } = await supabase
        .from('students')
        .update(updates)
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Admin',
        module: 'Students',
        action: `Updated student ${data.name}`,
        targetEntity: 'student',
        targetId: data.id,
        req,
      });

      sendSuccess(res, data, 'Student updated successfully.');
    } catch (err) {
      next(err);
    }
  }
);

studentsRouter.post(
  '/:id/approve',
  requirePermission('students'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('students')
        .update({ status: 'Active' })
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .select('*')
        .maybeSingle();

      if (error) throw sanitizePostgrestError(error);
      if (!data) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student not found.');
      sendSuccess(res, data, 'Student admission approved.');
    } catch (err) {
      next(err);
    }
  }
);

studentsRouter.delete(
  '/:id',
  requirePermission('students'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('students')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .select('id, name')
        .maybeSingle();

      if (error) throw sanitizePostgrestError(error);
      if (!data) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student not found in your school.');

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Admin',
        module: 'Students',
        action: `Removed student ${data.name}`,
        targetEntity: 'student',
        targetId: data.id,
        req,
      });

      sendSuccess(res, { deleted: true, id: data.id }, 'Student deleted.');
    } catch (err) {
      next(err);
    }
  }
);
