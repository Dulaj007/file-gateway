"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { QrCode } from "@/components/qr-code";
import { formatBytes, formatDate } from "@/lib/format";
import { forgetUpload, type MyUpload } from "@/lib/my-uploads";

export function UploadTicket({ upload }: { upload: MyUpload }) {
  const [step, setStep] = useState<"idle" | "asking" | "deleting">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setStep("deleting");
    const response = await fetch(`/api/upload/${upload.slug}`, {
      method: "DELETE",
      headers: { "x-delete-key": upload.deleteKey },
    }).catch(() => null);
    // 404 means that it is already gone, which is what was asked for.
    if (response?.ok || response?.status === 404) return forgetUpload(upload.slug);
    setError("It could not be deleted. Please try again.");
    setStep("idle");
  }

  return (
    <li className="flex animate-print drop-shadow-[0_4px_8px_rgb(23_32_28/0.12)]">
      <div className="ticket-part flex min-w-0 flex-1 flex-col gap-3 p-4 cut-r sm:p-5">
        <div className="min-w-0">
          <p className="truncate font-bold" title={upload.name}>
            {upload.name}
          </p>
          <p className="text-sm">
            {formatBytes(upload.sizeBytes)},{" "}
            {upload.expiresAt ? `kept until ${formatDate(upload.expiresAt)}` : "kept without end"}
          </p>
        </div>
        <a
          href={upload.displayLink}
          target="_blank"
          className="truncate text-sm font-semibold underline underline-offset-4"
        >
          {upload.displayLink.replace(/^https?:\/\//, "")}
        </a>
        {step === "idle" ? (
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={upload.displayLink} className="btn btn-ticket btn-small" />
            <button
              type="button"
              onClick={() => setStep("asking")}
              className="btn btn-small border-accent-ink/45 hover:border-accent-ink"
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              autoFocus
              disabled={step === "deleting"}
              onClick={handleDelete}
              className="btn btn-ticket btn-small"
            >
              {step === "deleting" ? "Deleting…" : "Delete for everyone"}
            </button>
            <button
              type="button"
              disabled={step === "deleting"}
              onClick={() => setStep("idle")}
              className="btn btn-small border-accent-ink/45 hover:border-accent-ink"
            >
              Keep it
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold">
            {error}
          </p>
        )}
      </div>
      <div className="ticket-part flex items-center border-l-2 border-dashed border-accent-ink/40 p-3 cut-l sm:p-4">
        <QrCode text={upload.displayLink} className="size-20 rounded-sm sm:size-28" />
      </div>
    </li>
  );
}
