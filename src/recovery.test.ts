import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { sameEdit } from "./editCodec";
import { initialEdit } from "./engine";
import type { Project } from "./projects";
import {
  loadRecoveryDraft,
  saveRecoveryDraft,
  recoveryConflict,
  recoveryName,
  removePresentedDraft,
  type RecoveryDraft,
} from "./recovery";
const project: Project = {
  id: "tin",
  generation: "first",
  revision: 8,
  editRevision: 4,
  version: 1,
  sample: false,
  updated: 999,
  name: "New name",
  thumbnail: "",
  edit: initialEdit(),
};
function draft(
  sessionId: string,
  revision = 4,
  updatedAt = 500,
): RecoveryDraft {
  const edit = initialEdit();
  edit.adjustments.exposure = 0.25;
  return {
    projectId: "tin",
    generation: "first",
    revision,
    updatedAt,
    name: "Previous",
    sessionId,
    edit,
  };
}
const current = () => loadRecoveryDraft("tin", project);
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    get length() {
      return store.size;
    },
    key: (i: number) => [...store.keys()][i],
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());
it("uses persisted content rather than general timestamp or newest session alone", () => {
  saveRecoveryDraft(draft("older", 5, 123));
  saveRecoveryDraft(draft("other", 3, 5000));
  expect(current()?.sessionId).toBe("older");
  expect(recoveryConflict(draft("older", 5), project)).toBe(false);
  expect(recoveryConflict(draft("other", 3), project)).toBe(true);
  expect(recoveryConflict(draft("future", 9), project)).toBe(true);
});
it("treats unknown legacy revision gaps conservatively", () => {
  const legacy = { ...project, editRevision: undefined };
  saveRecoveryDraft(draft("old"));
  expect(loadRecoveryDraft(project.id, legacy)).not.toBeNull();
  expect(recoveryConflict(draft("old"), legacy)).toBe(true);
  expect(recoveryConflict(draft("old", 8), legacy)).toBe(false);
});
it("does not roll back a rename or forget a pending name after a tag change", () => {
  const pending = { ...draft("A"), baseName: "New name", name: "Pending" };
  expect(recoveryName(pending, project)).toBe("Pending");
  expect(recoveryName(pending, { ...project, name: "Another tab" })).toBe(
    "Another tab",
  );
});
it("retains a new write to the same session when discarding a displayed draft", () => {
  saveRecoveryDraft(draft("A"));
  const old = current()!;
  saveRecoveryDraft({ ...draft("A"), name: "Replacement" });
  expect(removePresentedDraft(old)).toBe(false);
  expect(current()?.name).toBe("Replacement");
});
it("ignores identical committed data, mismatched projects, generations and deleted parents", () => {
  saveRecoveryDraft({ ...draft("A"), edit: project.edit });
  expect(current()).toBeNull();
  saveRecoveryDraft(draft("A"));
  expect(loadRecoveryDraft("tin", { ...project, id: "wrong" })).toBeNull();
  expect(
    loadRecoveryDraft("tin", { ...project, generation: "second" }),
  ).toBeNull();
  expect(loadRecoveryDraft("tin", { ...project, deletedAt: 999 })).toBeNull();
});
it("does not let broken or mis-keyed sessions shadow a valid draft", () => {
  saveRecoveryDraft(draft("A"));
  store.set("beti:recovery:tin:B", JSON.stringify(draft("C", 5, 4444)));
  store.set("beti:recovery:tin:D", "broken");
  expect(current()?.sessionId).toBe("A");
});

it("compares nested masks, geometry and curves independent of object key order", () => {
  const edit = initialEdit();
  edit.curves = {
    curve: [
      { x: 0, y: 0 },
      { x: 255, y: 248 },
    ],
  };
  const copy = structuredClone(edit);
  expect(sameEdit(edit, { ...copy, masks: undefined })).toBe(true);
  copy.curves!.curve![1].y = 255;
  expect(sameEdit(edit, copy)).toBe(false);
  expect(sameEdit(edit, { ...edit, rotation: 90 })).toBe(false);
  expect(sameEdit(edit, { ...edit, masks: [] })).toBe(false);
});

it("distinguishes a changed LUT entry in an otherwise equal clone", () => {
  const edit = initialEdit();
  edit.lut = {
    enabled: true,
    intensity: 100,
    lut: {
      title: "test",
      size: 2,
      domainMin: [0, 0, 0],
      domainMax: [1, 1, 1],
      table: new Float32Array(24),
    },
  };
  const copy = structuredClone(edit);
  expect(sameEdit(edit, copy)).toBe(true);
  copy.lut!.lut.table[23] = 0.5;
  expect(sameEdit(edit, copy)).toBe(false);
});
