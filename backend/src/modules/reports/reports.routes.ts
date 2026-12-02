import { Router } from 'express';
import { getSupabaseClient } from '../../config/supabase.ts';
import {
  authenticate,
  requirePermission,
  requirePlatformAdmin,
  requireTenantContext,
} from '../../middleware/auth.ts';
import { AuthRequest } from '../../types/express.ts';
import { sanitizePostgrestError, sendSuccess } from '../../utils/errors.ts';

export const reportsRouter = Router();
reportsRouter.use(authenticate);

async function getAllPlatformSchools() {
  const supabase = getSupabaseClient();
  const pageSize = 1000;
  const schools: Record<string, unknown>[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw sanitizePostgrestError(error);
    const page = (data || []) as Record<string, unknown>[];
    schools.push(...page);
    if (page.length < pageSize) return schools;
  }
}

// Platform-wide dashboard metrics (Super Admin only)
reportsRouter.get('/platform-summary', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const [
      schools,
      brandings,
      students,
      teachers,
      invoices,
      enquiries,
      auditLogs,
      memberships,
      backups,
    ] = await Promise.all([
      getAllPlatformSchools(),
      supabase.from('school_brandings').select('*'),
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('teachers').select('id', { count: 'exact', head: true }),
      supabase.from('subscription_invoices').select('*').order('billing_date', { ascending: false }).limit(100),
      supabase.from('demo_enquiries').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      supabase
        .from('school_memberships')
        .select('*, users:user_id (id, full_name, email, phone, status, is_email_verified, last_login_at)')
        .order('created_at', { ascending: false })
        .limit(250),
      supabase.from('backup_snapshots').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    const schoolList = schools;
    const today = new Date().toISOString().slice(0, 10);
    const activeSchools = schoolList.filter(
      (school) =>
        school.subscription_status === 'active' &&
        school.status === 'Active' &&
        String(school.subscription_end) >= today
    );
    const totalMrr = activeSchools.reduce(
      (sum, school) => sum + Number(school.monthly_fee_pkr || 0),
      0
    );

    sendSuccess(res, {
      stats: {
        totalSchools: schoolList.length,
        activeSchools: activeSchools.length,
        totalStudents: students.count || 0,
        totalTeachers: teachers.count || 0,
        monthlyRecurringRevenuePKR: totalMrr,
      },
      schools: schoolList,
      brandings: brandings.data || [],
      invoices: invoices.data || [],
      demoEnquiries: enquiries.data || [],
      auditLogs: auditLogs.data || [],
      memberships: memberships.data || [],
      backups: backups.data || [],
    });
  } catch (err) {
    next(err);
  }
});

// School-scoped ERP dashboard summary & workspace hydration payload
reportsRouter.get('/school-workspace', requireTenantContext, async (req: AuthRequest, res, next) => {
  try {
    const sid = req.activeSchoolId!;
    const supabase = getSupabaseClient();
    const role = req.activeMembership?.roleName;
    const assignedClasses = req.activeMembership?.assignedClasses || [];
    const linkedStudentIds = req.activeMembership?.linkedStudentIds || [];
    const today = new Date().toISOString().slice(0, 10);

    let studentsQuery = supabase.from('students').select('*').eq('school_id', sid);
    let examsQuery = supabase.from('exam_results').select('*').eq('school_id', sid);
    let schedulesQuery = supabase.from('exam_schedules').select('*').eq('school_id', sid);
    let homeworkQuery = supabase.from('homework_assignments').select('*').eq('school_id', sid);
    let feesQuery = supabase.from('fee_records').select('*').eq('school_id', sid);

    if (!req.isSuperAdmin && role === 'Teacher') {
      if (assignedClasses.length > 0) {
        studentsQuery = studentsQuery.in('class_name', assignedClasses);
        examsQuery = examsQuery.in('class_name', assignedClasses);
        schedulesQuery = schedulesQuery.in('class_name', assignedClasses);
        homeworkQuery = homeworkQuery.in('class_name', assignedClasses);
      } else {
        studentsQuery = studentsQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }
    } else if (!req.isSuperAdmin && (role === 'Parent' || role === 'Student')) {
      if (linkedStudentIds.length > 0) {
        studentsQuery = studentsQuery.in('id', linkedStudentIds);
        examsQuery = examsQuery.in('student_id', linkedStudentIds);
        feesQuery = feesQuery.in('student_id', linkedStudentIds);
      } else {
        studentsQuery = studentsQuery.eq('id', '00000000-0000-0000-0000-000000000000');
        examsQuery = examsQuery.eq('id', '00000000-0000-0000-0000-000000000000');
        feesQuery = feesQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }
    }

    const canManageStaffAccess =
      req.isSuperAdmin ||
      ['School Admin', 'Principal', 'Vice Principal'].includes(role || '') ||
      (req.activeMembership?.permissions || []).includes('staff-access');

    const [
      schoolRes,
      brandingRes,
      sessionsRes,
      classesRes,
      subjectsRes,
      studentsRes,
      teachersRes,
      staffRes,
      attendanceRes,
      staffAttendanceRes,
      feeStructuresRes,
      feesRes,
      incomesRes,
      expensesRes,
      schedulesRes,
      examsRes,
      homeworkRes,
      timetableRes,
      announcementsRes,
      membershipsRes,
      auditLogsRes,
      backupsRes,
    ] = await Promise.all([
      supabase.from('schools').select('*').eq('id', sid).maybeSingle(),
      supabase.from('school_brandings').select('*').eq('school_id', sid).maybeSingle(),
      supabase.from('academic_sessions').select('*').eq('school_id', sid),
      supabase.from('classes').select('*').eq('school_id', sid),
      supabase.from('subjects').select('*').eq('school_id', sid),
      studentsQuery,
      supabase.from('teachers').select('*').eq('school_id', sid),
      supabase.from('staff_members').select('*').eq('school_id', sid),
      supabase
        .from('student_attendance')
        .select('*')
        .eq('school_id', sid)
        .eq('attendance_date', today),
      supabase
        .from('staff_attendance')
        .select('*')
        .eq('school_id', sid)
        .eq('attendance_date', today),
      supabase.from('fee_structures').select('*').eq('school_id', sid),
      feesQuery,
      supabase.from('incomes').select('*').eq('school_id', sid),
      supabase.from('expenses').select('*').eq('school_id', sid),
      schedulesQuery,
      examsQuery,
      homeworkQuery,
      supabase.from('timetable_slots').select('*').eq('school_id', sid),
      supabase.from('announcements').select('*').eq('school_id', sid),
      canManageStaffAccess
        ? supabase
            .from('school_memberships')
            .select('*, users:user_id (id, full_name, email, phone, status, is_email_verified, last_login_at)')
            .eq('school_id', sid)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        .from('audit_logs')
        .select('*')
        .eq('school_id', sid)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('backup_snapshots')
        .select('*')
        .eq('school_id', sid)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const feeList = feesRes.data || [];
    const totalCollectedPKR = feeList.reduce((s, f) => s + Number(f.paid_amount || 0), 0);
    const totalPendingPKR = feeList.reduce((s, f) => s + Number(f.due_amount || 0), 0);
    const totalExpensesPKR = (expensesRes.data || []).reduce(
      (s, e) => s + Number(e.amount_pkr || 0),
      0
    );

    sendSuccess(res, {
      stats: {
        totalStudents: (studentsRes.data || []).length,
        totalTeachers: (teachersRes.data || []).length,
        totalStaff: (staffRes.data || []).length,
        totalClasses: (classesRes.data || []).length,
        totalCollectedPKR,
        totalPendingPKR,
        totalExpensesPKR,
      },
      school: schoolRes.data,
      branding: brandingRes.data,
      sessions: sessionsRes.data || [],
      classes: classesRes.data || [],
      subjects: subjectsRes.data || [],
      students: studentsRes.data || [],
      teachers: teachersRes.data || [],
      staffMembers: staffRes.data || [],
      attendance: attendanceRes.data || [],
      staffAttendance: staffAttendanceRes.data || [],
      feeStructures: feeStructuresRes.data || [],
      fees: feeList,
      incomes: incomesRes.data || [],
      expenses: expensesRes.data || [],
      examSchedules: schedulesRes.data || [],
      exams: examsRes.data || [],
      homework: homeworkRes.data || [],
      timetable: timetableRes.data || [],
      announcements: announcementsRes.data || [],
      memberships: membershipsRes.data || [],
      auditLogs: auditLogsRes.data || [],
      backups: backupsRes.data || [],
    });
  } catch (err) {
    next(err);
  }
});

// Audit Logs (tenant-scoped unless Super Admin)
reportsRouter.get('/audit-logs', async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);

    if (!req.isSuperAdmin) {
      if (!req.activeSchoolId) return sendSuccess(res, []);
      query = query.eq('school_id', req.activeSchoolId);
    } else if (typeof req.query.schoolId === 'string' && req.query.schoolId.trim()) {
      query = query.eq('school_id', req.query.schoolId.trim());
    }

    const { data, error } = await query;
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

// Backups list & snapshot creation
reportsRouter.get('/backups', requireTenantContext, requirePermission('security'), async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('backup_snapshots')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (!req.isSuperAdmin) {
      query = query.eq('school_id', req.activeSchoolId!);
    }

    const { data, error } = await query;
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

reportsRouter.post('/backups', requireTenantContext, requirePermission('security'), async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const sid = req.activeSchoolId!;
    const [stCount, tcCount, feeCount] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('school_id', sid),
      supabase.from('teachers').select('id', { count: 'exact', head: true }).eq('school_id', sid),
      supabase.from('fee_records').select('id', { count: 'exact', head: true }).eq('school_id', sid),
    ]);

    const recordsCount = (stCount.count || 0) + (tcCount.count || 0) + (feeCount.count || 0);
    const label =
      typeof req.body?.label === 'string' && req.body.label.trim()
        ? req.body.label.trim()
        : `Snapshot ${new Date().toISOString().slice(0, 16)}`;

    const { data, error } = await supabase
      .from('backup_snapshots')
      .insert({
        school_id: sid,
        label,
        created_by: req.user!.id,
        records_count: recordsCount,
        size_kb: Math.max(8, Math.round(recordsCount * 1.6)),
      })
      .select('*')
      .single();

    if (error || !data) throw sanitizePostgrestError(error);
    sendSuccess(res, data, 'Backup snapshot created.', 201);
  } catch (err) {
    next(err);
  }
});
