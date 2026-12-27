import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";
import { initialEdit } from "./engine";
import { defaultPrefs, shouldShowBackupReminder } from "./prefs";
import {
  clearRecoveryDraft,
  loadRecoveryDraft,
  saveRecoveryDraft,
} from "./recovery";
import { crc32Bytes, parseWorkspaceArchive } from "./workspaceBackup";

describe("backup reminder policy (FR-41)", () => {
  const day = 24 * 60 * 60 * 1000;

  it("stays silent when disabled or when no projects exist", () => {
    expect(
      shouldShowBackupReminder(
        { ...defaultPrefs, backupReminderDays: 0 },
        5,
        Date.now(),
      ),
    ).toBe(false);
    expect(
      shouldShowBackupReminder(
        { ...defaultPrefs, backupReminderDays: 14 },
        0,
        Date.now(),
      ),
    ).toBe(false);
  });

  it("prompts when 3+ projects exist without any generated backup, and respects dismissal", () => {
    const now = 1_700_000_000_000;
    expect(
      shouldShowBackupReminder(
        {
          ...defaultPrefs,
          backupReminderDays: 14,
          lastBackupGeneratedAt: null,
        },
        3,
        now,
        now,
      ),
    ).toBe(true);
    expect(
      shouldShowBackupReminder(
        {
          ...defaultPrefs,
          backupReminderDays: 14,
          lastBackupGeneratedAt: null,
          backupReminderDismissedAt: now - 2 * day,
        },
        3,
        now,
        now,
      ),
    ).toBe(false);
  });

  it("only prompts after interval when new project changes happened since last backup", () => {
    const now = 1_700_000_000_000;
    const lastBackup = now - 20 * day;
    expect(
      shouldShowBackupReminder(
        {
          ...defaultPrefs,
          backupReminderDays: 14,
          lastBackupGeneratedAt: lastBackup,
        },
        2,
        lastBackup - 1000,
        now,
      ),
    ).toBe(false);
    expect(
      shouldShowBackupReminder(
        {
          ...defaultPrefs,
          backupReminderDays: 14,
          lastBackupGeneratedAt: lastBackup,
        },
        2,
        lastBackup + 1000,
        now,
      ),
    ).toBe(true);
  });
});

describe("automatic crash recovery drafts (FR-40)", () => {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", mockStorage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves, loads, and clears recovery drafts safely", () => {
    const edit = initialEdit();
    edit.adjustments.exposure = 0.75;
    saveRecoveryDraft({
      projectId: "proj-1",
      name: "Cafe",
      revision: 2,
      updatedAt: 123456,
      edit,
    });
    const loaded = loadRecoveryDraft("proj-1");
    expect(loaded?.edit.adjustments.exposure).toBe(0.75);
    expect(loaded?.revision).toBe(2);

    clearRecoveryDraft("proj-1");
    expect(loadRecoveryDraft("proj-1")).toBeNull();
  });

  it("returns null on corrupted recovery JSON", () => {
    store.set("beti:recovery:bad", "{broken");
    expect(loadRecoveryDraft("bad")).toBeNull();
  });
});

describe("workspace archive validation & CRC32 integrity (FR-38)", () => {
  it("validates a well-formed .betiworkspace archive and detects byte corruption", async () => {
    const imgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
    const manifest = {
      schemaVersion: 1,
      kind: "beti-workspace-backup",
      exportedAt: Date.now(),
      projects: [
        {
          id: "p1",
          version: 1,
          name: "Food",
          updated: Date.now(),
          edit: initialEdit(),
          revision: 1,
          sample: false,
          thumbnail: "",
          originalFile: "originals/p1.jpg",
          originalType: "image/jpeg",
          originalBytes: imgBytes.byteLength,
          originalCrc32: crc32Bytes(imgBytes),
        },
      ],
      folders: [],
      versions: [],
      snapshots: [],
      looks: [],
      favorites: [],
      brandKit: {},
      prefs: defaultPrefs,
    };

    const archive = zipSync({
      "manifest.json": strToU8(JSON.stringify(manifest)),
      "originals/p1.jpg": imgBytes,
    });
    const parsed = await parseWorkspaceArchive(
      new Blob([new Uint8Array(archive)]),
    );
    expect(parsed.manifest.projects).toHaveLength(1);
    expect(parsed.manifest.projects[0].name).toBe("Food");

    // Corrupt a single byte in the photo payload.
    const corruptedBytes = new Uint8Array(imgBytes);
    corruptedBytes[4] ^= 0xff;
    const corruptedArchive = zipSync({
      "manifest.json": strToU8(JSON.stringify(manifest)),
      "originals/p1.jpg": corruptedBytes,
    });
    await expect(
      parseWorkspaceArchive(new Blob([new Uint8Array(corruptedArchive)])),
    ).rejects.toThrow(/checksum/i);
  });
});
