const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

/** Must match the action passed to grecaptcha.execute in recaptchaClient.ts */
export const RECAPTCHA_ACTION = "contact";

const MIN_SCORE = 0.5;
const TOKEN_MAX_LENGTH = 8192;
const VERIFY_TIMEOUT_MS = 8000;

export type RecaptchaFailure = {
  ok: false;
  status: 400 | 503;
  message: string;
};

type SiteverifyResponse = {
  success?: boolean;
  score?: number;
  action?: string;
  "error-codes"?: string[];
};

const rejectedMessage = "Verification failed. Please refresh and try again.";
const unavailableMessage = "Contact form is temporarily unavailable.";
const retryMessage = "Verification is unavailable. Please try again later.";

export function readRecaptchaToken(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const value = (raw as Record<string, unknown>).recaptchaToken;
  if (typeof value !== "string") return null;
  const token = value.trim();
  if (!token || token.length > TOKEN_MAX_LENGTH) return null;
  return token;
}

export async function verifyRecaptcha(
  token: string,
  remoteIp: string,
): Promise<{ ok: true } | RecaptchaFailure> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.error("[contact] Missing RECAPTCHA_SECRET_KEY");
    return { ok: false, status: 503, message: unavailableMessage };
  }

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp && remoteIp !== "unknown") {
    body.set("remoteip", remoteIp);
  }

  let payload: SiteverifyResponse;
  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error("[contact] reCAPTCHA siteverify HTTP", response.status);
      return { ok: false, status: 503, message: retryMessage };
    }
    payload = (await response.json()) as SiteverifyResponse;
  } catch (error) {
    console.error(
      "[contact] reCAPTCHA siteverify failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return { ok: false, status: 503, message: retryMessage };
  }

  const errors = payload["error-codes"] ?? [];
  if (
    errors.includes("invalid-input-secret") ||
    errors.includes("missing-input-secret")
  ) {
    console.error("[contact] reCAPTCHA secret was rejected");
    return { ok: false, status: 503, message: unavailableMessage };
  }

  const scoreOk = typeof payload.score === "number" && payload.score >= MIN_SCORE;
  if (!payload.success || payload.action !== RECAPTCHA_ACTION || !scoreOk) {
    console.error("[contact] reCAPTCHA rejected", {
      success: payload.success === true,
      action: payload.action,
      score: payload.score,
      errors,
    });
    return { ok: false, status: 400, message: rejectedMessage };
  }

  return { ok: true };
}
