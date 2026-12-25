import { useEffect, useRef, useState } from "react";
import { Layers2, Trash2, Upload, X } from "lucide-react";
import {
  composeExportCanvas,
  defaultBrandKit,
  hasBrandContent,
  loadBrandKit,
  saveBrandKit,
  type BrandKitConfig,
  type BrandPosition,
  type BrandScale,
} from "../brand";
import { initialEdit, render } from "../engine";

async function resizeLogoToDataUrl(file: File): Promise<string> {
  if (!["image/png", "image/webp", "image/svg+xml", "image/jpeg"].includes(file.type))
    throw Error("Choose a PNG, WebP, SVG, or JPEG logo image.");
  if (file.size > 5 * 1024 * 1024)
    throw Error("Logo file exceeds 5 MB. Choose a smaller mark.");

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Cannot decode this logo image."));
      el.src = url;
    });
    const rawW = img.naturalWidth || 256;
    const rawH = img.naturalHeight || 256;
    const scale = Math.min(1, 320 / Math.max(rawW, rawH));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(rawW * scale));
    canvas.height = Math.max(1, Math.round(rawH * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas unavailable.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function useLogoImage(dataUrl: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!dataUrl) {
      setImg(null);
      return;
    }
    let alive = true;
    const el = new Image();
    el.onload = () => {
      if (alive) setImg(el);
    };
    el.onerror = () => {
      if (alive) setImg(null);
    };
    el.src = dataUrl;
    return () => {
      alive = false;
    };
  }, [dataUrl]);
  return img;
}

export function BrandKitDialog({
  sampleImage,
  onClose,
  onSaved,
}: {
  sampleImage?: ImageBitmap;
  onClose: () => void;
  onSaved?: (config: BrandKitConfig) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const previewCanvas = useRef<HTMLCanvasElement>(null);
  const [config, setConfig] = useState<BrandKitConfig>(() => loadBrandKit());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const logoImage = useLogoImage(config.logoDataUrl);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  useEffect(() => {
    const target = previewCanvas.current;
    if (!target || !sampleImage) return;
    const base = render(sampleImage, initialEdit(), 520);
    const composed = composeExportCanvas(base, {
      frameStyle:
        config.position === "margin-bottom" ? "polaroid-4x5" : "none",
      matteColor: "linen",
      brand: config,
      logoImage,
    });
    target.width = composed.width;
    target.height = composed.height;
    target.getContext("2d")?.drawImage(composed, 0, 0);
  }, [sampleImage, config, logoImage]);

  function commitSave(next = config) {
    setError("");
    try {
      saveBrandKit(next);
      onSaved?.(next);
      setMessage("Brand Kit saved locally.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save Brand Kit.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog brand-dialog"
      aria-label="Brand Kit"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <Layers2 size={18} aria-hidden="true" />
        <h2>Brand Kit</h2>
        <button aria-label="Close Brand Kit" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="look-columns">
        <section>
          <p className="brand-intro">
            Configure a non-destructive signature or logo watermark for photo
            exports. Originals and project edits stay untouched.
          </p>
          <label>
            Signature or studio text
            <input
              type="text"
              maxLength={60}
              placeholder="Your Studio or @handle"
              value={config.text}
              onChange={(e) => {
                setMessage("");
                setConfig({ ...config, text: e.target.value });
              }}
            />
          </label>
          <div className="brand-logo-row">
            <button
              type="button"
              onClick={() => logoInput.current?.click()}
            >
              <Upload size={15} aria-hidden="true" />{" "}
              {config.logoDataUrl ? "Replace logo" : "Upload logo"}
            </button>
            {config.logoDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setMessage("");
                  setConfig({ ...config, logoDataUrl: "" });
                }}
              >
                <Trash2 size={15} aria-hidden="true" /> Remove logo
              </button>
            )}
            <input
              hidden
              ref={logoInput}
              type="file"
              accept="image/png,image/webp,image/svg+xml,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setError("");
                setMessage("");
                try {
                  const dataUrl = await resizeLogoToDataUrl(f);
                  setConfig((prev) => ({ ...prev, logoDataUrl: dataUrl }));
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Invalid logo file.",
                  );
                }
              }}
            />
          </div>
          <label>
            Placement &amp; stamp style
            <select
              value={config.position}
              onChange={(e) => {
                setMessage("");
                setConfig({
                  ...config,
                  position: e.target.value as BrandPosition,
                });
              }}
            >
              <option value="bottom-right">Corner: Bottom right</option>
              <option value="bottom-left">Corner: Bottom left</option>
              <option value="bottom-center">Photo: Bottom center</option>
              <option value="margin-bottom">
                Frame margin: Bottom caption (Polaroid / Matte)
              </option>
              <option value="top-right">Corner: Top right</option>
              <option value="top-left">Corner: Top left</option>
            </select>
          </label>
          <div className="brand-inline-controls">
            <div>
              <span>Size</span>
              <div className="color-tabs" role="group" aria-label="Watermark size">
                {(["small", "medium", "large"] as BrandScale[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={config.scale === s}
                    onClick={() => {
                      setMessage("");
                      setConfig({ ...config, scale: s });
                    }}
                  >
                    {s[0].toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span>Text tone</span>
              <div className="color-tabs" role="group" aria-label="Watermark tone">
                {(["light", "dark"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={config.tone === t}
                    onClick={() => {
                      setMessage("");
                      setConfig({ ...config, tone: t });
                    }}
                  >
                    {t === "light" ? "Light" : "Dark"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <label>
            Opacity: {config.opacity}%
            <input
              type="range"
              min={15}
              max={100}
              value={config.opacity}
              onChange={(e) => {
                setMessage("");
                setConfig({ ...config, opacity: Number(e.target.value) });
              }}
            />
          </label>
          <label className="brand-check">
            <input
              type="checkbox"
              checked={Boolean(config.showDateStamp)}
              onChange={(e) => {
                setMessage("");
                setConfig({ ...config, showDateStamp: e.target.checked });
              }}
            />
            <span>Append date stamp (YYYY-MM-DD)</span>
          </label>
          <label className="brand-check">
            <input
              type="checkbox"
              checked={config.enabledByDefault}
              onChange={(e) => {
                setMessage("");
                setConfig({ ...config, enabledByDefault: e.target.checked });
              }}
            />
            <span>Apply Brand Kit by default when exporting photos</span>
          </label>
          <div className="look-actions">
            <button
              type="button"
              className="primary button"
              onClick={() => commitSave(config)}
            >
              Save Brand Kit
            </button>
            {hasBrandContent(config) && (
              <button
                type="button"
                onClick={() => {
                  const cleared = { ...defaultBrandKit };
                  setConfig(cleared);
                  commitSave(cleared);
                }}
              >
                Clear Brand Kit
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}
        </section>
        <section>
          <canvas
            ref={previewCanvas}
            className="look-preview"
            aria-label="Brand Kit watermark preview"
          />
          <p>
            {hasBrandContent(config)
              ? "Watermark is composited only on exported files."
              : "Add studio text or upload a PNG/SVG mark to preview."}
          </p>
        </section>
      </div>
    </dialog>
  );
}
