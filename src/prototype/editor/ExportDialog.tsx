import { loadBrandKits } from "../../brandKits";
import { useEffect, useRef, useState } from "react";
import { outputSize } from "../../engine";
import { Share2 } from "lucide-react";
import {
  hasBrandContent,
  type BrandKitConfig,
  type FrameStyle,
  type MatteColor,
} from "../../brand";
import { DEFAULT_EXPORT_PROFILES, type ExportProfile } from "../../multiExport";

export function ExportDialog({
  crop,
  exportPreviewUrl,
  filename,
  format,
  size,
  longEdge,
  quality,
  frameStyle,
  matteColor,
  brandKit,
  onKit,
  applyBrand,
  invalid,
  output,
  estimatedBytes,
  enlarged,
  busy,
  progressLabel,
  canShareFiles,
  targetSizeKB,
  onTargetSizeKBChange,
  onExportMultiSize,
  onClose,
  onCancelExport,
  onBackup,
  onFilenameChange,
  onFormatChange,
  onSizeChange,
  onLongEdgeChange,
  onQualityChange,
  onFrameStyleChange,
  onMatteColorChange,
  onApplyBrandChange,
  onShare,
  onDownload,
}: {
  crop: { width: number; height: number } | null;
  exportPreviewUrl: string;
  filename: string;
  format: string;
  size: string;
  longEdge: number;
  quality: number;
  frameStyle: FrameStyle;
  matteColor: MatteColor;
  brandKit: BrandKitConfig;
  onKit: (kit: BrandKitConfig) => void;
  applyBrand: boolean;
  invalid: boolean;
  output: { width: number; height: number } | null;
  estimatedBytes: number | null;
  enlarged: boolean;
  busy: boolean;
  progressLabel: string;
  canShareFiles: boolean;
  targetSizeKB: number;
  onTargetSizeKBChange: (kb: number) => void;
  onExportMultiSize: (profiles: ExportProfile[]) => void;
  onClose: () => void;
  onCancelExport: () => void;
  onBackup: () => void;
  onFilenameChange: (next: string) => void;
  onFormatChange: (next: string) => void;
  onSizeChange: (next: string) => void;
  onLongEdgeChange: (next: number) => void;
  onQualityChange: (next: number) => void;
  onFrameStyleChange: (next: FrameStyle) => void;
  onMatteColorChange: (next: MatteColor) => void;
  onApplyBrandChange: (next: boolean) => void;
  onShare: () => void;
  onDownload: () => void;
}) {
  const profiles: ExportProfile[] = [...DEFAULT_EXPORT_PROFILES];
  if (crop) {
    profiles.push(
      {
        id: "original",
        label: "Original resolution",
        fit: "source",
        matte: matteColor,
        ...outputSize(crop, Infinity),
      },
      {
        id: "custom",
        label: "Custom (" + longEdge + " px long edge)",
        fit: "source",
        matte: matteColor,
        ...(Number.isInteger(longEdge) && longEdge > 0
          ? outputSize(crop, longEdge, true)
          : { width: 0, height: 0 }),
      },
    );
  }
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([
    "marketplace-1200",
    "portrait-1080x1350",
    "story-1080x1920",
  ]);

  const [kits] = useState(loadBrandKits);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="export-dialog"
      aria-labelledby="export-title"
      onCancel={(e) => {
        e.preventDefault();
        if (busy) onCancelExport();
        else onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="export-dialog-inner">
        <h2 id="export-title">Export photo</h2>
        {exportPreviewUrl && (
          <div className="export-preview-box">
            <img src={exportPreviewUrl} alt="Export layout and frame preview" />
          </div>
        )}
        <details className="backup-option">
          <summary>Project backup</summary>
          <p>
            Includes your original photo, its metadata and editable settings.
            Restore the .beti file from Home.
          </p>
          <button className="button" disabled={busy} onClick={onBackup}>
            Download backup
          </button>
        </details>
        <label>
          File name
          <input
            value={filename}
            onChange={(e) => onFilenameChange(e.target.value)}
          />
        </label>
        <label>
          Format
          <select
            value={format}
            onChange={(e) => onFormatChange(e.target.value)}
          >
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        <label>
          Long edge
          <select value={size} onChange={(e) => onSizeChange(e.target.value)}>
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
              onChange={(e) => onLongEdgeChange(Number(e.target.value))}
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
              onChange={(e) => onQualityChange(Number(e.target.value))}
            />
          </label>
        )}
        <label>
          Layout &amp; social template
          <select
            aria-label="Social frame & border"
            value={frameStyle}
            onChange={(e) => onFrameStyleChange(e.target.value as FrameStyle)}
          >
            <option value="none">None (exact photo)</option>
            <option value="polaroid-4x5">Polaroid 4:5 caption card</option>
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
                  onClick={() => onMatteColorChange(c)}
                >
                  {title}
                </button>
              ))}
            </div>
          </div>
        )}
        {kits.length > 1 && (
          <label>
            Export Brand Kit
            <select
              defaultValue={kits.find((k) => k.isDefault)?.id}
              onChange={(e) => {
                const kit = kits.find((k) => k.id === e.target.value);
                if (kit) onKit(kit);
              }}
            >
              {kits.map((k) => (
                <option value={k.id} key={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {hasBrandContent(brandKit) && (
          <label className="export-brand-toggle">
            <input
              type="checkbox"
              checked={applyBrand}
              onChange={(e) => onApplyBrandChange(e.target.checked)}
            />
            <span>
              Include Brand Kit watermark
              {brandKit.text.trim() ? ` (${brandKit.text.trim()})` : ""}
            </span>
          </label>
        )}
        <details className="backup-option">
          <summary>Target file size &amp; multi-size ZIP</summary>
          <label>
            Target file size (JPEG/WebP)
            <select
              value={String(targetSizeKB)}
              onChange={(e) => onTargetSizeKBChange(Number(e.target.value))}
            >
              <option value="0">Off (use quality slider)</option>
              <option value="500">Max 500 KB</option>
              <option value="1024">Max 1 MB</option>
              <option value="2048">Max 2 MB</option>
              <option value="5120">Max 5 MB</option>
            </select>
          </label>
          {format === "image/png" && targetSizeKB > 0 && (
            <p>
              PNG is lossless and ignores quality reduction. Switch to JPEG or
              WebP to enforce a target file size.
            </p>
          )}
          <div style={{ marginTop: 10 }}>
            <strong style={{ fontSize: 12 }}>Multi-size ZIP profiles</strong>
            {profiles.map((p) => (
              <label key={p.id} className="export-brand-toggle">
                <input
                  type="checkbox"
                  checked={selectedProfiles.includes(p.id)}
                  onChange={() =>
                    setSelectedProfiles((prev) =>
                      prev.includes(p.id)
                        ? prev.filter((x) => x !== p.id)
                        : [...prev, p.id],
                    )
                  }
                />
                <span>{p.label}</span>
              </label>
            ))}
            <button
              type="button"
              className="button"
              disabled={busy || !selectedProfiles.length}
              onClick={() =>
                onExportMultiSize(
                  profiles.filter((p) => selectedProfiles.includes(p.id)),
                )
              }
            >
              Export {selectedProfiles.length} sizes as ZIP
            </button>
          </div>
        </details>
        <p role="status">
          {progressLabel
            ? progressLabel
            : invalid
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
          {!busy && enlarged ? "Enlarged from source." : ""}
        </p>
        <div className="export-actions">
          <button className="button" onClick={busy ? onCancelExport : onClose}>
            {busy ? "Cancel export" : "Cancel"}
          </button>
          {canShareFiles && (
            <button
              type="button"
              className="button"
              onClick={onShare}
              disabled={busy || invalid}
            >
              <Share2 size={15} aria-hidden="true" /> Share
            </button>
          )}
          <button
            className="button primary"
            onClick={onDownload}
            disabled={busy || invalid}
          >
            {busy ? "Exporting…" : "Download"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
