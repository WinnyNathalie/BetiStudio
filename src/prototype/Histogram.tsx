import { useState } from "react";
import type { histogram } from "../histogram";

type HistMode = "Luma" | "RGB" | "R" | "G" | "B";

function buildPath(bins: Uint32Array, peak: number) {
  return Array.from(
    bins,
    (count, i) =>
      "M" + (i + 0.5) + " 60V" + (60 - 59 * Math.sqrt(count / peak)).toFixed(2),
  ).join("");
}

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
  const [mode, setMode] = useState<HistMode>("Luma");
  if (!data) return null;
  const { bins, rBins, gBins, bBins, total } = data;
  const peak = Math.max(1, ...bins);
  const rgbPeak = Math.max(1, ...rBins, ...gBins, ...bBins);
  const lumaPath = buildPath(bins, peak);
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
          <div
            style={{
              display: "flex",
              gap: 4,
              marginBottom: 6,
              justifyContent: "flex-end",
            }}
            role="group"
            aria-label="Histogram channel mode"
          >
            {(["Luma", "RGB", "R", "G", "B"] as HistMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={"org-chip" + (mode === m ? " active" : "")}
                style={{ minHeight: 22, padding: "0 6px", fontSize: 10 }}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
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
            {mode === "RGB" && (
              <>
                <path
                  d={buildPath(rBins, rgbPeak)}
                  stroke="rgba(201,66,66,0.65)"
                  strokeWidth="1"
                />
                <path
                  d={buildPath(gBins, rgbPeak)}
                  stroke="rgba(62,142,86,0.65)"
                  strokeWidth="1"
                />
                <path
                  d={buildPath(bBins, rgbPeak)}
                  stroke="rgba(53,103,168,0.65)"
                  strokeWidth="1"
                />
              </>
            )}
            {mode === "R" && (
              <path
                d={buildPath(rBins, Math.max(1, ...rBins))}
                stroke="#c94242"
                strokeWidth="1.1"
              />
            )}
            {mode === "G" && (
              <path
                d={buildPath(gBins, Math.max(1, ...gBins))}
                stroke="#3e8e56"
                strokeWidth="1.1"
              />
            )}
            {mode === "B" && (
              <path
                d={buildPath(bBins, Math.max(1, ...bBins))}
                stroke="#3567a8"
                strokeWidth="1.1"
              />
            )}
            {mode === "Luma" && (
              <path d={lumaPath} stroke="#3f5f86" strokeWidth="1.1" />
            )}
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
