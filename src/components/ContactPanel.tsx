import {
  FormEvent,
  useEffect,
  useId,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import FF7Panel from "@/components/FF7Panel";
import {
  executeRecaptcha,
  hasRecaptchaSiteKey,
  preloadRecaptcha,
  RecaptchaClientError,
} from "@/lib/contact/recaptchaClient";
import {
  FIELD_LIMITS,
  validateContactClient,
  type ContactFieldErrors,
} from "@/lib/contact/validate";

export type ContactFormFields = {
  name: string;
  email: string;
  subject: string;
  message: string;
  botcheck: string;
};

export const emptyContactFields: ContactFormFields = {
  name: "",
  email: "",
  subject: "",
  message: "",
  botcheck: "",
};

type FormStatus = "idle" | "loading" | "success" | "error";

type ContactPanelProps = {
  fields: ContactFormFields;
  onFieldsChange: Dispatch<SetStateAction<ContactFormFields>>;
};

const inputClass =
  "w-full px-1.5 py-0.5 text-xs leading-tight bg-ff7-blue border border-ff7-border text-ff7-text rounded-sm focus:outline-none focus:ring-1 focus:ring-ff7-accent placeholder:text-ff7-text/50";

function FieldBlock({
  label,
  id,
  required,
  error,
  errorId,
  className = "",
  children,
}: {
  label: string;
  id: string;
  required?: boolean;
  error?: string;
  errorId: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[10px] leading-tight text-ff7-text mb-0 font-bold">
        {label}
        {required && (
          <span className="text-ff7-accent font-normal" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <p id={errorId} className="mt-0 text-[10px] leading-tight text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ContactPanel({
  fields,
  onFieldsChange,
}: ContactPanelProps) {
  const formId = useId();
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const recaptchaEnabled = hasRecaptchaSiteKey();

  const isSubmitting = status === "loading";

  useEffect(() => {
    preloadRecaptcha();
  }, []);

  const updateField = (key: keyof ContactFormFields, value: string) => {
    onFieldsChange((prev) => ({ ...prev, [key]: value }));
    if (key !== "botcheck" && fieldErrors[key as keyof ContactFieldErrors]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof ContactFieldErrors];
        return next;
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const { botcheck: _honeypot, ...publicFields } = fields;
    const clientErrors = validateContactClient(publicFields);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setStatus("error");
      setStatusMessage("Please fix the errors below.");
      return;
    }

    setFieldErrors({});
    setStatus("loading");
    setStatusMessage("");

    let recaptchaToken: string;
    try {
      recaptchaToken = await executeRecaptcha();
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof RecaptchaClientError
          ? error.message
          : "Verification failed. Please refresh and try again.",
      );
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, recaptchaToken }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        message?: string;
        errors?: ContactFieldErrors;
      };

      if (!response.ok) {
        if (data.errors) {
          setFieldErrors(data.errors);
        }
        setStatus("error");
        setStatusMessage(
          data.message ?? "We could not send your message. Please try again.",
        );
        return;
      }

      onFieldsChange(emptyContactFields);
      setStatus("success");
      setStatusMessage(
        data.message ?? "Thanks for your message. I will get back to you soon.",
      );
    } catch {
      setStatus("error");
      setStatusMessage(
        "We could not send your message. Please check your connection and try again.",
      );
    }
  };

  const errorId = (name: string) => `${formId}-${name}-error`;

  return (
    <div className="w-full h-full flex flex-col rounded-sm overflow-hidden shadow-ff7 shadow-[2px_2px_0_#00000080] border border-ff7-border">
      <div className="flex flex-shrink-0 border-b border-ff7-border bg-gradient-to-b from-ff7-panel to-ff7-blue">
        <div className="flex-1 py-1 px-2 text-xs text-white font-bold flex items-center border-r border-ff7-border">
          <span className="mr-1">▶</span>
          Contact
        </div>
        <div className="flex-1 py-1 px-2 text-[10px] leading-tight text-ff7-text/80 flex items-center">
          Work, coaching, or collaboration
        </div>
      </div>

      <FF7Panel className="flex-1 min-h-0 overflow-hidden rounded-none p-2 flex flex-col">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col flex-1 min-h-0 gap-1 text-xs"
          aria-busy={isSubmitting}
        >
          <div
            className="absolute -left-[9999px] w-px h-px overflow-hidden"
            aria-hidden="true"
          >
            <input
              id={`${formId}-botcheck`}
              name="botcheck"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={fields.botcheck}
              readOnly
              onChange={() => {}}
              onFocus={(e) => {
                e.target.blur();
              }}
            />
          </div>

          <div className="flex gap-2">
            <FieldBlock
              label="Name"
              id={`${formId}-name`}
              required
              error={fieldErrors.name}
              errorId={errorId("name")}
              className="min-w-0 flex-1"
            >
              <input
                id={`${formId}-name`}
                name="name"
                type="text"
                autoComplete="name"
                maxLength={FIELD_LIMITS.name}
                disabled={isSubmitting}
                className={inputClass}
                value={fields.name}
                onChange={(e) => updateField("name", e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? errorId("name") : undefined
                }
              />
            </FieldBlock>

            <FieldBlock
              label="Email"
              id={`${formId}-email`}
              required
              error={fieldErrors.email}
              errorId={errorId("email")}
              className="min-w-0 flex-1"
            >
              <input
                id={`${formId}-email`}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={FIELD_LIMITS.email}
                disabled={isSubmitting}
                className={inputClass}
                value={fields.email}
                onChange={(e) => updateField("email", e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? errorId("email") : undefined
                }
              />
            </FieldBlock>
          </div>

          <FieldBlock
            label="Subject"
            id={`${formId}-subject`}
            required
            error={fieldErrors.subject}
            errorId={errorId("subject")}
          >
            <input
              id={`${formId}-subject`}
              name="subject"
              type="text"
              autoComplete="off"
              maxLength={FIELD_LIMITS.subject}
              disabled={isSubmitting}
              className={inputClass}
              value={fields.subject}
              onChange={(e) => updateField("subject", e.target.value)}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={
                fieldErrors.subject ? errorId("subject") : undefined
              }
            />
          </FieldBlock>

          <FieldBlock
            label="Message"
            id={`${formId}-message`}
            required
            error={fieldErrors.message}
            errorId={errorId("message")}
            className="flex flex-col flex-1 min-h-0"
          >
            <textarea
              id={`${formId}-message`}
              name="message"
              rows={3}
              maxLength={FIELD_LIMITS.message}
              disabled={isSubmitting}
              className={`${inputClass} flex-1 min-h-[52px] resize-none`}
              value={fields.message}
              onChange={(e) => updateField("message", e.target.value)}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={
                fieldErrors.message ? errorId("message") : undefined
              }
            />
          </FieldBlock>

          {status !== "idle" && (
            <div
              role="status"
              aria-live="polite"
              className="shrink-0 text-[10px] leading-tight text-ff7-accent line-clamp-2"
            >
              {status === "loading" && "Sending…"}
              {status === "success" && statusMessage}
              {status === "error" && statusMessage && (
                <span className="text-red-300">{statusMessage}</span>
              )}
            </div>
          )}

          {recaptchaEnabled && (
            <p className="shrink-0 text-[10px] leading-tight text-ff7-text/80">
              This site is protected by reCAPTCHA and the Google{" "}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-ff7-accent"
              >
                Privacy Policy
              </a>{" "}
              and{" "}
              <a
                href="https://policies.google.com/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-ff7-accent"
              >
                Terms of Service
              </a>{" "}
              apply.
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="shrink-0 w-full cursor-pointer py-1 text-xs font-bold bg-gradient-to-b from-ff7-panel to-ff7-blue border border-ff7-border rounded shadow-md hover:from-ff7-blue hover:to-ff7-panel transition-[color,background] duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "SENDING…" : "SEND MESSAGE"}
          </button>
        </form>
      </FF7Panel>
    </div>
  );
}