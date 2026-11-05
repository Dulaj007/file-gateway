"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useAdminApi } from "@/components/admin-context";
import { ConfirmDialog } from "@/components/dialog";

type Action = "keep" | "disable" | "delete" | "reopen";

export function ReportActions({
  id,
  fileName,
  state,
  done,
}: {
  id: string;
  fileName: string;
  state: "on" | "off" | "deleted";
  done: boolean;
}) {
  const api = useAdminApi();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = sending || refreshing;

  async function act(action: Action) {
    setSending(true);
    setError(null);
    const answer = await api(`/reports/${id}`, { method: "POST", body: { action } });
    setSending(false);
    if (!answer.ok) return setError(answer.error);
    setConfirming(false);
    startRefresh(() => router.refresh());
  }

  const button = (action: Action, label: string, className = "btn-line") => (
    <button
      type="button"
      disabled={busy}
      onClick={() => (action === "delete" ? setConfirming(true) : act(action))}
      className={`btn btn-small ${className}`}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {done ? (
        button("reopen", "Open again")
      ) : state === "deleted" ? (
        button("keep", "Done")
      ) : (
        <>
          {state === "on" && button("disable", "Switch the file off", "btn-ink")}
          {button("delete", "Delete the file", "btn-danger")}
          {button("keep", state === "on" ? "Leave it as it is" : "Done")}
        </>
      )}
      {error && !confirming && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {confirming && (
        <ConfirmDialog
          title={`Delete ${fileName}?`}
          text="The file and its link are gone for good."
          action="Delete"
          busy={busy}
          error={error}
          onConfirm={() => act("delete")}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
