import { useRef, useState, type PointerEvent, type RefObject } from "react";
import {
  emptyMask,
  localKeys,
  localControls,
  maxPoints,
  maxStrokes,
  pointCount,
  type Mask,
  type Stroke,
} from "../mask";
import type { Edit } from "../engine";
import "./brush.css";

type Mode = "Paint" | "Erase" | "Pan";
type Gesture = PointerEvent<HTMLDivElement>;
export function useBrush(
  canvas: RefObject<HTMLCanvasElement | null>,
  commit: (edit: Edit) => void,
  edit: Edit,
) {
  const [mode, setMode] = useState<Mode>("Paint");
  const [size, setSize] = useState(14);
  const [feather, setFeather] = useState(50);
  const [show, setShow] = useState(false);
  const [notice, setNotice] = useState("");
  const matrix = useRef<DOMMatrix | null>(null);
  const active = useRef<{ id: number; stroke: Stroke; limit: number } | null>(
    null,
  );
  const mask = edit.mask ?? emptyMask;
  function append(e: Gesture) {
    const target = canvas.current,
      drag = active.current;
    if (!target || !drag || drag.id !== e.pointerId || !matrix.current) return;
    const rect = target.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * target.width) / rect.width,
      y = ((e.clientY - rect.top) * target.height) / rect.height;
    const { stroke } = drag;
    const { points } = stroke;
    if (points.length / 2 >= drag.limit) {
      setNotice("Point limit reached. Undo a stroke to continue.");
      return;
    }
    const inv = matrix.current.inverse();
    const point = inv.transformPoint({ x, y });
    const last = points.length
      ? matrix.current.transformPoint({
          x: points[points.length - 2],
          y: points[points.length - 1],
        })
      : { x, y };
    if (points.length && Math.hypot(last.x - x, last.y - y) < 0.5) return;
    points.push(point.x, point.y);
    const ctx = target.getContext("2d")!;
    ctx.save();
    ctx.strokeStyle = stroke.erase ? "#eafaff" : "#ff3961";
    ctx.globalAlpha = 0.48;
    ctx.lineWidth =
      stroke.diameter * Math.hypot(matrix.current.a, matrix.current.b);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }
  function finish(e: Gesture) {
    const drag = active.current;
    if (!drag || drag.id !== e.pointerId) return;
    active.current = null;
    if (drag.stroke.points.length)
      commit({
        ...edit,
        mask: { ...mask, strokes: [...mask.strokes, drag.stroke] },
      });
  }
  const events = {
    onPointerDown(e: Gesture) {
      const target = canvas.current;
      if (
        !target ||
        e.target !== target ||
        !matrix.current ||
        active.current ||
        e.button !== 0
      )
        return;
      const limit = maxPoints - pointCount(mask.strokes);
      if (limit <= 0 || mask.strokes.length >= maxStrokes) {
        setNotice("Mask limit reached. Undo or clear the mask.");
        return;
      }
      if (mode === "Erase" && !mask.strokes.length) {
        setNotice("Paint a selection before erasing.");
        return;
      }
      setNotice("");
      const scale = Math.hypot(matrix.current.a, matrix.current.b);
      const diameter =
        (Math.min(target.width, target.height) * size) / 100 / scale;
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = {
        id: e.pointerId,
        limit,
        stroke: { points: [], diameter, feather, erase: mode === "Erase" },
      };
      append(e);
    },
    onPointerMove: append,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  };
  return {
    matrix,
    events,
    mode,
    show,
    controls: {
      mode,
      setMode,
      size,
      setSize,
      feather,
      setFeather,
      show,
      setShow,
      notice,
      mask,
    },
  };
}

export function BrushPanel({
  controls,
  change,
  begin,
  end,
  clear,
}: {
  controls: ReturnType<typeof useBrush>["controls"];
  change: (mask: Mask) => void;
  begin: () => void;
  end: () => void;
  clear: () => void;
}) {
  const {
    mode,
    setMode,
    size,
    setSize,
    feather,
    setFeather,
    show,
    setShow,
    notice,
    mask,
  } = controls;
  return (
    <div className="brush-panel">
      <div className="color-tabs">
        {(["Paint", "Erase", "Pan"] as const).map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {m}
          </button>
        ))}
      </div>
      <p>
        {mode === "Pan"
          ? "Drag or pinch to move and zoom."
          : "Brush over the photo to " +
            (mode === "Paint"
              ? "select an area."
              : "remove part of the selection.")}
      </p>
      {notice && <p role="alert">{notice}</p>}
      <label>
        Size · {size}%
        <input
          type="range"
          min="1"
          max="75"
          value={size}
          onChange={(e) => setSize(+e.target.value)}
        />
      </label>
      <label>
        Feather · {feather}%
        <input
          type="range"
          min="0"
          max="100"
          value={feather}
          onChange={(e) => setFeather(+e.target.value)}
        />
      </label>
      <div className="brush-actions">
        <label>
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
          />{" "}
          Show mask
        </label>
        <button
          className="reset-link"
          disabled={!mask.strokes.length}
          onClick={clear}
        >
          Clear mask
        </button>
      </div>
      <h3>Local adjustments</h3>
      {localKeys.map((key) => {
        const max = localControls[key];
        const label = key[0].toUpperCase() + key.slice(1);
        const config = {
          min: -max,
          max,
          step: key === "exposure" ? 0.05 : 1,
          value: mask[key],
          onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
            change({
              ...mask,
              [key]: Math.min(max, Math.max(-max, Number(e.target.value))),
            }),
        };
        return (
          <div className="adjust" key={key}>
            <div className="adjust-head">
              <label htmlFor={"local-" + key}>{label}</label>
              <input
                type="number"
                aria-label={"Local " + key + " value"}
                {...config}
                onFocus={begin}
                onBlur={end}
              />
            </div>
            <input
              type="range"
              id={"local-" + key}
              {...config}
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onKeyDown={begin}
              onKeyUp={end}
              onBlur={end}
            />
          </div>
        );
      })}
    </div>
  );
}
