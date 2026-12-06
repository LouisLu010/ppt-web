import { afterEach, describe, expect, it, vi } from "vitest";
import { loadRecords, saveRecords } from "./storage";
import type { ReadingRecord } from "../types";

const record: ReadingRecord = {
  id: "demo",
  title: "Demo",
  filename: "demo.pptx",
  page: 2,
  total: 8,
  favorite: true,
  updatedAt: 1,
  isDemo: true,
};

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("reading record persistence", () => {
  it("returns an empty list for a new browser and round trips a saved record", () => {
    expect(loadRecords()).toEqual([]);
    expect(saveRecords([record])).toBe(true);
    expect(loadRecords()).toEqual([record]);
  });
  it("recovers from invalid JSON or an invalid top-level value", () => {
    localStorage.setItem("folio:reading:v1", "{broken");
    expect(loadRecords()).toEqual([]);
    localStorage.setItem("folio:reading:v1", "{}");
    expect(loadRecords()).toEqual([]);
  });
  it("filters malformed records and keeps valid records", () => {
    const invalid = [
      null,
      false,
      { ...record, id: 1 },
      { ...record, title: 1 },
      { ...record, filename: 1 },
      { ...record, favorite: 1 },
      { ...record, isDemo: 1 },
      { ...record, updatedAt: null },
      { ...record, page: -1 },
      { ...record, total: 0 },
      { ...record, page: 0.5 },
    ];
    localStorage.setItem(
      "folio:reading:v1",
      JSON.stringify([...invalid, record]),
    );
    expect(loadRecords()).toEqual([record]);
  });
  it("limits history to thirty entries", () => {
    saveRecords(
      Array.from({ length: 40 }, (_, index) => ({
        ...record,
        id: String(index),
      })),
    );
    expect(loadRecords()).toHaveLength(30);
  });
  it("handles blocked storage and quota exhaustion", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });
    expect(loadRecords()).toEqual([]);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded");
    });
    expect(saveRecords([record])).toBe(false);
  });
});
