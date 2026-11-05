import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Shared = { label: string; hint?: ReactNode; error?: string; className?: string };
type Wiring = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: Shared & { children: (wiring: Wiring) => ReactNode }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": hint || error ? noteId : undefined,
      })}
      {(hint || error) && (
        <p id={noteId} className={cn("text-sm", error ? "text-danger" : "text-muted")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  value,
  onChange,
  placeholder,
  rows,
  type = "text",
  ...shared
}: Shared & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** More than one row makes it a text area. */
  rows?: number;
  type?: "text" | "email" | "url" | "date";
}) {
  return (
    <Field {...shared}>
      {(wiring) =>
        rows ? (
          <textarea
            {...wiring}
            rows={rows}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            className="field resize-y"
          />
        ) : (
          <input
            {...wiring}
            // The server explains what is wrong, in the same place for every field.
            type={type === "url" ? "text" : type}
            inputMode={type === "date" ? undefined : type}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            className="field"
          />
        )
      }
    </Field>
  );
}

export function NumberField({
  value,
  onChange,
  factor = 1,
  unit,
  ...shared
}: Shared & {
  value: number;
  onChange: (value: number) => void;
  /** One unit in the field stands for this many in the value, for example bytes. */
  factor?: number;
  unit?: string;
}) {
  // The text is kept as it was typed, or "1." and an empty field could never be
  // passed through on the way to another number.
  const [text, setText] = useState(() => String(Math.round((value / factor) * 100) / 100));
  return (
    <Field {...shared}>
      {(wiring) => (
        <div className="relative">
          <input
            {...wiring}
            type="text"
            inputMode="decimal"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              const number = Number(event.target.value.replace(",", "."));
              onChange(event.target.value.trim() === "" ? NaN : Math.round(number * factor));
            }}
            className={cn("field tabular-nums", unit && "pr-16")}
          />
          {unit && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
              {unit}
            </span>
          )}
        </div>
      )}
    </Field>
  );
}

export function SelectField<Value extends string | number>({
  value,
  options,
  onChange,
  ...shared
}: Shared & {
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}) {
  return (
    <Field {...shared}>
      {(wiring) => (
        <select
          {...wiring}
          value={value}
          onChange={(event) => {
            const chosen = options.find((option) => String(option.value) === event.target.value);
            if (chosen) onChange(chosen.value);
          }}
          className="field"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
