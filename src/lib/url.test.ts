import { describe, expect, it } from "vitest";
import { buildDisplayLink, siteFromHeaders, slugFromDisplayPath } from "./url";

const SLUG = "boUx5bQgUXlGyQSr2H0FMQ";

describe("display links", () => {
  it("are short on the display domain and lead back to the same slug", () => {
    const site = { protocol: "https", host: "main.test" };
    const link = buildDisplayLink(
      site,
      { displayDomain: "go.test", mainDomain: "main.test" },
      SLUG
    );
    expect(link).toBe(`https://go.test/${SLUG}`);
    expect(slugFromDisplayPath(new URL(link).pathname)).toBe(SLUG);
  });

  it("still work in the longer form of earlier versions", () => {
    expect(slugFromDisplayPath(`/d/${SLUG}`)).toBe(SLUG);
  });

  it("never lead anywhere else", () => {
    for (const path of ["/", "//evil.test", "/a/b", "/../admin", "/d/", "/%2e%2e"]) {
      expect(slugFromDisplayPath(path)).toBeNull();
    }
  });

  it("use the address of the request until a main domain is set", () => {
    const site = { protocol: "http", host: "localhost:3000" };
    const link = buildDisplayLink(site, { displayDomain: null, mainDomain: "" }, SLUG);
    expect(link).toBe(`http://localhost:3000/d/${SLUG}`);
  });
});

describe("siteFromHeaders", () => {
  it("reads the first protocol of a chain and ignores anything unusual", () => {
    const read = (proto: string) => siteFromHeaders(new Headers({ "x-forwarded-proto": proto }));
    expect(read("https, http").protocol).toBe("https");
    expect(read("javascript").protocol).toBe("http");
  });
});
