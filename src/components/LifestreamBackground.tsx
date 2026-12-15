import { useEffect, useRef } from "react";

const MAX_CANVAS_WIDTH = 960;
const MAX_PARTICLES = 80;

type Particle = {
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
  alphaPhase: number;
};

type Wave = {
  amplitude: number;
  wavelength: number;
  speed: number;
  phase: number;
  yOffset: number;
  opacity: number;
};

type LifestreamBackgroundProps = {
  paused?: boolean;
};

function computeBitmapSize() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(1, MAX_CANVAS_WIDTH / vw);
  return {
    width: Math.max(1, Math.floor(vw * scale)),
    height: Math.max(1, Math.floor(vh * scale)),
  };
}

export default function LifestreamBackground({
  paused = false,
}: LifestreamBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Wave[]>([]);
  const animationRef = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  const hiddenRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const startLoopRef = useRef<(() => void) | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);

  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const paintStatic = () => {
      const { width, height } = computeBitmapSize();
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = "#020810";
      ctx.fillRect(0, 0, width, height);
    };

    const setReducedMotion = (value: boolean) => {
      reducedMotionRef.current = value;
    };

    setReducedMotion(reduceMq.matches);

    let width = 0;
    let height = 0;
    let time = 0;
    let frameSkip = 0;
    let resizeRaf: number | null = null;

    const initParticlesAndWaves = () => {
      const particleCount = Math.min(
        MAX_PARTICLES,
        Math.floor((width * height) / 25000),
      );
      particlesRef.current = Array.from({ length: particleCount }).map(() => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 1,
        dx: (Math.random() - 0.5) * 0.25,
        dy: -Math.random() * 0.5 - 0.15,
        alphaPhase: Math.random() * Math.PI * 2,
      }));

      const waveCount = 6;
      wavesRef.current = Array.from({ length: waveCount }).map((_, i) => ({
        amplitude: 12 + i * 5,
        wavelength: 120 + i * 25,
        speed: 0.006 + i * 0.002,
        phase: Math.random() * Math.PI * 2,
        yOffset: height / 2 + (i - 2) * 30,
        opacity: 0.04 + i * 0.04,
      }));
    };

    const applyCanvasSize = (resetParticles: boolean) => {
      const prevW = width;
      const prevH = height;
      const size = computeBitmapSize();
      width = size.width;
      height = size.height;
      canvas.width = width;
      canvas.height = height;

      if (resetParticles || prevW === 0) {
        initParticlesAndWaves();
        return;
      }

      const scaleX = width / prevW;
      const scaleY = height / prevH;
      particlesRef.current.forEach((p) => {
        p.x *= scaleX;
        p.y *= scaleY;
      });
      wavesRef.current.forEach((w, i) => {
        w.yOffset = height / 2 + (i - 2) * 30;
      });
    };

    const shouldAnimate = () =>
      !hiddenRef.current && !pausedRef.current && !reducedMotionRef.current;

    function animate() {
      if (!shouldAnimate()) {
        animationRef.current = null;
        return;
      }

      frameSkip++;
      if (frameSkip % 2 === 0) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";

      const waveStep = Math.max(6, Math.floor(width / 360));

      wavesRef.current.forEach((w, idx) => {
        ctx.beginPath();
        for (let x = 0; x <= width; x += waveStep) {
          const y =
            w.yOffset +
            Math.sin(x / w.wavelength + w.phase + time * w.speed) * w.amplitude;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(0,255,0,${w.opacity})`;
        ctx.lineWidth = 1 + idx * 0.3;
        ctx.stroke();
      });

      particlesRef.current.forEach((p) => {
        p.x += p.dx;
        p.y += p.dy;

        if (p.y < 0) p.y = height;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        const alpha = 0.25 + 0.2 * Math.sin(p.alphaPhase + time * 0.04);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,255,0,${alpha})`;
        ctx.fill();
      });

      time++;
      animationRef.current = requestAnimationFrame(animate);
    }

    const stopLoop = () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };

    const startLoop = () => {
      if (animationRef.current !== null) return;
      if (!shouldAnimate()) return;
      animationRef.current = requestAnimationFrame(animate);
    };

    startLoopRef.current = startLoop;
    stopLoopRef.current = stopLoop;

    if (reduceMq.matches) {
      paintStatic();
    } else {
      applyCanvasSize(true);
      hiddenRef.current = document.hidden;
      if (shouldAnimate()) {
        startLoop();
      }
    }

    const onVisibility = () => {
      hiddenRef.current = document.hidden;
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const handleResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        if (reducedMotionRef.current) {
          paintStatic();
          return;
        }
        applyCanvasSize(false);
      });
    };
    window.addEventListener("resize", handleResize);

    const onReduceChange = () => {
      setReducedMotion(reduceMq.matches);
      stopLoop();
      if (reduceMq.matches) {
        paintStatic();
      } else {
        applyCanvasSize(true);
        startLoop();
      }
    };
    reduceMq.addEventListener("change", onReduceChange);

    return () => {
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceMq.removeEventListener("change", onReduceChange);
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
      stopLoop();
      startLoopRef.current = null;
      stopLoopRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (paused) {
      stopLoopRef.current?.();
    } else {
      startLoopRef.current?.();
    }
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-0 w-full h-full"
    />
  );
}