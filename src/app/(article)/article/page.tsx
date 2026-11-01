import Link from "next/link";
import { getBlog, readingMinutes } from "@/lib/blog";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function ArticleListPage() {
  const { key, name } = await getBlog();
  const articles = await db.articlePage.findMany({
    where: { siteKey: key, active: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <h1 className="sr-only">{name}</h1>
      <ul className="flex flex-col gap-12">
        {articles.map((article) => (
          <li key={article.id}>
            <article>
              <h2 className="text-3xl leading-tight font-bold text-balance">
                <Link
                  href={`/${article.slug}`}
                  className="underline-offset-4 hover:underline hover:decoration-1"
                >
                  {article.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm text-muted">
                <time dateTime={article.createdAt.toISOString()}>
                  {formatDate(article.createdAt)}
                </time>
                , {readingMinutes(article.body)} min
              </p>
              <p className="mt-4 line-clamp-3 text-lg leading-relaxed">
                {firstWords(article.body)}
              </p>
            </article>
          </li>
        ))}
      </ul>
      {articles.length === 0 && <p className="text-lg text-muted">There is nothing here yet.</p>}
    </>
  );
}

// The first paragraph as plain text.
function firstWords(markdown: string): string {
  const paragraph = markdown
    .split(/\n\s*\n/)
    .find((block) => !/^\s*(#|!|>|[-*]\s|```)/.test(block));
  return (paragraph ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
}
