/**
 * 背景代码流 — 营造 "coding 中" 的氛围
 *
 * 视觉：
 *  - 30 行真实代码片段（HTML/CSS/JS 混合），垂直向上缓慢滚动
 *  - 行末闪烁光标 ▮
 *  - 极低透明度（0.06-0.12），不抢主视觉
 *  - 单色 cyan，统一字号 11px mono
 *
 * 实现：
 *  - 代码行复制两份，translateY(0 → -50%) 形成无缝循环
 *  - 纯 CSS 滚动，零 JS 运行时开销
 *  - pointer-events: none，不影响交互
 */
const CODE_LINES: string[] = [
  "function initScene() {",
  "  const scene = document.querySelector('#scene');",
  "  scene.classList.add('active');",
  "  requestAnimationFrame(render);",
  "}",
  "",
  "const state = { score: 0, step: 1 };",
  "",
  "function nextStep() {",
  "  state.step++;",
  "  if (state.step > maxSteps) {",
  "    showResult();",
  "    return;",
  "  }",
  "  render();",
  "}",
  "",
  "function render() {",
  "  const el = document.getElementById('card');",
  "  el.innerHTML = template(state);",
  "  bindEvents();",
  "}",
  "",
  "const template = (s) => `",
  "  <div class=\"card\">",
  "    <h3>步骤 ${s.step}</h3>",
  "    <button onclick=\"next()\">下一步</button>",
  "  </div>",
  "`;",
  "",
  ".btn {",
  "  background: linear-gradient(135deg, #06b6d4, #0891b2);",
  "  color: white;",
  "  padding: 8px 16px;",
  "  border-radius: 8px;",
  "  transition: transform 0.2s;",
  "}",
  "",
  ".btn:hover { transform: scale(1.05); }",
  "",
  "document.addEventListener('DOMContentLoaded', () => {",
  "  initScene();",
  "  console.log('scene ready');",
  "});",
  "",
  "function checkAnswer(input) {",
  "  if (input === state.answer) {",
  "    showFeedback('correct');",
  "    state.score += 10;",
  "  } else {",
  "    showFeedback('try again');",
  "  }",
  "}",
  "",
  "const colors = ['#06b6d4', '#a855f7', '#10b981'];",
  "function pickColor(i) {",
  "  return colors[i % colors.length];",
  "}",
];

export function CodeRainBackground() {
  // 复制两份代码行，形成无缝循环（translateY 0 → -50%）
  const doubled = [...CODE_LINES, ...CODE_LINES];

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* 顶部 + 底部渐变遮罩，让代码行淡入淡出 */}
      <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0a0a0f] to-transparent z-10" />
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0a0a0f] to-transparent z-10" />

      {/* 代码行滚动容器 */}
      <div className="code-scroll-up absolute inset-x-0 top-0">
        <div className="flex flex-col">
          {doubled.map((line, i) => (
            <div
              key={i}
              className="font-mono text-[11px] leading-5 whitespace-pre text-cyan-300/10"
            >
              <span className="text-cyan-400/15">{line || " "}</span>
              <span className="caret-blink text-cyan-400/30 ml-0.5">▮</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
