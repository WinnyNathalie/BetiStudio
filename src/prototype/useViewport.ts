import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";

type Point = { x: number; y: number };
type View = Point & { scale: number };
const fit: View = { x: 0, y: 0, scale: 1 };
const center = { x: 0, y: 0 };

function gesture(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { ...a, distance: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

export function useViewport(canvas: RefObject<HTMLCanvasElement | null>) {
  const [view, setView] = useState(fit);
  const pointers = useRef(new Map<number, Point>());
  function move(factor: number, from: Point = center, to: Point = center) {
    const image = canvas.current;
    if (!image) return;
    const width = image.clientWidth,
      height = image.clientHeight;
    setView((prev) => {
      const scale = Math.max(0.5, Math.min(5, prev.scale * factor));
      // Keep the point beneath the fingers stationary as their distance changes.
      function axis(key: "x" | "y", size: number) {
        const limit = Math.max(0, (size * (scale - 1)) / 2);
        const next = to[key] + ((prev[key] - from[key]) * scale) / prev.scale;
        return Math.max(-limit, Math.min(limit, next));
      }
      const x = axis("x", width),
        y = axis("y", height);
      return x === prev.x && y === prev.y && scale === prev.scale
        ? prev
        : { scale, x, y };
    });
  }
  useEffect(() => {
    const image = canvas.current;
    if (!image) return;
    const observer = new ResizeObserver(() => move(1));
    observer.observe(image);
    const stage = image.parentElement;
    function onWheel(e: WheelEvent) {
      if (!stage) return;
      e.preventDefault();
      const rect = stage.getBoundingClientRect();
      const cursor = {
        x: e.clientX - rect.left - rect.width / 2,
        y: e.clientY - rect.top - rect.height / 2,
      };
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0018));
      move(factor, cursor, cursor);
    }
    stage?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      stage?.removeEventListener("wheel", onWheel);
    };
  }, [canvas]);
  function point(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left - rect.width / 2,
      y: e.clientY - rect.top - rect.height / 2,
    };
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }
  const events = {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (e.button !== 0 || pointers.current.size >= 2) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId, point(e));
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const active = pointers.current;
      if (!active.has(e.pointerId)) return;
      const before = gesture(active);
      active.set(e.pointerId, point(e));
      const after = gesture(active);
      move(
        before.distance > 1 && after.distance > 1
          ? after.distance / before.distance
          : 1,
        before,
        after,
      );
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        move((view.scale + 0.25) / view.scale);
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        move((view.scale - 0.25) / view.scale);
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        setView(fit);
        return;
      }
      const offsets: Record<string, Point> = {
        ArrowLeft: { x: 32, y: 0 },
        ArrowRight: { x: -32, y: 0 },
        ArrowUp: { x: 0, y: 32 },
        ArrowDown: { x: 0, y: -32 },
      };
      if (offsets[e.key] && view.scale > 1) {
        e.preventDefault();
        move(1, center, offsets[e.key]);
      }
    },
  };
  return {
    events,
    zoom: Math.round(view.scale * 100),
    style: {
      transform:
        "translate(" +
        view.x +
        "px," +
        view.y +
        "px) scale(" +
        view.scale +
        ")",
    },
    step: (amount: number) => move((view.scale + amount) / view.scale),
    reset: () => setView(fit),
  };
}
