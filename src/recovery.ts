import { encodeEdit, decodeEdit } from "./editCodec";
import type { Edit } from "./engine";

export type RecoveryDraft = {
  projectId: string;
  name: string;
  revision: number;
  updatedAt: number;
  edit: Edit;
};

const PREFIX = "beti:recovery:";

export function saveRecoveryDraft(draft: RecoveryDraft): void {
  try {
    localStorage.setItem(
      PREFIX + draft.projectId,
      JSON.stringify({ ...draft, edit: encodeEdit(draft.edit) }),
    );
  } catch {
    // Best-effort crash recovery; ignore quota limits.
  }
}

export function loadRecoveryDraft(projectId: string): RecoveryDraft | null {
  try {
    const raw = localStorage.getItem(PREFIX + projectId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RecoveryDraft>;
    if (
      parsed.projectId !== projectId ||
      typeof parsed.revision !== "number" ||
      typeof parsed.updatedAt !== "number" ||
      !parsed.edit ||
      typeof parsed.edit !== "object"
    ) {
      return null;
    }
    parsed.edit = decodeEdit(parsed.edit);
    return parsed as RecoveryDraft;
  } catch {
    return null;
  }
}

export function clearRecoveryDraft(projectId: string): void {
  try {
    localStorage.removeItem(PREFIX + projectId);
  } catch {
    // Ignore storage restriction.
  }
}
