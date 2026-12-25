import { useState } from "react";
import type { histogram } from "../histogram";
export function Histogram({
  data,
  clipping = false,
  onToggleClipping,
}: {
  data: ReturnType<typeof histogram> | null;
  clipping?: boolean;
  onToggleClipping?: () => void;
}) {
  const [open, setOpen] = useState(
    () => !window.matchMedia("(max-width:760px)").matches,
  );
  if (!data) return null;
  const { bins, total } = data;
  const peak = Math.max(1, ...bins);
  const path = Array.from(
    bins,
    (count, i) =>
      "M" + (i + 0.5) + " 60V" + (60 - 59 * Math.sqrt(count / peak)).toFixed(2),
  ).join("");
  const percent = (count: number) =>
    total ? ((count * 100) / total).toFixed(1) + "%" : "-";
  return (
    <details
      className="tone-chart"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>Histogram</summary>
      {total ? (
        <>
          <svg
            viewBox="0 0 256 60"
            role="img"
            aria-label="Preview brightness distribution from black to white"
            preserveAspectRatio="none"
          >
            <path
              d="M64 0V60 M128 0V60 M192 0V60 M0 30H256"
              stroke="var(--line)"
              fill="none"
            />
            <path d={path} stroke="#3f5f86" strokeWidth="1.1" />
          </svg>
          <div className="histogram-meta">
            <span>Black {percent(bins[0])}</span>
            {onToggleClipping && (
              <button
                type="button"
                className="clip-toggle"
                aria-pressed={clipping}
                aria-label="Toggle shadow and highlight clipping warning"
                onClick={onToggleClipping}
              >
                <i className="clip-swatch shadow" aria-hidden="true" />
                <i className="clip-swatch highlight" aria-hidden="true" />
                Clipping
              </button>
            )}
            <span>White {percent(bins[255])}</span>
          </div>
        </>
      ) : (
        <p>No visible pixels</p>
      )}
    </details>
  );
}
