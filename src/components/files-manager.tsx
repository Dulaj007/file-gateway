"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileArchive, FileImage, FileVideo, Search, type LucideIcon } from "lucide-react";
import { useAdminApi, useAdminPath } from "@/components/admin-context";
import { CopyButton } from "@/components/copy-button";
import { ConfirmDialog, Dialog } from "@/components/dialog";
import { TextField } from "@/components/form-fields";
import { cn } from "@/lib/cn";
import { computeExpiresAt, EXPIRIES } from "@/lib/expiry";
import type { FileList, ListedFile } from "@/lib/files";
import { formatBytes, formatDate } from "@/lib/format";
import { EXPIRY_NAMES } from "@/lib/limits";

const ICONS: Record<string, LucideIcon> = {
  image: FileImage,
  video: FileVideo,
  zip: FileArchive,
};
const TYPES = { "": "Every type", image: "Pictures", video: "Videos", zip: "Zip archives" };
const STATES = {
  "": "Every state",
  active: "Can be downloaded",
  disabled: "Switched off",
  expired: "Expired",
};
const ORDERS = {
  newest: "Newest first",
  downloads: "Most downloads",
  largest: "Largest first",
  expiry: "Ends soonest",
};

const NO_FILTER = { query: "", category: "", status: "", sort: "newest", page: "1" };
type Filter = typeof NO_FILTER;
type Open = { file: ListedFile; dialog: "expiry" | "delete" };

export function FilesManager({ initialQuery }: { initialQuery: string }) {
  const api = useAdminApi();
  const [filter, setFilter] = useState<Filter>({ ...NO_FILTER, query: initialQuery });
  const [search, setSearch] = useState(initialQuery);
  const [list, setList] = useState<FileList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0); // goes up when a file has been changed

  const narrow = (part: Partial<Filter>) =>
    setFilter((current) => ({ ...current, page: "1", ...part }));

  useEffect(() => {
    if (search === filter.query) return;
    const timeout = setTimeout(() => narrow({ query: search }), 250);
    return () => clearTimeout(timeout);
  }, [search, filter.query]);

  useEffect(() => {
    let outdated = false; // a newer request is on its way
    const params = new URLSearchParams(Object.entries(filter).filter(([, value]) => value));
    api<FileList>(`/files?${params}`).then((answer) => {
      if (outdated) return;
      if (answer.ok) setList(answer.data);
      setError(answer.ok ? null : answer.error);
    });
    return () => {
      outdated = true;
    };
  }, [api, filter, version]);

  async function change(file: ListedFile, method: "PATCH" | "DELETE", body?: unknown) {
    setBusy(true);
    const answer = await api(`/files/${file.id}`, { method, body });
    setBusy(false);
    setError(answer.ok ? null : answer.error);
    if (!answer.ok) return;
    setOpen(null);
    setVersion((current) => current + 1);
  }

  const filtered = Boolean(filter.query || filter.category || filter.status);
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative col-span-2 sm:col-span-3 lg:col-span-1">
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            aria-label="Search by name, link or ticket number"
            placeholder="Name, link or ticket number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="field pl-10"
          />
        </div>
        <Choice
          label="Type"
          options={TYPES}
          value={filter.category}
          onChange={(category) => narrow({ category })}
        />
        <Choice
          label="State"
          options={STATES}
          value={filter.status}
          onChange={(status) => narrow({ status })}
        />
        <Choice
          label="Order"
          options={ORDERS}
          value={filter.sort}
          onChange={(sort) => narrow({ sort })}
        />
      </div>

      {error && !open && (
        <p role="alert" className="mb-4 text-danger">
          {error}
        </p>
      )}

      {list?.total === 0 ? (
        <div className="panel flex flex-col items-start gap-4 p-6">
          <p className="text-muted">
            {filtered ? "No file matches." : "Nobody has uploaded a file yet."}
          </p>
          {filtered ? (
            <button
              type="button"
              className="btn btn-line btn-small"
              onClick={() => {
                setSearch("");
                setFilter(NO_FILTER);
              }}
            >
              Show all files
            </button>
          ) : (
            <Link href="/" className="btn btn-line btn-small">
              Upload the first one
            </Link>
          )}
        </div>
      ) : (
        <ul className="panel divide-y divide-border" aria-busy={list === null}>
          {list === null && <li className="p-6 text-muted">Loading…</li>}
          {list?.files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              onSwitch={() => change(file, "PATCH", { downloadEnabled: !file.downloadEnabled })}
              onOpen={(dialog) => {
                setError(null);
                setOpen({ file, dialog });
              }}
            />
          ))}
        </ul>
      )}

      {list && list.total > 0 && (
        <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
          <span>
            {list.total} {list.total === 1 ? "file" : "files"}
          </span>
          {list.pages > 1 && (
            <span className="flex items-center gap-3">
              <span>
                Page {list.page} of {list.pages}
              </span>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={list.page <= 1}
                onClick={() => narrow({ page: String(list.page - 1) })}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={list.page >= list.pages}
                onClick={() => narrow({ page: String(list.page + 1) })}
              >
                Next
              </button>
            </span>
          )}
        </div>
      )}

      {open?.dialog === "delete" && (
        <ConfirmDialog
          title={`Delete ${open.file.originalName}?`}
          text="The file and its link are gone for good. To only stop the downloads, switch it off instead."
          action="Delete"
          busy={busy}
          error={error}
          onConfirm={() => change(open.file, "DELETE")}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.dialog === "expiry" && (
        <ExpiryDialog
          file={open.file}
          busy={busy}
          error={error}
          onSave={(expiresAt) => change(open.file, "PATCH", { expiresAt })}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

function Choice<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<Value, string>;
  value: string;
  onChange: (value: Value) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as Value)}
      className="field"
    >
      {(Object.entries(options) as [Value, string][]).map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

function FileRow({
  file,
  onSwitch,
  onOpen,
}: {
  file: ListedFile;
  onSwitch: () => void;
  onOpen: (dialog: Open["dialog"]) => void;
}) {
  const path = useAdminPath();
  const Icon = ICONS[file.category] ?? FileArchive;
  const { expired } = file;
  const off = expired || !file.downloadEnabled;

  return (
    <li className="flex flex-col gap-x-6 gap-y-3 p-4 sm:px-5 xl:flex-row xl:items-center">
      <div className="flex min-w-0 flex-1 gap-3.5">
        <Icon
          size={22}
          strokeWidth={1.6}
          aria-hidden="true"
          className={cn("mt-0.5 shrink-0", off ? "text-muted" : "text-accent-text")}
        />
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <span className={cn("font-semibold wrap-anywhere", off && "text-muted")}>
              {file.originalName}
            </span>
            {off && (
              <span className="rounded border border-border px-1.5 text-sm text-muted">
                {expired ? "Expired" : "Switched off"}
              </span>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted tabular-nums">
            <span>Ticket {file.publicSlug.slice(0, 6)}</span>
            <span>{formatBytes(file.sizeBytes)}</span>
            <span>
              {file.downloadCount} {file.downloadCount === 1 ? "download" : "downloads"}
            </span>
            <span>Uploaded {formatDate(file.createdAt)}</span>
            <button
              type="button"
              onClick={() => onOpen("expiry")}
              className="underline decoration-border underline-offset-4 hover:text-fg hover:decoration-current"
            >
              {file.expiresAt
                ? `${expired ? "Ended" : "Kept until"} ${formatDate(file.expiresAt)}`
                : "Kept without end"}
            </button>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:max-xl:pl-9">
        <CopyButton text={file.displayLink} />
        <a href={`${path}/api/files/${file.id}/download`} className="btn btn-line btn-small">
          Download
        </a>
        <button type="button" onClick={onSwitch} className="btn btn-line btn-small">
          Switch {file.downloadEnabled ? "off" : "on"}
        </button>
        <button type="button" onClick={() => onOpen("delete")} className="btn btn-danger btn-small">
          Delete
        </button>
      </div>
    </li>
  );
}

function ExpiryDialog({
  file,
  busy,
  error,
  onSave,
  onClose,
}: {
  file: ListedFile;
  busy: boolean;
  error: string | null;
  onSave: (expiresAt: string | null) => void;
  onClose: () => void;
}) {
  const [day, setDay] = useState("");
  return (
    <Dialog title="How long is it kept?" onClose={onClose}>
      <p className="text-muted wrap-anywhere">
        {file.originalName} is kept{" "}
        {file.expiresAt ? `until ${formatDate(file.expiresAt)}` : "without end"} at the moment.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {EXPIRIES.map((expiry) => (
          <button
            key={expiry}
            type="button"
            disabled={busy}
            className="btn btn-line"
            onClick={() => onSave(computeExpiresAt(expiry)?.toISOString() ?? null)}
          >
            {expiry === "never" ? "No end" : `${EXPIRY_NAMES[expiry]} from now`}
          </button>
        ))}
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          // To the end of the chosen day, in the time zone of the admin.
          onSave(new Date(`${day}T23:59:59`).toISOString());
        }}
      >
        <TextField
          label="Until the end of"
          type="date"
          value={day}
          onChange={setDay}
          className="flex-1"
        />
        <button type="submit" disabled={busy || !day} className="btn btn-ink">
          Save
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}
