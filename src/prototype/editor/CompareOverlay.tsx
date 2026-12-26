import { useRef } from "react";

export type CanvasBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export function CompareOverlay({
  canvasBox,
  splitPos,
  onSplitPosChange,
  getStageRect,
}: {
  canvasBox: CanvasBox;
  splitPos: number;
  onSplitPosChange: (next: number | ((prev: number) => number)) => void;
  getStageRect: () => DOMRect | null;
}) {
  const splitDrag = useRef<number | null>(null);

  return (
    <div
      className="split-overlay"
      style={{
        left: canvasBox.left,
        top: canvasBox.top,
        width: canvasBox.width,
        height: canvasBox.height,
      }}
    >
      <span className="split-tag before">Original</span>
      <span className="split-tag after">Edited</span>
      <div
        className="split-divider"
        role="slider"
        tabIndex={0}
        aria-label="Before and after split divider"
        aria-valuemin={5}
        aria-valuemax={95}
        aria-valuenow={Math.round(splitPos)}
        style={{ left: `${splitPos}%` }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            onSplitPosChange((p) => Math.max(5, p - step));
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            onSplitPosChange((p) => Math.min(95, p + step));
          }
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          splitDrag.current = e.pointerId;
        }}
        onPointerMove={(e) => {
          if (splitDrag.current !== e.pointerId) return;
          e.stopPropagation();
          const sRect = getStageRect();
          if (!sRect) return;
          const relX =
            ((e.clientX - sRect.left - canvasBox.left) / canvasBox.width) * 100;
          onSplitPosChange(Math.max(5, Math.min(95, relX)));
        }}
        onPointerUp={(e) => {
          if (splitDrag.current === e.pointerId) splitDrag.current = null;
        }}
        onPointerCancel={() => {
          splitDrag.current = null;
        }}
      >
        <span className="split-knob" aria-hidden="true">
          ‹ ›
        </span>
      </div>
    </div>
  );
}
