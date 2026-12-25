// The address of an article, made from its title. Apart from slug.ts, because the
// editor needs it in the browser, where node:crypto does not exist.
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // é becomes e
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 100)
    .replace(/^-+|-+$/g, "");
}
