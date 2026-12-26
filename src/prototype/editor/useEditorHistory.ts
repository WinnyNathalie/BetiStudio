import { useCallback, useRef, useState } from "react";
import type { Adjustments, Edit } from "../../engine";

export type AdjustmentKey = keyof Adjustments;

export function useEditorHistory(
  initial: Edit,
  onEditChange: (next: Edit) => void,
) {
  const [edit, setEdit] = useState<Edit>(initial);
  const [history, setHistory] = useState<Edit[]>([]);
  const [redo, setRedo] = useState<Edit[]>([]);
  const [interacting, setInteracting] = useState(false);

  const current = useRef<Edit>(initial);
  const transaction = useRef<Edit | null>(null);
  const onEditChangeRef = useRef(onEditChange);
  onEditChangeRef.current = onEditChange;

  const update = useCallback((next: Edit) => {
    current.current = next;
    setEdit(next);
    onEditChangeRef.current(next);
  }, []);

  const commit = useCallback(
    (next: Edit) => {
      if (JSON.stringify(current.current) === JSON.stringify(next)) return;
      const previous = current.current;
      setHistory((h) => [...h.slice(-49), previous]);
      setRedo([]);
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
      setHistory((h) => [...h.slice(-49), start]);
      setRedo([]);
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
    if (!history.length) return;
    const previous = current.current;
    const target = history[history.length - 1];
    setRedo((f) => [previous, ...f]);
    update(target);
    setHistory((h) => h.slice(0, -1));
  }, [history, update]);

  const forward = useCallback(() => {
    if (!redo.length) return;
    const previous = current.current;
    const target = redo[0];
    setHistory((h) => [...h, previous]);
    update(target);
    setRedo((f) => f.slice(1));
  }, [redo, update]);

  return {
    edit,
    current,
    history,
    redo,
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
  };
}
