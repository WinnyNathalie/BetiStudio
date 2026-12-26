import { useState, useRef } from "react";
import type { Edit } from "../../engine";
import { channels, type Channel } from "../../color";
import { buildCustomCurveLut, type CurvePoint } from "../../customCurve";

export function PointCurve({
  edit,
  change,
  begin,
  end,
  commit,
}: {
  edit: Edit;
  change: (edit: Edit) => void;
  begin: () => void;
  end: () => void;
  commit: (edit: Edit) => void;
}) {
  const [key, setKey] = useState<Channel>("curve");
  const [selected, select] = useState(0);
  const drag = useRef<number | null>(null);
  const points = edit.curves?.[key] ?? [
    { x: 0, y: 0 },
    { x: 255, y: 255 },
  ];
  const lut = buildCustomCurveLut(points);
  function next(list: CurvePoint[]) {
    const curves = { ...edit.curves };
    if (list.length) curves[key] = list;
    else delete curves[key];
    const result = { ...edit, curves };
    if (!Object.keys(curves).length) delete (result as Edit).curves;
    return result;
  }
  function move(e: React.PointerEvent<SVGSVGElement>, start: boolean) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(
      255,
      Math.max(0, Math.round(((e.clientX - rect.left) * 255) / rect.width)),
    );
    const y = Math.min(
      255,
      Math.max(0, Math.round(((rect.bottom - e.clientY) * 255) / rect.height)),
    );
    if (start) {
      let index = points.findIndex((p) => Math.abs(x - p.x) < 6);
      if (index < 0 && points.length >= 32) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      begin();
      if (index < 0) {
        index = points.findIndex((p) => p.x > x);
        const list = points.slice();
        list.splice(index, 0, { x, y });
        change(next(list));
      }
      drag.current = index;
      select(index);
      return;
    }
    const i = drag.current;
    if (i === null || !points[i]) return;
    const list = points.slice();
    list[i] = {
      x:
        i === 0 || i === points.length - 1
          ? points[i].x
          : Math.min(points[i + 1].x - 1, Math.max(points[i - 1].x + 1, x)),
      y,
    };
    change(next(list));
  }
  return (
    <details>
      <summary>Custom curve points</summary>
      <select
        aria-label="Point channel"
        value={key}
        onChange={(e) => {
          setKey(e.target.value as Channel);
          select(0);
        }}
      >
        {channels.map((k, i) => (
          <option value={k} key={k}>
            {["RGB", "Red", "Green", "Blue"][i]}
          </option>
        ))}
      </select>
      <p>Tap to add or select a point. Drag to adjust.</p>
      <svg
        aria-label="Custom curve"
        viewBox="0 0 255 255"
        style={{
          width: "100%",
          touchAction: "none",
          border: "1px solid currentColor",
          overflow: "visible",
        }}
        onPointerDown={(e) => move(e, true)}
        onPointerMove={(e) => move(e, false)}
        onLostPointerCapture={() => {
          drag.current = null;
          end();
        }}
      >
        <polyline
          fill="none"
          stroke="currentColor"
          points={Array.from(lut, (v, i) => i + "," + (255 - v)).join(" ")}
        />
        {points.map(({ x, y }, i) => (
          <circle
            key={i}
            cx={x}
            cy={255 - y}
            r={i === selected ? 6 : 4}
            fill="currentColor"
          />
        ))}
      </svg>
      <div className="quick-edit-actions">
        <button
          disabled={!selected || selected >= points.length - 1}
          onClick={() => {
            commit(next(points.filter((_, i) => i !== selected)));
            select(0);
          }}
        >
          Remove point
        </button>
        <button
          onClick={() => {
            commit(next([]));
            select(0);
          }}
        >
          Reset points
        </button>
      </div>
    </details>
  );
}
