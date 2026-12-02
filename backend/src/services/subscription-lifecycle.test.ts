import { describe, expect, it } from 'vitest';
import {
  addUtcMonths,
  getSubscriptionActionUpdates,
  SubscriptionRecord,
} from './subscription-lifecycle.ts';

const startDate = new Date('2026-12-02T10:00:00.000Z');

function school(
  updates: Partial<SubscriptionRecord> = {}
): SubscriptionRecord {
  return {
    status: 'Onboarding',
    subscription_status: 'pending_approval',
    payment_status: 'Pending',
    subscription_start: '2026-12-02',
    subscription_end: '2026-12-02',
    billing_cycle: 'Monthly',
    approved_at: null,
    approved_by: null,
    payment_verified_at: null,
    payment_verified_by: null,
    ...updates,
  };
}

describe('subscription lifecycle', () => {
  it('activates once and does not add days on repeated activation', () => {
    const pending = school();
    const approved = {
      ...pending,
      ...getSubscriptionActionUpdates(pending, 'approve', 'admin-1', startDate),
    };
    const paid = {
      ...approved,
      ...getSubscriptionActionUpdates(approved, 'verify_payment', 'admin-1', startDate),
    };
    const active = {
      ...paid,
      ...getSubscriptionActionUpdates(paid, 'activate', 'admin-1', startDate, 30),
    };
    expect(active).toMatchObject({
      status: 'Active',
      subscription_status: 'active',
      subscription_start: '2026-12-02',
      subscription_end: '2027-01-01',
    });
    expect(
      getSubscriptionActionUpdates(
        active,
        'activate',
        'admin-1',
        new Date('2026-12-15T10:00:00.000Z'),
        60
      )
    ).toEqual({});

    const inactive = {
      ...active,
      ...getSubscriptionActionUpdates(active, 'deactivate', 'admin-1', startDate),
    };
    expect(inactive).toMatchObject({ status: 'Active', subscription_status: 'inactive' });

    const reactivated = {
      ...inactive,
      ...getSubscriptionActionUpdates(inactive, 'activate', 'admin-1', startDate, 30),
    };
    expect(reactivated).toMatchObject({
      status: 'Active',
      subscription_status: 'active',
      subscription_start: '2026-12-02',
      subscription_end: '2027-01-01',
    });
    expect(
      getSubscriptionActionUpdates(reactivated, 'reactivate', 'admin-1', startDate, 30)
    ).toEqual({});
  });

  it('sets remaining duration from today and supports both increases and reductions', () => {
    const active = school({
      status: 'Active',
      subscription_status: 'active',
      payment_status: 'Paid',
      subscription_start: '2026-11-02',
      subscription_end: '2027-01-01',
    });
    const reduced = {
      ...active,
      ...getSubscriptionActionUpdates(
        active,
        'set_duration',
        'admin-1',
        startDate,
        15
      ),
    };
    expect(reduced).toMatchObject({
      subscription_start: '2026-11-02',
      subscription_end: '2026-12-17',
      subscription_status: 'active',
    });
    expect(
      getSubscriptionActionUpdates(reduced, 'set_duration', 'admin-1', startDate, 15)
    ).toEqual({});

    const increased = getSubscriptionActionUpdates(
      reduced,
      'set_duration',
      'admin-1',
      startDate,
      60
    );
    expect(increased).toMatchObject({ subscription_end: '2027-01-31' });
  });

  it('restores school status when deactivating a suspended school', () => {
    expect(
      getSubscriptionActionUpdates(
        school({
          status: 'Suspended',
          subscription_status: 'suspended',
          payment_status: 'Paid',
        }),
        'deactivate',
        'admin-1',
        startDate
      )
    ).toMatchObject({ status: 'Active', subscription_status: 'inactive' });
  });

  it('reactivates a suspended school and blocks activation before approval or payment', () => {
    const suspended = school({
      status: 'Suspended',
      subscription_status: 'suspended',
      payment_status: 'Paid',
      subscription_start: '2026-11-02',
      subscription_end: '2027-01-01',
    });
    const laterDate = new Date('2026-12-15T10:00:00.000Z');
    const reactivated = {
      ...suspended,
      ...getSubscriptionActionUpdates(suspended, 'reactivate', 'admin-1', laterDate, 60),
    };
    expect(reactivated).toMatchObject({
      status: 'Active',
      subscription_status: 'active',
      subscription_start: '2026-11-02',
      subscription_end: '2027-01-01',
    });
    expect(
      getSubscriptionActionUpdates(reactivated, 'reactivate', 'admin-1', laterDate, 60)
    ).toEqual({});

    expect(() =>
      getSubscriptionActionUpdates(school(), 'activate', 'admin-1', startDate, 30)
    ).toThrowError(/Approve the subscription request/);
    expect(() =>
      getSubscriptionActionUpdates(
        school({ subscription_status: 'approved' }),
        'activate',
        'admin-1',
        startDate,
        30
      )
    ).toThrowError(/Verify the payment/);
  });

  it('activates an inactive school without resetting its existing subscription period', () => {
    const inactive = school({
      status: 'Active',
      subscription_status: 'inactive',
      payment_status: 'Paid',
      subscription_start: '2026-11-02',
      subscription_end: '2027-01-01',
    });

    expect(
      getSubscriptionActionUpdates(
        inactive,
        'activate',
        'admin-1',
        new Date('2026-12-15T10:00:00.000Z'),
        60
      )
    ).toEqual({
      subscription_status: 'active',
      status: 'Active',
      approved_at: '2026-12-15T10:00:00.000Z',
      approved_by: 'admin-1',
    });
  });

  it('requires an expired suspended subscription to be renewed before reactivation', () => {
    const expiredSuspension = school({
      status: 'Suspended',
      subscription_status: 'suspended',
      payment_status: 'Paid',
      subscription_start: '2026-09-01',
      subscription_end: '2026-12-01',
    });

    expect(() =>
      getSubscriptionActionUpdates(
        expiredSuspension,
        'reactivate',
        'admin-1',
        startDate,
        30
      )
    ).toThrowError(/Set a new duration or renew it/);

    const durationUpdated = {
      ...expiredSuspension,
      ...getSubscriptionActionUpdates(
        expiredSuspension,
        'set_duration',
        'admin-1',
        startDate,
        30
      ),
    };
    expect(
      getSubscriptionActionUpdates(
        durationUpdated,
        'reactivate',
        'admin-1',
        startDate,
        30
      )
    ).toMatchObject({
      status: 'Active',
      subscription_status: 'active',
    });
    expect(durationUpdated.subscription_end).toBe('2027-01-01');
  });

  it('reactivates an expired subscription from today instead of extending its old expiry', () => {
    const expired = school({
    status: 'Active',
    subscription_status: 'active',
    payment_status: 'Paid',
    subscription_start: '2026-09-01',
    subscription_end: '2026-12-01',
    });
    expect(
    getSubscriptionActionUpdates(expired, 'activate', 'admin-1', startDate, 30)
    ).toMatchObject({
    subscription_start: '2026-12-02',
    subscription_end: '2027-01-01',
    subscription_status: 'active',
    });
  });

  it('clamps calendar renewals to the last valid day of the target month', () => {
    expect(addUtcMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addUtcMonths('2028-01-31', 1)).toBe('2028-02-29');
  });
});
