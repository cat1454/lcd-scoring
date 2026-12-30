import { useId } from "react";

import { FieldError } from "@/components/ui/field";

import { getModeLabel } from "../participation-modes";

interface ModeFieldProps {
  modes: string[];
  value: string | undefined;
  error?: string;
  onChange: (mode: string) => void;
}

export function ModeField({ modes, value, error, onChange }: ModeFieldProps) {
  const errorId = useId();
  return (
    <fieldset role="radiogroup" aria-invalid={error ? true : undefined} aria-describedby={error && errorId}>
      <legend className="text-sm font-medium">Hình thức</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {modes.map((mode) => (
          <label
            key={mode}
            className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-input px-4 py-2 text-sm has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="participationMode"
              value={mode}
              checked={mode === value}
              onChange={() => onChange(mode)}
              data-invalid={error ? true : undefined}
              className="size-4 accent-primary outline-none"
            />
            {getModeLabel(mode)}
          </label>
        ))}
      </div>
      <FieldError id={errorId} className="mt-2">
        {error}
      </FieldError>
    </fieldset>
  );
}
