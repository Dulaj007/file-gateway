"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { useAdminApi, useAdminPath } from "@/components/admin-context";
import { TextField } from "@/components/form-fields";
import type { ArticleSiteKey } from "@/lib/articles";
import { slugify } from "@/lib/slug-text";

export type EditedArticle = {
  id: string | null;
  siteKey: ArticleSiteKey;
  slug: string;
  title: string;
  body: string;
  active: boolean;
};

export function ArticleEditor({ article, domain }: { article: EditedArticle; domain: string }) {
  const api = useAdminApi();
  const router = useRouter();
  const listPath = `${useAdminPath()}/dashboard/articles`;
  const [values, setValues] = useState(article);
  const [slugIsOwn, setSlugIsOwn] = useState(article.id !== null);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const preview = useDeferredValue(values.body);
  const dirty = !saving && JSON.stringify(values) !== JSON.stringify(article);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set(change: Partial<EditedArticle>) {
    setValues((current) => ({ ...current, ...change }));
    setErrors((current) => ({
      ...current,
      ...Object.fromEntries(Object.keys(change).map((key) => [key, undefined])),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const { id, siteKey, ...content } = values;
    const answer = id
      ? await api(`/articles/${id}`, { method: "PATCH", body: content })
      : await api("/articles", { method: "POST", body: { siteKey, ...content } });
    if (answer.ok) {
      router.push(listPath);
      router.refresh();
      return;
    }
    setErrors(answer.fields);
    if (Object.keys(answer.fields).length === 0) setError(answer.error);
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid items-start gap-8 xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-5">
        <TextField
          label="Title"
          value={values.title}
          error={errors.title}
          onChange={(title) => set(slugIsOwn ? { title } : { title, slug: slugify(title) })}
        />
        <TextField
          label="Address"
          hint={`${domain || "your-domain.com"}/${values.slug || "…"}`}
          value={values.slug}
          error={errors.slug}
          onChange={(slug) => {
            setSlugIsOwn(true);
            set({ slug });
          }}
        />
        <TextField
          label="Text"
          hint="Markdown: ## for a heading, **bold**, [words](https://…) for a link, - for a list."
          rows={18}
          value={values.body}
          error={errors.body}
          onChange={(body) => set({ body })}
        />
        <label className="flex w-fit cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={values.active}
            onChange={(event) => set({ active: event.target.checked })}
            className="size-4.5 accent-(--fg)"
          />
          Show it to visitors
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={saving} className="btn btn-ink">
            {saving ? "Saving…" : article.id ? "Save changes" : "Publish"}
          </button>
          <Link href={listPath} className="btn btn-line">
            Cancel
          </Link>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      </div>
      <section aria-label="Preview" className="panel min-w-0 p-6 sm:p-8 xl:sticky xl:top-9">
        {values.title || preview ? (
          <>
            <h2 className="text-3xl leading-tight font-bold text-balance wrap-anywhere">
              {values.title}
            </h2>
            <div className="prose mt-6 leading-relaxed wrap-anywhere">
              <ReactMarkdown>{preview}</ReactMarkdown>
            </div>
          </>
        ) : (
          <p className="text-muted">What you write is shown here as visitors will see it.</p>
        )}
      </section>
    </form>
  );
}
