import { ArrowUpRight, Bookmark, FileSliders, FolderOpen } from "lucide-react";
import type { ReadingRecord } from "../types";

export function Library({
  kind,
  records,
  onOpen,
  onToggleFavorite,
  onImport,
}: {
  kind: "favorites" | "recent";
  records: ReadingRecord[];
  onOpen: (record: ReadingRecord) => void;
  onToggleFavorite: (id: string) => void;
  onImport: () => void;
}) {
  const visible = records.filter(
    (record) => kind !== "favorites" || record.favorite,
  );
  return (
    <main className="library">
      <div className="library-heading">
        <div>
          <span className="library-kicker">YOUR READING SPACE</span>
          <h1>
            {kind === "favorites" ? "值得再读一遍。" : "继续上次的灵感。"}
          </h1>
          <p>
            {kind === "favorites"
              ? "收藏喜欢的演示，让好内容随时可寻。"
              : "阅读进度保存在当前浏览器，重新打开文件即可继续。"}
          </p>
        </div>
        <button className="primary-button" onClick={onImport}>
          <FolderOpen size={17} />
          打开演示
        </button>
      </div>
      <div className="library-list">
        {visible.map((record) => (
          <div className="library-row" key={record.id}>
            <div className="file-icon">
              <FileSliders size={22} />
            </div>
            <button className="library-open" onClick={() => onOpen(record)}>
              <strong>{record.title}</strong>
              <span>
                {record.isDemo ? "示例演示" : "本地文件"} · 已读至第{" "}
                {record.page + 1} 页 / 共 {record.total} 页
              </span>
            </button>
            <button
              className={`icon-button ${record.favorite ? "is-favorite" : ""}`}
              aria-label={
                record.favorite
                  ? `取消收藏 ${record.title}`
                  : `收藏 ${record.title}`
              }
              onClick={() => onToggleFavorite(record.id)}
            >
              <Bookmark
                size={19}
                fill={record.favorite ? "currentColor" : "none"}
              />
            </button>
            <button
              className="icon-button"
              aria-label={`打开 ${record.title}`}
              onClick={() => onOpen(record)}
            >
              <ArrowUpRight size={21} />
            </button>
          </div>
        ))}
        {!visible.length && (
          <div className="library-empty">
            <Bookmark size={34} strokeWidth={1.3} />
            <h2>
              {kind === "favorites"
                ? "把喜欢的演示留在这里"
                : "你的阅读旅程，从这里开始"}
            </h2>
            <p>
              {kind === "favorites"
                ? "阅读时点击收藏图标，下次就能更快找到。"
                : "打开一份 PPTX，享受专注的阅读时光。"}
            </p>
            <button className="secondary-button" onClick={onImport}>
              打开 PPTX 文件
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
