import { lazy, Suspense, type ComponentType } from "react";
import { androidPhotos, photoAccept, PhotoSources, pickPhoto, type PhotoSource } from "./PhotoSources";
import { Offline } from "./Offline";
import { SettingsDialog } from "./SettingsDialog";
import { BrandKitDialog } from "./BrandKitDialog";
import { HelpDialog } from "./HelpDialog";
import { downloadBackup, unpack } from "../backup";
import {
  ArchiveRestore,
  Archive,
  CheckSquare,
  Copy,
  FolderPlus,
  RotateCcw,
  Star,
  Tag,
} from "lucide-react";
import { Looks, Preview, useLooks, useSample } from "./Looks";
import { applyValues, type Look } from "../recipes";
import { initialEdit } from "../engine";
import {
  createFolder,
  deleteFolder,
  duplicateProject,
  emptyRecycleBin,
  listDeletedProjects,
  listFolders,
  listProjects,
  moveProjectsToFolder,
  prepare,
  reopen,
  renameFolder,
  restoreProject,
  save,
  setProjectsFavorite,
  softDeleteProject,
  softDeleteProjects,
  removeProject,
  storageError,
  toggleProjectFavorite,
  updateProjectsTags,
  type Folder,
  type Project,
  type Session,
} from "../projects";
import {
  loadPrefs,
  recordBackupGenerated,
  savePrefs,
  shouldShowBackupReminder,
} from "../prefs";
import { restoreWorkspaceArchive } from "../workspaceBackup";
import "./phase03.css";
import { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  CircleHelp,
  FolderOpen,
  Home,
  PackageOpen,
  Layers2,
  Trash2,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Images,
  X,
} from "lucide-react";

const SAMPLE = "/sample/landscape.jpg";
function Mark() {
  return (
    <span className="mark">
      <img src="/mascot/beti-sparkle.png" alt="" width={48} height={48} />
    </span>
  );
}
function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none">
        <path d="M-80 210 C260 110 520 310 880 200 S1340 230 1540 170 M-80 275 C280 175 540 375 900 265 S1360 295 1540 235 M-80 610 C240 520 580 710 940 590 S1360 630 1540 560" />
      </svg>
      <div />
    </div>
  );
}

type LibraryProps = {
  items: Project[];
  trashed: Project[];
  folders: Folder[];
  refresh: () => void;
  open: (id: string) => void;
  importPhoto: (preset?: Look["adjustments"], source?: PhotoSource, studio?: boolean) => void;
  remove: (item: Project) => void;
  restore: (file: File) => void;
  dropFiles: (files: FileList) => void;
};
// Retry only failed imports. A mounted editor never gets replaced by the loader.
function deferred<P extends object>(load: () => Promise<ComponentType<P>>) {
  const create = () => lazy(async () => {
    try {
      return { default: await load() };
    } catch {
      return { default: Failed };
    }
  });
  function Failed(props: P): React.ReactElement {
    const [retry, setRetry] = useState<ComponentType<P> | null>(null);
    if (retry) {
      const Feature = retry;
      return <Feature {...props} />;
    }
    return (
      <div className="notice" role="alert">
        Could not load this feature.
        <button onClick={() => setRetry(() => create())}>Retry</button>
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
  return create();
}
const loadEditor = () => import("./Editor").then(m => m.Editor);
const Editor = deferred(loadEditor);
const Batch = deferred(() => import("./Batch").then(m => m.Batch));

function HomeView({
  refresh,
  items,
  trashed,
  folders,
  open,
  importPhoto,
  remove,
  restore,
  dropFiles,
}: LibraryProps) {
  const [batch, setBatch] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState<"Storage" | "Backup and restore">();
  const [brandOpen, setBrandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const picker = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState("");
  const [warning, setWarning] = useState("");
  const [view, setView] = useState<"home" | "projects" | "trash">("home");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prefsState, setPrefsState] = useState(() => loadPrefs());

  const all = view === "projects";
  const inTrash = view === "trash";
  const latestUpdated = items.reduce((m, p) => Math.max(m, p.updated), 0);
  const showReminder = shouldShowBackupReminder(
    prefsState,
    items.length,
    latestUpdated,
  );
  const allTags = Array.from(
    new Set(items.flatMap((p) => (Array.isArray(p.tags) ? p.tags : []))),
  ).sort();
  const folderNameById = new Map(folders.map((f) => [f.id, f.name]));

  async function duplicate(id: string) {
    setSaving(id);
    setWarning("");
    try {
      await duplicateProject(id);
      refresh();
    } catch (e) {
      setWarning(storageError(e));
    } finally {
      setSaving("");
    }
  }
  async function backup(id: string) {
    setSaving(id);
    setWarning("");
    try {
      const { source, project } = await reopen(id);
      await downloadBackup(source, project.name, project.edit);
      recordBackupGenerated();
      setPrefsState(loadPrefs());
    } catch {
      setWarning(
        "Cannot read this project or create its backup. Reopen it and retry.",
      );
    } finally {
      setSaving("");
    }
  }

  async function handleCreateFolder() {
    const name = window.prompt("New folder name:");
    if (!name?.trim()) return;
    setWarning("");
    try {
      await createFolder(name);
      refresh();
    } catch (e) {
      setWarning(e instanceof Error ? e.message : "Could not create folder.");
    }
  }

  async function handleRenameFolder(folder: Folder) {
    const next = window.prompt("Rename folder:", folder.name);
    if (!next?.trim() || next.trim() === folder.name) return;
    try {
      await renameFolder(folder.id, next);
      refresh();
    } catch (e) {
      setWarning(e instanceof Error ? e.message : "Could not rename folder.");
    }
  }

  async function handleDeleteFolder(folder: Folder) {
    if (
      !window.confirm(
        `Delete folder "${folder.name}"? Projects inside will stay unassigned and will not be deleted.`,
      )
    )
      return;
    try {
      await deleteFolder(folder.id);
      if (folderFilter === folder.id) setFolderFilter("all");
      refresh();
    } catch {
      setWarning("Could not delete folder.");
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleBulkMove(targetFolder: string) {
    if (!selectedIds.length) return;
    await moveProjectsToFolder(
      selectedIds,
      targetFolder === "unassigned" ? null : targetFolder,
    );
    refresh();
  }

  async function handleBulkAddTag() {
    if (!selectedIds.length) return;
    const tag = window.prompt("Add tag to selected projects:");
    if (!tag?.trim()) return;
    await updateProjectsTags(selectedIds, tag, "add");
    refresh();
  }

  async function handleBulkFavorite() {
    if (!selectedIds.length) return;
    await setProjectsFavorite(selectedIds, true);
    refresh();
  }

  async function handleBulkBackup() {
    if (!selectedIds.length) return;
    setWarning("");
    let failed = 0;
    for (const id of selectedIds) {
      try {
        const { source, project } = await reopen(id);
        await downloadBackup(source, project.name, project.edit);
      } catch {
        failed += 1;
      }
    }
    recordBackupGenerated();
    setPrefsState(loadPrefs());
    if (failed > 0) {
      setWarning(
        `Backed up ${selectedIds.length - failed} projects; ${failed} could not be read.`,
      );
    }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    if (
      !window.confirm(
        `Move ${selectedIds.length} selected project${selectedIds.length === 1 ? "" : "s"} to Trash?`,
      )
    )
      return;
    await softDeleteProjects(selectedIds);
    setSelectedIds([]);
    setSelectMode(false);
    refresh();
  }

  async function handleRestoreTrashed(id: string) {
    await restoreProject(id);
    refresh();
  }

  async function handlePermanentDelete(item: Project) {
    if (
      !window.confirm(
        `Permanently delete "${item.name}" and its original photo? This cannot be undone.`,
      )
    )
      return;
    setWarning("");
    try {
      if (!(await removeProject(item)))
        setWarning("This project changed or left Trash. Nothing was deleted.");
      refresh();
    } catch (e) {
      setWarning(storageError(e));
    }
  }

  async function handleEmptyTrash() {
    if (!trashed.length) return;
    if (
      !window.confirm(
        `Permanently delete all ${trashed.length} project${trashed.length === 1 ? "" : "s"} in Trash? This cannot be undone.`,
      )
    )
      return;
    try {
      const removed = await emptyRecycleBin(trashed);
      setWarning(removed === trashed.length ? "" : "Trash changed in another tab. Nothing was deleted. Review the updated list.");
      refresh();
    } catch (e) {
      setWarning(storageError(e));
    }
  }

  const [library, setLibrary] = useState<Look | "presets" | null>(null);
  const { list } = useLooks();
  const sample = useSample();
  const [query, setQuery] = useState("");
  const sourceList = inTrash ? trashed : items;
  const filtered = sourceList.filter((item) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.tags ?? []).some((t) => t.toLowerCase().includes(q));
    if (!matchesQuery) return false;
    if (inTrash || !all) return true;
    if (favoritesOnly && !item.favorite) return false;
    if (tagFilter && !(item.tags ?? []).includes(tagFilter)) return false;
    if (folderFilter === "unassigned" && item.folderId) return false;
    if (
      folderFilter !== "all" &&
      folderFilter !== "unassigned" &&
      item.folderId !== folderFilter
    )
      return false;
    return true;
  });
  const visible =
    all || inTrash || query || favoritesOnly || tagFilter || folderFilter !== "all"
      ? filtered
      : filtered.slice(0, 6);
  const renderNav = (mobile = false) => (
    <>
      <button
        aria-current={view === "home" ? "page" : undefined}
        className={"nav-item " + (view === "home" ? "active" : "")}
        onClick={() => {
          setWarning("");
          setView("home");
          setQuery("");
          setFolderFilter("all");
          setFavoritesOnly(false);
          setTagFilter("");
          setSelectMode(false);
          setSelectedIds([]);
        }}
      >
        <Home size={17} aria-hidden="true" />
        Home
      </button>
      <button
        aria-current={view === "projects" ? "page" : undefined}
        className={"nav-item " + (view === "projects" ? "active" : "")}
        onClick={() => {
          if (inTrash) setQuery("");
          setWarning("");
          setView("projects");
          setSelectMode(false);
          setSelectedIds([]);
        }}
      >
        <FolderOpen size={17} aria-hidden="true" />
        Projects
      </button>
      <button
        aria-current={view === "trash" ? "page" : undefined}
        className={"nav-item " + (view === "trash" ? "active" : "")}
        onClick={() => {
          setView("trash");
          setQuery("");
          setWarning("");
          setSelectMode(false);
          setSelectedIds([]);
        }}
      >
        <Trash2 size={17} aria-hidden="true" />
        Trash
        {trashed.length > 0 && (
          <span aria-hidden="true" className="nav-badge">{trashed.length}</span>
        )}
      </button>
      <button className="nav-item" onClick={() => setLibrary("presets")}>
        <Sparkles size={17} aria-hidden="true" />
        Presets
      </button>
      <button className="nav-item" onClick={() => setBrandOpen(true)}>
        <Layers2 size={17} aria-hidden="true" />
        Brand Kit
      </button>
      {mobile && (
        <button className="nav-item" onClick={() => setSettingsOpen("Storage")}>
          <Settings2 size={17} aria-hidden="true" />
          Settings
        </button>
      )}
    </>
  );
  const modalActive = Boolean(
    batch || library || settingsOpen || brandOpen || helpOpen,
  );
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      if (modalActive) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement
      )
        return;
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        const img = Array.from(files).find((f) =>
          ["image/jpeg", "image/png", "image/webp"].includes(f.type),
        );
        if (img) {
          e.preventDefault();
          const dt = new DataTransfer();
          dt.items.add(
            new File([img], img.name || "Pasted photo.png", { type: img.type }),
          );
          dropFiles(dt.files);
        }
      }
    }
    function onKey(e: KeyboardEvent) {
      if (modalActive) return;
      if (
        e.key === "?" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setHelpOpen(true);
      }
    }
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [modalActive, dropFiles]);
  return (
    <div
      className={"shell" + (dragging ? " is-dragging" : "")}
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragging(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        if (!modalActive) dropFiles(e.dataTransfer.files);
      }}
    >
      {dragging && !modalActive && (
        <div className="drop-banner" aria-live="polite">
          Drop a photo (JPG, PNG, WebP) or .beti backup to open
        </div>
      )}
      {batch && (
        <Suspense fallback={<div role="status" className="loading-project">Opening...</div>}>
          <Batch
            projects={items}
            close={(saved) => {
              setBatch(false);
              if (saved) {
                setView("projects");
                setQuery("");
                refresh();
              }
            }}
          />
        </Suspense>
      )}
      {library && (
        <Looks
          start={library}
          image={sample}
          close={() => setLibrary(null)}
          onImport={(adjustments) => {
            setLibrary(null);
            importPhoto(adjustments);
          }}
        />
      )}
      {brandOpen && (
        <BrandKitDialog
          sampleImage={sample}
          onClose={() => setBrandOpen(false)}
        />
      )}
      {settingsOpen && (
        <SettingsDialog
          initialCategory={settingsOpen}
          projectCount={items.length}
          onClose={() => setSettingsOpen(undefined)}
          onChangePrefs={(next) => setPrefsState(next)}
          onWorkspaceChanged={refresh}
        />
      )}
      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
      <aside className="sidebar">
        <div>
          <div className="logo">
            <Mark />
            <strong>BetiStudio</strong>
          </div>
          <div className="side-divider" />
          <nav aria-label="Primary">{renderNav(false)}</nav>
        </div>
        <div className="sidebar-bottom">
          <div className="side-divider" />
          <button className="nav-item" onClick={() => setSettingsOpen("Storage")}>
            <Settings2 size={17} aria-hidden="true" />
            Settings
          </button>
        </div>
      </aside>
      <main className="home-main">
        <header className="home-header">
          <div className="mobile-logo">
            <Mark />
            <strong>BetiStudio</strong>
          </div>
          <h1>{inTrash ? "Trash" : all ? "Projects" : "Home"}</h1>
          <div className="home-header-tools">
            <label className="project-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search projects"
                aria-label="Search projects"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedIds([]); }}
              />
            </label>
            <button
              type="button"
              className="icon-btn help-trigger"
              title="Help and shortcuts (?)"
              aria-label="Help and shortcuts"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp size={18} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="home-content">
          {showReminder && !inTrash && (
            <div className="reminder-banner" role="status">
              <span>
                Your photos live locally in this browser. Generate a
                .betiworkspace backup to keep a safe copy on your device.
              </span>
              <div className="reminder-banner-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setSettingsOpen("Backup and restore")}
                >
                  Open backup
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    const next = {
                      ...prefsState,
                      backupReminderDismissedAt: Date.now(),
                    };
                    savePrefs(next);
                    setPrefsState(next);
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          {inTrash ? (
            <p className="library-note">Restore projects here or permanently delete them and their original photos. Trash is only emptied manually.</p>
          ) : <div className="action-row">
            <div>
              <h2>{all ? "Project library" : "Start editing"}</h2>
              <p className="library-note">{all ? "Organize by folder, favorite or tag." : "Drop a photo here or paste from your clipboard."}</p>
            </div>
            <div className="start-actions">
              {androidPhotos ? (
                <PhotoSources pick={(source) => importPhoto(undefined, source)} />
              ) : (
                <button className="button primary" onClick={() => importPhoto()}>
                  <Plus size={17} aria-hidden="true" /> Edit photo
                </button>
              )}
              {!all && (
                <button className="button" onClick={() => importPhoto(undefined, undefined, true)}>
                  <PackageOpen size={17} aria-hidden="true" /> Product Studio
                </button>
              )}
              <button className="button" onClick={() => setBatch(true)}>
                <Images size={17} aria-hidden="true" />
                Batch edit
              </button>
              <input
                hidden
                ref={picker}
                type="file"
                accept=".beti"
                aria-label="Project backup file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) restore(file);
                }}
              />
            </div>
          </div>}
          <section className="home-section">
            <div className="section-heading">
              <h2>
                {inTrash
                  ? "Trash"
                  : query
                    ? "Search results"
                    : all
                      ? "All projects"
                      : "Recent projects"}{" "}
                <span>{filtered.length}</span>
              </h2>
              <div className="section-heading-actions">
                {inTrash ? (
                  trashed.length > 0 && (
                    <button
                      type="button"
                      className="text-action danger"
                      disabled={!!query.trim()}
                      title="Clear search before emptying all of Trash"
                      onClick={() => void handleEmptyTrash()}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Empty Trash
                    </button>
                  )
                ) : (
                  <>
                    <button
                      className="text-action"
                      onClick={() => picker.current?.click()}
                    >
                      <ArchiveRestore size={14} aria-hidden="true" /> Restore
                      .beti
                    </button>
                    {items.length > 0 && (
                      <button
                        type="button"
                        className="text-action"
                        onClick={() => {
                          setSelectMode((s) => !s);
                          setSelectedIds([]);
                        }}
                      >
                        <CheckSquare size={14} aria-hidden="true" />{" "}
                        {selectMode ? "Done selecting" : "Select"}
                      </button>
                    )}
                    {!all && items.length > 0 && (
                      <button
                        className="text-action"
                        onClick={() => setView("projects")}
                      >
                        View all <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            {all && (
              <div className="org-toolbar" aria-label="Project organization">
                <select
                  aria-label="Filter by folder"
                  value={folderFilter}
                  onChange={(e) => { setFolderFilter(e.target.value); setSelectedIds([]); }}
                >
                  <option value="all">All folders ({items.length})</option>
                  <option value="unassigned">
                    Unassigned ({items.filter((p) => !p.folderId).length})
                  </option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (
                      {items.filter((p) => p.folderId === f.id).length})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="org-chip"
                  onClick={() => void handleCreateFolder()}
                >
                  <FolderPlus size={13} aria-hidden="true" /> New folder
                </button>
                {folderFilter !== "all" &&
                  folderFilter !== "unassigned" &&
                  folders.find((f) => f.id === folderFilter) && (
                    <>
                      <button
                        type="button"
                        className="org-chip"
                        onClick={() => {
                          const f = folders.find((x) => x.id === folderFilter);
                          if (f) void handleRenameFolder(f);
                        }}
                      >
                        Rename folder
                      </button>
                      <button
                        type="button"
                        className="org-chip"
                        onClick={() => {
                          const f = folders.find((x) => x.id === folderFilter);
                          if (f) void handleDeleteFolder(f);
                        }}
                      >
                        Delete folder
                      </button>
                    </>
                  )}
                <button
                  type="button"
                  className="org-chip"
                  aria-pressed={favoritesOnly}
                  onClick={() => { setFavoritesOnly((v) => !v); setSelectedIds([]); }}
                >
                  <Star size={13} aria-hidden="true" /> Favorites
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="org-chip"
                    aria-pressed={tagFilter === tag}
                    onClick={() => { setTagFilter((prev) => (prev === tag ? "" : tag)); setSelectedIds([]); }}
                  >
                    <Tag size={12} aria-hidden="true" /> {tag}
                  </button>
                ))}
              </div>
            )}
            {selectMode && !inTrash && (
              <div className="bulk-bar" role="region" aria-label="Bulk actions">
                <strong>{selectedIds.length} selected</strong>
                <button
                  type="button"
                  className="org-chip"
                  onClick={() => setSelectedIds(visible.map((p) => p.id))}
                >
                  Select all
                </button>
                <button
                  type="button"
                  className="org-chip"
                  onClick={() => setSelectedIds([])}
                >
                  Clear
                </button>
                <select
                  aria-label="Move selected to folder"
                  defaultValue=""
                  disabled={!selectedIds.length}
                  onChange={(e) => {
                    if (e.target.value) {
                      void handleBulkMove(e.target.value);
                      e.target.value = "";
                    }
                  }}
                >
                  <option value="">Move to folder…</option>
                  <option value="unassigned">Unassigned</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="org-chip"
                  disabled={!selectedIds.length}
                  onClick={() => void handleBulkAddTag()}
                >
                  Add tag
                </button>
                <button
                  type="button"
                  className="org-chip"
                  disabled={!selectedIds.length}
                  onClick={() => void handleBulkFavorite()}
                >
                  Favorite
                </button>
                <button
                  type="button"
                  className="org-chip"
                  disabled={!selectedIds.length}
                  onClick={() => void handleBulkBackup()}
                >
                  Back up
                </button>
                <button
                  type="button"
                  className="org-chip"
                  disabled={!selectedIds.length}
                  onClick={() => void handleBulkDelete()}
                >
                  Move to Trash
                </button>
              </div>
            )}
            {!query && !filtered.length && (inTrash || all) && (
              <div className="empty-search" role="status">
                <p>{inTrash ? "Trash is empty. Deleted projects will appear here."
                  : favoritesOnly ? "No favorites here. Star a project to find it here."
                  : tagFilter ? "No projects match this tag."
                  : folderFilter !== "all" ? "This folder is empty. Select projects in All folders to move them here."
                  : "No projects yet. Choose Edit photo or restore a .beti backup."}</p>
                {all && (favoritesOnly || tagFilter || folderFilter !== "all") && (
                  <button className="button" onClick={() => {
                    setFavoritesOnly(false);
                    setFolderFilter("all");
                    setTagFilter("");
                    setSelectedIds([]);
                  }}>Clear filters</button>
                )}
              </div>
            )}
            {query && !filtered.length && (
              <div className="empty-search">
                <p>No projects match &ldquo;{query.trim()}&rdquo;.</p>
                <button className="button" onClick={() => setQuery("")}>
                  Clear search
                </button>
              </div>
            )}
            {warning && <p role="alert">{warning}</p>}
            <div className="project-grid library">
              {visible.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const folderName = item.folderId
                  ? folderNameById.get(item.folderId)
                  : null;
                return (
                  <article
                    className={
                      "project-card" + (isSelected ? " is-selected" : "")
                    }
                    key={item.id}
                  >
                    {selectMode && !inTrash && (
                      <input
                        type="checkbox"
                        className="project-select-check"
                        aria-label={"Select " + item.name}
                        checked={isSelected}
                        onChange={() => toggleSelected(item.id)}
                      />
                    )}
                    {!inTrash && !selectMode && (
                      <button
                        type="button"
                        className="favorite-project"
                        aria-label={
                          (item.favorite ? "Unfavorite " : "Favorite ") +
                          item.name
                        }
                        aria-pressed={Boolean(item.favorite)}
                        onClick={async (e) => {
                          e.stopPropagation();
                          await toggleProjectFavorite(item.id);
                          refresh();
                        }}
                      >
                        <Star
                          size={14}
                          fill={item.favorite ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                    <button
                      className="open-project"
                      onClick={() => {
                        if (selectMode && !inTrash) {
                          toggleSelected(item.id);
                          return;
                        }
                        if (!inTrash) open(item.id);
                      }}
                    >
                      <div className="project-image">
                        <img src={item.thumbnail} alt="" />
                      </div>
                      <div className="project-info">
                        <div>
                          <strong>{item.name}</strong>
                          <small>
                            {inTrash && item.deletedAt
                              ? "Deleted " +
                                new Date(item.deletedAt).toLocaleDateString()
                              : new Date(item.updated).toLocaleString(
                                  undefined,
                                  {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  },
                                )}
                          </small>
                          {(folderName || (item.tags && item.tags.length > 0)) && (
                            <div className="project-meta-chips">
                              {folderName && (
                                <span className="project-meta-chip">
                                  {folderName}
                                </span>
                              )}
                              {(item.tags ?? []).slice(0, 3).map((t) => (
                                <span className="project-meta-chip" key={t}>
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                    {inTrash ? (
                      <>
                        <button
                          className="backup-project"
                          aria-label={"Restore " + item.name}
                          onClick={() => void handleRestoreTrashed(item.id)}
                        >
                          <RotateCcw size={14} aria-hidden="true" /> Restore
                        </button>
                        <button
                          className="delete-project"
                          title={"Permanently delete " + item.name}
                          aria-label={"Permanently delete " + item.name}
                          onClick={() => void handlePermanentDelete(item)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="backup-project"
                          aria-label={"Back up " + item.name}
                          disabled={!!saving}
                          onClick={() => void backup(item.id)}
                        >
                          <Archive size={15} aria-hidden="true" />
                          {saving === item.id ? "Preparing…" : "Back up"}
                        </button>
                        <button
                          className="duplicate-project"
                          title={"Duplicate " + item.name}
                          aria-label={"Duplicate " + item.name}
                          disabled={!!saving}
                          onClick={() => void duplicate(item.id)}
                        >
                          <Copy size={15} aria-hidden="true" />
                        </button>
                        <button
                          className="delete-project"
                          title={"Delete " + item.name}
                          aria-label={"Delete " + item.name}
                          onClick={() => remove(item)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </article>
                );
              })}
              {!inTrash && !query && !all && !items.some((item) => item.sample) && (
                <button className="project-card" onClick={() => open("sample")}>
                  <div className="project-image">
                    <img src={SAMPLE} alt="Sample landscape" />
                    <span className="sample-tag">SAMPLE</span>
                  </div>
                  <div className="project-info">
                    <strong>Mountain light</strong>
                  </div>
                </button>
              )}
              {androidPhotos && !inTrash && !query && (
                <button
                  className="new-project"
                  onClick={() => importPhoto()}
                >
                  <span>
                    <Plus size={20} aria-hidden="true" />
                  </span>
                  <strong>Import photo</strong>
                  <small>Open gallery</small>
                </button>
              )}
            </div>
          </section>
          {!inTrash && !all && !query && (
            <section className="home-section looks-section">
              <div className="section-heading">
                <h2>Saved looks</h2>
                <button
                  className="text-action"
                  onClick={() => setLibrary("presets")}
                >
                  View presets <ArrowRight size={14} />
                </button>
              </div>
              <div className="looks-grid">
                {list.slice(0, 4).map((item) => (
                  <button
                    className="look home-look"
                    key={item.id}
                    onClick={() => setLibrary(item)}
                  >
                    <Preview image={sample} values={item.adjustments} />
                    <strong>{item.name}</strong>
                    <small>{item.category}</small>
                  </button>
                ))}
              </div>
            </section>
          )}
          <Offline allowInstall={view === "home"} />
          <div className="home-footnote">
            <CircleHelp size={15} />
            Projects stay in this browser. Clearing site data or running out of
            space can remove them. Backups include the original photo and its
            metadata.
          </div>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {renderNav(true)}
      </nav>
    </div>
  );
}
export function Prototype() {
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<Project[]>([]);
  const [trashed, setTrashed] = useState<Project[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const [studioProject, setStudioProject] = useState<string>();
  const pendingStudio = useRef(false);
  const pendingPreset = useRef<Look["adjustments"] | undefined>(undefined);
  async function loadLibrary() {
    const [active, deleted, folderList] = await Promise.all([
      listProjects(),
      listDeletedProjects(),
      listFolders(),
    ]);
    setItems(active);
    setTrashed(deleted);
    setFolders(folderList);
  }
  async function home() {
    history.replaceState(null, "", location.pathname + location.search);
    setStudioProject(undefined);
    setSession(null);
    setBusy(true);
    try {
      await loadLibrary();
    } catch (e) {
      setError(storageError(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    const id = location.hash.match(/^#project=([a-f0-9]{32})$/)?.[1];
    if (id)
      reopen(id)
        .then((s) => {
          if (active) {
            setSession(s);
            setBusy(false);
          }
        })
        .catch(() => {
          if (active) {
            setError("Could not restore this project in this browser.");
            void home();
          }
        });
    else void home();
    return () => {
      active = false;
    };
  }, []);
  async function open(
    id: string,
    file?: File,
    presetAdjustments?: Look["adjustments"],
    studio = false,
  ) {
    setBusy(true);
    setError("");
    try {
      // Overlap the lazy chunk with photo preparation only after an open request.
      void loadEditor().catch(() => {}); // The deferred component handles errors.
      let next: Session;
      if (file || id === "sample") {
        const base = initialEdit();
        const seededEdit = presetAdjustments
          ? {
              ...base,
              adjustments: applyValues(
                base.adjustments,
                presetAdjustments,
                false,
              ),
            }
          : undefined;
        next = await prepare(
          file ?? (await (await fetch(SAMPLE)).blob()),
          file?.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Mountain light",
          !file,
          seededEdit,
        );
        try {
          next.project = await save(next, next.project);
        } catch (e) {
          setError(storageError(e));
        }
      } else next = await reopen(id);
      if (next.project.revision)
        history.replaceState(null, "", "#project=" + next.project.id);
      else history.replaceState(null, "", location.pathname + location.search);
      setStudioProject(studio ? next.project.id : undefined);
      setSession(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cannot open this photo.");
    } finally {
      setBusy(false);
    }
  }
  async function restore(file: File) {
    setBusy(true);
    setError("");
    try {
      const { source, name, edit } = await unpack(file);
      const next = await prepare(source, name, false, edit);
      try {
        next.project = await save(next, next.project);
      } catch (e) {
        setError(storageError(e));
        return;
      }
      history.replaceState(null, "", "#project=" + next.project.id);
      setSession(next);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to restore this project.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function remove(item: Project) {
    if (
      !window.confirm(
        "Move " +
          item.name +
          " to Trash? You can restore it later from Trash.",
      )
    )
      return;
    try {
      await softDeleteProject(item.id);
      await home();
    } catch {
      setError("Could not move this project to Trash.");
    }
  }
  useEffect(() => {
    const picker = input.current;
    function cancel() {
      pendingStudio.current = false;
      pendingPreset.current = undefined;
    }
    picker?.addEventListener("cancel", cancel);
    return () => picker?.removeEventListener("cancel", cancel);
  }, []);
  const importPhoto = (preset?: Look["adjustments"], source?: PhotoSource, studio = false) => {
    pendingStudio.current = studio;
    pendingPreset.current = preset;
    pickPhoto(input.current, source);
  };
  const dropFiles = (files: FileList) => {
    const first = files[0];
    if (!first) return;
    const lower = first.name.toLowerCase();
    if (lower.endsWith(".betiworkspace")) {
      setBusy(true);
      setError("");
      restoreWorkspaceArchive(first, { conflictMode: "preserve" })
        .then((res) => {
          home();
          window.alert(`Workspace records imported ${res.imported}, kept ${res.preserved}, skipped ${res.skipped}. Projects excluded from archive: ${res.omitted.length}.`);
        })
        .catch((e) =>
          setError(
            e instanceof Error
              ? e.message
              : "Could not restore workspace backup.",
          ),
        )
        .finally(() => setBusy(false));
      return;
    }
    if (lower.endsWith(".beti")) void restore(first);
    else void open("", first);
  };
  return (
    <>
      <Backdrop />
      <input
        ref={input}
        type="file"
        accept={photoAccept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          const studio = pendingStudio.current;
          pendingStudio.current = false;
          const preset = pendingPreset.current;
          pendingPreset.current = undefined;
          if (file) void open("", file, preset, studio);
          e.target.value = "";
        }}
      />
      {error && (
        <div className="notice" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
      {busy && <div className="loading-project">Opening…</div>}
      {session ? (
        <Suspense fallback={<div role="status" className="loading-project">Opening...</div>}>
          <Editor
            key={session.project.id}
            session={session}
            initialStudio={studioProject === session.project.id}
            onBack={home}
            onImport={(source) => importPhoto(undefined, source)}
          />
        </Suspense>
      ) : (
        !busy && (
          <HomeView
            items={items}
            trashed={trashed}
            folders={folders}
            refresh={async () => {
              try {
                await loadLibrary();
              } catch (e) {
                setError(storageError(e));
              }
            }}
            open={open}
            importPhoto={importPhoto}
            remove={remove}
            restore={restore}
            dropFiles={dropFiles}
          />
        )
      )}
    </>
  );
}
