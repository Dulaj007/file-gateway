import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { TicketMark } from "@/components/ticket-mark";

export function BrandHeader({ siteName }: { siteName: string }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link href="/" className="flex min-w-0 items-center gap-2.5 text-lg font-bold">
        <TicketMark className="h-5 w-auto shrink-0" />
        <span className="truncate">{siteName}</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}
