import { HelpDialog } from "./HelpDialog";
import { useStudioDialog } from "./useStudioDialog";
import { useEffect, useRef, useState } from "react";
import {
  Archive,
  Download,
  HardDrive,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  emptyRecycleBin,
  listDeletedProjects,
  getStorageBreakdown,
  importPresetLibrary,
  looks,
  stars,
  type StorageBreakdown,
} from "../projects";
import {
  loadPrefs,
  parsePresetBundle,
  savePrefs,
  serializePresetBundle,
  type BetiPrefs,
  type ExportFormat,
  type StageTone,
} from "../prefs";
import {
  buildWorkspaceArchive,
  restoreWorkspaceArchive,
  type WorkspaceConflictMode,
} from "../workspaceBackup";

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

const categories = [
  "Storage",
  "Backup and restore",
  "Editor and export",
  "Shortcuts",
] as const;

export function SettingsDialog({
  initialCategory,
  projectCount,
  onClose,
  onChangePrefs,
  onWorkspaceChanged,
}: {
  initialCategory: (typeof categories)[number];
  projectCount: number;
  onClose: () => void;
  onChangePrefs?: (prefs: BetiPrefs) => void;
  onWorkspaceChanged?: () => void;
}) {
  const [help, setHelp] = useState(false);
  const [category, setCategory] = useState(initialCategory);
  const body = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const workspaceInput = useRef<HTMLInputElement>(null);
  const workspaceAbort = useRef<AbortController | null>(null);
  const [prefs, setPrefs] = useState<BetiPrefs>(() => loadPrefs());
  const [usageText, setUsageText] = useState("Checking browser storage…");
  const [breakdown, setBreakdown] = useState<StorageBreakdown | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [customCount, setCustomCount] = useState(0);
  const [conflictMode, setConflictMode] =
    useState<WorkspaceConflictMode>("preserve");
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [workspaceStatus, setWorkspaceStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useStudioDialog(dialog);
  const cancel = useRef<HTMLButtonElement>(null);
  const previousAction = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (workspaceBusy) cancel.current?.focus();
    else if (previousAction.current) {
      previousAction.current.focus();
      previousAction.current = null;
    }
  }, [workspaceBusy]);

  useEffect(() => {
    let alive = true;
    looks
      .count()
      .then((n) => {
        if (alive) setCustomCount(n);
      })
      .catch(() => {});

    getStorageBreakdown()
      .then((b) => {
        if (alive) setBreakdown(b);
      })
      .catch(() => {});

    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then(({ usage, quota }) => {
          if (!alive) return;
          if (
            typeof usage === "number" &&
            typeof quota === "number" &&
            quota > 0
          ) {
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
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not export preset library.",
      );
    }
  }

  async function importPresets(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    try {
      const text = await file.text();
      const bundle = parsePresetBundle(text);
      await importPresetLibrary(bundle);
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

  async function exportWorkspace() {
    if (workspaceBusy) return;
    setError("");
    setNotice("");
    setWorkspaceBusy(true);
    setWorkspaceStatus("Preparing workspace backup…");
    const ctrl = new AbortController();
    workspaceAbort.current = ctrl;
    try {
      const {
        blob,
        projectCount: count,
        filename,
        omitted,
        warning,
      } = await buildWorkspaceArchive({
        approvePartial: (issues) =>
          window.confirm(
            "Unavailable projects and their history will be excluded:\n" +
              issues.join("\n") +
              "\nGenerate a partial backup?",
          ),
        signal: ctrl.signal,
        onProgress: (stage, done, total) =>
          setWorkspaceStatus(`${stage} (${done}/${total})`),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setPrefs(loadPrefs());
      setNotice(
        `Generated ${omitted.length ? "partial (" + omitted.length + " excluded)" : "complete"} workspace backup with ${count} project${count === 1 ? "" : "s"}. Store this file safely outside your browser. ${warning}`,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not export workspace backup.",
      );
    } finally {
      workspaceAbort.current = null;
      setWorkspaceBusy(false);
      setWorkspaceStatus("");
    }
  }

  async function importWorkspace(file?: File) {
    if (!file || workspaceBusy) return;
    setError("");
    setNotice("");
    setWorkspaceBusy(true);
    setWorkspaceStatus("Validating workspace archive…");
    const ctrl = new AbortController();
    workspaceAbort.current = ctrl;
    try {
      const res = await restoreWorkspaceArchive(file, {
        conflictMode,
        confirmedReplace:
          conflictMode === "replace" &&
          window.confirm(
            "Replace conflicting projects, originals, history, presets and settings? Existing changes to those records will be lost.",
          ),
        signal: ctrl.signal,
        onProgress: (stage, done, total) =>
          setWorkspaceStatus(`${stage} (${done}/${total})`),
      });
      setCustomCount(await looks.count());
      setBreakdown(await getStorageBreakdown());
      onWorkspaceChanged?.();
      setPrefs(loadPrefs());
      onChangePrefs?.(loadPrefs());
      setNotice(
        `Workspace records imported ${res.imported}, kept ${res.preserved}, replaced ${res.replaced}, skipped ${res.skipped}, failed ${res.failed}. ${res.omitted.length ? "Partial archive. Excluded projects: " + res.omitted.join(", ") : ""}`,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not restore workspace backup.",
      );
    } finally {
      workspaceAbort.current = null;
      setWorkspaceBusy(false);
      setWorkspaceStatus("");
    }
  }

  async function handleEmptyTrash() {
    setError("");
    setNotice("");
    try {
      const confirmed = await listDeletedProjects();
      if (
        !confirmed.length ||
        !window.confirm(
          "Permanently delete all projects in Trash (" +
            confirmed.length +
            ") and their originals? This cannot be undone.",
        )
      )
        return;
      const count = await emptyRecycleBin(confirmed);
      setBreakdown(await getStorageBreakdown());
      onWorkspaceChanged?.();
      if (!count) {
        setError(
          "Trash changed. Nothing was deleted. Review Trash and try again.",
        );
        return;
      }
      setNotice(
        `Permanently deleted ${count} trashed project${count === 1 ? "" : "s"}.`,
      );
    } catch {
      setError("Could not empty Trash.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog settings-workspace"
      aria-label="Settings"
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        if (workspaceBusy) event.preventDefault();
        else onClose();
      }}
      onClick={(e) => {
        if (!workspaceBusy && e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <Settings2 size={18} aria-hidden="true" />
        <h2>Settings</h2>
        <button
          disabled={workspaceBusy}
          aria-label="Close settings"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <nav aria-label="Settings categories">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            disabled={workspaceBusy}
            onClick={() => {
              setCategory(item);
              body.current?.scrollTo(0, 0);
            }}
          >
            {item}
          </button>
        ))}
      </nav>
      <div className="settings-body" ref={body}>
        <section className="settings-card" hidden={category !== "Storage"}>
          <h3>
            <HardDrive size={16} aria-hidden="true" /> Storage Manager
          </h3>
          <p className="settings-stat">
            {breakdown?.activeProjectCount ?? projectCount} active project
            {(breakdown?.activeProjectCount ?? projectCount) === 1
              ? ""
              : "s"} · {customCount} custom preset{customCount === 1 ? "" : "s"}
            {breakdown && breakdown.trashedProjectCount > 0
              ? ` · ${breakdown.trashedProjectCount} in Trash`
              : ""}
          </p>
          <h4>Browser estimate for this site</h4>
          <p>{usageText}</p>
          <p>
            Quota can change. It does not guarantee free disk space. Persistent
            storage reduces eviction risk. Keep a separate backup.
          </p>
          <h4>BetiStudio records</h4>
          {!breakdown && <p>Record sizes unavailable.</p>}
          {breakdown && (
            <div className="storage-breakdown">
              <span>
                Originals: {formatBytes(breakdown.activeOriginalBytes)}
              </span>
              <span>
                Thumbnails: {formatBytes(breakdown.activeThumbnailBytes)}
              </span>
              <span>Trash: {formatBytes(breakdown.trashedBytes)}</span>
              <span>
                Presets &amp; versions:{" "}
                {formatBytes(breakdown.presetAndVersionBytes)}
              </span>
            </div>
          )}
          <div className="look-actions">
            {persisted ? (
              <span className="persist-badge">Persistent storage active</span>
            ) : (
              <button onClick={() => void requestPersistence()}>
                Keep storage persistent
              </button>
            )}
            {breakdown && breakdown.trashedProjectCount > 0 && (
              <button type="button" onClick={() => void handleEmptyTrash()}>
                <Trash2 size={14} aria-hidden="true" /> Empty Trash
              </button>
            )}
          </div>
        </section>

        <section
          className="settings-card"
          hidden={category !== "Backup and restore"}
        >
          <h3>
            <Archive size={16} aria-hidden="true" /> Complete Workspace Backup
          </h3>
          <p>
            Export all projects, originals, folders, tags, version checkpoints,
            presets, and Brand Kit into one .betiworkspace archive.
            {prefs.lastBackupGeneratedAt
              ? ` Last backup file generated: ${new Date(prefs.lastBackupGeneratedAt).toLocaleDateString()}.`
              : " No workspace backup generated yet."}
          </p>
          <p>
            Preserve keeps matching local records. Replace overwrites conflicts
            after confirmation. For one editable photo use Restore .beti in
            Projects.
          </p>
          <label>
            Restore conflict handling
            <select
              disabled={workspaceBusy}
              value={conflictMode}
              onChange={(e) =>
                setConflictMode(e.target.value as WorkspaceConflictMode)
              }
            >
              <option value="preserve">
                Preserve existing projects (recommended)
              </option>
              <option value="replace">
                Replace matching projects &amp; settings
              </option>
            </select>
          </label>
          <div className="look-actions">
            <button
              disabled={workspaceBusy}
              onClick={(e) => {
                previousAction.current = e.currentTarget;
                void exportWorkspace();
              }}
            >
              <Download size={15} aria-hidden="true" /> Export workspace
            </button>
            <button
              disabled={workspaceBusy}
              onClick={(e) => {
                previousAction.current = e.currentTarget;
                workspaceInput.current?.click();
              }}
            >
              <Upload size={15} aria-hidden="true" /> Restore workspace
            </button>
            {workspaceBusy && (
              <button
                type="button"
                ref={cancel}
                onClick={() => workspaceAbort.current?.abort()}
              >
                Cancel
              </button>
            )}
            <input
              hidden
              ref={workspaceInput}
              type="file"
              accept=".betiworkspace"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void importWorkspace(f);
              }}
            />
          </div>
          {workspaceStatus && <p role="status">{workspaceStatus}</p>}
          <label>
            Backup reminder interval
            <select
              disabled={workspaceBusy}
              value={String(prefs.backupReminderDays)}
              onChange={(e) =>
                updatePrefs({ backupReminderDays: Number(e.target.value) })
              }
            >
              <option value="0">Off</option>
              <option value="7">Every 7 days</option>
              <option value="14">Every 14 days</option>
              <option value="30">Every 30 days</option>
            </select>
          </label>
        </section>

        <section
          className="settings-card"
          hidden={category !== "Backup and restore"}
        >
          <h3>
            <Archive size={16} aria-hidden="true" /> Preset library backup
          </h3>
          <p>
            Project .beti backups carry one photo and its edits. Export your
            custom presets and starred favorites separately to move them across
            browsers.
          </p>
          <div className="look-actions">
            <button
              disabled={workspaceBusy}
              onClick={() => void exportPresets()}
            >
              <Download size={15} aria-hidden="true" /> Export presets
            </button>
            <button
              disabled={workspaceBusy}
              onClick={() => fileInput.current?.click()}
            >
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

        <section
          className="settings-card"
          hidden={category !== "Editor and export"}
        >
          <h3>Editor &amp; export defaults</h3>
          <div className="settings-field">
            <span>Editor stage backdrop</span>
            <div
              className="color-tabs"
              role="group"
              aria-label="Editor stage backdrop"
            >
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

        {category === "Shortcuts" && (
          <section className="settings-card">
            <h3>Keyboard shortcuts</h3>
            <p>
              Open Help and shortcuts with ? outside a text field. Select a
              shortcut there to change it or restore the defaults.
            </p>
            <button onClick={() => setHelp(true)}>Open shortcuts</button>
          </section>
        )}
        {help && <HelpDialog onClose={() => setHelp(false)} />}
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
      </div>
    </dialog>
  );
}
