import { useEffect, useState } from "react";

export const TYPEWRITER_MS_PER_CHAR = 12;

export function useTypewriter(text: string, enabled: boolean) {
  const [length, setLength] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!enabled || !text) {
      setLength(0);
      setDone(false);
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) {
      setLength(text.length);
      setDone(true);
      return;
    }

    setLength(0);
    setDone(false);
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setLength(index);
      if (index >= text.length) {
        window.clearInterval(timer);
        setDone(true);
      }
    }, TYPEWRITER_MS_PER_CHAR);

    return () => window.clearInterval(timer);
  }, [text, enabled]);

  return {
    displayed: text.slice(0, length),
    done,
  };
}