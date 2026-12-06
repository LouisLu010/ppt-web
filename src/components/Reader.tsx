import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileSliders,
  Grid2X2,
  Keyboard,
  Maximize,
  MessageSquareText,
  Minus,
  PanelLeft,
  Pause,
  Play,
  Plus,
  Presentation as PresentationIcon,
  Scan,
  X,
} from "lucide-react";
import type { Presentation, ReaderMode } from "../types";
import { formatSize } from "../lib/reader";
import { Sidebar } from "./Sidebar";
import { Slide } from "./Slide";
import { Dialog } from "./Dialog";

export function Reader({
  presentation,
  page,
  favorite,
  storageAvailable,
  onPage,
  onStep,
  onFavorite,
  onNotify,
  modalOpen,
}: {
  presentation: Presentation;
  page: number;
  favorite: boolean;
  storageAvailable: boolean;
  onPage: (page: number) => void;
  onStep: (offset: number) => void;
  onFavorite: () => void;
  onNotify: (message: string) => void;
  modalOpen: boolean;
}) {
  const [mode, setMode] = useState<ReaderMode>("slides");
  const [sidebar, setSidebar] = useState(() => window.innerWidth > 760);
  const [notes, setNotes] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [interval, setIntervalSeconds] = useState(5);
  const [presenting, setPresenting] = useState(false);
  const [grid, setGrid] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [stageSize, setStageSize] = useState({ width: 960, height: 600 });
  const stage = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const readingList = useRef<HTMLDivElement>(null);
  const slide = presentation.slides[page];
  const total = presentation.slides.length;
  const ratio = presentation.width / presentation.height;
  const horizontalPadding = stageSize.width < 600 ? 24 : 64;
  const fitWidth = Math.max(
    180,
    Math.min(
      stageSize.width - horizontalPadding,
      (stageSize.height - 64) * ratio,
      1480,
    ),
  );

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setStageSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [mode]);

  useEffect(() => {
    if (!playing || modalOpen || grid || shortcuts) return;
    const timer = window.setTimeout(() => {
      if (page < total - 1) onStep(1);
      else {
        setPlaying(false);
        onNotify("本次演示播放完毕");
      }
    }, interval * 1000);
    return () => window.clearTimeout(timer);
  }, [
    playing,
    page,
    total,
    interval,
    onStep,
    onNotify,
    modalOpen,
    grid,
    shortcuts,
  ]);

  useEffect(() => {
    function syncFullscreen() {
      if (!document.fullscreenElement) setPresenting(false);
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const exitPresentation = useCallback(() => {
    setPresenting(false);
    setPlaying(false);
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => undefined);
  }, []);

  const startPresentation = useCallback(async () => {
    setMode("slides");
    setZoom(1);
    setPresenting(true);
    try {
      await reader.current?.requestFullscreen?.();
    } catch {
      onNotify("已进入专注演示，按 Esc 退出");
    }
  }, [onNotify]);

  function selectPage(next: number) {
    onPage(next);
    setGrid(false);
    if (window.innerWidth <= 760) setSidebar(false);
    if (mode === "reading")
      readingList.current
        ?.querySelector(`[data-reading-page="${next}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function togglePlaying() {
    if (!playing && page === total - 1) onPage(0);
    setPlaying((value) => !value);
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.key === " " && target.closest("button")) return;
      if (
        modalOpen ||
        grid ||
        shortcuts ||
        target.matches('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (event.key === "Escape") {
        exitPresentation();
        return;
      }
      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        void startPresentation();
        return;
      }
      if (event.key === "?") {
        setShortcuts(true);
        return;
      }
      if (mode !== "slides") return;
      if (
        [
          "ArrowRight",
          "ArrowDown",
          "PageDown",
          "ArrowLeft",
          "ArrowUp",
          "PageUp",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      )
        event.preventDefault();
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(event.key))
        onStep(1);
      if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) onStep(-1);
      if (event.key === "Home") onPage(0);
      if (event.key === "End") onPage(total - 1);
      if (event.key === " " && !target.closest("button")) {
        if (!playing && page === total - 1) onPage(0);
        setPlaying((value) => !value);
      }
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [
    modalOpen,
    grid,
    shortcuts,
    mode,
    playing,
    page,
    total,
    onStep,
    onPage,
    startPresentation,
    exitPresentation,
  ]);

  useEffect(() => {
    if (mode !== "reading" || !readingList.current) return;
    readingList.current
      .querySelector(`[data-reading-page="${page}"]`)
      ?.scrollIntoView({ block: "start" });
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries
          .filter((item) => item.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (entry)
          onPage(Number((entry.target as HTMLElement).dataset.readingPage));
      },
      { root: readingList.current, threshold: 0.55 },
    );
    readingList.current
      .querySelectorAll("[data-reading-page]")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
    // 切换阅读模式时定位当前页，随后由滚动驱动页码。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, presentation.id, onPage]);

  return (
    <div
      ref={reader}
      className={`reader ${presenting ? "is-presenting" : ""} ${!sidebar ? "sidebar-hidden" : ""}`}
    >
      <Sidebar
        presentation={presentation}
        page={page}
        onSelect={selectPage}
        open={sidebar}
        onClose={() => setSidebar(false)}
      />
      <main className="reader-main">
        <div className="document-heading">
          <div>
            <div className="breadcrumb">
              <span>我的阅读空间</span>
              <ChevronRight size={12} />
              <span>演示文稿</span>
            </div>
            <div className="document-title">
              <FileSliders size={22} strokeWidth={1.7} />
              <h1>{presentation.title}</h1>
              <span className="format-label">
                {presentation.isDemo ? "示例" : "PPTX"}
              </span>
            </div>
            <div className="document-meta">
              <span>{total} 页</span>
              <span>·</span>
              <span>
                {presentation.width / presentation.height > 1.7 &&
                presentation.width / presentation.height < 1.8
                  ? "16:9 宽屏"
                  : "原始比例"}
              </span>
              <span>·</span>
              <span>
                {presentation.isDemo
                  ? "栖居设计"
                  : formatSize(presentation.size)}
              </span>
            </div>
          </div>
          <button
            className={`icon-button favorite-button ${favorite ? "is-favorite" : ""}`}
            title={favorite ? "取消收藏" : "收藏演示"}
            aria-label={favorite ? "取消收藏演示" : "收藏演示"}
            aria-pressed={favorite}
            onClick={onFavorite}
          >
            <Bookmark size={20} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="workbench">
          <div className="viewer-toolbar">
            <div className="toolbar-left">
              {!sidebar && (
                <button
                  className="icon-button"
                  aria-label="显示页面导航"
                  title="显示页面导航"
                  onClick={() => setSidebar(true)}
                >
                  <PanelLeft size={17} />
                </button>
              )}
              <div className="mode-switch" role="group" aria-label="阅读模式">
                <button
                  className={mode === "slides" ? "active" : ""}
                  aria-pressed={mode === "slides"}
                  onClick={() => {
                    setMode("slides");
                    setPlaying(false);
                  }}
                >
                  <PresentationIcon size={15} />
                  幻灯片
                </button>
                <button
                  className={mode === "reading" ? "active" : ""}
                  aria-pressed={mode === "reading"}
                  onClick={() => {
                    setMode("reading");
                    setPlaying(false);
                  }}
                >
                  <BookOpen size={15} />
                  连续阅读
                </button>
              </div>
            </div>
            <div className="toolbar-right">
              <span className="saved-label">
                <Check size={13} />
                {storageAvailable ? "阅读进度已记录" : "本次阅读中"}
              </span>
              <span className="toolbar-divider" />
              <button
                className="icon-button"
                title="页面总览"
                aria-label="页面总览"
                onClick={() => setGrid(true)}
              >
                <Grid2X2 size={17} />
              </button>
              <button
                className="icon-button"
                title="键盘快捷键"
                aria-label="键盘快捷键"
                onClick={() => setShortcuts(true)}
              >
                <Keyboard size={18} />
              </button>
              <button
                className="present-button"
                onClick={() => void startPresentation()}
              >
                <Play size={14} fill="currentColor" />
                开始演示
              </button>
            </div>
          </div>

          {mode === "slides" ? (
            <div className="stage" ref={stage}>
              <div className="stage-viewport">
                <div
                  className="slide-layout"
                  style={{ width: fitWidth * zoom }}
                >
                  <Slide slide={slide} presentation={presentation} />
                </div>
              </div>
              {!presenting && (
                <div className="stage-caption">
                  <span>{slide.title}</span>
                  <span>
                    {String(page + 1).padStart(2, "0")} /{" "}
                    {String(total).padStart(2, "0")}
                  </span>
                </div>
              )}
              {presenting && (
                <button
                  className="exit-presentation"
                  onClick={exitPresentation}
                >
                  <X size={16} />
                  退出演示 <kbd>Esc</kbd>
                </button>
              )}
            </div>
          ) : (
            <div className="reading-stream" ref={readingList}>
              {presentation.slides.map((item, index) => (
                <article key={item.id} data-reading-page={index}>
                  <div className="reading-slide-label">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <h2>{item.title}</h2>
                  </div>
                  <Slide slide={item} presentation={presentation} />
                </article>
              ))}
            </div>
          )}

          <div className="player-controls">
            <div className="page-controls">
              <button
                className="icon-button"
                aria-label="上一页"
                title="上一页 ←"
                disabled={page === 0}
                onClick={() => selectPage(page - 1)}
              >
                <ChevronLeft size={20} />
              </button>
              <div className="page-counter">
                <input
                  key={`${presentation.id}-${page}`}
                  aria-label="跳转页码"
                  type="number"
                  min={1}
                  max={total}
                  defaultValue={page + 1}
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    selectPage(Number.isFinite(value) ? value - 1 : page);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                />
                <span>/ {total}</span>
              </div>
              <button
                className="icon-button"
                aria-label="下一页"
                title="下一页 →"
                disabled={page === total - 1}
                onClick={() => selectPage(page + 1)}
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <div className="playback-controls">
              <button
                className={`playback-button ${playing ? "playing" : ""}`}
                aria-label={playing ? "暂停自动播放" : "自动播放"}
                disabled={mode === "reading"}
                onClick={togglePlaying}
              >
                {playing ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play size={14} fill="currentColor" />
                )}
                <span>{playing ? "暂停播放" : "自动播放"}</span>
              </button>
              <div className="interval-select">
                <select
                  aria-label="自动播放间隔"
                  value={interval}
                  disabled={mode === "reading"}
                  onChange={(event) =>
                    setIntervalSeconds(Number(event.target.value))
                  }
                >
                  <option value={3}>3 秒 / 页</option>
                  <option value={5}>5 秒 / 页</option>
                  <option value={10}>10 秒 / 页</option>
                  <option value={15}>15 秒 / 页</option>
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className="zoom-controls">
              <button
                className="icon-button"
                title="缩小"
                aria-label="缩小"
                disabled={mode === "reading" || zoom <= 0.5}
                onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))}
              >
                <Minus size={16} />
              </button>
              <button
                className="zoom-label"
                disabled={mode === "reading"}
                onClick={() => setZoom(1)}
                title="重置缩放"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                className="icon-button"
                title="放大"
                aria-label="放大"
                disabled={mode === "reading" || zoom >= 2}
                onClick={() => setZoom((value) => Math.min(2, value + 0.1))}
              >
                <Plus size={16} />
              </button>
              <span className="toolbar-divider" />
              <button
                className="icon-button"
                aria-label="适应窗口"
                title="适应窗口"
                onClick={() => setZoom(1)}
              >
                <Scan size={17} />
              </button>
              <button
                className="icon-button"
                aria-label="全屏演示"
                title="全屏演示 F"
                onClick={() => void startPresentation()}
              >
                <Maximize size={16} />
              </button>
            </div>
          </div>
          <div className="reading-progress">
            <div style={{ width: `${((page + 1) / total) * 100}%` }} />
          </div>
        </div>

        <div className="reader-bottom">
          <button
            className={`notes-toggle ${notes ? "active" : ""}`}
            aria-expanded={notes}
            onClick={() => setNotes((value) => !value)}
          >
            <MessageSquareText size={16} />
            讲者备注
            <ChevronDown size={13} />
          </button>
          <span className="keyboard-hint">
            使用{" "}
            <kbd>
              <ArrowLeft size={11} />
            </kbd>
            <kbd>
              <ArrowRight size={11} />
            </kbd>{" "}
            翻页，<kbd>F</kbd> 全屏演示
          </span>
          <span className="local-label">
            <span className="status-dot" />
            安心本地阅读
          </span>
        </div>
        {notes && (
          <section className="speaker-notes">
            <AlignLeft size={17} />
            <div>
              <h2>第 {page + 1} 页备注</h2>
              <p>{slide.notes || "这一页暂时没有讲者备注。"}</p>
            </div>
          </section>
        )}
      </main>

      {grid && (
        <Dialog
          title={`页面总览 · ${total} 页`}
          onClose={() => setGrid(false)}
          wide
        >
          <div className="overview-grid">
            {presentation.slides.map((item, index) => (
              <button
                className={index === page ? "selected" : ""}
                key={item.id}
                onClick={() => selectPage(index)}
              >
                <Slide slide={item} presentation={presentation} thumbnail />
                <span>
                  {String(index + 1).padStart(2, "0")} · {item.title}
                </span>
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {shortcuts && (
        <Dialog
          title="留一点专注，给内容。"
          onClose={() => setShortcuts(false)}
        >
          <p className="dialog-description">用键盘轻松控制演示。</p>
          <div className="shortcut-list">
            {[
              ["上一页 / 下一页", "← / →"],
              ["开始 / 暂停自动播放", "Space"],
              ["跳到首页 / 末页", "Home / End"],
              ["全屏演示", "F"],
              ["退出演示", "Esc"],
              ["打开快捷键帮助", "?"],
            ].map(([label, key]) => (
              <div key={label}>
                <span>{label}</span>
                <kbd>{key}</kbd>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}
