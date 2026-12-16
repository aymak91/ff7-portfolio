import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

type Point = { x: number; y: number };

const DRAG_THRESHOLD_PX = 5;
const VIEWPORT_MARGIN_PX = 8;

function clampPosition(
  point: Point,
  width: number,
  height: number,
): Point {
  const maxX = Math.max(
    VIEWPORT_MARGIN_PX,
    window.innerWidth - width - VIEWPORT_MARGIN_PX,
  );
  const maxY = Math.max(
    VIEWPORT_MARGIN_PX,
    window.innerHeight - height - VIEWPORT_MARGIN_PX,
  );
  return {
    x: Math.min(Math.max(point.x, VIEWPORT_MARGIN_PX), maxX),
    y: Math.min(Math.max(point.y, VIEWPORT_MARGIN_PX), maxY),
  };
}

export function useDraggableFixed(rootRef: RefObject<HTMLElement | null>) {
  const [position, setPosition] = useState<Point | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const placedDefault = useRef(false);

  const measureAndClamp = useCallback((point: Point) => {
    const el = rootRef.current;
    if (!el) return point;
    const { width, height } = el.getBoundingClientRect();
    return clampPosition(point, width, height);
  }, [rootRef]);

  useLayoutEffect(() => {
    if (placedDefault.current) return;
    const el = rootRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    placedDefault.current = true;
    setPosition(
      clampPosition(
        {
          x: window.innerWidth - 12 - width,
          y: window.innerHeight - 56 - height,
        },
        width,
        height,
      ),
    );
  }, [rootRef]);

  useEffect(() => {
    const onResize = () => {
      setPosition((prev) => (prev ? measureAndClamp(prev) : prev));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measureAndClamp]);

  const onDragHandlePointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const origin = position;
    if (!origin) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: origin.x,
      originY: origin.y,
      moved: false,
    };
  };

  const onDragHandlePointerMove = (e: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (
      !drag.moved &&
      Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX
    ) {
      drag.moved = true;
      setIsDragging(true);
    }
    if (!drag.moved) return;

    setPosition(
      measureAndClamp({
        x: drag.originX + dx,
        y: drag.originY + dy,
      }),
    );
  };

  const endDrag = (e: ReactPointerEvent, onClick: () => void) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDrag = drag.moved;
    dragRef.current = null;
    setIsDragging(false);

    if (!wasDrag) onClick();
  };

  const panelStyle: CSSProperties | undefined = position
    ? { left: position.x, top: position.y, right: "auto", bottom: "auto" }
    : { right: 12, bottom: 56 };

  return {
    panelStyle,
    isDragging,
    onDragHandlePointerDown,
    onDragHandlePointerMove,
    endDrag,
  };
}