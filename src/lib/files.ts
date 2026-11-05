import { z } from "zod";
import { db } from "@/lib/db";
import { buildDisplayLink, type RequestSite } from "@/lib/url";
import type { FileItem, Prisma, Setting } from "@/generated/prisma/client";

const PAGE_SIZE = 20;

const ORDERS = {
  newest: { createdAt: "desc" },
  downloads: { downloadCount: "desc" },
  largest: { sizeBytes: "desc" },
  expiry: { expiresAt: { sort: "asc", nulls: "last" } },
} satisfies Record<string, Prisma.FileItemOrderByWithRelationInput>;

export const fileQuerySchema = z.object({
  query: z.string().trim().max(500).default(""),
  page: z.coerce.number().int().positive().catch(1),
  category: z.enum(["image", "video", "zip"]).optional(),
  status: z.enum(["active", "disabled", "expired"]).optional(),
  sort: z.enum(Object.keys(ORDERS) as [keyof typeof ORDERS]).catch("newest"),
});
export type FileQuery = z.infer<typeof fileQuerySchema>;

// Searches names, links and ticket numbers. Of a whole link only its end counts,
// because the same file can be reached over several domains.
function matches(query: string): Prisma.FileItemWhereInput {
  const slug = /^https?:\/\/.*?([\w-]+)\/?(?:[?#].*)?$/i.exec(query)?.[1] ?? query;
  return { OR: [{ originalName: { contains: query } }, { publicSlug: { startsWith: slug } }] };
}

function hasStatus(status: FileQuery["status"], now: Date): Prisma.FileItemWhereInput {
  const open = { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
  if (status === "expired") return { expiresAt: { lte: now } };
  if (status === "disabled") return { downloadEnabled: false, ...open };
  if (status === "active") return { downloadEnabled: true, ...open };
  return {};
}

export async function listFiles(filter: FileQuery, settings: Setting, site: RequestSite) {
  const where: Prisma.FileItemWhereInput = {
    category: filter.category,
    AND: [hasStatus(filter.status, new Date()), filter.query ? matches(filter.query) : {}],
  };
  const total = await db.fileItem.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Deleting the last file of the last page leads back to the page before it.
  const page = Math.min(filter.page, pages);
  const files = await db.fileItem.findMany({
    where,
    orderBy: [ORDERS[filter.sort], { id: "asc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  return {
    files: files.map((file) => ({
      ...serializeFile(file),
      displayLink: buildDisplayLink(site, settings, file.publicSlug),
    })),
    total,
    page,
    pages,
  };
}

// JSON knows no BigInt. The size of a file is always far below the largest number
// that can be represented exactly.
export function serializeFile(file: FileItem) {
  return {
    id: file.id,
    publicSlug: file.publicSlug,
    originalName: file.originalName,
    mimeType: file.mimeType,
    category: file.category,
    sizeBytes: Number(file.sizeBytes),
    downloadEnabled: file.downloadEnabled,
    downloadCount: file.downloadCount,
    createdAt: file.createdAt.toISOString(),
    expiresAt: file.expiresAt?.toISOString() ?? null,
    expired: file.expiresAt !== null && file.expiresAt <= new Date(),
  };
}

export type ListedFile = ReturnType<typeof serializeFile> & { displayLink: string };
export type FileList = { files: ListedFile[]; total: number; page: number; pages: number };
