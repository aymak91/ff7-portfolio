import { Resend } from "resend";

import type { ContactPayload } from "@/lib/contact/validate";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTimestampUtc(date: Date): string {
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}

function buildHtmlEmail(
  payload: Omit<ContactPayload, "botcheck">,
  submittedAt: Date,
): string {
  const timestamp = formatTimestampUtc(submittedAt);
  const name = escapeHtml(payload.name);
  const email = escapeHtml(payload.email);
  const subject = escapeHtml(payload.subject);
  const message = escapeHtml(payload.message).replace(/\n/g, "<br />");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Portfolio contact</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dde3ea;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;background:#082354;color:#e8f4ff;font-size:18px;font-weight:bold;">
              New portfolio message
            </td>
          </tr>
          <tr>
            <td style="padding:24px;color:#1a1a1a;font-size:15px;line-height:1.5;">
              <p style="margin:0 0 16px;"><strong>From:</strong> ${name}</p>
              <p style="margin:0 0 16px;"><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
              <p style="margin:0 0 16px;"><strong>Subject:</strong> ${subject}</p>
              <p style="margin:0 0 8px;"><strong>Message:</strong></p>
              <p style="margin:0 0 24px;padding:12px;background:#f8fafc;border-left:3px solid #1353bd;">${message}</p>
              <p style="margin:0;font-size:13px;color:#5c6570;"><strong>Submitted:</strong> ${escapeHtml(timestamp)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildConfirmationHtml(
  payload: Omit<ContactPayload, "botcheck">,
): string {
  const safeName = escapeHtml(payload.name);
  const subject = escapeHtml(payload.subject);
  const message = escapeHtml(payload.message).replace(/\n/g, "<br />");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Message received</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dde3ea;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;background:#082354;color:#e8f4ff;font-size:18px;font-weight:bold;">
              Thanks for getting in touch
            </td>
          </tr>
          <tr>
            <td style="padding:24px;color:#1a1a1a;font-size:15px;line-height:1.6;">
              <p style="margin:0 0 16px;">Hi ${safeName}! Thanks for getting in touch! I've received your message and will get back to you as soon as I can.</p>
              <p style="margin:0 0 16px;">I appreciate you taking the time to reach out.</p>
              <p style="margin:0;">Best,<br />Alex</p>
              <p style="margin:0 0 8px;font-size:13px;color:#5c6570;"><strong>Your message</strong></p>
              <p style="margin:0 0 8px;"><strong>Subject:</strong> ${subject}</p>
              <p style="margin:0 0 24px;padding:12px;background:#f8fafc;border-left:3px solid #1353bd;">${message}</p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dde3ea;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;background:#082354;color:#e8f4ff;font-size:18px;font-weight:bold;">
              Your message
            </td>
          </tr>
          <tr>
            <td style="padding:24px;color:#1a1a1a;font-size:15px;line-height:1.6;">
              <p style="margin:0 0 8px;"><strong>Subject:</strong> ${subject}</p>
              <p style="margin:0 0 8px;"><strong>Name:</strong> ${safeName}</p>
              <p style="margin:0 0 24px;padding:12px;background:#f8fafc;border-left:3px solid #1353bd;">${message}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildConfirmationText(
  payload: Omit<ContactPayload, "botcheck">,
): string {
  return [
    `Hi ${payload.name}! Thanks for getting in touch! I've received your message and will get back to you as soon as I can.`,
    "",
    "I appreciate you taking the time to reach out.",
    "",
    "Your message",
    "",
    `Subject: ${payload.subject}`,
    "",
    payload.message,
    "",
    "Best,",
    "Alex",
  ].join("\n");
}

function buildTextEmail(
  payload: Omit<ContactPayload, "botcheck">,
  submittedAt: Date,
): string {
  const timestamp = formatTimestampUtc(submittedAt);
  return [
    "New portfolio message",
    "",
    `From: ${payload.name}`,
    `Email: ${payload.email}`,
    `Subject: ${payload.subject}`,
    "",
    "Message:",
    payload.message,
    "",
    `Submitted: ${timestamp}`,
  ].join("\n");
}

type SendResult = { ok: true } | { ok: false };

export async function sendContactEmail(
  payload: Omit<ContactPayload, "botcheck">,
): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !to || !from) {
    console.error("[contact] Missing RESEND_API_KEY, CONTACT_EMAIL, or RESEND_FROM_EMAIL");
    return { ok: false };
  }

  const resend = new Resend(apiKey);
  const submittedAt = new Date();

  const { error: ownerError } = await resend.emails.send({
    from,
    to,
    replyTo: payload.email,
    subject: `[Portfolio] ${payload.subject}`,
    html: buildHtmlEmail(payload, submittedAt),
    text: buildTextEmail(payload, submittedAt),
  });

  if (ownerError) {
    console.error("[contact] Resend error (owner):", ownerError.message);
    return { ok: false };
  }

  const { error: receiptError } = await resend.emails.send({
    from,
    to: payload.email,
    replyTo: to,
    subject: "Thanks for reaching out — message received",
    html: buildConfirmationHtml(payload),
    text: buildConfirmationText(payload),
  });

  if (receiptError) {
    console.error("[contact] Resend error (receipt):", receiptError.message);
    return { ok: false };
  }

  return { ok: true };
}