import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentSiteRole } from "@/lib/site";

export default async function ArticleListPage() {
  const role = await getCurrentSiteRole();
  if (role !== "article1" && role !== "article2") notFound();

  const articles = await db.articlePage.findMany({
    where: { siteKey: role, active: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, title: true, createdAt: true },
  });

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <ul className="divide-y divide-border">
        {articles.map((article) => (
          <li key={article.id} className="py-5">
            <Link href={`/${article.slug}`} className="text-lg font-semibold text-fg">
              {article.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
