import { useEffect, useId, useRef, useState } from "react";

import { moogleChatEntries } from "@/data/moogleChat";
import { useClickSound } from "@/hooks/useClickSound";
import { useHoverSound } from "@/hooks/useHoverSound";
import TypewriterText from "@/components/TypewriterText";
import { useDraggableFixed } from "@/hooks/useDraggableFixed";
import { useTypewriter } from "@/hooks/useTypewriter";

type Props = {
  muted: boolean;
};

const promptButtonClass =
  "w-full text-left cursor-pointer px-2 py-1.5 text-xs rounded border border-ff7-border bg-gradient-to-b from-ff7-panel to-ff7-blue hover:from-ff7-blue hover:to-ff7-panel transition-[background] duration-150";

const actionButtonClass =
  "cursor-pointer px-2 py-1 text-xs rounded border border-ff7-border bg-gradient-to-b from-ff7-panel to-ff7-blue hover:from-ff7-blue hover:to-ff7-panel";

const bubblePanelClass =
  "relative rounded-sm bg-gradient-to-b from-ff7-panel to-ff7-blue text-ff7-text shadow-ff7 shadow-[2px_2px_0_#00000080] border border-ff7-border text-xs";

const MINIMIZED_HINT_MESSAGES = [
  "Click me to chat, kupo!",
  "Try dragging me!",
] as const;

const MINIMIZED_HINT_TYPEWRITER_MS = 24;

const MINIMIZED_HINT_WIDTH_TEXT = MINIMIZED_HINT_MESSAGES.reduce((a, b) =>
  a.length >= b.length ? a : b,
);

const minimizedHintTextClass =
  "leading-relaxed text-left whitespace-nowrap";

function MoogleMinimizedHint() {
  const [hintIndex, setHintIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHintIndex((i) => (i + 1) % MINIMIZED_HINT_MESSAGES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const hintText = MINIMIZED_HINT_MESSAGES[hintIndex];
  const { displayed, done } = useTypewriter(
    hintText,
    true,
    MINIMIZED_HINT_TYPEWRITER_MS,
  );

  return (
    <div
      className={`pointer-events-none max-w-[min(200px,calc(100vw-4rem))] px-3 py-2 ${bubblePanelClass}`}
      aria-hidden
    >
      <div className="grid">
        <p
          className={`invisible col-start-1 row-start-1 ${minimizedHintTextClass}`}
          aria-hidden
        >
          {MINIMIZED_HINT_WIDTH_TEXT}
        </p>
        <p
          className={`col-start-1 row-start-1 ${minimizedHintTextClass}`}
          aria-live="polite"
        >
          {displayed}
          {!done && (
            <span className="flash-cursor" aria-hidden>
              ▌
            </span>
          )}
        </p>
      </div>
      <BubbleTail />
    </div>
  );
}

function BubbleTail() {
  return (
    <>
      <div
        className="absolute -bottom-2 right-6 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-ff7-blue"
        aria-hidden
      />
      <div
        className="absolute -bottom-[9px] right-[23px] w-0 h-0 border-l-[7px] border-r-[7px] border-t-[7px] border-l-transparent border-r-transparent border-t-ff7-border"
        aria-hidden
      />
    </>
  );
}

function TypewriterAnswerView({
  prompt,
  answer,
  actionButtonClass,
  onBack,
  onHover,
}: {
  prompt: string;
  answer: string;
  actionButtonClass: string;
  onBack: () => void;
  onHover: () => void;
}) {
  return (
    <div className="pr-6 space-y-2">
      <p className="font-bold text-ff7-accent">{prompt}</p>
      <TypewriterText
        text={answer}
        footer={(done) => (
          <button
            type="button"
            className={`${actionButtonClass} ${!done ? "invisible" : ""}`}
            disabled={!done}
            onMouseEnter={done ? onHover : undefined}
            onClick={onBack}
          >
            Ask something else
          </button>
        )}
      />
    </div>
  );
}

export default function MoogleAssistant({ muted }: Props) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const bubbleId = useId();

  const playHover = useHoverSound("/audio/menu_blip.mp3", { muted });
  const playClick = useClickSound("/audio/heal.mp3", { muted });
  const playAsk = useClickSound("/audio/moogle.mp3", { muted });
  const playClose = useClickSound("/audio/back.mp3", { muted });

  const {
    panelStyle,
    isDragging,
    onDragHandlePointerDown,
    onDragHandlePointerMove,
    endDrag,
  } = useDraggableFixed(rootRef);

  const activeEntry = activeId
    ? moogleChatEntries.find((e) => e.id === activeId)
    : null;

  const close = () => {
    setOpen((prev) => {
      if (prev) playClose();
      return false;
    });
  };

  const toggleOpen = () => {
    setOpen((prev) => {
      if (prev) {
        playClose();
        return false;
      }
      playAsk();
      return true;
    });
  };

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    const onPointerDown = (e: PointerEvent) => {
      const el = rootRef.current;
      if (el && !el.contains(e.target as Node)) close();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="fixed z-40 w-[88px] pointer-events-none"
      style={panelStyle}
    >
      <div className="relative w-[88px]">
        <div className="absolute bottom-full right-0 mb-2 flex flex-col items-end">
          <div
            id={bubbleId}
            role="dialog"
            aria-label="Moogle assistant"
            aria-hidden={!open}
            className={`pointer-events-auto w-[min(288px,calc(100vw-1.5rem))] p-3 ${bubblePanelClass} ${!open ? "hidden" : ""}`}
          >
            <button
              type="button"
              className={`absolute top-1.5 right-1.5 ${actionButtonClass}`}
              aria-label="Close assistant"
              onClick={close}
            >
              ×
            </button>

            {activeEntry ? (
              <TypewriterAnswerView
                key={activeEntry.id}
                prompt={activeEntry.prompt}
                answer={activeEntry.answer}
                actionButtonClass={actionButtonClass}
                onBack={() => {
                  playClick();
                  setActiveId(null);
                }}
                onHover={playHover}
              />
            ) : (
              <div className="pr-6 space-y-2">
                <p className="leading-relaxed">Hi! Ask me about Alex. Kupo!</p>
                <ul className="flex flex-col gap-1.5">
                  {moogleChatEntries.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        className={promptButtonClass}
                        onMouseEnter={playHover}
                        onClick={() => {
                          playAsk();
                          setActiveId(entry.id);
                        }}
                      >
                        {entry.prompt}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <BubbleTail />
          </div>

          {!open && <MoogleMinimizedHint />}
        </div>

      <button
        type="button"
        className={`pointer-events-auto touch-none select-none bg-transparent border-0 p-0 ff7-moogle-bob ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        aria-expanded={open}
        aria-controls={open ? bubbleId : undefined}
        aria-label={
          open
            ? "Close moogle assistant. Drag to move."
            : "Open moogle assistant. Drag to move."
        }
        onPointerDown={onDragHandlePointerDown}
        onPointerMove={onDragHandlePointerMove}
        onPointerUp={(e) => endDrag(e, toggleOpen)}
        onPointerCancel={(e) => endDrag(e, () => {})}
      >
        <img
          src="/moogle.webp"
          alt=""
          width={88}
          height={117}
          className="w-[88px] h-auto [image-rendering:pixelated]"
          draggable={false}
        />
      </button>
      </div>
    </div>
  );
}