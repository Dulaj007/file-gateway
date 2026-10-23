import type { Prisma } from "@/generated/prisma/client";

// How many reverse proxies stand in front of the app. Each one appends the
// address it was called from, so only the last entries of the header can be
// trusted: everything before them was written by the visitor.
function trustedProxies(): number {
  const count = Number(process.env.TRUSTED_PROXIES ?? 1);
  return Number.isInteger(count) && count > 0 ? count : 1;
}

// Every home connection gets at least 2^64 IPv6 addresses. Counting them one by
// one would make each limit meaningless, so the network stands for the visitor.
export function normalizeIp(raw: string): string {
  const ip = raw
    .trim()
    .replace(/^\[|\](:\d+)?$/g, "")
    .replace(/^::ffff:(?=\d+\.)/i, "")
    .toLowerCase();
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups =
    tail === undefined
      ? start
      : [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];
  const network = groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, ""));
  return `${network.join(":")}::/64`;
}

// Route handlers only see a web Request, which knows nothing about the
// connection. Without a proxy, Next.js fills in x-forwarded-for on its own.
export function getClientIp(request: Request): string {
  const chain = request.headers.get("x-forwarded-for")?.split(",").filter(Boolean) ?? [];
  const entry = chain.at(-trustedProxies()) ?? chain[0] ?? request.headers.get("x-real-ip");
  return entry ? normalizeIp(entry) : "127.0.0.1";
}

export type IpUsage = { uploadCount: number; totalBytes: bigint };
export type IpQuotaLimits = { ipDailyMaxUploads: number; ipDailyMaxBytes: bigint };
export type QuotaResult = { ok: true } | { ok: false; reason: string };

export function evaluateIpQuota(
  usage: IpUsage,
  incomingBytes: bigint,
  limits: IpQuotaLimits
): QuotaResult {
  if (usage.uploadCount >= limits.ipDailyMaxUploads) {
    return { ok: false, reason: "You have reached today's number of uploads." };
  }
  if (usage.totalBytes + incomingBytes > limits.ipDailyMaxBytes) {
    return { ok: false, reason: "This file does not fit into what you can upload today." };
  }
  return { ok: true };
}

function startOfDayUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function getIpUsageToday(
  client: Prisma.TransactionClient,
  ip: string,
  now: Date = new Date()
): Promise<IpUsage> {
  const { _count, _sum } = await client.fileItem.aggregate({
    where: { uploaderIp: ip, createdAt: { gte: startOfDayUtc(now) } },
    _count: true,
    _sum: { sizeBytes: true },
  });
  return { uploadCount: _count, totalBytes: _sum.sizeBytes ?? 0n };
}
