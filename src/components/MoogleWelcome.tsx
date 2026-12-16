import TypewriterText from "@/components/TypewriterText";
import { useHoverSound } from "@/hooks/useHoverSound";
import { useClickSound } from "@/hooks/useClickSound";

export const MOOGLE_WELCOME_MESSAGE = `Welcome! Thanks for visiting Alex's page. I'm your moogle assistant!

Alex built this site with a layout inspired by the menus from the classic game Final Fantasy VII so that you can get to know him in a more interactive and fun way. There are a few easter eggs, so I encourage you poke around. I hope you enjoy it!

First, would you like to experience this with or without sound effects?`;

const startButtonClass =
  "flex-1 cursor-pointer py-2 text-sm font-bold bg-gradient-to-b from-ff7-panel to-ff7-blue border border-ff7-border rounded-lg shadow-md hover:from-ff7-blue hover:to-ff7-panel transition-[background] duration-200";

type Props = {
  muted: boolean;
  onStartWithSound: () => void;
  onStartMuted: () => void;
};

export default function MoogleWelcome({
  muted,
  onStartWithSound,
  onStartMuted,
}: Props) {
  const playHover = useHoverSound("/audio/menu_blip.mp3", { muted });
  const playClick = useClickSound("/audio/heal.mp3", { muted });

  return (
    <div
      className="flex items-end justify-center gap-4 w-full max-w-[640px] px-6"
      role="region"
      aria-label="Welcome"
    >
      <div className="relative flex-1 min-w-0 rounded-sm bg-gradient-to-b from-ff7-panel to-ff7-blue text-ff7-text shadow-ff7 shadow-[2px_2px_0_#00000080] border border-ff7-border p-4 text-xs">
        <TypewriterText
          text={MOOGLE_WELCOME_MESSAGE}
          className="whitespace-pre-line leading-relaxed text-left"
          footer={(done) => (
            <div
              className={`flex justify-center gap-2 mt-2 ${!done ? "invisible" : ""}`}
            >
              <button
                type="button"
                className={startButtonClass}
                disabled={!done}
                onMouseEnter={done ? playHover : undefined}
                onClick={() => {
                  playClick();
                  onStartWithSound();
                }}
              >
                START
              </button>
              <button
                type="button"
                className={startButtonClass}
                disabled={!done}
                onMouseEnter={done ? playHover : undefined}
                onClick={() => {
                  onStartMuted();
                }}
              >
                START w/o SFX
              </button>
            </div>
          )}
        />

        <div
          className="absolute -bottom-2 right-16 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-ff7-blue"
          aria-hidden
        />
        <div
          className="absolute -bottom-[9px] right-[71px] w-0 h-0 border-l-[7px] border-r-[7px] border-t-[7px] border-l-transparent border-r-transparent border-t-ff7-border"
          aria-hidden
        />
      </div>

      <img
        src="/moogle.webp"
        alt=""
        width={120}
        height={160}
        className="w-[120px] h-auto shrink-0 [image-rendering:pixelated] ff7-moogle-bob"
        draggable={false}
      />
    </div>
  );
}