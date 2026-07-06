import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import type { Language } from "../i18n/LanguageContext";
import { CodeCube3D } from "./CodeCube3D";
import { CodeRainBackground } from "./CodeRainBackground";

// 心跳文案：随语言切换，生成中每 20s 循环切换一条
const HEARTBEATS: Record<Language, string[]> = {
  zh: [
    "正在阅读脚本内容，构思交互结构…",
    "设计场景布局和视觉风格…",
    "编写 DOM 结构和样式…",
    "实现交互逻辑和状态管理…",
    "渲染关键组件和动画效果…",
    "校验代码完整性和标签闭合…",
    "打磨细节，即将完成…",
  ],
  en: [
    "Reading the script, designing interaction structure…",
    "Crafting scene layout and visual style…",
    "Writing DOM structure and CSS…",
    "Implementing interaction logic and state…",
    "Rendering key components and animations…",
    "Verifying code integrity and tag closure…",
    "Polishing details, almost done…",
  ],
};

// 节点标题
const STEP_TITLES: Record<Language, [string, string]> = {
  zh: ["AI 构建中", "收尾"],
  en: ["AI Building", "Finalizing"],
};

// 状态文案
const STATUS_TEXT: Record<Language, { inProgress: string; estimated: string }> = {
  zh: { inProgress: "进行中", estimated: "预计还需" },
  en: { inProgress: "In progress", estimated: "ETA" },
};

// 历史平均耗时（秒），先硬编码，后续 #9 落库后可用真实平均值
const ESTIMATED_TOTAL_SECONDS = 400;
// 心跳切换间隔（毫秒）
const HEARTBEAT_INTERVAL_MS = 20000;

interface BuildProgressStepperProps {
  language: Language;
  /** 生成开始的 timestamp（ms），用于计算已用时间 */
  startTime: number;
}

/**
 * Build App 生成进度 Stepper
 *
 * 布局（自上而下）：
 *  1. 顶部：2 节点 Stepper（缩小，仅显示节点+连线+标题）
 *  2. 中部：3D 代码立方体（主视觉，占最大空间）
 *  3. 底部：已用时间 + 预计还需 + 心跳文案
 */
export function BuildProgressStepper({ language, startTime }: BuildProgressStepperProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [heartbeatIdx, setHeartbeatIdx] = useState(0);

  // 每秒刷新已用时间
  useEffect(() => {
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - startTime) / 1000));
    };
    tick(); // 立即执行一次，避免首帧显示 00:00
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  // 每 20s 切换心跳文案
  useEffect(() => {
    const timer = setInterval(() => {
      setHeartbeatIdx((prev) => (prev + 1) % HEARTBEATS[language].length);
    }, HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [language]);

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");
  const remainingSec = Math.max(0, ESTIMATED_TOTAL_SECONDS - elapsedSec);
  const rmm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const rss = String(remainingSec % 60).padStart(2, "0");

  const [step1Title, step2Title] = STEP_TITLES[language];
  const heartbeat = HEARTBEATS[language][heartbeatIdx];
  const { inProgress, estimated } = STATUS_TEXT[language];

  return (
    <div className="relative flex flex-col items-center justify-center flex-1 gap-6 py-10 px-4 overflow-hidden">
      {/* ── 背景层：代码流 ── */}
      <CodeRainBackground />

      {/* ── 顶部：Stepper 节点（紧凑版） ── */}
      <div className="relative z-10 flex items-center gap-3 w-full max-w-xs">
        {/* 节点 1：AI 构建中（进行中） */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="w-8 h-8 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center shadow-[0_0_12px_rgba(6,182,212,0.4)]">
            <Loader2 className="w-4 h-4 text-cyan-300 animate-spin" />
          </div>
          <span className="text-[10px] font-bold text-cyan-300 whitespace-nowrap">{step1Title}</span>
        </div>

        {/* 连接线 */}
        <div className="flex-1 h-0.5 bg-gradient-to-r from-cyan-500/40 to-slate-700/40 rounded-full" />

        {/* 节点 2：收尾（待定） */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="w-8 h-8 rounded-full bg-slate-800/60 border-2 border-slate-700 flex items-center justify-center">
            <Check className="w-4 h-4 text-slate-600" />
          </div>
          <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap">{step2Title}</span>
        </div>
      </div>

      {/* ── 中部：3D 代码立方体（主视觉） ── */}
      <div className="relative z-10 flex items-center justify-center py-2">
        <CodeCube3D />
      </div>

      {/* ── 底部：时间 + 心跳 ── */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-cyan-300/90">
            {language === "zh" ? "已用" : "Used"} {mm}:{ss}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400">
            {estimated} {rmm}:{rss}
          </span>
        </div>
        <div className="text-center font-sans text-sm text-cyan-200/80 min-h-[1.5em] transition-opacity duration-500">
          {heartbeat}
        </div>
        <div className="text-[9px] text-cyan-500/40 font-mono mt-1">
          {inProgress}
        </div>
      </div>
    </div>
  );
}
