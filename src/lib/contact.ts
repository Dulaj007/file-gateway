import type { Setting } from "@/generated/prisma/client";

export function contactEmail(settings: Setting): string {
  // The domain may carry a port while the app is being tried out.
  return settings.contactEmail || `contact@${settings.mainDomain.split(":")[0] || "example.com"}`;
}
