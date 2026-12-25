"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/form-fields";
import { loadPage } from "@/lib/leave";

export function LoginForm({ secret }: { secret: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const response = await fetch(`/${secret}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: data.get("username"), password: data.get("password") }),
    }).catch(() => null);
    if (response?.ok) return loadPage(`/${secret}/dashboard`);

    const answer: { error?: string } = (await response?.json().catch(() => null)) ?? {};
    setError(answer.error ?? "Something went wrong. Please try again.");
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-5">
      <Field label="Username">
        {(wiring) => (
          <input
            {...wiring}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            required
            autoFocus
            className="field"
          />
        )}
      </Field>
      <Field label="Password">
        {(wiring) => (
          <input
            {...wiring}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        )}
      </Field>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-ink">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
