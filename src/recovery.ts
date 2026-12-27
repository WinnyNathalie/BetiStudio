import { encodeEdit, decodeEdit, sameEdit } from "./editCodec";
import type { Edit } from "./engine";
import type { Project } from "./projects";
export type RecoveryDraft = {
  projectId: string;
  sessionId?: string;
  generation?: string;
  name: string;
  baseName?: string;
  revision: number;
  updatedAt: number;
  edit: Edit;
};
function key(id: string, session?: string) {
  return "beti:recovery:" + id + (session ? ":" + session : "");
}
export function saveRecoveryDraft(draft: RecoveryDraft) {
  try {
    localStorage.setItem(
      key(draft.projectId, draft.sessionId),
      JSON.stringify({ ...draft, edit: encodeEdit(draft.edit) }),
    );
  } catch {
    /* Best effort if quota is exhausted. */
  }
}
// A revision predating a real edit (or unknown legacy history) is only
// offered as a separate backup. Wall clocks are never proof of a commit.
export function recoveryConflict(draft: RecoveryDraft, project: Project) {
  return (
    draft.revision < (project.editRevision ?? project.revision) ||
    draft.revision > project.revision
  );
}

export function recoveryName(draft: RecoveryDraft, project: Project) {
  return draft.revision === project.revision || draft.baseName === project.name
    ? draft.name
    : project.name;
}

export function loadRecoveryDraft(id: string, project?: Project) {
  let latest: (RecoveryDraft & { raw: string }) | null = null;
  if (project && (project.deletedAt || project.id !== id)) return null;
  try {
    const prefix = key(id);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !(k === prefix || k.startsWith(prefix + ":"))) continue;
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const draft: RecoveryDraft = JSON.parse(raw);
        if (
          draft.projectId !== id ||
          (draft.sessionId !== undefined &&
            typeof draft.sessionId !== "string") ||
          k !== key(id, draft.sessionId) ||
          typeof draft.name !== "string" ||
          !Number.isSafeInteger(draft.revision) ||
          draft.revision < 0 ||
          !Number.isSafeInteger(draft.updatedAt) ||
          draft.updatedAt <= 0 ||
          (project && draft.generation !== project.generation)
        )
          continue;
        const edit = decodeEdit(draft.edit);
        if (project) {
          if (
            sameEdit(edit, project.edit) &&
            recoveryName(draft, project) === project.name
          )
            continue;
          // Prefer directly recoverable work over a competing version.
          if (
            latest &&
            recoveryConflict(draft, project) !==
              recoveryConflict(latest, project)
          ) {
            if (recoveryConflict(draft, project)) continue;
          } else if (latest && draft.updatedAt <= latest.updatedAt) continue;
        } else if (latest && draft.updatedAt <= latest.updatedAt) continue;
        latest = { ...draft, edit, raw };
      } catch {
        /* A broken draft must not mask another session. */
      }
    }
  } catch {
    /* Storage disabled. */
  }
  return latest;
}

// Never delete a newer value written by the originating tab while the
// recovery banner was open.
export function removePresentedDraft(draft: RecoveryDraft & { raw: string }) {
  const k = key(draft.projectId, draft.sessionId);
  try {
    const raw = localStorage.getItem(k);
    if (raw === null) return true;
    if (raw !== draft.raw) return false;
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function clearRecoveryDraft(id: string, session?: string) {
  try {
    localStorage.removeItem(key(id, session));
  } catch {
    /* Storage disabled. */
  }
}
