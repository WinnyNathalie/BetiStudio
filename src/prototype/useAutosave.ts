import { useEffect, useRef, useState } from "react";
import { randomId, save, storageError, type Session } from "../projects";
import { clearRecoveryDraft, saveRecoveryDraft } from "../recovery";
import type { Edit } from "../engine";

export function useAutosave(session: Session) {
  const [sessionId] = useState(randomId);
  const latest = useRef(session.project);
  const persistedName = useRef(session.project.name);
  const pending = useRef<Promise<boolean> | null>(null);
  const dirty = useRef(!session.project.revision);
  const [status, setStatus] = useState(
    dirty.current ? "Not saved" : "Saved locally",
  );
  const [error, setError] = useState(
    dirty.current
      ? "Could not save the original. Retry or export before leaving."
      : "",
  );
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  function flush(): Promise<boolean> {
    if (pending.current) return pending.current;
    if (!dirty.current) return Promise.resolve(true);
    setStatus("Saving…");
    async function drain() {
      try {
        while (dirty.current) {
          const snapshot = latest.current;
          const saved = await save(session, snapshot);
          persistedName.current = saved.name;
          dirty.current = snapshot !== latest.current;
          latest.current = dirty.current
            ? {
                ...latest.current,
                revision: saved.revision,
                editRevision: saved.editRevision,
              }
            : saved;
          if (dirty.current) writeDraft();
        }
        const anchor = "#project=" + session.project.id;
        if (location.hash !== anchor) history.replaceState(null, "", anchor);
        clearRecoveryDraft(session.project.id, sessionId);
        setStatus("Saved locally");
        setError("");
        return true;
      } catch (e) {
        setStatus("Not saved");
        setError(storageError(e));
        return false;
      } finally {
        pending.current = null;
      }
    }
    pending.current = drain();
    return pending.current;
  }
  function change(patch: { edit?: Edit; name?: string; thumbnail?: string }) {
    // A thumbnail-only refresh after a successful save has no recoverable
    // changes. A reload during its transaction must not resurrect an old edit.
    const needsDraft = dirty.current || patch.edit !== undefined || patch.name !== undefined;
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    if (needsDraft) writeDraft();
    void flush();
  }
  function writeDraft() {
    saveRecoveryDraft({
      sessionId,
      generation: latest.current.generation,
      projectId: latest.current.id,
      name: latest.current.name,
      baseName: persistedName.current,
      revision: latest.current.revision,
      updatedAt: Date.now(),
      edit: latest.current.edit,
    });
  }
  async function leave(action: () => void) {
    if (
      (await flush()) ||
      window.confirm("Changes are not saved. Leave and lose unsaved edits?")
    )
      action();
  }
  return {
    status,
    error,
    change,
    flush,
    leave,
    async projectForHistory() {
      if (!(await flush()))
        throw Error("Save the project before adding history.");
      return latest.current;
    },
    name: () => latest.current.name,
  };
}
