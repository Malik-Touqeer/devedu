import { AppError } from '../utils/errors.ts';

export type SubscriptionAction =
  | 'approve'
  | 'verify_payment'
  | 'activate'
  | 'reactivate'
  | 'deactivate'
  | 'suspend'
  | 'set_duration';

export interface SubscriptionRecord {
  status: string;
  subscription_status: string;
  payment_status: string;
  subscription_start: string;
  subscription_end: string;
  billing_cycle: string;
  approved_at: string | null;
  approved_by: string | null;
  payment_verified_at: string | null;
  payment_verified_by: string | null;
}

export function getSubscriptionActionUpdates(
  school: SubscriptionRecord,
  action: SubscriptionAction,
  actorId: string,
  now: Date,
  requestedDurationDays?: number
): Partial<SubscriptionRecord> {
  const nowIso = now.toISOString();
  const today = nowIso.slice(0, 10);
  const endDate = new Date(`${school.subscription_end}T00:00:00.000Z`);
  const validEndDate = Number.isFinite(endDate.getTime());
  const isExpired = !validEndDate || school.subscription_end < today;
  const isActive =
    school.subscription_status === 'active' &&
    school.status === 'Active' &&
    !isExpired;

  if (action === 'approve') {
    if (school.subscription_status !== 'pending_approval') return {};
    return {
      subscription_status: 'approved',
      approved_at: nowIso,
      approved_by: actorId,
    };
  }

  if (action === 'verify_payment') {
    if (school.payment_status === 'Paid') return {};
    return {
      payment_status: 'Paid',
      payment_verified_at: nowIso,
      payment_verified_by: actorId,
    };
  }

  if (action === 'deactivate') {
    if (school.subscription_status === 'inactive' && school.status !== 'Suspended') return {};
    return {
      subscription_status: 'inactive',
      status: school.status === 'Suspended' ? 'Active' : school.status,
    };
  }

  if (action === 'suspend') {
    if (school.subscription_status === 'suspended' && school.status === 'Suspended') return {};
    return { subscription_status: 'suspended', status: 'Suspended' };
  }

  if ((action === 'activate' || action === 'reactivate') && isActive) return {};

  if (action === 'activate' && school.subscription_status === 'suspended') {
    throw new AppError(409, 'USE_REACTIVATE_ACTION', 'Use Reactivate to restore a suspended school.');
  }

  if (action === 'reactivate' && school.subscription_status !== 'suspended' && school.status !== 'Suspended') {
    throw new AppError(409, 'USE_ACTIVATE_ACTION', 'Use Activate for a subscription that is not suspended.');
  }

  if (school.subscription_status === 'pending_approval') {
    throw new AppError(
      409,
      'SUBSCRIPTION_APPROVAL_REQUIRED',
      'Approve the subscription request before activation.'
    );
  }

  if (school.payment_status !== 'Paid') {
    throw new AppError(
      409,
      'PAYMENT_NOT_VERIFIED',
      'Verify the payment before activating this subscription.'
    );
  }

  if (action === 'reactivate') {
    if (isExpired) {
      throw new AppError(
        409,
        'SUBSCRIPTION_EXPIRED',
        'This subscription has expired. Set a new duration or renew it before reactivating access.'
      );
    }

    return {
      subscription_status: 'active',
      status: 'Active',
    };
  }

  if (action === 'set_duration') {
    const durationDays = requestedDurationDays;
    if (
      durationDays === undefined ||
      !Number.isInteger(durationDays) ||
      durationDays < 1 ||
      durationDays > 3650
    ) {
      throw new AppError(400, 'INVALID_SUBSCRIPTION_DURATION', 'Subscription duration must be 1–3650 days.');
    }
    const newEndDate = new Date(`${today}T00:00:00.000Z`);
    newEndDate.setUTCDate(newEndDate.getUTCDate() + durationDays);
    const subscriptionEnd = newEndDate.toISOString().slice(0, 10);
    return school.subscription_end === subscriptionEnd ? {} : { subscription_end: subscriptionEnd };
  }

  const durationDays =
    requestedDurationDays ?? (school.billing_cycle === 'Yearly' ? 365 : 30);
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3650) {
    throw new AppError(400, 'INVALID_SUBSCRIPTION_DURATION', 'Subscription duration must be 1–3650 days.');
  }

  const newEndDate = new Date(`${today}T00:00:00.000Z`);
  newEndDate.setUTCDate(newEndDate.getUTCDate() + durationDays);

  const startsNewPeriod = isExpired || school.subscription_status === 'approved';
  return {
    subscription_status: 'active',
    status: 'Active',
    approved_at: school.approved_at || nowIso,
    approved_by: school.approved_by || actorId,
    ...(startsNewPeriod
      ? {
          subscription_start: today,
          subscription_end: newEndDate.toISOString().slice(0, 10),
        }
      : {}),
  };
}

export function addUtcMonths(dateIso: string, months: number): string {
  const date = new Date(`${dateIso}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime())) {
    throw new AppError(400, 'INVALID_SUBSCRIPTION_DATE', 'The existing subscription expiry date is invalid.');
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const targetMonthStart = new Date(Date.UTC(year, month, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetMonthStart.getUTCFullYear(), targetMonthStart.getUTCMonth() + 1, 0)
  ).getUTCDate();
  targetMonthStart.setUTCDate(Math.min(day, lastDayOfTargetMonth));
  return targetMonthStart.toISOString().slice(0, 10);
}
