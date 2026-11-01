import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ReactMarkdown from "react-markdown";
import { GateWidget } from "@/components/gate-widget";
import { getBlog, readingMinutes } from "@/lib/blog";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const getArticle = cache(async (slug: string) => {
  const { key } = await getBlog();
  return db.articlePage.findUnique({ where: { siteKey_slug: { siteKey: key, slug } } });
});

export async function generateMetadata({
  params,
}: PageProps<"/article/[slug]">): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  return article
    ? { title: article.title, alternates: { canonical: `/${article.slug}` } }
    : { title: "Not found" };
}

export default async function ArticlePage({ params }: PageProps<"/article/[slug]">) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();

  const more = await db.articlePage.findMany({
    where: { siteKey: article.siteKey, active: true, NOT: { id: article.id } },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: { id: true, slug: true, title: true },
  });

  return (
    <>
      <article>
        <h1 className="text-4xl leading-[1.12] font-bold text-balance sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-4 text-sm text-muted">
          <time dateTime={article.createdAt.toISOString()}>{formatDate(article.createdAt)}</time>,{" "}
          {readingMinutes(article.body)} min
        </p>
        <div className="prose mt-10 max-w-[65ch] text-lg leading-[1.7]">
          <ReactMarkdown>{article.body}</ReactMarkdown>
        </div>
      </article>
      <GateWidget />
      {more.length > 0 && (
        <nav aria-labelledby="more" className="mt-20 border-t border-border pt-8">
          <h2 id="more" className="text-xl font-bold">
            More to read
          </h2>
          <ul className="mt-4 flex flex-col gap-3 text-lg">
            {more.map((other) => (
              <li key={other.id}>
                <Link href={`/${other.slug}`} className="underline underline-offset-4">
                  {other.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
