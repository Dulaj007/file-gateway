import type { ReactNode } from "react";

// For everything short that stands alone on a page: a message, the login.
export function GatewayCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="panel flex w-full max-w-sm flex-col items-start gap-4 p-7">{children}</div>
    </div>
  );
}
