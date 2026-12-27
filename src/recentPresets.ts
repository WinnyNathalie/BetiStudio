const RECENT_PRESETS_KEY = "beti:recent-presets";
const MAX_RECENT = 8;

export function loadRecentPresets(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function saveRecentPresets(ids: string[]): void {
  try {
    localStorage.setItem(
      RECENT_PRESETS_KEY,
      JSON.stringify(ids.slice(0, MAX_RECENT)),
    );
  } catch {
    // Ignore storage quota.
  }
}

export function recordRecentPreset(id: string): string[] {
  const existing = loadRecentPresets().filter((x) => x !== id);
  const next = [id, ...existing].slice(0, MAX_RECENT);
  saveRecentPresets(next);
  return next;
}

export function removeRecentPreset(id: string): string[] {
  const next = loadRecentPresets().filter((x) => x !== id);
  saveRecentPresets(next);
  return next;
}

export function clearRecentPresets(): string[] {
  saveRecentPresets([]);
  return [];
}
