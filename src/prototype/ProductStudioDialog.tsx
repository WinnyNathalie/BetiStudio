import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Download,
  Grid2x2,
  LayoutTemplate,
  Plus,
  Trash2,
  Type,
  X,
} from "lucide-react";
import {
  applyBackgroundCleanup,
  defaultBackgroundCleanup,
  type BackgroundCleanupConfig,
} from "../backgroundCleanup";
import { loadBrandKit, exportLogo } from "../brand";
import { loadBrandKits } from "../brandKits";
import { render, type Edit } from "../engine";
import {
  loadProductTemplates,
  renderProductTemplate,
  saveProductTemplates,
  type ProductTemplate,
  type TextLayer,
} from "../productTemplates";
import { useLogoImage } from "./BrandKitDialog";

export function ProductStudioDialog({
  bitmap,
  edit,
  projectName,
  onClose,
}: {
  bitmap: ImageBitmap;
  edit: Edit;
  projectName: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [templates, setTemplates] = useState<ProductTemplate[]>(() =>
    loadProductTemplates(),
  );
  const [activeId, setActiveId] = useState(() => templates[0]?.id ?? "");
  const [showGuides, setShowGuides] = useState(true);
  const [cleanup, setCleanup] = useState<BackgroundCleanupConfig>({
    ...defaultBackgroundCleanup,
  });
  const [notice, setNotice] = useState("");
  const brandKit = loadBrandKit();
  const brandKits = loadBrandKits();
  const palette = brandKits[0]?.palette ?? [];
  const logoImage = useLogoImage(brandKit.logoDataUrl);

  const active =
    templates.find((t) => t.id === activeId) ?? templates[0];

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  function updateActive(patch: Partial<ProductTemplate>) {
    if (!active) return;
    const next = templates.map((t) =>
      t.id === active.id ? { ...t, ...patch } : t,
    );
    setTemplates(next);
    try {
      saveProductTemplates(next);
    } catch {
      // Ignore quota error during rapid edits.
    }
  }

  function updateTextLayer(id: string, patch: Partial<TextLayer>) {
    if (!active) return;
    updateActive({
      textLayers: active.textLayers.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      ),
    });
  }

  function addTextLayer() {
    if (!active) return;
    const next: TextLayer = {
      id: "txt-" + Date.now(),
      text: "New text",
      xPct: 50,
      yPct: 86,
      fontSizePct: 3.0,
      fontWeight: 600,
      color: palette[2]?.hex ?? "#16263A",
      align: "center",
      letterSpacing: 0,
      lineHeight: 1.2,
      opacity: 100,
      rotation: 0,
    };
    updateActive({ textLayers: [...active.textLayers, next] });
  }

  function buildCleanedPhoto(maxSide: number): HTMLCanvasElement {
    const base = render(bitmap, edit, maxSide);
    if (cleanup.enabled) {
      const ctx = base.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        const img = ctx.getImageData(0, 0, base.width, base.height);
        applyBackgroundCleanup(img.data, base.width, cleanup);
        ctx.putImageData(img, 0, 0);
      }
    }
    return base;
  }

  useEffect(() => {
    const target = canvasRef.current;
    if (!target || !active) return;
    const timer = setTimeout(() => {
      try {
        const photo = buildCleanedPhoto(520);
        const scale = Math.min(1, 520 / Math.max(active.width, active.height));
        const composed = renderProductTemplate(photo, active, {
          scale,
          showGuides,
          brand: brandKit,
          logoImage,
        });
        target.width = composed.width;
        target.height = composed.height;
        target.getContext("2d")?.drawImage(composed, 0, 0);
        photo.width = 0;
        photo.height = 0;
      } catch {
        // Ignore preview error.
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [bitmap, edit, active, showGuides, cleanup, logoImage]);

  async function exportTemplateImage() {
    if (!active) return;
    const logo = await exportLogo(active.includeBrandWatermark ? brandKit : null, logoImage);
    const photo = buildCleanedPhoto(Math.max(active.width, active.height));
    const composed = renderProductTemplate(photo, active, {
      scale: 1,
      showGuides: false,
      brand: brandKit,
      logoImage: logo,
    });
    const blob = await new Promise<Blob | null>((r) =>
      composed.toBlob(r, "image/jpeg", 0.94),
    );
    photo.width = 0;
    photo.height = 0;
    composed.width = 0;
    composed.height = 0;
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(projectName.trim() || "product").replace(/[\\/:*?"<>|]/g, "-")}-${active.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setNotice("Exported product template image.");
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog brand-dialog"
      aria-label="Product Template Studio"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <LayoutTemplate size={18} aria-hidden="true" />
        <h2>Product Template Studio</h2>
        <button aria-label="Close Product Template Studio" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="look-columns">
        <section>
          <label>
            Template
            <select
              value={active?.id ?? ""}
              onChange={(e) => setActiveId(e.target.value)}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.width}×{t.height})
                </option>
              ))}
            </select>
          </label>
          <div className="org-toolbar">
            <button
              type="button"
              className="org-chip"
              onClick={() => {
                if (!active) return;
                const copy: ProductTemplate = {
                  ...JSON.parse(JSON.stringify(active)),
                  id: "tpl-" + Date.now(),
                  name: active.name + " Copy",
                };
                const next = [...templates, copy];
                setTemplates(next);
                setActiveId(copy.id);
                saveProductTemplates(next);
              }}
            >
              <Copy size={13} aria-hidden="true" /> Duplicate
            </button>
            <button
              type="button"
              className="org-chip"
              aria-pressed={showGuides}
              onClick={() => setShowGuides((g) => !g)}
            >
              <Grid2x2 size={13} aria-hidden="true" /> Alignment guides
            </button>
          </div>

          {active && (
            <>
              <label>
                Background color
                <div className="org-toolbar">
                  <input
                    type="color"
                    value={active.backgroundColor}
                    onChange={(e) =>
                      updateActive({ backgroundColor: e.target.value })
                    }
                  />
                  {palette.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="org-chip"
                      title={c.name}
                      onClick={() => updateActive({ backgroundColor: c.hex })}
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
                  ))}
                </div>
              </label>

              <label>
                Product scale: {active.productScalePct}%
                <input
                  type="range"
                  min={40}
                  max={120}
                  value={active.productScalePct}
                  onChange={(e) =>
                    updateActive({ productScalePct: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Horizontal offset: {active.offsetXPct}%
                <input
                  type="range"
                  min={-30}
                  max={30}
                  value={active.offsetXPct}
                  onChange={(e) =>
                    updateActive({ offsetXPct: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Vertical offset: {active.offsetYPct}%
                <input
                  type="range"
                  min={-30}
                  max={30}
                  value={active.offsetYPct}
                  onChange={(e) =>
                    updateActive({ offsetYPct: Number(e.target.value) })
                  }
                />
              </label>

              <details className="backup-option">
                <summary>Background cleanup (threshold + center protect)</summary>
                <label className="export-brand-toggle">
                  <input
                    type="checkbox"
                    checked={cleanup.enabled}
                    onChange={(e) =>
                      setCleanup({ ...cleanup, enabled: e.target.checked })
                    }
                  />
                  <span>Clean near-white studio background</span>
                </label>
                {cleanup.enabled && (
                  <>
                    <label>
                      Threshold: {cleanup.threshold}
                      <input
                        type="range"
                        min={5}
                        max={70}
                        value={cleanup.threshold}
                        onChange={(e) =>
                          setCleanup({
                            ...cleanup,
                            threshold: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label>
                      Center product protection: {cleanup.protectCenterPct}%
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={cleanup.protectCenterPct}
                        onChange={(e) =>
                          setCleanup({
                            ...cleanup,
                            protectCenterPct: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </>
                )}
              </details>

              <div className="org-toolbar" style={{ marginTop: 10 }}>
                <strong style={{ fontSize: 12 }}>
                  <Type size={13} aria-hidden="true" /> Text overlays
                </strong>
                <button
                  type="button"
                  className="org-chip"
                  onClick={addTextLayer}
                >
                  <Plus size={13} aria-hidden="true" /> Add text
                </button>
              </div>
              {active.textLayers.map((layer) => (
                <div className="version-row" key={layer.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      type="text"
                      value={layer.text}
                      aria-label="Overlay text"
                      onChange={(e) =>
                        updateTextLayer(layer.id, { text: e.target.value })
                      }
                      style={{ flex: 1 }}
                    />
                    <input
                      type="color"
                      aria-label="Text color"
                      value={layer.color}
                      onChange={(e) =>
                        updateTextLayer(layer.id, { color: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Delete text layer"
                      onClick={() =>
                        updateActive({
                          textLayers: active.textLayers.filter(
                            (l) => l.id !== layer.id,
                          ),
                        })
                      }
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: 8, fontSize: 11 }}>
                    <label style={{ flex: 1 }}>
                      Y: {layer.yPct}%
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={layer.yPct}
                        onChange={(e) =>
                          updateTextLayer(layer.id, {
                            yPct: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label style={{ flex: 1 }}>
                      Size: {layer.fontSizePct}%
                      <input
                        type="range"
                        min={1.5}
                        max={8}
                        step={0.1}
                        value={layer.fontSizePct}
                        onChange={(e) =>
                          updateTextLayer(layer.id, {
                            fontSizePct: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
            </>
          )}
        </section>

        <section>
          <div className="export-preview-box">
            <canvas
              ref={canvasRef}
              aria-label="Product template preview"
              style={{ maxWidth: "100%", height: "auto" }}
            />
          </div>
          {notice && <p role="status">{notice}</p>}
          <div className="export-actions">
            <button type="button" className="button" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => void exportTemplateImage().catch(e => setNotice(e instanceof Error ? e.message : "Product export failed."))}
            >
              <Download size={15} aria-hidden="true" /> Export template JPG
            </button>
          </div>
        </section>
      </div>
    </dialog>
  );
}
