import { createContext, ReactNode, useEffect, useMemo, useState } from "react";

export const SLIDE_DURATION = "1500ms";
export const SLIDE_EASING = "cubic-bezier(0.22,1,0.36,1)";

export type SlideFrom = "left" | "right" | "top" | "bottom";

export const SlideMotionContext = createContext<{
  from: SlideFrom;
  shown: boolean;
} | null>(null);

export default function SlideIn({
  children,
  from = "left",
  delay = 0,
}: {
  children: ReactNode;
  from?: SlideFrom;
  delay?: number;
}) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const directionMap = {
    left: "-translate-x-[120vw]",
    right: "translate-x-[120vw]",
    top: "-translate-y-[120vh]",
    bottom: "translate-y-[120vh]",
  };

  const motion = useMemo(() => ({ from, shown }), [from, shown]);

  return (
    <SlideMotionContext.Provider value={motion}>
      <div
        data-slide-root=""
        className={shown ? "translate-x-0 translate-y-0" : directionMap[from]}
        style={{
          transitionProperty: "translate",
          transitionDuration: SLIDE_DURATION,
          transitionTimingFunction: SLIDE_EASING,
        }}
      >
        {children}
      </div>
    </SlideMotionContext.Provider>
  );
}
