import type { ReadingRecord } from "../types";

const STORAGE_KEY = "folio:reading:v1";

export function loadRecords(): ReadingRecord[] {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]",
    );
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (record): record is ReadingRecord =>
          record !== null &&
          typeof record === "object" &&
          typeof record.id === "string" &&
          typeof record.title === "string" &&
          typeof record.filename === "string" &&
          typeof record.favorite === "boolean" &&
          typeof record.isDemo === "boolean" &&
          Number.isFinite(record.updatedAt) &&
          Number.isInteger(record.page) &&
          record.page >= 0 &&
          Number.isInteger(record.total) &&
          record.total > 0,
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function saveRecords(records: ReadingRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 30)));
    return true;
  } catch {
    return false;
  }
}
