"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCsrfToken } from "@/components/csrf-provider";

const input =
  "rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-fg outline-none focus-visible:border-accent";

export function PasswordForm({ secret, username }: { secret: string; username: string }) {
  const router = useRouter();
  const csrfToken = useCsrfToken();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const response = await fetch(`/${secret}/api/account`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken },
      body: JSON.stringify({
        currentPassword: data.get("current-password"),
        newPassword: data.get("new-password"),
      }),
    }).catch(() => null);
    const answer: { error?: string } = (await response?.json().catch(() => null)) ?? {};
    setPending(false);

    if (!response?.ok) {
      setMessage({ ok: false, text: answer.error ?? "Couldn't save. Please try again." });
      return;
    }
    form.reset();
    setMessage({ ok: true, text: "New password saved. All other devices are signed out." });
    router.refresh(); // the session and its CSRF token are new
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-md flex-col gap-4 rounded-2xl border border-border bg-card p-6"
    >
      {/* Lets password managers see which account is meant. */}
      <input type="hidden" name="username" autoComplete="username" value={username} readOnly />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="current-password" className="text-sm font-medium text-fg">
          Current password
        </label>
        <input
          id="current-password"
          name="current-password"
          type="password"
          autoComplete="current-password"
          required
          className={input}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-password" className="text-sm font-medium text-fg">
          New password
        </label>
        <input
          id="new-password"
          name="new-password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={input}
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {pending ? "Saving…" : "Change password"}
      </button>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`text-sm ${message.ok ? "text-muted" : "text-red-500"}`}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
