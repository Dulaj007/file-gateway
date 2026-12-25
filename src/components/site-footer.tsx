import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/dmca", label: "Copyright" },
  { href: "/report", label: "Report a file" },
  { href: "/contact", label: "Contact" },
];

export function SiteFooter({ siteName }: { siteName: string }) {
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-8 text-sm text-muted sm:px-8">
      <span>
        © {new Date().getFullYear()} {siteName}
      </span>
      <nav className="-mx-2 flex flex-wrap">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="px-2 py-1.5 hover:text-fg">
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
