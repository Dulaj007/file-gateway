import type { ReactNode } from "react";

export function ProsePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 pb-20 sm:px-8 sm:pt-14">
      <h1 className="wide text-4xl leading-tight font-extrabold">{title}</h1>
      <div className="prose mt-8 max-w-[65ch] leading-relaxed text-muted">{children}</div>
    </div>
  );
}
