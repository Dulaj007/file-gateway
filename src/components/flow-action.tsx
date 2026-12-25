"use client";

import { FlowError, GateTimer } from "@/components/gate-timer";

type Answer = {
  nextUrl?: string;
  downloadUrl?: string;
  error?: string;
  waitSeconds?: number;
  restartUrl?: string;
};

export function FlowAction({
  seconds,
  totalSeconds,
  label,
  endpoint,
  body,
  redirectKey,
}: {
  seconds: number;
  totalSeconds?: number;
  label: string;
  endpoint: string;
  body: Record<string, string>;
  redirectKey: "nextUrl" | "downloadUrl";
}) {
  async function onContinue() {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!response) throw new FlowError("No connection. Check your network and try again.");

    const answer: Answer = await response.json().catch(() => ({}));
    const target = answer[redirectKey];
    if (!response.ok || !target) {
      throw new FlowError(
        answer.error ?? "Something went wrong. Please try again.",
        answer.waitSeconds,
        answer.restartUrl
      );
    }
    window.location.href = target;
  }

  return (
    <GateTimer
      seconds={seconds}
      totalSeconds={totalSeconds ?? seconds}
      label={label}
      staysOnPage={redirectKey === "downloadUrl"}
      onContinue={onContinue}
    />
  );
}
