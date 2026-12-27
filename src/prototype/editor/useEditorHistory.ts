import { useCallback, useRef, useState } from "react";
import type { Adjustments, Edit } from "../../engine";
import type { HistoryEntry } from "./HistorySnapshotsDialog";

export type AdjustmentKey = keyof Adjustments;

function describeChange(prev: Edit, next: Edit): string {
  if (prev.ratio !== next.ratio) return `Crop ratio ${next.ratio}`;
  if (prev.rotation !== next.rotation) return `Rotate ${next.rotation}°`;
  if (prev.flipX !== next.flipX) return "Flip horizontal";
  if (prev.flipY !== next.flipY) return "Flip vertical";
  if (prev.frame.angle !== next.frame.angle)
    return `Straighten ${next.frame.angle}°`;
  if (JSON.stringify(prev.frame) !== JSON.stringify(next.frame))
    return "Adjust crop frame";
  if (JSON.stringify(prev.masks) !== JSON.stringify(next.masks))
    return "Update local mask";

  if(prev.curves!==next.curves) return "Custom tone curve";
  if(prev.perspective!==next.perspective) return "Perspective";
  if(prev.denoise!==next.denoise) return "Noise reduction";
  if(prev.lut!==next.lut) return "LUT";
  const changed: AdjustmentKey[] = [];
  for (const key of Object.keys(next.adjustments) as AdjustmentKey[]) {
    if (prev.adjustments[key] !== next.adjustments[key]) {
      changed.push(key);
    }
  }
  if (changed.length === 1) {
    const k = changed[0];
    const v = next.adjustments[k];
    const label = k.charAt(0).toUpperCase() + k.slice(1);
    return `${label} ${v > 0 ? "+" : ""}${v}`;
  }
  if (changed.length > 1) return `Updated ${changed.length} adjustments`;
  return "Edit photo";
}

export function useEditorHistory(
  initial: Edit,
  onEditChange: (next: Edit) => void,
) {
  const [edit, setEdit] = useState<Edit>(initial);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [redoEntries, setRedoEntries] = useState<HistoryEntry[]>([]);
  const [interacting, setInteracting] = useState(false);

  const current = useRef<Edit>(initial);
  const transaction = useRef<Edit | null>(null);
  const onEditChangeRef = useRef(onEditChange);
  onEditChangeRef.current = onEditChange;

  const history = historyEntries.map((e) => e.edit);
  const redo = redoEntries.map((e) => e.edit);

  const update = useCallback((next: Edit) => {
    current.current = next;
    setEdit(next);
    onEditChangeRef.current(next);
  }, []);

  const commit = useCallback(
    (next: Edit, customLabel?: string) => {
      if (JSON.stringify(current.current) === JSON.stringify(next)) return;
      const previous = current.current;
      const label = customLabel ?? describeChange(previous, next);
      setHistoryEntries((h) => [
        ...h.slice(-49),
        { edit: previous, label, at: Date.now() },
      ]);
      setRedoEntries([]);
      update(next);
    },
    [update],
  );

  const begin = useCallback(() => {
    if (!transaction.current) transaction.current = current.current;
    setInteracting(true);
  }, []);

  const end = useCallback(() => {
    setInteracting(false);
    const start = transaction.current;
    transaction.current = null;
    if (start && JSON.stringify(start) !== JSON.stringify(current.current)) {
      const label = describeChange(start, current.current);
      setHistoryEntries((h) => [
        ...h.slice(-49),
        { edit: start, label, at: Date.now() },
      ]);
      setRedoEntries([]);
    }
  }, []);

  const setValue = useCallback(
    (key: AdjustmentKey, value: number) => {
      update({
        ...current.current,
        adjustments: { ...current.current.adjustments, [key]: value },
      });
    },
    [update],
  );

  const resetValue = useCallback(
    (key: AdjustmentKey) => {
      commit({
        ...current.current,
        adjustments: { ...current.current.adjustments, [key]: 0 },
      });
    },
    [commit],
  );

  const resetFields = useCallback(
    (keys: AdjustmentKey[]) => {
      const changes = Object.fromEntries(keys.map((k) => [k, 0]));
      commit({
        ...current.current,
        adjustments: { ...current.current.adjustments, ...changes },
      });
    },
    [commit],
  );

  const undo = useCallback(() => {
    if (!historyEntries.length) return;
    const previous = current.current;
    const last = historyEntries[historyEntries.length - 1];
    setRedoEntries((f) => [
      { edit: previous, label: last.label, at: Date.now() },
      ...f,
    ]);
    update(last.edit);
    setHistoryEntries((h) => h.slice(0, -1));
  }, [historyEntries, update]);

  const forward = useCallback(() => {
    if (!redoEntries.length) return;
    const previous = current.current;
    const first = redoEntries[0];
    setHistoryEntries((h) => [
      ...h,
      { edit: previous, label: first.label, at: Date.now() },
    ]);
    update(first.edit);
    setRedoEntries((f) => f.slice(1));
  }, [redoEntries, update]);

  const jumpHistory = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= historyEntries.length) return;
      const target = historyEntries[targetIndex];
      const movedToRedo: HistoryEntry[] = [
        ...historyEntries.slice(targetIndex).map((entry,i)=>({...entry,edit:historyEntries[targetIndex+i+1]?.edit??current.current})),
      ];
      setHistoryEntries(historyEntries.slice(0, targetIndex));
      setRedoEntries((f) => [...movedToRedo, ...f]);
      update(target.edit);
    },
    [historyEntries, update],
  );

  return {
    edit,
    current,
    history,
    redo,
    historyEntries,
    redoEntries,
    interacting,
    update,
    commit,
    begin,
    end,
    setValue,
    resetValue,
    resetFields,
    undo,
    forward,
    jumpHistory,
  };
}
