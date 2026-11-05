import { describe, expect, it } from "vitest";
import { slugify } from "./slug-text";

describe("slugify", () => {
  it("lowercases and hyphenates a normal title", () => {
    expect(slugify("A Five-Minute Morning Routine")).toBe("a-five-minute-morning-routine");
  });

  it("collapses punctuation and whitespace into single hyphens", () => {
    expect(slugify("Wait... what?!  Really??")).toBe("wait-what-really");
  });

  it("trims leading and trailing hyphens", () => {
    expect(slugify("  -- leading and trailing -- ")).toBe("leading-and-trailing");
  });

  it("keeps the letters below accents", () => {
    expect(slugify("Café à la crème")).toBe("cafe-a-la-creme");
  });
});
