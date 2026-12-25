"use client";

import { useRouter } from "next/navigation";
import { TextField } from "@/components/form-fields";
import { SaveBar } from "@/components/save-bar";
import { Section } from "@/components/settings-form";
import { useSettingsForm } from "@/hooks/use-settings-form";
import type { SerializedSettings } from "@/lib/settings";

export function DomainsForm({ settings }: { settings: SerializedSettings }) {
  return (
    <div className="flex flex-col gap-5">
      <DomainSection settings={settings} />
      <PathSection settings={settings} />
    </div>
  );
}

function DomainSection({ settings }: { settings: SerializedSettings }) {
  const form = useSettingsForm(settings, [
    "mainDomain",
    "article1Domain",
    "article1Name",
    "article2Domain",
    "article2Name",
    "middleDomain",
    "displayDomain",
  ]);
  const { values, errors, set } = form;

  return (
    <Section
      title="Domains"
      text="Which part of the site answers under which address. Each one has to point to this server first. You can paste a complete address."
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Main domain"
          hint="Uploads, links and this dashboard."
          className="sm:col-span-2 sm:max-w-[calc(50%-0.625rem)]"
          value={values.mainDomain}
          error={errors.mainDomain}
          placeholder="files.example.com"
          onChange={(value) => set("mainDomain", value)}
        />
        <TextField
          label="Article site 1"
          value={values.article1Domain}
          error={errors.article1Domain}
          placeholder="slow-hour.example"
          onChange={(value) => set("article1Domain", value)}
        />
        <TextField
          label="Name of article site 1"
          value={values.article1Name}
          error={errors.article1Name}
          placeholder={values.article1Domain}
          onChange={(value) => set("article1Name", value)}
        />
        <TextField
          label="Article site 2"
          value={values.article2Domain}
          error={errors.article2Domain}
          placeholder="second-shelf.example"
          onChange={(value) => set("article2Domain", value)}
        />
        <TextField
          label="Name of article site 2"
          value={values.article2Name}
          error={errors.article2Name}
          placeholder={values.article2Domain}
          onChange={(value) => set("article2Name", value)}
        />
        <TextField
          label="Short links (optional)"
          hint="Links are then shared as go.example.com/abc123."
          value={values.displayDomain ?? ""}
          error={errors.displayDomain}
          placeholder="go.example.com"
          onChange={(value) => set("displayDomain", value)}
        />
        <TextField
          label="Gateway (optional)"
          hint="Shows the start and the download page in place of the main domain."
          value={values.middleDomain}
          error={errors.middleDomain}
          placeholder="wait.example.com"
          onChange={(value) => set("middleDomain", value)}
        />
      </div>
      <SaveBar form={form} />
    </Section>
  );
}

function PathSection({ settings }: { settings: SerializedSettings }) {
  const router = useRouter();
  const form = useSettingsForm(settings, ["adminSecretPath"]);
  const { values, saved, errors, set } = form;

  async function save() {
    const before = saved.adminSecretPath;
    const next = await form.save();
    // The dashboard has moved, the address in the browser leads nowhere now.
    if (next && next.adminSecretPath !== before) {
      router.replace(`/${next.adminSecretPath}/dashboard/domains`);
    }
  }

  return (
    <Section
      title="Address of this dashboard"
      text="It is not linked anywhere. Anyone who opens another address gets the same page as for any address that does not exist."
    >
      <TextField
        label="Path"
        className="sm:max-w-sm"
        hint={`You sign in at /${values.adminSecretPath}/login. Save the new address before you leave.`}
        value={values.adminSecretPath}
        error={errors.adminSecretPath}
        onChange={(value) => set("adminSecretPath", value)}
      />
      <SaveBar form={{ ...form, save }} />
    </Section>
  );
}
