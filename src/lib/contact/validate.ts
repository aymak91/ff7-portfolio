export const FIELD_LIMITS = {
  name: 120,
  email: 254,
  subject: 200,
  message: 5000,
} as const;

export type ContactPayload = {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Honeypot — must stay empty; obscure name to avoid browser autofill */
  botcheck?: string;
};

export type ContactFieldErrors = Partial<
  Record<"name" | "email" | "subject" | "message", string>
>;

const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function stripControlChars(value: string): string {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

function trimField(value: unknown): string {
  if (typeof value !== "string") return "";
  return stripControlChars(value).trim();
}

export function sanitizeContactPayload(raw: unknown): ContactPayload {
  if (!raw || typeof raw !== "object") {
    return { name: "", email: "", subject: "", message: "", botcheck: "" };
  }
  const body = raw as Record<string, unknown>;
  return {
    name: trimField(body.name).slice(0, FIELD_LIMITS.name),
    email: trimField(body.email).slice(0, FIELD_LIMITS.email),
    subject: trimField(body.subject).slice(0, FIELD_LIMITS.subject),
    message: trimField(body.message).slice(0, FIELD_LIMITS.message),
    botcheck: trimField(body.botcheck).slice(0, 200),
  };
}

export function validateContactFields(
  payload: ContactPayload,
): { ok: true; data: ContactPayload } | { ok: false; errors: ContactFieldErrors } {
  const errors: ContactFieldErrors = {};

  if (!payload.name) {
    errors.name = "Name is required.";
  } else if (payload.name.length > FIELD_LIMITS.name) {
    errors.name = `Name must be at most ${FIELD_LIMITS.name} characters.`;
  }

  if (!payload.email) {
    errors.email = "Email is required.";
  } else if (!EMAIL_RE.test(payload.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!payload.subject) {
    errors.subject = "Subject is required.";
  } else if (payload.subject.length > FIELD_LIMITS.subject) {
    errors.subject = `Subject must be at most ${FIELD_LIMITS.subject} characters.`;
  }

  if (!payload.message) {
    errors.message = "Message is required.";
  } else if (payload.message.length > FIELD_LIMITS.message) {
    errors.message = `Message must be at most ${FIELD_LIMITS.message} characters.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: payload };
}

export function validateContactClient(
  fields: Omit<ContactPayload, "website">,
): ContactFieldErrors {
  const result = validateContactFields({ ...fields, botcheck: "" });
  return result.ok ? {} : result.errors;
}