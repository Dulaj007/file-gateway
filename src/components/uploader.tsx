"use client";

import { useCallback, useRef, useState, type DragEvent } from "react";
import { Upload } from "lucide-react";
import { UploadJob } from "@/components/upload-job";
import { UploadTicket } from "@/components/upload-ticket";
import { useUploads } from "@/hooks/use-uploads";
import type { Expiry } from "@/lib/expiry";
import { EXPIRY_NAMES, type UploadLimits } from "@/lib/limits";
import { useMyUploads } from "@/lib/my-uploads";

export function Uploader({ limits, expiries }: { limits: UploadLimits; expiries: Expiry[] }) {
  const honeypotRef = useRef<HTMLInputElement>(null);
  const honeypot = useCallback(() => honeypotRef.current?.value ?? "", []);
  const { jobs, add, remove, retry } = useUploads(limits, honeypot);
  const uploads = useMyUploads();
  const [expiry, setExpiry] = useState<Expiry>(expiries[expiries.length - 1]);
  // Every element that is entered while dragging fires its own event.
  const [dragDepth, setDragDepth] = useState(0);
  const dragging = dragDepth > 0;

  const dropZone = {
    onDragEnter: (event: DragEvent) => {
      event.preventDefault();
      setDragDepth((depth) => depth + 1);
    },
    onDragOver: (event: DragEvent) => event.preventDefault(),
    onDragLeave: () => setDragDepth((depth) => Math.max(0, depth - 1)),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragDepth(0);
      add(event.dataTransfer.files, expiry);
    },
  };

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:row-span-2">
      <div
        {...dropZone}
        className={`flex flex-col drop-shadow-[0_10px_18px_rgb(23_32_28/0.16)] transition-transform duration-200 sm:flex-row ${
          dragging ? "scale-[1.015]" : ""
        }`}
      >
        <div className="ticket-part flex min-h-64 flex-1 flex-col justify-between gap-8 p-6 max-sm:cut-b sm:min-h-80 sm:p-8 sm:cut-r">
          <p className="wide max-w-[13ch] text-[1.7rem] leading-[1.08] font-extrabold sm:text-4xl">
            {dragging ? "Let go to hand them in" : "Drop your files here"}
          </p>
          <div>
            <label className="btn btn-ticket has-focus-visible:outline-2 has-focus-visible:outline-offset-3">
              <Upload size={18} aria-hidden="true" />
              Choose files
              <input
                type="file"
                multiple
                accept="image/*,video/*,.zip,.mkv,.heic"
                className="sr-only"
                onChange={(event) => {
                  add(event.target.files ?? [], expiry);
                  event.target.value = ""; // so the same file can be chosen again
                }}
              />
            </label>
          </div>
        </div>
        <div className="ticket-part flex flex-col justify-end border-dashed border-accent-ink/40 p-6 max-sm:border-t-2 max-sm:cut-t sm:w-40 sm:border-l-2 sm:p-5 sm:cut-l">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Keep them for</legend>
            <div className="flex flex-wrap gap-1.5 sm:flex-col">
              {expiries.map((value) => (
                <label
                  key={value}
                  className="flex min-h-10 cursor-pointer items-center rounded border border-accent-ink/45 px-3 text-sm font-semibold hover:border-accent-ink has-checked:border-accent-ink has-checked:bg-accent-ink has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                >
                  <input
                    type="radio"
                    name="expiry"
                    className="sr-only"
                    checked={expiry === value}
                    onChange={() => setExpiry(value)}
                  />
                  {EXPIRY_NAMES[value]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {/* People never see this field. A script that fills in every field gives
            itself away with it. It is moved out of sight and not hidden, because
            some scripts skip hidden fields. */}
        <input
          ref={honeypotRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] size-0 opacity-0"
        />
      </div>

      {jobs.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Files being sent">
          {jobs.map((job) => (
            <UploadJob
              key={job.id}
              job={job}
              onRemove={() => remove(job.id)}
              onRetry={() => retry(job.id)}
            />
          ))}
        </ul>
      )}

      {uploads.length > 0 && (
        <section aria-labelledby="my-uploads" className="mt-4">
          <h2 id="my-uploads" className="text-lg font-bold">
            Your tickets
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            Only this browser remembers them. Copy a link before you clear its data.
          </p>
          <ul className="flex flex-col gap-3">
            {uploads.map((upload) => (
              <UploadTicket key={upload.slug} upload={upload} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
