"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export class FlowError extends Error {
  constructor(
    message: string,
    readonly waitSeconds?: number,
    readonly restartUrl?: string
  ) {
    super(message);
  }
}

// Counts down and then lets the visitor go on. It only shows the time: whether it
// has really passed is checked by the server (see flow.ts).
export function GateTimer({
  seconds,
  totalSeconds,
  label,
  isDownload,
  onContinue,
}: {
  /** What is left of the timer. */
  seconds: number;
  totalSeconds: number;
  label: string;
  /** A download starts without leaving the page, so the button must come back. */
  isDownload: boolean;
  onContinue: () => Promise<void>;
}) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(seconds);
  const [pending, setPending] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<FlowError | null>(null);
  const ready = remaining <= 0;

  // Counted from the clock and not in steps: browsers slow timers down in a tab
  // that is in the background, but the time there passes all the same.
  useEffect(() => {
    if (ready) return;
    const end = endsAt ?? Date.now() + remaining * 1000;
    const tick = () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
    // `remaining` is only the starting point here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, endsAt]);

  // Coming back with the browser's back button shows the page as it was left.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => event.persisted && setPending(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      await onContinue();
      if (isDownload) {
        setStarted(true);
        setPending(false);
      }
    } catch (caught) {
      const failure =
        caught instanceof FlowError ? caught : new FlowError("Something went wrong. Try again.");
      if (failure.waitSeconds) {
        setRemaining(failure.waitSeconds);
        setEndsAt(Date.now() + failure.waitSeconds * 1000);
      }
      setError(failure);
      setPending(false);
    }
  }

  const Icon = pending ? Loader2 : isDownload ? Download : ArrowRight;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-5">
        <p
          role="timer"
          aria-label={ready ? "Time is up" : `${remaining} seconds left`}
          className="narrow w-[1.35em] shrink-0 text-6xl leading-[0.8] font-extrabold tabular-nums"
        >
          {remaining}
        </p>
        <button
          type="button"
          disabled={!ready || pending}
          onClick={handleClick}
          className="btn btn-ticket min-h-14 flex-1 text-base"
        >
          <Icon size={20} aria-hidden="true" className={cn(pending && "animate-spin")} />
          {pending ? "One moment…" : started ? `${label} again` : label}
        </button>
      </div>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-accent-ink/25">
        <div
          className="h-full origin-left bg-accent-ink transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${totalSeconds > 0 ? 1 - remaining / totalSeconds : 1})` }}
        />
      </div>
      <p aria-live="polite" className="min-h-5 text-sm font-medium empty:min-h-0">
        {error ? (
          <>
            {error.message}{" "}
            {error.restartUrl && (
              <a href={error.restartUrl} className="font-bold underline underline-offset-4">
                Start again
              </a>
            )}
          </>
        ) : started ? (
          "Your download has started. If it breaks off, your browser can resume it."
        ) : ready ? (
          "You can go on now."
        ) : (
          "The button opens when the time is up."
        )}
      </p>
    </div>
  );
}
