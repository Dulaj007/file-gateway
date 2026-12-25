import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Literata } from "next/font/google";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { getBlog } from "@/lib/blog";

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getBlog();
  return {
    title: { default: name, template: `%s · ${name}` },
    description: `Articles on ${name}.`,
    openGraph: { siteName: name, title: name },
    twitter: { card: "summary", title: name },
  };
}

// The article sites are blogs of their own, with their own name and their own type.
export default async function ArticleLayout({ children }: { children: ReactNode }) {
  const { name } = await getBlog();
  return (
    <div
      className={`${literata.variable} flex flex-1 flex-col bg-card font-serif [--bg:var(--card)]`}
    >
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Link href="/" className="truncate text-xl font-bold italic">
          {name}
        </Link>
        <div className="font-sans">
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-8 pb-28 sm:px-8 sm:pt-14">
        {children}
      </main>
      <footer className="mx-auto w-full max-w-3xl px-5 pb-10 text-sm text-muted sm:px-8">
        © {new Date().getFullYear()} {name}
      </footer>
    </div>
  );
}
