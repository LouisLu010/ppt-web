import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";

test("reads, searches, navigates, bookmarks, and resumes the demo", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await expect(page).toHaveTitle("映页 Folio · PPT 阅读空间");
  await expect(
    page.getByRole("heading", { name: "自然共生 · 空间设计提案", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "3",
  );
  await page.getByRole("textbox", { name: "搜索演示内容" }).fill("原木");
  await expect(page.locator(".slide-item")).toHaveCount(1);
  await page.getByRole("button", { name: "第 4 页，触摸自然的温度" }).click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "4",
  );
  await page.getByRole("button", { name: "清除搜索" }).click();
  await expect(page.locator(".slide-item")).toHaveCount(8);
  await page.getByRole("button", { name: "收藏演示", exact: true }).click();
  await page.getByRole("button", { name: "我的收藏", exact: true }).click();
  await expect(page.locator(".library-row")).toHaveCount(1);
  await page
    .getByRole("button", { name: "打开 自然共生 · 空间设计提案", exact: true })
    .click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "4",
  );
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "4",
  );
  await expect(
    page.getByRole("button", { name: "取消收藏演示" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "讲者备注", exact: true }).click();
  await expect(page.locator(".speaker-notes")).toContainText("低饱和");
  expect(errors).toEqual([]);
});

test("plays automatically, stops at the last page, and supports presentation mode", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("combobox", { name: "自动播放间隔" }).selectOption("3");
  await page.getByRole("button", { name: "自动播放", exact: true }).click();
  await page.clock.fastForward(3100);
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
  await page.getByRole("button", { name: "暂停自动播放" }).click();
  await page.clock.fastForward(10000);
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
  await page.getByRole("spinbutton", { name: "跳转页码" }).fill("7");
  await page.getByRole("spinbutton", { name: "跳转页码" }).press("Enter");
  await page.getByRole("button", { name: "自动播放", exact: true }).click();
  await page.clock.fastForward(3100);
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "8",
  );
  await page.clock.fastForward(3100);
  await expect(
    page.getByRole("button", { name: "自动播放", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "开始演示" }).click();
  await expect(page.locator(".reader")).toHaveClass(/is-presenting/);
  await page.getByRole("button", { name: "退出演示" }).click();
  await expect(page.locator(".reader")).not.toHaveClass(/is-presenting/);
});

test("offers continuous reading, overview, outline and zoom", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "大纲" }).click();
  await expect(page.locator(".outline-list .slide-item")).toHaveCount(8);
  await page.getByRole("button", { name: "连续阅读", exact: true }).click();
  await expect(page.locator(".reading-stream article")).toHaveCount(8);
  await page.getByRole("button", { name: "第 5 页，让日常，有处安放" }).click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "5",
  );
  await page.getByRole("button", { name: "幻灯片", exact: true }).click();
  await page.getByRole("button", { name: "页面总览", exact: true }).click();
  await page.locator(".overview-grid button").nth(1).click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
  await page.getByRole("button", { name: "放大", exact: true }).click();
  await expect(page.locator(".zoom-label")).toHaveText("110%");
  await page.getByRole("button", { name: "适应窗口", exact: true }).click();
  await expect(page.locator(".zoom-label")).toHaveText("100%");
});

test("imports a real PPTX and retains images, text, original file, and notes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "打开演示", exact: true }).click();
  await page
    .getByTestId("file-input")
    .setInputFiles(resolve("public/demo.pptx"));
  await expect(
    page.getByRole("heading", { name: "demo", exact: true }),
  ).toBeVisible({ timeout: 60000 });
  await expect(page.locator(".slide-item")).toHaveCount(8);
  await expect(page.locator(".stage .imported-content")).toBeVisible();
  await expect(page.locator(".stage .imported-content")).toContainText(
    "自然发生",
  );
  await expect(page.locator(".stage .imported-content img")).toHaveCount(1);
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await expect(page.locator(".stage .imported-content")).toContainText(
    "这次设计",
  );
  await page.getByRole("button", { name: "讲者备注", exact: true }).click();
  await expect(page.locator(".speaker-notes")).toContainText("四个部分");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "下载", exact: true }).click();
  expect((await downloadPromise).suggestedFilename()).toBe("demo.pptx");
  expect(errors).toEqual([]);
});

test("reports invalid files and recovers with a valid import", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "打开演示", exact: true }).click();
  await page.getByTestId("file-input").setInputFiles({
    name: "old.ppt",
    mimeType: "application/vnd.ms-powerpoint",
    buffer: Buffer.from("old"),
  });
  await expect(page.getByRole("alert")).toContainText("另存为");
  await page.getByTestId("file-input").setInputFiles({
    name: "broken.pptx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("broken"),
  });
  await expect(page.getByRole("alert")).toContainText("有效且未加密");
  await page
    .getByTestId("file-input")
    .setInputFiles(resolve("public/demo.pptx"));
  await expect(
    page.getByRole("heading", { name: "demo", exact: true }),
  ).toBeVisible({ timeout: 60000 });
});

test("mobile reader fits the screen and supports drawer navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".stage")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "显示页面导航" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "显示页面导航" }).click();
  await page.getByRole("button", { name: "第 2 页，关于这次设计" }).click();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
  await expect(page.locator(".sidebar")).not.toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const slide = await page.locator(".stage .slide-frame").boundingBox();
  expect(slide?.width).toBeGreaterThan(280);
});

test("uses the actual slide order and resumes a reselected local file", async ({
  page,
}) => {
  const zip = await JSZip.loadAsync(
    await readFile(resolve("public/demo.pptx")),
  );
  const presentation = await zip.file("ppt/presentation.xml")!.async("string");
  zip.file(
    "ppt/presentation.xml",
    presentation.replace(
      /<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/,
      (_, ids: string) =>
        `<p:sldIdLst>${ids
          .match(/<p:sldId\b[^>]*\/>/g)!
          .reverse()
          .join("")}</p:sldIdLst>`,
    ),
  );
  const file = {
    name: "reordered.pptx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    buffer: await zip.generateAsync({ type: "nodebuffer" }),
  };
  await page.goto("/");
  await page.getByRole("button", { name: "打开演示", exact: true }).click();
  await page.getByTestId("file-input").setInputFiles(file);
  await expect(
    page.getByRole("heading", { name: "reordered", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".stage .imported-content")).toContainText(
    "过成喜欢的样子",
  );
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await expect(page.locator(".stage .imported-content")).toContainText(
    "从想象",
  );
  await page.getByRole("button", { name: "收藏演示", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "我的收藏", exact: true }).click();
  await page
    .getByRole("button", { name: "打开 reordered", exact: true })
    .click();
  await expect(page.locator("dialog")).toContainText("重新选择");
  // 浏览器重新选择同一个物理文件时 lastModified 保持一致，使用文件路径验证恢复。
  await page.getByRole("button", { name: "关闭窗口", exact: true }).click();
  await page
    .getByRole("button", { name: "打开演示", exact: true })
    .first()
    .click();
  await page
    .getByTestId("file-input")
    .setInputFiles(resolve("public/demo.pptx"));
  await expect(
    page.getByRole("heading", { name: "demo", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "打开演示", exact: true }).click();
  await page
    .getByTestId("file-input")
    .setInputFiles(resolve("public/demo.pptx"));
  await expect(
    page.getByRole("heading", { name: "demo", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue(
    "2",
  );
});

test("accepts dragging a PPTX into the reading space", async ({ page }) => {
  const bytes = [...(await readFile(resolve("public/demo.pptx")))];
  await page.goto("/");
  const transfer = await page.evaluateHandle((content) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(content)], "dropped.pptx"));
    return transfer;
  }, bytes);
  await page
    .locator(".app-shell")
    .dispatchEvent("dragenter", { dataTransfer: transfer });
  await expect(page.locator(".drop-overlay")).toBeVisible();
  await page
    .locator(".app-shell")
    .dispatchEvent("drop", { dataTransfer: transfer });
  await expect(
    page.getByRole("heading", { name: "dropped", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".drop-overlay")).not.toBeVisible();
});

test("preserves portrait dimensions and renders a chart completely", async ({
  page,
}) => {
  const deck = new PptxGenJS();
  deck.defineLayout({ name: "PORTRAIT", width: 7.5, height: 10 });
  deck.layout = "PORTRAIT";
  const slide = deck.addSlide();
  slide.background = { color: "FFFFFF" };
  slide.addText("Quarterly overview", {
    x: 0.5,
    y: 0.5,
    w: 6.5,
    h: 0.6,
    fontSize: 24,
  });
  slide.addChart(
    deck.ChartType.bar,
    [{ name: "Sales", labels: ["Q1", "Q2", "Q3"], values: [10, 20, 30] }],
    {
      x: 0.5,
      y: 2,
      w: 6.5,
      h: 5,
      showTitle: false,
      showLegend: false,
      chartColors: ["596B4E"],
      showValue: true,
    },
  );
  const buffer = Buffer.from(
    (await deck.write({ outputType: "arraybuffer" })) as ArrayBuffer,
  );
  await page.goto("/");
  await page.getByRole("button", { name: "打开演示", exact: true }).click();
  await page
    .getByTestId("file-input")
    .setInputFiles({
      name: "chart.pptx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      buffer,
    });
  await expect(
    page.getByRole("heading", { name: "chart", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".stage .imported-content")).toContainText(
    "Quarterly overview",
  );
  await expect(page.locator(".stage .imported-content")).toContainText("Q3");
  await expect(page.locator(".stage .imported-content")).toContainText("30");
  const frame = await page.locator(".stage .slide-frame").boundingBox();
  expect(frame!.width / frame!.height).toBeCloseTo(0.75, 2);
  await page.screenshot({ path: "/tmp/folio-chart.png" });
});
