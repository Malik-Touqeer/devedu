import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../../config/supabase.ts';
import {
  authenticate,
  requirePermission,
  requirePlatformAdmin,
  requireTenantContext,
} from '../../middleware/auth.ts';
import { validateBody } from '../../middleware/security.ts';
import { AuthRequest } from '../../types/express.ts';
import { AppError, sanitizePostgrestError, sendSuccess } from '../../utils/errors.ts';

const createAnnouncementSchema = z.object({
  title: z.string().min(2).max(180),
  message: z.string().min(2).max(2000),
  audience: z
    .enum(['Everyone', 'Teachers Only', 'Administration', 'Parents & Students'])
    .default('Everyone'),
  priority: z.enum(['Normal', 'Important', 'Urgent']).default('Normal'),
  channel: z
    .enum(['Notice Board', 'Notice + Email', 'Notice + SMS / WhatsApp'])
    .default('Notice Board'),
  expiryDate: z.string().optional(),
  pinned: z.boolean().default(false),
});

const updateEnquiryStatusSchema = z.object({
  status: z.enum(['New', 'Demo Scheduled', 'Converted', 'Closed']),
});

export const notificationsRouter = Router();
notificationsRouter.use(authenticate);

// School Announcements
notificationsRouter.get('/', requireTenantContext, async (req: AuthRequest, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('school_id', req.activeSchoolId!)
      .order('pinned', { ascending: false })
      .order('published_date', { ascending: false });

    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post(
  '/',
  requireTenantContext,
  requirePermission('announcements'),
  validateBody(createAnnouncementSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const b = req.body;
      const today = new Date().toISOString().slice(0, 10);
      const defaultExpiry = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('announcements')
        .insert({
          school_id: req.activeSchoolId!,
          title: b.title,
          message: b.message,
          audience: b.audience,
          priority: b.priority,
          channel: b.channel,
          author_name: req.user!.fullName,
          published_date: today,
          expiry_date: b.expiryDate || defaultExpiry,
          pinned: b.pinned,
        })
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Announcement published.', 201);
    } catch (err) {
      next(err);
    }
  }
);

notificationsRouter.patch(
  '/:id/pin',
  requireTenantContext,
  requirePermission('announcements'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data: existing } = await supabase
        .from('announcements')
        .select('id, pinned')
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!)
        .maybeSingle();

      if (!existing) throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
      const { data, error } = await supabase
        .from('announcements')
        .update({ pinned: !existing.pinned })
        .eq('id', existing.id)
        .eq('school_id', req.activeSchoolId!)
        .select('*')
        .single();

      if (error || !data) throw sanitizePostgrestError(error);
      sendSuccess(res, data, 'Announcement pin toggled.');
    } catch (err) {
      next(err);
    }
  }
);

notificationsRouter.delete(
  '/:id',
  requireTenantContext,
  requirePermission('announcements'),
  async (req: AuthRequest, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', req.params.id)
        .eq('school_id', req.activeSchoolId!);
      if (error) throw sanitizePostgrestError(error);
      sendSuccess(res, { deleted: true }, 'Announcement deleted.');
    } catch (err) {
      next(err);
    }
  }
);

// Super Admin Demo Enquiries Inbox
notificationsRouter.get('/enquiries', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('demo_enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw sanitizePostgrestError(error);
    sendSuccess(res, data || []);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch(
  '/enquiries/:id',
  requirePlatformAdmin,
  validateBody(updateEnquiryStatusSchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('demo_enquiries')
        .update({ status: req.body.status })
        .eq('id', req.params.id)
        .select('*')
        .maybeSingle();

      if (error) throw sanitizePostgrestError(error);
      if (!data) throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Demo enquiry not found.');
      sendSuccess(res, data, 'Enquiry status updated.');
    } catch (err) {
      next(err);
    }
  }
);
