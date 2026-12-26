import { exportPlan } from "../exportPlan";
import { BrushPanel, useBrush } from "./Brush";

import { gradingKeys, effectKeys } from "../finishing";
import { AdvancedColor } from "./AdvancedColor";
import { curveKeys, hslKeys } from "../color";
import { downloadBackup } from "../backup";
import { Looks } from "./Looks";
import { HelpDialog } from "./HelpDialog";
import { useLogoImage } from "./BrandKitDialog";
import { analyzeBitmapAutoTone } from "../autotone";
import { sampleBitmapNeutral } from "../whitebalance";
import {
  composeExportCanvas,
  hasBrandContent,
  loadBrandKit,
  type FrameStyle,
  type MatteColor,
} from "../brand";
import {
  loadCopiedAdjustments,
  loadPrefs,
  saveCopiedAdjustments,
  stageBackgrounds,
} from "../prefs";
import {
  Sparkles,
  ClipboardList,
  Columns2,
  Copy,
  ClipboardPaste,
  Pipette,
  WandSparkles,
  CircleHelp,
  Share2,
} from "lucide-react";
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
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
    "brightness",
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
    [clipping, setClipping] = useState(false),
    [compare, setCompare] = useState(false),
    [splitOpen, setSplitOpen] = useState(false),
    [splitPos, setSplitPos] = useState(50),
    [pickingWb, setPickingWb] = useState(false),
    [wbNotice, setWbNotice] = useState(""),
    [toast, setToast] = useState(""),
    [canPaste, setCanPaste] = useState(() => Boolean(loadCopiedAdjustments())),
    [prefs] = useState(() => loadPrefs()),
    [brandKit, setBrandKit] = useState(() => loadBrandKit()),
    [applyBrand, setApplyBrand] = useState(() => {
      const b = loadBrandKit();
      return b.enabledByDefault && hasBrandContent(b);
    }),
    [frameStyle, setFrameStyle] = useState<FrameStyle>("none"),
    [matteColor, setMatteColor] = useState<MatteColor>("linen"),
    [estimatedBytes, setEstimatedBytes] = useState<number | null>(null),
    [exportPreviewUrl, setExportPreviewUrl] = useState(""),
    [helpOpen, setHelpOpen] = useState(false),
    [canShareFiles] = useState(() => {
      try {
        return (
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({
            files: [new File([new Uint8Array(1)], "t.jpg", { type: "image/jpeg" })],
          })
        );
      } catch {
        return false;
      }
    }),
    [peek, setPeek] = useState(false),
    [spacePan, setSpacePan] = useState(false),
    [bitmap, setBitmap] = useState<ImageBitmap | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [exportOpen, setExportOpen] = useState(false),
    [size, setSize] = useState("1080"),
    [format, setFormat] = useState<string>(() => loadPrefs().exportFormat),
    [quality, setQuality] = useState<number>(() => loadPrefs().exportQuality),
    [filename, setFilename] = useState(
      () => (session.project.name.trim() || "betistudio") + "-edited",
    ),
    [customFilename, setCustomFilename] = useState(false),
    [canvasBox, setCanvasBox] = useState<{
      left: number;
      top: number;
      width: number;
      height: number;
    } | null>(null),
    [brushCursor, setBrushCursor] = useState<{
      x: number;
      y: number;
      diameter: number;
    } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    exportDialog = useRef<HTMLDialogElement>(null),
    splitDrag = useRef<number | null>(null),
    cropDrag = useRef<{
      id: number;
      x: number;
      y: number;
      fx: number;
      fy: number;
    } | null>(null),
    cornerDrag = useRef<{
      id: number;
      dirX: -1 | 1;
      dirY: -1 | 1;
      startX: number;
      startY: number;
      startW: number;
      startH: number;
      boxW: number;
      boxH: number;
    } | null>(null),
    current = useRef(edit),
    transaction = useRef<Edit | null>(null);
  const logoImage = useLogoImage(brandKit.logoDataUrl);
  const viewport = useViewport(canvas);
  const brush = useBrush(canvas, commit, edit);
  const showingOriginal = compare || peek;
  const painting =
    tool === "Brush" &&
    panel &&
    !showingOriginal &&
    !splitOpen &&
    !pickingWb &&
    !spacePan &&
    brush.mode !== "Pan";
  const showMask =
    tool === "Brush" && panel && brush.show && !showingOriginal && !splitOpen;
  const selected = showMask ? brush.index : -1;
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
          showingOriginal,
          false,
          (pixels) => setTones(histogram(pixels)),
          (transform, layer) => {
            matrix.current = transform;
            overlay = layer;
          },
          selected,
        );
        clean.current = out;
        const target = canvas.current;
        if (!target) return;
        target.width = out.width;
        target.height = out.height;
        const ctx = target.getContext("2d")!;
        ctx.drawImage(out, 0, 0);
        if (splitOpen && !showingOriginal) {
          const orig = render(bitmap, edit, 1200, true);
          const splitX = Math.round((out.width * splitPos) / 100);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, out.height);
          ctx.clip();
          ctx.drawImage(orig, 0, 0);
          ctx.restore();
        }
        if (clipping && !showingOriginal) {
          const img = ctx.getImageData(0, 0, target.width, target.height);
          const d = img.data;
          let dirty = false;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 16) continue;
            const luma = Math.round(
              0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2],
            );
            if (luma <= 1) {
              d[i] = 37;
              d[i + 1] = 99;
              d[i + 2] = 235;
              dirty = true;
            } else if (luma >= 254) {
              d[i] = 225;
              d[i + 1] = 29;
              d[i + 2] = 72;
              dirty = true;
            }
          }
          if (dirty) ctx.putImageData(img, 0, 0);
        }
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
  }, [
    bitmap,
    edit,
    showingOriginal,
    showMask,
    matrix,
    selected,
    splitOpen,
    splitPos,
    clipping,
  ]);

  function copyEdits() {
    const payload = saveCopiedAdjustments(current.current.adjustments);
    setCanPaste(true);
    navigator.clipboard?.writeText(payload).catch(() => {});
    setToast("Edits copied");
  }
  function pasteEdits() {
    const copied = loadCopiedAdjustments();
    if (!copied) return;
    commit({ ...current.current, adjustments: copied });
    setToast("Edits pasted");
  }
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const onStorage = () => setCanPaste(Boolean(loadCopiedAdjustments()));
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!exportOpen) return;
    const freshBrand = loadBrandKit();
    setBrandKit(freshBrand);
    const dialog = exportDialog.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [exportOpen]);

  useEffect(() => {
    const el = canvas.current;
    const stage = el?.parentElement;
    if (!el || !stage || !bitmap) {
      setCanvasBox(null);
      return;
    }
    function measure() {
      if (!el || !stage) return;
      const c = el.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      if (!c.width || !c.height) return;
      setCanvasBox({
        left: c.left - s.left,
        top: c.top - s.top,
        width: c.width,
        height: c.height,
      });
    }
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    obs.observe(stage);
    return () => obs.disconnect();
  }, [bitmap, edit.ratio, edit.rotation, edit.frame.width, edit.frame.height, viewport.style.transform, panel]);

  useEffect(() => {
    if (!splitOpen || !canvasBox) return;
    const stageEl = canvas.current?.parentElement;
    if (!stageEl) return;
    const stageWidth = stageEl.clientWidth;
    if (!stageWidth || !canvasBox.width) return;
    const visLeft = Math.max(0, canvasBox.left);
    const visRight = Math.min(stageWidth, canvasBox.left + canvasBox.width);
    if (visRight - visLeft < 24) return;
    const minPct = Math.max(
      5,
      ((visLeft - canvasBox.left) / canvasBox.width) * 100 + 3,
    );
    const maxPct = Math.min(
      95,
      ((visRight - canvasBox.left) / canvasBox.width) * 100 - 3,
    );
    if (minPct < maxPct) {
      setSplitPos((prev) =>
        prev < minPct ? minPct : prev > maxPct ? maxPct : prev,
      );
    }
  }, [splitOpen, canvasBox]);

  useEffect(() => {
    function isTextEntry(target: EventTarget | null) {
      if (!(target instanceof HTMLElement)) return false;
      if (target.isContentEditable) return true;
      if (target.tagName === "TEXTAREA" || target.tagName === "SELECT")
        return true;
      if (target.tagName === "INPUT") {
        const type = (target as HTMLInputElement).type;
        return type !== "range" && type !== "checkbox";
      }
      return false;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && pickingWb) {
        setPickingWb(false);
        return;
      }
      if (exportOpen || library || helpOpen || isTextEntry(e.target)) return;
      if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        copyEdits();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        pasteEdits();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) forward();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        forward();
        return;
      }
      if (e.key === "\\" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!e.repeat) setPeek(true);
        return;
      }
      if (
        e.code === "Space" &&
        tool === "Brush" &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        if (!e.repeat) setSpacePan(true);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.key === "\\") setPeek(false);
      if (e.code === "Space") setSpacePan(false);
    }
    function onBlur() {
      setPeek(false);
      setSpacePan(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  });

  useEffect(() => {
    if (!bitmap || showingOriginal || edit === session.project.edit) return;
    const timer = setTimeout(() => {
      if (clean.current && current.current === edit)
        autosave.change({ thumbnail: thumbnail(clean.current) });
    }, 450);
    return () => clearTimeout(timer);
  }, [edit, bitmap, showingOriginal, session]);
  const [longEdge, setLongEdge] = useState(1350);
  const crop = bitmap ? geometry(bitmap, edit) : null;
  const uncropped = bitmap
    ? geometry(bitmap, {
        ...edit,
        ratio: "original",
        frame: { ...defaultFrame, angle: edit.frame.angle },
      })
    : null;
  const slackX = crop && uncropped ? Math.max(0, uncropped.width - crop.width) : 0;
  const slackY = crop && uncropped ? Math.max(0, uncropped.height - crop.height) : 0;
  const canReframe =
    tool === "Crop" &&
    !showingOriginal &&
    !splitOpen &&
    !pickingWb &&
    viewport.zoom === 100 &&
    (slackX > 0.5 || slackY > 0.5);
  const { limit, baseOutput, output, invalid } = exportPlan(
    crop, size, longEdge, frameStyle,
  );

  useEffect(() => {
    if (!exportOpen || !bitmap) {
      setEstimatedBytes(null);
      setExportPreviewUrl("");
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      try {
        const thumbBase = render(bitmap, edit, 420);
        const thumbComposed = composeExportCanvas(thumbBase, {
          targetSize: !invalid && baseOutput ? baseOutput : undefined,
          frameStyle,
          matteColor,
          brand: applyBrand && hasBrandContent(brandKit) ? brandKit : null,
          logoImage,
        });
        if (alive) {
          setExportPreviewUrl(thumbComposed.toDataURL("image/webp", 0.85));
        }
        if (invalid || !output || Math.max(output.width, output.height) > 2500) {
          if (alive) setEstimatedBytes(null);
          return;
        }
        const rendered = render(bitmap, edit, limit, false, size === "custom");
        const composed = composeExportCanvas(rendered, {
          frameStyle,
          matteColor,
          brand: applyBrand && hasBrandContent(brandKit) ? brandKit : null,
          logoImage,
        });
        composed.toBlob(
          (b) => {
            if (alive) setEstimatedBytes(b ? b.size : null);
          },
          format,
          quality / 100,
        );
      } catch {
        if (alive) setEstimatedBytes(null);
      }
    }, 120);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    exportOpen,
    bitmap,
    edit,
    limit,
    size,
    frameStyle,
    matteColor,
    applyBrand,
    brandKit,
    logoImage,
    format,
    quality,
    invalid,
    baseOutput?.width,
    baseOutput?.height,
    output?.width,
    output?.height,
  ]);
  function frameControl(
    field: keyof Frame,
    title: string,
    min = 0,
    max = 100,
    step = 1,
  ) {
    const value = edit.frame[field];
    const modified = value !== defaultFrame[field];
    const resetField = () =>
      commit({
        ...current.current,
        frame: {
          ...current.current.frame,
          [field]: defaultFrame[field],
        },
      });
    return (
      <div className="adjust" data-modified={modified || undefined}>
        <div className="adjust-head">
          <label htmlFor={field} onDoubleClick={resetField}>
            {title}
          </label>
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
              onClick={resetField}
            >
              <RotateCcw size={13} aria-hidden="true" />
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
          onDoubleClick={resetField}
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
  function applyAutoTone() {
    if (!bitmap) return;
    const suggestion = analyzeBitmapAutoTone(bitmap);
    commit({
      ...current.current,
      adjustments: {
        ...current.current.adjustments,
        ...suggestion,
      },
    });
    setToast("Auto tone applied");
  }
  async function buildExportBlob() {
    if (!bitmap || invalid) return null;
    const rendered = render(bitmap, edit, limit, false, size === "custom");
    const out = composeExportCanvas(rendered, {
      frameStyle,
      matteColor,
      brand: applyBrand && hasBrandContent(brandKit) ? brandKit : null,
      logoImage,
    });
    const blob = await new Promise<Blob | null>((r) =>
      out.toBlob(r, format, quality / 100),
    );
    if (!blob || blob.type !== format)
      throw Error("This browser cannot export the selected format.");
    const ext =
      format === "image/jpeg" ? "jpg" : format === "image/png" ? "png" : "webp";
    const safeName = `${filename.trim().replace(/[\\/:*?"<>|]/g, "-") || "betistudio"}.${ext}`;
    return { blob, safeName };
  }
  async function exportPhoto() {
    if (!bitmap || invalid) return;
    setBusy(true);
    setError("");
    await new Promise((r) => setTimeout(r, 50));
    try {
      const built = await buildExportBlob();
      if (!built) return;
      const url = URL.createObjectURL(built.blob),
        a = document.createElement("a");
      a.href = url;
      a.download = built.safeName;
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
  async function sharePhoto() {
    if (!bitmap || invalid || !canShareFiles) return;
    setBusy(true);
    setError("");
    await new Promise((r) => setTimeout(r, 30));
    try {
      const built = await buildExportBlob();
      if (!built) return;
      const file = new File([built.blob], built.safeName, { type: format });
      if (!navigator.canShare?.({ files: [file] })) {
        throw Error("Sharing files is not available for this format.");
      }
      await navigator.share({ files: [file], title: built.safeName });
      setExportOpen(false);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Could not share this photo.");
    } finally {
      setBusy(false);
    }
  }
  const modeModified: Record<(typeof colorModes)[number], boolean> = {
    Basic: fields.Color.some((k) => edit.adjustments[k] !== 0),
    HSL: hslKeys.some((k) => edit.adjustments[k] !== 0),
    "Tone Curve": curveKeys.some((k) => edit.adjustments[k] !== 0),
    Grading: gradingKeys.some((k) => edit.adjustments[k] !== 0),
    Effects: effectKeys.some((k) => edit.adjustments[k] !== 0),
  };
  const toolModified: Record<Tool, boolean> = {
    Light: fields.Light.some((k) => edit.adjustments[k] !== 0),
    Color: Object.values(modeModified).some(Boolean),
    Crop:
      edit.ratio !== "original" ||
      edit.rotation !== 0 ||
      edit.flipX ||
      edit.flipY ||
      (Object.keys(defaultFrame) as (keyof Frame)[]).some(
        (k) => edit.frame[k] !== defaultFrame[k],
      ),
    Brush: brush.controls.masks.some(
      (m) =>
        !m.hidden &&
        (m.strokes.length > 0 || (m.gradient?.points.length ?? 0) > 0),
    ),
  };
  const stageHint = pickingWb
    ? "Click a neutral white or gray area"
    : showingOriginal
      ? "Viewing original"
      : splitOpen
        ? "Drag divider to compare"
        : painting
          ? brush.controls.mask.gradient
            ? "Drag to draw gradient"
            : brush.mode === "Erase"
              ? "Drag to erase mask"
              : "Drag to paint mask"
          : canReframe
            ? "Drag photo to reframe"
            : viewport.zoom > 100
              ? "Drag to pan"
              : toast || "Hold \\ to compare";
  const cropEvents = {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (!canReframe || e.button !== 0 || cropDrag.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      begin();
      cropDrag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        fx: current.current.frame.x,
        fy: current.current.frame.y,
      };
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      const active = cropDrag.current;
      const target = canvas.current;
      if (!active || active.id !== e.pointerId || !target || !crop) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = ((e.clientX - active.x) / rect.width) * crop.width;
      const dy = ((e.clientY - active.y) / rect.height) * crop.height;
      const nextX =
        slackX > 0.5
          ? Math.max(0, Math.min(100, Math.round((active.fx - (dx / slackX) * 100) * 10) / 10))
          : active.fx;
      const nextY =
        slackY > 0.5
          ? Math.max(0, Math.min(100, Math.round((active.fy - (dy / slackY) * 100) * 10) / 10))
          : active.fy;
      update({
        ...current.current,
        frame: { ...current.current.frame, x: nextX, y: nextY },
      });
    },
    onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
      if (cropDrag.current?.id === e.pointerId) {
        cropDrag.current = null;
        end();
      }
    },
    onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
      if (cropDrag.current?.id === e.pointerId) {
        cropDrag.current = null;
        end();
      }
    },
    onLostPointerCapture(e: React.PointerEvent<HTMLDivElement>) {
      if (cropDrag.current?.id === e.pointerId) {
        cropDrag.current = null;
        end();
      }
    },
  };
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
      brush.reset();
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
            className={"button compare " + (showingOriginal ? "pressed" : "")}
            onClick={() => {
              const next = !compare;
              setCompare(next);
              if (next) setSplitOpen(false);
            }}
            aria-label={compare ? "Show edited photo" : "Show original photo"}
            aria-pressed={compare}
          >
            <Eye size={17} aria-hidden="true" />
            <span>{showingOriginal ? "Original" : "Compare"}</span>
          </button>
          <button
            className={"button split-compare " + (splitOpen ? "pressed" : "")}
            onClick={() => {
              const next = !splitOpen;
              setSplitOpen(next);
              if (next) {
                setCompare(false);
                setPickingWb(false);
              }
            }}
            aria-label="Split comparison"
            aria-pressed={splitOpen}
          >
            <Columns2 size={16} aria-hidden="true" />
            <span>Split</span>
          </button>
        </div>
        <div className="editor-bar-right">
          <IconButton
            label="Help and shortcuts"
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp size={18} />
          </IconButton>
          <button
            className="button import-again"
            onClick={() => void autosave.leave(onImport)}
          >
            <ImagePlus size={16} aria-hidden="true" />
            <span>Import</span>
          </button>
          <button
            className="button primary export"
            disabled={!bitmap}
            onClick={() => {
              if (!customFilename)
                setFilename((name.trim() || "betistudio") + "-edited");
              setExportOpen(true);
            }}
            aria-label="Export photo"
          >
            <Download size={16} aria-hidden="true" />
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
      <div className="workspace" data-panel={panel ? "open" : "closed"}>
        <nav className="tool-rail" aria-label="Editing tools">
          {tools.map(({ name: toolName, icon: Icon }) => (
            <button
              key={toolName}
              className={tool === toolName ? "active" : ""}
              onClick={() => {
                setTool(toolName);
                setPanel(true);
                if (toolName !== "Color") setPickingWb(false);
              }}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{toolName}</span>
              {toolModified[toolName] && (
                <i className="edit-dot" aria-hidden="true" />
              )}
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
            style={{ background: stageBackgrounds[prefs.stageTone] }}
            data-zoomed={viewport.zoom > 100 || spacePan}
            data-reframe={canReframe || undefined}
            data-eyedropper={pickingWb || undefined}
            data-painting={painting}
            {...(pickingWb ? {} : canReframe ? cropEvents : viewport.events)}
            {...(painting ? brush.events : {})}
            onClick={(e) => {
              if (!pickingWb || !bitmap || !canvas.current || !matrix.current)
                return;
              const rect = canvas.current.getBoundingClientRect();
              if (
                e.clientX < rect.left ||
                e.clientX > rect.right ||
                e.clientY < rect.top ||
                e.clientY > rect.bottom
              )
                return;
              const cx =
                ((e.clientX - rect.left) * canvas.current.width) / rect.width;
              const cy =
                ((e.clientY - rect.top) * canvas.current.height) / rect.height;
              const pt = matrix.current.inverse().transformPoint({ x: cx, y: cy });
              const solved = sampleBitmapNeutral(bitmap, pt.x, pt.y);
              if (!solved) {
                setWbNotice(
                  "Pick a midtone gray or white surface (avoid pure black or clipped white).",
                );
                return;
              }
              commit({
                ...current.current,
                adjustments: {
                  ...current.current.adjustments,
                  temperature: solved.temperature,
                  tint: solved.tint,
                },
              });
              setPickingWb(false);
              setWbNotice(
                `Neutralized: Temp ${solved.temperature > 0 ? "+" : ""}${solved.temperature}, Tint ${solved.tint > 0 ? "+" : ""}${solved.tint}`,
              );
            }}
            onPointerMove={(e) => {
              if (painting) {
                brush.events.onPointerMove(e);
                if (
                  e.pointerType !== "touch" &&
                  !brush.controls.mask.gradient &&
                  canvas.current
                ) {
                  const stageRect = e.currentTarget.getBoundingClientRect();
                  const cRect = canvas.current.getBoundingClientRect();
                  const diameter =
                    (Math.min(cRect.width, cRect.height) *
                      brush.controls.size) /
                    100;
                  setBrushCursor({
                    x: e.clientX - stageRect.left,
                    y: e.clientY - stageRect.top,
                    diameter,
                  });
                } else setBrushCursor(null);
              } else {
                setBrushCursor(null);
                if (canReframe) cropEvents.onPointerMove(e);
                else viewport.events.onPointerMove(e);
              }
            }}
            onPointerLeave={() => setBrushCursor(null)}
          >
            <canvas
              ref={canvas}
              className={bitmap ? undefined : "is-loading"}
              aria-label="Edited photo preview"
              style={viewport.style}
            />
            {tool === "Crop" &&
              bitmap &&
              !showingOriginal &&
              !splitOpen &&
              canvasBox &&
              viewport.zoom === 100 && (
                <div
                  className="crop-overlay"
                  aria-hidden="true"
                  style={{
                    left: canvasBox.left,
                    top: canvasBox.top,
                    width: canvasBox.width,
                    height: canvasBox.height,
                  }}
                >
                  <span className="crop-third-v" />
                  <span className="crop-third-h" />
                  {(
                    [
                      ["nw", -1, -1],
                      ["ne", 1, -1],
                      ["sw", -1, 1],
                      ["se", 1, 1],
                    ] as const
                  ).map(([pos, dirX, dirY]) => (
                    <span
                      key={pos}
                      className={"crop-handle " + pos}
                      onPointerDown={(e) => {
                        if (e.button !== 0 || cornerDrag.current || !canvasBox)
                          return;
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        begin();
                        cornerDrag.current = {
                          id: e.pointerId,
                          dirX,
                          dirY,
                          startX: e.clientX,
                          startY: e.clientY,
                          startW: current.current.frame.width,
                          startH: current.current.frame.height,
                          boxW: Math.max(40, canvasBox.width),
                          boxH: Math.max(40, canvasBox.height),
                        };
                      }}
                      onPointerMove={(e) => {
                        const active = cornerDrag.current;
                        if (!active || active.id !== e.pointerId) return;
                        e.stopPropagation();
                        const dxRatio =
                          ((e.clientX - active.startX) * active.dirX) /
                          (active.boxW * 0.55);
                        const dyRatio =
                          ((e.clientY - active.startY) * active.dirY) /
                          (active.boxH * 0.55);
                        if (current.current.ratio === "free") {
                          const nextW = Math.max(
                            5,
                            Math.min(
                              100,
                              Math.round(active.startW * (1 + dxRatio)),
                            ),
                          );
                          const nextH = Math.max(
                            5,
                            Math.min(
                              100,
                              Math.round(active.startH * (1 + dyRatio)),
                            ),
                          );
                          update({
                            ...current.current,
                            frame: {
                              ...current.current.frame,
                              width: nextW,
                              height: nextH,
                            },
                          });
                        } else {
                          const delta = (dxRatio + dyRatio) / 2;
                          const nextW = Math.max(
                            5,
                            Math.min(
                              100,
                              Math.round(active.startW * (1 + delta)),
                            ),
                          );
                          update({
                            ...current.current,
                            frame: {
                              ...current.current.frame,
                              width: nextW,
                            },
                          });
                        }
                      }}
                      onPointerUp={(e) => {
                        if (cornerDrag.current?.id === e.pointerId) {
                          e.stopPropagation();
                          cornerDrag.current = null;
                          end();
                        }
                      }}
                      onPointerCancel={() => {
                        if (cornerDrag.current) {
                          cornerDrag.current = null;
                          end();
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            {painting &&
              brushCursor &&
              !brush.controls.mask.gradient && (
                <span
                  className={
                    "brush-cursor" +
                    (brush.mode === "Erase" ? " is-erase" : "")
                  }
                  aria-hidden="true"
                  style={{
                    left: brushCursor.x,
                    top: brushCursor.y,
                    width: brushCursor.diameter,
                    height: brushCursor.diameter,
                  }}
                />
              )}
            {showingOriginal && (
              <span className="original-badge">Original color</span>
            )}
            {splitOpen &&
              !showingOriginal &&
              bitmap &&
              canvasBox && (
                <div
                  className="split-overlay"
                  style={{
                    left: canvasBox.left,
                    top: canvasBox.top,
                    width: canvasBox.width,
                    height: canvasBox.height,
                  }}
                >
                  <span className="split-tag before">Original</span>
                  <span className="split-tag after">Edited</span>
                  <div
                    className="split-divider"
                    role="slider"
                    tabIndex={0}
                    aria-label="Before and after split divider"
                    aria-valuemin={5}
                    aria-valuemax={95}
                    aria-valuenow={Math.round(splitPos)}
                    style={{ left: `${splitPos}%` }}
                    onKeyDown={(e) => {
                      const step = e.shiftKey ? 10 : 2;
                      if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        setSplitPos((p) => Math.max(5, p - step));
                      } else if (e.key === "ArrowRight") {
                        e.preventDefault();
                        setSplitPos((p) => Math.min(95, p + step));
                      }
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      splitDrag.current = e.pointerId;
                    }}
                    onPointerMove={(e) => {
                      if (splitDrag.current !== e.pointerId || !canvasBox)
                        return;
                      e.stopPropagation();
                      const stageEl = canvas.current?.parentElement;
                      if (!stageEl) return;
                      const sRect = stageEl.getBoundingClientRect();
                      const relX =
                        ((e.clientX - sRect.left - canvasBox.left) /
                          canvasBox.width) *
                        100;
                      setSplitPos(Math.max(5, Math.min(95, relX)));
                    }}
                    onPointerUp={(e) => {
                      if (splitDrag.current === e.pointerId)
                        splitDrag.current = null;
                    }}
                    onPointerCancel={() => {
                      splitDrag.current = null;
                    }}
                  >
                    <span className="split-knob" aria-hidden="true">
                      ‹ ›
                    </span>
                  </div>
                </div>
              )}
            {!bitmap && !error && (
              <span className="stage-loading">Loading photo…</span>
            )}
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
            <span>{stageHint}</span>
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
              <Histogram
                data={tones}
                clipping={clipping}
                onToggleClipping={() => setClipping(!clipping)}
              />
              {tool === "Color" && (
                <div className="color-tabs modes">
                  {colorModes.map((tab) => (
                    <button
                      key={tab}
                      aria-pressed={tab === mode}
                      onClick={() => {
                        setMode(tab);
                        if (tab !== "Basic") setPickingWb(false);
                      }}
                    >
                      {tab}
                      {modeModified[tab] && (
                        <i className="edit-dot" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              )}
              {tool === "Color" && mode === "Basic" && (
                <div className="wb-bar">
                  <button
                    type="button"
                    className={"button wb-picker" + (pickingWb ? " pressed" : "")}
                    aria-pressed={pickingWb}
                    disabled={!bitmap}
                    onClick={() => {
                      setPickingWb(!pickingWb);
                      setWbNotice("");
                      if (!pickingWb) {
                        setCompare(false);
                        setSplitOpen(false);
                      }
                    }}
                  >
                    <Pipette size={15} aria-hidden="true" />
                    <span>
                      {pickingWb
                        ? "Click neutral area on photo…"
                        : "Pick neutral white balance"}
                    </span>
                  </button>
                  {wbNotice && (
                    <p className="wb-notice" aria-live="polite">
                      {wbNotice}
                    </p>
                  )}
                </div>
              )}
              {tool === "Brush" ? (
                <BrushPanel
                  controls={brush.controls}
                  begin={begin}
                  end={end}
                  change={(mask) => update(brush.replace(mask))}
                  clear={brush.clear}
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
                    {slackX > 0.5 &&
                      frameControl("x", "Horizontal position")}
                    {slackY > 0.5 &&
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
                  {tool === "Light" && (
                    <div className="auto-tone-bar">
                      <button
                        type="button"
                        className="button auto-tone-btn"
                        disabled={!bitmap}
                        onClick={applyAutoTone}
                      >
                        <WandSparkles size={15} aria-hidden="true" />
                        <span>Auto tone</span>
                      </button>
                    </div>
                  )}
                  {fields[tool].map((key) => {
                    const modified = edit.adjustments[key] !== 0;
                    return (
                      <div key={key}>
                        {tool === "Light" && key === "whites" && (
                          <div className="fine-tone-divider">
                            <span>Fine tone</span>
                          </div>
                        )}
                        <div
                          className="adjust"
                          data-modified={modified || undefined}
                        >
                        <div className="adjust-head">
                          <label
                            htmlFor={key}
                            onDoubleClick={() => resetValue(key)}
                          >
                            {label(key)}
                          </label>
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
                              <RotateCcw size={13} aria-hidden="true" />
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
                          onDoubleClick={() => resetValue(key)}
                          onPointerDown={begin}
                          onPointerUp={end}
                          onPointerCancel={end}
                          onKeyDown={begin}
                          onKeyUp={end}
                          onBlur={end}
                          onChange={(e) =>
                            setValue(key, Number(e.target.value))
                          }
                        />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {panel && (
            <div className="prototype-note">
              <div className="quick-edit-actions">
                <button
                  type="button"
                  onClick={copyEdits}
                  title="Copy adjustments (Ctrl+Shift+C)"
                >
                  <Copy size={13} aria-hidden="true" /> Copy edits
                </button>
                <button
                  type="button"
                  disabled={!canPaste}
                  onClick={pasteEdits}
                  title="Paste adjustments (Ctrl+Shift+V)"
                >
                  <ClipboardPaste size={13} aria-hidden="true" /> Paste edits
                </button>
              </div>
              <button onClick={() => commit(initialEdit())}>
                Reset all edits
              </button>
            </div>
          )}
        </aside>
      </div>
      <nav className="mobile-tools" aria-label="Editing tools">
        {tools.map(({ name: toolName, icon: Icon }) => (
          <button
            key={toolName}
            className={tool === toolName ? "active" : ""}
            onClick={() => {
              setTool(toolName);
              setPanel(true);
            }}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{toolName}</span>
            {toolModified[toolName] && (
              <i className="edit-dot" aria-hidden="true" />
            )}
          </button>
        ))}
        {lookTools}
      </nav>
      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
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
        <dialog
          ref={exportDialog}
          className="export-dialog"
          aria-labelledby="export-title"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) setExportOpen(false);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setExportOpen(false);
          }}
        >
          <div className="export-dialog-inner">
            <h2 id="export-title">Export photo</h2>
            {exportPreviewUrl && (
              <div className="export-preview-box">
                <img
                  src={exportPreviewUrl}
                  alt="Export layout and frame preview"
                />
              </div>
            )}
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
                onChange={(e) => {
                  setCustomFilename(true);
                  setFilename(e.target.value);
                }}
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
            <label>
              Layout &amp; social template
              <select
                aria-label="Social frame & border"
                value={frameStyle}
                onChange={(e) => {
                  const nextStyle = e.target.value as FrameStyle;
                  setFrameStyle(nextStyle);
                  if (nextStyle === "marketplace-1x1") setMatteColor("white");
                }}
              >
                <option value="none">None (exact photo)</option>
                <option value="polaroid-4x5">
                  Polaroid 4:5 caption card
                </option>
                <option value="marketplace-1x1">
                  Marketplace 1:1 catalog square
                </option>
                <option value="social-4x5">Instagram 4:5 portrait matte</option>
                <option value="social-1x1">Square 1:1 gallery matte</option>
                <option value="story-blur-9x16">
                  Story 9:16 blurred photo backdrop
                </option>
                <option value="social-9x16">Story 9:16 solid matte</option>
                <option value="border-4">Thin border (4%)</option>
                <option value="border-8">Gallery matte (8%)</option>
              </select>
            </label>
            {frameStyle !== "none" && frameStyle !== "story-blur-9x16" && (
              <div className="export-matte-tones">
                <span>Matte color</span>
                <div className="color-tabs" role="group" aria-label="Matte color">
                  {(
                    [
                      ["white", "White"],
                      ["linen", "Salt Linen"],
                      ["charcoal", "Charcoal"],
                    ] as [MatteColor, string][]
                  ).map(([c, title]) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={matteColor === c}
                      onClick={() => setMatteColor(c)}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {hasBrandContent(brandKit) && (
              <label className="export-brand-toggle">
                <input
                  type="checkbox"
                  checked={applyBrand}
                  onChange={(e) => setApplyBrand(e.target.checked)}
                />
                <span>
                  Include Brand Kit watermark
                  {brandKit.text.trim() ? ` (${brandKit.text.trim()})` : ""}
                </span>
              </label>
            )}
            <p role="status">
              {invalid
                ? "Choose a whole number from 1 to 10,000 px, up to 24 MP."
                : output &&
                  output.width +
                    " × " +
                    output.height +
                    " px" +
                    (estimatedBytes
                      ? " · ~" +
                        (estimatedBytes < 1024 * 1024
                          ? Math.max(1, Math.round(estimatedBytes / 1024)) + " KB"
                          : (estimatedBytes / (1024 * 1024)).toFixed(1) + " MB")
                      : "")}{" "}
              {crop &&
              size === "custom" &&
              longEdge > Math.max(crop.width, crop.height)
                ? "Enlarged from source."
                : ""}
            </p>
            <div className="export-actions">
              <button
                className="button"
                onClick={() => setExportOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              {canShareFiles && (
                <button
                  type="button"
                  className="button"
                  onClick={() => void sharePhoto()}
                  disabled={busy || invalid}
                >
                  <Share2 size={15} aria-hidden="true" /> Share
                </button>
              )}
              <button
                className="button primary"
                onClick={() => void exportPhoto()}
                disabled={busy || invalid}
              >
                {busy ? "Exporting…" : "Download"}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
