/** Must match RECAPTCHA_ACTION in recaptcha.ts */
const RECAPTCHA_ACTION = "contact";

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";
const TIMEOUT_MS = 10000;

type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

export class RecaptchaClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RecaptchaClientError";
  }
}

const failedMessage = "Verification failed. Please refresh and try again.";
const unavailableMessage = "Contact form is temporarily unavailable.";

let scriptPromise: Promise<void> | null = null;

export function hasRecaptchaSiteKey(): boolean {
  return SITE_KEY.length > 0;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new RecaptchaClientError(failedMessage));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        reject(new RecaptchaClientError(failedMessage));
      },
    );
  });
}

function loadRecaptcha(siteKey: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new RecaptchaClientError(unavailableMessage));
  }
  if (window.grecaptcha) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.dataset.recaptcha = "v3";

    let settled = false;
    let timer = 0;
    const finish = (settle: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      settle();
    };
    timer = window.setTimeout(() => {
      finish(() => {
        scriptPromise = null;
        reject(new RecaptchaClientError(failedMessage));
      });
    }, TIMEOUT_MS);

    script.onload = () => finish(resolve);
    script.onerror = () => {
      finish(() => {
        scriptPromise = null;
        reject(new RecaptchaClientError(failedMessage));
      });
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function preloadRecaptcha(): void {
  if (!SITE_KEY) return;
  void loadRecaptcha(SITE_KEY).catch(() => {
    // Submit retries the load and surfaces the error.
  });
}

export async function executeRecaptcha(): Promise<string> {
  if (!SITE_KEY) {
    throw new RecaptchaClientError(unavailableMessage);
  }

  await loadRecaptcha(SITE_KEY);
  const grecaptcha = window.grecaptcha;
  if (!grecaptcha) {
    throw new RecaptchaClientError(failedMessage);
  }

  await withTimeout(
    new Promise<void>((resolve) => {
      grecaptcha.ready(resolve);
    }),
    TIMEOUT_MS,
  );

  const token = await withTimeout(
    grecaptcha.execute(SITE_KEY, { action: RECAPTCHA_ACTION }),
    TIMEOUT_MS,
  );
  if (!token) {
    throw new RecaptchaClientError(failedMessage);
  }
  return token;
}
