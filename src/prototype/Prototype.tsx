import { Batch } from "./Batch";
import { Offline } from "./Offline";
import { downloadBackup, unpack } from "../backup";
import { ArchiveRestore, Archive } from "lucide-react";
import { Looks, Preview, useLooks, useSample } from "./Looks";
import type { Look } from "../recipes";
import {
  listProjects,
  prepare,
  reopen,
  save,
  removeProject,
  storageError,
  type Project,
  type Session,
} from "../projects";
import { useEffect, useRef, useState } from "react";
import { Editor } from "./Editor";
import {
  ArrowRight,
  CircleHelp,
  FolderOpen,
  Home,
  ImagePlus,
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
      <img src="/mascot/beti-sparkle.png" alt="" />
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
  refresh: () => void;
  open: (id: string) => void;
  importPhoto: () => void;
  remove: (item: Project) => void;
  restore: (file: File) => void;
};
function HomeView({
  refresh,
  items,
  open,
  importPhoto,
  remove,
  restore,
}: LibraryProps) {
  const [batch, setBatch] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState("");
  const [warning, setWarning] = useState("");
  async function backup(id: string) {
    setSaving(id);
    setWarning("");
    try {
      const { source, project } = await reopen(id);
      await downloadBackup(source, project.name, project.edit);
    } catch {
      setWarning(
        "Cannot read this project or create its backup. Reopen it and retry.",
      );
    } finally {
      setSaving("");
    }
  }
  const [library, setLibrary] = useState<Look | "presets" | null>(null);
  const { list } = useLooks();
  const sample = useSample();
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const visible = all || query ? filtered : filtered.slice(0, 6);
  const nav = (
    <>
      <button
        className={"nav-item " + (!all ? "active" : "")}
        onClick={() => {
          setAll(false);
          setQuery("");
        }}
      >
        <Home size={17} />
        Home
      </button>
      <button
        className={"nav-item " + (all ? "active" : "")}
        onClick={() => setAll(true)}
      >
        <FolderOpen size={17} />
        Projects
      </button>
      <button className="nav-item" onClick={() => setLibrary("presets")}>
        <Sparkles size={17} />
        Presets
      </button>
      <button className="nav-item" disabled>
        <Layers2 size={17} />
        Brand Kit
      </button>
    </>
  );
  return (
    <div className="shell">
      {batch && (
        <Batch
          projects={items}
          close={(saved) => {
            setBatch(false);
            if (saved) {
              setAll(true);
              setQuery("");
              refresh();
            }
          }}
        />
      )}
      {library && (
        <Looks start={library} image={sample} close={() => setLibrary(null)} />
      )}
      <aside className="sidebar">
        <div>
          <div className="logo">
            <Mark />
            <strong>BetiStudio</strong>
          </div>
          <div className="side-divider" />
          <nav aria-label="Primary">{nav}</nav>
          <div className="side-divider" />
          <button className="nav-item" onClick={importPhoto}>
            <ImagePlus size={17} />
            Import photo
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="side-divider" />
          <button className="nav-item" disabled>
            <Settings2 size={17} />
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
          <h1>{all ? "Projects" : "Home"}</h1>
          <label className="project-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search projects"
              aria-label="Search projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </header>
        <div className="home-content">
          <div className="action-row">
            <h2>Start editing</h2>
            <div className="start-actions">
              <button className="button primary" onClick={importPhoto}>
                <Plus size={17} /> Edit photo
              </button>
              <button className="button" onClick={() => setBatch(true)}>
                <Images size={17} />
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
              <button
                className="button restore-project"
                onClick={() => picker.current?.click()}
              >
                <ArchiveRestore size={17} /> Restore project
              </button>
            </div>
          </div>
          <section className="home-section">
            <div className="section-heading">
              <h2>
                {query
                  ? "Search results"
                  : all
                    ? "All projects"
                    : "Recent projects"}{" "}
                <span>{filtered.length}</span>
              </h2>
              {!all && items.length > 0 && (
                <button className="text-action" onClick={() => setAll(true)}>
                  View all <ArrowRight size={14} />
                </button>
              )}
            </div>
            {query && !filtered.length && <p>No matching projects.</p>}
            {warning && <p role="alert">{warning}</p>}
            <div className="project-grid library">
              {visible.map((item) => (
                <article className="project-card" key={item.id}>
                  <button
                    className="open-project"
                    onClick={() => open(item.id)}
                  >
                    <div className="project-image">
                      <img src={item.thumbnail} alt="" />
                    </div>
                    <div className="project-info">
                      <div>
                        <strong>{item.name}</strong>
                        <small>
                          {new Date(item.updated).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </small>
                      </div>
                    </div>
                  </button>
                  <button
                    className="backup-project"
                    aria-label={"Back up " + item.name}
                    disabled={!!saving}
                    onClick={() => void backup(item.id)}
                  >
                    <Archive size={15} />
                    {saving === item.id ? "Preparing…" : "Back up"}
                  </button>
                  <button
                    className="delete-project"
                    aria-label={"Delete " + item.name}
                    onClick={() => remove(item)}
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              ))}
              {!query && !all && !items.some((i) => i.sample) && (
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
              {!query && (
                <button className="new-project" onClick={importPhoto}>
                  <span>
                    <Plus size={20} />
                  </span>
                  <strong>Import photo</strong>
                  <small>JPG, PNG or WebP</small>
                </button>
              )}
            </div>
          </section>
          {!all && !query && (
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
          <Offline />
          <div className="home-footnote">
            <CircleHelp size={15} />
            Projects stay in this browser. Clearing site data or running out of
            space can remove them. Backups include the original photo and its
            metadata.
          </div>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {nav}
      </nav>
    </div>
  );
}
export function Prototype() {
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  async function home() {
    history.replaceState(null, "", location.pathname + location.search);
    setSession(null);
    setBusy(true);
    try {
      setItems(await listProjects());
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
  async function open(id: string, file?: File) {
    setBusy(true);
    setError("");
    try {
      let next: Session;
      if (file || id === "sample") {
        next = await prepare(
          file ?? (await (await fetch(SAMPLE)).blob()),
          file?.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Mountain light",
          !file,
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
        "Delete " + item.name + " and its local edits? This cannot be undone.",
      )
    )
      return;
    try {
      await removeProject(item.id);
      await home();
    } catch {
      setError("Could not delete this project.");
    }
  }
  const importPhoto = () => input.current?.click();
  return (
    <>
      <Backdrop />
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void open("", file);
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
        <Editor
          key={session.project.id}
          session={session}
          onBack={home}
          onImport={importPhoto}
        />
      ) : (
        !busy && (
          <HomeView
            items={items}
            refresh={async () => {
              try {
                setItems(await listProjects());
              } catch (e) {
                setError(storageError(e));
              }
            }}
            open={open}
            importPhoto={importPhoto}
            remove={remove}
            restore={restore}
          />
        )
      )}
    </>
  );
}
