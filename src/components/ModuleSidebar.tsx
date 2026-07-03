import React from "react";
import { RefreshCw, BookOpen, Check, AlertCircle } from "lucide-react";

export type ModuleSidebarVariant = "extract" | "script" | "build";

export interface ModuleSidebarModule {
  id: string;
  chapterIndex?: string;
  title: string;
  coveredChapters?: string;
  scriptStatus?: string;
  pageRange?: string;
  simulationScript?: any;
}

export interface ModuleSidebarProps {
  modules: ModuleSidebarModule[];
  selectedId: string | null;
  onSelect: (moduleId: string) => void;
  variant: ModuleSidebarVariant;
  language: "zh" | "en";
  /** 额外的状态信息：moduleId -> 是否已提取内容 */
  extractedMap?: Record<string, any>;
  /** 当前正在提取的 moduleId */
  extractingModuleId?: string | null;
  /** 当前正在生成脚本的 moduleId 集合 */
  generatingModuleIds?: Record<string, boolean>;
  /** 已生成 app code 的 moduleId 集合（build 模式显示"已构建"徽章） */
  builtMap?: Record<string, any>;
  /** build 模式下当前正在生成 app code 的 moduleId（显示"生成中"动画徽章） */
  generatingModuleId?: string | null;
  /** 底部自定义内容（如"返回脚本编辑"按钮） */
  footer?: React.ReactNode;
  /** 列表标题 */
  title?: string;
  /** 是否允许选中未就绪的切片（build 模式默认允许，会提示先去生成脚本） */
  allowSelectUnready?: boolean;
}

/**
 * 统一的切片列表侧边栏，用于 Step 3 (Extract) / Step 4 (Script) / Step 5 (Build App)。
 * 通过 variant 控制状态徽章的组合与样式。
 */
export const ModuleSidebar: React.FC<ModuleSidebarProps> = ({
  modules,
  selectedId,
  onSelect,
  variant,
  language,
  extractedMap = {},
  extractingModuleId = null,
  generatingModuleIds = {},
  builtMap = {},
  generatingModuleId = null,
  footer,
  title,
  allowSelectUnready = true,
}) => {
  const t = (zh: string, en: string) => (language === "en" ? en : zh);

  const defaultTitle = variant === "extract"
    ? t("教材学习关卡", "Chapter List")
    : variant === "script"
    ? t("教材学习关卡", "Chapter List")
    : t("待构建切片", "Chapters to Build");

  return (
    <div className="w-full md:w-64 border border-white/10 rounded-2xl bg-[#0a0a0f] p-3 space-y-2 shrink-0 flex flex-col overflow-y-auto max-h-[220px] md:max-h-none">
      <div className="text-[11px] font-bold text-slate-500 px-2 tracking-wider uppercase mb-1 shrink-0">
        {title || defaultTitle}
      </div>

      {modules.map((mod) => {
        const isSelected = selectedId === mod.id;
        const isExtracting = extractingModuleId === mod.id;
        const isExtracted = !!extractedMap[mod.id];
        const isScriptDone = mod.scriptStatus === "completed";
        const isScriptGenerating = mod.scriptStatus === "generating" || !!generatingModuleIds[mod.id];
        const isBuilt = !!builtMap[mod.id];
        const isReady = variant === "build" ? isScriptDone : true;

        // 选中态样式按 variant 区分强调色
        const selectedBorderClass = variant === "build"
          ? "border-cyan-500/50 bg-cyan-500/10 ring-1 ring-cyan-500/30"
          : "border-cyan-500 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.15)]";

        // 未就绪切片（仅 build 模式且脚本未完成）
        const unreadyClass = variant === "build" && !isScriptDone
          ? "border-white/5 bg-white/5 opacity-50"
          : "border-white/5 bg-white/5 hover:border-cyan-500/30 hover:bg-white/10";

        return (
          <button
            key={mod.id}
            onClick={() => onSelect(mod.id)}
            className={`text-left p-2.5 rounded-xl border transition flex flex-col gap-1 w-full shrink-0 cursor-pointer ${
              isSelected ? selectedBorderClass : unreadyClass
            }`}
          >
            <div className="flex items-center justify-between w-full shrink-0">
              <span className="text-[10px] font-bold text-slate-400 font-mono tracking-wide">
                {mod.chapterIndex}
              </span>

              <div className="flex items-center gap-1">
                {/* 提取状态徽章（extract/script 模式显示） */}
                {variant !== "build" && isExtracting && (
                  <span className="text-[9px] bg-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded font-mono flex items-center gap-0.5 animate-pulse border border-cyan-500/20">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" /> {t("提取中", "Extracting")}
                  </span>
                )}
                {variant !== "build" && !isExtracting && isExtracted && (
                  <span className="text-[9px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded font-mono flex items-center gap-0.5 border border-blue-500/20">
                    <BookOpen className="w-2.5 h-2.5" /> {t("已提取", "Extracted")}
                  </span>
                )}

                {/* 脚本状态徽章（script 模式显示） */}
                {variant === "script" && !isExtracting && (
                  isScriptDone ? (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-medium flex items-center gap-0.5 border border-emerald-500/20">
                      <Check className="w-2.5 h-2.5" /> {t("已生成", "Generated")}
                    </span>
                  ) : isScriptGenerating ? (
                    <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded font-mono flex items-center gap-0.5 animate-pulse border border-amber-500/20">
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" /> {t("生成中", "Generating")}
                    </span>
                  ) : (
                    <span className="text-[9px] bg-white/5 text-slate-500 px-1.5 py-0.5 rounded font-mono border border-white/5 italic">
                      {t("待生成", "Pending")}
                    </span>
                  )
                )}

                {/* 构建状态徽章（build 模式显示） */}
                {variant === "build" && (
                  generatingModuleId === mod.id ? (
                    <span className="text-[9px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded font-mono font-medium flex items-center gap-0.5 border border-amber-500/20 animate-pulse shrink-0">
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" /> {t("生成中", "Building")}
                    </span>
                  ) : isBuilt ? (
                    <span className="text-[9px] bg-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded font-mono font-medium flex items-center gap-0.5 border border-cyan-500/20">
                      <Check className="w-2.5 h-2.5" /> {t("已构建", "Built")}
                    </span>
                  ) : isScriptDone ? (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-medium flex items-center gap-0.5 border border-emerald-500/20">
                      <Check className="w-2.5 h-2.5" /> {t("脚本就绪", "Script Ready")}
                    </span>
                  ) : (
                    <span className="text-[9px] bg-white/5 text-slate-500 px-1.5 py-0.5 rounded font-mono border border-white/5 italic">
                      {t("未就绪", "Not Ready")}
                    </span>
                  )
                )}
              </div>
            </div>

            <h5 className={`font-semibold text-xs leading-normal line-clamp-1 ${
              isSelected
                ? "text-cyan-400 font-bold"
                : variant === "build"
                ? isScriptDone ? "text-emerald-400" : "text-slate-300"
                : "text-slate-300"
            }`}>
              {mod.title}
            </h5>

            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] text-slate-400 line-clamp-1">
                {variant === "script" && mod.simulationScript
                  ? t("模拟器脚本已就绪", "Simulator script ready")
                  : variant === "build" && isScriptDone
                  ? t("可开始构建", "Ready to build")
                  : variant === "build" && !isScriptDone
                  ? t("需先生成脚本", "Script required")
                  : mod.coveredChapters || ""}
              </span>
            </div>
          </button>
        );
      })}

      {footer && (
        <div className="pt-2 shrink-0 border-t border-white/10 mt-auto">
          {footer}
        </div>
      )}
    </div>
  );
};
