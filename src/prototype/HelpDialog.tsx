import { useEffect, useRef, useState } from "react";
import { CircleHelp, Keyboard, MousePointerClick, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_LABELS,
  eventToCombo,
  findShortcutConflict,
  formatCombo,
  isReservedShortcut,
  loadShortcuts,
  saveShortcuts,
  type ShortcutAction,
  type ShortcutMap,
} from "../shortcuts";

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shortcuts, setShortcuts] = useState<ShortcutMap>(() => loadShortcuts());
  const [capturing, setCapturing] = useState<ShortcutAction | null>(null);
  const [shortcutMsg, setShortcutMsg] = useState("");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  useEffect(() => {
    if (!capturing) return;
    function onKey(e: KeyboardEvent) {
      if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setCapturing(null);
        return;
      }
      const combo = eventToCombo(e);
      if (isReservedShortcut(combo)) {
        setShortcutMsg(
          `${formatCombo(combo)} is reserved by the browser. Choose another shortcut.`,
        );
        setCapturing(null);
        return;
      }
      const conflict = findShortcutConflict(shortcuts, capturing!, combo);
      if (conflict) {
        setShortcutMsg(
          `${formatCombo(combo)} is already assigned to "${SHORTCUT_LABELS[conflict]}".`,
        );
        setCapturing(null);
        return;
      }
      const next = { ...shortcuts, [capturing!]: combo };
      setShortcuts(next);
      saveShortcuts(next);
      setShortcutMsg(
        `Updated "${SHORTCUT_LABELS[capturing!]}" to ${formatCombo(combo)}.`,
      );
      setCapturing(null);
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [capturing, shortcuts]);

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog help-dialog"
      aria-label="Help and shortcuts"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <CircleHelp size={18} aria-hidden="true" />
        <h2>Quick guide &amp; shortcuts</h2>
        <button aria-label="Close help" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <section className="settings-card">
          <h3>
            <Sparkles size={16} aria-hidden="true" /> Fast ways to start
          </h3>
          <ul className="help-list">
            <li>
              Choose <b>Edit photo</b> to import JPEG, PNG or WebP. On Android,
              tap <b>Gallery</b> or <b>Import photo</b> for the system photo
              picker, <b>Browse Files</b> for storage, or <b>Camera</b> to take
              a photo. Your device controls which sources appear. You can also
              drop a file onto Home or paste with <b>Ctrl/Cmd + V</b>.
            </li>
            <li>
              In <b>Light</b>, click <b>Auto tone</b> for an automatic balanced
              starting point that you can fine-tune or undo.
            </li>
            <li>
              In <b>Color &rarr; Basic</b>, click{" "}
              <b>Pick neutral white balance</b> and click a white or gray
              surface in your photo to remove warm or cool lighting casts.
            </li>
          </ul>
        </section>

        <section className="settings-card">
          <h3>
            <MousePointerClick size={16} aria-hidden="true" /> Direct canvas
            gestures
          </h3>
          <ul className="help-list">
            <li>
              <b>Zoom &amp; pan:</b> scroll with mouse wheel or pinch with two
              fingers to zoom (50% to 500%), then drag to move around.
            </li>
            <li>
              <b>Crop framing:</b> drag any of the 4 white corner brackets
              inward or outward to resize the crop frame, and drag inside the
              photo to reposition.
            </li>
            <li>
              <b>Brush masking:</b> new masks start at +0.50 Exposure so your
              stroke is immediately visible. Hold <b>Space</b> while dragging to
              pan without leaving Paint mode.
            </li>
          </ul>
        </section>

        <section className="settings-card">
          <h3>
            <Keyboard size={16} aria-hidden="true" /> Keyboard shortcuts
          </h3>
          <p>
            Click any shortcut button to customize it. Browser-reserved keys are
            protected automatically.
          </p>
          {shortcutMsg && <p role="status">{shortcutMsg}</p>}
          <div className="versions-list">
            {(Object.keys(DEFAULT_SHORTCUTS) as ShortcutAction[]).map(
              (action) => (
                <div className="version-row" key={action}>
                  <span>{SHORTCUT_LABELS[action]}</span>
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      setShortcutMsg("");
                      setCapturing(action);
                    }}
                  >
                    {capturing === action
                      ? "Press keys…"
                      : formatCombo(shortcuts[action])}
                  </button>
                </div>
              ),
            )}
          </div>
          <div className="look-actions" style={{ marginTop: 10 }}>
            <button
              type="button"
              onClick={() => {
                setShortcuts({ ...DEFAULT_SHORTCUTS });
                saveShortcuts({ ...DEFAULT_SHORTCUTS });
                setShortcutMsg("Restored default keyboard shortcuts.");
              }}
            >
              <RotateCcw size={14} aria-hidden="true" /> Restore defaults
            </button>
          </div>
        </section>

        <section className="settings-card">
          <h3>
            <ShieldCheck size={16} aria-hidden="true" /> Privacy &amp; local
            backups
          </h3>
          <p>
            Photos never upload to any server. Everything saves inside this
            browser. Download a <b>.beti</b> backup from Home or Export, and
            back up custom presets from <b>Settings</b> before clearing site
            data or switching devices.
          </p>
        </section>
      </div>
    </dialog>
  );
}
