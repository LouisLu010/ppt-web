import { memo, useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Presentation, Slide as SlideData } from "../types";

const ROOM_IMAGE = `${import.meta.env.BASE_URL}images/living-room.jpg`;

function DemoContent({ slide }: { slide: SlideData }) {
  const studio = (
    <span className="studio-wordmark">
      栖居设计 <span>QIJU STUDIO</span>
    </span>
  );
  const pageFooter = (
    <div className="demo-footer">
      <span>自然共生 · 空间设计提案</span>
      <span>QIJU STUDIO / 2026</span>
    </div>
  );

  switch (slide.layout) {
    case "cover":
      return (
        <div className="demo-slide cover-slide">
          <div className="cover-copy">
            {studio}
            <div className="cover-heading">
              <p className="slide-overline">2026 空间设计提案</p>
              <h2>
                让空间，
                <br />
                自然发生。
              </h2>
              <span className="slide-rule" />
              <p className="cover-description">以自然为序，让日常回归本真。</p>
              <p className="cover-english">SPACES THAT FEEL LIKE YOU.</p>
            </div>
            <div className="cover-bottom">
              <span>自然共生</span>
              <span>
                DESIGN PROPOSAL <ArrowUpRight size={18} />
              </span>
            </div>
          </div>
          <div className="cover-image">
            <img
              src={ROOM_IMAGE}
              alt="阳光穿过窗户，洒在原木、绿植与沙发构成的起居空间中"
            />
            <span className="image-caption">A SLOWER WAY OF LIVING</span>
          </div>
        </div>
      );
    case "agenda":
      return (
        <div className="demo-slide agenda-slide">
          <div className="agenda-intro">
            {studio}
            <div>
              <p className="slide-overline">CONTENTS</p>
              <h2>
                关于
                <br />
                这次设计。
              </h2>
              <p>用一份提案，描绘理想生活的轮廓。</p>
            </div>
            <span className="agenda-bottom">从一束光开始，走进理想的家。</span>
          </div>
          <div className="agenda-list">
            {["设计理念", "材质与色彩", "空间探索", "落地计划"].map(
              (title, i) => (
                <div key={title}>
                  <span>0{i + 1}</span>
                  <h3>{title}</h3>
                  <ArrowUpRight size={27} />
                </div>
              ),
            )}
          </div>
        </div>
      );
    case "statement":
      return (
        <div className="demo-slide statement-slide">
          {studio}
          <p className="slide-overline">OUR PHILOSOPHY</p>
          <h2>
            把自然，
            <br />
            带回日常。
          </h2>
          <p className="statement-caption">好的空间，让生活自由生长。</p>
          <div className="statement-words">
            <span>自然光线</span>
            <span>真实材质</span>
            <span>留白与呼吸</span>
          </div>
          {pageFooter}
        </div>
      );
    case "materials":
      return (
        <div className="demo-slide materials-slide">
          {studio}
          <h2>触摸自然的温度。</h2>
          <p>温润的木纹，柔和的织物，与时间一起生长。</p>
          <div className="material-palette">
            {[
              { color: "#b49b7e", label: "原木", en: "NATURAL OAK" },
              { color: "#eee9df", label: "肌理白", en: "SOFT LINEN" },
              { color: "#6d795f", label: "苔藓绿", en: "MOSS GREEN" },
              { color: "#a37862", label: "陶土棕", en: "WARM CLAY" },
            ].map((item) => (
              <div key={item.label}>
                <div
                  className="material-swatch"
                  style={{ background: item.color }}
                />
                <h3>{item.label}</h3>
                <span>{item.en}</span>
              </div>
            ))}
          </div>
          {pageFooter}
        </div>
      );
    case "spaces":
      return (
        <div className="demo-slide space-slide">
          <img src={ROOM_IMAGE} alt="充满自然光的起居空间" />
          <div>
            {studio}
            <p className="slide-overline">THE LIVING SPACE</p>
            <h2>
              让日常，
              <br />
              有处安放。
            </h2>
            <p className="space-description">
              客厅作为家的中心，让阅读、
              <br />
              交谈与独处自然发生。
            </p>
            <div className="space-tags">
              <span>开放视野</span>
              <span>柔和光线</span>
              <span>灵活布局</span>
            </div>
          </div>
        </div>
      );
    case "principles":
      return (
        <div className="demo-slide principles-slide">
          {studio}
          <h2>少一些，多一点。</h2>
          <div className="principles-list">
            {[
              { title: "光线", text: "少一些装饰，多一点质感。" },
              { title: "材质", text: "少一些边界，多一点连接。" },
              { title: "秩序", text: "少一些匆忙，多一点生活。" },
            ].map((item, i) => (
              <div key={item.title}>
                <span>0{i + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
          {pageFooter}
        </div>
      );
    case "timeline":
      return (
        <div className="demo-slide timeline-slide">
          {studio}
          <p className="slide-overline">THE NEXT STEPS</p>
          <h2>从想象，到日常。</h2>
          <div className="timeline-track">
            {["需求共创", "方案深化", "材料确认", "空间落地"].map(
              (title, i) => (
                <div key={title}>
                  <span className="timeline-dot">0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>
                    {
                      [
                        "理解生活，找到共识",
                        "细化每一处日常",
                        "感受真实的触感",
                        "让理想成为眼前",
                      ][i]
                    }
                  </p>
                </div>
              ),
            )}
          </div>
          {pageFooter}
        </div>
      );
    case "closing":
      return (
        <div className="demo-slide closing-slide">
          {studio}
          <div>
            <span className="closing-small">HOME, IN YOUR OWN WAY.</span>
            <h2>
              把生活，
              <br />
              过成喜欢的样子。
            </h2>
            <p>感谢阅读</p>
          </div>
          {pageFooter}
        </div>
      );
    default:
      return null;
  }
}

function ImportedContent({ html }: { html: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const shadow =
      host.current.shadowRoot || host.current.attachShadow({ mode: "open" });
    // 独立样式边界，避免导入页面与阅读器的 CSS 和 SVG 标识互相影响。
    shadow.innerHTML = `<style>:host{display:block}*{box-sizing:content-box}a{pointer-events:none}</style>${html}`;
  }, [html]);
  return <div ref={host} className="imported-content" />;
}

export const Slide = memo(function Slide({
  slide,
  presentation,
  thumbnail = false,
}: {
  slide: SlideData;
  presentation: Pick<Presentation, "width" | "height">;
  thumbnail?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width / presentation.width),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [presentation.width]);

  return (
    <div
      ref={container}
      className={`slide-frame${thumbnail ? " is-thumbnail" : ""}`}
      style={{ aspectRatio: `${presentation.width} / ${presentation.height}` }}
      aria-hidden={thumbnail || undefined}
    >
      <div
        className="slide-surface"
        style={{
          width: presentation.width,
          height: presentation.height,
          transform: `scale(${scale})`,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {slide.html ? (
          <ImportedContent html={slide.html} />
        ) : (
          <DemoContent slide={slide} />
        )}
      </div>
    </div>
  );
});
