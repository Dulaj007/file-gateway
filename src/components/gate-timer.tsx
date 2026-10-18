"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export class FlowError extends Error {
  constructor(
    message: string,
    readonly waitSeconds?: number,
    readonly restartUrl?: string
  ) {
    super(message);
  }
}

const RADIUS = 36;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GateTimer({
  seconds,
  totalSeconds,
  label,
  staysOnPage,
  onContinue,
}: {
  /** What is left of the timer. */
  seconds: number;
  totalSeconds: number;
  label: string;
  /** A download starts without leaving the page, so the button must come back. */
  staysOnPage: boolean;
  onContinue: () => Promise<void>;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const [pending, setPending] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<FlowError | null>(null);
  const ready = remaining <= 0;

  useEffect(() => {
    if (ready) return;
    const timeout = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timeout);
  }, [remaining, ready]);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      await onContinue();
      if (staysOnPage) {
        setStarted(true);
        setPending(false);
      }
    } catch (caught) {
      const failure = caught instanceof FlowError ? caught : new FlowError("Please try again.");
      if (failure.waitSeconds) setRemaining(failure.waitSeconds);
      setError(failure);
      setPending(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={RADIUS} strokeWidth="4" className="fill-none stroke-border" />
          <circle
            cx="40"
            cy="40"
            r={RADIUS}
            strokeWidth="4"
            strokeLinecap="round"
            className="fill-none stroke-accent transition-[stroke-dashoffset] duration-1000 ease-linear"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={
              CIRCUMFERENCE * (totalSeconds > 0 ? Math.min(1, remaining / totalSeconds) : 0)
            }
          />
        </svg>
        <span className="text-lg font-semibold text-fg">{ready ? "" : remaining}</span>
      </div>

      <button
        type="button"
        disabled={!ready || pending}
        onClick={handleClick}
        className="w-full rounded-xl bg-accent px-6 py-3 font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? (
          <Loader2 className="mx-auto animate-spin" size={20} aria-label="Loading" />
        ) : (
          label
        )}
      </button>

      {error && (
        <p className="text-sm text-red-500" role="alert">
          {error.message}{" "}
          {error.restartUrl && (
            <a href={error.restartUrl} className="font-medium underline">
              Start again
            </a>
          )}
        </p>
      )}
      {started && !error && (
        <p className="text-sm text-muted" role="status">
          Your download has started.
        </p>
      )}
    </div>
  );
}
