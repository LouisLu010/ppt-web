import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { init } from "pptx-preview";
import { getInstanceByDom } from "echarts";
import { importPresentation } from "./pptx";

vi.mock("pptx-preview", () => ({ init: vi.fn() }));
vi.mock("echarts", () => ({ getInstanceByDom: vi.fn() }));

const namespaces =
  'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const destroy = vi.fn();
const render = vi.fn();
const load = vi.fn();

function presentationXml(order = [2, 1], width = "1200", height = "900") {
  return `<p:presentation ${namespaces}><p:sldIdLst>${order.map((index) => `<p:sldId id="${index}" r:id="rId${index}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${width}" cy="${height}"/></p:presentation>`;
}

function archive() {
  const zip = new JSZip();
  zip.file("ppt/presentation.xml", presentationXml());
  zip.file(
    "ppt/_rels/presentation.xml.rels",
    '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>',
  );
  zip.file(
    "ppt/slides/slide1.xml",
    `<p:sld ${namespaces}><a:p><a:t>First</a:t><a:t/></a:p></p:sld>`,
  );
  zip.file(
    "ppt/slides/slide2.xml",
    `<p:sld ${namespaces}><a:p><a:t>Second</a:t></a:p><a:p><a:t>Body</a:t></a:p></p:sld>`,
  );
  zip.file(
    "ppt/slides/_rels/slide2.xml.rels",
    '<Relationships><Relationship Type="relationships/image" Target="image.png"/><Relationship Type="relationships/notesSlide" Target="../notesSlides/notesSlide2.xml"/></Relationships>',
  );
  zip.file(
    "ppt/notesSlides/notesSlide2.xml",
    `<p:notes ${namespaces}><p:sp><p:ph type="sldNum"/><a:t>99</a:t></p:sp><p:sp><p:ph type="body"/><a:t>Speaker notes</a:t></p:sp><p:sp><a:t>Extra notes</a:t><a:t/></p:sp></p:notes>`,
  );
  return zip;
}

async function fileFrom(zip: JSZip): Promise<File> {
  const buffer = await zip.generateAsync({ type: "arraybuffer" });
  const file = new File([buffer], "test.pptx", { lastModified: 123 });
  Object.defineProperty(file, "arrayBuffer", { value: async () => buffer });
  return file;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  load.mockResolvedValue({
    slides: [
      { name: "ppt/slides/slide1.xml" },
      { name: "ppt/slides/slide2.xml" },
    ],
  });
  vi.mocked(init).mockImplementation((host) => {
    render.mockImplementation((index: number) => {
      host.innerHTML = `<div class="pptx-preview-slide-wrapper"><p>Page ${index}</p><img src="data:image/png;base64,AA==" onerror="alert(1)"/><script>alert(1)</script><a href="javascript:alert(1)">Link</a></div>`;
    });
    return {
      load,
      renderSingleSlide: render,
      destroy,
    } as unknown as ReturnType<typeof init>;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("PPTX import", () => {
  it("preserves labels when a single-level chart uses a multi-level reference", async () => {
    const zip = archive();
    const ns =
      'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"';
    zip.file(
      "ppt/charts/chart1.xml",
      `<c:chartSpace ${ns}><c:cat><c:multiLvlStrRef><c:f>Sheet1!A1:A2</c:f><c:multiLvlStrCache><c:lvl><c:pt idx="0"><c:v>Q1</c:v></c:pt><c:pt idx="1"><c:v>Q2</c:v></c:pt></c:lvl></c:multiLvlStrCache></c:multiLvlStrRef></c:cat></c:chartSpace>`,
    );
    zip.file(
      "ppt/charts/chart2.xml",
      `<c:chartSpace ${ns}><c:multiLvlStrRef><c:multiLvlStrCache><c:lvl/><c:lvl/></c:multiLvlStrCache></c:multiLvlStrRef></c:chartSpace>`,
    );
    zip.file(
      "ppt/charts/chart3.xml",
      `<c:chartSpace ${ns}><c:multiLvlStrRef><c:multiLvlStrCache><c:lvl><c:pt idx="0"><c:v>A</c:v></c:pt></c:lvl></c:multiLvlStrCache></c:multiLvlStrRef></c:chartSpace>`,
    );
    await importPresentation(await fileFrom(zip), vi.fn());
    const preview = await JSZip.loadAsync(load.mock.calls[0][0]);
    const chart = await preview.file("ppt/charts/chart1.xml")!.async("string");
    expect(chart).toContain("c:strRef");
    expect(chart).not.toContain("multiLvl");
    expect(chart).toContain("Q1");
    expect(chart).toContain("Q2");
    expect(
      await preview.file("ppt/charts/chart2.xml")!.async("string"),
    ).toContain("multiLvlStrRef");
  });
  it("renders the final chart frame before saving static content", async () => {
    const setOption = vi.fn();
    const flush = vi.fn();
    vi.mocked(getInstanceByDom).mockReturnValue({
      setOption,
      getZr: () => ({ flush }),
    } as unknown as ReturnType<typeof getInstanceByDom>);
    vi.mocked(init).mockImplementation(
      (host) =>
        ({
          load,
          destroy,
          renderSingleSlide: () => {
            host.innerHTML =
              '<div class="pptx-preview-slide-wrapper"><div _echarts_instance_="1"><svg><text>Chart</text></svg></div></div>';
          },
        }) as unknown as ReturnType<typeof init>,
    );
    await importPresentation(await fileFrom(archive()), vi.fn());
    expect(setOption).toHaveBeenCalledWith({ animation: false });
    expect(flush).toHaveBeenCalledTimes(2);
  });
  it("preserves the presentation order, aspect ratio, text and speaker notes", async () => {
    const file = await fileFrom(archive());
    const progress = vi.fn();
    const result = await importPresentation(file, progress);
    expect(result.slides.map((slide) => slide.title)).toEqual([
      "Second",
      "First",
    ]);
    expect(render.mock.calls.map(([index]) => index)).toEqual([1, 0]);
    expect(result.slides[0].text).toBe("Second\nBody");
    expect(result.slides[0].notes).toBe("Speaker notes\nExtra notes");
    expect(result.slides[1].notes).toBe("");
    expect(result.width / result.height).toBeCloseTo(4 / 3);
    expect(result.file).toBe(file);
    expect(result.isDemo).toBe(false);
    expect(progress).toHaveBeenLastCalledWith(100);
    expect(result.slides[0].html).not.toMatch(/<script|onerror|javascript:/);
    expect(destroy).toHaveBeenCalledOnce();
    expect(document.querySelector(".pptx-import-host")).toBeNull();
  });

  it("removes dangling content-type declarations only from the preview copy", async () => {
    const zip = archive();
    zip.file(
      "[Content_Types].xml",
      '<Types><Override PartName="/ppt/slides/slide1.xml"/><Override PartName="/ppt/slideMasters/missing.xml"/></Types>',
    );
    const file = await fileFrom(zip);
    await importPresentation(file, vi.fn());
    const preview = await JSZip.loadAsync(load.mock.calls[0][0]);
    expect(
      await preview.file("[Content_Types].xml")?.async("string"),
    ).not.toContain("missing.xml");
    const original = await JSZip.loadAsync(await file.arrayBuffer());
    expect(
      await original.file("[Content_Types].xml")?.async("string"),
    ).toContain("missing.xml");
  });

  it("preserves valid content-type declarations and handles blank slides", async () => {
    const zip = archive();
    zip.file(
      "[Content_Types].xml",
      '<Types><Override PartName="/ppt/slides/slide1.xml"/></Types>',
    );
    zip.file(
      "ppt/slides/slide1.xml",
      `<p:sld ${namespaces}><a:p><a:t/></a:p></p:sld>`,
    );
    zip.file("ppt/slides/_rels/slide2.xml.rels", "<Relationships/>");
    const result = await importPresentation(await fileFrom(zip), vi.fn());
    expect(result.slides[1].title).toBe("幻灯片 2");
    expect(result.slides[0].notes).toBe("");
  });

  it("tolerates missing optional slide text or notes", async () => {
    const zip = archive();
    zip.remove("ppt/notesSlides/notesSlide2.xml");
    zip.remove("ppt/slides/slide1.xml");
    const result = await importPresentation(await fileFrom(zip), vi.fn());
    expect(result.slides[0].notes).toBe("");
    expect(result.slides[1].text).toBe("");
  });

  it("captures a rendered chart canvas before cleaning up the renderer", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,Y2hhcnQ=",
    );
    vi.mocked(init).mockImplementation(
      (host) =>
        ({
          load,
          destroy,
          renderSingleSlide: () => {
            host.innerHTML =
              '<div class="pptx-preview-slide-wrapper"><canvas width="400" height="200"/></div>';
          },
        }) as unknown as ReturnType<typeof init>,
    );
    const result = await importPresentation(await fileFrom(archive()), vi.fn());
    expect(result.slides[0].html).toContain("data:image/png;base64,Y2hhcnQ=");
    expect(result.slides[0].html).not.toContain("<canvas");
  });

  it("rejects invalid file types and corrupt archives", async () => {
    await expect(
      importPresentation(new File(["data"], "test.ppt"), vi.fn()),
    ).rejects.toThrow("另存为");
    const file = new File(["invalid"], "test.pptx");
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => new ArrayBuffer(4),
    });
    await expect(importPresentation(file, vi.fn())).rejects.toThrow(
      "有效且未加密",
    );
  });

  it.each(["ppt/presentation.xml", "ppt/_rels/presentation.xml.rels"])(
    "rejects missing required part %s",
    async (path) => {
      const zip = archive();
      zip.remove(path);
      await expect(
        importPresentation(await fileFrom(zip), vi.fn()),
      ).rejects.toThrow("缺少演示内容");
    },
  );

  it("rejects malformed XML", async () => {
    const zip = archive();
    zip.file("ppt/presentation.xml", "<invalid");
    await expect(
      importPresentation(await fileFrom(zip), vi.fn()),
    ).rejects.toThrow("结构损坏");
  });

  it.each([
    ["<Relationships/>", "无法找到"],
    [
      '<Relationships><Relationship Id="rId2" TargetMode="External" Target="https://external.test/slides.xml"/></Relationships>',
      "无法找到",
    ],
    [
      '<Relationships><Relationship Id="rId2" Target="https://external.test/slides.xml"/></Relationships>',
      "外部幻灯片",
    ],
    ['<Relationships><Relationship Id="rId2"/></Relationships>', "无法找到"],
  ])(
    "rejects missing or external slide relationships",
    async (xml, message) => {
      const zip = archive();
      zip.file("ppt/_rels/presentation.xml.rels", xml);
      await expect(
        importPresentation(await fileFrom(zip), vi.fn()),
      ).rejects.toThrow(message);
    },
  );

  it.each([
    [[], "没有可阅读"],
    [Array(201).fill(1), "超过 200 页"],
  ])(
    "rejects empty or excessively long presentations",
    async (order, message) => {
      const zip = archive();
      zip.file("ppt/presentation.xml", presentationXml(order as number[]));
      await expect(
        importPresentation(await fileFrom(zip), vi.fn()),
      ).rejects.toThrow(message as string);
    },
  );

  it.each([
    ["0", "900"],
    ["1200", "0"],
    ["bad", "900"],
    ["10", "100000"],
    ["100000", "10"],
  ])("rejects invalid page dimensions %s × %s", async (width, height) => {
    const zip = archive();
    zip.file("ppt/presentation.xml", presentationXml([1], width, height));
    await expect(
      importPresentation(await fileFrom(zip), vi.fn()),
    ).rejects.toThrow("尺寸");
  });

  it("cleans up when the renderer fails to initialize", async () => {
    vi.mocked(init).mockImplementation(() => {
      throw new Error("Initialization failed");
    });
    await expect(
      importPresentation(await fileFrom(archive()), vi.fn()),
    ).rejects.toThrow("Initialization failed");
    expect(document.querySelector(".pptx-import-host")).toBeNull();
  });

  it("cleans up when the renderer cannot load or resolve a slide", async () => {
    load.mockRejectedValueOnce(new Error("Load failed"));
    await expect(
      importPresentation(await fileFrom(archive()), vi.fn()),
    ).rejects.toThrow("Load failed");
    load.mockResolvedValueOnce({ slides: [] });
    await expect(
      importPresentation(await fileFrom(archive()), vi.fn()),
    ).rejects.toThrow("读取失败");
    expect(destroy).toHaveBeenCalledTimes(2);
    expect(document.querySelector(".pptx-import-host")).toBeNull();
  });

  it("reports when a renderer produces no page", async () => {
    vi.mocked(init).mockReturnValue({
      load,
      destroy,
      renderSingleSlide: vi.fn(),
    } as unknown as ReturnType<typeof init>);
    await expect(
      importPresentation(await fileFrom(archive()), vi.fn()),
    ).rejects.toThrow("渲染失败");
    expect(document.querySelector(".pptx-import-host")).toBeNull();
  });
});
