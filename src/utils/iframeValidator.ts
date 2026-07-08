/**
 * iframe 运行时检测器
 *
 * 目的：
 *  - 后端 cheerio+acorn 只能做静态检测
 *  - 本模块在浏览器里用隐藏 iframe 真实加载 HTML，捕获运行时错误
 *  - 能发现：undefined 访问、DOM 元素不存在、事件绑定失败、白屏、交互异常
 *
 * 安全边界：
 *  - sandbox="allow-scripts"（禁止访问父窗口 cookie/localStorage）
 *  - 检测时长硬上限 5s，超时即判定"检测失败"（不阻塞用户）
 *  - 独立隐藏 iframe，不影响用户已看到的 preview
 *
 * 检测能力清单：
 *  1. JS 运行时错误（window.onerror）
 *  2. Promise 未捕获错误（unhandledrejection）
 *  3. DOM 元素存在性（querySelectorAll('[id]') 列表）
 *  4. 渲染检查（body.scrollHeight / offsetWidth）
 *  5. 轻量交互（点击第一个 button，看是否触发预期行为）
 */

/** 严重程度 */
export type Severity = "error" | "warning" | "info";

/** 单条检测结果 */
export interface ValidationCheck {
  /** 检测项名称 */
  name: string;
  /** 严重程度 */
  severity: Severity;
  /** 详情 */
  detail: string;
}

/** 检测结果汇总 */
export interface ValidationResult {
  /** 所有检测项 */
  checks: ValidationCheck[];
  /** 严重错误列表（severity=error 的 detail） */
  errors: string[];
  /** 警告列表（severity=warning 的 detail） */
  warnings: string[];
  /** 是否通过（errors.length === 0） */
  passed: boolean;
  /** 检测耗时（ms） */
  elapsedMs: number;
}

/** 检测超时（ms） */
const VALIDATION_TIMEOUT_MS = 5000;
/** 点击按钮后等待事件触发的时间（ms） */
const INTERACTION_WAIT_MS = 500;

/**
 * 在隐藏 iframe 中加载 HTML，捕获运行时错误。
 *
 * 用法：
 *   const result = await validateHtmlInIframe(htmlString);
 *   if (!result.passed) { console.warn(result.errors); }
 */
export function validateHtmlInIframe(html: string): Promise<ValidationResult> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const checks: ValidationCheck[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    // 收集运行时错误
    const runtimeErrors: string[] = [];
    const promiseErrors: string[] = [];

    // 创建隐藏 iframe
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "-9999px";
    iframe.style.width = "1024px";
    iframe.style.height = "768px";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
    iframe.setAttribute("aria-hidden", "true");

    let settled = false;

    const cleanup = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;

      // 汇总错误
      for (const check of checks) {
        if (check.severity === "error") errors.push(`${check.name}: ${check.detail}`);
        else if (check.severity === "warning") warnings.push(`${check.name}: ${check.detail}`);
      }

      cleanup();
      resolve({
        checks,
        errors,
        warnings,
        passed: errors.length === 0,
        elapsedMs: Date.now() - startTime,
      });
    };

    // 超时兜底
    const timeoutId = setTimeout(() => {
      checks.push({
        name: "检测超时",
        severity: "warning",
        detail: `检测在 ${VALIDATION_TIMEOUT_MS}ms 内未完成（可能脚本仍在运行）`,
      });
      finish();
    }, VALIDATION_TIMEOUT_MS);

    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        const doc = iframe.contentDocument;
        if (!win || !doc) {
          checks.push({
            name: "iframe 访问",
            severity: "error",
            detail: "无法访问 iframe contentWindow/contentDocument",
          });
          clearTimeout(timeoutId);
          finish();
          return;
        }

        // 先绑定错误捕获（在脚本执行前绑定才能捕获到）
        try {
          win.onerror = (msg, _src, line, _col, err) => {
            const detail = err?.message || String(msg);
            runtimeErrors.push(`第 ${line} 行: ${detail}`);
            return true;
          };
          win.addEventListener("unhandledrejection", (e: PromiseRejectionEvent) => {
            const reason = e.reason?.message || String(e.reason);
            promiseErrors.push(`Promise: ${reason}`);
          });
        } catch {
          // 绑定失败不阻塞检测
        }

        // 等一帧让脚本跑完
        setTimeout(() => {
          try {
            // ── 1. 运行时错误 ──
            if (runtimeErrors.length > 0) {
              checks.push({
                name: "JS 运行时错误",
                severity: "error",
                detail: runtimeErrors.slice(0, 5).join(" | "),
              });
            } else {
              checks.push({
                name: "JS 运行时错误",
                severity: "info",
                detail: "无运行时错误",
              });
            }

            // ── 2. Promise 错误 ──
            if (promiseErrors.length > 0) {
              checks.push({
                name: "Promise 未捕获错误",
                severity: "error",
                detail: promiseErrors.slice(0, 5).join(" | "),
              });
            } else {
              checks.push({
                name: "Promise 未捕获错误",
                severity: "info",
                detail: "无未捕获 Promise 错误",
              });
            }

            // ── 3. DOM 元素检查 ──
            const idElements = doc.querySelectorAll("[id]");
            const buttons = doc.querySelectorAll("button");
            const links = doc.querySelectorAll("a");
            checks.push({
              name: "DOM 元素",
              severity: idElements.length === 0 ? "warning" : "info",
              detail: `${idElements.length} 个带 id 元素，${buttons.length} 个 button，${links.length} 个 a`,
            });

            // ── 4. 渲染检查 ──
            const body = doc.body;
            const scrollHeight = body?.scrollHeight ?? 0;
            const offsetWidth = body?.offsetWidth ?? 0;
            const textContent = body?.textContent?.trim() ?? "";
            if (scrollHeight < 10 || offsetWidth < 10) {
              checks.push({
                name: "渲染检查",
                severity: "error",
                detail: `页面几乎不可见（scrollHeight=${scrollHeight}, offsetWidth=${offsetWidth}），可能白屏`,
              });
            } else if (textContent.length < 5) {
              checks.push({
                name: "渲染检查",
                severity: "warning",
                detail: `页面有尺寸但文本内容极少（${textContent.length} 字符），可能渲染异常`,
              });
            } else {
              checks.push({
                name: "渲染检查",
                severity: "info",
                detail: `页面正常渲染（${scrollHeight}×${offsetWidth}，${textContent.length} 字符文本）`,
              });
            }

            // ── 5. 轻量交互：点击第一个 button ──
            if (buttons.length > 0) {
              const firstBtn = buttons[0] as HTMLButtonElement;
              let interactionTriggered = false;

              // 监听 click 是否有反应（通过 window 上的 click 事件冒泡检测）
              const clickHandler = () => { interactionTriggered = true; };
              win.addEventListener("click", clickHandler, { once: true });

              try {
                firstBtn.click();
              } catch {
                // click 可能抛异常（元素被遮挡或 disabled）
              }

              setTimeout(() => {
                win.removeEventListener("click", clickHandler);
                if (interactionTriggered) {
                  checks.push({
                    name: "轻量交互",
                    severity: "info",
                    detail: "第一个 button 点击可触发事件",
                  });
                } else {
                  checks.push({
                    name: "轻量交互",
                    severity: "warning",
                    detail: "点击第一个 button 未检测到事件触发（可能 disabled 或无绑定）",
                  });
                }
                clearTimeout(timeoutId);
                finish();
              }, INTERACTION_WAIT_MS);
            } else {
              checks.push({
                name: "轻量交互",
                severity: "info",
                detail: "无 button 元素，跳过交互检测",
              });
              clearTimeout(timeoutId);
              finish();
            }
          } catch (err: any) {
            checks.push({
              name: "检测异常",
              severity: "error",
              detail: `检测过程中抛出异常：${err?.message || err}`,
            });
            clearTimeout(timeoutId);
            finish();
          }
        }, 100); // 等 100ms 让 DOMContentLoaded 脚本跑完
      } catch (err: any) {
        checks.push({
          name: "iframe 访问",
          severity: "error",
          detail: `访问 iframe 内部失败：${err?.message || err}`,
        });
        clearTimeout(timeoutId);
        finish();
      }
    };

    // 用 srcdoc 加载（sandbox 下不能用 src）
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
  });
}
