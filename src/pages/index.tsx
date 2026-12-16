// pages/index.tsx
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Head from "next/head";
import { useRouter } from "next/router";

import FF7Panel from "@/components/FF7Panel";
import CharacterPanel from "@/components/CharacterPanel";
import MenuPanel from "@/components/MenuPanel";
import LocationPanel from "@/components/LocationPanel";
import TimeGilPanel from "@/components/TimeGilPanel";
import LifestreamBackground from "@/components/LifestreamBackground";
import AboutMePanel from "@/components/AboutMePanel";
import SlideIn from "@/components/SlideIn";
import SkillsMateriaPanel from "@/components/SkillsMateriaPanel";
import WorkHistoryPanel from "@/components/WorkHistoryPanel";
import ProjectsPanel from "@/components/ProjectsPanel";
import ContactPanel, {
  emptyContactFields,
} from "@/components/ContactPanel";
import Footer from "@/components/Footer";
import LoadingScreen from "@/components/LoadingScreen";
import MoogleAssistant from "@/components/MoogleAssistant";
import MoogleWelcome from "@/components/MoogleWelcome";

import { useClickSound } from "@/hooks/useClickSound";

import type { MenuMode } from "@/components/MenuPanel";

const DESIGN_WIDTH = 720;
const DESIGN_HEIGHT = 420;

function OmnislashOverlay({
  stageRef,
  scale,
  playKey,
}: {
  stageRef: { current: HTMLDivElement | null };
  scale: number;
  playKey: number;
}) {
  const [center, setCenter] = useState<{ top: number; left: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setCenter({
        top: rect.top + rect.height / 2,
        left: rect.left + rect.width / 2,
      });
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [stageRef, scale]);

  if (!center) return null;

  // Portraits are drawn on the page above the scaled menu so they stay sharp.
  // This overlay matches that menu and sits above those portraits, so the
  // slash covers the screen without unmounting the photos underneath.
  return createPortal(
    <div
      className="pointer-events-none"
      style={{
        position: "fixed",
        top: center.top,
        left: center.left,
        width: DESIGN_WIDTH,
        height: DESIGN_HEIGHT,
        transform: `translate(-50%, -50%) scale(${scale})`,
        transformOrigin: "center",
        zIndex: 30,
      }}
    >
      <div className="absolute top-0 left-0 w-full text-center">
        <div className="inline-block px-4 py-1 bg-[#91175f] opacity-50 border-2 border-ff7-border text-white font-bold text-lg animate-slide-down rounded w-xl">
          Omnislash
        </div>
      </div>
      <div className="absolute inset-0">
        <img
          key={playKey}
          src="/cloud_omnislash.gif"
          alt="Omnislash"
          className="w-full h-full object-contain"
        />
      </div>
    </div>,
    document.body,
  );
}

export default function Home() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  // ───── State ─────
  const [isLoading, setIsLoading] = useState(true);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<MenuMode>("welcome");
  const [muted, setMuted] = useState(true);
  const [showRotatePrompt, setShowRotatePrompt] = useState(false);
  const [contactFields, setContactFields] = useState(emptyContactFields);

  // Loading Effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1800); // tweak timing

    return () => clearTimeout(timer);
  }, []);
  // Sync mode from URL when arriving via /projects -> /?mode=projects
  useEffect(() => {
    if (!router.isReady) return;
    const q = router.query.mode;
    if (
      q === "projects" ||
      q === "experience" ||
      q === "skills" ||
      q === "contact"
    ) {
      setMode(q);
    }
  }, [router.isReady, router.query.mode]);

  // Easter egg: Omnislash overlay
  const [showOmnislash, setShowOmnislash] = useState(false);
  const [omnislashPlayKey, setOmnislashPlayKey] = useState(0);
  const omnislashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limitAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    limitAudioRef.current = new Audio("/audio/limit.mp3");
    return () => {
      limitAudioRef.current?.pause();
      limitAudioRef.current = null;
      if (omnislashTimeoutRef.current) {
        clearTimeout(omnislashTimeoutRef.current);
      }
    };
  }, []);

  const triggerOmnislash = () => {
    if (omnislashTimeoutRef.current) {
      clearTimeout(omnislashTimeoutRef.current);
    }
    setOmnislashPlayKey((k) => k + 1);
    setShowOmnislash(true);
    const audio = limitAudioRef.current;
    if (audio) {
      audio.muted = muted;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
    omnislashTimeoutRef.current = setTimeout(() => {
      setShowOmnislash(false);
      omnislashTimeoutRef.current = null;
    }, 10000);
  };

  // Prevent scrolling when blocked
  useEffect(() => {
    document.body.style.overflow = showRotatePrompt ? "hidden" : "";
  }, [showRotatePrompt]);

  // ───── Sounds ─────
  const playClick = useClickSound("/audio/heal.mp3", { muted });
  const playBack = useClickSound("/audio/back.mp3", { muted });
  // Not tied to the mute flag: welcome starts muted, and this clip has to
  // outlive the welcome screen or unmount cuts it off immediately.
  const playMoogle = useClickSound("/audio/moogle.mp3");

  // ───── Handlers ─────
  const handleStart = () => {
    playMoogle();
    setMuted(false);
    setMode("home");
  };
  const handleStartMuted = () => {
    setMuted(true);
    setMode("home");
  };

  const handleBack = () => {
    playBack();
    setMode("home");
  };

  // ───── Scale + orientation (single rAF-throttled resize) ─────
  useEffect(() => {
    const MIN_SCALE = 0.5;
    const MAX_SCALE = 2.5;
    let resizeRaf: number | null = null;

    const updateLayout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isPortrait = vh > vw;
      const isMobile = vw < 900;
      setShowRotatePrompt(isMobile && isPortrait);

      const newScale = Math.min(vw / DESIGN_WIDTH, vh / DESIGN_HEIGHT);
      setScale(Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale)));
    };

    const onResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        updateLayout();
      });
    };

    updateLayout();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
    };
  }, []);

  // Loading Screen
  if (isLoading) {
    return <LoadingScreen />;
  }
  // ───── Portrait Block Screen ─────
  if (showRotatePrompt) {
    return (
      <>
        <Head>
          <title>Alexander Mak - Portfolio</title>
          <meta name="description" content="Portfolio site inspired by FF7" />
        </Head>

        <main className="flex flex-col min-h-screen bg-black font-[var(--font-ff7)]">
          <div className="flex-1 flex items-center justify-center overflow-hidden relative">
            <FF7Panel className="w-[90%] max-w-sm h-[220px] p-6 text-center flex flex-col justify-center">
              <p className="text-lg font-bold mb-2">Rotate Your Device ↻</p>
              <p className="text-sm opacity-80">
                I see you're on a mobile device!
              </p>
              <p className="text-sm opacity-80">
                This experience is best viewed in landscape mode.
              </p>

              <div className="mt-4 text-4xl ff7-rotate-phone-hint">
                📱
              </div>

              <p className="mt-4 text-xs opacity-60">
                Just like a classic console game
              </p>
            </FF7Panel>
          </div>
        </main>
        <div className="fixed bottom-0 left-0 right-0 z-10">
          <Footer />
        </div>
      </>
    );
  }

  // ───── Normal App Render (Landscape Only) ─────
  return (
    <>
      <Head>
        <title>Alexander Mak - Portfolio</title>
        <meta name="description" content="Portfolio site inspired by FF7" />
      </Head>

      <main className="flex flex-col min-h-screen bg-black font-[var(--font-ff7)]">
        <div className="flex-1 flex items-center justify-center overflow-hidden relative">
          <LifestreamBackground paused={showOmnislash} />

          <div
            ref={stageRef}
            data-ui-stage=""
            className="relative"
            style={{
              width: DESIGN_WIDTH,
              height: DESIGN_HEIGHT,
              transform: `scale(${scale})`,
              transformOrigin: "center",
            }}
          >
            {/* ───── Global Mute Button ───── */}
            <button
              className="cursor-pointer absolute top-2 left-2 z-50 w-6 h-6 text-xs text-white flex items-center justify-center bg-gradient-to-b from-ff7-panel to-ff7-blue border border-ff7-border rounded"
              onClick={() => setMuted((p) => !p)}
            >
              {muted ? "🔇" : "🔊"}
            </button>

            {/* ───── Back Button ───── */}
            {mode !== "home" && mode !== "welcome" && (
              <button
                className="cursor-pointer absolute top-2 left-10 z-50 w-6 h-6 text-xs text-white flex items-center justify-center bg-gradient-to-b from-ff7-panel to-ff7-blue border border-ff7-border rounded"
                onClick={handleBack}
              >
                <svg
                  className="w-3 h-3"
                  fill="#ffffff"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                  transform="matrix(-1,0,0,1,0,0)"
                  stroke="#ffffff"
                >
                  <path d="M22.706,15.708l-5,5a1,1,0,0,1-1.414-1.414L19.586,16H2a1,1,0,0,1-1-1V4A1,1,0,0,1,2,3H12a1,1,0,0,1,0,2H3v9H19.586l-3.293-3.293a1,1,0,0,1,1.414-1.414l5,5A1,1,0,0,1,22.706,15.708Z" />
                </svg>
              </button>
            )}

            {/* ───── Welcome ───── */}
            {mode === "welcome" && (
              <SlideIn from="bottom">
                <div className="absolute left-0 right-0 top-28 flex justify-center px-4">
                  <MoogleWelcome
                    muted={muted}
                    onStartWithSound={handleStart}
                    onStartMuted={handleStartMuted}
                  />
                </div>
              </SlideIn>
            )}

            {showOmnislash && (
              <OmnislashOverlay
                stageRef={stageRef}
                scale={scale}
                playKey={omnislashPlayKey}
              />
            )}

            {/* ───── Home ───── */}
            {mode === "home" && (
              <>
                {/* Character Panel */}
                <SlideIn from="right">
                  <div className="absolute left-10 top-10 w-[600px] h-[340px]">
                    <FF7Panel>
                      <CharacterPanel onOmnislash={triggerOmnislash} />
                    </FF7Panel>
                  </div>
                </SlideIn>

                {/* About Me Panel */}
                <SlideIn from="right">
                  <div className="absolute left-20 top-60 w-[450px] h-[130px]">
                    <FF7Panel>
                      <AboutMePanel />
                    </FF7Panel>
                  </div>
                </SlideIn>

                {/* Other Panels */}
                <SlideIn from="left">
                  <div className="absolute left-137 top-[265px] w-[150px]">
                    <FF7Panel>
                      <TimeGilPanel />
                    </FF7Panel>
                  </div>
                </SlideIn>

                <SlideIn from="bottom">
                  <div className="absolute left-130 top-[340px] w-[180px]">
                    <FF7Panel>
                      <LocationPanel />
                    </FF7Panel>
                  </div>
                </SlideIn>
              </>
            )}

            {/* ───── Skills / Experience / Projects ───── */}
            {mode === "skills" && (
              <SlideIn from="bottom">
                <div className="absolute left-10 top-10 w-[600px] h-[340px]">
                  <SkillsMateriaPanel muted={muted} />
                </div>
              </SlideIn>
            )}

            {mode === "experience" && (
              <SlideIn from="bottom">
                <div className="absolute left-10 top-10 w-[600px] h-[340px]">
                  <WorkHistoryPanel />
                </div>
              </SlideIn>
            )}

            {mode === "projects" && (
              <SlideIn from="bottom">
                <div className="absolute left-10 top-10 w-[600px] h-[340px]">
                  <ProjectsPanel />
                </div>
              </SlideIn>
            )}

            {mode === "contact" && (
              <SlideIn from="bottom">
                <div className="absolute left-10 top-10 w-[600px] h-[340px]">
                  <ContactPanel
                    fields={contactFields}
                    onFieldsChange={setContactFields}
                  />
                </div>
              </SlideIn>
            )}

            {/* ───── Menu ───── */}
            {mode !== "welcome" && (
              <SlideIn from="bottom">
                <div className="absolute left-137 top-5 w-[150px]">
                  <FF7Panel>
                    <MenuPanel
                      onSelect={setMode}
                      activeMode={mode}
                      muted={muted}
                    />
                  </FF7Panel>
                </div>
              </SlideIn>
            )}
          </div>
        </div>

        {mode !== "welcome" && <MoogleAssistant muted={muted} />}
        <Footer />
      </main>
    </>
  );
}
