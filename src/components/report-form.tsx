"use client";

import { useState, type FormEvent } from "react";
import { SelectField, TextField } from "@/components/form-fields";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";

const REASONS = [
  { value: "", label: "Choose one" },
  ...Object.entries(REPORT_REASONS).map(([value, label]) => ({ value, label })),
] as { value: ReportReason | ""; label: string }[];

export function ReportForm({ file }: { file: string }) {
  const [values, setValues] = useState({
    file,
    reason: "" as ReportReason | "",
    details: "",
    contact: "",
    website: "",
  });
  const [error, setError] = useState<{ error: string; field?: string } | null>(null);
  const [state, setState] = useState<"open" | "sending" | "sent">("open");

  const bind = <Key extends keyof typeof values>(key: Key) => ({
    value: values[key],
    onChange: (value: (typeof values)[Key]) => {
      setValues((current) => ({ ...current, [key]: value }));
      if (error?.field === key) setError(null);
    },
    error: error?.field === key ? error.error : undefined,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setState("sending");
    setError(null);
    const response = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null);
    if (response?.ok) return setState("sent");
    const answer = await response?.json().catch(() => null);
    setError(answer?.error ? answer : { error: "No connection. Please try again." });
    setState("open");
  }

  if (state === "sent") {
    return (
      <div role="status" className="panel max-w-xl p-6">
        <h2 className="text-xl font-extrabold">Thank you, the report has arrived</h2>
        <p className="mt-2 text-muted">
          Someone will look at the file.
          {values.contact && ` If there is a question, it goes to ${values.contact}.`}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-xl flex-col gap-5">
      <TextField label="Link or ticket number of the file" type="url" {...bind("file")} />
      <SelectField label="What is wrong with it?" options={REASONS} {...bind("reason")} />
      <TextField label="Details" rows={5} {...bind("details")} />
      <TextField label="Your email, if you want an answer" type="email" {...bind("contact")} />
      {/* Only a script that fills in everything it finds sends a value. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={values.website}
        onChange={(event) => bind("website").onChange(event.target.value)}
        className="absolute -left-[9999px] size-px"
      />
      {error && !error.field && (
        <p role="alert" className="text-sm text-danger">
          {error.error}
        </p>
      )}
      <button type="submit" disabled={state === "sending"} className="btn btn-ink self-start">
        {state === "sending" ? "Sending…" : "Send the report"}
      </button>
    </form>
  );
}
