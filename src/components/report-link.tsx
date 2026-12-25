import Link from "next/link";

export function ReportLink({ slug }: { slug: string }) {
  return (
    <Link
      href={`/report?file=${encodeURIComponent(slug)}`}
      className="mt-2 block w-fit py-1 text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
    >
      Report this file
    </Link>
  );
}
