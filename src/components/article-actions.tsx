"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useAdminApi } from "@/components/admin-context";
import { ConfirmDialog } from "@/components/dialog";

export function ArticleActions({
  id,
  title,
  active,
}: {
  id: string;
  title: string;
  active: boolean;
}) {
  const api = useAdminApi();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = sending || refreshing;

  async function send(method: "PATCH" | "DELETE", body?: unknown) {
    setSending(true);
    const answer = await api(`/articles/${id}`, { method, body });
    setSending(false);
    setError(answer.ok ? null : answer.error);
    if (!answer.ok) return;
    setConfirming(false);
    startRefresh(() => router.refresh());
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        className="btn btn-line btn-small"
        onClick={() => send("PATCH", { active: !active })}
      >
        Switch {active ? "off" : "on"}
      </button>
      <button
        type="button"
        disabled={busy}
        className="btn btn-danger btn-small"
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
      {error && !confirming && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {confirming && (
        <ConfirmDialog
          title={`Delete “${title}”?`}
          text="The text is gone for good. To only hide the article, switch it off instead."
          action="Delete"
          busy={busy}
          error={error}
          onConfirm={() => send("DELETE")}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
