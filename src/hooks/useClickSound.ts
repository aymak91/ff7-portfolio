// hooks/useClickSound.ts
import { useEffect, useRef } from "react";

type Options = {
  muted?: boolean;
};

export function useClickSound(src: string, options?: Options) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(options?.muted ?? false);

  mutedRef.current = options?.muted ?? false;

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [src]);

  const play = () => {
    if (mutedRef.current) return;
    if (!audioRef.current) return;

    audioRef.current.currentTime = 0;

    audioRef.current.play().catch(() => {
      // silently fail if browser blocks it
    });
  };

  return play;
}