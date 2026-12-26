import { useEffect, useRef } from "react";
import { Share2 } from "lucide-react";
import {
  hasBrandContent,
  type BrandKitConfig,
  type FrameStyle,
  type MatteColor,
} from "../../brand";

export function ExportDialog({
  exportPreviewUrl,
  filename,
  format,
  size,
  longEdge,
  quality,
  frameStyle,
  matteColor,
  brandKit,
  applyBrand,
  invalid,
  output,
  estimatedBytes,
  enlarged,
  busy,
  progressLabel,
  canShareFiles,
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
  exportPreviewUrl: string;
  filename: string;
  format: string;
  size: string;
  longEdge: number;
  quality: number;
  frameStyle: FrameStyle;
  matteColor: MatteColor;
  brandKit: BrandKitConfig;
  applyBrand: boolean;
  invalid: boolean;
  output: { width: number; height: number } | null;
  estimatedBytes: number | null;
  enlarged: boolean;
  busy: boolean;
  progressLabel: string;
  canShareFiles: boolean;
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
  const dialogRef = useRef<HTMLDialogElement>(null);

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
            <img
              src={exportPreviewUrl}
              alt="Export layout and frame preview"
            />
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
          <select value={format} onChange={(e) => onFormatChange(e.target.value)}>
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
        <p role="status">
          {busy && progressLabel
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
          <button
            className="button"
            onClick={busy ? onCancelExport : onClose}
          >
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
