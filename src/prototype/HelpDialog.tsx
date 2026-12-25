import { useEffect, useRef } from "react";
import { CircleHelp, Keyboard, MousePointerClick, ShieldCheck, Sparkles, X } from "lucide-react";

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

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
              Import a JPEG, PNG, or WebP photo by clicking <b>Edit photo</b>,
              dropping a file onto Home, or pressing <b>Ctrl/Cmd + V</b> to
              paste a copied image.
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
          <dl className="shortcut-grid">
            <div>
              <dt>Undo / Redo</dt>
              <dd>
                <kbd>Ctrl/Cmd + Z</kbd> / <kbd>Ctrl/Cmd + Shift + Z</kbd>
              </dd>
            </div>
            <div>
              <dt>Peek original photo</dt>
              <dd>
                Hold <kbd>\</kbd>
              </dd>
            </div>
            <div>
              <dt>Copy / Paste edits</dt>
              <dd>
                <kbd>Ctrl/Cmd + Shift + C</kbd> / <kbd>V</kbd>
              </dd>
            </div>
            <div>
              <dt>Reset one slider</dt>
              <dd>Double-click slider or label</dd>
            </div>
            <div>
              <dt>Zoom viewport</dt>
              <dd>
                <kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd> (when stage focused)
              </dd>
            </div>
            <div>
              <dt>Open this guide</dt>
              <dd>
                <kbd>?</kbd>
              </dd>
            </div>
          </dl>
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
