import { z } from "zod";
import { fieldErrors } from "@/lib/settings-schema";

export const articleSchema = z.object({
  siteKey: z.enum(["article1", "article2"]),
  title: z.string().trim().min(1, "Give the article a title.").max(200, "At most 200 characters."),
  slug: z
    .string()
    .trim()
    .max(100, "At most 100 characters.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Only a to z, digits, and single hyphens between them."),
  body: z.string().trim().min(1, "Write something.").max(100_000, "At most 100,000 characters."),
  active: z.boolean(),
});

export function articleErrors(error: z.ZodError) {
  const fields = fieldErrors(error);
  return { error: Object.values(fields)[0] ?? "Invalid article.", fields };
}
