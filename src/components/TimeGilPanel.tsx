import { useEffect, useState } from "react";

function formatClock(date: Date) {
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  const s = date.getSeconds().toString().padStart(2, "0");

  return `${h}:${m}:${s}`;
}

export default function TimeGilPanel() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timeoutId = 0;

    const tick = () => {
      const current = new Date();
      setNow(current);
      const msToNextSecond = 1000 - (current.getTime() % 1000);
      timeoutId = window.setTimeout(tick, msToNextSecond);
    };

    tick();

    return () => window.clearTimeout(timeoutId);
  }, []);

  return (
    <div className="text-xs leading-tight space-y-1">
      <div className="flex justify-between">
        <span>TIME</span>
        <span className="tabular-nums">{now ? formatClock(now) : "--:--:--"}</span>
      </div>

      <div className="flex justify-between">
        <span>GIL</span>
        <span className="tabular-nums">77,777</span>
      </div>
    </div>
  );
}
