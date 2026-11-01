import { describe, expect, it } from "vitest";
import { contrast, inkOn, parseHex, readableOn } from "./color";

const ACCENTS = ["#ffc42e", "#6366f1", "#000000", "#ffffff", "#7a7a7a", "#e11", "#0f766e", "#ff0"];

describe("accent colours", () => {
  it("are read in both notations", () => {
    expect(parseHex("#0f8")).toEqual([0, 255, 136]);
    expect(parseHex("#00FF88")).toEqual([0, 255, 136]);
    expect(parseHex("red")).toBeNull();
  });

  it("always carry text that can be read", () => {
    for (const accent of ACCENTS) {
      expect(contrast(inkOn(accent), accent)).toBeGreaterThan(4.1);
    }
    expect(inkOn("#ffc42e")).toBe("#17201c");
    expect(inkOn("#1e1b4b")).toBe("#ffffff");
  });

  it("can be used as text on light and on dark", () => {
    for (const accent of ACCENTS) {
      for (const background of ["#eceeea", "#0f1412"]) {
        expect(contrast(readableOn(accent, background), background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
