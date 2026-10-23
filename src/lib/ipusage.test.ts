import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluateIpQuota, getClientIp, normalizeIp } from "./ipusage";

describe("evaluateIpQuota", () => {
  const limits = { ipDailyMaxUploads: 20, ipDailyMaxBytes: 1_000n };

  it("allows uploads within both limits", () => {
    const result = evaluateIpQuota({ uploadCount: 5, totalBytes: 100n }, 50n, limits);
    expect(result).toEqual({ ok: true });
  });

  it("rejects once the daily upload count is reached", () => {
    const result = evaluateIpQuota({ uploadCount: 20, totalBytes: 0n }, 1n, limits);
    expect(result.ok).toBe(false);
  });

  it("rejects when the incoming file would exceed the daily byte cap", () => {
    const result = evaluateIpQuota({ uploadCount: 0, totalBytes: 950n }, 51n, limits);
    expect(result.ok).toBe(false);
  });

  it("allows exactly hitting the byte cap (not exceeding it)", () => {
    const result = evaluateIpQuota({ uploadCount: 0, totalBytes: 950n }, 50n, limits);
    expect(result).toEqual({ ok: true });
  });
});

describe("getClientIp", () => {
  const read = (headers: Record<string, string>) =>
    getClientIp(new Request("http://x", { headers }));

  afterEach(() => vi.unstubAllEnvs());

  it("takes the address the proxy added, not the ones a visitor made up", () => {
    expect(read({ "x-forwarded-for": "1.2.3.4, 203.0.113.5" })).toBe("203.0.113.5");
  });

  it("looks further back if more proxies are configured", () => {
    vi.stubEnv("TRUSTED_PROXIES", "2");
    expect(read({ "x-forwarded-for": "1.2.3.4, 203.0.113.5, 10.0.0.1" })).toBe("203.0.113.5");
    expect(read({ "x-forwarded-for": "203.0.113.5" })).toBe("203.0.113.5");
  });

  it("falls back to x-real-ip and then to a local address", () => {
    expect(read({ "x-real-ip": "203.0.113.9" })).toBe("203.0.113.9");
    expect(read({})).toBe("127.0.0.1");
  });
});

describe("normalizeIp", () => {
  it("counts an IPv6 network as one visitor", () => {
    expect(normalizeIp("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(normalizeIp("2001:db8:1:2::1")).toBe("2001:db8:1:2::/64");
    expect(normalizeIp("[2001:DB8::1]:443")).toBe("2001:db8:0:0::/64");
    expect(normalizeIp("::1")).toBe("0:0:0:0::/64");
  });

  it("reads IPv4 in its IPv6 form", () => {
    expect(normalizeIp("::ffff:203.0.113.5")).toBe("203.0.113.5");
  });
});
