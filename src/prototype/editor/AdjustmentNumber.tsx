import { useRef, useState } from "react";

interface NumberProps {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  begin: () => void;
  end: () => void;
  change: (next: number) => void;
}

// Keep incomplete typing local. Only valid numbers enter the live edit transaction.
export function AdjustmentNumber({
  name,
  value,
  min,
  max,
  step,
  begin,
  end,
  change,
}: NumberProps) {
  const [draft, setDraft] = useState<string>();
  const original = useRef(value);
  const [invalid, setInvalid] = useState(false);
  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      aria-label={name + " value"}
      aria-invalid={invalid}
      title={name + " (" + min + " to " + max + ")"}
      value={draft ?? value}
      onFocus={() => {
        original.current = value;
        begin();
      }}
      onChange={({ currentTarget }) => {
        const next = currentTarget.valueAsNumber;
        setDraft(currentTarget.value);
        const valid = Number.isFinite(next) && currentTarget.validity.valid;
        setInvalid(!valid);
        if (valid) change(next);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      onBlur={() => {
        if (invalid && original.current !== value) change(original.current);
        setInvalid(false);
        setDraft(undefined);
        end();
      }}
    />
  );
}
