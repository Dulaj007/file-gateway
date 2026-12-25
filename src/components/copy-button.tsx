"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

// navigator.clipboard only exists on HTTPS and localhost. Over plain HTTP in a home
// network the older way still works.
async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

export function CopyButton({
  text,
  label = "Copy link",
  className = "btn btn-line btn-small",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timeout = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timeout);
  }, [state]);

  const Icon = state === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      className={className}
      onClick={async () => setState((await copy(text)) ? "copied" : "failed")}
    >
      <Icon size={16} aria-hidden="true" />
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy it by hand" : label}
      </span>
    </button>
  );
}
