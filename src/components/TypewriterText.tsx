import { type ReactNode } from "react";

import { useTypewriter } from "@/hooks/useTypewriter";

type Props = {
  text: string;
  enabled?: boolean;
  className?: string;
  footer?: (done: boolean) => ReactNode;
};

/** Renders typewriter text without changing layout — full text reserves space invisibly. */
export default function TypewriterText({
  text,
  enabled = true,
  className = "whitespace-pre-line leading-relaxed",
  footer,
}: Props) {
  const { displayed, done } = useTypewriter(text, enabled);

  return (
    <div className="space-y-2">
      <div className="grid">
        <p
          className={`invisible col-start-1 row-start-1 ${className}`}
          aria-hidden
        >
          {text}
        </p>
        <p className={`col-start-1 row-start-1 ${className}`} aria-live="polite">
          {displayed}
          {!done && (
            <span className="flash-cursor" aria-hidden>
              ▌
            </span>
          )}
        </p>
      </div>
      {footer?.(done)}
    </div>
  );
}