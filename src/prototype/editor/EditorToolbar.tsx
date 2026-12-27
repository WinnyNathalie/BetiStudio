import {
  ArrowLeft,
  CircleHelp,
  Columns2,
  Download,
  Eye,
  ImagePlus,
  Redo2,
  Undo2,
} from "lucide-react";

export function EditorToolbar({
  name,
  autosaveStatus,
  canUndo,
  canRedo,
  compare,
  showingOriginal,
  splitOpen,
  canExport,
  onBack,
  onNameChange,
  onNameBlur,
  onUndo,
  onRedo,
  onToggleCompare,
  onToggleSplit,
  onOpenHelp,
  onImport,
  onOpenExport,
}: {
  name: string;
  autosaveStatus: string;
  canUndo: boolean;
  canRedo: boolean;
  compare: boolean;
  showingOriginal: boolean;
  splitOpen: boolean;
  canExport: boolean;
  onBack: () => void;
  onNameChange: (next: string) => void;
  onNameBlur: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleCompare: () => void;
  onToggleSplit: () => void;
  onOpenHelp: () => void;
  onImport: () => void;
  onOpenExport: () => void;
}) {
  return (
    <header className="editor-bar">
      <div className="editor-bar-left">
        <button
          className="icon-btn"
          title="Back to Home"
          aria-label="Back to Home"
          onClick={onBack}
        >
          <ArrowLeft size={19} />
        </button>
        <div className="editor-name">
          <input
            aria-label="Project name"
            maxLength={100}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={onNameBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          <span aria-live="polite">{autosaveStatus}</span>
        </div>
      </div>
      <div className="editor-bar-center">
        <button
          className="icon-btn"
          title="Undo"
          aria-label="Undo"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={18} />
        </button>
        <button
          className="icon-btn"
          title="Redo"
          aria-label="Redo"
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 size={18} />
        </button>
        <span className="divider" />
        <button
          className={"button compare " + (showingOriginal ? "pressed" : "")}
          title="Compare original and edited photo" onClick={onToggleCompare}
          aria-label={compare ? "Show edited photo" : "Show original photo"}
          aria-pressed={compare}
        >
          <Eye size={17} aria-hidden="true" />
          <span>{showingOriginal ? "Original" : "Compare"}</span>
        </button>
        <button
          className={"button split-compare " + (splitOpen ? "pressed" : "")}
          title="Split comparison" onClick={onToggleSplit}
          aria-label="Split comparison"
          aria-pressed={splitOpen}
        >
          <Columns2 size={16} aria-hidden="true" />
          <span>Split</span>
        </button>
      </div>
      <div className="editor-bar-right">
        <button
          className="icon-btn"
          title="Help and shortcuts"
          aria-label="Help and shortcuts"
          onClick={onOpenHelp}
        >
          <CircleHelp size={18} />
        </button>
        <button className="button import-again" title="Import photo" onClick={onImport}>
          <ImagePlus size={16} aria-hidden="true" />
          <span>Import</span>
        </button>
        <button
          className="button primary export"
          disabled={!canExport}
          title="Export photo" onClick={onOpenExport}
          aria-label="Export photo"
        >
          <Download size={16} aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
