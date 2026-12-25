import type { ReactNode } from "react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/cn";

const KINDS: Record<string, string> = { image: "Picture", video: "Video", zip: "Zip archive" };

// The ticket a visitor carries from page to page. Number, name and holes are the
// same at every stop, so it is clear that it is still the same file.
export function FlowTicket({
  code,
  fileName,
  sizeBytes,
  category,
  step,
  steps,
  heading: Heading = "h1",
  children,
}: {
  code: string;
  fileName: string;
  sizeBytes: number;
  category: string;
  step: number;
  steps: number;
  heading?: "h1" | "h2";
  children: ReactNode;
}) {
  return (
    <div className="w-full max-w-md text-left drop-shadow-[0_12px_22px_rgb(23_32_28/0.18)]">
      <div className="ticket-part flex flex-col gap-6 px-6 pt-5 pb-7 cut-b sm:px-8 sm:pt-6">
        <p className="flex justify-between gap-4 text-sm font-semibold">
          <span>Ticket {code}</span>
          <span>
            Stop {step} of {steps}
          </span>
        </p>
        <div>
          <Heading className="wide text-2xl leading-tight font-extrabold wrap-anywhere">
            {fileName}
          </Heading>
          <p className="mt-2 text-[0.9375rem]">
            {KINDS[category] ?? "File"}, {formatBytes(sizeBytes)}
          </p>
        </div>
      </div>
      <div className="ticket-part flex flex-col gap-6 border-t-2 border-dashed border-accent-ink/40 px-6 pt-7 pb-6 cut-t sm:px-8 sm:pb-8">
        <Holes step={step} steps={steps} />
        {children}
      </div>
    </div>
  );
}

// One place per stop. The ones that are done are punched, the last of them just now.
function Holes({ step, steps }: { step: number; steps: number }) {
  return (
    <ol aria-hidden="true" className="flex items-center">
      {Array.from({ length: steps }, (_, index) => index + 1).map((stop) => (
        <li key={stop} className="flex items-center not-first:flex-1">
          {stop > 1 && <span className="h-0.5 flex-1 bg-accent-ink/30" />}
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold",
              stop === step ? "border-accent-ink" : "border-accent-ink/35"
            )}
          >
            {stop < step ? (
              <span
                className={cn(
                  "size-7 rounded-full bg-bg shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)]",
                  stop === step - 1 && "animate-punch"
                )}
              />
            ) : (
              stop
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
