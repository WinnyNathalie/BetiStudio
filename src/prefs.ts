import { neutral, type Adjustments } from "./engine";
import { applyValues, parseRecipe, type Look } from "./recipes";

export type StageTone = "neutral" | "linen" | "dark";
export type ExportFormat = "image/jpeg" | "image/png" | "image/webp";

export type BetiPrefs = {
  stageTone: StageTone;
  exportFormat: ExportFormat;
  exportQuality: number;
  backupReminderDays: number;
  lastBackupGeneratedAt: number | null;
  backupReminderDismissedAt: number | null;
};

const PREFS_KEY = "beti:prefs";
const CLIPBOARD_KEY = "beti:copied-adjustments";

export const defaultPrefs: BetiPrefs = {
  stageTone: "neutral",
  exportFormat: "image/jpeg",
  exportQuality: 92,
  backupReminderDays: 14,
  lastBackupGeneratedAt: null,
  backupReminderDismissedAt: null,
};

export const stageBackgrounds: Record<StageTone, string> = {
  neutral: "#b9bab9",
  linen: "#dcd6ca",
  dark: "#25282c",
};

export function loadPrefs(): BetiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...defaultPrefs };
    const parsed = JSON.parse(raw) as Partial<BetiPrefs>;
    const stageTone: StageTone =
      parsed.stageTone === "linen" || parsed.stageTone === "dark"
        ? parsed.stageTone
        : "neutral";
    const exportFormat: ExportFormat =
      parsed.exportFormat === "image/png" ||
      parsed.exportFormat === "image/webp"
        ? parsed.exportFormat
        : "image/jpeg";
    const exportQuality =
      typeof parsed.exportQuality === "number" &&
      Number.isFinite(parsed.exportQuality)
        ? Math.max(50, Math.min(100, Math.round(parsed.exportQuality)))
        : 92;
    const backupReminderDays =
      typeof parsed.backupReminderDays === "number" &&
      Number.isFinite(parsed.backupReminderDays)
        ? Math.max(0, Math.min(365, Math.round(parsed.backupReminderDays)))
        : 14;
    const lastBackupGeneratedAt =
      typeof parsed.lastBackupGeneratedAt === "number" &&
      Number.isFinite(parsed.lastBackupGeneratedAt)
        ? parsed.lastBackupGeneratedAt
        : null;
    const backupReminderDismissedAt =
      typeof parsed.backupReminderDismissedAt === "number" &&
      Number.isFinite(parsed.backupReminderDismissedAt)
        ? parsed.backupReminderDismissedAt
        : null;
    return {
      stageTone,
      exportFormat,
      exportQuality,
      backupReminderDays,
      lastBackupGeneratedAt,
      backupReminderDismissedAt,
    };
  } catch {
    return { ...defaultPrefs };
  }
}

export function recordBackupGenerated(now = Date.now()) {
  const current = loadPrefs();
  savePrefs({
    ...current,
    lastBackupGeneratedAt: now,
    backupReminderDismissedAt: null,
  });
}

export function shouldShowBackupReminder(
  prefs: BetiPrefs,
  activeProjectCount: number,
  latestProjectUpdatedAt: number,
  now = Date.now(),
): boolean {
  if (prefs.backupReminderDays <= 0 || activeProjectCount <= 0) return false;
  const intervalMs = prefs.backupReminderDays * 24 * 60 * 60 * 1000;
  if (
    prefs.backupReminderDismissedAt &&
    now - prefs.backupReminderDismissedAt < intervalMs
  ) {
    return false;
  }
  if (!prefs.lastBackupGeneratedAt) {
    return activeProjectCount >= 3;
  }
  const overdue = now - prefs.lastBackupGeneratedAt >= intervalMs;
  const hasNewChanges = latestProjectUpdatedAt > prefs.lastBackupGeneratedAt;
  return overdue && hasNewChanges;
}

export function savePrefs(next: BetiPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    /* Local storage may be restricted in private browsing. */
  }
}

let fallbackCopy: string | null = null;

export function saveCopiedAdjustments(adjustments: Adjustments) {
  const payload = JSON.stringify({
    schemaVersion: 1,
    name: "Copied edits",
    adjustments,
  });
  try {
    localStorage.setItem(CLIPBOARD_KEY, payload);
    fallbackCopy = null;
  } catch {
    fallbackCopy = payload;
  }
  return payload;
}

export function loadCopiedAdjustments(): Adjustments | null {
  try {
    const raw = fallbackCopy ?? localStorage.getItem(CLIPBOARD_KEY);
    if (!raw) return null;
    const recipe = parseRecipe(raw);
    return applyValues(neutral, recipe.adjustments, false);
  } catch {
    return null;
  }
}

export type PresetBundle = {
  schemaVersion: 1;
  kind: "beti-preset-library";
  looks: Look[];
  favorites: string[];
};

export function serializePresetBundle(
  customLooks: Look[],
  favoriteIds: string[],
): string {
  const json = JSON.stringify(
    {
      schemaVersion: 1,
      kind: "beti-preset-library",
      looks: customLooks.map((item) => ({
        id: item.id,
        name: item.name,
        adjustments: item.adjustments,
      })),
      favorites: favoriteIds,
    },
    null,
    2,
  );
  // Never offer a backup that this version cannot restore.
  parsePresetBundle(json);
  return json;
}

const MAX_PRESET_BUNDLE_BYTES = 8 * 1024 * 1024;
const utf8Encoder = new TextEncoder();

export function parsePresetBundle(input: string): PresetBundle {
  if (utf8Encoder.encode(input).byteLength > MAX_PRESET_BUNDLE_BYTES)
    throw Error("Preset backup file exceeds 8 MB.");
  let obj: unknown;
  try {
    obj = JSON.parse(input);
  } catch {
    throw Error("Invalid JSON in preset backup file.");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj))
    throw Error("Invalid preset backup format.");
  const rec = obj as Record<string, unknown>;
  if (rec.schemaVersion !== 1 || rec.kind !== "beti-preset-library")
    throw Error("Choose a valid BetiStudio preset library backup (.json).");
  if (!Array.isArray(rec.looks) || !Array.isArray(rec.favorites))
    throw Error("Preset backup is missing looks or favorites list.");

  const seenIds = new Set<string>();
  const remappedIds = new Map<string, string>();
  const validatedLooks: Look[] = rec.looks.map((entry, idx) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry))
      throw Error(`Invalid preset at position ${idx + 1}.`);
    const item = entry as Record<string, unknown>;
    const rawId =
      typeof item.id === "string" && item.id.trim() && item.id.length <= 120
        ? item.id.trim()
        : crypto.getRandomValues(new Uint32Array(4)).join("-");
    let id = rawId.startsWith("built-") ? `custom-${rawId.slice(6)}` : rawId;
    if (seenIds.has(id)) {
      let suffix = 2;
      while (seenIds.has(`${id}-${suffix}`)) suffix++;
      id = `${id}-${suffix}`;
    }
    seenIds.add(id);
    if (rawId !== id && !remappedIds.has(rawId)) remappedIds.set(rawId, id);
    const parsed = parseRecipe(
      JSON.stringify({
        schemaVersion: 1,
        name: item.name,
        adjustments: item.adjustments,
      }),
    );
    return {
      id,
      schemaVersion: 1,
      name: parsed.name,
      category: "Custom",
      favorite: false,
      adjustments: parsed.adjustments,
    };
  });

  const favorites = Array.from(
    new Set(
      rec.favorites
        .filter(
          (f): f is string =>
            typeof f === "string" && f.length > 0 && f.length <= 120,
        )
        .map((f) => remappedIds.get(f) ?? f),
    ),
  );

  return {
    schemaVersion: 1,
    kind: "beti-preset-library",
    looks: validatedLooks,
    favorites,
  };
}
