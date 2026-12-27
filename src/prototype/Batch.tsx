import { useStudioDialog } from "./useStudioDialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { androidPhotos, photoAccept, PhotoSources, pickPhoto } from "./PhotoSources";
import { Images, X, Download, Plus } from "lucide-react";
import {
  applyBatch,
  processBatch,
  readPhoto,
  type Photo,
  type Settings,
  type Result,
} from "../batch";
import {
  composeExportCanvas,
  hasBrandContent,
  type BrandKitConfig,
  type FrameStyle,
  type MatteColor,
} from "../brand";
import {
  productFonts,
  cleanPhoto,
  fieldsOf,
  isDetail,
  loadProductTemplates,
  renderProductTemplate,
  useWatermark,
  type ProductFields,
  type ProductTemplate,
} from "../productTemplates";
import { loadBrandKits } from "../brandKits";
import { useLogoImage } from "./BrandKitDialog";
import { formatFilename } from "../fileNaming";
import { decodePhoto, type Project } from "../projects";
import { geometry, outputSize, render, type Edit } from "../engine";
import { parseRecipe } from "../recipes";
import { useLooks, AI_RECIPE_PROMPT } from "./Looks";
import "./batch.css";

function BatchPreview({
  product,
  longEdge,
  photo,
  settings,
  frameStyle,
  matteColor,
  brand,
  logoImage,
}: {
  longEdge: number;
  photo: Photo;
  product?: ProductTemplate;
  settings?: Settings;
  frameStyle?: FrameStyle;
  matteColor?: MatteColor;
  brand?: BrandKitConfig | null;
  logoImage?: HTMLImageElement | null;
}) {
  const [before, setBefore] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<{ bitmap: ImageBitmap; edit: Edit }>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let image: ImageBitmap | undefined;
    async function load() {
      const { source, edit } = await readPhoto(photo);
      if (!active) return;
      image = await decodePhoto(source);
      if (active) setData({ bitmap: image, edit });
      else image.close();
    }
    load().catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
      image?.close();
    };
  }, [photo]);
  useEffect(() => {
    const target = canvas.current;
    if (!data || !target) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        if (product) await productFonts();
        if (!alive) return;
        const edit =
          before || !settings ? data.edit : applyBatch(data.edit, settings);
        const rendered = render(data.bitmap, edit, 640);
        if (product && !before) cleanPhoto(rendered, product.cleanup);
        const out =
          product && !before
            ? renderProductTemplate(rendered, product, {
                scale: Math.min(
                  1,
                  640 / Math.max(product.width, product.height),
                ),
                brand,
                logoImage,
              })
            : !before &&
                ((frameStyle && frameStyle !== "none") ||
                  (brand && hasBrandContent(brand)))
              ? composeExportCanvas(rendered, {
                  targetSize: outputSize(geometry(data.bitmap, edit), longEdge),
                  frameStyle: frameStyle ?? "none",
                  matteColor: matteColor ?? "linen",
                  brand: brand ?? null,
                  logoImage: logoImage ?? null,
                })
              : rendered;
        target.width = out.width;
        target.height = out.height;
        target.getContext("2d")?.drawImage(out, 0, 0);
        out.width = 0;
        if (out !== rendered) rendered.width = 0;
      } catch {
        setError("Preview unavailable.");
      }
    }, 70);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    data,
    product,
    settings,
    before,
    longEdge,
    frameStyle,
    matteColor,
    brand,
    logoImage,
  ]);
  if (error) return <p role="alert">{error}</p>;
  return (
    <div className="batch-preview">
      <canvas aria-label="Batch preview" ref={canvas} />
      <div>
        <strong>{photo.name}</strong>
        <button
          disabled={!settings}
          aria-pressed={before}
          onClick={() => setBefore(!before)}
        >
          {before ? "Show after" : "Show before"}
        </button>
      </div>
    </div>
  );
}

export function Batch({
  projects,
  close,
}: {
  projects: Project[];
  close: (saved: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const { list, failed } = useLooks();
  const [photos, setPhotos] = useState<(Photo & { key: number })[]>([]);
  const nextId = useRef(0);
  const [currentKey, setCurrentKey] = useState<number>();
  const [presetQuery, setPresetQuery] = useState("");
  const [preset, setPreset] = useState("");
  const [raw, setRaw] = useState("");
  const [recipe, setRecipe] = useState(false);
  const [merge, setMerge] = useState(true);
  const [strengthDraft, setStrengthDraft] = useState<string>();
  const [intensity, setIntensity] = useState(100);
  const [output, setOutput] = useState("projects");
  const [running, setRunning] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [archive, setArchive] = useState<Blob>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [started, setStarted] = useState(false);
  const [size, setSize] = useState("2048");
  const [frameStyle, setFrameStyle] = useState<FrameStyle>("none");
  const [matteColor, setMatteColor] = useState<MatteColor>("linen");
  const [kits] = useState(loadBrandKits);
  const [kitId, setKitId] = useState("");
  const brandKit =
    kits.find((k) => k.id === kitId) ??
    kits.find((k) => k.isDefault) ??
    kits[0];
  const [templates] = useState(loadProductTemplates);
  const [templateId, setTemplateId] = useState("");
  const product =
    output === "zip" ? templates.find((t) => t.id === templateId) : undefined;
  const [variants, setVariants] = useState<
    Record<number, Partial<ProductFields>>
  >({});
  function variant(key: number) {
    return (
      product && {
        ...product,
        fields: { ...fieldsOf(product), ...variants[key] },
      }
    );
  }
  const [applyBrand, setApplyBrand] = useState(false);
  const [namingTemplate, setNamingTemplate] = useState("");
  const logoImage = useLogoImage(brandKit.logoDataUrl);
  const [dragging, setDragging] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [fileNotice, setFileNotice] = useState("");
  function addFileList(list: FileList | null) {
    if (!list?.length) return;
    const allowed = Array.from(list).filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type),
    );
    setFileNotice(
      allowed.length < list.length
        ? "Unsupported files skipped. Choose JPEG, PNG or WebP photos."
        : "",
    );
    if (!allowed.length) return;
    const files = allowed.map((file) => ({
      file,
      key: nextId.current++,
      name: file.name.replace(/\.[^.]+$/, "").trim() || "Photo",
    }));
    setPhotos((prev) => [...prev, ...files]);
  }
  useStudioDialog(dialog);
  useEffect(() => () => controller.current?.abort(), []);
  const parsed = useMemo(() => {
    if (!recipe || !raw.trim()) return;
    try {
      return parseRecipe(raw);
    } catch (e) {
      return (e as Error).message;
    }
  }, [recipe, raw]);
  const source = recipe
    ? typeof parsed === "object"
      ? parsed
      : undefined
    : list.find((p) => p.id === preset);
  const settings = useMemo(
    () =>
      source
        ? {
            recipe: source,
            merge: recipe && merge,
            intensity: recipe ? 100 : intensity,
          }
        : product && !recipe && !preset
          ? {
              recipe: {
                schemaVersion: 1 as const,
                name: product.name,
                adjustments: {},
              },
              merge: true,
              intensity: 100,
            }
          : undefined,
    [source, recipe, merge, intensity, product, preset],
  );
  const focus = photos.find((p) => p.key === currentKey) ?? photos[0];
  const count = results.filter((r) => !r.error).length;
  function resetPhoto(key: number) {
    setVariants((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }
  const remove = (photo: (typeof photos)[number]) => {
    setPhotos((prev) => prev.filter((p) => p.key !== photo.key));
    resetPhoto(photo.key);
  };
  function toggle(project: Project) {
    const found = photos.find(
      (p) => "project" in p && p.project.id === project.id,
    );
    if (found) remove(found);
    else {
      const key = nextId.current++;
      setPhotos((prev) => [...prev, { name: project.name, project, key }]);
    }
  }
  async function start() {
    if (!settings || !photos.length || running) return;
    const abort = new AbortController();
    controller.current = abort;
    setStarted(true);
    setRunning(true);
    setStopping(false);
    dialog.current?.scrollTo(0, 0);
    try {
      const blob = await processBatch(
        photos,
        settings,
        output === "projects" ? null : Number(size),
        abort.signal,
        (result) => {
          if (!result.error && output === "projects") setSaved(true);
          setResults((prev) => [...prev, result]);
        },
        output === "zip"
          ? {
              frameStyle,
              matteColor,
              products: product
                ? photos.map((p) => variant(p.key)!)
                : undefined,
              brand:
                (product ? useWatermark(product) : applyBrand) &&
                hasBrandContent(brandKit)
                  ? brandKit
                  : null,
              logoImage,
              namingTemplate,
            }
          : undefined,
      );
      setArchive(blob);
    } catch {
      setError("Could not finish this batch. Try fewer photos.");
    } finally {
      setRunning(false);
    }
  }
  function download() {
    if (!archive) return;
    const url = URL.createObjectURL(archive);
    const a = document.createElement("a");
    a.href = url;
    a.download = "BetiStudio.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function retry() {
    // The result order belongs to this completed run. Keep the same queue
    // entries (including keys) even when earlier successes are removed.
    const remaining = photos.filter((_, i) => !results[i] || results[i].error);
    setPhotos(remaining);
    setVariants((previous) =>
      Object.fromEntries(
        remaining
          .filter((p) => previous[p.key])
          .map((p) => [p.key, previous[p.key]]),
      ),
    );
    setResults([]);
    setStarted(false);
    setError("");
    setArchive(undefined);
  }
  return (
    <dialog
      className="looks-dialog batch"
      aria-label="Batch edit"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!running) close(saved);
      }}
    >
      <header>
        <Images size={18} />
        <h2>Batch edit</h2>
        <button
          aria-label="Close batch"
          disabled={running}
          onClick={() => close(saved)}
        >
          <X size={17} />
        </button>
      </header>
      {started ? (
        <section className="batch-report">
          <h3>
            {running
              ? stopping
                ? "Finishing current photo…"
                : "Processing photos…"
              : results.length < photos.length
                ? "Batch stopped"
                : "Batch complete"}
          </h3>
          <progress max={photos.length} value={results.length} />
          <p role="status">
            {results.length} of {photos.length} processed · {count}{" "}
            {output === "projects" ? "saved" : "encoded"} ·{" "}
            {results.length - count} failed
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="look-actions">
            {running ? (
              <button
                disabled={stopping}
                onClick={() => {
                  controller.current?.abort();
                  setStopping(true);
                }}
              >
                Stop after current photo
              </button>
            ) : (
              <>
                {archive && (
                  <button className="button primary" onClick={download}>
                    <Download size={16} /> Download ZIP
                  </button>
                )}
                {count < photos.length && (
                  <button onClick={retry}>Review remaining photos</button>
                )}
                <button
                  className={archive ? "" : "primary"}
                  onClick={() => close(saved)}
                >
                  {saved ? "View projects" : "Done"}
                </button>
              </>
            )}
          </div>
          {archive && (
            <p>Download the ZIP before closing or starting another batch.</p>
          )}
          {results.map((r, i) => (
            <div className="batch-result" key={i}>
              <strong>{r.name}</strong>
              <span role={r.error ? "alert" : undefined}>
                {r.error || (output === "projects" ? "Saved" : "Encoded")}
              </span>
            </div>
          ))}
        </section>
      ) : (
        <>
          <div className="batch-grid">
            <section
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("Files")) {
                  e.preventDefault();
                  setDragging(true);
                }
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFileList(e.dataTransfer.files);
              }}
            >
              <div className="batch-heading">
                <h3>1. Photos ({photos.length})</h3>
                {!androidPhotos && (
                  <button
                    className="button"
                    onClick={() => pickPhoto(input.current, "gallery", true)}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add photos
                  </button>
                )}
              </div>
              {androidPhotos && (
                <PhotoSources pick={(source) => pickPhoto(input.current, source, true)} />
              )}
              {fileNotice && <p role="alert">{fileNotice}</p>}
              <input
                hidden
                ref={input}
                type="file"
                aria-label="Batch files"
                multiple
                accept={photoAccept}
                onChange={(e) => {
                  addFileList(e.target.files);
                  e.target.value = "";
                }}
              />
              {projects.length > 0 && (
                <details>
                  <summary>Choose saved projects</summary>
                  <div className="batch-list">
                    {projects.map((project) => (
                      <label key={project.id}>
                        <input
                          type="checkbox"
                          checked={photos.some(
                            (p) =>
                              "project" in p && p.project.id === project.id,
                          )}
                          onChange={() => toggle(project)}
                        />
                        <img src={project.thumbnail} alt="" />
                        {project.name}
                      </label>
                    ))}
                  </div>
                </details>
              )}
              {!focus ? (
                <button
                  type="button"
                  className={"batch-empty" + (dragging ? " is-dragging" : "")}
                  onClick={() => pickPhoto(input.current, "gallery", true)}
                >
                  <Images size={34} aria-hidden="true" />
                  <strong>Add or drop photos to preview your look</strong>
                  <span>JPEG, PNG or WebP</span>
                </button>
              ) : (
                <>
                  <BatchPreview
                    key={focus.key}
                    product={variant(focus.key)}
                    longEdge={Number(size)}
                    photo={focus}
                    settings={settings}
                    frameStyle={output === "zip" ? frameStyle : "none"}
                    matteColor={matteColor}
                    brand={
                      output === "zip" &&
                      (product ? useWatermark(product) : applyBrand) &&
                      hasBrandContent(brandKit)
                        ? brandKit
                        : null
                    }
                    logoImage={logoImage}
                  />
                  <div className="batch-list">
                    {photos.map((p, i) => (
                      <div key={p.key}>
                        <button
                          aria-pressed={focus === p}
                          onClick={() => setCurrentKey(p.key)}
                        >
                          {i + 1}. {p.name}
                        </button>
                        <button
                          aria-label={"Remove " + p.name}
                          onClick={() => remove(p)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
            <section>
              <h3>2. Apply one look</h3>
              <div className="look-actions">
                <button aria-pressed={!recipe} onClick={() => setRecipe(false)}>
                  Presets
                </button>
                <button aria-pressed={recipe} onClick={() => setRecipe(true)}>
                  Edit Recipe
                </button>
              </div>
              {recipe ? (
                <>
                  <div className="recipe-helper">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(AI_RECIPE_PROMPT);
                          setPromptCopied(true);
                        } catch {
                          setRaw(AI_RECIPE_PROMPT);
                        }
                      }}
                    >
                      {promptCopied ? "AI prompt copied" : "Copy AI prompt"}
                    </button>
                  </div>
                  <label>
                    Paste adjustments or JSON
                    <textarea
                      aria-label="Batch recipe"
                      spellCheck={false}
                      placeholder={
                        "Exposure: +0.30\nContrast: +8\nHighlights: -25"
                      }
                      value={raw}
                      onChange={(e) => setRaw(e.target.value)}
                    />
                  </label>
                  {typeof parsed === "string" ? (
                    <p role="alert">{parsed}</p>
                  ) : (
                    parsed && (
                      <p>
                        {Object.keys(parsed.adjustments).length} adjustments
                        ready
                      </p>
                    )
                  )}
                  <label>
                    Apply mode
                    <select
                      value={merge ? "merge" : "replace"}
                      onChange={(e) => setMerge(e.target.value === "merge")}
                    >
                      <option value="merge">Merge specified values</option>
                      <option value="replace">Replace all adjustments</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <input
                    type="search"
                    aria-label="Filter looks"
                    placeholder="Find by name or category"
                    value={presetQuery}
                    onChange={(e) => setPresetQuery(e.target.value)}
                  />
                  <label>
                    Preset
                    <select
                      value={preset}
                      onChange={(e) => setPreset(e.target.value)}
                    >
                      <option value="">Choose a preset</option>
                      {list
                        .filter(
                          (l) =>
                            l.id === preset ||
                            (l.name + " " + l.category)
                              .toLowerCase()
                              .includes(presetQuery.trim().toLowerCase()),
                        )
                        .map((l) => (
                          <option value={l.id} key={l.id}>
                            {l.favorite ? "★ " : ""}
                            {l.name} · {l.category}
                          </option>
                        ))}
                    </select>
                  </label>
                  {failed && <p role="alert">Local presets unavailable.</p>}
                  <label>
                    Intensity {intensity}%
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={intensity}
                      onChange={(e) => setIntensity(Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Strength (%)
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={strengthDraft ?? intensity}
                      onChange={(e) => {
                        setStrengthDraft(e.target.value);
                        if (e.target.value && e.target.validity.valid)
                          setIntensity(e.target.valueAsNumber);
                      }}
                      onBlur={() => setStrengthDraft(undefined)}
                    />
                  </label>
                  <p>
                    Presets replace light and color settings. Each crop and
                    rotation stays in place.
                  </p>
                </>
              )}
              <h3>3. Choose delivery</h3>
              <label>
                Output
                <select
                  value={output}
                  onChange={(e) => setOutput(e.target.value)}
                >
                  <option value="projects">New editable projects</option>
                  <option value="zip">JPEG files in a ZIP</option>
                </select>
              </label>
              {output === "zip" ? (
                <>
                  <label>
                    Product template
                    <select
                      aria-label="Batch product template"
                      value={templateId}
                      onChange={(e) => {
                        setTemplateId(e.target.value);
                        setKitId(
                          templates.find((t) => t.id === e.target.value)
                            ?.kitId ?? "",
                        );
                        // Only explicit fields are keyed by the queue entry.
                        // Defaults are read from the selected template at use time.
                      }}
                    >
                      <option value="">No template</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.width} x {t.height})
                        </option>
                      ))}
                    </select>
                  </label>
                  {kits.length > 1 && (
                    <label>
                      Brand Kit
                      <select
                        value={brandKit.id}
                        onChange={(e) => setKitId(e.target.value)}
                      >
                        {kits.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {product ? (
                    <>
                      <p>
                        Template size and placement. Leave preset empty to keep
                        source colors.
                      </p>
                      {!isDetail(product) && (
                        <>
                          <p>
                            Field overrides last until you close this batch.
                          </p>
                          <button
                            className="button"
                            type="button"
                            disabled={!Object.keys(variants).length}
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Reset all photo fields to template defaults? This cannot be undone.",
                                )
                              )
                                setVariants({});
                            }}
                          >
                            Reset all batch fields
                          </button>
                        </>
                      )}
                      {isDetail(product) ? (
                        <p>Clean detail. No text or branding.</p>
                      ) : (
                        photos.map((p, i) => (
                          <details key={p.key}>
                            <summary>
                              {i + 1}. {p.name}
                            </summary>
                            {(["brand", "product", "dimensions"] as const).map(
                              (k) => (
                                <label key={k}>
                                  {k}
                                  <input
                                    maxLength={256}
                                    value={variant(p.key)?.fields[k]}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setVariants((prev) => ({
                                        ...prev,
                                        [p.key]: { ...prev[p.key], [k]: value },
                                      }));
                                    }}
                                  />
                                </label>
                              ),
                            )}
                            <button
                              type="button"
                              className="button"
                              disabled={!variants[p.key]}
                              onClick={() => resetPhoto(p.key)}
                            >
                              Reset photo fields
                            </button>
                          </details>
                        ))
                      )}
                    </>
                  ) : (
                    <>
                      <label>
                        Maximum long edge
                        <select
                          value={size}
                          onChange={(e) => setSize(e.target.value)}
                        >
                          {[1080, 2048, 4096].map((n) => (
                            <option key={n} value={n}>
                              {n} px
                            </option>
                          ))}
                          <option value="Infinity">
                            Original (up to 24 MP)
                          </option>
                        </select>
                      </label>
                      <label>
                        Social frame &amp; border
                        <select
                          value={frameStyle}
                          onChange={(e) => {
                            const next = e.target.value as FrameStyle;
                            setFrameStyle(next);
                            if (next === "marketplace-1x1")
                              setMatteColor("white");
                          }}
                        >
                          <option value="none">None (exact photo)</option>
                          <option value="marketplace-1x1">
                            Marketplace 1:1 catalog square
                          </option>
                          <option value="social-4x5">
                            Instagram 4:5 portrait matte
                          </option>
                          <option value="social-1x1">
                            Square 1:1 gallery matte
                          </option>
                          <option value="story-blur-9x16">
                            Story 9:16 blurred backdrop
                          </option>
                          <option value="social-9x16">
                            Story 9:16 solid matte
                          </option>
                          <option value="polaroid-4x5">
                            Polaroid 4:5 card
                          </option>
                          <option value="border-4">Thin border (4%)</option>
                          <option value="border-8">Gallery matte (8%)</option>
                        </select>
                      </label>
                      {frameStyle !== "none" &&
                        frameStyle !== "story-blur-9x16" && (
                          <label>
                            Matte color
                            <select
                              value={matteColor}
                              onChange={(e) =>
                                setMatteColor(e.target.value as MatteColor)
                              }
                            >
                              <option value="white">White</option>
                              <option value="linen">Salt Linen</option>
                              <option value="charcoal">Charcoal</option>
                            </select>
                          </label>
                        )}
                      {hasBrandContent(brandKit) && (
                        <label className="export-brand-toggle">
                          <input
                            type="checkbox"
                            checked={applyBrand}
                            onChange={(e) => setApplyBrand(e.target.checked)}
                          />
                          <span>
                            Apply Brand Kit watermark
                            {brandKit.text.trim()
                              ? ` (${brandKit.text.trim()})`
                              : ""}
                          </span>
                        </label>
                      )}
                    </>
                  )}
                  <label>
                    Smart file naming (optional)
                    <input
                      type="text"
                      placeholder="{index}-{original}-{preset}"
                      value={namingTemplate}
                      onChange={(e) => setNamingTemplate(e.target.value)}
                    />
                  </label>
                  {namingTemplate.trim() && (
                    <p>
                      Example:{" "}
                      {formatFilename(
                        namingTemplate,
                        {
                          original: photos[0]?.name || "photo",
                          project: photos[0]?.name || "photo",
                          index: 0,
                          preset: settings?.recipe.name || "look",
                          width: product?.width ?? (Number(size) || 2048),
                          height: product?.height ?? (Number(size) || 2048),
                          brand: brandKit.text,
                          format: "jpg",
                        },
                        "jpg",
                      )}
                    </p>
                  )}
                  <p>
                    92% quality. Transparency is lost. No projects are saved.
                  </p>
                </>
              ) : (
                <p>
                  Each copy includes its original photo and uses local browser
                  storage.
                </p>
              )}
            </section>
          </div>
          <footer>
            <span>
              {photos.length} photos &middot;{" "}
              {output === "projects"
                ? "Editable copies"
                : product
                  ? product.name + " / JPEG ZIP"
                  : "JPEG ZIP"}
              . Originals stay unchanged.
            </span>
            <button
              className="primary"
              disabled={!settings || !photos.length}
              onClick={start}
            >
              {output === "projects" ? "Save projects" : "Create ZIP"} (
              {photos.length})
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}
