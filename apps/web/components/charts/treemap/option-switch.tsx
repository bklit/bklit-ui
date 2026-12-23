"use client";

/** A few options side by side, one of them on. */
export function OptionSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset
      aria-label={label}
      className="inline-flex w-fit rounded-lg bg-muted p-0.5"
      data-og-hide
    >
      {(Object.keys(options) as T[]).map((option) => (
        <button
          aria-pressed={option === value}
          className="h-7 pointer-coarse:h-9 cursor-pointer rounded-md pointer-coarse:px-3.5 px-2.5 font-medium text-muted-foreground text-xs outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-background aria-pressed:text-foreground dark:aria-pressed:bg-input"
          key={option}
          onClick={() => onChange(option)}
          type="button"
        >
          {options[option]}
        </button>
      ))}
    </fieldset>
  );
}

/** The same control as copyable source. */
export const OPTION_SWITCH_SOURCE = `function OptionSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset aria-label={label} className="inline-flex w-fit rounded-lg bg-muted p-0.5">
      {(Object.keys(options) as T[]).map((option) => (
        <button
          aria-pressed={option === value}
          className="h-7 rounded-md px-2.5 font-medium text-muted-foreground text-xs transition-colors hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground dark:aria-pressed:bg-input pointer-coarse:h-9"
          key={option}
          onClick={() => onChange(option)}
          type="button"
        >
          {options[option]}
        </button>
      ))}
    </fieldset>
  );
}`;
