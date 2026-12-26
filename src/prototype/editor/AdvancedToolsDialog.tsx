import { useEffect, useRef, useState } from "react";
import { Sliders, Trash2, Upload, X } from "lucide-react";
import type { Edit } from "../../engine";
import { parseCubeLut } from "../../lut";

export function AdvancedToolsDialog({
  edit,
  begin,
  end,
  onChange,
  onClose,
}: {
  begin: () => void;
  end: () => void;
  edit: Edit;
  onChange: (next: Edit, label: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lutInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  const denoise = edit.denoise ?? { luminance: 0, color: 0, detail: 50 };
  const perspective = edit.perspective ?? {
    vertical: 0,
    horizontal: 0,
    distortion: 0,
  };

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog"
      aria-label="Advanced editing tools"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <Sliders size={18} aria-hidden="true" />
        <h2>Advanced tools (Denoise, Perspective, LUT)</h2>
        <button aria-label="Close advanced tools" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <section className="settings-card">
          <h3>Noise Reduction</h3>
          <label>
            Luminance smoothing: {denoise.luminance}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={0}
              max={100}
              value={denoise.luminance}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    denoise: { ...denoise, luminance: Number(e.target.value) },
                  },
                  "Adjust luminance denoise",
                )
              }
            />
          </label>
          <label>
            Color noise reduction: {denoise.color}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={0}
              max={100}
              value={denoise.color}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    denoise: { ...denoise, color: Number(e.target.value) },
                  },
                  "Adjust color denoise",
                )
              }
            />
          </label>
          <label>
            Detail preservation: {denoise.detail}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={0}
              max={100}
              value={denoise.detail}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    denoise: { ...denoise, detail: Number(e.target.value) },
                  },
                  "Adjust denoise detail",
                )
              }
            />
          </label>
        </section>

        <section className="settings-card">
          <h3>Perspective &amp; Lens Distortion</h3>
          <button
            className="button"
            onClick={() => {
              const next = { ...edit };
              delete next.perspective;
              onChange(next, "Reset perspective");
            }}
          >
            Reset perspective
          </button>
          <label>
            Vertical perspective: {perspective.vertical}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={-50}
              max={50}
              value={perspective.vertical}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    perspective: {
                      ...perspective,
                      vertical: Number(e.target.value),
                    },
                  },
                  "Adjust vertical perspective",
                )
              }
            />
          </label>
          <label>
            Horizontal perspective: {perspective.horizontal}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={-50}
              max={50}
              value={perspective.horizontal}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    perspective: {
                      ...perspective,
                      horizontal: Number(e.target.value),
                    },
                  },
                  "Adjust horizontal perspective",
                )
              }
            />
          </label>
          <label>
            Lens distortion: {perspective.distortion}
            <input
              type="range"
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onKeyDown={begin}
              onKeyUp={end}
              min={-50}
              max={50}
              value={perspective.distortion}
              onChange={(e) =>
                onChange(
                  {
                    ...edit,
                    perspective: {
                      ...perspective,
                      distortion: Number(e.target.value),
                    },
                  },
                  "Adjust lens distortion",
                )
              }
            />
          </label>
        </section>

        <section className="settings-card">
          <h3>3D LUT (.cube)</h3>
          <p>
            Import a local .cube 3D LUT file (up to 65³). Processing stays 100%
            in your browser.
          </p>
          <div className="look-actions">
            <button type="button" onClick={() => lutInput.current?.click()}>
              <Upload size={14} aria-hidden="true" /> Import .cube LUT
            </button>
            {edit.lut && (
              <button
                type="button"
                onClick={() => {
                  const next = { ...edit };
                  delete next.lut;
                  onChange(next, "Remove LUT");
                  setNotice("Removed LUT.");
                }}
              >
                <Trash2 size={14} aria-hidden="true" /> Remove LUT
              </button>
            )}
            <input
              hidden
              ref={lutInput}
              type="file"
              accept=".cube,text/plain"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setError("");
                setNotice("");
                try {
                  if (f.size > 8 * 1024 * 1024)
                    throw Error("LUT file exceeds 8 MB.");
                  const text = await f.text();
                  if (!dialog.current?.open) return;
                  const lut = parseCubeLut(
                    text,
                    f.name.replace(/\.cube$/i, ""),
                  );
                  onChange(
                    {
                      ...edit,
                      lut: { lut, intensity: 100, enabled: true },
                    },
                    `Applied LUT: ${lut.title}`,
                  );
                  setNotice(`Loaded ${lut.title} (${lut.size}³).`);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Invalid .cube file.",
                  );
                }
              }}
            />
          </div>
          {edit.lut && (
            <>
              <label className="export-brand-toggle">
                <input
                  type="checkbox"
                  checked={edit.lut.enabled}
                  onChange={(e) =>
                    onChange(
                      {
                        ...edit,
                        lut: { ...edit.lut!, enabled: e.target.checked },
                      },
                      "Toggle LUT",
                    )
                  }
                />
                <span>
                  Enable {edit.lut.lut.title} ({edit.lut.lut.size}³)
                </span>
              </label>
              <label>
                LUT intensity: {edit.lut.intensity}%
                <input
                  type="range"
                  onPointerDown={begin}
                  onPointerUp={end}
                  onPointerCancel={end}
                  onBlur={end}
                  onKeyDown={begin}
                  onKeyUp={end}
                  min={0}
                  max={100}
                  value={edit.lut.intensity}
                  onChange={(e) =>
                    onChange(
                      {
                        ...edit,
                        lut: {
                          ...edit.lut!,
                          intensity: Number(e.target.value),
                        },
                      },
                      "Adjust LUT intensity",
                    )
                  }
                />
              </label>
            </>
          )}
        </section>

        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
      </div>
    </dialog>
  );
}
