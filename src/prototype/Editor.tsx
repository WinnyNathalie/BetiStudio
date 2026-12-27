import { androidPhotos, PhotoSources, type PhotoSource } from "./PhotoSources";
import { PackageOpen, History, Milestone, Focus, Stamp } from "lucide-react";
import { AdjustmentNumber } from "./editor/AdjustmentNumber";
import { sampleCanvasColor } from "../colorInspector";
import { PointCurve } from "./editor/PointCurve";
import { createRenderClient } from "../renderClient";
import { exportPlan } from "../exportPlan";
import { BrushPanel, useBrush } from "./Brush";
import { AdvancedToolsDialog } from "./editor/AdvancedToolsDialog";
import { CompareOverlay, type CanvasBox } from "./editor/CompareOverlay";
import { EditorToolbar } from "./editor/EditorToolbar";
import { ExportDialog } from "./editor/ExportDialog";
import { HistorySnapshotsDialog } from "./editor/HistorySnapshotsDialog";
import { SelectiveCopyDialog } from "./editor/SelectiveCopyDialog";
import { VersionsDialog } from "./editor/VersionsDialog";
import { useEditorHistory } from "./editor/useEditorHistory";
import { useExportPreview } from "./editor/useExportPreview";
import {
  applyDisabledGroups,
  type AdjustmentGroupId,
} from "../adjustmentGroups";
import {
  applySelectivePaste,
  extractSelectiveCopy,
  loadSelectiveClipboard,
  saveSelectiveClipboard,
  type CopyCategory,
} from "../selectiveCopy";
import { eventToCombo, loadShortcuts } from "../shortcuts";
import type { ProjectSnapshot } from "../projects";
import { encodeToTargetSize } from "../targetSize";
import {
  exportMultiSizeZip,
  summarizeProfiles,
  type ExportProfile,
} from "../multiExport";
import { formatFilename } from "../fileNaming";
import {
  loadRecoveryDraft,
  recoveryConflict,
  recoveryName,
  removePresentedDraft,
} from "../recovery";

import { gradingKeys, effectKeys } from "../finishing";
import { AdvancedColor } from "./AdvancedColor";
import { curveKeys, hslKeys } from "../color";
import { downloadBackup } from "../backup";
import { Looks } from "./Looks";
import { HelpDialog } from "./HelpDialog";
import { ProductStudioDialog } from "./ProductStudioDialog";
import { useLogoImage } from "./BrandKitDialog";
import { analyzeBitmapAutoTone } from "../autotone";
import { sampleBitmapNeutral } from "../whitebalance";
import {
  composeExportCanvas,
  exportLogo,
  hasBrandContent,
  loadBrandKit,
  type FrameStyle,
  type MatteColor,
} from "../brand";
import {
  loadCopiedAdjustments,
  loadPrefs,
  recordBackupGenerated,
  saveCopiedAdjustments,
  stageBackgrounds,
} from "../prefs";
import {
  Sparkles,
  ClipboardList,
  Copy,
  ClipboardPaste,
  Pipette,
  WandSparkles,
} from "lucide-react";
import { useAutosave } from "./useAutosave";
import { thumbnail, type Session } from "../projects";
import { useViewport } from "./useViewport";
import { Histogram } from "./Histogram";
import { histogram } from "../histogram";
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import {
  Brush,
  ChevronDown,
  ChevronUp,
  Crop,
  FlipHorizontal,
  FlipVertical,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import {
  geometry,
  outputSize,
  validCanvasSize,
  defaultFrame,
  type Frame,
  initialEdit,
  render,
  renderPreview,
  type Adjustments,
} from "../engine";

const colorModes = [
  "Basic",
  "HSL",
  "Tone Curve",
  "Grading",
  "Effects",
] as const;
type Tool = "Retouch" | "Detail" | "Light" | "Color" | "Crop" | "Brush";
type Adjustment = keyof Adjustments;
const fields: Record<"Detail" | "Light" | "Color", Adjustment[]> = {
  Light: [
    "exposure",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
    "brightness",
  ],
  Color: ["temperature", "tint", "vibrance", "saturation"],
  Detail: ["sharpening"],
};
const tools = [
  { name: "Light" as Tool, icon: Sun },
  { name: "Color" as Tool, icon: SlidersHorizontal },
  { name: "Detail" as Tool, icon: Focus },
  { name: "Crop" as Tool, icon: Crop },
  { name: "Retouch" as Tool, icon: Stamp },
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
  initialStudio,
  session,
  onBack,
  onImport,
}: {
  initialStudio: boolean;
  session: Session;
  onBack: () => void;
  onImport: (source?: PhotoSource) => void;
}) {
  const [mode, setMode] = useState<(typeof colorModes)[number]>("Basic");
  const [library, setLibrary] = useState<"recipe" | "presets" | null>(null);
  const autosave = useAutosave(session);
  const [name, setName] = useState(session.project.name);
  const {
    edit,
    current,
    history,
    redo,
    historyEntries,
    redoEntries,
    interacting,
    update,
    commit,
    begin,
    end,
    setValue,
    resetValue,
    resetFields,
    undo,
    forward,
    jumpHistory,
  } = useEditorHistory(session.project.edit, (next) =>
    autosave.change({ edit: next }),
  );
  const [tool, setTool] = useState<Tool>("Light"),
    [panel, setPanel] = useState(true),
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
    [targetSizeKB, setTargetSizeKB] = useState<number>(0),
    [exportProgress, setExportProgress] = useState(""),
    [helpOpen, setHelpOpen] = useState(false),
    [productStudioOpen, setProductStudioOpen] = useState(initialStudio),
    [advancedToolsOpen, setAdvancedToolsOpen] = useState(false),
    [versionsOpen, setVersionsOpen] = useState(false),
    [historyOpen, setHistoryOpen] = useState(false),
    [selectiveMode, setSelectiveMode] = useState<"copy" | "paste" | null>(null),
    [compareSnapshot, setCompareSnapshot] = useState<ProjectSnapshot | null>(
      null,
    ),
    [fullscreen, setFullscreen] = useState(false),
    [disabledGroups, setDisabledGroups] = useState<Set<AdjustmentGroupId>>(
      () => new Set(),
    ),
    [recoveryDraft, setRecoveryDraft] = useState(() =>
      loadRecoveryDraft(session.project.id, session.project),
    ),
    [canShareFiles] = useState(() => {
      try {
        return (
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({
            files: [
              new File([new Uint8Array(1)], "t.jpg", { type: "image/jpeg" }),
            ],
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
    [canvasBox, setCanvasBox] = useState<CanvasBox | null>(null),
    [brushCursor, setBrushCursor] = useState<{
      x: number;
      y: number;
      diameter: number;
    } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    exportToken = useRef(0),
    multiAbort = useRef<AbortController | null>(null),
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
    } | null>(null);
  const logoImage = useLogoImage(brandKit.logoDataUrl);
  const crop = bitmap ? geometry(bitmap, edit) : null;
  const nativeSize = crop ? outputSize(crop, Infinity) : null;
  const viewport = useViewport(canvas, nativeSize);
  const pixelZoom = viewport.native;
  const [displayZoom, setDisplayZoom] = useState<number | null>(null);
  function togglePixels() {
    if (viewport.oneToOne) viewport.reset();
    else if (validCanvasSize(nativeSize)) viewport.inspect();
    else
      setError(
        "1:1 inspection requires a crop within 24 MP and 10,000 px per side.",
      );
  }
  const brush = useBrush(canvas, commit, edit);
  const [pick, setPick] = useState<
    "inspect" | "clone" | "heal" | "range" | null
  >(null);
  const [source, setSource] = useState<{ x: number; y: number } | null>(null);
  const [spot, setSpot] = useState({ radiusPct: 3, opacity: 100, feather: 50 });
  const [reading, setReading] = useState("");
  const pickRequest = useRef(0);
  const startPick = (mode: typeof pick) => {
    pickRequest.current++;
    setPickingWb(false);
    setSplitOpen(false);
    setCompare(false);
    setSource(null);
    setPick(mode);
    if (mode)
      setToast(
        mode === "clone" || mode === "heal"
          ? "Tap source, then tap targets."
          : "Tap the photo to sample.",
      );
  };
  const retouchMemory = useRef({ pick, source });
  // Spots are sampled in the transformed output, not the viewport. A change
  // of geometry invalidates a pending source even while Retouch is hidden.
  useLayoutEffect(() => {
    retouchMemory.current.source = null;
    setSource(null);
  }, [
    edit.ratio,
    edit.rotation,
    edit.flipX,
    edit.flipY,
    edit.frame.x,
    edit.frame.y,
    edit.frame.width,
    edit.frame.height,
    edit.frame.angle,
    edit.perspective?.vertical,
    edit.perspective?.horizontal,
    edit.perspective?.distortion,
  ]);
  function chooseTool(next: Tool) {
    if (next !== tool) {
      pickRequest.current++;
      if (next === "Retouch" && retouchMemory.current.pick) {
        setCompare(false);
        setSplitOpen(false);
      }
      if (tool === "Retouch") retouchMemory.current = { pick, source };
      setPick(next === "Retouch" ? retouchMemory.current.pick : null);
      setSource(next === "Retouch" ? retouchMemory.current.source : null);
    }
    setTool(next);
    setPanel(true);
    setPickingWb(false);
    if (next === "Light" || (next === "Color" && mode === "Tone Curve"))
      setMode("Basic");
  }
  useEffect(() => {
    if (!splitOpen) setCompareSnapshot(null);
  }, [splitOpen]);
  const tapStart = useRef<{ x: number; y: number } | null>(null);
  const [lookPreview, setLookPreview] = useState<Adjustments>();
  const showingOriginal = !lookPreview && (compare || peek);
  const painting =
    tool === "Brush" &&
    panel &&
    !showingOriginal &&
    !splitOpen &&
    !pickingWb &&
    !spacePan &&
    !pick &&
    !brush.controls.mask.range &&
    brush.mode !== "Pan";
  const showMask =
    tool === "Brush" && panel && brush.show && !showingOriginal && !splitOpen;
  const selected = showMask ? brush.index : -1;
  const matrix = brush.matrix;
  const [renderer] = useState(createRenderClient);
  useLayoutEffect(() => () => renderer.dispose(), [renderer]);
  const clean = useRef<Promise<HTMLCanvasElement | null> | null>(null);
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
  const effectiveEdit = useMemo(
    () => applyDisabledGroups(edit, disabledGroups),
    [edit, disabledGroups],
  );

  // Sample the newest drag value between worker jobs. Cancelling on every
  // pointer event can starve the preview until the pointer stops moving.
  const latestDrag = useRef(effectiveEdit);
  const scheduleDrag = useRef<(() => void) | null>(null);
  const previewEdit = useMemo(
    () =>
      lookPreview && library
        ? applyDisabledGroups(
            { ...edit, adjustments: lookPreview },
            disabledGroups,
          )
        : effectiveEdit,
    [lookPreview, library, edit, disabledGroups, effectiveEdit],
  );
  const settledEdit = interacting ? null : previewEdit;
  useLayoutEffect(() => {
    latestDrag.current = effectiveEdit;
    if (interacting) scheduleDrag.current?.();
  }, [effectiveEdit, interacting]);

  useLayoutEffect(() => {
    if (!bitmap || !canvas.current) return;
    let alive = true;
    const previewMaxSide = interacting ? 720 : pixelZoom ? Infinity : 1200;
    let busy = false;
    let id = 0;
    const schedule = () => {
      if (busy || !alive) return;
      busy = true;
      id = requestAnimationFrame(draw);
    };
    const draw = async () => {
      const frameEdit = settledEdit ?? latestDrag.current;
      try {
        let overlay: HTMLCanvasElement | undefined;
        let nextMatrix: DOMMatrix | undefined;
        const pending = renderPreview(
          renderer,
          bitmap,
          frameEdit,
          previewMaxSide,
          showingOriginal,
          (pixels) => {
            if (alive) setTones(histogram(pixels));
          },
          (transform, layer) => {
            nextMatrix = transform;
            overlay = layer;
          },
          selected,
        );
        if (!showingOriginal) clean.current = pending;
        const out = await pending;
        if (!alive || !out) return;
        if (nextMatrix) matrix.current = nextMatrix;
        const target = canvas.current;
        if (!target) return;
        target.width = out.width;
        target.height = out.height;
        const ctx = target.getContext("2d")!;
        ctx.drawImage(out, 0, 0);
        if (splitOpen && !showingOriginal) {
          const orig = compareSnapshot
            ? render(bitmap, compareSnapshot.edit, previewMaxSide, false)
            : render(bitmap, frameEdit, previewMaxSide, true);
          const splitX = Math.round((out.width * splitPos) / 100);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, out.height);
          ctx.clip();
          ctx.drawImage(orig, 0, 0, out.width, out.height);
          orig.width = 0;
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
          overlay.width = 0;
          ctx.globalAlpha = 1;
        }
      } catch {
        if (alive) setError("Could not render the photo. Try a smaller image.");
      } finally {
        busy = false;
        if (interacting && frameEdit !== latestDrag.current) schedule();
      }
    };
    if (interacting) scheduleDrag.current = schedule;
    schedule();
    return () => {
      alive = false;
      scheduleDrag.current = null;
      cancelAnimationFrame(id);
      renderer.cancel();
      clean.current = null;
    };
  }, [
    renderer,
    bitmap,
    settledEdit,
    disabledGroups,
    interacting,
    pixelZoom,
    compareSnapshot,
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
    setBrandKit(loadBrandKit());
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
      // Keep the settled scale while a temporary drag frame is on screen.
      if (
        nativeSize &&
        !interacting &&
        (Math.max(el.width, el.height) !== 720 ||
          Math.max(nativeSize.width, nativeSize.height) <= 720)
      ) {
        setDisplayZoom(
          Math.round((c.width * viewport.dpr * 100) / nativeSize.width),
        );
      }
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
  }, [
    bitmap,
    edit.ratio,
    edit.rotation,
    edit.frame.width,
    edit.frame.height,
    viewport.style.transform,
    panel,
    interacting,
    nativeSize?.width,
    nativeSize?.height,
    viewport.dpr,
    pixelZoom,
  ]);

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
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && fullscreen) {
        setFullscreen(false);
        setPanel(true);
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        return;
      }
      if (e.key === "Escape" && pickingWb) {
        setPickingWb(false);
        return;
      }
      if (
        exportOpen ||
        library ||
        helpOpen ||
        historyOpen ||
        versionsOpen ||
        selectiveMode ||
        isTextEntry(e.target)
      )
        return;
      const shortcuts = loadShortcuts();
      const combo = eventToCombo(e);
      if (combo === shortcuts.help) {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      if (combo === shortcuts.fullscreen) {
        e.preventDefault();
        setFullscreen((prev) => {
          const next = !prev;
          setPanel(!next);
          if (next) {
            document.documentElement.requestFullscreen?.().catch(() => {});
          } else if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          return next;
        });
        return;
      }
      if (combo === shortcuts.splitToggle) {
        e.preventDefault();
        setSplitOpen((s) => !s);
        setCompare(false);
        return;
      }
      if (combo === shortcuts.zoom100) {
        e.preventDefault();
        togglePixels();
        return;
      }
      if (combo === shortcuts.copyEdits) {
        e.preventDefault();
        copyEdits();
        return;
      }
      if (combo === shortcuts.pasteEdits) {
        e.preventDefault();
        pasteEdits();
        return;
      }
      if (
        combo === shortcuts.redo ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        forward();
        return;
      }
      if (combo === shortcuts.undo) {
        e.preventDefault();
        undo();
        return;
      }
      if (combo === shortcuts.compareHold) {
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

  const lastThumb = useRef<typeof edit | undefined>(undefined);
  useEffect(() => {
    if (
      edit === lastThumb.current ||
      library ||
      !bitmap ||
      interacting ||
      showingOriginal ||
      edit === session.project.edit
    )
      return;
    let alive = true;
    const timer = setTimeout(async () => {
      const pending = clean.current;
      const out = await pending?.catch(() => null);
      if (
        alive &&
        out &&
        pending === clean.current &&
        current.current === edit
      ) {
        lastThumb.current = edit;
        autosave.change({ thumbnail: thumbnail(out) });
      }
    }, 450);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [edit, bitmap, showingOriginal, session, interacting, library]);
  const [longEdge, setLongEdge] = useState(1350);
  const uncropped = bitmap
    ? geometry(bitmap, {
        ...edit,
        ratio: "original",
        frame: { ...defaultFrame, angle: edit.frame.angle },
      })
    : null;
  const slackX =
    crop && uncropped ? Math.max(0, uncropped.width - crop.width) : 0;
  const slackY =
    crop && uncropped ? Math.max(0, uncropped.height - crop.height) : 0;
  const canReframe =
    tool === "Crop" &&
    !showingOriginal &&
    !splitOpen &&
    !pickingWb &&
    !pick &&
    !pixelZoom &&
    viewport.zoom === 100 &&
    (slackX > 0.5 || slackY > 0.5);
  const { limit, baseOutput, output, invalid } = exportPlan(
    crop,
    size,
    longEdge,
    frameStyle,
  );
  const { exportPreviewUrl, estimatedBytes } = useExportPreview({
    exportOpen,
    bitmap,
    edit: effectiveEdit,
    frameStyle,
    matteColor,
    applyBrand,
    brandKit,
    logoImage,
    format,
    quality,
    invalid,
    baseOutput,
    output,
  });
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
      recordBackupGenerated();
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
  function cancelExport() {
    multiAbort.current?.abort();
    multiAbort.current = null;
    exportToken.current += 1;
    setBusy(false);
    setExportProgress("");
  }
  async function buildExportBlob(token: number) {
    if (!bitmap || invalid) return null;
    setExportProgress("Rendering photo…");
    await new Promise((r) => setTimeout(r, 16));
    if (exportToken.current !== token) return null;
    const brand = applyBrand && hasBrandContent(brandKit) ? brandKit : null;
    const logo = await exportLogo(brand, logoImage);
    if (exportToken.current !== token) return null;
    const rendered = render(
      bitmap,
      effectiveEdit,
      limit,
      false,
      size === "custom",
    );
    if (exportToken.current !== token) return null;
    setExportProgress("Composing frame & watermark…");
    const out = composeExportCanvas(rendered, {
      frameStyle,
      matteColor,
      brand,
      logoImage: logo,
    });
    if (exportToken.current !== token) return null;
    setExportProgress("Encoding file…");
    const encoded = await encodeToTargetSize(
      out,
      format,
      quality / 100,
      targetSizeKB > 0 ? targetSizeKB * 1024 : null,
    );
    const outW = out.width;
    const outH = out.height;
    // Release intermediate canvas backing store promptly.
    if (out !== rendered) {
      out.width = 0;
      out.height = 0;
    }
    rendered.width = 0;
    rendered.height = 0;
    if (exportToken.current !== token) return null;
    if (encoded.note) setToast(encoded.actualBytes + " bytes. " + encoded.note);
    const ext =
      format === "image/jpeg" ? "jpg" : format === "image/png" ? "png" : "webp";
    const safeName = filename.includes("{")
      ? formatFilename(
          filename,
          {
            original: name,
            project: name,
            width: outW,
            height: outH,
            ratio: edit.ratio,
            brand: brandKit.text,
            format: ext,
          },
          ext,
        )
      : `${filename.trim().replace(/[\\/:*?"<>|]/g, "-") || "betistudio"}.${ext}`;
    return { blob: encoded.blob, safeName };
  }
  const zipPattern = customFilename || filename.includes("{")
            ? filename
            : "{project}-{width}x{height}";
  const zipArchive = `${(name.trim() || "betistudio").replace(/[\\/:*?"<>|]/g, "-")}-sizes.zip`;
  async function handleExportMultiSize(profiles: ExportProfile[]) {
    if (!bitmap || busy || !profiles.length) return;
    const token = ++exportToken.current;
    setBusy(true);
    setError("");
    const abort = new AbortController();
    multiAbort.current = abort;
    try {
      const res = await exportMultiSizeZip({
        bitmap,
        edit: effectiveEdit,
        projectName: name.trim() || "betistudio",
        profiles,
        format,
        quality,
        targetBytes: targetSizeKB > 0 ? targetSizeKB * 1024 : null,
        namingTemplate: zipPattern,
        brand: applyBrand && hasBrandContent(brandKit) ? brandKit : null,
        logoImage,
        signal: abort.signal,
        onProgress: (lbl) => setExportProgress(lbl),
      });
      if (
        exportToken.current !== token ||
        abort.signal.aborted ||
        res.cancelled
      )
        return;
      const summary = summarizeProfiles(res.results);
      if (!res.blob) {
        setExportProgress(summary);
        return;
      }
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = zipArchive;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (res.failed.length || res.results.some((r) => r.exceedsTarget)) {
        setExportProgress(summary);
      } else {
        setToast(summary);
        setExportOpen(false);
      }
    } catch (e) {
      if (exportToken.current === token) {
        setExportProgress(
          e instanceof Error ? e.message : "Multi-size export failed.",
        );
      }
    } finally {
      if (exportToken.current === token) {
        multiAbort.current = null;
        setBusy(false);
      }
    }
  }
  async function exportPhoto() {
    if (!bitmap || invalid || busy) return;
    const token = ++exportToken.current;
    setBusy(true);
    setError("");
    try {
      const built = await buildExportBlob(token);
      if (!built || exportToken.current !== token) return;
      const url = URL.createObjectURL(built.blob),
        a = document.createElement("a");
      a.href = url;
      a.download = built.safeName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportOpen(false);
    } catch (e) {
      if (exportToken.current === token) {
        setError(
          e instanceof Error
            ? e.message
            : "Export failed. Try a smaller image.",
        );
      }
    } finally {
      if (exportToken.current === token) {
        setBusy(false);
        setExportProgress("");
      }
    }
  }
  async function sharePhoto() {
    if (!bitmap || invalid || !canShareFiles || busy) return;
    const token = ++exportToken.current;
    setBusy(true);
    setError("");
    try {
      const built = await buildExportBlob(token);
      if (!built || exportToken.current !== token) return;
      const file = new File([built.blob], built.safeName, { type: format });
      if (!navigator.canShare?.({ files: [file] })) {
        throw Error("Sharing files is not available for this format.");
      }
      await navigator.share({ files: [file], title: built.safeName });
      setExportOpen(false);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      if (exportToken.current === token) {
        setError(
          e instanceof Error ? e.message : "Could not share this photo.",
        );
      }
    } finally {
      if (exportToken.current === token) {
        setBusy(false);
        setExportProgress("");
      }
    }
  }
  const modeModified: Record<(typeof colorModes)[number], boolean> = {
    Basic: fields.Color.some((k) => edit.adjustments[k] !== 0),
    HSL: hslKeys.some((k) => edit.adjustments[k] !== 0),
    "Tone Curve":
      !!edit.curves || curveKeys.some((k) => edit.adjustments[k] !== 0),
    Grading: gradingKeys.some((k) => edit.adjustments[k] !== 0),
    Effects: effectKeys.some((k) => edit.adjustments[k] !== 0),
  };
  const toolModified: Record<Tool, boolean> = {
    Retouch: !!edit.retouch?.length,
    Detail: edit.adjustments.sharpening !== 0,
    Light:
      modeModified["Tone Curve"] ||
      fields.Light.some((k) => edit.adjustments[k] !== 0),
    Color:
      modeModified.Basic ||
      modeModified.HSL ||
      modeModified.Grading ||
      modeModified.Effects,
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
            : viewport.pannable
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
          ? Math.max(
              0,
              Math.min(
                100,
                Math.round((active.fx - (dx / slackX) * 100) * 10) / 10,
              ),
            )
          : active.fx;
      const nextY =
        slackY > 0.5
          ? Math.max(
              0,
              Math.min(
                100,
                Math.round((active.fy - (dy / slackY) * 100) * 10) / 10,
              ),
            )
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
      <button
        aria-label="Product Studio"
        title="Product Studio"
        disabled={!bitmap}
        onClick={() => setProductStudioOpen(true)}
      >
        <PackageOpen size={19} aria-hidden="true" />
        <span>Product Studio</span>
      </button>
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
        <span>Edit Recipe</span>
      </button>
      <button
        aria-label="History &amp; Snapshots"
        title="History &amp; Snapshots"
        onClick={() => setHistoryOpen(true)}
      >
        <History size={19} aria-hidden="true" />
        <span>History</span>
      </button>
      <button
        aria-label="Checkpoints"
        title="Versions and checkpoints"
        onClick={() => setVersionsOpen(true)}
      >
        <Milestone size={19} aria-hidden="true" />
        <span>Versions</span>
      </button>
    </>
  );
  const curveOpen = tool === "Light" && mode === "Tone Curve";
  const group: AdjustmentGroupId = curveOpen
    ? "Tone Curve"
    : tool === "Light"
      ? "Light"
      : mode === "Basic"
        ? "Color"
        : mode;
  function categoryReset() {
    if (tool === "Retouch") {
      if (edit.retouch?.length && window.confirm("Remove all retouch spots?"))
        commit({ ...current.current, retouch: [] });
      return;
    }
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
    if (curveOpen && edit.curves) {
      const next = { ...edit, adjustments: { ...edit.adjustments } };
      delete next.curves;
      for (const key of curveKeys) next.adjustments[key] = 0;
      commit(next);
      return;
    }
    resetFields(
      (!curveOpen && tool !== "Color") || mode === "Basic"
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
  const canRestore =
    recoveryDraft &&
    !recoveryConflict(recoveryDraft, session.project) &&
    edit === session.project.edit &&
    name === session.project.name;
  return (
    <div className="editor-shell">
      {autosave.error && (
        <div className="storage-warning" role="alert">
          {autosave.error}
          <button onClick={() => void autosave.flush()}>Retry</button>
          <button onClick={() => void backup()}>Download unsaved .beti</button>
        </div>
      )}
      {recoveryDraft && (
        <div className="recovery-banner" role="status">
          <span>
            {canRestore
              ? "Unsaved changes available"
              : "Edits differ. Download the draft to restore as a separate project"}{" "}
            ({new Date(recoveryDraft.updatedAt).toLocaleString()}).
          </span>
          <div className="recovery-banner-actions">
            {canRestore && (
              <button
                type="button"
                className="button primary"
                onClick={async () => {
                  const nextName = recoveryName(recoveryDraft, session.project);
                  commit(recoveryDraft.edit, "Restore edits");
                  if (nextName !== name) {
                    setName(nextName);
                    autosave.change({ name: nextName });
                  }
                  setRecoveryDraft(null);
                  if (await autosave.flush()) {
                    removePresentedDraft(recoveryDraft);
                    setToast("Recovered unsaved edits");
                  }
                }}
              >
                Restore edits
              </button>
            )}
            <button
              type="button"
              className="button"
              onClick={() =>
                downloadBackup(
                  session.source,
                  recoveryDraft.name,
                  recoveryDraft.edit,
                ).catch(() =>
                  setToast(
                    "Could not download the draft. It is still saved locally.",
                  ),
                )
              }
            >
              Download draft .beti
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                if (
                  !window.confirm(
                    "Discard this local draft? This cannot be undone.",
                  )
                )
                  return;
                if (!removePresentedDraft(recoveryDraft)) {
                  setToast(
                    "Draft changed or storage unavailable. Reopen the project.",
                  );
                  return;
                }
                setRecoveryDraft(null);
              }}
            >
              Discard draft
            </button>
            <button
              type="button"
              className="button"
              onClick={() => setRecoveryDraft(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      <EditorToolbar
        name={name}
        autosaveStatus={autosave.status}
        canUndo={history.length > 0}
        canRedo={redo.length > 0}
        compare={compare}
        showingOriginal={showingOriginal}
        splitOpen={splitOpen}
        canExport={Boolean(bitmap)}
        onBack={() => void autosave.leave(onBack)}
        onNameChange={(n) => {
          setName(n);
          if (n.trim()) autosave.change({ name: n.trim() });
        }}
        onNameBlur={() => setName(name.trim() || autosave.name())}
        onUndo={undo}
        onRedo={forward}
        onToggleCompare={() => {
          const next = !compare;
          setCompare(next);
          if (next) setSplitOpen(false);
        }}
        onToggleSplit={() => {
          const next = !splitOpen;
          setSplitOpen(next);
          if (next) {
            setCompare(false);
            setPickingWb(false);
          }
        }}
        onOpenHelp={() => setHelpOpen(true)}
        onImport={() => void autosave.leave(onImport)}
        onOpenExport={() => {
          setExportProgress("");
          setError("");
          if (!customFilename)
            setFilename((name.trim() || "betistudio") + "-edited");
          setExportOpen(true);
        }}
      />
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
              aria-pressed={tool === toolName && panel}
              className={tool === toolName ? "active" : ""}
              onClick={() => chooseTool(toolName)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{toolName === "Brush" ? "Masking" : toolName}</span>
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
            data-zoomed={viewport.pannable || spacePan}
            data-reframe={canReframe || undefined}
            data-eyedropper={pickingWb || undefined}
            data-painting={painting}
            {...(pickingWb ? {} : canReframe ? cropEvents : viewport.events)}
            {...(painting ? brush.events : {})}
            onPointerDownCapture={(e) => {
              tapStart.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={(e) => {
              if (
                pick &&
                !showingOriginal &&
                !splitOpen &&
                canvas.current &&
                !pickingWb
              ) {
                if (
                  !tapStart.current ||
                  Math.hypot(
                    tapStart.current.x - e.clientX,
                    tapStart.current.y - e.clientY,
                  ) > 5
                )
                  return;
                const box = canvas.current.getBoundingClientRect();
                const x = (e.clientX - box.left) / box.width,
                  y = (e.clientY - box.top) / box.height;
                if (x < 0 || x >= 1 || y < 0 || y >= 1) return;
                if (pick === "inspect" || pick === "range") {
                  const request = ++pickRequest.current;
                  const pending = clean.current;
                  void pending
                    ?.then((out) => {
                      if (
                        !out ||
                        pending !== clean.current ||
                        request !== pickRequest.current
                      )
                        return;
                      const c = sampleCanvasColor(
                        out,
                        Math.floor(x * out.width),
                        Math.floor(y * out.height),
                        0,
                      );
                      if (!c) {
                        setToast("Transparent pixel");
                        return;
                      }
                      const { r, g, b, hex } = c;
                      setReading(hex + " RGB (" + [r, g, b].join(", ") + ")");
                      setToast(hex + " RGB (" + [r, g, b].join(", ") + ")");
                      if (pick === "range") {
                        brush.controls.insert({
                          kind: "Color",
                          r,
                          g,
                          b,
                          tolerance: 35,
                          feather: 15,
                        });
                        setPick(null);
                      }
                    })
                    .catch(() => setToast("Preview unavailable"));
                } else if (!source) setSource({ x, y });
                else if ((edit.retouch?.length ?? 0) < 1000)
                  commit(
                    {
                      ...edit,
                      retouch: [
                        ...(edit.retouch ?? []),
                        {
                          ...spot,
                          id: crypto.randomUUID(),
                          mode: pick,
                          sourceX: source.x,
                          sourceY: source.y,
                          targetX: x,
                          targetY: y,
                        },
                      ],
                    },
                    pick === "clone" ? "Clone spot" : "Heal spot",
                  );
                else setToast("Spot limit reached");
                return;
              }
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
              const pt = matrix.current
                .inverse()
                .transformPoint({ x: cx, y: cy });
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
            {pick && source && canvasBox && (
              <span
                aria-label="Spot source"
                style={{
                  position: "absolute",
                  pointerEvents: "none",
                  width: 14,
                  height: 14,
                  border: "2px solid white",
                  boxShadow: "0 0 0 1px black",
                  borderRadius: "50%",
                  left: canvasBox.left + source.x * canvasBox.width - 7,
                  top: canvasBox.top + source.y * canvasBox.height - 7,
                }}
              />
            )}
            {tool === "Crop" &&
              bitmap &&
              !showingOriginal &&
              !splitOpen &&
              canvasBox &&
              !pixelZoom &&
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
            {painting && brushCursor && !brush.controls.mask.gradient && (
              <span
                className={
                  "brush-cursor" + (brush.mode === "Erase" ? " is-erase" : "")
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
            {splitOpen && !showingOriginal && bitmap && canvasBox && (
              <CompareOverlay
                canvasBox={canvasBox}
                splitPos={splitPos}
                onSplitPosChange={setSplitPos}
                getStageRect={() =>
                  canvas.current?.parentElement?.getBoundingClientRect() ?? null
                }
              />
            )}
            {!bitmap && !error && (
              <span className="stage-loading">Loading photo…</span>
            )}
          </div>
          <div className="stage-bottom">
            <span>
              {compareSnapshot
                ? `Comparing: ${compareSnapshot.name}`
                : viewport.oneToOne
                  ? "1:1 Pixels"
                  : "Preview"}
            </span>
            <div className="zoom">
              <IconButton label="Zoom out" onClick={() => viewport.step(-0.25)}>
                <Minus size={15} />
              </IconButton>
              <span>
                {pixelZoom
                  ? viewport.zoom + "%"
                  : displayZoom === null
                    ? "Fit"
                    : displayZoom + "%"}
              </span>
              <IconButton label="Zoom in" onClick={() => viewport.step(0.25)}>
                <Plus size={15} />
              </IconButton>
              <button
                type="button"
                className={"icon-btn" + (viewport.oneToOne ? " pressed" : "")}
                style={{
                  width: "auto",
                  padding: "0 6px",
                  fontSize: 11,
                  fontWeight: 700,
                }}
                aria-pressed={viewport.oneToOne}
                title="True 1:1 pixel inspection (1)"
                onClick={togglePixels}
              >
                1:1
              </button>
              <IconButton
                label="Fit photo"
                onClick={() => {
                  viewport.reset();
                }}
              >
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
              <h2>{tool === "Brush" ? "Masking" : tool}</h2>
            </div>
            <div>
              {(tool === "Light" || tool === "Color") && (
                <button
                  type="button"
                  className="reset-link"
                  aria-pressed={disabledGroups.has(group)}
                  onClick={() => {
                    const gid = group;
                    setDisabledGroups((prev) => {
                      const next = new Set(prev);
                      if (next.has(gid)) next.delete(gid);
                      else next.add(gid);
                      return next;
                    });
                  }}
                >
                  {disabledGroups.has(group) ? "Enable" : "Bypass"}
                </button>
              )}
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
              {tool === "Light" && (
                <div className="color-tabs">
                  <button
                    aria-pressed={!curveOpen}
                    onClick={() => setMode("Basic")}
                  >
                    Tone
                  </button>
                  <button
                    aria-pressed={curveOpen}
                    onClick={() => setMode("Tone Curve")}
                  >
                    Tone Curve
                    {modeModified["Tone Curve"] && (
                      <i className="edit-dot" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
              {tool === "Color" && (
                <div className="color-tabs modes">
                  {colorModes.map((tab) => (
                    <button
                      key={tab}
                      aria-pressed={tab === mode}
                      onClick={() => {
                        if (tab === "Tone Curve") chooseTool("Light");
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
              {tool === "Detail" && (
                <div className="quick-edit-actions">
                  <button
                    type="button"
                    disabled={!bitmap}
                    onClick={() => setAdvancedToolsOpen(true)}
                  >
                    Denoise / LUT…
                  </button>
                </div>
              )}
              {tool === "Detail" && (
                <p className="group-help">
                  Sharpening follows Color bypass. Color is{" "}
                  {disabledGroups.has("Color") ? "bypassed" : "enabled"}.
                </p>
              )}
              {tool === "Color" && mode === "Basic" && (
                <div className="wb-bar">
                  <button
                    type="button"
                    className={
                      "button wb-picker" + (pickingWb ? " pressed" : "")
                    }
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
              {tool === "Retouch" ? (
                <section className="retouch-controls">
                  <p className="group-help">
                    Choose a tool, then tap the photo. Undo removes the last
                    edit.
                  </p>
                  <div className="quick-edit-actions">
                    {(["inspect", "heal", "clone"] as const).map((m) => (
                      <button
                        key={m}
                        aria-pressed={pick === m}
                        onClick={() => startPick(m)}
                      >
                        {
                          {
                            inspect: "Inspect color",
                            heal: "Heal spot",
                            clone: "Clone stamp",
                          }[m]
                        }
                      </button>
                    ))}
                  </div>
                  {reading && <output>Rendered pixel {reading}</output>}
                  {(pick === "clone" || pick === "heal") && (
                    <>
                      <p>
                        {source
                          ? "Tap targets or drag to pan."
                          : "Tap a source on the photo."}
                      </p>
                      <button
                        className="button"
                        onClick={() => setSource(null)}
                      >
                        Reselect source
                      </button>
                      {(["radiusPct", "opacity", "feather"] as const).map(
                        (k) => (
                          <label key={k}>
                            {k === "radiusPct" ? "Radius" : k} {spot[k]}%
                            <input
                              type="range"
                              min={
                                k === "radiusPct"
                                  ? 0.5
                                  : k === "opacity"
                                    ? 10
                                    : 0
                              }
                              max={k === "radiusPct" ? 15 : 100}
                              step={k === "radiusPct" ? 0.5 : 1}
                              value={spot[k]}
                              onChange={(e) =>
                                setSpot({ ...spot, [k]: +e.target.value })
                              }
                            />
                          </label>
                        ),
                      )}
                    </>
                  )}
                </section>
              ) : tool === "Brush" ? (
                <BrushPanel
                  pickColor={() => startPick("range")}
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
                    {slackX > 0.5 && frameControl("x", "Horizontal position")}
                    {slackY > 0.5 && frameControl("y", "Vertical position")}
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
              ) : (tool === "Color" || tool === "Light") && mode !== "Basic" ? (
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
                              <AdjustmentNumber
                                name={label(key)}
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
                                begin={begin}
                                end={end}
                                change={(value) => setValue(key, value)}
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
                            onWheel={(e) => {
                              if (document.activeElement !== e.currentTarget)
                                return;
                              e.preventDefault();
                              const baseStep = key === "exposure" ? 0.05 : 1;
                              const step = e.shiftKey ? baseStep : baseStep * 2;
                              const minVal =
                                key === "exposure"
                                  ? -3
                                  : key === "sharpening"
                                    ? 0
                                    : -100;
                              const maxVal = key === "exposure" ? 3 : 100;
                              const dir = e.deltaY < 0 ? 1 : -1;
                              const nextVal = Math.max(
                                minVal,
                                Math.min(
                                  maxVal,
                                  Number(
                                    (
                                      edit.adjustments[key] +
                                      dir * step
                                    ).toFixed(2),
                                  ),
                                ),
                              );
                              commit({
                                ...current.current,
                                adjustments: {
                                  ...current.current.adjustments,
                                  [key]: nextVal,
                                },
                              });
                            }}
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
              {curveOpen && (
                <PointCurve
                  edit={edit}
                  begin={begin}
                  end={end}
                  commit={commit}
                  change={update}
                />
              )}
              {pick && (
                <div className="quick-edit-actions">
                  <button onClick={() => startPick(null)}>Done sampling</button>
                </div>
              )}
              {androidPhotos && (
                <details className="backup-option">
                  <summary>Import photo</summary>
                  <PhotoSources
                    pick={(source) => void autosave.leave(() => onImport(source))}
                  />
                </details>
              )}
              <details className="backup-option">
                <summary>Selective copy and paste</summary>
                <div className="quick-edit-actions" style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    onClick={() => setSelectiveMode("copy")}
                  >
                    Selective copy…
                  </button>
                  <button
                    type="button"
                    disabled={!loadSelectiveClipboard()}
                    onClick={() => setSelectiveMode("paste")}
                  >
                    Selective paste…
                  </button>
                </div>
              </details>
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
              <button
                className="danger"
                title="Reset all edits (Undo available)"
                onClick={() => commit(initialEdit())}
              >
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
            aria-pressed={tool === toolName && panel}
            className={tool === toolName ? "active" : ""}
            onClick={() => chooseTool(toolName)}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{toolName === "Brush" ? "Masking" : toolName}</span>
            {toolModified[toolName] && (
              <i className="edit-dot" aria-hidden="true" />
            )}
          </button>
        ))}
        {lookTools}
      </nav>
      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
      {productStudioOpen && bitmap && (
        <ProductStudioDialog
          bitmap={bitmap}
          edit={effectiveEdit}
          projectName={name}
          onClose={() => {
            setProductStudioOpen(false);
            if (initialStudio)
              requestAnimationFrame(() => {
                if (document.activeElement === document.body)
                  document
                    .querySelector<HTMLElement>(".editor-bar .icon-btn")
                    ?.focus();
              });
          }}
        />
      )}
      {advancedToolsOpen && (
        <AdvancedToolsDialog
          edit={current.current}
          begin={begin}
          end={end}
          onChange={(next, lbl) =>
            interacting ? update(next) : commit(next, lbl)
          }
          onClose={() => setAdvancedToolsOpen(false)}
        />
      )}
      {historyOpen && (
        <HistorySnapshotsDialog
          projectForHistory={autosave.projectForHistory}
          projectId={session.project.id}
          currentEdit={current.current}
          historyEntries={historyEntries}
          redoEntries={redoEntries}
          compareSnapshotId={compareSnapshot?.id ?? null}
          onJumpHistory={jumpHistory}
          onApplySnapshot={(snapEdit, snapName) => {
            commit(snapEdit, `Snapshot: ${snapName}`);
            setToast(`Restored snapshot "${snapName}"`);
          }}
          onCompareSnapshot={(snap) => {
            setCompareSnapshot(snap);
            if (!snap) setSplitOpen(false);
            if (snap) {
              setSplitOpen(true);
              setCompare(false);
              setToast(`Comparing with "${snap.name}"`);
            }
          }}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {selectiveMode && (
        <SelectiveCopyDialog
          mode={selectiveMode}
          initialCategories={
            selectiveMode === "paste"
              ? (loadSelectiveClipboard()?.categories ?? ["light", "color"])
              : [
                  "light",
                  "whiteBalance",
                  "color",
                  "hsl",
                  "curves",
                  "grading",
                  "effects",
                ]
          }
          onConfirm={(cats: CopyCategory[]) => {
            if (selectiveMode === "copy") {
              const payload = extractSelectiveCopy(current.current, cats);
              saveSelectiveClipboard(payload);
              setToast(
                `Copied ${cats.length} group${cats.length === 1 ? "" : "s"}`,
              );
            } else {
              const clip = loadSelectiveClipboard();
              if (!clip) return;
              commit(
                applySelectivePaste(current.current, clip, cats),
                `Selective paste (${cats.length} groups)`,
              );
              setToast(
                `Pasted ${cats.length} group${cats.length === 1 ? "" : "s"}`,
              );
            }
          }}
          onClose={() => setSelectiveMode(null)}
        />
      )}
      {versionsOpen && (
        <VersionsDialog
          projectForHistory={autosave.projectForHistory}
          projectId={session.project.id}
          currentEdit={current.current}
          onRestore={(restoredEdit, label) => {
            commit(restoredEdit);
            setToast(`Restored "${label}"`);
          }}
          onClose={() => setVersionsOpen(false)}
        />
      )}
      {library && bitmap && (
        <Looks
          image={bitmap}
          edit={edit}
          start={library}
          onPreview={setLookPreview}
          close={() => {
            setLookPreview(undefined);
            setLibrary(null);
          }}
          onApply={(adjustments) => {
            setCompare(false);
            commit({ ...current.current, adjustments });
          }}
        />
      )}
      {exportOpen && (
        <ExportDialog
          crop={crop}
          exportPreviewUrl={exportPreviewUrl}
          filename={filename}
          zipPattern={zipPattern}
          zipArchive={zipArchive}
          format={format}
          size={size}
          longEdge={longEdge}
          quality={quality}
          frameStyle={frameStyle}
          matteColor={matteColor}
          brandKit={brandKit}
          onKit={(kit) => {
            setBrandKit(kit);
            setApplyBrand(hasBrandContent(kit));
          }}
          applyBrand={applyBrand}
          invalid={invalid}
          output={output}
          estimatedBytes={estimatedBytes}
          enlarged={Boolean(
            crop &&
            size === "custom" &&
            longEdge > Math.max(crop.width, crop.height),
          )}
          busy={busy}
          progressLabel={exportProgress || error}
          clearResult={() => { setExportProgress(""); setError(""); }}
          canShareFiles={canShareFiles}
          targetSizeKB={targetSizeKB}
          onTargetSizeKBChange={setTargetSizeKB}
          onExportMultiSize={(profiles) => void handleExportMultiSize(profiles)}
          onClose={() => setExportOpen(false)}
          onCancelExport={cancelExport}
          onBackup={() => void backup()}
          onFilenameChange={(v) => {
            setCustomFilename(true);
            setFilename(v);
          }}
          onFormatChange={setFormat}
          onSizeChange={setSize}
          onLongEdgeChange={setLongEdge}
          onQualityChange={setQuality}
          onFrameStyleChange={(nextStyle) => {
            setFrameStyle(nextStyle);
            if (nextStyle === "marketplace-1x1") setMatteColor("white");
          }}
          onMatteColorChange={setMatteColor}
          onApplyBrandChange={setApplyBrand}
          onShare={() => void sharePhoto()}
          onDownload={() => void exportPhoto()}
        />
      )}
    </div>
  );
}
