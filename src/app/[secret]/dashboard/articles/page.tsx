import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArticleActions } from "@/components/article-actions";
import { cn } from "@/lib/cn";
import { articleDomain, type ArticleSiteKey } from "@/lib/articles";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { siteFromHeaders } from "@/lib/url";

export const metadata: Metadata = { title: "Articles" };

const SITES: ArticleSiteKey[] = ["article1", "article2"];

export default async function ArticlesPage({ params }: PageProps<"/[secret]/dashboard/articles">) {
  const { secret } = await params;
  const { settings } = await requireAdminPage(secret);
  const { protocol } = siteFromHeaders(await headers());
  const articles = await db.articlePage.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, siteKey: true, slug: true, title: true, active: true, updatedAt: true },
  });
  const base = `/${secret}/dashboard/articles`;

  return (
    <>
      <h1 className="page-title mb-2!">Articles</h1>
      <p className="mb-7 max-w-[65ch] text-muted">
        On the way to a file, a visitor sees one article of each site, picked at random from those
        that are switched on.
      </p>
      <div className="grid gap-x-8 gap-y-10 xl:grid-cols-2">
        {SITES.map((key, index) => {
          const own = articles.filter((article) => article.siteKey === key);
          const domain = articleDomain(key, settings);
          const name = key === "article1" ? settings.article1Name : settings.article2Name;
          return (
            <section key={key} aria-labelledby={key} className="min-w-0">
              <div className="mb-3 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <h2 id={key} className="truncate text-xl font-extrabold">
                    {name || `Article site ${index + 1}`}
                  </h2>
                  <p className="truncate text-sm text-muted">
                    {domain ? (
                      <a
                        href={`${protocol}://${domain}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {domain}
                      </a>
                    ) : (
                      "No domain yet"
                    )}
                  </p>
                </div>
                <Link href={`${base}/new?site=${key}`} className="btn btn-ink btn-small shrink-0">
                  New article
                </Link>
              </div>
              {own.length === 0 ? (
                <p className="panel p-6 text-muted">
                  No articles yet. Until there is one, visitors skip this site.
                </p>
              ) : (
                <ul className="panel divide-y divide-border">
                  {own.map((article) => (
                    <li
                      key={article.id}
                      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:px-5"
                    >
                      <div className="min-w-48 flex-1">
                        <Link
                          href={`${base}/${article.id}`}
                          className={cn(
                            "font-semibold underline-offset-4 hover:underline",
                            !article.active && "text-muted"
                          )}
                        >
                          {article.title}
                        </Link>
                        <p className="mt-0.5 text-sm text-muted">
                          {article.active ? "Changed" : "Switched off, changed"}{" "}
                          {formatDate(article.updatedAt)}
                        </p>
                      </div>
                      <ArticleActions
                        id={article.id}
                        title={article.title}
                        active={article.active}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
