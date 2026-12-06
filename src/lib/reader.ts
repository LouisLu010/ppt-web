export function clampPage(page: number, total: number): number {
  if (!Number.isFinite(page) || total < 1) return 0;
  return Math.min(Math.max(Math.trunc(page), 0), total - 1);
}

export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateFile(file: Pick<File, "name" | "size">): string | null {
  if (/\.ppt$/i.test(file.name))
    return "请先将 .ppt 文件另存为 .pptx 格式，再打开。";
  if (!/\.pptx$/i.test(file.name)) return "请选择一个 .pptx 格式的演示文件。";
  if (file.size === 0) return "这个文件是空的，请选择有效的 PPTX 文件。";
  if (file.size > 50 * 1024 * 1024)
    return "文件超过 50 MB，请压缩其中的图片或拆分演示后重试。";
  return null;
}

export function matchesSearch(
  title: string,
  text: string,
  query: string,
): boolean {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const content = `${title} ${text}`.toLocaleLowerCase();
  return words.every((word) => content.includes(word));
}

export function fileIdentity(
  file: Pick<File, "name" | "size" | "lastModified">,
): string {
  return `file:${file.name}:${file.size}:${file.lastModified}`;
}
