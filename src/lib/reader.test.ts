import { describe, expect, it } from "vitest";
import {
  clampPage,
  fileIdentity,
  formatSize,
  matchesSearch,
  validateFile,
} from "./reader";

describe("reading navigation", () => {
  it("clamps a page to the presentation boundaries", () => {
    expect(clampPage(-4, 8)).toBe(0);
    expect(clampPage(100, 8)).toBe(7);
    expect(clampPage(2.8, 8)).toBe(2);
    expect(clampPage(4, 0)).toBe(0);
    expect(clampPage(Number.NaN, 8)).toBe(0);
    expect(clampPage(Infinity, 8)).toBe(0);
  });
  it("searches all words across titles and slide content without case sensitivity", () => {
    expect(matchesSearch("Material", "Natural OAK 木材", "material oak")).toBe(
      true,
    );
    expect(matchesSearch("材质", "自然 原木", "原木")).toBe(true);
    expect(matchesSearch("材质", "原木", "   ")).toBe(true);
    expect(matchesSearch("材质", "原木", "原木 玻璃")).toBe(false);
  });
});

describe("file handling", () => {
  it("accepts only non-empty PPTX files within the size limit", () => {
    expect(validateFile({ name: "Deck.PPTX", size: 10 })).toBeNull();
    expect(
      validateFile({ name: "Deck.pptx", size: 50 * 1024 * 1024 }),
    ).toBeNull();
    expect(validateFile({ name: "deck.ppt", size: 100 })).toContain("另存为");
    expect(validateFile({ name: "deck.pdf", size: 100 })).toContain(".pptx");
    expect(validateFile({ name: "deck.pptx", size: 0 })).toContain("空的");
    expect(
      validateFile({ name: "deck.pptx", size: 50 * 1024 * 1024 + 1 }),
    ).toContain("50 MB");
  });
  it("formats sizes in KB and MB", () => {
    expect(formatSize(100)).toBe("1 KB");
    expect(formatSize(2048)).toBe("2 KB");
    expect(formatSize(1536 * 1024)).toBe("1.5 MB");
  });
  it("distinguishes files with the same name and different metadata", () => {
    expect(fileIdentity({ name: "deck.pptx", size: 20, lastModified: 1 })).toBe(
      "file:deck.pptx:20:1",
    );
    expect(
      fileIdentity({ name: "deck.pptx", size: 20, lastModified: 1 }),
    ).not.toBe(fileIdentity({ name: "deck.pptx", size: 30, lastModified: 1 }));
  });
});
