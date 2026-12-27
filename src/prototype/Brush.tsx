import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { RotateCcw } from "lucide-react";
import {
  emptyMask,
  masksOf,
  maxMasks,
  drawGradient,
  type Gradient,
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
  const [selection, setSelection] = useState(0);
  const masks = masksOf(edit);
  const index = Math.max(0, Math.min(selection, masks.length - 1));
  const mask = masks[index] ?? emptyMask;
  function withMasks(next: Mask[]) {
    const result = { ...edit, masks: next };
    delete result.mask;
    return result;
  }
  function replace(next: Mask) {
    const copy = masks.slice();
    copy[index] = next;
    return withMasks(copy);
  }
  function select(i: number) {
    setSelection(i);
    setMode("Paint");
    setNotice("");
  }
  function add(kind: "Brush" | Gradient["kind"]) {
    if (masks.length >= maxMasks) return;
    const next: Mask = { ...emptyMask, id: crypto.randomUUID() };
    if (kind !== "Brush")
      next.gradient = { kind, feather: 100, points: [], invert: false };
    commit(withMasks([...masks, next]));
    select(masks.length);
  }
  function remove() {
    commit(withMasks(masks.filter((_, i) => i !== index)));
    select(Math.max(0, index - 1));
  }
  function reset() {
    if (masks.length)
      commit(replace({ ...mask, ...emptyMask, strokes: mask.strokes }));
  }
  function clear() {
    commit(
      replace({
        ...mask,
        strokes: [],
        ...(mask.gradient
          ? { gradient: { ...mask.gradient, points: [] } }
          : {}),
      }),
    );
  }
  const base = useRef<HTMLCanvasElement | null>(null);
  function append(e: Gesture) {
    const target = canvas.current,
      drag = active.current;
    if (!target || !drag || drag.id !== e.pointerId || !matrix.current) return;
    const rect = target.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * target.width) / rect.width,
      y = ((e.clientY - rect.top) * target.height) / rect.height;
    const { stroke } = drag;
    const { points } = stroke;
    if (!mask.gradient && points.length / 2 >= drag.limit) {
      setNotice("Point limit reached. Undo a stroke to continue.");
      return;
    }
    const inv = matrix.current.inverse();
    const point = inv.transformPoint({ x, y });
    if (mask.gradient) {
      if (!points.length) points.push(point.x, point.y);
      points[2] = point.x;
      points[3] = point.y;
      const ctx = target.getContext("2d")!;
      if (base.current) {
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(base.current, 0, 0);
      }
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawGradient(ctx, { ...mask.gradient, points }, matrix.current);
      ctx.restore();
      const start = matrix.current.transformPoint({
        x: points[0],
        y: points[1],
      });
      ctx.save();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
      return;
    }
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
    if (mask.gradient && e.type === "pointerup") append(e);
    active.current = null;
    if (mask.gradient) {
      const points = drag.stroke.points;
      if (
        points.length === 4 &&
        Math.hypot(points[2] - points[0], points[3] - points[1]) > 0.001
      ) {
        commit(replace({ ...mask, gradient: { ...mask.gradient, points } }));
      } else setNotice("Drag across the photo to define the gradient.");
      if (base.current && canvas.current) {
        const ctx = canvas.current.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
        ctx.drawImage(base.current, 0, 0);
      }
      base.current = null;
    } else if (drag.stroke.points.length)
      commit(replace({ ...mask, strokes: [...mask.strokes, drag.stroke] }));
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
      if (mask.hidden) {
        setNotice("Show this mask before editing it.");
        return;
      }
      const strokes = masks.flatMap((m) => m.strokes);
      const limit = maxPoints - pointCount(strokes);
      if (!mask.gradient && (limit <= 0 || strokes.length >= maxStrokes)) {
        setNotice("Mask limit reached. Undo or clear the mask.");
        return;
      }
      if (!mask.gradient && mode === "Erase" && !mask.strokes.length) {
        setNotice("Paint a selection before erasing.");
        return;
      }
      setNotice("");
      const scale = Math.hypot(matrix.current.a, matrix.current.b);
      const diameter =
        (Math.min(target.width, target.height) * size) / 100 / scale;
      if (mask.gradient) {
        base.current = document.createElement("canvas");
        base.current.width = target.width;
        base.current.height = target.height;
        base.current.getContext("2d")!.drawImage(target, 0, 0);
      }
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
    index,
    replace,
    reset,
    clear,
    events,
    mode,
    show,
    controls: {
      index,
      masks,
      select,
      insert(range?: Mask["range"]) {
        if (masks.length >= maxMasks) return;
        const next: Mask = range
          ? { ...emptyMask, range }
          : structuredClone(mask);
        next.id = crypto.randomUUID();
        const strokes = [...masks, next].flatMap((m) => m.strokes);
        if (strokes.length > maxStrokes || pointCount(strokes) > maxPoints) {
          setNotice("Mask limit reached.");
          return;
        }
        commit(withMasks([...masks, next]));
        select(masks.length);
        if (range) setShow(true);
      },
      move(offset: number) {
        const copy = masks.slice();
        copy.splice(index, 1);
        copy.splice(index + offset, 0, mask);
        commit(withMasks(copy));
        select(index + offset);
      },
      add,
      remove,
      save: (next: Mask) => {
        setNotice("");
        commit(replace(next));
      },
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
  pickColor,
  change,
  begin,
  end,
  clear,
}: {
  pickColor: () => void;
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
    index,
    masks,
    select,
    add,
    remove,
    save,
  } = controls;
  const gradient = mask.gradient;
  const range = mask.range;
  return (
    <div className="brush-panel">
      <div className="mask-heading">
        <strong>
          Masks · {masks.length}/{maxMasks}
        </strong>
      </div>
      <h3>Create mask</h3>
      {masks.length >= maxMasks && (
        <p role="status">
          Mask limit reached. Remove a mask to create another.
        </p>
      )}
      <div className="color-tabs mask-add">
        {(["Brush", "Linear", "Radial"] as const).map((kind) => (
          <button
            key={kind}
            disabled={masks.length >= maxMasks}
            aria-label={"Add " + kind.toLowerCase() + " mask"}
            onClick={() => add(kind)}
          >
            + {kind}
          </button>
        ))}
      </div>
      <div className="quick-edit-actions">
        <button disabled={masks.length >= maxMasks} onClick={pickColor}>
          Pick color range
        </button>
        <button
          disabled={masks.length >= maxMasks}
          onClick={() =>
            controls.insert({
              kind: "Luminance",
              minLuma: 80,
              maxLuma: 180,
              feather: 20,
            })
          }
        >
          Luminance range
        </button>
      </div>
      {masks.length > 0 && (
        <>
          <h3>Selected mask</h3>
          <select
            aria-label="Active mask"
            value={index}
            onChange={(e) => select(Number(e.target.value))}
          >
            {masks.map((m, i) => (
              <option key={i} value={i}>
                {i + 1}.{" "}
                {m.name ?? m.range?.kind ?? m.gradient?.kind ?? "Brush"}
                {m.hidden ? " · Hidden" : ""}
              </option>
            ))}
          </select>
          <div className="quick-edit-actions">
            <button
              onClick={() => {
                const name = window.prompt("Mask name", mask.name)?.trim();
                if (name) save({ ...mask, name: name.slice(0, 80) });
              }}
            >
              Rename mask
            </button>
            <button
              disabled={masks.length >= maxMasks}
              onClick={() => controls.insert()}
            >
              Duplicate mask
            </button>
            <button disabled={index === 0} onClick={() => controls.move(-1)}>
              Move up
            </button>
            <button
              disabled={index === masks.length - 1}
              onClick={() => controls.move(1)}
            >
              Move down
            </button>
            {!gradient && (
              <button
                aria-pressed={!!mask.inverted}
                onClick={() => save({ ...mask, inverted: !mask.inverted })}
              >
                Invert mask
              </button>
            )}
          </div>
          <div className="brush-actions">
            <button
              className="reset-link"
              onClick={() => {
                save({ ...mask, hidden: !mask.hidden });
              }}
            >
              {mask.hidden ? "Enable mask" : "Disable mask"}
            </button>
            <button className="reset-link" onClick={remove}>
              Delete mask
            </button>
          </div>
        </>
      )}
      {range ? (
        <>
          {(range.kind === "Color"
            ? (["tolerance", "feather"] as const)
            : (["minLuma", "maxLuma", "feather"] as const)
          ).map((field) => (
            <label key={field}>
              {field}
              <input
                type="range"
                aria-label={field}
                min={
                  field === "tolerance"
                    ? 5
                    : field === "maxLuma" && range.kind === "Luminance"
                      ? range.minLuma
                      : 0
                }
                max={
                  field === "tolerance"
                    ? 120
                    : field === "feather"
                      ? 60
                      : field === "minLuma" && range.kind === "Luminance"
                        ? range.maxLuma
                        : 255
                }
                value={Number(range[field as keyof typeof range])}
                onPointerDown={begin}
                onPointerUp={end}
                onPointerCancel={end}
                onKeyDown={begin}
                onKeyUp={end}
                onBlur={end}
                onChange={(e) =>
                  change({
                    ...mask,
                    range: { ...range, [field]: +e.target.value },
                  })
                }
              />
            </label>
          ))}
        </>
      ) : (
        <>
          <div className="color-tabs">
            {(gradient
              ? (["Paint", "Pan"] as const)
              : (["Paint", "Erase", "Pan"] as const)
            ).map((m) => (
              <button
                key={m}
                aria-pressed={
                  mode === m || (gradient && mode === "Erase" && m === "Paint")
                }
                onClick={() => setMode(m)}
              >
                {gradient && m === "Paint" ? "Draw gradient" : m}
              </button>
            ))}
          </div>
          <p>
            {mode === "Pan"
              ? "Drag or pinch to move and zoom."
              : gradient
                ? gradient.kind === "Linear"
                  ? "Drag from full effect to zero. Drag again to redraw."
                  : "Drag from the center to the outer edge. Drag again to redraw."
                : "Brush over the photo to " +
                  (mode === "Paint"
                    ? "select an area."
                    : "remove part of the selection.")}
          </p>
          {notice && <p role="alert">{notice}</p>}
          {gradient ? (
            <>
              <label>
                Feather · {gradient.feather}%
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={gradient.feather}
                  onPointerDown={begin}
                  onPointerUp={end}
                  onPointerCancel={end}
                  onKeyDown={begin}
                  onKeyUp={end}
                  onBlur={end}
                  onChange={(e) =>
                    change({
                      ...mask,
                      gradient: {
                        ...gradient,
                        feather: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={gradient.invert}
                  onChange={() =>
                    save({
                      ...mask,
                      gradient: { ...gradient, invert: !gradient.invert },
                    })
                  }
                />{" "}
                Invert gradient
              </label>
            </>
          ) : (
            <>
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
            </>
          )}
        </>
      )}
      <div className="brush-actions">
        <label>
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
          />{" "}
          Show mask
        </label>
        {!range && (
          <button
            className="reset-link"
            disabled={!mask.strokes.length && !gradient?.points.length}
            onClick={clear}
          >
            Clear mask
          </button>
        )}
      </div>
      <h3>Local adjustments</h3>
      {localKeys.map((key) => {
        const max = localControls[key];
        const modified = mask[key] !== 0;
        const label = key[0].toUpperCase() + key.slice(1);
        const resetLocal = () => save({ ...mask, [key]: 0 });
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
          <div
            className="adjust"
            key={key}
            data-modified={modified || undefined}
          >
            <div className="adjust-head">
              <label htmlFor={"local-" + key} onDoubleClick={resetLocal}>
                {label}
              </label>
              <div>
                <input
                  type="number"
                  aria-label={"Local " + key + " value"}
                  {...config}
                  onFocus={begin}
                  onBlur={end}
                />
                <button
                  className="mini-reset"
                  aria-label={"Reset local " + label}
                  onClick={resetLocal}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
            <input
              type="range"
              id={"local-" + key}
              {...config}
              onDoubleClick={resetLocal}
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
