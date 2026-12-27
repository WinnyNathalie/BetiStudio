import { useStudioDialog } from "./useStudioDialog";
import { useEffect, useRef, useState } from "react";
import { Copy, Layers2, Plus, Trash2, Upload, X } from "lucide-react";
import {
  composeExportCanvas,
  defaultBrandKit,
  hasBrandContent,
  type BrandKitConfig,
  type BrandPosition,
  type BrandScale,
} from "../brand";
import {
  createBrandKitProfile,
  duplicateBrandKitProfile,
  loadBrandKits,
  normalizeHex,
  saveBrandKits,
  type BrandKitProfile,
} from "../brandKits";
import { initialEdit, render } from "../engine";

async function resizeLogoToDataUrl(file: File): Promise<string> {
  if (
    !["image/png", "image/webp", "image/svg+xml", "image/jpeg"].includes(
      file.type,
    )
  )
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
  return img?.src === dataUrl ? img : null;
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
  const [kits, setKits] = useState<BrandKitProfile[]>(() => loadBrandKits());
  const [activeId, setActiveId] = useState<string>(
    () => kits.find((k) => k.isDefault)?.id ?? kits[0]?.id ?? "kit-default",
  );
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#243B55");
  const activeKit = kits.find((k) => k.id === activeId) ?? kits[0];
  const config: BrandKitConfig = activeKit ?? defaultBrandKit;
  function setConfig(
    nextOrUpdater: BrandKitConfig | ((prev: BrandKitConfig) => BrandKitConfig),
  ) {
    setKits((prev) =>
      prev.map((k) => {
        if (k.id !== activeKit.id) return k;
        const updated =
          typeof nextOrUpdater === "function"
            ? nextOrUpdater(k)
            : nextOrUpdater;
        return { ...k, ...updated };
      }),
    );
  }
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const logoImage = useLogoImage(config.logoDataUrl);

  useStudioDialog(dialog);

  useEffect(() => {
    const target = previewCanvas.current;
    if (!target || !sampleImage) return;
    const base = render(sampleImage, initialEdit(), 520);
    const composed = composeExportCanvas(base, {
      frameStyle: config.position === "margin-bottom" ? "polaroid-4x5" : "none",
      matteColor: "linen",
      brand: config,
      logoImage,
    });
    target.width = composed.width;
    target.height = composed.height;
    target.getContext("2d")?.drawImage(composed, 0, 0);
  }, [sampleImage, config, logoImage]);

  function commitSave(nextKits = kits) {
    setError("");
    try {
      saveBrandKits(nextKits);
      const currentDefault =
        nextKits.find((k) => k.isDefault) ?? nextKits[0] ?? defaultBrandKit;
      onSaved?.(currentDefault);
      setMessage("Brand Kit saved locally.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save Brand Kit.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog brand-dialog kit-workspace"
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
            Configure reusable brand kits, watermarks, and color palettes for
            exports. Originals and project edits stay untouched.
          </p>
          <h3>Kit and identity</h3>
          <div className="org-toolbar" aria-label="Brand Kit profiles">
            <select
              aria-label="Active Brand Kit"
              value={activeKit.id}
              onChange={(e) => {
                setMessage("");
                setActiveId(e.target.value);
              }}
            >
              {kits.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                  {k.isDefault ? " (Default)" : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="org-chip"
              onClick={() => {
                const name = window.prompt("New Brand Kit name:");
                if (!name?.trim()) return;
                const created = createBrandKitProfile(name);
                setKits((prev) => [...prev, created]);
                setActiveId(created.id);
              }}
            >
              <Plus size={13} aria-hidden="true" /> New
            </button>
            <button
              type="button"
              className="org-chip"
              onClick={() => {
                const dup = duplicateBrandKitProfile(activeKit);
                setKits((prev) => [...prev, dup]);
                setActiveId(dup.id);
              }}
            >
              <Copy size={13} aria-hidden="true" /> Duplicate
            </button>
            <button
              className="org-chip"
              onClick={() => {
                const name = prompt("Brand Kit name", activeKit.name)?.trim();
                if (name)
                  setKits(
                    kits.map((k) =>
                      k === activeKit ? { ...k, name: name.slice(0, 60) } : k,
                    ),
                  );
              }}
            >
              Rename kit
            </button>
            {!activeKit.isDefault && (
              <button
                type="button"
                className="org-chip"
                onClick={() =>
                  setKits((prev) =>
                    prev.map((k) => ({
                      ...k,
                      isDefault: k.id === activeKit.id,
                    })),
                  )
                }
              >
                Set default
              </button>
            )}
            {kits.length > 1 && (
              <button
                type="button"
                className="org-chip"
                onClick={() => {
                  if (!confirm("Delete " + activeKit.name + "?")) return;
                  const remaining = kits.filter((k) => k.id !== activeKit.id);
                  if (activeKit.isDefault)
                    remaining[0] = { ...remaining[0], isDefault: true };
                  setKits(remaining);
                  setActiveId(remaining[0].id);
                }}
              >
                Delete
              </button>
            )}
          </div>
          <h3>Typography and colors</h3>
          <label>
            Watermark weight
            <select
              value={config.fontWeight ?? 600}
              onChange={(e) =>
                setConfig({
                  ...config,
                  fontWeight: +e.target.value as BrandKitConfig["fontWeight"],
                })
              }
            >
              {[500, 600, 700].map((n) => (
                <option key={n} value={n}>{n === 500 ? "Medium" : n === 600 ? "Semibold" : "Bold"} ({n})</option>
              ))}
            </select>
          </label>
          <details className="backup-option" style={{ marginBottom: 10 }}>
            <summary>Brand color palette ({activeKit.palette.length})</summary>
            <div className="org-toolbar" style={{ marginTop: 8 }}>
              {activeKit.palette.map((c) => (
                <span key={c.id}>
                  <button
                    key={c.id}
                    type="button"
                    className="org-chip"
                    title={`Copy ${c.hex}`}
                    onClick={() => {
                      navigator.clipboard?.writeText(c.hex).catch(() => {});
                      setMessage(`Copied ${c.name} (${c.hex})`);
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 99,
                        background: c.hex,
                        border: "1px solid #999",
                      }}
                    />
                    {c.name}
                  </button>
                  <button
                    className="org-chip"
                    aria-label={"Edit " + c.name}
                    onClick={() => {
                      const input = prompt("HEX", c.hex);
                      if (input === null) return;
                      const hex = normalizeHex(input);
                      if (!hex) {
                        setError("Enter a valid HEX color.");
                        return;
                      }
                      setError("");
                      setKits(
                        kits.map((k) =>
                          k === activeKit
                            ? {
                                ...k,
                                palette: k.palette.map((v) =>
                                  v === c ? { ...v, hex } : v,
                                ),
                              }
                            : k,
                        ),
                      );
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="org-chip"
                    aria-label={"Remove " + c.name}
                    onClick={() =>
                      setKits(
                        kits.map((k) =>
                          k === activeKit
                            ? {
                                ...k,
                                palette: k.palette.filter((v) => v !== c),
                              }
                            : k,
                        ),
                      )
                    }
                  >
                    Remove
                  </button>
                </span>
              ))}
            </div>
            <div className="org-toolbar">
              <input
                type="text"
                maxLength={80}
                aria-label="Color name"
                placeholder="Color name"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                style={{ width: 110 }}
              />
              <input
                type="text"
                aria-label="Palette HEX"
                placeholder="#243B55"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                style={{ width: 90 }}
              />
              <button
                type="button"
                className="org-chip"
                onClick={() => {
                  const hex = normalizeHex(newColorHex);
                  if (!hex) {
                    setError("Enter a valid HEX color like #243B55.");
                    return;
                  }
                  setError("");
                  setKits((prev) =>
                    prev.map((k) =>
                      k.id === activeKit.id
                        ? {
                            ...k,
                            palette: [
                              ...k.palette,
                              {
                                id: "col-" + Date.now(),
                                name: newColorName.trim() || hex,
                                hex,
                              },
                            ],
                          }
                        : k,
                    ),
                  );
                  setNewColorName("");
                }}
              >
                Add color
              </button>
            </div>
          </details>
          <h3>Text and logo</h3>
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
            <button type="button" onClick={() => logoInput.current?.click()}>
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
          <h3>Placement and scale</h3>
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
              <div
                className="color-tabs"
                role="group"
                aria-label="Watermark size"
              >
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
              <div
                className="color-tabs"
                role="group"
                aria-label="Watermark tone"
              >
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
          <h3>Date and export defaults</h3>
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
              onClick={() => commitSave(kits)}
            >
              Save Brand Kit
            </button>
            {hasBrandContent(config) && (
              <button
                type="button"
                onClick={() => {
                  const nextKits = kits.map((k) =>
                    k.id === activeKit.id ? { ...k, ...defaultBrandKit } : k,
                  );
                  setKits(nextKits);
                  commitSave(nextKits);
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
          <h3>Watermark preview</h3>
          {config.logoDataUrl && !logoImage && <p>Logo unavailable or loading. If it stays blank, replace the logo before exporting.</p>}
          <canvas
            ref={previewCanvas}
            title="Click preview to sample a palette color"
            onClick={(e) => {
              const c = e.currentTarget,
                box = c.getBoundingClientRect();
              const pixel = c
                .getContext("2d")
                ?.getImageData(
                  Math.floor(((e.clientX - box.left) * c.width) / box.width),
                  Math.floor(((e.clientY - box.top) * c.height) / box.height),
                  1,
                  1,
                ).data;
              if (pixel?.[3]) {
                const hex =
                  "#" +
                  Array.from(pixel.slice(0, 3), (n) =>
                    n.toString(16).padStart(2, "0"),
                  ).join("");
                setNewColorHex(hex);
                setMessage(
                  "Sampled " + hex + ". Add it in Brand color palette.",
                );
              }
            }}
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
