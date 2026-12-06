import { useCallback, useEffect, useRef, useState } from "react";
import { demoPresentation } from "../data/demo";
import { clampPage, validateFile } from "../lib/reader";
import { loadRecords, saveRecords } from "../lib/storage";
import type { Presentation, ReadingRecord } from "../types";

export function usePresentation() {
  const [records, setRecords] = useState(loadRecords);
  const [presentation, setPresentation] = useState(demoPresentation);
  const [page, setPage] = useState(() =>
    clampPage(
      loadRecords().find((item) => item.id === demoPresentation.id)?.page || 0,
      demoPresentation.slides.length,
    ),
  );
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importError, setImportError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const busy = useRef(false);
  const cache = useRef(
    new Map<string, Presentation>([[demoPresentation.id, demoPresentation]]),
  );

  useEffect(() => {
    setRecords((previous) => {
      const existing = previous.find((item) => item.id === presentation.id);
      const record: ReadingRecord = {
        id: presentation.id,
        title: presentation.title,
        filename: presentation.filename,
        page,
        total: presentation.slides.length,
        favorite: existing?.favorite || false,
        updatedAt: Date.now(),
        isDemo: presentation.isDemo,
      };
      return [
        record,
        ...previous.filter((item) => item.id !== presentation.id),
      ].slice(0, 30);
    });
  }, [page, presentation]);

  useEffect(() => {
    setStorageAvailable(saveRecords(records));
  }, [records]);

  const selectPage = useCallback(
    (next: number) => setPage(clampPage(next, presentation.slides.length)),
    [presentation.slides.length],
  );
  const stepPage = useCallback(
    (offset: number) =>
      setPage((current) =>
        clampPage(current + offset, presentation.slides.length),
      ),
    [presentation.slides.length],
  );

  function openPresentation(next: Presentation) {
    setPresentation(next);
    setPage(
      clampPage(
        records.find((item) => item.id === next.id)?.page || 0,
        next.slides.length,
      ),
    );
  }

  function openRecord(record: ReadingRecord): boolean {
    const cached = cache.current.get(record.id);
    if (!cached) return false;
    openPresentation(cached);
    return true;
  }

  function toggleFavorite(id: string) {
    setRecords((previous) =>
      previous.map((record) =>
        record.id === id ? { ...record, favorite: !record.favorite } : record,
      ),
    );
  }

  async function importFile(file: File): Promise<boolean> {
    if (busy.current) return false;
    const validationError = validateFile(file);
    setImportError(validationError || "");
    if (validationError) return false;
    busy.current = true;
    setImporting(true);
    setProgress(0);
    try {
      const { importPresentation } = await import("../lib/pptx");
      const next = await importPresentation(file, setProgress);
      cache.current.set(next.id, next);
      // 限制内存中保留的演示数量，历史记录仍可通过重新打开文件恢复。
      if (cache.current.size > 4) {
        const oldest = [...cache.current.keys()].find(
          (id) => id !== demoPresentation.id && id !== next.id,
        );
        if (oldest) cache.current.delete(oldest);
      }
      openPresentation(next);
      return true;
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : "文件打开失败，请重新选择后再试。",
      );
      return false;
    } finally {
      busy.current = false;
      setImporting(false);
    }
  }

  return {
    presentation,
    records,
    page,
    importing,
    progress,
    importError,
    storageAvailable,
    setImportError,
    selectPage,
    stepPage,
    openRecord,
    toggleFavorite,
    importFile,
  };
}
