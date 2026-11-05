type Form = {
  dirty: boolean;
  status: { state: "idle" | "saving" | "saved"; error?: string };
  save: () => Promise<unknown>;
};

export function SaveBar({ form: { dirty, status, save } }: { form: Form }) {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-4">
      <button
        type="button"
        className="btn btn-ink"
        disabled={!dirty || status.state === "saving"}
        onClick={() => save()}
      >
        {status.state === "saving" ? "Saving…" : "Save changes"}
      </button>
      <p aria-live="polite" className="text-sm">
        {status.error ? (
          <span className="text-danger">{status.error}</span>
        ) : status.state === "saved" && !dirty ? (
          <span className="text-good">Saved</span>
        ) : dirty ? (
          <span className="text-muted">Not saved yet</span>
        ) : null}
      </p>
    </div>
  );
}
