import nodemailer, { Transporter } from 'nodemailer';
import { env, isSmtpConfigured } from '../config/env.ts';
import { logger } from '../utils/logger.ts';
import {
  buildInvitationEmail,
  buildNewDeviceLoginEmail,
  buildOtpEmail,
  buildPasswordChangedEmail,
  buildPasswordResetConfirmationEmail,
  buildPasswordResetEmail,
  buildVerificationEmail,
  buildWelcomeEmail,
  OtpEmailPurpose,
} from '../emails/templates.ts';

export interface OutboundEmailRecord {
  to: string;
  subject: string;
  text: string;
  html: string;
  sentAt: string;
  delivered: boolean;
}

let cachedTransporter: Transporter | null = null;
const testOutbox: OutboundEmailRecord[] = [];

export function getTestEmailOutbox(): OutboundEmailRecord[] {
  return testOutbox;
}

export function clearTestEmailOutbox(): void {
  testOutbox.length = 0;
}

function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE || env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
      pool: true,
      maxConnections: 5,
      connectionTimeout: 10000,
    });
  }
  return cachedTransporter;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendMail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ delivered: boolean; skipped?: boolean; error?: string }> {
  if (env.NODE_ENV === 'test') {
    testOutbox.push({
      ...params,
      sentAt: new Date().toISOString(),
      delivered: true,
    });
    return { delivered: true };
  }

  const transporter = getTransporter();
  if (!transporter) {
    logger.warn('SMTP credentials are not configured; skipping outbound email dispatch.', {
      to: params.to,
      subject: params.subject,
    });
    return { delivered: false, skipped: true };
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await transporter.sendMail({
        from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_FROM}>`,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      logger.info('Email delivered via SMTP', { to: params.to, subject: params.subject });
      return { delivered: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown SMTP error';
      logger.warn(`SMTP send attempt ${attempt}/${maxAttempts} failed`, {
        to: params.to,
        subject: params.subject,
        reason: msg,
      });
      if (attempt < maxAttempts) {
        await sleep(attempt * 500);
      } else {
        return { delivered: false, error: msg };
      }
    }
  }
  return { delivered: false };
}

export const emailService = {
  async sendVerificationEmail(to: string, fullName: string, token: string) {
    const verifyUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/?authAction=verify-email&token=${encodeURIComponent(token)}`;
    const content = buildVerificationEmail({ fullName, verifyUrl, token, expiresHours: 24 });
    return sendMail({ to, ...content });
  },

  async sendWelcomeEmail(to: string, fullName: string, roleName: string, schoolName?: string) {
    const loginUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/?authAction=login`;
    const content = buildWelcomeEmail({ fullName, roleName, schoolName, loginUrl });
    return sendMail({ to, ...content });
  },

  async sendPasswordResetEmail(to: string, fullName: string, token: string) {
    const resetUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/?authAction=reset-password&token=${encodeURIComponent(token)}`;
    const content = buildPasswordResetEmail({ fullName, resetUrl, token, expiresMinutes: 60 });
    return sendMail({ to, ...content });
  },

  async sendPasswordResetConfirmation(to: string, fullName: string) {
    const loginUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/?authAction=login`;
    const content = buildPasswordResetConfirmationEmail({ fullName, loginUrl });
    return sendMail({ to, ...content });
  },

  async sendPasswordChangedNotification(to: string, fullName: string) {
    const content = buildPasswordChangedEmail({ fullName, timestamp: new Date().toUTCString() });
    return sendMail({ to, ...content });
  },

  async sendRoleInvitationEmail(params: {
    to: string;
    fullName: string;
    roleName: string;
    schoolName: string;
    invitedBy: string;
    temporaryPassword?: string;
  }) {
    const loginUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/?authAction=login`;
    const content = buildInvitationEmail({
      fullName: params.fullName,
      roleName: params.roleName,
      schoolName: params.schoolName,
      invitedBy: params.invitedBy,
      loginUrl,
      temporaryPassword: params.temporaryPassword,
    });
    return sendMail({ to: params.to, ...content });
  },

  async sendNewDeviceLoginAlert(params: {
    to: string;
    fullName: string;
    ipAddress: string;
    userAgent: string;
  }) {
    if (!env.LOGIN_SECURITY_ALERTS_ENABLED) return { delivered: false, skipped: true };
    const content = buildNewDeviceLoginEmail({
      fullName: params.fullName,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      timestamp: new Date().toUTCString(),
    });
    return sendMail({ to: params.to, ...content });
  },

  async sendOtpEmail(params: {
    to: string;
    fullName: string;
    otpCode: string;
    purpose: OtpEmailPurpose;
    expiresMinutes?: number;
  }) {
    const content = buildOtpEmail({
      fullName: params.fullName,
      otpCode: params.otpCode,
      purpose: params.purpose,
      expiresMinutes: params.expiresMinutes ?? env.OTP_EXPIRES_MINUTES,
    });
    return sendMail({ to: params.to, ...content });
  },
};
