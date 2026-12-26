import { useEffect, useRef, useState } from "react";
import { BookmarkPlus, Columns2, Copy, History, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { Edit } from "../../engine";
import {
  deleteProjectSnapshot,
  listProjectSnapshots,
  renameProjectSnapshot,
  saveProjectSnapshot,
  type Project,
  type ProjectSnapshot,
} from "../../projects";

export type HistoryEntry = {
  edit: Edit;
  label: string;
  at: number;
};

export function HistorySnapshotsDialog({
  projectForHistory,
  projectId,
  currentEdit,
  historyEntries,
  redoEntries,
  compareSnapshotId,
  onJumpHistory,
  onApplySnapshot,
  onCompareSnapshot,
  onClose,
}: {
  projectForHistory: () => Promise<Project>;
  projectId: string;
  currentEdit: Edit;
  historyEntries: HistoryEntry[];
  redoEntries: HistoryEntry[];
  compareSnapshotId: string | null;
  onJumpHistory: (targetIndex: number) => void;
  onApplySnapshot: (edit: Edit, name: string) => void;
  onCompareSnapshot: (snapshot: ProjectSnapshot | null) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"history" | "snapshots">("history");
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [snapName, setSnapName] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    listProjectSnapshots(projectId)
      .then((list) => {
        if (alive) setSnapshots(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [projectId]);

  async function saveSnapshot(label: string, edit: Edit) {
    try {
      await saveProjectSnapshot(await projectForHistory(), label, edit);
      setSnapshots(await listProjectSnapshots(projectId));
      setNotice(`Saved snapshot "${label}".`);
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save snapshot.");
      return false;
    }
  }

  async function createSnap() {
    const label =
      snapName.trim() || `Snapshot ${snapshots.length + 1}`;
    if (await saveSnapshot(label, currentEdit)) setSnapName("");
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog"
      aria-label="History and Snapshots"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <History size={18} aria-hidden="true" />
        <h2>History &amp; Snapshots</h2>
        <button aria-label="Close history and snapshots" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <div className="color-tabs" role="tablist" aria-label="History mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            aria-pressed={tab === "history"}
            onClick={() => setTab("history")}
          >
            Edit History ({historyEntries.length + 1})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "snapshots"}
            aria-pressed={tab === "snapshots"}
            onClick={() => setTab("snapshots")}
          >
            Snapshots ({snapshots.length})
          </button>
        </div>

        {tab === "history" ? (
          <div className="versions-list">
            {historyEntries.map((entry, idx) => (
              <div className="version-row" key={entry.at + "-" + idx}>
                <div>
                  <strong>{idx ? historyEntries[idx-1].label : "Start of history"}</strong>
                  <small>
                    Step {idx + 1} · {new Date(entry.at).toLocaleTimeString()}
                  </small>
                </div>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onJumpHistory(idx);
                    onClose();
                  }}
                >
                  Jump here
                </button>
              </div>
            ))}
            <div className="version-row" style={{ borderColor: "#243b55" }}>
              <div>
                <strong>Current state {historyEntries.at(-1)?.label}</strong>
                <small>
                  Active edit ({redoEntries.length} redo step
                  {redoEntries.length === 1 ? "" : "s"} available)
                </small>
              </div>
              <span className="project-meta-chip">Current</span>
            </div>
          </div>
        ) : (
          <>
            <p>
              Named snapshots save your non-destructive edits in IndexedDB
              without duplicating the original image.
            </p>
            <div className="org-toolbar">
              <input
                type="text"
                maxLength={60}
                placeholder="Snapshot name (e.g. Warm cafe)"
                aria-label="Snapshot name"
                value={snapName}
                onChange={(e) => setSnapName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void createSnap();
                }}
              />
              <button
                type="button"
                className="button primary"
                onClick={() => void createSnap()}
              >
                <BookmarkPlus size={14} aria-hidden="true" /> Save snapshot
              </button>
            </div>
            {notice && <p role="status">{notice}</p>}
            <div className="versions-list">
              {snapshots.length === 0 ? (
                <p>No snapshots yet. Save one to compare alternate looks.</p>
              ) : (
                snapshots.map((snap) => (
                  <div className="version-row" key={snap.id}>
                    <div>
                      <strong>{snap.name}</strong>
                      <small>
                        {new Date(snap.created).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </small>
                    </div>
                    <div className="version-row-actions">
                      <button
                        type="button"
                        className="button"
                        aria-pressed={compareSnapshotId === snap.id}
                        onClick={() => {
                          onCompareSnapshot(
                            compareSnapshotId === snap.id ? null : snap,
                          );
                          onClose();
                        }}
                      >
                        <Columns2 size={13} aria-hidden="true" />{" "}
                        {compareSnapshotId === snap.id
                          ? "Stop compare"
                          : "Compare"}
                      </button>
                      <button
                        type="button"
                        className="button"
                        onClick={() => {
                          onApplySnapshot(snap.edit, snap.name);
                          onClose();
                        }}
                      >
                        <RotateCcw size={13} aria-hidden="true" /> Restore
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={"Duplicate " + snap.name}
                        onClick={async () => {
                          await saveSnapshot(snap.name + " copy", snap.edit);
                        }}
                      >
                        <Copy size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={"Rename " + snap.name}
                        onClick={async () => {
                          const next = window.prompt(
                            "Rename snapshot:",
                            snap.name,
                          );
                          if (!next?.trim()) return;
                          await renameProjectSnapshot(snap.id, next);
                          setSnapshots(await listProjectSnapshots(projectId));
                        }}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={"Delete " + snap.name}
                        onClick={async () => {
                          await deleteProjectSnapshot(snap.id);
                          if (compareSnapshotId === snap.id) {
                            onCompareSnapshot(null);
                          }
                          setSnapshots(await listProjectSnapshots(projectId));
                        }}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
