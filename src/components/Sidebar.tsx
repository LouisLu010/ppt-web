import { useEffect, useRef, useState } from "react";
import { List, PanelLeftClose, Search, X } from "lucide-react";
import type { Presentation } from "../types";
import { matchesSearch } from "../lib/reader";
import { Slide } from "./Slide";

export function Sidebar({
  presentation,
  page,
  onSelect,
  onClose,
  open,
}: {
  presentation: Presentation;
  page: number;
  onSelect: (page: number) => void;
  onClose: () => void;
  open: boolean;
}) {
  const [tab, setTab] = useState<"pages" | "outline">("pages");
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const filtered = presentation.slides
    .map((slide, index) => ({ slide, index }))
    .filter(({ slide }) => matchesSearch(slide.title, slide.text, query));

  useEffect(() => {
    const selected = list.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    if (!selected || !list.current) return;
    const top = selected.offsetTop - list.current.offsetTop;
    if (
      top < list.current.scrollTop ||
      top + selected.offsetHeight >
        list.current.scrollTop + list.current.clientHeight
    ) {
      list.current.scrollTo({ top: Math.max(0, top - 18), behavior: "smooth" });
    }
  }, [page, tab]);

  return (
    <>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="关闭页面导航"
          onClick={onClose}
        />
      )}
      <aside
        className={`sidebar ${open ? "sidebar-open" : ""}`}
        aria-label="幻灯片导航"
      >
        <div className="sidebar-tabs">
          <div role="tablist" aria-label="导航视图">
            <button
              role="tab"
              aria-selected={tab === "pages"}
              onClick={() => setTab("pages")}
            >
              页面 <span>{presentation.slides.length}</span>
            </button>
            <button
              role="tab"
              aria-selected={tab === "outline"}
              onClick={() => setTab("outline")}
            >
              大纲
            </button>
          </div>
          <button
            className="icon-button sidebar-close"
            title="收起导航"
            aria-label="收起导航"
            onClick={onClose}
          >
            <PanelLeftClose size={17} />
          </button>
        </div>
        <div className="search-field">
          <Search size={15} />
          <input
            aria-label="搜索演示内容"
            placeholder="搜索演示内容"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              className="icon-button"
              aria-label="清除搜索"
              onClick={() => setQuery("")}
            >
              <X size={13} />
            </button>
          )}
        </div>
        <div
          className={`slide-list ${tab === "outline" ? "outline-list" : ""}`}
          ref={list}
        >
          {filtered.map(({ slide, index }) => (
            <button
              key={slide.id}
              className={`slide-item ${index === page ? "selected" : ""}`}
              aria-label={`第 ${index + 1} 页，${slide.title}`}
              aria-current={index === page ? "page" : undefined}
              onClick={() => onSelect(index)}
            >
              {tab === "pages" ? (
                <div className="thumbnail-border">
                  <Slide slide={slide} presentation={presentation} thumbnail />
                </div>
              ) : (
                <List size={15} />
              )}
              <span className="slide-item-label">
                <span className="slide-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{slide.title}</span>
                {index === page && <span className="selected-dot" />}
              </span>
            </button>
          ))}
          {!filtered.length && (
            <div className="search-empty">
              <Search size={24} />
              <p>没有找到相关页面</p>
              <button onClick={() => setQuery("")}>清除搜索</button>
            </div>
          )}
        </div>
        <div className="sidebar-footer">
          <span className="status-dot" />
          {presentation.isDemo ? "示例演示 · 随时打开你的 PPT" : "已在本地打开"}
        </div>
      </aside>
    </>
  );
}
