import { sendMail } from "../../lib/mail.js";
import { env } from "../../config/env.js";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const link = `${env.appBaseUrl}/verify-email?token=${encodeURIComponent(token)}`;
  const subject = "Verify your email address";
  const text = `Welcome!\n\nPlease verify your email address by visiting the link below:\n${link}\n\nThis link expires in 24 hours. If you did not create an account, you can safely ignore this email.`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
      <h2 style="color:#111827">Welcome!</h2>
      <p>Please verify your email address to activate your account.</p>
      <p style="margin:24px 0">
        <a href="${link}" style="background:#4f46e5;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">Verify email</a>
      </p>
      <p style="color:#6b7280;font-size:13px">Or copy this link into your browser:<br/>${link}</p>
      <p style="color:#6b7280;font-size:13px">This link expires in 24 hours. If you did not create an account, you can safely ignore this email.</p>
    </div>`;
  await sendMail({ to, subject, text, html });
}

export interface NewDeviceInfo {
  deviceLabel: string;
  ip: string;
  location?: string;
  timestamp: string;
}

export async function sendNewDeviceAlert(to: string, info: NewDeviceInfo): Promise<void> {
  const subject = "New device signed in to your account";
  const text = `We noticed a new sign-in to your account.\n\nDevice: ${info.deviceLabel}\nIP: ${info.ip}\nTime: ${info.timestamp}\n\nIf this was you, you can ignore this email. If not, please sign out of all sessions from your account settings and change your password.`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
      <h2 style="color:#b91c1c">New device sign-in</h2>
      <p>We noticed a new sign-in to your account.</p>
      <table style="border-collapse:collapse;margin:16px 0;font-size:14px">
        <tr><td style="padding:6px 12px;color:#6b7280">Device</td><td style="padding:6px 12px">${escapeHtml(info.deviceLabel)}</td></tr>
        <tr><td style="padding:6px 12px;color:#6b7280">IP address</td><td style="padding:6px 12px">${escapeHtml(info.ip)}</td></tr>
        <tr><td style="padding:6px 12px;color:#6b7280">Time</td><td style="padding:6px 12px">${escapeHtml(info.timestamp)}</td></tr>
      </table>
      <p style="color:#6b7280;font-size:13px">If this was you, you can ignore this email. If not, sign out of all sessions from your account settings and change your password.</p>
    </div>`;
  await sendMail({ to, subject, text, html });
}

export async function sendForceLogoutAlert(to: string, reason: string): Promise<void> {
  const subject = "You were signed out of all devices";
  const text = `An administrator signed you out of all devices.\n\nReason: ${reason}\n\nIf this was unexpected, please contact support.`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
      <h2 style="color:#111827">Signed out everywhere</h2>
      <p>An administrator signed you out of all devices.</p>
      <p style="color:#6b7280;font-size:13px">Reason: ${escapeHtml(reason)}</p>
      <p style="color:#6b7280;font-size:13px">If this was unexpected, please contact support.</p>
    </div>`;
  await sendMail({ to, subject, text, html });
}
