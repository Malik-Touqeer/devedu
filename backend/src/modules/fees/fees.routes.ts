import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../../config/supabase.ts';
import { authenticate, requirePermission, requireTenantContext } from '../../middleware/auth.ts';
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

const createFeeStructureSchema = z.object({
  className: z.string().min(1).max(60),
  feeType: z.enum([
    'Monthly Tuition',
    'Admission Fee',
    'Annual Charges',
    'Examination Fee',
    'Computer Lab',
    'Transport Fee',
    'Library Fee',
  ]),
  frequency: z.enum(['Monthly', 'Annual', 'One-Time']),
  amountPKR: z.number().int().min(0),
});

const createFeeRecordSchema = z.object({
  receiptNo: z.string().min(1).max(60),
  studentId: z.string().uuid(),
  studentName: z.string().min(1).max(140),
  className: z.string().min(1).max(60),
  month: z.string().min(1).max(40),
  totalFee: z.number().int().min(0),
  discountPKR: z.number().int().min(0).default(0),
  lateFinePKR: z.number().int().min(0).default(0),
  paidAmount: z.number().int().min(0).default(0),
  paymentMethod: z.enum(['Cash', 'Bank Transfer', 'Online']).default('Cash'),
  paymentDate: z.string().optional(),
});

const createIncomeSchema = z.object({
  receiptNo: z.string().min(1).max(60),
  title: z.string().min(2).max(160),
  category: z.enum(['Fee Income', 'Admission Income', 'Books & Uniform', 'Other Income']),
  amountPKR: z.number().int().min(0),
  date: z.string().optional(),
  receivedFrom: z.string().min(2).max(140),
  paymentMethod: z.enum(['Cash', 'Bank Transfer', 'Online']).default('Cash'),
});

const createExpenseSchema = z.object({
  voucherNo: z.string().min(1).max(60),
  title: z.string().min(2).max(160),
  category: z.enum([
    'Staff Salaries',
    'Teacher Salaries',
    'Utilities',
    'Maintenance',
    'Lab & Supplies',
    'Stationery',
    'Transport & Events',
    'Other',
  ]),
  amountPKR: z.number().int().min(0),
  date: z.string().optional(),
  paidTo: z.string().min(2).max(140),
  status: z.enum(['Paid', 'Pending']).default('Paid'),
  notes: z.string().max(400).optional().default(''),
});

export const feesRouter = Router();
feesRouter.use(authenticate, requireTenantContext);

// Fee Records
feesRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const pg = parsePagination(req, ['created_at', 'payment_date', 'status']);
    const supabase = getSupabaseClient();
    const role = req.activeMembership?.roleName;

    let query = supabase
      .from('fee_records')
      .select('*', { count: 'exact' })
      .eq('school_id', req.activeSchoolId!)
      .order(pg.sortBy, { ascending: pg.sortOrder === 'asc' })
      .range(pg.offset, pg.offset + pg.limit - 1);

    if (!req.isSuperAdmin && (role === 'Parent' || role === 'Student')) {
      const linked = req.activeMembership?.linkedStudentIds || [];
      if (linked.length === 0) return sendPaginated(res, [], 0, pg);
      query = query.in('student_id', linked);
    }

    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      query = query.eq('status', req.query.status.trim());
    }
    if (pg.search) {
      query = query.or(
        `student_name.ilike.%${pg.search}%,receipt_no.ilike.%${pg.search}%`
      );
    }

    const { data, count, error } = await query;
    if (error) throw sanitizePostgrestError(error);
    sendPaginated(res, data || [], count || 0, pg);
  } catch (err) {
    next(err);
  }
});

feesRouter.post(
  '/',
  requirePermission('fees'),
  validateBody(createFeeRecordSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const supabase = getSupabaseClient();

      // Verify student belongs strictly to this school
      const { data: student } = await supabase
        .from('students')
        .select('id')
        .eq('id', b.studentId)
        .eq('school_id', req.activeSchoolId!)
        .maybeSingle();

      if (!student) {
        throw new AppError(
          403,
          'CROSS_TENANT_ACCESS_DENIED',
          'Student does not belong to your authorized school.'
        );
      }

      const netTotal = Math.max(0, b.totalFee - b.discountPKR + b.lateFinePKR);
      const dueAmount = Math.max(0, netTotal - b.paidAmount);
      const status = dueAmount === 0 ? 'Paid' : b.paidAmount > 0 ? 'Partial' : 'Pending';

      const { data, error } = await supabase
        .from('fee_records')
        .insert({
          school_id: req.activeSchoolId!,
          receipt_no: b.receiptNo,
          student_id: b.studentId,
          student_name: b.studentName,
          class_name: b.className,
          month: b.month,
          total_fee: b.totalFee,
          discount_pkr: b.discountPKR,
          late_fine_pkr: b.lateFinePKR,
          paid_amount: b.paidAmount,
          due_amount: dueAmount,
          payment_method: b.paymentMethod,
          status,
          payment_date: b.paymentDate || new Date().toISOString().slice(0, 10),
        })
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);

      await supabase
        .from('students')
        .update({ fee_status: status })
        .eq('id', b.studentId)
        .eq('school_id', req.activeSchoolId!);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Accountant',
        module: 'Fees',
        action: `Created fee receipt ${data.receipt_no} for ${data.student_name} (${status})`,
        targetEntity: 'fee_record',
        targetId: data.id,
        req,
      });

      sendSuccess(res, data, 'Fee voucher recorded.', 201);
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.post(
  '/:id/mark-paid',
  requirePermission('fees'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data: existing, error: findErr } = await supabase
        .from('fee_records')
        .select('*')
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .maybeSingle();

      if (findErr) throw sanitizePostgrestError(findErr);
      if (!existing) throw new AppError(404, 'FEE_NOT_FOUND', 'Fee record not found.');

      const netTotal = Math.max(
        0,
        existing.total_fee - (existing.discount_pkr || 0) + (existing.late_fine_pkr || 0)
      );
      const today = new Date().toISOString().slice(0, 10);

      const { data, error } = await supabase
        .from('fee_records')
        .update({
          paid_amount: netTotal,
          due_amount: 0,
          status: 'Paid',
          payment_date: today,
        })
        .eq('id', existing.id)
        .eq('school_id', req.activeSchoolId!)
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);

      await supabase
        .from('students')
        .update({ fee_status: 'Paid' })
        .eq('id', existing.student_id)
        .eq('school_id', req.activeSchoolId!);

      await recordAuditLog({
        schoolId: req.activeSchoolId!,
        actorUserId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.activeMembership?.roleName || 'Accountant',
        module: 'Fees',
        action: `Marked fee receipt ${existing.receipt_no} as Paid`,
        targetEntity: 'fee_record',
        targetId: existing.id,
        req,
      });

      sendSuccess(res, data, 'Fee marked as paid.');
    } catch (err) {
      next(err);
    }
  }
);

// Fee Structures
feesRouter.get('/structures', async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('fee_structures')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .order('class_name', { ascending: true });
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

feesRouter.post(
  '/structures',
  requirePermission('fees'),
  validateBody(createFeeStructureSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('fee_structures')
        .insert({
          school_id: req.activeSchoolId!,
          class_name: b.className,
          fee_type: b.feeType,
          frequency: b.frequency,
          amount_pkr: b.amountPKR,
        })
        .select('*')
        .single();
      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Fee structure added.', 201);
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.delete(
  '/structures/:id',
  requirePermission('fees'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('fee_structures')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!);
      if (error) throw sanitizePostgrestError(error);
      sendSuccess(res, { deleted: true }, 'Fee structure deleted.');
    } catch (err) {
      next(err);
    }
  }
);

// Incomes & Expenses
feesRouter.get('/incomes', requirePermission('fees', 'expenses'), async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('incomes')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .order('date', { ascending: false });
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

feesRouter.post(
  '/incomes',
  requirePermission('fees', 'expenses'),
  validateBody(createIncomeSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('incomes')
        .insert({
          school_id: req.activeSchoolId!,
          receipt_no: b.receiptNo,
          title: b.title,
          category: b.category,
          amount_pkr: b.amountPKR,
          date: b.date || new Date().toISOString().slice(0, 10),
          received_from: b.receivedFrom,
          payment_method: b.paymentMethod,
        })
        .select('*')
        .single();
      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Income recorded.', 201);
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.get('/expenses', requirePermission('expenses'), async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .order('date', { ascending: false });
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

feesRouter.post(
  '/expenses',
  requirePermission('expenses'),
  validateBody(createExpenseSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          school_id: req.activeSchoolId!,
          voucher_no: b.voucherNo,
          title: b.title,
          category: b.category,
          amount_pkr: b.amountPKR,
          date: b.date || new Date().toISOString().slice(0, 10),
          paid_to: b.paidTo,
          status: b.status,
          notes: b.notes,
        })
        .select('*')
        .single();
      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Expense recorded.', 201);
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.patch(
  '/expenses/:id/toggle-status',
  requirePermission('expenses'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data: existing } = await supabase
        .from('expenses')
        .select('id, status')
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .maybeSingle();

      if (!existing) throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense record not found.');
      const nextStatus = existing.status === 'Paid' ? 'Pending' : 'Paid';
      const { data, error } = await supabase
        .from('expenses')
        .update({ status: nextStatus })
        .eq('id', existing.id)
        .eq('school_id', req.activeSchoolId!)
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Expense status toggled.');
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.delete(
  '/incomes/:id',
  requirePermission('fees', 'expenses'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('incomes')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!);
      if (error) throw sanitizePostgrestError(error);
      sendSuccess(res, { deleted: true, id: req.params.id }, 'Income entry deleted.');
    } catch (err) {
      next(err);
    }
  }
);

feesRouter.delete(
  '/expenses/:id',
  requirePermission('expenses'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!);
      if (error) throw sanitizePostgrestError(error);
      sendSuccess(res, { deleted: true, id: req.params.id }, 'Expense entry deleted.');
    } catch (err) {
      next(err);
    }
  }
);
