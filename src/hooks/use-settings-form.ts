import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/components/admin-context";
import type { SerializedSettings } from "@/lib/settings";

// One part of the settings, edited and saved on its own.
export function useSettingsForm<Key extends keyof SerializedSettings>(
  settings: SerializedSettings,
  keys: readonly Key[]
) {
  type Values = Pick<SerializedSettings, Key>;
  const pick = (from: SerializedSettings) =>
    Object.fromEntries(keys.map((key) => [key, from[key]])) as Values;

  const api = useAdminApi();
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => pick(settings));
  const [saved, setSaved] = useState<Values>(values);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [status, setStatus] = useState<{ state: "idle" | "saving" | "saved"; error?: string }>({
    state: "idle",
  });

  const dirty = keys.some((key) => values[key] !== saved[key]);

  function set<K extends Key>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setStatus({ state: "idle" });
  }

  async function save(): Promise<Values | null> {
    setStatus({ state: "saving" });
    const answer = await api<{ settings: SerializedSettings }>("/settings", {
      method: "PUT",
      body: values,
    });
    if (!answer.ok) {
      setErrors(answer.fields);
      setStatus({ state: "idle", error: answer.error });
      return null;
    }
    // The server may have tidied something up, such as a pasted https:// address.
    const next = pick(answer.data.settings);
    setValues(next);
    setSaved(next);
    setErrors({});
    setStatus({ state: "saved" });
    router.refresh();
    return next;
  }

  return { values, saved, errors, status, dirty, set, save };
}
