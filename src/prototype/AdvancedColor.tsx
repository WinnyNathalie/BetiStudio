import { zones, hueKey, strengthKey, type Zone } from "../finishing";
import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  bands,
  colors,
  axes,
  hslKey,
  curveKey,
  anchors,
  points,
  channels,
  curveTable,
  bounds,
  type Band,
  type Point,
  type Channel,
  type Advanced,
} from "../color";
import "./advanced.css";

type Key = keyof Advanced;
type Props = {
  mode: "HSL" | "Tone Curve" | "Grading" | "Effects";
  values: Advanced;
  begin: () => void;
  end: () => void;
  change: (key: Key, value: number) => void;
  reset: (keys: Key[]) => void;
};
const names = {
  curve: "RGB",
  redCurve: "Red",
  greenCurve: "Green",
  blueCurve: "Blue",
};
const strokes = {
  curve: "#243b55",
  redCurve: "#ad433b",
  greenCurve: "#237455",
  blueCurve: "#305da7",
};
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

export function AdvancedColor({
  mode,
  values,
  begin,
  end,
  change,
  reset,
}: Props) {
  const [zone, setZone] = useState<Zone>("midtones");
  const wheelPointer = useRef<number | null>(null);
  const [band, setBand] = useState<Band>("red");
  const [channel, setChannel] = useState<Channel>("curve");
  const [point, setPoint] = useState<Point>("Midtones");
  const drag = useRef<{ id: number; point: Point } | null>(null);

  function control(key: Key, label: string, offset = 0) {
    const [low, high] = bounds(key);
    const modified = values[key] !== 0;
    const config = {
      min: low + offset,
      max: high + offset,
      step: 1,
      value: Number((values[key] + offset).toFixed(4)),
    };
    function adjust(v: number) {
      change(key, Math.min(high, Math.max(low, v - offset)));
    }
    return (
      <div className="adjust" key={key} data-modified={modified || undefined}>
        <div className="adjust-head">
          <label htmlFor={key} onDoubleClick={() => reset([key])}>
            {label}
          </label>
          <div>
            <input
              type="number"
              aria-label={label + " value"}
              {...config}
              onFocus={begin}
              onBlur={end}
              onChange={(e) => adjust(Number(e.target.value))}
            />
            <button
              className="mini-reset"
              aria-label={"Reset " + label}
              onClick={() => reset([key])}
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
        <input
          id={key}
          type="range"
          {...config}
          onDoubleClick={() => reset([key])}
          onPointerDown={begin}
          onPointerUp={end}
          onPointerCancel={end}
          onKeyDown={begin}
          onKeyUp={end}
          onBlur={end}
          onChange={(e) => adjust(Number(e.target.value))}
        />
      </div>
    );
  }
  if (mode === "Effects")
    return (
      <div className="advanced">
        {control("clarity", "Clarity")}
        {control("texture", "Texture")}
        {control("dehaze", "Dehaze")}
        <p>
          Clarity adjusts midtone contrast. Texture affects fine detail. Lower
          Dehaze to add mist.
        </p>
        {control("vignette", "Vignette")}
        <p>
          Use negative values to darken the edges or positive values to brighten
          them.
        </p>
        {control("grain", "Film grain")}
        <p>Grain is applied at the output resolution.</p>
      </div>
    );
  if (mode === "Grading") {
    const hue = values[hueKey(zone)],
      strength = values[strengthKey(zone)];
    const angle = (hue * Math.PI) / 180;
    function moveWheel(e: React.PointerEvent<HTMLDivElement>) {
      if (wheelPointer.current !== e.pointerId) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (2 * (e.clientX - rect.left)) / rect.width - 1;
      const y = (2 * (e.clientY - rect.top)) / rect.height - 1;
      const distance = Math.min(100, Math.round(Math.hypot(x, y) * 100));
      if (distance)
        change(
          hueKey(zone),
          Math.round((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360,
        );
      change(strengthKey(zone), distance);
    }
    function release(e: React.PointerEvent<HTMLDivElement>) {
      if (wheelPointer.current === e.pointerId) {
        wheelPointer.current = null;
        end();
      }
    }
    return (
      <div className="advanced">
        <div className="color-tabs zones">
          {zones.map((z) => (
            <button
              key={z}
              aria-pressed={zone === z}
              onClick={() => setZone(z)}
            >
              {title(z)}
            </button>
          ))}
        </div>
        <div
          className="grade-wheel"
          aria-hidden="true"
          onPointerDown={(e) => {
            if (wheelPointer.current !== null || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            wheelPointer.current = e.pointerId;
            begin();
            moveWheel(e);
          }}
          onPointerMove={moveWheel}
          onPointerUp={release}
          onLostPointerCapture={release}
          onPointerCancel={release}
        >
          <span
            style={{
              left: 50 + (Math.sin(angle) * strength) / 2 + "%",
              top: 50 - (Math.cos(angle) * strength) / 2 + "%",
            }}
          />
        </div>
        <div className="advanced-head">
          <strong>{title(zone)}</strong>
          <button
            className="reset-link"
            onClick={() => reset([hueKey(zone), strengthKey(zone)])}
          >
            Reset tone
          </button>
        </div>
        {control(hueKey(zone), "Tint hue (deg)")}
        {control(strengthKey(zone), "Strength")}
        <p>
          Drag out from the center to add color. The center leaves this tone
          neutral.
        </p>
      </div>
    );
  }
  if (mode === "HSL")
    return (
      <div className="advanced">
        <div className="swatches" role="group" aria-label="Color range">
          {colors.map((c) => (
            <button
              key={c}
              title={title(c)}
              aria-label={title(c)}
              aria-pressed={band === c}
              onClick={() => setBand(c)}
            >
              <span style={{ background: "hsl(" + bands[c] + " 74% 52%)" }} />
              {axes.some((a) => values[hslKey(c, a)] !== 0) && <i />}
            </button>
          ))}
        </div>
        <div className="advanced-head">
          <strong>{title(band)}</strong>
          <button
            className="reset-link"
            onClick={() => reset(axes.map((a) => hslKey(band, a)))}
          >
            Reset range
          </button>
        </div>
        {axes.map((a) => control(hslKey(band, a), a === "Hue" ? "Hue (°)" : a))}
      </div>
    );
  const table = curveTable(values, channel);
  const path = Array.from(table, (y, x) => x + "," + (255 - y)).join(" ");
  function move(e: React.PointerEvent<SVGSVGElement>) {
    const active = drag.current;
    if (!active || active.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.round(255 - ((e.clientY - rect.top) * 255) / rect.height);
    change(
      curveKey(channel, active.point),
      Math.max(0, Math.min(255, y)) - anchors[active.point],
    );
  }
  function finish(e: React.PointerEvent<SVGSVGElement>) {
    if (drag.current?.id === e.pointerId) {
      drag.current = null;
      end();
    }
  }
  return (
    <div className="advanced">
      <div className="color-tabs channels">
        {channels.map((c) => (
          <button
            key={c}
            aria-pressed={channel === c}
            onClick={() => setChannel(c)}
          >
            {names[c]}
          </button>
        ))}
      </div>
      <div className="curve-box">
        <svg
          viewBox="0 0 255 255"
          aria-label={names[channel] + " tone curve"}
          role="img"
          onPointerDown={(e) => {
            if (drag.current || e.button !== 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) * 255) / rect.width;
            const p = points.reduce((best, p) =>
              Math.abs(x - anchors[p]) < Math.abs(x - anchors[best]) ? p : best,
            );
            e.currentTarget.setPointerCapture(e.pointerId);
            setPoint(p);
            drag.current = { id: e.pointerId, point: p };
            begin();
            if (
              Math.abs(
                ((e.clientY - rect.top) * 255) / rect.height -
                  (255 - table[anchors[p]]),
              ) > 10
            )
              move(e);
          }}
          onPointerMove={move}
          onLostPointerCapture={finish}
          onPointerUp={finish}
          onPointerCancel={finish}
        >
          <path
            d="M0 255L255 0 M64 0V255 M128 0V255 M192 0V255 M0 64H255 M0 128H255 M0 192H255"
            fill="none"
            stroke="var(--line)"
          />
          <polyline
            points={path}
            fill="none"
            stroke={strokes[channel]}
            strokeWidth="2.5"
          />
          {points.map((p) => {
            const currentOut = table[anchors[p]];
            return (
              <circle
                key={p}
                cx={anchors[p]}
                cy={255 - currentOut}
                r={point === p ? 7 : 5}
                strokeWidth="2.5"
                stroke={strokes[channel]}
                fill={point === p ? strokes[channel] : "#fff"}
                tabIndex={0}
                role="slider"
                aria-label={`${names[channel]} ${p} tone anchor`}
                aria-valuemin={0}
                aria-valuemax={255}
                aria-valuenow={currentOut}
                onFocus={() => setPoint(p)}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 1;
                  if (e.key === "ArrowUp" || e.key === "ArrowRight") {
                    e.preventDefault();
                    begin();
                    change(
                      curveKey(channel, p),
                      Math.min(255, currentOut + step) - anchors[p],
                    );
                    end();
                  } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    begin();
                    change(
                      curveKey(channel, p),
                      Math.max(0, currentOut - step) - anchors[p],
                    );
                    end();
                  } else if (e.key === "Backspace" || e.key === "Delete") {
                    e.preventDefault();
                    reset([curveKey(channel, p)]);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>
      <div className="advanced-head">
        <select
          aria-label="Curve point"
          value={point}
          onChange={(e) => setPoint(e.target.value as Point)}
        >
          {points.map((p) => (
            <option key={p} value={p}>
              {p} · {anchors[p]}
            </option>
          ))}
        </select>
        <button
          className="reset-link"
          onClick={() => reset(points.map((p) => curveKey(channel, p)))}
        >
          Reset channel
        </button>
      </div>
      {control(curveKey(channel, point), "Output", anchors[point])}
      <p>
        Drag a point up or down, or select a tone and enter its output from 0 to
        255.
      </p>
    </div>
  );
}
