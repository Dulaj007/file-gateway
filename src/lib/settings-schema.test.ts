import { describe, expect, it } from "vitest";
import type { Setting } from "@/generated/prisma/client";
import { parseHost } from "./host";
import { domainErrors, fieldErrors, settingsSchema } from "./settings-schema";

const errorsFor = (input: object) => {
  const result = settingsSchema.safeParse(input);
  return result.success ? {} : fieldErrors(result.error);
};

describe("parseHost", () => {
  it("reads whatever someone pastes", () => {
    expect(parseHost(" https://Files.Example.com/ ")).toBe("files.example.com");
    expect(parseHost("localhost:3000")).toBe("localhost:3000");
    expect(parseHost("bücher.example")).toBe("xn--bcher-kva.example");
    expect(parseHost("")).toBe("");
  });

  it("rejects what is no address", () => {
    for (const input of ["two words", "a.com/path", "user@a.com", "a.com?x", "a..com:x", "a\\b"]) {
      expect(parseHost(input)).toBeNull();
    }
  });
});

describe("settingsSchema", () => {
  it("allows a timer of 0 seconds", () => {
    expect(settingsSchema.parse({ timerStartSeconds: 0 })).toEqual({ timerStartSeconds: 0 });
  });

  it("names the field that is wrong", () => {
    const wrong = { siteName: " ", accentColor: "red", timerFinalSeconds: 1.5, ogImageUrl: "x" };
    expect(Object.keys(errorsFor(wrong)).sort()).toEqual(Object.keys(wrong).sort());
    expect(errorsFor({ ogImageUrl: "javascript:alert(1)" })).toHaveProperty("ogImageUrl");
  });

  it("does not take an admin path that would hide a part of the site", () => {
    for (const adminSecretPath of ["_next", "privacy", "API", "a/b", "abc"]) {
      expect(errorsFor({ adminSecretPath })).toHaveProperty("adminSecretPath");
    }
    expect(errorsFor({ adminSecretPath: "back-room_7" })).toEqual({});
  });

  it("stores an empty short link domain as not set", () => {
    expect(settingsSchema.parse({ displayDomain: " " })).toEqual({ displayDomain: null });
  });
});

describe("domainErrors", () => {
  const current = {
    mainDomain: "main.test",
    article1Domain: "one.test",
    article2Domain: "",
    middleDomain: "",
    displayDomain: null,
  } as Setting;

  it("does not accept a domain twice", () => {
    expect(domainErrors(current, { article2Domain: "one.test" }, "main.test")).toEqual({
      article2Domain: "Already in use as the domain of article site 1.",
    });
    expect(domainErrors(current, { article1Domain: "main.test" }, "main.test")).toHaveProperty(
      "article1Domain"
    );
  });

  it("does not let the dashboard lock itself out", () => {
    const errors = domainErrors(current, { displayDomain: "10.0.0.5:3000" }, "10.0.0.5:3000");
    expect(errors).toHaveProperty("displayDomain");
  });

  it("accepts two domains that swap places, and several empty ones", () => {
    const swap = { mainDomain: "one.test", article1Domain: "main.test" };
    expect(domainErrors(current, swap, "elsewhere.test")).toEqual({});
    expect(domainErrors(current, { article2Domain: "", middleDomain: "" }, "main.test")).toEqual(
      {}
    );
  });
});
