import { useCallback, useEffect, useRef, useState } from "react";
import type { Expiry } from "@/lib/expiry";
import { formatBytes } from "@/lib/format";
import { CATEGORY_NAMES, guessCategory, type UploadLimits } from "@/lib/limits";
import { rememberUpload } from "@/lib/my-uploads";

// More at once would only make each of them slower and run into the hourly limits.
const PARALLEL = 2;

export type Job = {
  id: string;
  file: File;
  state: "waiting" | "sending" | "finishing" | "failed";
  sentBytes: number;
  error?: string;
  /** False if sending the same file again cannot end differently. */
  canRetry?: boolean;
};

function problemWith(file: File, limits: UploadLimits): string | null {
  if (file.size === 0) return "This file is empty.";
  const category = guessCategory(file);
  if (!category) return "Only pictures, videos and zip archives are accepted.";
  if (file.size > limits[category]) {
    return `${CATEGORY_NAMES[category]} can be up to ${formatBytes(limits[category])}.`;
  }
  return null;
}

// Files wait in line and are sent one after the other. A finished one leaves the
// line and appears among the uploads of this browser.
export function useUploads(limits: UploadLimits, honeypot: () => string) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const requests = useRef(new Map<string, XMLHttpRequest>());
  const expiries = useRef(new Map<string, Expiry>());

  const update = useCallback((id: string, change: Partial<Job>) => {
    setJobs((all) => all.map((job) => (job.id === id ? { ...job, ...change } : job)));
  }, []);
  const remove = useCallback((id: string) => {
    requests.current.get(id)?.abort();
    requests.current.delete(id);
    setJobs((all) => all.filter((job) => job.id !== id));
  }, []);

  const send = useCallback(
    (job: Job) => {
      const form = new FormData();
      // The fields go first, so the server knows them when the file arrives.
      form.append("website", honeypot());
      form.append("expiry", expiries.current.get(job.id) ?? "");
      form.append("file", job.file);

      // fetch() cannot report how much has been sent.
      const xhr = new XMLHttpRequest();
      requests.current.set(job.id, xhr);
      xhr.open("POST", "/api/upload");
      xhr.responseType = "json";
      const fail = (error: string) => {
        requests.current.delete(job.id);
        update(job.id, {
          state: "failed",
          error,
          canRetry: xhr.status !== 413 && xhr.status !== 415,
        });
      };
      xhr.upload.onprogress = ({ loaded, total }) =>
        update(job.id, { sentBytes: Math.round((loaded / total) * job.file.size) });
      xhr.upload.onload = () => update(job.id, { state: "finishing", sentBytes: job.file.size });
      xhr.onload = () => {
        if (xhr.status === 200 && xhr.response?.displayLink) {
          requests.current.delete(job.id);
          rememberUpload(xhr.response);
          setJobs((all) => all.filter(({ id }) => id !== job.id));
        } else {
          fail(xhr.response?.error ?? "Upload failed. Please try again.");
        }
      };
      xhr.onerror = () => fail("The connection was lost. Please try again.");
      xhr.send(form);
    },
    [honeypot, update]
  );

  // Starts the next file whenever there is room.
  useEffect(() => {
    const active = jobs.filter(({ state }) => state === "sending" || state === "finishing").length;
    const next = active < PARALLEL && jobs.find(({ state }) => state === "waiting");
    if (!next || requests.current.has(next.id)) return;
    send(next);
    // The request is an outside event: its state is reported back like any other.
    queueMicrotask(() => update(next.id, { state: "sending" }));
  }, [jobs, send, update]);

  // Asks before the page is closed in the middle of an upload.
  const busy = jobs.some(({ state }) => state !== "failed");
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const add = useCallback(
    (files: Iterable<File>, expiry: Expiry) => {
      const added = Array.from(files, (file): Job => {
        const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
        const error = problemWith(file, limits) ?? undefined;
        expiries.current.set(id, expiry);
        return { id, file, state: error ? "failed" : "waiting", sentBytes: 0, error };
      });
      setJobs((all) => [...all, ...added]);
    },
    [limits]
  );
  const retry = useCallback(
    (id: string) =>
      update(id, { state: "waiting", sentBytes: 0, error: undefined, canRetry: false }),
    [update]
  );

  return { jobs, add, remove, retry };
}
