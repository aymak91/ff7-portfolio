import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

const MAX_UI_SCALE = 2.5;

type ScreenBox = {
  top: number;
  left: number;
  width: number;
  height: number;
  slotWidth: number;
  slotHeight: number;
  offsetTop: number;
  offsetLeft: number;
};

function sameBox(a: ScreenBox, b: ScreenBox) {
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5 &&
    Math.abs(a.offsetTop - b.offsetTop) < 0.5 &&
    Math.abs(a.offsetLeft - b.offsetLeft) < 0.5
  );
}

function clips(style: CSSStyleDeclaration) {
  return [style.overflow, style.overflowX, style.overflowY].some(
    (value) => value === "auto" || value === "scroll" || value === "hidden"
  );
}

function measure(el: HTMLElement): ScreenBox | null {
  const slot = el.getBoundingClientRect();
  if (slot.width < 1 || slot.height < 1) return null;

  let top = slot.top;
  let left = slot.left;
  let bottom = slot.bottom;
  let right = slot.right;

  let node = el.parentElement;
  while (node && node !== document.body) {
    if (clips(getComputedStyle(node))) {
      const bounds = node.getBoundingClientRect();
      top = Math.max(top, bounds.top);
      left = Math.max(left, bounds.left);
      bottom = Math.min(bottom, bounds.bottom);
      right = Math.min(right, bounds.right);
    }
    node = node.parentElement;
  }

  if (right - left < 1 || bottom - top < 1) return null;

  return {
    top,
    left,
    width: right - left,
    height: bottom - top,
    slotWidth: slot.width,
    slotHeight: slot.height,
    offsetTop: slot.top - top,
    offsetLeft: slot.left - left,
  };
}

export default function SharpAvatar({
  src,
  alt,
  size = 80,
  hidden = false,
  fit = "cover",
  bordered = true,
}: {
  src: string;
  alt: string;
  size?: number;
  hidden?: boolean;
  fit?: "cover" | "contain";
  bordered?: boolean;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<ScreenBox | null>(null);
  // Next/Image only builds a 1x and 2x file from `width`. Ask for the
  // largest on-screen size so the 2x file still covers a retina display.
  const requestPx = size * MAX_UI_SCALE;

  useEffect(() => {
    const el = slotRef.current;
    if (!el) return;

    let raf = 0;
    let followUntil = 0;

    const update = () => {
      const next = measure(el);
      setBox((prev) => {
        if (!next) return null;
        return prev && sameBox(prev, next) ? prev : next;
      });
    };

    const loop = () => {
      update();
      if (performance.now() < followUntil) raf = requestAnimationFrame(loop);
    };

    const followFor = (ms: number) => {
      followUntil = Math.max(followUntil, performance.now() + ms);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };

    // The slot slides in for 1.5s, and a resize updates the parent scale a
    // frame later. Follow long enough to land on the final rect.
    followFor(1700);
    const onResize = () => followFor(400);
    const onScroll = () => update();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, []);

  return (
    <>
      <div
        ref={slotRef}
        className="shrink-0"
        style={{ width: size, height: size }}
      />
      {!hidden && box
        ? createPortal(
            <div
              className="pointer-events-none"
              style={{
                position: "fixed",
                top: box.top,
                left: box.left,
                width: box.width,
                height: box.height,
                overflow: "hidden",
                zIndex: 20,
              }}
            >
              <Image
                src={src}
                alt={alt}
                width={requestPx}
                height={requestPx}
                quality={90}
                draggable={false}
                className={
                  bordered
                    ? "border border-ff7-border"
                    : undefined
                }
                style={{
                  position: "absolute",
                  top: box.offsetTop,
                  left: box.offsetLeft,
                  width: box.slotWidth,
                  height: box.slotHeight,
                  maxWidth: "none",
                  objectFit: fit,
                  backgroundColor: fit === "contain" ? "#ffffff" : undefined,
                }}
              />
            </div>,
            document.body
          )
        : null}
    </>
  );
}
