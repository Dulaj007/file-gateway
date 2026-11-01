"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown } from "lucide-react";
import { FlowAction } from "@/components/flow-action";
import { FlowTicket } from "@/components/flow-ticket";
import { cn } from "@/lib/cn";

type Gate = {
  show: boolean;
  timerSeconds: number;
  totalSeconds: number;
  step: number;
  steps: number;
  file: { code: string; name: string; sizeBytes: number; category: string };
};

function GateWidgetInner() {
  const token = useSearchParams().get("g");
  const [gate, setGate] = useState<Gate | null>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const [ticketVisible, setTicketVisible] = useState(false);

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    fetch("/api/gate/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      signal: abort.signal,
    })
      .then((response) => response.json())
      .then((answer: Gate) => answer.show && setGate(answer))
      .catch(() => {}); // the article is still worth reading
    return () => abort.abort();
  }, [token]);

  useEffect(() => {
    if (!gate || !ticket.current) return;
    const observer = new IntersectionObserver(
      (entries) => setTicketVisible(entries.at(-1)!.isIntersecting),
      { threshold: 0.3 }
    );
    observer.observe(ticket.current);
    return () => observer.disconnect();
  }, [gate]);

  // Readers who came for the article see nothing but the article.
  if (!gate || !token) return null;

  const { file, step, steps } = gate;
  return (
    <>
      <div ref={ticket} id="your-file" className="mt-14 scroll-mt-10 font-sans">
        <FlowTicket
          code={file.code}
          fileName={file.name}
          sizeBytes={file.sizeBytes}
          category={file.category}
          step={step}
          steps={steps}
          heading="h2"
        >
          <FlowAction
            seconds={gate.timerSeconds}
            totalSeconds={gate.totalSeconds}
            label="Continue"
            endpoint="/api/gate/continue"
            body={{ token }}
            redirectKey="nextUrl"
          />
        </FlowTicket>
      </div>
      <a
        href="#your-file"
        className={cn(
          "btn btn-ink fixed inset-x-4 bottom-4 z-10 mx-auto w-fit max-w-[calc(100%-2rem)] font-sans shadow-lg",
          ticketVisible && "invisible opacity-0"
        )}
      >
        <span className="truncate">Your file waits below this article</span>
        <ArrowDown size={16} aria-hidden="true" className="shrink-0" />
      </a>
    </>
  );
}

export function GateWidget() {
  // useSearchParams() needs a Suspense boundary.
  return (
    <Suspense>
      <GateWidgetInner />
    </Suspense>
  );
}
