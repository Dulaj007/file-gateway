import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleEditor, type EditedArticle } from "@/components/article-editor";
import { articleDomain } from "@/lib/articles";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Article" };

// /new?site=article1 starts an empty one.
export default async function ArticlePage({
  params,
  searchParams,
}: PageProps<"/[secret]/dashboard/articles/[id]">) {
  const { secret, id } = await params;
  const { settings } = await requireAdminPage(secret);

  let article: EditedArticle;
  if (id === "new") {
    const siteKey = (await searchParams).site === "article2" ? "article2" : "article1";
    article = { id: null, siteKey, slug: "", title: "", body: "", active: true };
  } else {
    const found = await db.articlePage.findUnique({ where: { id } });
    if (!found) notFound();
    const { siteKey, slug, title, body, active } = found;
    article = { id, siteKey: siteKey as EditedArticle["siteKey"], slug, title, body, active };
  }

  return (
    <>
      <h1 className="page-title">{article.id ? "Edit article" : "New article"}</h1>
      <ArticleEditor article={article} domain={articleDomain(article.siteKey, settings)} />
    </>
  );
}
