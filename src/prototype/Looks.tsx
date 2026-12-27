import { useStudioDialog } from "./useStudioDialog";
import { useEffect, useRef, useState, useMemo } from "react";
import { liveQuery } from "dexie";
import { X, Star } from "lucide-react";
import { looks, stars } from "../projects";
import {
  clearRecentPresets,
  loadRecentPresets,
  recordRecentPreset,
  removeRecentPreset,
} from "../recentPresets";
import { initialEdit, render, type Edit, type Adjustments } from "../engine";
import {
  parseRecipe,
  builtins,
  applyValues,
  type Look,
  type Recipe,
} from "../recipes";
import "./looks.css";

export function useLooks() {
  const [list, setList] = useState<Look[]>(builtins);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sub = liveQuery(async () => {
      const ids = new Set(await stars.toCollection().primaryKeys());
      return [...(await looks.toArray()), ...builtins]
        .map((item) => ({ ...item, favorite: ids.has(item.id) }))
        .sort((a, b) => Number(b.favorite) - Number(a.favorite));
    }).subscribe({ next: setList, error: () => setFailed(true) });
    return () => sub.unsubscribe();
  }, []);
  return { list, failed };
}
export function useSample() {
  const [image, setImage] = useState<ImageBitmap>();
  useEffect(() => {
    let active = true,
      bitmap: ImageBitmap | undefined;
    fetch("/sample/landscape.jpg")
      .then((r) => r.blob())
      .then((blob) => createImageBitmap(blob, { resizeWidth: 360 }))
      .then((b) => {
        if (active) {
          bitmap = b;
          setImage(b);
        } else b.close();
      })
      .catch(() => setImage(undefined));
    return () => {
      active = false;
      bitmap?.close();
    };
  }, []);
  return image;
}
const sampleEdit = initialEdit();
export const AI_RECIPE_PROMPT =
  "Give photo edit recommendations for this image as one BetiStudio JSON object with no extra commentary. Use schemaVersion 1, a short name, and an adjustments object containing only fields that help: exposure (-3 to 3), sharpening (0 to 100), and brightness, contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance, clarity, texture, dehaze, vignette (-100 to 100), or grain (0 to 100).";
export function Preview({
  image,
  values,
  edit = sampleEdit,
  large = false,
}: {
  image?: ImageBitmap;
  values: Partial<Adjustments>;
  edit?: Edit;
  large?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!image || !ref.current) return;
    const out = render(
      image,
      { ...edit, adjustments: applyValues(edit.adjustments, values, false) },
      large ? 480 : 180,
    );
    const target = ref.current;
    target.width = out.width;
    target.height = out.height;
    target.getContext("2d")?.drawImage(out, 0, 0);
  }, [image, values, edit, large]);
  return (
    <canvas
      className={large ? "look-preview" : "look-thumb"}
      aria-label="Look preview"
      ref={ref}
    />
  );
}
function json(name: string, adjustments: Partial<Adjustments>) {
  return JSON.stringify({ schemaVersion: 1, name, adjustments }, null, 2);
}
function download(name: string, values: Partial<Adjustments>) {
  const url = URL.createObjectURL(
    new Blob([json(name, values)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[^a-z0-9 _-]/gi, "_") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
type Props = {
  image?: ImageBitmap;
  edit?: Edit;
  onPreview?: (values?: Adjustments) => void;
  onApply?: (values: Adjustments) => void;
  onImport?: (values: Adjustments) => void;
  close: () => void;
  start: Look | "recipe" | "presets";
};
export function Looks({
  image,
  edit = sampleEdit,
  onPreview,
  onApply,
  onImport,
  close,
  start,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { list, failed } = useLooks();
  const [recipe, setRecipe] = useState(start === "recipe");
  const [id, setId] = useState(typeof start === "string" ? "" : start.id);
  const [raw, setRaw] = useState("");
  const [merge, setMerge] = useState(true);
  const [intensity, setIntensity] = useState(100);
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState("");
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    loadRecentPresets(),
  );
  const file = useRef<HTMLInputElement>(null);
  const recentLooks = recentIds
    .map((rid) => list.find((item) => item.id === rid))
    .filter((item): item is Look => Boolean(item));
  useStudioDialog(dialog);
  const selected = list.find((item) => item.id === id);
  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return parseRecipe(raw);
    } catch (e) {
      return (e as Error).message;
    }
  }, [raw]);
  const source: Recipe | undefined = recipe
    ? typeof parsed === "object" && parsed
      ? parsed
      : undefined
    : selected;
  const values = useMemo(
    () =>
      source
        ? applyValues(
            edit.adjustments,
            source.adjustments,
            recipe && merge,
            recipe ? 100 : intensity,
          )
        : edit.adjustments,
    [source, edit, recipe, merge, intensity],
  );
  const importRequest = useRef(0);
  const [paused, setPaused] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    onPreview?.(source && !paused ? values : undefined);
  }, [onPreview, source, values, paused]);
  const visible = list.filter(
    (item) =>
      item.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All" ||
        (filter === "Favorites" ? item.favorite : item.category === filter)),
  );
  function choose(item: Look) {
    importRequest.current++;
    setPaused(false);
    setId(item.id);
    setIntensity(100);
    setMessage("");
    setDraft("");
    setRenaming(false);
  }
  function load(text: string) {
    importRequest.current++;
    setPaused(false);
    setRaw(text);
    setRecipe(true);
    setDraft("");
    setMessage("");
  }
  async function task(fn: () => Promise<unknown>, notice: string) {
    try {
      await fn();
      setMessage(notice);
    } catch {
      setMessage("Could not save changes. Check browser storage and retry.");
    }
  }
  function store(name: string, adjustments: Partial<Adjustments>) {
    if (!name.trim() || name.trim().length > 100) {
      setMessage("Enter a name of 1–100 characters.");
      return;
    }
    const item: Look = {
      id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
      schemaVersion: 1,
      name: name.trim(),
      category: "Custom",
      favorite: false,
      adjustments,
    };
    void task(async () => {
      await looks.add(item);
      choose(item);
      setFilter("Custom");
      setRecipe(false);
    }, "Preset saved locally.");
  }
  async function read(f?: File) {
    if (!f) return;
    const request = ++importRequest.current;
    if (f.size > 32768) {
      load("");
      setMessage("File exceeds 32 KB.");
      return;
    }
    try {
      const text = await f.text();
      if (request === importRequest.current) load(text);
    } catch {
      if (request !== importRequest.current) return;
      load("");
      setMessage("Cannot read this file.");
    }
  }
  const title = draft || source?.name || "My look";
  return (
    <dialog
      ref={dialog}
      className={
        onApply ? "looks-dialog preset-drawer" : "looks-dialog preset-library"
      }
      aria-label="Presets and Edit Recipe"
      onCancel={close}
    >
      <header>
        <button
          aria-pressed={!recipe}
          onClick={() => {
            importRequest.current++;
            setPaused(false);
            setRecipe(false);
            setDraft("");
            setMessage("");
          }}
        >
          Presets
        </button>
        <button
          aria-pressed={recipe}
          onClick={() => {
            importRequest.current++;
            setPaused(false);
            setRecipe(true);
            setDraft("");
            setMessage("");
          }}
        >
          Edit Recipe
        </button>
        <button aria-label="Close looks" onClick={close}>
          <X size={19} />
        </button>
      </header>
      {!onApply && <h2>Presets Library</h2>}
      {onApply && source && (
        <div className="pending-look">
          <span role="status">
            {paused ? "Current edit" : "Preview only"} &middot; {source.name}
          </span>
          <button onClick={() => setPaused(!paused)}>
            {paused ? "Resume preview" : "Revert preview"}
          </button>
          {!paused && (
            <button
              className="primary button"
              onClick={() => {
                if (!recipe && selected) {
                  setRecentIds(recordRecentPreset(selected.id));
                }
                onApply(values);
                close();
              }}
            >
              {recipe ? "Apply recipe" : "Apply preset"}
            </button>
          )}
        </div>
      )}
      <div className="look-columns">
        <section>
          <div className="look-actions">
            <button onClick={() => file.current?.click()}>Import JSON</button>
            <input
              hidden
              type="file"
              accept=".json,.txt"
              ref={file}
              onChange={(e) => {
                void read(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {onApply && (
              <>
                <button
                  onClick={async () => {
                    const text = json("Current edit", edit.adjustments);
                    try {
                      await navigator.clipboard.writeText(text);
                      setMessage("Adjustments copied.");
                    } catch {
                      load(text);
                      setMessage("Select and copy the text manually.");
                    }
                  }}
                >
                  Copy adjustments
                </button>
                <button
                  onClick={() => download("Current edit", edit.adjustments)}
                >
                  Export current
                </button>
              </>
            )}
          </div>
          {recipe ? (
            <>
              <div className="recipe-helper">
                <p>
                  Paste adjustment lines (such as <code>Exposure: +0.25</code>)
                  or ask an AI assistant with your photo and paste its reply:
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(AI_RECIPE_PROMPT);
                      setMessage(
                        "AI prompt copied. Send it with your photo to ChatGPT or Gemini, then paste the reply below.",
                      );
                    } catch {
                      setRaw(AI_RECIPE_PROMPT);
                      setMessage("Copy the prompt text above.");
                    }
                  }}
                >
                  Copy AI prompt
                </button>
              </div>
              <label>
                Paste adjustments or JSON
                <textarea
                  aria-label="Edit recipe text"
                  value={raw}
                  spellCheck={false}
                  onChange={(e) => load(e.target.value)}
                  placeholder={
                    "Exposure: +0.30\nContrast: +8\nHighlights: -25\nShadows: +18"
                  }
                />
              </label>
              {typeof parsed === "string" && <p role="alert">{parsed}</p>}
              {onApply && (
                <label>
                  Apply mode
                  <select
                    value={merge ? "merge" : "replace"}
                    onChange={(e) => {
                      setPaused(false);
                      setMerge(e.target.value === "merge");
                    }}
                  >
                    <option value="merge">Merge specified values</option>
                    <option value="replace">Replace all adjustments</option>
                  </select>
                </label>
              )}
              {source && (
                <div className="recipe-summary">
                  <p>
                    Current &rarr; pending
                    {!merge && onApply
                      ? " (unspecified adjustments reset)"
                      : ""}
                  </p>
                  {Object.entries(source.adjustments).map(([k, v]) => (
                    <span key={k}>
                      {k.replace(/([A-Z])/g, " $1")}{" "}
                      {edit.adjustments[k as keyof Adjustments]} &rarr;{" "}
                      <b>{v}</b>
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <input
                type="search"
                aria-label="Search presets"
                placeholder="Search presets"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Preset category"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {[
                  "All",
                  "Favorites",
                  "Custom",
                  "Catalog",
                  "Everyday",
                  "Food",
                  "Portrait",
                  "Travel",
                  "Nature",
                  "Film",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              {recentLooks.length > 0 && (
                <div
                  className="org-toolbar"
                  role="group"
                  aria-label="Recent presets"
                >
                  <span
                    style={{ fontSize: 11, fontWeight: 700, color: "#4f5f73" }}
                  >
                    Recent:
                  </span>
                  {recentLooks.map((item) => (
                    <span
                      key={item.id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 2,
                      }}
                    >
                      <button
                        type="button"
                        className="org-chip"
                        aria-pressed={id === item.id}
                        onClick={() => choose(item)}
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 22, height: 22 }}
                        aria-label={"Remove " + item.name + " from recent"}
                        onClick={() =>
                          setRecentIds(removeRecentPreset(item.id))
                        }
                      >
                        <X size={11} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => setRecentIds(clearRecentPresets())}
                  >
                    Clear recent
                  </button>
                </div>
              )}
              <div
                className="look-options"
                role="group"
                aria-label="Preset list"
              >
                {visible.map((item) => (
                  <button
                    key={item.id}
                    aria-label={item.name}
                    aria-pressed={item.id === id}
                    onClick={() => choose(item)}
                  >
                    <Preview
                      image={image}
                      edit={edit}
                      values={item.adjustments}
                    />
                    <span>
                      {item.favorite ? "★ " : ""}
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
              {!visible.length && <p>No presets in this category.</p>}
            </>
          )}
        </section>
        <section>
          {!onApply && (
            <Preview image={image} edit={edit} values={values} large />
          )}
          {selected?.hint && !recipe && (
            <p className="preset-hint">{selected.hint}</p>
          )}
          {!onApply && <p>Sample photo · Open a project to apply a look.</p>}
          {selected && !recipe && (
            <>
              <label>
                Intensity {intensity}%
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={intensity}
                  onChange={(e) => {
                    setPaused(false);
                    setIntensity(Number(e.target.value));
                  }}
                />
              </label>
              <div className="look-actions">
                <button
                  aria-label="Favorite"
                  aria-pressed={selected.favorite}
                  onClick={() =>
                    void task(
                      () =>
                        selected.favorite
                          ? stars.delete(id)
                          : stars.put({ id }),
                      "Favorites updated.",
                    )
                  }
                >
                  <Star
                    size={15}
                    fill={selected.favorite ? "currentColor" : "none"}
                  />
                </button>
                <button
                  onClick={() =>
                    store(
                      selected.name.slice(0, 95) + " copy",
                      selected.adjustments,
                    )
                  }
                >
                  Duplicate
                </button>
                <button
                  onClick={() => download(selected.name, selected.adjustments)}
                >
                  Export preset
                </button>
                {selected.category === "Custom" && (
                  <>
                    <button
                      onClick={() => {
                        setRenameText(selected.name);
                        setRenaming(true);
                      }}
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm("Delete " + selected.name + "?"))
                          void task(async () => {
                            await looks.delete(id);
                            setRecentIds(removeRecentPreset(id));
                            await stars.delete(id);
                            setId("");
                            setRenaming(false);
                          }, "Preset deleted.");
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
              {renaming && selected.category === "Custom" && (
                <div className="inline-rename">
                  <label>
                    New preset name
                    <input
                      type="text"
                      maxLength={100}
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          setRenaming(false);
                        }
                        if (e.key === "Enter") {
                          const nextName = renameText.trim();
                          if (nextName && nextName.length <= 100) {
                            void task(async () => {
                              await looks.update(id, { name: nextName });
                              setRenaming(false);
                            }, "Preset renamed.");
                          }
                        }
                      }}
                    />
                  </label>
                  <div className="look-actions">
                    <button
                      className="primary button"
                      disabled={!renameText.trim()}
                      onClick={() => {
                        const nextName = renameText.trim();
                        if (nextName && nextName.length <= 100) {
                          void task(async () => {
                            await looks.update(id, { name: nextName });
                            setRenaming(false);
                          }, "Preset renamed.");
                        }
                      }}
                    >
                      Save name
                    </button>
                    <button onClick={() => setRenaming(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </>
          )}
          {(source || (!recipe && onApply)) && (
            <>
              <label>
                Preset name
                <input
                  type="text"
                  placeholder={source?.name || "My look"}
                  maxLength={100}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              <div className="look-actions">
                <button onClick={() => store(title, values)}>
                  Save as preset
                </button>
                {source && !onApply && onImport && (
                  <button
                    className="primary button"
                    onClick={() => onImport(values)}
                  >
                    Import photo with look
                  </button>
                )}
              </div>
            </>
          )}
          {onApply && source && (
            <p>Save as preset captures all previewed values.</p>
          )}
          {failed && <p role="alert">Local presets unavailable.</p>}
          {message && <p role="status">{message}</p>}
        </section>
      </div>
    </dialog>
  );
}
