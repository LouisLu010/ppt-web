import { useRef, useState } from "react";
import {
  AlertCircle,
  FileSliders,
  FolderOpen,
  LoaderCircle,
  LockKeyhole,
  Upload,
} from "lucide-react";
import { Dialog } from "./Dialog";

export function ImportDialog({
  importing,
  progress,
  error,
  expectedFile,
  onImport,
  onClose,
}: {
  importing: boolean;
  progress: number;
  error: string;
  expectedFile?: string;
  onImport: (file: File) => void;
  onClose: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <Dialog
      title="打开一份演示"
      onClose={() => {
        if (!importing) onClose();
      }}
    >
      <p className="dialog-description">
        {expectedFile
          ? `重新选择「${expectedFile}」，继续上次的阅读。`
          : "从一页开始，发现更多好想法。"}
      </p>
      <input
        ref={fileInput}
        data-testid="file-input"
        className="visually-hidden"
        type="file"
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        disabled={importing}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onImport(file);
          event.target.value = "";
        }}
      />
      <div
        className={`upload-zone ${dragging ? "dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!importing) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !importing) onImport(file);
        }}
      >
        {importing ? (
          <>
            <LoaderCircle className="loading-icon" size={34} />
            <h3>正在打开演示</h3>
            <p>
              {progress < 15
                ? "读取文件与页面信息…"
                : `正在呈现幻灯片… ${progress}%`}
            </p>
            <progress aria-label="导入进度" max={100} value={progress} />
          </>
        ) : (
          <>
            <div className="upload-file-icon">
              <FileSliders size={34} strokeWidth={1.3} />
              <span>
                <Upload size={12} />
              </span>
            </div>
            <h3>拖放 PPTX 文件到这里</h3>
            <p>支持 .pptx 格式，最大 50 MB / 200 页</p>
            <button
              className="primary-button"
              onClick={() => fileInput.current?.click()}
            >
              <FolderOpen size={17} />
              选择本地文件
            </button>
          </>
        )}
      </div>
      {error && (
        <div className="import-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}
      <div className="import-details">
        <LockKeyhole size={15} />
        <span>文件在当前浏览器中处理，保留在你的设备上。</span>
      </div>
      <p className="compatibility-note">
        阅读保留页面内容与排版。动画、音视频及部分复杂图表可能无法完整还原。旧版
        .ppt 请先另存为 .pptx。
      </p>
    </Dialog>
  );
}
