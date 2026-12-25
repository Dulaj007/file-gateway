"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAdminApi } from "@/components/admin-context";
import { Field } from "@/components/form-fields";

export function PasswordForm({ username }: { username: string }) {
  const router = useRouter();
  const api = useAdminApi();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const answer = await api("/account", {
      method: "PUT",
      body: {
        currentPassword: data.get("current-password"),
        newPassword: data.get("new-password"),
      },
    });
    setPending(false);
    if (!answer.ok) return setMessage({ ok: false, text: answer.error });

    form.reset();
    setMessage({ ok: true, text: "New password saved. All other devices are signed out." });
    router.refresh(); // the session and its CSRF token are new
  }

  return (
    <form onSubmit={handleSubmit} className="panel flex max-w-md flex-col gap-5 p-5 sm:p-7">
      {/* Lets password managers see which account is meant. */}
      <input type="hidden" name="username" autoComplete="username" value={username} readOnly />
      <Field label="Current password">
        {(wiring) => (
          <input
            {...wiring}
            name="current-password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        )}
      </Field>
      <Field label="New password" hint="At least 10 characters.">
        {(wiring) => (
          <input
            {...wiring}
            name="new-password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            className="field"
          />
        )}
      </Field>
      <button type="submit" disabled={pending} className="btn btn-ink self-start">
        {pending ? "Saving…" : "Change password"}
      </button>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`text-sm ${message.ok ? "text-good" : "text-danger"}`}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
