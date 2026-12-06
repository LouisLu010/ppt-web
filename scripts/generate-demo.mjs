import pptxgen from "pptxgenjs";
import JSZip from "jszip";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const pptx = new pptxgen();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "Folio";
pptx.subject = "Folio presentation reader demo";
pptx.title = "自然共生 · 空间设计提案";
pptx.company = "栖居设计 QIJU STUDIO";
pptx.lang = "zh-CN";
pptx.theme = {
  headFontFace: "PingFang SC",
  bodyFontFace: "PingFang SC",
  lang: "zh-CN",
};
const room = fileURLToPath(
  new URL("../public/images/living-room.jpg", import.meta.url),
);
const foreground = "3C4935";
const muted = "879377";

function text(
  slide,
  value,
  x,
  y,
  w,
  h,
  fontSize = 14,
  color = foreground,
  extra = {},
) {
  slide.addText(value, {
    x,
    y,
    w,
    h,
    fontSize,
    color,
    margin: 0,
    breakLine: false,
    valign: "mid",
    ...extra,
  });
}

function page(background = "F7F5EF") {
  const slide = pptx.addSlide();
  slide.background = { color: background };
  text(slide, "栖居设计", 0.65, 0.52, 2.3, 0.35, 16);
  text(slide, "QIJU STUDIO", 0.66, 0.91, 2.3, 0.2, 7, muted, {
    charSpacing: 3,
  });
  text(slide, "自然共生 · 空间设计提案", 0.65, 6.99, 5, 0.18, 7, muted);
  text(slide, "QIJU STUDIO / 2026", 10, 6.99, 2.7, 0.18, 7, muted, {
    align: "right",
  });
  return slide;
}

const cover = page();
cover.addImage({
  path: room,
  x: 6.4,
  y: 0,
  w: 6.933,
  h: 7.5,
  sizing: { type: "cover", w: 6.933, h: 7.5 },
});
text(cover, "2026 空间设计提案", 0.66, 2.08, 5, 0.3, 10, muted);
text(cover, "让空间，\n自然发生。", 0.65, 2.66, 5.5, 1.9, 45, foreground, {
  breakLine: false,
  lineSpacingMultiple: 1.25,
});
text(cover, "以自然为序，让日常回归本真。", 0.66, 5.23, 5.2, 0.35, 12, muted);
text(cover, "SPACES THAT FEEL LIKE YOU.", 0.66, 5.72, 5, 0.2, 7, muted, {
  charSpacing: 2,
});
cover.addNotes(
  "欢迎来到栖居设计的空间提案。我们从光线、材质与日常生活出发，探索人与自然更亲近的居住方式。",
);

const agenda = page();
text(agenda, "关于\n这次设计。", 0.65, 2.3, 5.2, 2.1, 43);
text(
  agenda,
  "用一份提案，描绘理想生活的轮廓。",
  0.65,
  5.04,
  5.5,
  0.35,
  12,
  muted,
);
["设计理念", "材质与色彩", "空间探索", "落地计划"].forEach((title, index) => {
  text(agenda, `0${index + 1}`, 7.1, 1.83 + index * 1.1, 0.7, 0.5, 12, muted);
  text(agenda, title, 8.1, 1.83 + index * 1.1, 4, 0.5, 22);
});
agenda.addNotes(
  "本次提案分为四个部分，先理解设计理念，再讨论材料和空间，最后明确落地步骤。",
);

const philosophy = page("68775C");
text(philosophy, "OUR PHILOSOPHY", 0.65, 1.9, 6, 0.3, 10, "D1D6C6", {
  charSpacing: 3,
});
text(philosophy, "把自然，\n带回日常。", 0.65, 2.5, 7, 2.2, 54, "F1F0E7");
text(
  philosophy,
  "好的空间，让生活自由生长。",
  0.65,
  5.15,
  8,
  0.4,
  17,
  "D1D6C6",
);
text(
  philosophy,
  "自然光线\n\n真实材质\n\n留白与呼吸",
  9.4,
  2.9,
  3.2,
  2.6,
  17,
  "D1D6C6",
);
philosophy.addNotes(
  "我们希望空间的价值体现在日常使用中。保留光线、材料本身的触感，以及足够的活动空间。",
);

const materials = page();
text(materials, "触摸自然的温度。", 0.65, 1.8, 11, 0.65, 35);
text(
  materials,
  "温润的木纹，柔和的织物，与时间一起生长。",
  0.65,
  2.65,
  11,
  0.35,
  12,
  muted,
);
[
  ["B49B7E", "原木"],
  ["EEE9DF", "肌理白"],
  ["6D795F", "苔藓绿"],
  ["A37862", "陶土棕"],
].forEach(([color, label], index) => {
  materials.addShape(pptx.ShapeType.rect, {
    x: 0.65 + index * 3.05,
    y: 3.55,
    w: 2.75,
    h: 2.1,
    line: { color },
    fill: { color },
  });
  text(materials, label, 0.65 + index * 3.05, 5.9, 2.75, 0.35, 14);
});
materials.addNotes(
  "色彩以低饱和的自然色系为主。原木与织物构成触觉体验，苔藓绿和陶土色作为小面积点缀。",
);

const space = page();
space.addImage({
  path: room,
  x: 0,
  y: 0,
  w: 6.9,
  h: 7.5,
  sizing: { type: "cover", w: 6.9, h: 7.5 },
});
text(space, "让日常，\n有处安放。", 7.6, 2.3, 5.2, 1.8, 40);
text(
  space,
  "客厅作为家的中心，让阅读、\n交谈与独处自然发生。",
  7.6,
  4.5,
  5.2,
  1,
  15,
  muted,
);
text(
  space,
  "开放视野     柔和光线     灵活布局",
  7.6,
  6.1,
  5.2,
  0.4,
  10,
  muted,
);
space.addNotes(
  "在起居空间中，家具可以随着生活需要重新组合。阅读角靠近自然光，动线保持通畅。",
);

const principles = page();
text(principles, "少一些，多一点。", 0.65, 1.8, 11, 0.7, 38);
[
  "少一些装饰，多一点质感。",
  "少一些边界，多一点连接。",
  "少一些匆忙，多一点生活。",
].forEach((line, index) => {
  text(
    principles,
    ["光线", "材质", "秩序"][index],
    0.65,
    3.05 + index * 1.05,
    3.5,
    0.5,
    23,
  );
  text(principles, line, 4.5, 3.05 + index * 1.05, 8, 0.5, 18, muted);
});
principles.addNotes(
  "三个设计原则贯穿整个提案。每一个元素都服务于真实生活，关注长期使用的舒适度。",
);

const timeline = page();
text(timeline, "从想象，到日常。", 0.65, 2, 11, 0.7, 39);
["需求共创", "方案深化", "材料确认", "空间落地"].forEach((title, index) => {
  text(
    timeline,
    `0${index + 1}`,
    0.65 + index * 3.1,
    3.65,
    2.7,
    0.5,
    18,
    muted,
  );
  text(timeline, title, 0.65 + index * 3.1, 4.55, 2.7, 0.5, 21);
});
timeline.addNotes(
  "落地分四个阶段推进，每个阶段共同确认设计成果，再进入下一阶段。具体时间根据实际项目确定。",
);

const closing = page("E9EDDF");
text(closing, "HOME, IN YOUR OWN WAY.", 2.35, 2.1, 9, 0.3, 11, muted, {
  charSpacing: 3,
});
text(closing, "把生活，\n过成喜欢的样子。", 2.35, 2.8, 10, 2.1, 45);
text(closing, "感谢阅读", 2.35, 5.4, 5, 0.4, 14, muted, { charSpacing: 3 });
closing.addNotes(
  "感谢阅读这份示例演示。你可以点击右上角打开自己的 PPTX，开始阅读与演示。",
);

const archive = await JSZip.loadAsync(
  await pptx.write({ outputType: "arraybuffer" }),
);
const contentTypes = await archive.file("[Content_Types].xml").async("string");
// 清除生成器写入但未实际创建的母版声明，输出完整有效的示例文件。
archive.file(
  "[Content_Types].xml",
  contentTypes.replace(/<Override\b[^>]*\/>/g, (entry) => {
    const path = entry.match(/PartName="\/([^"]+)"/)?.[1];
    return path && archive.file(path) ? entry : "";
  }),
);
await writeFile(
  fileURLToPath(new URL("../public/demo.pptx", import.meta.url)),
  await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
);
console.log("Created public/demo.pptx with 8 slides.");
