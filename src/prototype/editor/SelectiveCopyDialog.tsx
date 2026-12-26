import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Copy, X } from "lucide-react";
import {
  COPY_CATEGORIES,
  type CopyCategory,
} from "../../selectiveCopy";

export function SelectiveCopyDialog({
  mode,
  initialCategories,
  onConfirm,
  onClose,
}: {
  mode: "copy" | "paste";
  initialCategories: CopyCategory[];
  onConfirm: (categories: CopyCategory[]) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<CopyCategory[]>(initialCategories);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);

  function toggle(cat: CopyCategory) {
    setSelected((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  }

  return (
    <dialog
      ref={dialog}
      className="looks-dialog settings-dialog"
      aria-label={mode === "copy" ? "Selective copy edits" : "Selective paste edits"}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        {mode === "copy" ? (
          <Copy size={18} aria-hidden="true" />
        ) : (
          <ClipboardPaste size={18} aria-hidden="true" />
        )}
        <h2>{mode === "copy" ? "Selective Copy" : "Selective Paste"}</h2>
        <button aria-label="Close selective copy dialog" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="settings-body">
        <p>
          Choose which adjustment groups to{" "}
          {mode === "copy" ? "copy from" : "apply to"} this photo.
        </p>
        <div className="versions-list">
          {COPY_CATEGORIES.map((cat) => (
            <label
              key={cat.id}
              className="version-row"
              style={{ cursor: "pointer" }}
            >
              <span>{cat.label}</span>
              <input
                type="checkbox"
                disabled={mode==="paste"&&!initialCategories.includes(cat.id)}
                checked={selected.includes(cat.id)}
                onChange={() => toggle(cat.id)}
              />
            </label>
          ))}
        </div>
        <div className="export-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="button primary"
            disabled={!selected.length}
            onClick={() => {
              onConfirm(selected);
              onClose();
            }}
          >
            {mode === "copy" ? "Copy selected" : "Paste selected"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
