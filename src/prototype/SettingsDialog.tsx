import { useEffect, useRef, useState } from "react";
import { Archive, Download, HardDrive, Settings2, Upload, X } from "lucide-react";
import { looks, stars } from "../projects";
import {
  loadPrefs,
  parsePresetBundle,
  savePrefs,
  serializePresetBundle,
  type BetiPrefs,
  type ExportFormat,
  type StageTone,
} from "../prefs";

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

export function SettingsDialog({
  projectCount,
  onClose,
  onChangePrefs,
}: {
  projectCount: number;
  onClose: () => void;
  onChangePrefs?: (prefs: BetiPrefs) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [prefs, setPrefs] = useState<BetiPrefs>(() => loadPrefs());
  const [usageText, setUsageText] = useState("Checking browser storage…");
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [customCount, setCustomCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    looks
      .count()
      .then((n) => {
        if (alive) setCustomCount(n);
      })
      .catch(() => {});

    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then(({ usage, quota }) => {
          if (!alive) return;
          if (typeof usage === "number" && typeof quota === "number" && quota > 0) {
            setUsageText(
              `${formatBytes(usage)} used of ${formatBytes(quota)} browser quota`,
            );
          } else if (typeof usage === "number") {
            setUsageText(`${formatBytes(usage)} used in this browser`);
          } else {
            setUsageText("Storage usage estimate unavailable in this browser.");
          }
        })
        .catch(() => {
          if (alive)
            setUsageText("Storage usage estimate unavailable in this browser.");
        });
    } else {
      setUsageText("Storage usage estimate unavailable in this browser.");
    }

    if (navigator.storage?.persisted) {
      navigator.storage
        .persisted()
        .then((p) => {
          if (alive) setPersisted(p);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, []);

  function updatePrefs(patch: Partial<BetiPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
    onChangePrefs?.(next);
  }

  async function requestPersistence() {
    setError("");
    setNotice("");
    if (!navigator.storage?.persist) {
      setError("Persistent storage request is not supported by this browser.");
      return;
    }
    try {
      const granted = await navigator.storage.persist();
      setPersisted(granted);
      setNotice(
        granted
          ? "Persistent storage enabled for BetiStudio."
          : "Browser kept standard storage rules. Back up important projects as .beti files.",
      );
    } catch {
      setError("Could not change storage persistence.");
    }
  }

  async function exportPresets() {
    setError("");
    setNotice("");
    try {
      const custom = await looks.toArray();
      const favs = (await stars.toArray()).map((s) => s.id);
      const json = serializePresetBundle(custom, favs);
      const url = URL.createObjectURL(
        new Blob([json], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "betistudio-presets.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setNotice(
        `Exported ${custom.length} custom preset${custom.length === 1 ? "" : "s"} and ${favs.length} favorite${favs.length === 1 ? "" : "s"}.`,
      );
    } catch {
      setError("Could not export preset library.");
    }
  }

  async function importPresets(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    try {
      const text = await file.text();
      const bundle = parsePresetBundle(text);
      if (bundle.looks.length) await looks.bulkPut(bundle.looks);
      if (bundle.favorites.length) {
        await stars.bulkPut(bundle.favorites.map((id) => ({ id })));
      }
      setCustomCount(await looks.count());
      setNotice(
        `Imported ${bundle.looks.length} custom preset${bundle.looks.length === 1 ? "" : "s"} and ${bundle.favorites.length} favorite${bundle.favorites.length === 1 ? "" : "s"}.`,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not import preset backup.",
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog"
      aria-label="Settings"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <Settings2 size={18} aria-hidden="true" />
        <h2>Settings</h2>
        <button aria-label="Close settings" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <section className="settings-card">
          <h3>
            <HardDrive size={16} aria-hidden="true" /> Local browser storage
          </h3>
          <p className="settings-stat">
            {projectCount} saved project{projectCount === 1 ? "" : "s"} ·{" "}
            {customCount} custom preset{customCount === 1 ? "" : "s"}
          </p>
          <p>{usageText}</p>
          <div className="look-actions">
            {persisted ? (
              <span className="persist-badge">Persistent storage active</span>
            ) : (
              <button onClick={() => void requestPersistence()}>
                Keep storage persistent
              </button>
            )}
          </div>
        </section>

        <section className="settings-card">
          <h3>
            <Archive size={16} aria-hidden="true" /> Preset library backup
          </h3>
          <p>
            Project .beti backups carry one photo and its edits. Export your
            custom presets and starred favorites separately to move them across
            browsers.
          </p>
          <div className="look-actions">
            <button onClick={() => void exportPresets()}>
              <Download size={15} aria-hidden="true" /> Export presets
            </button>
            <button onClick={() => fileInput.current?.click()}>
              <Upload size={15} aria-hidden="true" /> Import presets
            </button>
            <input
              hidden
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void importPresets(f);
              }}
            />
          </div>
        </section>

        <section className="settings-card">
          <h3>Editor &amp; export defaults</h3>
          <div className="settings-field">
            <span>Editor stage backdrop</span>
            <div className="color-tabs" role="group" aria-label="Editor stage backdrop">
              {(
                [
                  ["neutral", "Neutral gray"],
                  ["linen", "Warm linen"],
                  ["dark", "Studio dark"],
                ] as [StageTone, string][]
              ).map(([tone, title]) => (
                <button
                  key={tone}
                  type="button"
                  aria-pressed={prefs.stageTone === tone}
                  onClick={() => updatePrefs({ stageTone: tone })}
                >
                  {title}
                </button>
              ))}
            </div>
          </div>
          <label>
            Default export format
            <select
              value={prefs.exportFormat}
              onChange={(e) =>
                updatePrefs({ exportFormat: e.target.value as ExportFormat })
              }
            >
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
          </label>
          {prefs.exportFormat !== "image/png" && (
            <label>
              Default export quality: {prefs.exportQuality}%
              <input
                type="range"
                min={50}
                max={100}
                value={prefs.exportQuality}
                onChange={(e) =>
                  updatePrefs({ exportQuality: Number(e.target.value) })
                }
              />
            </label>
          )}
        </section>

        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
      </div>
    </dialog>
  );
}
