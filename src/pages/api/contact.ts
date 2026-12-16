import type { NextApiRequest, NextApiResponse } from "next";

import { sendContactEmail } from "@/lib/contact/email";
import { checkRateLimit, getClientIp } from "@/lib/contact/rateLimit";
import { readRecaptchaToken, verifyRecaptcha } from "@/lib/contact/recaptcha";
import {
  sanitizeContactPayload,
  validateContactFields,
} from "@/lib/contact/validate";

type SuccessBody = { ok: true; message: string };
type ErrorBody = { ok: false; message: string; errors?: Record<string, string> };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessBody | ErrorBody>,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, message: "Method not allowed." });
  }

  let body: unknown = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body) as unknown;
    } catch {
      return res.status(400).json({ ok: false, message: "Invalid request." });
    }
  }

  const payload = sanitizeContactPayload(body);

  if (payload.botcheck) {
    return res.status(200).json({
      ok: true,
      message: "Thanks for your message. I will get back to you soon. Please check your email for a confirmation.",
    });
  }

  const validated = validateContactFields(payload);
  if (!validated.ok) {
    return res.status(400).json({
      ok: false,
      message: "Please fix the errors above.",
      errors: validated.errors,
    });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSeconds));
    return res.status(429).json({
      ok: false,
      message: "Too many messages sent. Please try again later.",
    });
  }

  const recaptchaToken = readRecaptchaToken(body);
  if (!recaptchaToken) {
    return res.status(400).json({
      ok: false,
      message: "Verification failed. Please refresh and try again.",
    });
  }

  const recaptcha = await verifyRecaptcha(recaptchaToken, ip);
  if (!recaptcha.ok) {
    return res.status(recaptcha.status).json({
      ok: false,
      message: recaptcha.message,
    });
  }

  const sent = await sendContactEmail(validated.data);
  if (!sent.ok) {
    return res.status(500).json({
      ok: false,
      message: "We could not send your message. Please try again later.",
    });
  }

  return res.status(200).json({
    ok: true,
    message: "Thanks for your message. I will get back to you soon.",
  });
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "24kb",
    },
  },
};