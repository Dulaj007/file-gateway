import { describe, expect, it } from "vitest";
import { cleanFileName } from "./filename";

describe("cleanFileName", () => {
  it("keeps ordinary names in any script", () => {
    expect(cleanFileName("holiday photo.PNG", "png")).toBe("holiday photo.PNG");
    expect(cleanFileName("scan.jpeg", "jpg")).toBe("scan.jpeg");
    expect(cleanFileName("ශ්‍රී ලංකා.png", "png")).toBe("ශ්‍රී ලංකා.png");
  });

  it("removes paths, control characters and reversed reading direction", () => {
    expect(cleanFileName("..\\..\\etc/passwd.zip", "zip")).toBe("passwd.zip");
    expect(cleanFileName("a\r\nb\u0000.zip", "zip")).toBe("ab.zip");
    expect(cleanFileName("photo\u202egpj.exe", "png")).toBe("photogpj.exe.png");
  });

  it("adds the real extension if the name claims another one", () => {
    expect(cleanFileName("setup.exe", "zip")).toBe("setup.exe.zip");
    expect(cleanFileName("noextension", "mp4")).toBe("noextension.mp4");
    expect(cleanFileName("", "png")).toBe("file.png");
    expect(cleanFileName(".png", "png")).toBe(".png.png");
  });

  it("shortens long names but not their extension", () => {
    const name = cleanFileName(`${"ශ".repeat(500)}.webm`, "webm");
    expect(name).toHaveLength(180);
    expect(name.endsWith(".webm")).toBe(true);
  });
});
