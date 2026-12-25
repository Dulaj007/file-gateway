import { NextResponse } from "next/server";
import { articleErrors, articleSchema } from "@/lib/article-schema";
import { requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";

type Context = RouteContext<"/[secret]/api/articles/[id]">;

// Takes the whole article or a part of it, such as only `active`.
const changeSchema = articleSchema.omit({ siteKey: true }).partial();

export async function PATCH(request: Request, context: Context) {
  const { secret, id } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = changeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(articleErrors(parsed.error), { status: 400 });

  const article = await db.articlePage.findUnique({ where: { id } });
  if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });

  const { slug } = parsed.data;
  const twin = slug && { siteKey: article.siteKey, slug, NOT: { id } };
  if (twin && (await db.articlePage.findFirst({ where: twin }))) {
    const error = "Another article of this site has this address.";
    return NextResponse.json({ error, fields: { slug: error } }, { status: 409 });
  }
  return NextResponse.json({
    article: await db.articlePage.update({ where: { id }, data: parsed.data }),
  });
}

export async function DELETE(request: Request, context: Context) {
  const { secret, id } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const { count } = await db.articlePage.deleteMany({ where: { id } });
  if (count === 0) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
