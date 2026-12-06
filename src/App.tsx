import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Download,
  FolderOpen,
  HelpCircle,
  Upload,
  X,
} from "lucide-react";
import { Reader } from "./components/Reader";
import { ImportDialog } from "./components/ImportDialog";
import { Library } from "./components/Library";
import { Dialog } from "./components/Dialog";
import { usePresentation } from "./hooks/usePresentation";
import type { ReadingRecord } from "./types";

export default function App() {
  const reader = usePresentation();
  const [section, setSection] = useState<"reader" | "favorites" | "recent">(
    "reader",
  );
  const [importOpen, setImportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [expectedFile, setExpectedFile] = useState<string>();
  const [toast, setToast] = useState("");
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const favorite =
    reader.records.find((record) => record.id === reader.presentation.id)
      ?.favorite || false;
  const notify = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function openImport(filename?: string) {
    reader.setImportError("");
    setExpectedFile(filename);
    setImportOpen(true);
  }

  async function importFile(file: File) {
    if (await reader.importFile(file)) {
      setImportOpen(false);
      setSection("reader");
      notify("演示已打开，可以开始阅读了");
    }
  }

  function openRecord(record: ReadingRecord) {
    if (reader.openRecord(record)) setSection("reader");
    else openImport(record.filename);
  }

  function download() {
    const link = document.createElement("a");
    const file = reader.presentation.file;
    const url = file
      ? URL.createObjectURL(file)
      : `${import.meta.env.BASE_URL}demo.pptx`;
    link.href = url;
    link.download = reader.presentation.filename;
    link.click();
    if (file) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div
      className="app-shell"
      onDragEnter={(event) => {
        if (event.dataTransfer.types.includes("Files") && !importOpen) {
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        dragDepth.current = 0;
        if (importOpen) return;
        const file = event.dataTransfer.files[0];
        if (file) {
          openImport();
          void importFile(file);
        }
      }}
    >
      <header className="app-header">
        <button
          className="brand"
          aria-label="映页 Folio 首页"
          onClick={() => setSection("reader")}
        >
          <span className="brand-icon">
            <BookOpen size={23} strokeWidth={1.7} />
          </span>
          <span className="brand-name">
            映页 <span>Folio</span>
          </span>
        </button>
        <nav className="primary-nav" aria-label="主导航">
          <button
            className={section === "reader" ? "active" : ""}
            aria-current={section === "reader" ? "page" : undefined}
            onClick={() => setSection("reader")}
          >
            阅读空间
          </button>
          <button
            className={section === "recent" ? "active" : ""}
            aria-current={section === "recent" ? "page" : undefined}
            onClick={() => setSection("recent")}
          >
            最近阅读
          </button>
          <button
            className={section === "favorites" ? "active" : ""}
            aria-current={section === "favorites" ? "page" : undefined}
            onClick={() => setSection("favorites")}
          >
            我的收藏
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button help-button"
            aria-label="使用帮助"
            title="使用帮助"
            onClick={() => setHelpOpen(true)}
          >
            <HelpCircle size={19} />
          </button>
          <button
            className="download-button"
            onClick={download}
            title="下载原始文件"
          >
            <Download size={16} />
            <span>下载</span>
          </button>
          <button
            className="primary-button open-button"
            onClick={() => openImport()}
          >
            <FolderOpen size={17} />
            <span>打开演示</span>
          </button>
        </div>
      </header>

      {section === "reader" ? (
        <Reader
          key={reader.presentation.id}
          presentation={reader.presentation}
          page={reader.page}
          favorite={favorite}
          storageAvailable={reader.storageAvailable}
          onPage={reader.selectPage}
          onStep={reader.stepPage}
          onFavorite={() => {
            reader.toggleFavorite(reader.presentation.id);
            notify(favorite ? "已取消收藏" : "已加入我的收藏");
          }}
          onNotify={notify}
          modalOpen={importOpen || helpOpen}
        />
      ) : (
        <Library
          kind={section}
          records={reader.records}
          onOpen={openRecord}
          onToggleFavorite={reader.toggleFavorite}
          onImport={() => openImport()}
        />
      )}

      {importOpen && (
        <ImportDialog
          importing={reader.importing}
          progress={reader.progress}
          error={reader.importError}
          expectedFile={expectedFile}
          onImport={(file) => void importFile(file)}
          onClose={() => setImportOpen(false)}
        />
      )}
      {helpOpen && (
        <Dialog title="欢迎来到映页 Folio" onClose={() => setHelpOpen(false)}>
          <p className="dialog-description">一处安静的演示阅读空间。</p>
          <div className="help-content">
            <div>
              <span>01</span>
              <div>
                <h3>打开你的演示</h3>
                <p>
                  点击「打开演示」，或将 PPTX
                  文件拖入网页。文件在当前浏览器本地处理。
                </p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>按照自己的节奏阅读</h3>
                <p>
                  通过缩略图、大纲或方向键翻页。切换连续阅读，可以像读文章一样浏览整份演示。
                </p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>让想法自在呈现</h3>
                <p>
                  点击「开始演示」或按 F 进入全屏。自动播放支持自定义翻页间隔。
                </p>
              </div>
            </div>
          </div>
          <div className="help-note">
            支持 PPTX 文本、图片与常见排版。动画、音视频和复杂图表的呈现可能与
            PowerPoint 有差异。刷新后可重新选择原文件，恢复阅读进度。
          </div>
        </Dialog>
      )}
      {dragging && (
        <div className="drop-overlay">
          <Upload size={40} strokeWidth={1.5} />
          <h2>松开，开始阅读</h2>
          <p>将 PPTX 文件放到这里</p>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          <span>{toast}</span>
          <button
            className="icon-button"
            aria-label="关闭提示"
            onClick={() => setToast("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
