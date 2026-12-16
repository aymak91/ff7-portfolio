import { useContext, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  SLIDE_DURATION,
  SLIDE_EASING,
  SlideFrom,
  SlideMotionContext,
} from "@/components/SlideIn";

const MAX_UI_SCALE = 2.5;

type Box = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type Placement = {
  outside: Box;
  moving: Box;
  image: Box;
  scaleX: number;
  scaleY: number;
};

function sameBox(a: Box, b: Box) {
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

function samePlacement(a: Placement, b: Placement) {
  return (
    sameBox(a.outside, b.outside) &&
    sameBox(a.moving, b.moving) &&
    sameBox(a.image, b.image) &&
    Math.abs(a.scaleX - b.scaleX) < 0.001 &&
    Math.abs(a.scaleY - b.scaleY) < 0.001
  );
}

function clips(style: CSSStyleDeclaration) {
  return [style.overflow, style.overflowX, style.overflowY].some(
    (value) => value === "auto" || value === "scroll" || value === "hidden"
  );
}

function parseTranslate(value: string) {
  if (!value || value === "none") return { x: 0, y: 0 };
  const parts = value.trim().split(/\s+/);
  const px = (part: string | undefined) => {
    if (!part) return 0;
    if (part !== "0" && !part.endsWith("px")) return null;
    const n = Number.parseFloat(part);
    return Number.isFinite(n) ? n : null;
  };
  const x = px(parts[0]);
  const y = px(parts[1]);
  if (x === null || y === null) return null;
  return { x, y };
}

function slideTravel(from: SlideFrom, scaleX: number, scaleY: number) {
  switch (from) {
    case "left":
      return `calc(120vw * ${-scaleX}) 0px`;
    case "right":
      return `calc(120vw * ${scaleX}) 0px`;
    case "top":
      return `0px calc(120vh * ${-scaleY})`;
    case "bottom":
      return `0px calc(120vh * ${scaleY})`;
  }
}

function applyPlacement(
  outside: HTMLElement,
  moving: HTMLElement,
  image: HTMLElement,
  placement: Placement
) {
  outside.style.top = `${placement.outside.top}px`;
  outside.style.left = `${placement.outside.left}px`;
  outside.style.width = `${placement.outside.width}px`;
  outside.style.height = `${placement.outside.height}px`;
  moving.style.top = `${placement.moving.top}px`;
  moving.style.left = `${placement.moving.left}px`;
  moving.style.width = `${placement.moving.width}px`;
  moving.style.height = `${placement.moving.height}px`;
  image.style.top = `${placement.image.top}px`;
  image.style.left = `${placement.image.left}px`;
  image.style.width = `${placement.image.width}px`;
  image.style.height = `${placement.image.height}px`;
}

function measure(el: HTMLElement): Placement | null {
  const stage = el.closest("[data-ui-stage]") as HTMLElement | null;
  const slide = el.closest("[data-slide-root]") as HTMLElement | null;
  const stageRect = stage?.getBoundingClientRect();
  const scaleX =
    stage && stageRect && stage.offsetWidth
      ? stageRect.width / stage.offsetWidth
      : 1;
  const scaleY =
    stage && stageRect && stage.offsetHeight
      ? stageRect.height / stage.offsetHeight
      : 1;

  const local = slide ? parseTranslate(getComputedStyle(slide).translate) : null;
  const delta =
    stage && slide && local
      ? { x: local.x * scaleX, y: local.y * scaleY }
      : { x: 0, y: 0 };

  const restOf = (node: HTMLElement) => {
    const rect = node.getBoundingClientRect();
    const moved = Boolean(slide && slide.contains(node));
    const dx = moved ? delta.x : 0;
    const dy = moved ? delta.y : 0;
    return {
      top: rect.top - dy,
      left: rect.left - dx,
      width: rect.width,
      height: rect.height,
      right: rect.right - dx,
      bottom: rect.bottom - dy,
    };
  };

  const slot = restOf(el);
  if (slot.width < 1 || slot.height < 1) return null;

  let top = slot.top;
  let left = slot.left;
  let right = slot.right;
  let bottom = slot.bottom;

  let outside: Box = {
    top: 0,
    left: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  };

  let node = el.parentElement;
  while (node && node !== document.body) {
    if (clips(getComputedStyle(node))) {
      const bounds = restOf(node);
      if (slide && slide.contains(node)) {
        top = Math.max(top, bounds.top);
        left = Math.max(left, bounds.left);
        right = Math.min(right, bounds.right);
        bottom = Math.min(bottom, bounds.bottom);
      } else {
        const nextTop = Math.max(outside.top, bounds.top);
        const nextLeft = Math.max(outside.left, bounds.left);
        const nextRight = Math.min(outside.left + outside.width, bounds.right);
        const nextBottom = Math.min(outside.top + outside.height, bounds.bottom);
        outside = {
          top: nextTop,
          left: nextLeft,
          width: nextRight - nextLeft,
          height: nextBottom - nextTop,
        };
      }
    }
    node = node.parentElement;
  }

  if (right - left < 1 || bottom - top < 1) return null;
  if (outside.width < 1 || outside.height < 1) return null;

  return {
    outside,
    moving: {
      top: top - outside.top,
      left: left - outside.left,
      width: right - left,
      height: bottom - top,
    },
    image: {
      top: slot.top - top,
      left: slot.left - left,
      width: slot.width,
      height: slot.height,
    },
    scaleX,
    scaleY,
  };
}

export default function SharpAvatar({
  src,
  alt,
  size = 80,
  fit = "cover",
  bordered = true,
}: {
  src: string;
  alt: string;
  size?: number;
  fit?: "cover" | "contain";
  bordered?: boolean;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const outsideRef = useRef<HTMLDivElement>(null);
  const movingRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Placement | null>(null);
  const motion = useContext(SlideMotionContext);
  // Next/Image only builds a 1x and 2x file from `width`. Ask for the
  // largest on-screen size so the 2x file still covers a retina display.
  const requestPx = size * MAX_UI_SCALE;

  useLayoutEffect(() => {
    const el = slotRef.current;
    if (!el) return;

    let raf = 0;
    let followUntil = 0;

    const update = () => {
      const next = measure(el);
      if (
        next &&
        outsideRef.current &&
        movingRef.current &&
        imageRef.current
      ) {
        // Write before paint so a scroll cannot leave the picture a frame behind.
        applyPlacement(
          outsideRef.current,
          movingRef.current,
          imageRef.current,
          next
        );
      }
      setPlaced((prev) => {
        if (!next) return null;
        return prev && samePlacement(prev, next) ? prev : next;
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

    update();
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

  // Photos are drawn above the scaled stage so they stay sharp, and they use
  // the same slide as the panel so they move with it.
  const travel =
    motion && !motion.shown
      ? slideTravel(motion.from, placed?.scaleX ?? 1, placed?.scaleY ?? 1)
      : "0px 0px";

  return (
    <>
      <div
        ref={slotRef}
        className="shrink-0"
        style={{ width: size, height: size }}
      />
      {placed
        ? createPortal(
            <div
              ref={outsideRef}
              className="pointer-events-none"
              style={{
                position: "fixed",
                top: placed.outside.top,
                left: placed.outside.left,
                width: placed.outside.width,
                height: placed.outside.height,
                overflow: "hidden",
                zIndex: 20,
              }}
            >
              <div
                ref={movingRef}
                style={{
                  position: "absolute",
                  top: placed.moving.top,
                  left: placed.moving.left,
                  width: placed.moving.width,
                  height: placed.moving.height,
                  overflow: "hidden",
                  translate: travel,
                  transitionProperty: "translate",
                  transitionDuration: SLIDE_DURATION,
                  transitionTimingFunction: SLIDE_EASING,
                }}
              >
                <div
                  ref={imageRef}
                  style={{
                    position: "absolute",
                    top: placed.image.top,
                    left: placed.image.left,
                    width: placed.image.width,
                    height: placed.image.height,
                    overflow: "hidden",
                    backgroundColor: fit === "contain" ? "#ffffff" : undefined,
                  }}
                >
                  <Image
                    src={src}
                    alt={alt}
                    width={requestPx}
                    height={requestPx}
                    quality={90}
                    draggable={false}
                    className={bordered ? "border border-ff7-border" : undefined}
                    style={{
                      width: "100%",
                      height: "100%",
                      maxWidth: "none",
                      objectFit: fit,
                    }}
                  />
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
