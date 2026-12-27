import { useStudioDialog } from "./useStudioDialog";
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
  defaultBackgroundCleanup,
  type BackgroundCleanupConfig,
} from "../backgroundCleanup";
import { TemplateControls, LayerControls } from "./TemplateControls";
import { exportLogo } from "../brand";
import { loadBrandKits } from "../brandKits";
import { render, type Edit } from "../engine";
import {
  loadProductTemplates,
  cleanPhoto,
  isDetail,
  useWatermark,
  productFonts,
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
  const [before, setBefore] = useState(false);
  const [selected, select] = useState("");
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [textWarning, setTextWarning] = useState("");
  const [brandKits] = useState(loadBrandKits);
  const active = templates.find((t) => t.id === activeId) ?? templates[0];

  const brandKit =
    brandKits.find((k) => k.id === active.kitId) ??
    brandKits.find((k) => k.isDefault) ??
    brandKits[0];
  const palette = brandKit.palette;
  const logoImage = useLogoImage(brandKit.logoDataUrl);

  useStudioDialog(dialog);

  const cleanup = active.cleanup ?? defaultBackgroundCleanup;
  const setCleanup = (cleanup: BackgroundCleanupConfig) =>
    updateActive({ cleanup });
  const layer = active.textLayers.find((l) => l.id === selected);
  function persist(next: ProductTemplate[], id = active.id) {
    try {
      saveProductTemplates(next);
      setTemplates(next);
      setActiveId(id);
      setNotice("Template saved locally.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Template save failed.");
    }
  }
  function add(t: ProductTemplate) {
    const copy = { ...t, id: crypto.randomUUID(), cleanDetail: isDetail(t) };
    select("");
    persist([...templates, copy], copy.id);
  }
  function updateActive(patch: Partial<ProductTemplate>) {
    persist(templates.map((t) => (t === active ? { ...t, ...patch } : t)));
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

  function buildCleanedPhoto(
    maxSide: number,
    preview = false,
  ): HTMLCanvasElement {
    const base = render(bitmap, edit, maxSide);
    if (!(before && preview)) cleanPhoto(base, cleanup);
    return base;
  }

  useEffect(() => {
    const target = canvasRef.current;
    if (!target || !active) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        await productFonts();
        if (!alive) return;
        const photo = buildCleanedPhoto(520, true);
        const scale = Math.min(1, 520 / Math.max(active.width, active.height));
        const composed = renderProductTemplate(photo, active, {
          scale,
          showGuides,
          onTextWarning: setTextWarning,
          brand: brandKit,
          logoImage,
        });
        target.width = composed.width;
        target.height = composed.height;
        target.getContext("2d")?.drawImage(composed, 0, 0);
        photo.width = 0;
        photo.height = 0;
      } catch {
        if (alive) setNotice("Preview unavailable.");
      }
    }, 60);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [bitmap, edit, active, showGuides, cleanup, logoImage, brandKit, before]);

  async function exportTemplateImage() {
    if (!active) return;
    await productFonts();
    const logo = await exportLogo(
      useWatermark(active) ? brandKit : null,
      logoImage,
    );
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
    if (!blob) throw Error("Could not encode template.");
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
      className="looks-dialog brand-dialog product-workspace"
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
              aria-label="Product template"
              onChange={(e) => {
                select("");
                setBefore(false);
                setActiveId(e.target.value);
              }}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.width}×{t.height})
                </option>
              ))}
            </select>
          </label>
          <p className="group-help">
            {isDetail(active)
              ? "Detail: clean composition without captions."
              : active.textLayers.length
                ? "Cover: check the name and dimensions before export."
                : "Composition without text layers."}
          </p>
          <div className="org-toolbar">
            <button
              type="button"
              className="org-chip"
              onClick={() => {
                if (!active) return;
                add({
                  ...structuredClone(active),
                  name: active.name.slice(0, 240) + " Copy",
                });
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
                Product Brand Kit
                <select
                  value={brandKit.id}
                  onChange={(e) => updateActive({ kitId: e.target.value })}
                >
                  {brandKits.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </label>
              <TemplateControls
                t={active}
                update={updateActive}
                palette={palette}
                notice={setNotice}
                save={() => persist(templates)}
                add={add}
                remove={() => {
                  const rest = templates.filter((t) => t !== active);
                  select("");
                  persist(rest, rest[0].id);
                }}
              />
              <h3>Background and placement</h3>
              <p>
                Center aligns the image. Adjust position manually for off-center
                products.
              </p>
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
                  min={20}
                  max={100}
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

              <p>
                Color cleanup can change silver reflections and shadows. Check
                the preview before exporting.
              </p>
              <details className="backup-option">
                <summary>
                  Background cleanup (threshold + center protect)
                </summary>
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
                <div className="org-toolbar">
                  <button
                    className="org-chip"
                    onClick={() => setBefore(!before)}
                  >
                    {before ? "Show after cleanup" : "Show before cleanup"}
                  </button>
                  <button
                    className="org-chip"
                    onClick={() => {
                      setBefore(false);
                      setCleanup(defaultBackgroundCleanup);
                    }}
                  >
                    Reset cleanup
                  </button>
                </div>
                <p>
                  Check metallic reflections, edges and shadows before export.
                  Colors close to the background outside the protected center
                  may change.
                </p>
                {cleanup.enabled && (
                  <>
                    <label>
                      Sample background
                      <input
                        type="color"
                        value={cleanup.sampleHex}
                        onChange={(e) =>
                          setCleanup({ ...cleanup, sampleHex: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Replacement
                      <input
                        type="color"
                        value={cleanup.targetHex}
                        onChange={(e) =>
                          setCleanup({ ...cleanup, targetHex: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Edge softness
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={cleanup.feather}
                        onChange={(e) =>
                          setCleanup({ ...cleanup, feather: +e.target.value })
                        }
                      />
                    </label>
                  </>
                )}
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

              {!isDetail(active) && (
                <>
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
                    <div
                      className="version-row"
                      key={layer.id}
                      style={{ flexDirection: "column", alignItems: "stretch" }}
                    >
                      <LayerControls
                        layer={layer}
                        selected={selected}
                        select={select}
                        t={active}
                        update={updateActive}
                        palette={palette}
                      />
                      <fieldset
                        disabled={layer.locked}
                        style={{ border: 0, padding: 0, minWidth: 0 }}
                      >
                        <div style={{ display: "flex", gap: 6 }}>
                          <textarea
                            maxLength={10000}
                            value={layer.text}
                            aria-label="Overlay text"
                            onChange={(e) =>
                              updateTextLayer(layer.id, {
                                text: e.target.value,
                              })
                            }
                            style={{ flex: 1, minWidth: 0 }}
                          />
                          <input
                            type="color"
                            aria-label="Text color"
                            value={layer.color}
                            onChange={(e) =>
                              updateTextLayer(layer.id, {
                                color: e.target.value,
                              })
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
                          <label style={{ flex: 1, minWidth: 0 }}>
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
                          <label style={{ flex: 1, minWidth: 0 }}>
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
                      </fieldset>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </section>

        <section>
          <div className="export-preview-box">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (layer?.locked) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  left: layer?.xPct ?? active.offsetXPct,
                  top: layer?.yPct ?? active.offsetYPct,
                };
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || layer?.locked) return;
                const box = e.currentTarget.getBoundingClientRect();
                const axis = (n: number) =>
                  Math.min(
                    layer ? 100 : 50,
                    Math.max(layer ? 0 : -50, Math.round(n * 10) / 10),
                  );
                const x = axis(d.left + ((e.clientX - d.x) * 100) / box.width),
                  y = axis(d.top + ((e.clientY - d.y) * 100) / box.height);
                if (layer) updateTextLayer(layer.id, { xPct: x, yPct: y });
                else updateActive({ offsetXPct: x, offsetYPct: y });
              }}
              aria-label="Product template preview"
              style={{
                touchAction: "none",
                cursor: "move",
                maxWidth: "100%",
                height: "auto",
              }}
            />
          </div>
          {layer && (
            <button className="button" onClick={() => select("")}>
              Drag product
            </button>
          )}
          {textWarning && <p role="alert">{textWarning}</p>}
          {notice && <p role="status">{notice}</p>}
          <div className="export-actions">
            <button type="button" className="button" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() =>
                void exportTemplateImage().catch((e) =>
                  setNotice(
                    e instanceof Error ? e.message : "Product export failed.",
                  ),
                )
              }
            >
              <Download size={15} aria-hidden="true" /> Export template JPG
            </button>
          </div>
        </section>
      </div>
    </dialog>
  );
}
