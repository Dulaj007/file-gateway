import { Uploader } from "@/components/uploader";
import { expiryChoices } from "@/lib/expiry";
import { formatBytes } from "@/lib/format";
import { CATEGORY_NAMES, type UploadLimits } from "@/lib/limits";
import { getSettings } from "@/lib/settings";

export default async function Home() {
  const settings = await getSettings();
  const limits: UploadLimits = {
    image: Number(settings.imageMaxBytes),
    video: Number(settings.videoMaxBytes),
    zip: Number(settings.zipMaxBytes),
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-8 px-5 pt-6 pb-20 sm:px-8 sm:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr]">
      <div>
        <h1 className="wide text-[2.35rem] leading-[1.04] font-extrabold text-balance sm:text-5xl">
          {settings.siteTagline || "Hand in a file, get a link."}
        </h1>
        <p className="mt-5 max-w-[42ch] text-lg leading-relaxed text-muted">
          No account needed. Share the link with whoever should have the file, and delete it again
          whenever you like.
        </p>
      </div>
      <Uploader limits={limits} expiries={expiryChoices(settings.defaultExpiry)} />
      <dl className="grid max-w-sm grid-cols-[auto_1fr] content-start gap-x-6 gap-y-2 text-[0.9375rem]">
        {(["image", "video", "zip"] as const).map((category) => (
          <div key={category} className="contents">
            <dt className="text-muted">{CATEGORY_NAMES[category]}</dt>
            <dd className="font-semibold tabular-nums">up to {formatBytes(limits[category])}</dd>
          </div>
        ))}
        <div className="contents">
          <dt className="text-muted">Per day</dt>
          <dd className="font-semibold tabular-nums">
            {settings.ipDailyMaxUploads} files, {formatBytes(Number(settings.ipDailyMaxBytes))}
          </dd>
        </div>
      </dl>
    </div>
  );
}
