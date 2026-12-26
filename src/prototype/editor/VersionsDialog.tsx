import { useEffect, useRef, useState } from "react";
import { History, RotateCcw, Save, Trash2, X } from "lucide-react";
import type { Edit } from "../../engine";
import {
  deleteProjectVersion,
  listProjectVersions,
  saveProjectVersion,
  type Project,
  type ProjectVersion,
} from "../../projects";

export function VersionsDialog({
  projectForHistory,
  projectId,
  currentEdit,
  onRestore,
  onClose,
}: {
  projectForHistory: () => Promise<Project>;
  projectId: string;
  currentEdit: Edit;
  onRestore: (edit: Edit, label: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [label, setLabel] = useState("");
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
    listProjectVersions(projectId)
      .then((list) => {
        if (alive) setVersions(list);
      })
      .catch(() => {
        if (alive) setError("Could not load version history.");
      });
    return () => {
      alive = false;
    };
  }, [projectId]);

  async function handleSave() {
    setError("");
    setNotice("");
    try {
      const name =
        label.trim() ||
        `Checkpoint ${new Date().toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      await saveProjectVersion(await projectForHistory(), currentEdit, name);
      setLabel("");
      setVersions(await listProjectVersions(projectId));
      setNotice(`Saved "${name}". Original photo is not duplicated.`);
    } catch {
      setError("Could not save version checkpoint.");
    }
  }

  async function handleRestore(ver: ProjectVersion) {
    setError("");
    setNotice("");
    try {
      // Preserve current state as a safety checkpoint before restoring.
      await saveProjectVersion(await projectForHistory(), currentEdit, "Before restore");
      onRestore(ver.edit, ver.label);
      setVersions(await listProjectVersions(projectId));
      setNotice(
        `Restored "${ver.label}". Previous state saved as "Before restore".`,
      );
    } catch {
      setError("Could not restore this version.");
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteProjectVersion(id);
      setVersions(await listProjectVersions(projectId));
    } catch {
      setError("Could not delete version.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog"
      aria-label="Project version history"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <History size={18} aria-hidden="true" />
        <h2>Version checkpoints</h2>
        <button aria-label="Close version checkpoints" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <p>
          Save lightweight edit checkpoints without duplicating your original
          photo. Restoring a checkpoint automatically saves your current state
          first.
        </p>
        <div className="org-toolbar">
          <input
            type="text"
            maxLength={60}
            placeholder="Checkpoint name (optional)"
            aria-label="Checkpoint name"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleSave();
            }}
          />
          <button
            type="button"
            className="button primary"
            onClick={() => void handleSave()}
          >
            <Save size={14} aria-hidden="true" /> Save checkpoint
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <div className="versions-list">
          {versions.length === 0 ? (
            <p>No checkpoints saved for this project yet.</p>
          ) : (
            versions.map((ver) => (
              <div className="version-row" key={ver.id}>
                <div>
                  <strong>{ver.label}</strong>
                  <small>
                    {new Date(ver.created).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </small>
                </div>
                <div className="version-row-actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => void handleRestore(ver)}
                  >
                    <RotateCcw size={13} aria-hidden="true" /> Restore
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={"Delete checkpoint " + ver.label}
                    onClick={() => void handleDelete(ver.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
