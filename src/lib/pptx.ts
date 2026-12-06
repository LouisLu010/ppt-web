import JSZip from "jszip";
import DOMPurify from "dompurify";
import { init } from "pptx-preview";
import { getInstanceByDom } from "echarts";
import type { Presentation, Slide } from "../types";
import { fileIdentity, validateFile } from "./reader";

const PRESENTATION_NS =
  "http://schemas.openxmlformats.org/presentationml/2006/main";
const DRAWING_NS = "http://schemas.openxmlformats.org/drawingml/2006/main";
const RELATIONSHIP_NS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const CHART_NS = "http://schemas.openxmlformats.org/drawingml/2006/chart";

function parseXml(xml: string): Document {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror"))
    throw new Error("演示文档结构损坏，请重新导出 PPTX 后再试。");
  return document;
}

function resolvePart(base: string, target: string): string {
  const url = new URL(target, `https://pptx.local/${base}`);
  if (url.origin !== "https://pptx.local")
    throw new Error("文件包含无法读取的外部幻灯片。");
  return decodeURIComponent(url.pathname.slice(1));
}

function getText(xml: string): string {
  const document = parseXml(xml);
  return [...document.getElementsByTagNameNS(DRAWING_NS, "p")]
    .map((paragraph) =>
      [...paragraph.getElementsByTagNameNS(DRAWING_NS, "t")]
        .map((run) => run.textContent || "")
        .join(""),
    )
    .filter(Boolean)
    .join("\n");
}

async function preparePreview(
  zip: JSZip,
  original: ArrayBuffer,
): Promise<ArrayBuffer> {
  let changed = false;
  const contentTypesXml = await zip
    .file("[Content_Types].xml")
    ?.async("string");
  if (contentTypesXml) {
    const contentTypes = parseXml(contentTypesXml);
    const missingParts = [
      ...contentTypes.getElementsByTagName("Override"),
    ].filter(
      (part) =>
        !zip.file((part.getAttribute("PartName") || "").replace(/^\//, "")),
    );
    if (missingParts.length) {
      missingParts.forEach((part) => part.remove());
      zip.file(
        "[Content_Types].xml",
        new XMLSerializer().serializeToString(contentTypes),
      );
      changed = true;
    }
  }

  // 部分 PPTX 把单层分类写为多层分类，转换为等价结构以兼容预览库。
  for (const file of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) {
    const chart = parseXml(await file.async("string"));
    let chartChanged = false;
    for (const reference of [
      ...chart.getElementsByTagNameNS(CHART_NS, "multiLvlStrRef"),
    ]) {
      const levels = reference.getElementsByTagNameNS(CHART_NS, "lvl");
      if (levels.length !== 1) continue;
      const replacement = chart.createElementNS(CHART_NS, "c:strRef");
      const formula = reference.getElementsByTagNameNS(CHART_NS, "f")[0];
      if (formula) replacement.append(formula.cloneNode(true));
      const cache = chart.createElementNS(CHART_NS, "c:strCache");
      const points = [...levels[0].getElementsByTagNameNS(CHART_NS, "pt")];
      const count = chart.createElementNS(CHART_NS, "c:ptCount");
      count.setAttribute("val", String(points.length));
      cache.append(count, ...points.map((point) => point.cloneNode(true)));
      replacement.append(cache);
      reference.replaceWith(replacement);
      chartChanged = true;
    }
    if (chartChanged) {
      zip.file(file.name, new XMLSerializer().serializeToString(chart));
      changed = true;
    }
  }
  return changed ? zip.generateAsync({ type: "arraybuffer" }) : original;
}

async function getNotes(zip: JSZip, slidePath: string): Promise<string> {
  const relationPath = slidePath.replace(/([^/]+)$/, "_rels/$1.rels");
  const relations = await zip.file(relationPath)?.async("string");
  if (!relations) return "";
  const notesRelation = [
    ...parseXml(relations).getElementsByTagName("Relationship"),
  ].find(
    (relation) =>
      relation.getAttribute("Type")?.endsWith("/notesSlide") &&
      relation.getAttribute("TargetMode") !== "External",
  );
  const target = notesRelation?.getAttribute("Target");
  if (!target) return "";
  const notesXml = await zip
    .file(resolvePart(slidePath, target))
    ?.async("string");
  if (!notesXml) return "";
  const notes = parseXml(notesXml);
  const shapes = [...notes.getElementsByTagNameNS(PRESENTATION_NS, "sp")];
  return shapes
    .filter((shape) => {
      const type = shape
        .getElementsByTagNameNS(PRESENTATION_NS, "ph")[0]
        ?.getAttribute("type");
      return !type || type === "body";
    })
    .map((shape) =>
      [...shape.getElementsByTagNameNS(DRAWING_NS, "t")]
        .map((run) => run.textContent || "")
        .join("\n"),
    )
    .join("\n")
    .trim();
}

export async function importPresentation(
  file: File,
  onProgress: (progress: number) => void,
): Promise<Presentation> {
  const error = validateFile(file);
  if (error) throw new Error(error);
  const buffer = await file.arrayBuffer();
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error("无法读取这个文件，请确认它是有效且未加密的 PPTX 文件。");
  }
  const presentationXml = await zip
    .file("ppt/presentation.xml")
    ?.async("string");
  const relationshipsXml = await zip
    .file("ppt/_rels/presentation.xml.rels")
    ?.async("string");
  if (!presentationXml || !relationshipsXml)
    throw new Error("文件缺少演示内容，请重新导出 PPTX 后再试。");
  const presentation = parseXml(presentationXml);
  const relations = new Map(
    [...parseXml(relationshipsXml).getElementsByTagName("Relationship")]
      .filter((relation) => relation.getAttribute("TargetMode") !== "External")
      .map((relation) => [
        relation.getAttribute("Id"),
        relation.getAttribute("Target") || "",
      ]),
  );
  const slidePaths = [
    ...presentation.getElementsByTagNameNS(PRESENTATION_NS, "sldId"),
  ].map((slide) => {
    const target = relations.get(slide.getAttributeNS(RELATIONSHIP_NS, "id"));
    if (!target) throw new Error("无法找到幻灯片内容，请重新导出文件后重试。");
    return resolvePart("ppt/presentation.xml", target);
  });
  if (!slidePaths.length) throw new Error("这份演示没有可阅读的幻灯片。");
  if (slidePaths.length > 200)
    throw new Error("这份演示超过 200 页，请拆分后再打开。");
  const size = presentation.getElementsByTagNameNS(PRESENTATION_NS, "sldSz")[0];
  const sourceWidth = Number(size?.getAttribute("cx"));
  const sourceHeight = Number(size?.getAttribute("cy"));
  if (
    sourceWidth <= 0 ||
    sourceHeight <= 0 ||
    !Number.isFinite(sourceWidth / sourceHeight)
  ) {
    throw new Error("无法识别幻灯片的页面尺寸。");
  }
  const width = 1280;
  const height = Math.round((width * sourceHeight) / sourceWidth);
  if (height < 100 || height > 5000)
    throw new Error("这份演示的页面尺寸暂不支持。");
  onProgress(12);

  // 部分导出工具会留下未使用母版的声明，预览副本只保留实际存在的部件。
  // 原始文件仍保留，用于下载和阅读记录标识。
  const previewBuffer = await preparePreview(zip, buffer);

  const host = document.createElement("div");
  host.className = "pptx-import-host";
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px;pointer-events:none;`;
  document.body.append(host);
  let previewer: ReturnType<typeof init> | undefined;
  try {
    previewer = init(host, { width, height, mode: "slide" });
    const parsed = await previewer.load(previewBuffer);
    const slides: Slide[] = [];
    for (const [index, path] of slidePaths.entries()) {
      const sourceIndex = parsed.slides.findIndex(
        (slide) => slide.name === path,
      );
      if (sourceIndex < 0)
        throw new Error(`第 ${index + 1} 页读取失败，请重新导出 PPTX 后重试。`);
      previewer.renderSingleSlide(sourceIndex);
      // 图表延迟绘制，等待两帧后再保存完整页面。
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const original = host.querySelector<HTMLElement>(
        ".pptx-preview-slide-wrapper",
      );
      if (!original) throw new Error(`第 ${index + 1} 页渲染失败。`);
      // 静态阅读保留图表的最终状态，避免截取到入场动画的空白帧。
      original
        .querySelectorAll<HTMLElement>("[_echarts_instance_]")
        .forEach((element) => {
          const chart = getInstanceByDom(element);
          chart?.setOption({ animation: false });
          chart?.getZr().flush();
        });
      const clone = original.cloneNode(true) as HTMLElement;
      const originalCanvases = original.querySelectorAll("canvas");
      clone.querySelectorAll("canvas").forEach((canvas, canvasIndex) => {
        const image = document.createElement("img");
        image.src = originalCanvases[canvasIndex].toDataURL("image/png");
        image.style.cssText = canvas.style.cssText;
        image.width = canvas.width;
        image.height = canvas.height;
        canvas.replaceWith(image);
      });
      clone.style.top = "0";
      clone.style.margin = "0";
      const slideXml = await zip.file(path)?.async("string");
      const text = slideXml ? getText(slideXml) : "";
      const title =
        text.split("\n")[0]?.trim().slice(0, 90) || `幻灯片 ${index + 1}`;
      const html = DOMPurify.sanitize(clone.outerHTML, {
        FORBID_TAGS: [
          "script",
          "iframe",
          "object",
          "embed",
          "form",
          "input",
          "button",
          "video",
          "audio",
        ],
        FORBID_ATTR: ["href", "xlink:href", "autofocus", "contenteditable"],
      });
      slides.push({
        id: `imported-${index}`,
        title,
        text,
        notes: await getNotes(zip, path),
        html,
      });
      onProgress(Math.round(15 + ((index + 1) / slidePaths.length) * 85));
    }
    return {
      id: fileIdentity(file),
      title: file.name.replace(/\.pptx$/i, ""),
      filename: file.name,
      size: file.size,
      width,
      height,
      slides,
      file,
      isDemo: false,
    };
  } finally {
    previewer?.destroy();
    host.remove();
  }
}
