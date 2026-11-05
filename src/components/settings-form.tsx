"use client";

import type { CSSProperties, ReactNode } from "react";
import { Field, NumberField, SelectField, TextField } from "@/components/form-fields";
import { SaveBar } from "@/components/save-bar";
import { TicketMark } from "@/components/ticket-mark";
import { useSettingsForm } from "@/hooks/use-settings-form";
import { inkOn, parseHex } from "@/lib/color";
import type { SerializedSettings } from "@/lib/settings";

const MB = 1024 ** 2;
const GB = 1024 ** 3;

export function SettingsForm({ settings }: { settings: SerializedSettings }) {
  return (
    <div className="flex flex-col gap-5">
      <IdentitySection settings={settings} />
      <LimitsSection settings={settings} />
      <FlowSection settings={settings} />
    </div>
  );
}

export function Section({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-1 mb-6 max-w-[60ch] text-[0.9375rem] text-muted">{text}</p>
      {children}
    </section>
  );
}

function IdentitySection({ settings }: { settings: SerializedSettings }) {
  const form = useSettingsForm(settings, [
    "siteName",
    "siteTagline",
    "accentColor",
    "themeDefault",
    "contactEmail",
    "metaTitle",
    "metaDescription",
    "ogImageUrl",
    "faviconUrl",
  ]);
  const { values, errors, set } = form;

  return (
    <Section title="Name and look" text="Shown on every page, in the browser tab and in previews.">
      <div className="grid gap-8 xl:grid-cols-[1fr_19rem]">
        <div className="grid content-start gap-5 sm:grid-cols-2">
          <TextField
            label="Name of the site"
            value={values.siteName}
            error={errors.siteName}
            onChange={(value) => set("siteName", value)}
          />
          <SelectField
            label="Colours at the first visit"
            value={values.themeDefault}
            options={[
              { value: "system", label: "As the visitor's device" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
            onChange={(value) => set("themeDefault", value)}
          />
          <TextField
            label="Headline of the start page"
            className="sm:col-span-2"
            value={values.siteTagline}
            error={errors.siteTagline}
            placeholder="Hand in a file, get a link."
            onChange={(value) => set("siteTagline", value)}
          />
          <Field label="Colour of the tickets" error={errors.accentColor}>
            {(wiring) => (
              <div className="flex gap-2">
                <input
                  {...wiring}
                  value={values.accentColor}
                  onChange={(event) => set("accentColor", event.target.value)}
                  className="field"
                />
                <input
                  type="color"
                  aria-label="Pick the colour of the tickets"
                  value={
                    /^#[0-9a-f]{6}$/i.test(values.accentColor) ? values.accentColor : "#000000"
                  }
                  onChange={(event) => set("accentColor", event.target.value)}
                  className="field w-14 shrink-0 cursor-pointer p-1"
                />
              </div>
            )}
          </Field>
          <TextField
            label="Contact address"
            type="email"
            hint="Shown on the contact page."
            value={values.contactEmail}
            error={errors.contactEmail}
            onChange={(value) => set("contactEmail", value)}
          />
          <TextField
            label="Title for search engines"
            value={values.metaTitle}
            error={errors.metaTitle}
            placeholder={values.siteName}
            onChange={(value) => set("metaTitle", value)}
          />
          <TextField
            label="Description for search engines"
            value={values.metaDescription}
            error={errors.metaDescription}
            placeholder={values.siteTagline}
            onChange={(value) => set("metaDescription", value)}
          />
          <TextField
            label="Address of the preview picture"
            type="url"
            value={values.ogImageUrl}
            error={errors.ogImageUrl}
            placeholder="https://"
            onChange={(value) => set("ogImageUrl", value)}
          />
          <TextField
            label="Address of the tab icon"
            type="url"
            value={values.faviconUrl}
            error={errors.faviconUrl}
            placeholder="https://"
            onChange={(value) => set("faviconUrl", value)}
          />
        </div>
        <TicketPreview
          color={values.accentColor}
          name={values.siteName}
          title={values.siteTagline}
        />
      </div>
      <SaveBar form={form} />
    </Section>
  );
}

function TicketPreview({ color, name, title }: { color: string; name: string; title: string }) {
  const accent = parseHex(color) ? color : "#888888";
  const style = { "--accent": accent, "--accent-ink": inkOn(accent) } as CSSProperties;
  return (
    <div aria-hidden="true" style={style} className="self-start rounded-lg bg-bg p-5">
      <p className="flex items-center gap-2 font-bold">
        <TicketMark className="h-4 w-auto" />
        <span className="truncate">{name || "Name of the site"}</span>
      </p>
      <p className="wide mt-4 mb-4 text-xl leading-tight font-extrabold">
        {title || "Hand in a file, get a link."}
      </p>
      <div className="ticket-part p-4 pb-5 cut-b">
        <p className="wide font-extrabold">Drop your files here</p>
        <span className="btn btn-ticket btn-small mt-6">Choose files</span>
      </div>
      <div className="ticket-part border-t-2 border-dashed border-accent-ink/40 p-4 text-sm font-semibold cut-t">
        Keep them for
      </div>
    </div>
  );
}

function LimitsSection({ settings }: { settings: SerializedSettings }) {
  const form = useSettingsForm(settings, [
    "storageCapBytes",
    "imageMaxBytes",
    "videoMaxBytes",
    "zipMaxBytes",
    "ipDailyMaxUploads",
    "ipDailyMaxBytes",
    "bandwidthLimitKBps",
    "defaultExpiry",
    "logRetentionDays",
  ]);
  const { values, errors, set } = form;
  const size = (key: "imageMaxBytes" | "videoMaxBytes" | "zipMaxBytes", label: string) => (
    <NumberField
      label={label}
      unit="MB"
      factor={MB}
      value={values[key]}
      error={errors[key]}
      onChange={(value) => set(key, value)}
    />
  );

  return (
    <Section
      title="Uploads"
      text="Valid from the next upload on. Files that are here stay as they are."
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-5 xl:grid-cols-3">
        {size("imageMaxBytes", "Largest picture")}
        {size("videoMaxBytes", "Largest video")}
        {size("zipMaxBytes", "Largest zip archive")}
        <NumberField
          label="Space for all files"
          unit="GB"
          factor={GB}
          value={values.storageCapBytes}
          error={errors.storageCapBytes}
          onChange={(value) => set("storageCapBytes", value)}
        />
        <NumberField
          label="Files per visitor and day"
          value={values.ipDailyMaxUploads}
          error={errors.ipDailyMaxUploads}
          onChange={(value) => set("ipDailyMaxUploads", value)}
        />
        <NumberField
          label="Amount per visitor and day"
          unit="MB"
          factor={MB}
          value={values.ipDailyMaxBytes}
          error={errors.ipDailyMaxBytes}
          onChange={(value) => set("ipDailyMaxBytes", value)}
        />
        <SelectField
          label="Files are kept for"
          hint="Uploaders can choose a shorter time."
          value={values.defaultExpiry}
          options={[
            { value: "1d", label: "1 day" },
            { value: "7d", label: "7 days" },
            { value: "30d", label: "30 days" },
            { value: "never", label: "No end" },
          ]}
          onChange={(value) => set("defaultExpiry", value)}
        />
        <NumberField
          label="Speed of one transfer"
          unit="KB/s"
          hint="0 is no limit."
          value={values.bandwidthLimitKBps}
          error={errors.bandwidthLimitKBps}
          onChange={(value) => set("bandwidthLimitKBps", value)}
        />
        <NumberField
          label="Erase addresses and log after"
          unit="days"
          hint="The privacy page names this period."
          value={values.logRetentionDays}
          error={errors.logRetentionDays}
          onChange={(value) => set("logRetentionDays", value)}
        />
      </div>
      <SaveBar form={form} />
    </Section>
  );
}

function FlowSection({ settings }: { settings: SerializedSettings }) {
  const form = useSettingsForm(settings, [
    "articleHops",
    "timerStartSeconds",
    "timerArticleSeconds",
    "timerFinalSeconds",
  ]);
  const { values, errors, set } = form;
  const timer = (
    key: "timerStartSeconds" | "timerArticleSeconds" | "timerFinalSeconds",
    label: string
  ) => (
    <NumberField
      label={label}
      unit="s"
      value={values[key]}
      error={errors[key]}
      onChange={(value) => set(key, value)}
    />
  );
  const total =
    values.timerStartSeconds +
    values.articleHops * values.timerArticleSeconds +
    values.timerFinalSeconds;

  return (
    <Section
      title="The way to the file"
      text="How many articles a visitor passes, and how long each stop takes at least."
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-5 xl:grid-cols-4">
        <SelectField
          label="Articles on the way"
          value={values.articleHops}
          options={[
            { value: 1, label: "One" },
            { value: 2, label: "Two" },
          ]}
          onChange={(value) => set("articleHops", value)}
        />
        {timer("timerStartSeconds", "Start page")}
        {timer("timerArticleSeconds", "Each article")}
        {timer("timerFinalSeconds", "Download page")}
      </div>
      {Number.isFinite(total) && (
        <p className="mt-5 text-[0.9375rem]">
          A visitor waits <strong className="tabular-nums">{total} seconds</strong> in total.
        </p>
      )}
      <SaveBar form={form} />
    </Section>
  );
}
