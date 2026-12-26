import { encodeEdit, decodeEdit } from "./editCodec";
import type { Edit } from "./engine";
import type { Project } from "./projects";
export type RecoveryDraft = {
  projectId: string;
  sessionId?: string;
  generation?: string;
  name: string;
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
export function loadRecoveryDraft(id: string, project?: Project) {
  let latest: RecoveryDraft | null = null;
  try {
    const prefix = key(id);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !(k === prefix || k.startsWith(prefix + ":"))) continue;
      try {
        const draft: RecoveryDraft = JSON.parse(
          localStorage.getItem(k) ?? "null",
        );
        if (
          draft.projectId !== id ||
          typeof draft.name !== "string" ||
          !Number.isSafeInteger(draft.revision) ||
          !Number.isSafeInteger(draft.updatedAt) ||
          draft.updatedAt <= (latest?.updatedAt ?? 0)
        )
          continue;
        if (
          project &&
          (draft.generation !== project.generation ||
            draft.revision !== project.revision ||
            draft.updatedAt <= project.updated)
        )
          continue;
        latest = { ...draft, edit: decodeEdit(draft.edit) };
      } catch {
        /* A broken draft must not mask another session. */
      }
    }
  } catch {
    /* Storage disabled. */
  }
  return latest;
}
export function clearRecoveryDraft(id: string, session?: string) {
  try {
    localStorage.removeItem(key(id, session));
  } catch {
    /* Storage disabled. */
  }
}
