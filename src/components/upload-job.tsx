import { RotateCw, X } from "lucide-react";
import type { Job } from "@/hooks/use-uploads";
import { formatBytes } from "@/lib/format";

export function UploadJob({
  job,
  onRemove,
  onRetry,
}: {
  job: Job;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { file, state, sentBytes, error, canRetry } = job;
  const percent = file.size ? Math.min(100, (sentBytes / file.size) * 100) : 0;
  const status = {
    waiting: "Waiting for its turn",
    sending: `${formatBytes(sentBytes)} of ${formatBytes(file.size)}`,
    finishing: "Writing your ticket…",
    failed: error,
  }[state];

  return (
    <li className="panel relative flex items-center gap-3 overflow-hidden py-2.5 pr-2.5 pl-4">
      {state !== "failed" && (
        // The paper of the ticket moves in from the left as the file is sent.
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-full origin-left bg-accent/35 transition-transform duration-200"
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      )}
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{file.name}</p>
        <p
          role={state === "failed" ? "alert" : undefined}
          className={`text-sm tabular-nums ${state === "failed" ? "text-danger" : "text-muted"}`}
        >
          {status}
        </p>
      </div>
      {state === "sending" && (
        <progress className="sr-only" max={100} value={percent} aria-label={file.name} />
      )}
      {canRetry && (
        <button type="button" className="btn btn-line btn-small relative" onClick={onRetry}>
          <RotateCw size={15} aria-hidden="true" />
          Try again
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="relative flex size-9 items-center justify-center rounded text-muted hover:text-fg"
      >
        <X size={18} aria-hidden="true" />
        <span className="sr-only">
          {state === "failed" ? "Remove" : "Cancel"} {file.name}
        </span>
      </button>
    </li>
  );
}
