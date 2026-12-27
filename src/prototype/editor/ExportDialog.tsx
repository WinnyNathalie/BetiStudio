import { useStudioDialog } from "../useStudioDialog";
import { loadBrandKits } from "../../brandKits";
import { useRef, useState } from "react";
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
  zipPattern,
  zipArchive,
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
  clearResult,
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
  zipPattern: string;
  zipArchive: string;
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
  clearResult: () => void;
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

  const [zip, setZip] = useState(false);
  const original = crop && outputSize(crop, Infinity);
  const reduced =
    original &&
    size !== "original" &&
    Math.max(original.width, original.height) >
      (size === "custom" ? longEdge : Number(size));
  const [kits] = useState(loadBrandKits);
  const [kitId, setKitId] = useState(kits.find((k) => k.isDefault)?.id);
  useStudioDialog(dialogRef);

  return (
    <dialog
      ref={dialogRef}
      className="export-dialog delivery"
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
        <nav aria-label="Export mode">
          {[false, true].map((multiple) => (
            <button
              className="button"
              key={String(multiple)}
              disabled={busy}
              aria-pressed={zip === multiple}
              onClick={() => {
                if (multiple !== zip) {
                  setZip(multiple);
                  clearResult();
                }
              }}
            >
              {multiple ? "Multi-size ZIP" : "Single photo"}
            </button>
          ))}
        </nav>
        <div className="export-preview-box">
          {zip ? (
            <div className="size-list">
              <strong>Selected outputs ({selectedProfiles.length})</strong>
              {profiles
                .filter((p) => selectedProfiles.includes(p.id))
                .map((p) => (
                  <p key={p.id}>
                    {p.label} &middot; {p.width} &times; {p.height} px
                  </p>
                ))}
              <p>Profiles set the layout. Single photo frames are excluded.</p>
            </div>
          ) : exportPreviewUrl ? (
            <img src={exportPreviewUrl} alt="Export layout and frame preview" />
          ) : (
            <span>Preparing preview</span>
          )}
        </div>
        <fieldset
          key={zip ? "zip" : "single"}
          className="delivery-options"
          disabled={busy}
          aria-label="Export settings"
          onChangeCapture={clearResult}
        >
          <label>
            {zip ? "ZIP entry naming pattern" : "File name"}
            <input
              value={zip ? zipPattern : filename}
              onChange={(e) => onFilenameChange(e.target.value)}
            />
          </label>
          {zip && <p>Archive: {zipArchive}. Each profile creates one file.</p>}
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
          {!zip && (
            <label>
              Long edge
              <select
                value={size}
                onChange={(e) => onSizeChange(e.target.value)}
              >
                <option value="1080">1080 px</option>
                <option value="2048">2048 px</option>
                <option value="original">Original resolution</option>
                <option value="custom">Custom</option>
              </select>
            </label>
          )}
          {((!zip && size === "custom") ||
            (zip && selectedProfiles.includes("custom"))) && (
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
          {!zip && (
            <>
              <label>
                Layout &amp; social template
                <select
                  aria-label="Social frame & border"
                  value={frameStyle}
                  onChange={(e) =>
                    onFrameStyleChange(e.target.value as FrameStyle)
                  }
                >
                  <option value="none">None (exact photo)</option>
                  <optgroup label="Portrait and square">
                    <option value="polaroid-4x5">
                      Polaroid 4:5 caption card
                    </option>
                    <option value="marketplace-1x1">
                      Marketplace 1:1 catalog square
                    </option>
                    <option value="social-4x5">
                      Instagram 4:5 portrait matte
                    </option>
                    <option value="social-1x1">Square 1:1 gallery matte</option>
                  </optgroup>
                  <optgroup label="Stories">
                    <option value="story-blur-9x16">
                      Story 9:16 blurred photo backdrop
                    </option>
                    <option value="social-9x16">Story 9:16 solid matte</option>
                  </optgroup>
                  <optgroup label="Borders">
                    <option value="border-4">Thin border (4%)</option>
                    <option value="border-8">Gallery matte (8%)</option>
                  </optgroup>
                </select>
              </label>
              <details className="frame-shapes">
                <summary>Compare social layouts</summary>
                <div>
                  {(["social-1x1", "social-4x5", "social-9x16"] as const).map(
                    (style) => {
                      const ratio = style.slice(7);
                      return (
                        <button
                          key={style}
                          type="button"
                          aria-pressed={frameStyle === style}
                          onClick={() => {
                            clearResult();
                            onFrameStyleChange(style);
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{ aspectRatio: ratio.replace("x", "/") }}
                          />
                          {ratio.replace("x", ":")}
                        </button>
                      );
                    },
                  )}
                </div>
              </details>
              {frameStyle !== "none" && frameStyle !== "story-blur-9x16" && (
                <div className="export-matte-tones">
                  <span>Matte color</span>
                  <div
                    className="color-tabs"
                    role="group"
                    aria-label="Matte color"
                  >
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
            </>
          )}
          {kits.length > 1 && (
            <label>
              Export Brand Kit
              <select
                value={kitId}
                onChange={(e) => {
                  const kit = kits.find((k) => k.id === e.target.value);
                  if (kit) {
                    setKitId(kit.id);
                    onKit(kit);
                  }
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
          <p>
            Size targets are best effort. Actual file size can exceed the
            target.
          </p>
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
              WebP to try a target file size.
            </p>
          )}
          {zip && (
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
        </fieldset>
        <div className="delivery-footer">
          <p role="status">
            {progressLabel
              ? progressLabel
              : zip
                ? selectedProfiles.length + " outputs in one ZIP"
                : invalid
                  ? "Choose a whole number from 1 to 10,000 px, up to 24 MP."
                  : output &&
                    output.width +
                      " × " +
                      output.height +
                      " px" +
                      (estimatedBytes
                        ? " · estimated " +
                          (estimatedBytes < 1024 * 1024
                            ? Math.max(1, Math.round(estimatedBytes / 1024)) +
                              " KB"
                            : (estimatedBytes / (1024 * 1024)).toFixed(1) +
                              " MB")
                        : "")}{" "}
            {!zip && !busy && !progressLabel && original && !invalid && (
              <>
                {" "}
                / Original crop {original.width} &times; {original.height} px.
                {reduced && (
                  <strong>
                    {" "}
                    Downscaled. Choose Original resolution for full size.
                  </strong>
                )}
              </>
            )}
            {!zip && !busy && enlarged ? "Enlarged from source." : ""}
          </p>
          <div className="export-actions">
            <button
              className="button"
              onClick={busy ? onCancelExport : onClose}
            >
              {busy ? "Cancel export" : "Cancel"}
            </button>
            {!zip && canShareFiles && (
              <button
                type="button"
                className="button"
                onClick={onShare}
                disabled={busy || invalid}
              >
                <Share2 size={15} aria-hidden="true" /> Share
              </button>
            )}
            {zip ? (
              <button
                type="button"
                className="button primary"
                disabled={busy || !selectedProfiles.length}
                onClick={() =>
                  onExportMultiSize(
                    profiles.filter((p) => selectedProfiles.includes(p.id)),
                  )
                }
              >
                Export {selectedProfiles.length} sizes as ZIP
              </button>
            ) : (
              <button
                className="button primary"
                onClick={onDownload}
                disabled={busy || invalid}
              >
                {busy ? "Exporting…" : "Download"}
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
