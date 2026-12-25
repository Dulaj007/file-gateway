import { NextResponse } from "next/server";
import { articleErrors, articleSchema } from "@/lib/article-schema";
import { requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(request: Request, context: RouteContext<"/[secret]/api/articles">) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = articleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(articleErrors(parsed.error), { status: 400 });

  const { siteKey, slug } = parsed.data;
  if (await db.articlePage.findUnique({ where: { siteKey_slug: { siteKey, slug } } })) {
    const error = "Another article of this site has this address.";
    return NextResponse.json({ error, fields: { slug: error } }, { status: 409 });
  }
  const article = await db.articlePage.create({ data: parsed.data });
  return NextResponse.json({ article }, { status: 201 });
}
