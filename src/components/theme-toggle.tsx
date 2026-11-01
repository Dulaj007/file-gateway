"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useMounted } from "@/hooks/use-mounted";

const OPTIONS = [
  { value: "system", label: "Use the setting of this device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The server cannot know what this browser has stored.
  const active = useMounted() ? (theme ?? "system") : null;

  return (
    <fieldset className="flex rounded-md border border-border p-0.5">
      <legend className="sr-only">Colours</legend>
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          title={label}
          className="flex size-8 cursor-pointer items-center justify-center rounded text-muted hover:text-fg has-checked:bg-fg has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg"
        >
          <input
            type="radio"
            name="theme"
            value={value}
            checked={active === value}
            onChange={() => setTheme(value)}
            className="sr-only"
          />
          <Icon size={15} aria-hidden="true" />
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
