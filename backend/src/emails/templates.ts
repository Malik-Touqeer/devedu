function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLayout(title: string, preheader: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F8FC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#12151C;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F6F8FC;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F2;">
          <tr>
            <td style="background-color:#12151C;padding:24px 32px;border-bottom:3px solid #0077F5;">
              <div style="font-size:20px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">
                DevNix<span style="color:#0077F5;">Edu</span>
              </div>
              <div style="font-size:12px;color:#94A3B8;margin-top:4px;">
                Multi-School SaaS &amp; ERP Platform · Powered by DevNix Pro
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAFC;padding:20px 32px;border-top:1px solid #E5EAF2;font-size:12px;color:#64748B;">
              <p style="margin:0 0 6px;">This is an automated security and operations email from DevNixEdu.</p>
              <p style="margin:0;">Need help? Contact <a href="mailto:support@devnixedu.com" style="color:#0077F5;text-decoration:none;">support@devnixedu.com</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function ctaButton(label: string, url: string): string {
  return `<div style="margin:24px 0;">
    <a href="${escapeHtml(url)}" style="display:inline-block;background-color:#0077F5;color:#FFFFFF;font-weight:600;font-size:14px;padding:12px 24px;border-radius:10px;text-decoration:none;">
      ${escapeHtml(label)}
    </a>
  </div>`;
}

export function buildVerificationEmail(params: {
  fullName: string;
  verifyUrl: string;
  token: string;
  expiresHours: number;
}) {
  const subject = 'Verify your DevNixEdu email address';
  const html = wrapLayout(
    subject,
    'Complete your account registration by verifying your email address.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">Verify your email address</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, welcome to DevNixEdu. Please confirm your email address to activate full portal access.
     </p>
     ${ctaButton('Verify Email Address', params.verifyUrl)}
     <p style="margin:0 0 10px;font-size:13px;color:#64748B;">Or copy this verification token into the verification form:</p>
     <div style="background:#F1F5F9;border:1px solid #CBD5E1;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12px;word-break:break-all;color:#12151C;">${escapeHtml(params.token)}</div>
     <p style="margin:16px 0 0;font-size:12px;color:#64748B;">This verification link expires in ${params.expiresHours} hours. If you did not create this account, you can safely ignore this message.</p>`
  );
  const text = `Hello ${params.fullName},\n\nVerify your DevNixEdu email address by visiting:\n${params.verifyUrl}\n\nOr use token: ${params.token}\nExpires in ${params.expiresHours} hours.`;
  return { subject, html, text };
}

export function buildWelcomeEmail(params: {
  fullName: string;
  roleName: string;
  schoolName?: string;
  loginUrl: string;
}) {
  const subject = `Welcome to DevNixEdu${params.schoolName ? ` — ${params.schoolName}` : ''}`;
  const html = wrapLayout(
    subject,
    'Your DevNixEdu account is active and ready.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">Welcome aboard, ${escapeHtml(params.fullName)}!</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Your account has been verified and provisioned with the role <strong>${escapeHtml(params.roleName)}</strong>${params.schoolName ? ` at <strong>${escapeHtml(params.schoolName)}</strong>` : ''}.
     </p>
     ${ctaButton('Open DevNixEdu Portal', params.loginUrl)}`
  );
  const text = `Welcome ${params.fullName}! Your DevNixEdu account (${params.roleName}) is active. Sign in at ${params.loginUrl}`;
  return { subject, html, text };
}

export function buildPasswordResetEmail(params: {
  fullName: string;
  resetUrl: string;
  token: string;
  expiresMinutes: number;
}) {
  const subject = 'Reset your DevNixEdu password';
  const html = wrapLayout(
    subject,
    'Use this secure link to reset your password.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">Password Reset Request</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, we received a request to reset your DevNixEdu password.
     </p>
     ${ctaButton('Reset Password', params.resetUrl)}
     <p style="margin:0 0 10px;font-size:13px;color:#64748B;">Or paste this one-time reset token:</p>
     <div style="background:#F1F5F9;border:1px solid #CBD5E1;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12px;word-break:break-all;color:#12151C;">${escapeHtml(params.token)}</div>
     <p style="margin:16px 0 0;font-size:12px;color:#64748B;">This link expires in ${params.expiresMinutes} minutes. If you did not request a reset, ignore this email — your password will remain unchanged.</p>`
  );
  const text = `Hello ${params.fullName},\n\nReset your password here:\n${params.resetUrl}\n\nToken: ${params.token}\nExpires in ${params.expiresMinutes} minutes.`;
  return { subject, html, text };
}

export function buildPasswordResetConfirmationEmail(params: { fullName: string; loginUrl: string }) {
  const subject = 'Your DevNixEdu password was reset';
  const html = wrapLayout(
    subject,
    'Confirmation that your password was updated.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">Password Updated Successfully</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, your DevNixEdu password has been reset and all older sessions have been signed out for your security.
     </p>
     ${ctaButton('Sign In Now', params.loginUrl)}
     <p style="margin:12px 0 0;font-size:12px;color:#DC2626;">If you did not perform this change, contact your administrator immediately.</p>`
  );
  const text = `Hello ${params.fullName}, your DevNixEdu password was reset and previous sessions were revoked. Sign in at ${params.loginUrl}`;
  return { subject, html, text };
}

export function buildPasswordChangedEmail(params: { fullName: string; timestamp: string }) {
  const subject = 'Security Alert: Your DevNixEdu password was changed';
  const html = wrapLayout(
    subject,
    'Your account password was changed.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">Password Changed</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, your account password was updated on <strong>${escapeHtml(params.timestamp)}</strong>.
     </p>
     <p style="margin:0;font-size:13px;color:#DC2626;">If you did not authorize this change, reset your password immediately and review your active sessions.</p>`
  );
  const text = `Hello ${params.fullName}, your DevNixEdu password was changed on ${params.timestamp}.`;
  return { subject, html, text };
}

export function buildInvitationEmail(params: {
  fullName: string;
  roleName: string;
  schoolName: string;
  invitedBy: string;
  loginUrl: string;
  temporaryPassword?: string;
}) {
  const subject = `You're invited to ${params.schoolName} on DevNixEdu`;
  const html = wrapLayout(
    subject,
    `Join ${params.schoolName} as ${params.roleName}.`,
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">School Portal Invitation</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, <strong>${escapeHtml(params.invitedBy)}</strong> has invited you to join <strong>${escapeHtml(params.schoolName)}</strong> as <strong>${escapeHtml(params.roleName)}</strong>.
     </p>
     ${
       params.temporaryPassword
         ? `<div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:14px;margin:16px 0;font-size:13px;color:#12151C;">
              <div><strong>Temporary Password:</strong> <code style="font-family:monospace;">${escapeHtml(params.temporaryPassword)}</code></div>
              <div style="margin-top:6px;font-size:12px;color:#64748B;">Please change this password immediately after your first sign-in.</div>
            </div>`
         : ''
     }
     ${ctaButton('Accept Invitation & Sign In', params.loginUrl)}`
  );
  const text = `Hello ${params.fullName}, you have been invited by ${params.invitedBy} to join ${params.schoolName} as ${params.roleName}. Sign in at ${params.loginUrl}`;
  return { subject, html, text };
}

export function buildNewDeviceLoginEmail(params: {
  fullName: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}) {
  const subject = 'Security Notice: New device sign-in on DevNixEdu';
  const html = wrapLayout(
    subject,
    'A new device signed in to your account.',
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">New Device Sign-In Detected</h2>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, your DevNixEdu account was accessed from a new device or network:
     </p>
     <div style="background:#F8FAFC;border:1px solid #E2E8F2;border-radius:10px;padding:14px;font-size:13px;color:#12151C;line-height:1.7;">
       <div><strong>Time:</strong> ${escapeHtml(params.timestamp)}</div>
       <div><strong>IP Address:</strong> ${escapeHtml(params.ipAddress || 'Unknown')}</div>
       <div><strong>Device / Browser:</strong> ${escapeHtml(params.userAgent || 'Unknown')}</div>
     </div>
     <p style="margin:16px 0 0;font-size:12px;color:#64748B;">If this was you, no action is needed. Otherwise, sign out from all devices and change your password right away.</p>`
  );
  const text = `Hello ${params.fullName}, a new device signed in to your DevNixEdu account at ${params.timestamp} (IP: ${params.ipAddress}).`;
  return { subject, html, text };
}

export type OtpEmailPurpose = 'register_verify' | 'password_reset';

export function buildOtpEmail(params: {
  fullName: string;
  otpCode: string;
  purpose: OtpEmailPurpose;
  expiresMinutes: number;
}) {
  const copyMap: Record<
    OtpEmailPurpose,
    { subject: string; heading: string; intro: string; preview: string }
  > = {
    register_verify: {
      subject: `${params.otpCode} is your DevNixEdu verification code`,
      heading: 'Verify your DevNixEdu account',
      intro: 'Enter this 6-digit one-time verification code to confirm your email address and submit your school subscription request for review.',
      preview: `Your DevNixEdu email verification code is ${params.otpCode}.`,
    },
    password_reset: {
      subject: `${params.otpCode} is your DevNixEdu password reset code`,
      heading: 'Reset Your Password',
      intro: 'We received a request to reset your DevNixEdu password. Enter this 6-digit OTP code in the reset screen to choose a new password.',
      preview: `Your DevNixEdu password reset code is ${params.otpCode}.`,
    },
  };

  const copy = copyMap[params.purpose];
  const html = wrapLayout(
    copy.subject,
    copy.preview,
    `<h2 style="margin:0 0 12px;font-size:22px;color:#12151C;">${escapeHtml(copy.heading)}</h2>
     <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
       Hello <strong>${escapeHtml(params.fullName)}</strong>, ${escapeHtml(copy.intro)}
     </p>
     <div style="background:#EEF4FF;border:1px solid #BFDBFE;border-radius:14px;padding:22px;margin:20px 0;text-align:center;">
       <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#1E40AF;margin-bottom:8px;">One-Time Security Code</div>
       <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:0.3em;color:#0F172A;padding-left:0.3em;">${escapeHtml(params.otpCode)}</div>
     </div>
     <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in <strong>${params.expiresMinutes} minutes</strong> and can only be used once.</p>
     <p style="margin:0;font-size:12px;color:#64748B;">Never share this code with anyone. If you did not request it, you can safely ignore this message.</p>`
  );
  const text = `Hello ${params.fullName}, ${copy.intro}\n\nYour 6-digit OTP code: ${params.otpCode}\nExpires in ${params.expiresMinutes} minutes.`;
  return { subject: copy.subject, html, text };
}

