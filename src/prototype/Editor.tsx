import { BrushPanel, useBrush } from "./Brush";
import { emptyMask } from "../mask";
import { gradingKeys, effectKeys } from "../finishing";
import { AdvancedColor } from "./AdvancedColor";
import { curveKeys, hslKeys } from "../color";
import { downloadBackup } from "../backup";
import { Looks } from "./Looks";
import { Sparkles, ClipboardList } from "lucide-react";
import { useAutosave } from "./useAutosave";
import { thumbnail, type Session } from "../projects";
import { useViewport } from "./useViewport";
import { Histogram } from "./Histogram";
import { histogram } from "../histogram";
import { useEffect, useRef, useState } from "react";
import {
  Brush,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Crop,
  Download,
  Eye,
  FlipHorizontal,
  FlipVertical,
  ImagePlus,
  Maximize,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
  Undo2,
} from "lucide-react";
import {
  geometry,
  outputSize,
  defaultFrame,
  type Frame,
  initialEdit,
  render,
  type Adjustments,
  type Edit,
} from "../engine";

const colorModes = [
  "Basic",
  "HSL",
  "Tone Curve",
  "Grading",
  "Effects",
] as const;
type Tool = "Light" | "Color" | "Crop" | "Brush";
type Adjustment = keyof Adjustments;
const fields: Record<"Light" | "Color", Adjustment[]> = {
  Light: [
    "exposure",
    "brightness",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
  ],
  Color: ["temperature", "tint", "vibrance", "saturation", "sharpening"],
};
const tools = [
  { name: "Light" as Tool, icon: Sun },
  { name: "Color" as Tool, icon: SlidersHorizontal },
  { name: "Crop" as Tool, icon: Crop },
  { name: "Brush" as Tool, icon: Brush },
];
const label = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);
function IconButton({
  label,
  children,
  onClick,
  disabled = false,
  expanded,
}: {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  expanded?: boolean;
}) {
  return (
    <button
      className="icon-btn"
      title={label}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Editor({
  session,
  onBack,
  onImport,
}: {
  session: Session;
  onBack: () => void;
  onImport: () => void;
}) {
  const [mode, setMode] = useState<(typeof colorModes)[number]>("Basic");
  const [library, setLibrary] = useState<"recipe" | "presets" | null>(null);
  const autosave = useAutosave(session);
  const [name, setName] = useState(session.project.name);
  const [tool, setTool] = useState<Tool>("Light"),
    [panel, setPanel] = useState(true),
    [edit, setEdit] = useState<Edit>(session.project.edit),
    [history, setHistory] = useState<Edit[]>([]),
    [redo, setRedo] = useState<Edit[]>([]),
    [tones, setTones] = useState<ReturnType<typeof histogram> | null>(null),
    [compare, setCompare] = useState(false),
    [bitmap, setBitmap] = useState<ImageBitmap | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [exportOpen, setExportOpen] = useState(false),
    [size, setSize] = useState("1080"),
    [format, setFormat] = useState("image/jpeg"),
    [quality, setQuality] = useState(92),
    [filename, setFilename] = useState("betistudio-edited");
  const canvas = useRef<HTMLCanvasElement>(null),
    current = useRef(edit),
    transaction = useRef<Edit | null>(null);
  const viewport = useViewport(canvas);
  const brush = useBrush(canvas, commit, edit);
  const painting =
    tool === "Brush" && panel && !compare && brush.mode !== "Pan";
  const showMask = tool === "Brush" && panel && brush.show && !compare;
  const matrix = brush.matrix;
  const clean = useRef<HTMLCanvasElement | null>(null);
  function update(next: Edit) {
    current.current = next;
    setEdit(next);
    autosave.change({ edit: next });
  }
  function commit(next: Edit) {
    if (JSON.stringify(current.current) === JSON.stringify(next)) return;
    const previous = current.current;
    setHistory((h) => [...h.slice(-49), previous]);
    setRedo([]);
    update(next);
  }
  function begin() {
    if (!transaction.current) transaction.current = current.current;
  }
  function end() {
    const start = transaction.current;
    transaction.current = null;
    if (start && JSON.stringify(start) !== JSON.stringify(current.current)) {
      setHistory((h) => [...h.slice(-49), start]);
      setRedo([]);
    }
  }
  function setValue(key: Adjustment, value: number) {
    update({
      ...current.current,
      adjustments: { ...current.current.adjustments, [key]: value },
    });
  }
  function resetValue(key: Adjustment) {
    commit({
      ...current.current,
      adjustments: { ...current.current.adjustments, [key]: 0 },
    });
  }
  function undo() {
    if (!history.length) return;
    const previous = current.current;
    setRedo((f) => [previous, ...f]);
    update(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  }
  function forward() {
    if (!redo.length) return;
    const previous = current.current;
    setHistory((h) => [...h, previous]);
    update(redo[0]);
    setRedo((f) => f.slice(1));
  }
  useEffect(() => {
    let alive = true;
    let loaded: ImageBitmap | null = null;
    setError("");
    createImageBitmap(session.source, { imageOrientation: "from-image" })
      .then((b) => {
        loaded = b;
        if (!alive) {
          b.close();
          return;
        }
        if (b.width * b.height > 80000000) {
          b.close();
          loaded = null;
          throw Error(
            "Photo is too large. Please choose one under 80 megapixels.",
          );
        }
        setBitmap(b);
      })
      .catch(() => {
        if (alive)
          setError(
            "Could not open this photo. It may be damaged, unsupported, or too large.",
          );
      });
    return () => {
      alive = false;
      loaded?.close();
    };
  }, [session]);
  useEffect(() => {
    if (!bitmap || !canvas.current) return;
    const id = requestAnimationFrame(() => {
      try {
        let overlay: HTMLCanvasElement | undefined;
        const out = render(
          bitmap,
          edit,
          1200,
          compare,
          false,
          (pixels) => setTones(histogram(pixels)),
          (transform, layer) => {
            matrix.current = transform;
            overlay = layer;
          },
        );
        clean.current = out;
        const target = canvas.current;
        if (!target) return;
        target.width = out.width;
        target.height = out.height;
        const ctx = target.getContext("2d")!;
        ctx.drawImage(out, 0, 0);
        if (showMask && overlay) {
          ctx.globalAlpha = 0.5;
          ctx.drawImage(overlay, 0, 0);
          ctx.globalAlpha = 1;
        }
      } catch {
        setError("Could not render the photo. Try a smaller image.");
      }
    });
    return () => cancelAnimationFrame(id);
  }, [bitmap, edit, compare, showMask, matrix]);

  useEffect(() => {
    if (!bitmap || compare || edit === session.project.edit) return;
    const timer = setTimeout(() => {
      if (clean.current && current.current === edit)
        autosave.change({ thumbnail: thumbnail(clean.current) });
    }, 450);
    return () => clearTimeout(timer);
  }, [edit, bitmap, compare, session]);
  const [longEdge, setLongEdge] = useState(1350);
  const crop = bitmap ? geometry(bitmap, edit) : null;
  const limit =
    size === "original"
      ? Infinity
      : size === "custom"
        ? longEdge
        : Number(size);
  const output = crop ? outputSize(crop, limit, size === "custom") : null;
  const invalid =
    !output ||
    !Number.isInteger(output.width) ||
    !Number.isInteger(output.height) ||
    output.width * output.height > 24000000 ||
    Math.max(output.width, output.height) > 10000 ||
    (size === "custom" && (!Number.isInteger(longEdge) || longEdge < 1));
  function frameControl(
    field: keyof Frame,
    title: string,
    min = 0,
    max = 100,
    step = 1,
  ) {
    const value = edit.frame[field];
    return (
      <div className="adjust">
        <div className="adjust-head">
          <label htmlFor={field}>{title}</label>
          <div>
            <input
              type="number"
              aria-label={title + " value"}
              key={value}
              defaultValue={value}
              min={min}
              max={max}
              step={step}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const n = e.target.valueAsNumber;
                if (!Number.isFinite(n) || n < min || n > max) {
                  e.target.value = String(value);
                  return;
                }
                commit({
                  ...current.current,
                  frame: { ...current.current.frame, [field]: n },
                });
              }}
            />
            <button
              className="mini-reset"
              aria-label={"Reset " + title}
              onClick={() =>
                commit({
                  ...current.current,
                  frame: {
                    ...current.current.frame,
                    [field]: defaultFrame[field],
                  },
                })
              }
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
        <input
          id={field}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={begin}
          onPointerUp={end}
          onPointerCancel={end}
          onKeyDown={begin}
          onKeyUp={end}
          onBlur={end}
          onChange={(e) =>
            update({
              ...current.current,
              frame: {
                ...current.current.frame,
                [field]: e.target.valueAsNumber,
              },
            })
          }
        />
      </div>
    );
  }
  async function backup() {
    setBusy(true);
    setError("");
    try {
      await downloadBackup(session.source, autosave.name(), current.current);
      setExportOpen(false);
    } catch {
      setError("Could not create a project backup. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function exportPhoto() {
    if (!bitmap || invalid) return;
    setBusy(true);
    setError("");
    await new Promise((r) => setTimeout(r, 50));
    try {
      const out = render(bitmap, edit, limit, false, size === "custom");
      const blob = await new Promise<Blob | null>((r) =>
        out.toBlob(r, format, quality / 100),
      );
      if (!blob || blob.type !== format)
        throw Error("This browser cannot export the selected format.");
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `${filename.trim().replace(/[\\/:*?"<>|]/g, "-") || "betistudio"}.${format === "image/jpeg" ? "jpg" : format === "image/png" ? "png" : "webp"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportOpen(false);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Export failed. Try a smaller image.",
      );
    } finally {
      setBusy(false);
    }
  }
  const lookTools = (
    <>
      <button disabled={!bitmap} onClick={() => setLibrary("presets")}>
        <Sparkles size={19} />
        <span>Presets</span>
      </button>
      <button
        aria-label="Edit Recipe"
        disabled={!bitmap}
        onClick={() => setLibrary("recipe")}
      >
        <ClipboardList size={19} />
        <span>Recipe</span>
      </button>
    </>
  );
  function categoryReset() {
    if (tool === "Brush") {
      if (current.current.mask)
        commit({
          ...current.current,
          mask: { ...emptyMask, strokes: current.current.mask.strokes },
        });
      return;
    }
    if (tool === "Crop") {
      commit({
        ...current.current,
        frame: { ...defaultFrame },
        ratio: "original",
        rotation: 0,
        flipX: false,
        flipY: false,
      });
      return;
    }
    resetFields(
      tool === "Light" || mode === "Basic"
        ? fields[tool]
        : [
            ...{
              HSL: hslKeys,
              "Tone Curve": curveKeys,
              Grading: gradingKeys,
              Effects: effectKeys,
            }[mode],
          ],
    );
  }
  function resetFields(keys: Adjustment[]) {
    const changes = Object.fromEntries(keys.map((k) => [k, 0]));
    commit({
      ...current.current,
      adjustments: { ...current.current.adjustments, ...changes },
    });
  }
  return (
    <div className="editor-shell">
      {autosave.error && (
        <div className="storage-warning" role="alert">
          {autosave.error}
          <button onClick={() => void autosave.flush()}>Retry</button>
        </div>
      )}
      <header className="editor-bar">
        <div className="editor-bar-left">
          <IconButton
            label="Back to Home"
            onClick={() => void autosave.leave(onBack)}
          >
            <ArrowLeft size={19} />
          </IconButton>
          <div className="editor-name">
            <input
              aria-label="Project name"
              maxLength={100}
              value={name}
              onChange={(e) => {
                const n = e.target.value;
                setName(n);
                if (n.trim()) autosave.change({ name: n.trim() });
              }}
              onBlur={() => setName(name.trim() || autosave.name())}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
            <span aria-live="polite">{autosave.status}</span>
          </div>
        </div>
        <div className="editor-bar-center">
          <IconButton label="Undo" disabled={!history.length} onClick={undo}>
            <Undo2 size={18} />
          </IconButton>
          <IconButton label="Redo" disabled={!redo.length} onClick={forward}>
            <Redo2 size={18} />
          </IconButton>
          <span className="divider" />
          <button
            className={"button compare " + (compare ? "pressed" : "")}
            onClick={() => setCompare(!compare)}
            aria-label={compare ? "Show edited photo" : "Show original photo"}
            aria-pressed={compare}
          >
            <Eye size={17} />
            <span>{compare ? "Original" : "Compare"}</span>
          </button>
        </div>
        <div className="editor-bar-right">
          <button
            className="button import-again"
            onClick={() => void autosave.leave(onImport)}
          >
            <ImagePlus size={16} />
            <span>Import</span>
          </button>
          <button
            className="button primary export"
            disabled={!bitmap}
            onClick={() => setExportOpen(true)}
            aria-label="Export photo"
          >
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </header>
      {error && (
        <div className="editor-error" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}
      <div className="workspace">
        <nav className="tool-rail" aria-label="Editing tools">
          {tools.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={tool === name ? "active" : ""}
              onClick={() => {
                setTool(name);
                setPanel(true);
              }}
            >
              <Icon size={20} />
              <span>{name}</span>
            </button>
          ))}
          {lookTools}
        </nav>
        <section className="stage-column">
          <div className="stage-top">
            <span>
              {session.project.sample ? "SAMPLE PHOTO" : "LOCAL PHOTO"}
            </span>
            <span>
              {crop &&
                Math.round(crop.width) +
                  " × " +
                  Math.round(crop.height) +
                  " px"}
            </span>
          </div>
          <div
            className="stage"
            tabIndex={0}
            role="group"
            aria-label="Photo viewport"
            data-zoomed={viewport.zoom > 100}
            data-painting={painting}
            {...viewport.events}
            {...(painting ? brush.events : {})}
          >
            <canvas
              ref={canvas}
              aria-label="Edited photo preview"
              style={viewport.style}
            />
            {compare && <span className="original-badge">Original color</span>}
            {!bitmap && !error && <span>Loading photo…</span>}
          </div>
          <div className="stage-bottom">
            <span>Preview</span>
            <div className="zoom">
              <IconButton label="Zoom out" onClick={() => viewport.step(-0.25)}>
                <Minus size={15} />
              </IconButton>
              <span>{viewport.zoom}%</span>
              <IconButton label="Zoom in" onClick={() => viewport.step(0.25)}>
                <Plus size={15} />
              </IconButton>
              <IconButton label="Fit photo" onClick={viewport.reset}>
                <Maximize size={15} />
              </IconButton>
            </div>
            <span>{autosave.status}</span>
          </div>
        </section>
        <aside className="inspector">
          <div className="inspector-title">
            <div>
              <span>ADJUST</span>
              <h2>{tool}</h2>
            </div>
            <div>
              <button className="reset-link" onClick={categoryReset}>
                Reset
              </button>
              <IconButton
                label={panel ? "Collapse panel" : "Expand panel"}
                expanded={panel}
                onClick={() => setPanel(!panel)}
              >
                {panel ? <ChevronDown size={17} /> : <ChevronUp size={17} />}
              </IconButton>
            </div>
          </div>
          {panel && (
            <div key={tool} className="inspector-body">
              <Histogram data={tones} />
              {tool === "Color" && (
                <div className="color-tabs modes">
                  {colorModes.map((tab) => (
                    <button
                      key={tab}
                      aria-pressed={tab === mode}
                      onClick={() => setMode(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              )}
              {tool === "Brush" ? (
                <BrushPanel
                  controls={brush.controls}
                  begin={begin}
                  end={end}
                  change={(mask) => update({ ...current.current, mask })}
                  clear={() =>
                    commit({
                      ...current.current,
                      mask: {
                        ...(current.current.mask ?? emptyMask),
                        strokes: [],
                      },
                    })
                  }
                />
              ) : tool === "Crop" ? (
                <div className="crop-preview">
                  <h3>Aspect ratio</h3>
                  <div className="ratios">
                    {[
                      "original",
                      "free",
                      "1:1",
                      "4:5",
                      "3:4",
                      "4:3",
                      "3:2",
                      "2:3",
                      "9:16",
                      "16:9",
                    ].map((r) => (
                      <button
                        key={r}
                        className={edit.ratio === r ? "on" : ""}
                        onClick={() =>
                          commit({
                            ...current.current,
                            ratio: r,
                            frame: { ...defaultFrame, angle: edit.frame.angle },
                          })
                        }
                      >
                        {label(r)}
                      </button>
                    ))}
                  </div>
                  <div className="framing">
                    {frameControl("angle", "Straighten (deg)", -45, 45, 0.1)}
                    {frameControl(
                      "width",
                      edit.ratio === "free" ? "Width (%)" : "Frame size (%)",
                      5,
                    )}
                    {edit.ratio === "free" &&
                      frameControl("height", "Height (%)", 5)}
                    {bitmap &&
                      crop &&
                      crop.width + 0.01 <
                        geometry(bitmap, {
                          ...edit,
                          ratio: "original",
                          frame: { ...defaultFrame, angle: edit.frame.angle },
                        }).width &&
                      frameControl("x", "Horizontal position")}
                    {bitmap &&
                      crop &&
                      crop.height + 0.01 <
                        geometry(bitmap, {
                          ...edit,
                          ratio: "original",
                          frame: { ...defaultFrame, angle: edit.frame.angle },
                        }).height &&
                      frameControl("y", "Vertical position")}
                  </div>
                  <div className="geometry">
                    <button
                      onClick={() =>
                        commit({
                          ...current.current,
                          rotation: (current.current.rotation + 270) % 360,
                        })
                      }
                    >
                      <RotateCcw size={17} /> Left
                    </button>
                    <button
                      onClick={() =>
                        commit({
                          ...current.current,
                          rotation: (current.current.rotation + 90) % 360,
                        })
                      }
                    >
                      <RotateCw size={17} /> Right
                    </button>
                    <button
                      onClick={() =>
                        commit({
                          ...current.current,
                          flipX: !current.current.flipX,
                        })
                      }
                    >
                      <FlipHorizontal size={17} /> Horizontal
                    </button>
                    <button
                      onClick={() =>
                        commit({
                          ...current.current,
                          flipY: !current.current.flipY,
                        })
                      }
                    >
                      <FlipVertical size={17} /> Vertical
                    </button>
                  </div>
                </div>
              ) : tool === "Color" && mode !== "Basic" ? (
                <AdvancedColor
                  mode={mode}
                  values={edit.adjustments}
                  begin={begin}
                  end={end}
                  change={setValue}
                  reset={resetFields}
                />
              ) : (
                <div className="adjust-list">
                  {fields[tool].map((key) => (
                    <div className="adjust" key={key}>
                      <div className="adjust-head">
                        <label htmlFor={key}>{label(key)}</label>
                        <div>
                          <input
                            type="number"
                            aria-label={`${label(key)} value`}
                            min={
                              key === "exposure"
                                ? -3
                                : key === "sharpening"
                                  ? 0
                                  : -100
                            }
                            max={key === "exposure" ? 3 : 100}
                            step={key === "exposure" ? 0.05 : 1}
                            value={edit.adjustments[key]}
                            onFocus={begin}
                            onBlur={end}
                            onChange={(e) =>
                              setValue(
                                key,
                                Math.max(
                                  key === "exposure"
                                    ? -3
                                    : key === "sharpening"
                                      ? 0
                                      : -100,
                                  Math.min(
                                    key === "exposure" ? 3 : 100,
                                    Number(e.target.value),
                                  ),
                                ),
                              )
                            }
                          />
                          <button
                            className="mini-reset"
                            aria-label={`Reset ${label(key)}`}
                            onClick={() => resetValue(key)}
                          >
                            <RotateCcw size={13} />
                          </button>
                        </div>
                      </div>
                      <input
                        id={key}
                        type="range"
                        min={
                          key === "exposure"
                            ? -3
                            : key === "sharpening"
                              ? 0
                              : -100
                        }
                        max={key === "exposure" ? 3 : 100}
                        step={key === "exposure" ? 0.05 : 1}
                        value={edit.adjustments[key]}
                        onPointerDown={begin}
                        onPointerUp={end}
                        onPointerCancel={end}
                        onKeyDown={begin}
                        onKeyUp={end}
                        onBlur={end}
                        onChange={(e) => setValue(key, Number(e.target.value))}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="prototype-note">
            <button onClick={() => commit(initialEdit())}>
              Reset all edits
            </button>
          </div>
        </aside>
      </div>
      <nav className="mobile-tools" aria-label="Editing tools">
        {tools.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={tool === name ? "active" : ""}
            onClick={() => {
              setTool(name);
              setPanel(true);
            }}
          >
            <Icon size={19} />
            <span>{name}</span>
          </button>
        ))}
        {lookTools}
      </nav>
      {library && bitmap && (
        <Looks
          image={bitmap}
          edit={edit}
          start={library}
          close={() => setLibrary(null)}
          onApply={(adjustments) => {
            setCompare(false);
            commit({ ...current.current, adjustments });
          }}
        />
      )}
      {exportOpen && (
        <div className="modal-backdrop">
          <div
            className="export-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
          >
            <h2 id="export-title">Export photo</h2>
            <details className="backup-option">
              <summary>Project backup</summary>
              <p>
                Includes your original photo, its metadata and editable
                settings. Restore the .beti file from Home.
              </p>
              <button
                className="button"
                disabled={busy}
                onClick={() => void backup()}
              >
                Download backup
              </button>
            </details>
            <label>
              File name
              <input
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
              />
            </label>
            <label>
              Format
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG</option>
                <option value="image/webp">WebP</option>
              </select>
            </label>
            <label>
              Long edge
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="1080">1080 px</option>
                <option value="2048">2048 px</option>
                <option value="original">Original resolution</option>
                <option value="custom">Custom</option>
              </select>
            </label>
            {size === "custom" && (
              <label>
                Long edge (px)
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={longEdge || ""}
                  onChange={(e) => setLongEdge(Number(e.target.value))}
                />
              </label>
            )}
            {format !== "image/png" && (
              <label>
                Quality: {quality}%
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                />
              </label>
            )}
            <p role="status">
              {invalid
                ? "Choose a whole number from 1 to 10,000 px, up to 24 MP."
                : output && output.width + " × " + output.height + " px"}{" "}
              {crop &&
              size === "custom" &&
              longEdge > Math.max(crop.width, crop.height)
                ? "Enlarged from source."
                : ""}
            </p>
            <div>
              <button
                className="button"
                onClick={() => setExportOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="button primary"
                onClick={() => void exportPhoto()}
                disabled={busy || invalid}
              >
                {busy ? "Exporting…" : "Download"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
