export type ShortcutAction =
  | "undo"
  | "redo"
  | "compareHold"
  | "splitToggle"
  | "fullscreen"
  | "zoom100"
  | "copyEdits"
  | "pasteEdits"
  | "help";

export type ShortcutMap = Record<ShortcutAction, string>;

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  undo: "mod+z",
  redo: "mod+shift+z",
  compareHold: "\\",
  splitToggle: "s",
  fullscreen: "f",
  zoom100: "1",
  copyEdits: "mod+shift+c",
  pasteEdits: "mod+shift+v",
  help: "?",
};

export const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  undo: "Undo",
  redo: "Redo",
  compareHold: "Hold to compare original",
  splitToggle: "Toggle split comparison",
  fullscreen: "Toggle distraction-free fullscreen",
  zoom100: "Toggle 1:1 pixel zoom",
  copyEdits: "Copy edits",
  pasteEdits: "Paste edits",
  help: "Help and shortcuts",
};

const RESERVED_SHORTCUTS = new Set([
  "mod+t",
  "mod+w",
  "mod+n",
  "mod+r",
  "mod+l",
  "mod+q",
  "mod+tab",
]);

const SHORTCUTS_KEY = "beti:shortcuts";

export function normalizeCombo(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "");
}

export function isReservedShortcut(combo: string): boolean {
  return RESERVED_SHORTCUTS.has(normalizeCombo(combo));
}

export function loadShortcuts(): ShortcutMap {
  try {
    const raw = localStorage.getItem(SHORTCUTS_KEY);
    if (!raw) return { ...DEFAULT_SHORTCUTS };
    const parsed = JSON.parse(raw) as Partial<ShortcutMap>;
    const out: ShortcutMap = { ...DEFAULT_SHORTCUTS };
    for (const action of Object.keys(DEFAULT_SHORTCUTS) as ShortcutAction[]) {
      const val = parsed[action];
      if (
        typeof val === "string" &&
        val.trim() &&
        !isReservedShortcut(val)
      ) {
        out[action] = normalizeCombo(val);
      }
    }
    return out;
  } catch {
    return { ...DEFAULT_SHORTCUTS };
  }
}

export function saveShortcuts(map: ShortcutMap): void {
  try {
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota.
  }
}

export function findShortcutConflict(
  map: ShortcutMap,
  action: ShortcutAction,
  combo: string,
): ShortcutAction | null {
  const norm = normalizeCombo(combo);
  for (const key of Object.keys(map) as ShortcutAction[]) {
    if (key !== action && normalizeCombo(map[key]) === norm) return key;
  }
  return null;
}

export function eventToCombo(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("mod");
  if (e.altKey) parts.push("alt");
  if (e.shiftKey && e.key !== "?") parts.push("shift");
  parts.push(e.key.toLowerCase());
  return parts.join("+");
}

export function formatCombo(combo: string): string {
  const isMac =
    typeof navigator !== "undefined" &&
    /mac/i.test(navigator.platform || navigator.userAgent);
  return combo
    .split("+")
    .map((part) => {
      if (part === "mod") return isMac ? "Cmd" : "Ctrl";
      if (part === "shift") return "Shift";
      if (part === "alt") return isMac ? "Opt" : "Alt";
      return part.length === 1 ? part.toUpperCase() : part;
    })
    .join(" + ");
}
