"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  FileStack,
  Flag,
  Gauge,
  Globe,
  History,
  KeyRound,
  LogOut,
  Newspaper,
  SlidersHorizontal,
} from "lucide-react";
import { useAdminApi, useAdminPath } from "@/components/admin-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { TicketMark } from "@/components/ticket-mark";
import { cn } from "@/lib/cn";
import { loadPage } from "@/lib/leave";

const ITEMS = [
  { page: "overview", label: "Overview", icon: Gauge },
  { page: "files", label: "Files", icon: FileStack },
  { page: "reports", label: "Reports", icon: Flag },
  { page: "articles", label: "Articles", icon: Newspaper },
  { page: "settings", label: "Settings", icon: SlidersHorizontal },
  { page: "domains", label: "Domains", icon: Globe },
  { page: "activity", label: "Activity", icon: History },
  { page: "account", label: "Account", icon: KeyRound },
];

// A column on a wide screen, a row that scrolls sideways on a phone.
export function AdminNav({ siteName, openReports }: { siteName: string; openReports: number }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const base = `${useAdminPath()}/dashboard`;
  const api = useAdminApi();
  const loginPath = `${useAdminPath()}/login`;

  // On a phone, the page you are on may be further along the row.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && current) nav.scrollLeft = current.offsetLeft - 48;
  }, [pathname]);

  async function handleLogout() {
    await api("/logout", { method: "POST" });
    loadPage(loginPath);
  }

  return (
    <aside className="flex shrink-0 flex-col border-border bg-card max-lg:border-b lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:border-r">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 lg:pb-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-bold">
          <TicketMark className="h-4 w-auto shrink-0" />
          <span className="truncate">{siteName}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded px-2 py-1.5 text-sm text-muted hover:text-fg lg:hidden"
        >
          <LogOut size={15} aria-hidden="true" />
          Sign out
        </button>
      </div>
      <nav
        ref={navRef}
        className="relative flex gap-1 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:overflow-y-auto"
      >
        {ITEMS.map(({ page, label, icon: Icon }) => {
          const active = pathname.startsWith(`${base}/${page}`);
          return (
            <Link
              key={page}
              href={`${base}/${page}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-[0.9375rem]",
                active ? "bg-fg font-semibold text-bg" : "text-muted hover:text-fg"
              )}
            >
              <Icon size={17} aria-hidden="true" />
              {label}
              {page === "reports" && openReports > 0 && (
                <span className="ml-auto rounded bg-accent px-1.5 text-sm font-bold text-accent-ink tabular-nums">
                  {openReports}
                  <span className="sr-only"> open</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center justify-between gap-2 p-4 max-lg:hidden">
        <ThemeToggle />
        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          className="flex size-9 items-center justify-center rounded text-muted hover:text-fg"
        >
          <LogOut size={17} aria-hidden="true" />
          <span className="sr-only">Sign out</span>
        </button>
      </div>
    </aside>
  );
}
