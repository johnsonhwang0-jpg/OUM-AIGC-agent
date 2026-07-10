import React, { useState, useEffect, useRef } from "react";
import { X, Settings, Info, RefreshCw, CheckCircle2, XCircle, Edit3, Save, Bot, Copy, ChevronDown, Play, History, Maximize2 } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { ModelSelectorInline, type ModelSelection } from "./ModelSelector";
import { resolveDisplayedPrompt } from "../utils/debugPrompt";
import { buildGenerationContextBlock, type OutputLanguage } from "../../generation-context";
import { getProvider } from "../providers";
import { getAvailableVars, renderPromptWithVars, ExpandedPromptEditor } from "./AIManagement";

/** AI 调用元信息：来自后端 _meta.aiMeta，用于 STATUS 区详细展示 */
export interface AiMetaInfo {
  continuationRounds?: number;     // 续写轮次（含首轮，>=1）
  elapsedMs?: number;              // 总耗时（毫秒）
  promptTokens?: number;           // 累计 prompt tokens
  completionTokens?: number;       // 累计 completion tokens
  totalTokens?: number;            // 累计 total tokens
  finishReason?: string | null;    // 最终 finishReason
}

interface ApiDebugDrawerProps {
  show: boolean;
  onClose: () => void;
  aiEntry: "smart-split" | "script-gen" | "app-code" | "codex-build";
  title: string;
  iconColor?: string;
  /** 调用入口标识，用于模型选择记忆 */
  callSite: "slice" | "script" | "build";
  /** 当前 provider */
  provider: string;
  /** 当前 model */
  model: string;
  /** 模型选择变化回调 */
  onModelChange?: (value: ModelSelection) => void;
  defaultSystemPrompt: string;
  defaultUserPrompt: string;
  apiDebugInfo?: {
    status: "idle" | "calling" | "success" | "error";
    model?: string;
    systemPrompt?: string;
    userPrompt?: string;
    rawResponse: string;
    timestamp: string;
    aiMeta?: AiMetaInfo;
  };
  /** Codex 模式专用调试信息 */
  codexDebug?: {
    runId: string;
    runStatus: string;
    runElapsed: number;
    model?: string;
    reasoningEffort?: string;
    fastMode?: boolean;
    events: any[];
    artifacts: any[];
    artifactName: string;
    rawResponse: string;
  };
  /** 底部执行按钮回调（关闭抽屉后触发） */
  onExecute?: () => void;
}

const ApiDebugDrawer: React.FC<ApiDebugDrawerProps> = ({
  show,
  onClose,
  aiEntry,
  title,
  iconColor = "text-purple-400",
  callSite,
  provider,
  model,
  onModelChange,
  defaultSystemPrompt,
  defaultUserPrompt,
  apiDebugInfo,
  codexDebug,
  onExecute,
}) => {
  const isCodex = aiEntry === "codex-build";
  const { language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [editSystemPrompt, setEditSystemPrompt] = useState("");
  const [editUserPrompt, setEditUserPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedPrompt, setSavedPrompt] = useState<{ systemPrompt: string; userPrompt: string; note: string } | null>(null);
  const [lastCall, setLastCall] = useState<{ time: string; status: "success" | "error" } | null>(null);
  const [globalSettings, setGlobalSettings] = useState<{ outputLanguage: OutputLanguage; audienceDesc: string } | null>(null);
  const [modelExpanded, setModelExpanded] = useState(false);
  const [versionListOpen, setVersionListOpen] = useState(false);
  const [versionList, setVersionList] = useState<any[]>([]);
  const [versionListLoading, setVersionListLoading] = useState(false);
  // calling 状态前端计时器（每秒刷新已等待时长）
  const [callingElapsed, setCallingElapsed] = useState(0);
  const callingStartRef = useRef<number | null>(null);
  const [expandedField, setExpandedField] = useState<"system" | "user" | null>(null);
  const userPromptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const userPromptHighlightRef = useRef<HTMLDivElement>(null);
  // 执行模式：单轮执行 / agent 执行（仅 Build App，本轮只加入口）
  const [execMode, setExecMode] = useState<"single" | "agent">("single");

  // 同步内联用户指令 textarea 滚动到高亮层
  const syncInlineScroll = () => {
    if (userPromptTextareaRef.current && userPromptHighlightRef.current) {
      userPromptHighlightRef.current.scrollTop = userPromptTextareaRef.current.scrollTop;
      userPromptHighlightRef.current.scrollLeft = userPromptTextareaRef.current.scrollLeft;
    }
  };

  // 内联变量插入到光标位置
  const insertVariableAtCursor = (variable: string) => {
    const ta = userPromptTextareaRef.current;
    if (!ta) { setEditUserPrompt(prev => (prev || "") + variable); return; }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = editUserPrompt || "";
    const newText = current.slice(0, start) + variable + current.slice(end);
    setEditUserPrompt(newText);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + variable.length, start + variable.length);
    });
  };

  // 抽屉标题色映射（用于展开编辑器 header 标签）
  const drawerLabelColor = iconColor === "text-cyan-400"
    ? { bg: "from-cyan-500/20", text: "text-cyan-400" }
    : iconColor === "text-emerald-400"
    ? { bg: "from-emerald-500/20", text: "text-emerald-400" }
    : { bg: "from-purple-500/20", text: "text-purple-400" };

  // Load saved prompt from DB when drawer opens
  useEffect(() => {
    if (show) {
      setEditing(false);
      setModelExpanded(false);
      fetch(`/api/prompt-templates?aiEntry=${aiEntry}`)
        .then(r => r.json())
        .then(data => {
          if (data && data.length > 0) {
            const p = data.find((t: any) => t.isActive) || data[0];
            setSavedPrompt({ systemPrompt: p.systemPrompt || "", userPrompt: p.userPromptTemplate || "", note: p.note || "" });
          } else {
            setSavedPrompt(null);
          }
        })
        .catch(() => setSavedPrompt(null));
    }
  }, [show, aiEntry]);

  // Load global generation settings when drawer opens
  useEffect(() => {
    if (show) {
      fetch("/api/generation-settings")
        .then(r => r.json())
        .then(data => {
          setGlobalSettings({
            outputLanguage: data.outputLanguage || "zh-CN",
            audienceDesc: data.audienceDesc || "",
          });
        })
        .catch(() => setGlobalSettings(null));
    }
  }, [show]);

  const effectiveSystemPrompt = savedPrompt?.systemPrompt || defaultSystemPrompt;
  const effectiveUserPrompt = savedPrompt?.userPrompt || defaultUserPrompt;
  const hasActualPrompt = !isCodex && apiDebugInfo?.status === "success";
  const displayedSystemPrompt = resolveDisplayedPrompt(
    effectiveSystemPrompt,
    hasActualPrompt ? apiDebugInfo?.systemPrompt : undefined,
  );
  const displayedUserPrompt = resolveDisplayedPrompt(
    effectiveUserPrompt,
    hasActualPrompt ? apiDebugInfo?.userPrompt : undefined,
  );

  // 全局生成上下文：slice 阶段跳过 audience（避免对目录结构产生偏置），其他阶段注入完整内容
  const includeAudience = callSite !== "slice";
  const globalPromptBlock = globalSettings
    ? buildGenerationContextBlock(
        { outputLanguage: globalSettings.outputLanguage, audienceDesc: globalSettings.audienceDesc },
        { includeAudience },
      )
    : "";

  const handleEdit = () => {
    setEditSystemPrompt(effectiveSystemPrompt);
    setEditUserPrompt(effectiveUserPrompt);
    setEditing(true);
    setVersionListOpen(false);
  };

  // 加载当前 aiEntry 的所有已保存 prompt 版本
  const handleLoadVersions = async () => {
    if (versionListOpen) {
      setVersionListOpen(false);
      return;
    }
    setVersionListLoading(true);
    try {
      const res = await fetch(`/api/prompt-templates?aiEntry=${aiEntry}`);
      const data = await res.json();
      setVersionList(Array.isArray(data) ? data : []);
      setVersionListOpen(true);
    } catch (e) {
      console.error("Failed to load prompt versions:", e);
      setVersionList([]);
      setVersionListOpen(true);
    }
    setVersionListLoading(false);
  };

  // 直接激活选中版本（PUT isActive=true，后端自动互斥 deactivate 其他）
  const handleActivateVersion = async (tpl: any) => {
    try {
      await fetch(`/api/prompt-templates/${tpl.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tpl.name,
          systemPrompt: tpl.systemPrompt,
          userPromptTemplate: tpl.userPromptTemplate,
          note: tpl.note,
          isActive: true,
        }),
      });
      setSavedPrompt({ systemPrompt: tpl.systemPrompt || "", userPrompt: tpl.userPromptTemplate || "", note: tpl.note || "" });
      setEditing(false);
      setVersionListOpen(false);
    } catch (e) {
      console.error("Failed to activate version:", e);
    }
  };

  // 载入到编辑框（基于历史版本修改后另存为新版本）
  const handleLoadVersionToEditor = (tpl: any) => {
    setEditSystemPrompt(tpl.systemPrompt || "");
    setEditUserPrompt(tpl.userPromptTemplate || "");
    setVersionListOpen(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Find existing prompts for this aiEntry
      const res = await fetch(`/api/prompt-templates?aiEntry=${aiEntry}`);
      const data = await res.json();

      const nameMap: Record<string, string> = {
        "smart-split": language === "en" ? "Smart Split Prompt" : "智能切片提示词",
        "script-gen": language === "en" ? "Script Generation Prompt" : "互动脚本生成提示词",
        "app-code": language === "en" ? "App Code Generation Prompt" : "场景游戏生成提示词",
        "codex-build": language === "en" ? "Codex Agent Build Prompt" : "Codex Agent 构建提示词",
      };

      // Deactivate all existing templates
      if (data && data.length > 0) {
        for (const template of data) {
          if (template.isActive) {
            await fetch(`/api/prompt-templates/${template.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: template.name,
                systemPrompt: template.systemPrompt,
                userPromptTemplate: template.userPromptTemplate,
                note: template.note,
                isActive: false,
              }),
            });
          }
        }
      }

      // Create a NEW active template (archive approach)
      const versionNum = data ? data.length + 1 : 1;
      const newName = `${nameMap[aiEntry]} v${versionNum}`;
      const createRes = await fetch("/api/prompt-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiEntry,
          name: newName,
          systemPrompt: editSystemPrompt,
          userPromptTemplate: editUserPrompt,
          isActive: true,
        }),
      });
      const newTemplate = await createRes.json();

      // Update state with the newly created template
      setSavedPrompt({ systemPrompt: editSystemPrompt, userPrompt: editUserPrompt, note: "" });
      setEditing(false);
    } catch (e) {
      console.error("Failed to save prompt:", e);
    }
    setSaving(false);
  };

  // Update last call info (API 模式)
  useEffect(() => {
    if (!isCodex && apiDebugInfo && (apiDebugInfo.status === "success" || apiDebugInfo.status === "error")) {
      setLastCall({
        time: apiDebugInfo.timestamp,
        status: apiDebugInfo.status === "success" ? "success" : "error",
      });
    }
  }, [apiDebugInfo?.status, apiDebugInfo?.timestamp, isCodex]);

  // calling 状态计时器：进入 calling 时记录开始时间并每秒刷新；离开 calling 时停止
  useEffect(() => {
    if (!isCodex && apiDebugInfo?.status === "calling") {
      callingStartRef.current = Date.now();
      setCallingElapsed(0);
      const timer = setInterval(() => {
        if (callingStartRef.current) {
          setCallingElapsed(Math.floor((Date.now() - callingStartRef.current) / 1000));
        }
      }, 1000);
      return () => clearInterval(timer);
    } else {
      callingStartRef.current = null;
      setCallingElapsed(0);
    }
  }, [apiDebugInfo?.status, isCodex]);

  if (!show) return null;

  // ── STATUS 增强辅助函数 ──
  // token 数格式化：1234 → "1.2K", 12345 → "12.3K", 200 → "200"
  const formatTokens = (n?: number): string => {
    if (n == null) return "";
    if (n < 1000) return String(n);
    return `${(n / 1000).toFixed(1)}K`;
  };
  // 毫秒 → 可读时长：38000 → "38s", 65000 → "1m5s", 90000 → "1m30s"
  const formatElapsed = (ms?: number): string => {
    if (ms == null) return "";
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rest = s % 60;
    return rest === 0 ? `${m}m` : `${m}m${rest}s`;
  };

  // Codex 模式状态
  const codexStatus = codexDebug?.runStatus || '';
  const isCodexRunning = codexStatus === 'queued' || codexStatus === 'running';
  const isCodexDone = codexStatus === 'completed';
  const isCodexFailed = codexStatus === 'failed' || codexStatus === 'stopped';

  // API 模式状态
  const isCalling = !isCodex && apiDebugInfo?.status === "calling";
  const apiMeta = apiDebugInfo?.aiMeta;
  // 模型短名：去掉 provider 前缀，只保留 model 部分（如 "deepseek/deepseek-v4-flash" → "deepseek-v4-flash"）
  const modelShort = (apiDebugInfo?.model || model || "").split("/").pop() || "";

  // 拼接 STATUS 文本（API 模式）
  const buildApiStatusText = (): string => {
    if (isCalling) {
      const parts = [language === "en" ? "AI Calling" : "AI 调用中"];
      if (callingElapsed > 0) parts.push(`${callingElapsed}s`);
      if (modelShort) parts.push(modelShort);
      return parts.join(" · ");
    }
    if (lastCall) {
      const head = lastCall.status === "success"
        ? (language === "en" ? "✓ Success" : "✓ 成功")
        : (language === "en" ? "✗ Failed" : "✗ 失败");
      const parts = [head, lastCall.time];
      // 成功且有 aiMeta：附加耗时/token/续写轮次
      if (lastCall.status === "success" && apiMeta) {
        const detail: string[] = [];
        if (apiMeta.elapsedMs != null) detail.push(formatElapsed(apiMeta.elapsedMs));
        if (apiMeta.totalTokens != null) {
          detail.push(`${formatTokens(apiMeta.totalTokens)} tok`);
        } else if (apiMeta.completionTokens != null) {
          detail.push(`${formatTokens(apiMeta.completionTokens)} tok`);
        }
        if (apiMeta.continuationRounds != null && apiMeta.continuationRounds > 1) {
          detail.push(language === "en" ? `cont ${apiMeta.continuationRounds}` : `续写 ${apiMeta.continuationRounds}`);
        }
        if (detail.length > 0) parts.push(detail.join(" | "));
      }
      // 失败且有 aiMeta 的 finishReason：附加原因
      if (lastCall.status === "error" && apiMeta?.finishReason) {
        parts.push(`finish=${apiMeta.finishReason}`);
      }
      return parts.join(" · ");
    }
    return language === "en" ? "Not called yet" : "尚未调用";
  };

  const statusText = isCodex
    ? (isCodexRunning
        ? `${codexStatus}${codexDebug && codexDebug.runElapsed > 0 ? ` · ${codexDebug.runElapsed}s` : ''}`
        : isCodexDone ? (language === "en" ? "Done" : "完成") : isCodexFailed ? (language === "en" ? "Error" : "错误") : (language === "en" ? "Not started" : "未启动"))
    : buildApiStatusText();

  const statusIcon = isCodex
    ? (isCodexRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : isCodexDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : isCodexFailed ? <XCircle className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5" />)
    : isCalling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
    : lastCall?.status === "success" ? <CheckCircle2 className="w-3.5 h-3.5" />
    : lastCall?.status === "error" ? <XCircle className="w-3.5 h-3.5" />
    : <Info className="w-3.5 h-3.5" />;

  const statusColor = isCodex
    ? (isCodexRunning ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
       : isCodexDone ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
       : isCodexFailed ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
       : "bg-slate-500/10 text-slate-400 border-slate-500/20")
    : isCalling ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
    : lastCall?.status === "success" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    : lastCall?.status === "error" ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
    : "bg-slate-500/10 text-slate-400 border-slate-500/20";

  // 底部执行按钮文案
  const executeLabel = isCodex
    ? (language === "en" ? "Start Codex Build" : "启动 Codex 构建")
    : callSite === "slice"
      ? (language === "en" ? "Run Slice" : "执行切片")
      : callSite === "script"
        ? (language === "en" ? "Generate Script" : "生成脚本")
        : (language === "en" ? "Build App" : "构建应用");

  const handleExecute = () => {
    onClose();
    onExecute?.();
  };

  // provider 显示名
  const providerLabel = provider ? (getProvider(provider)?.label || provider) : "";

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />
      <div className="fixed top-0 right-0 h-full w-[520px] bg-[#0a0a0f] border-l border-white/10 z-50 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            {isCodex ? <Bot className={`w-4 h-4 ${iconColor}`} /> : <Settings className={`w-4 h-4 ${iconColor}`} />}
            <h3 className="font-bold text-sm text-white">{title}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg transition cursor-pointer">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Calling Model - 可折叠，默认收起（仅 API 模式） */}
          {!isCodex && (
            <div className="space-y-2">
              <button
                onClick={() => setModelExpanded(v => !v)}
                className="w-full flex items-center justify-between bg-[#050508] border border-white/10 rounded-lg px-3 py-2.5 hover:border-white/20 transition cursor-pointer"
              >
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Calling Model" : "调用模型"}</span>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] text-slate-300 font-mono truncate">{providerLabel} / {model}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform ${modelExpanded ? 'rotate-180' : ''}`} />
                </div>
              </button>
              {modelExpanded && (
                <div className="bg-[#050508] border border-white/10 rounded-lg p-3">
                  <ModelSelectorInline
                    callSite={callSite}
                    value={{ provider, model }}
                    onChange={onModelChange!}
                  />
                </div>
              )}
            </div>
          )}

          {/* Execution Mode - 仅 Build App API 模式 */}
          {!isCodex && callSite === "build" && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Execution Mode" : "执行模式"}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setExecMode("single")}
                  className={`px-3 py-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer flex items-center justify-center gap-1.5 ${execMode === "single" ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300" : "bg-[#050508] border-white/10 text-slate-400 hover:border-white/20"}`}
                >
                  <Play className="w-3 h-3" />
                  {language === "en" ? "Single Pass" : "单轮执行"}
                </button>
                <button
                  onClick={() => setExecMode("agent")}
                  className={`px-3 py-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer flex items-center justify-center gap-1.5 ${execMode === "agent" ? "bg-purple-500/15 border-purple-500/40 text-purple-300" : "bg-[#050508] border-white/10 text-slate-400 hover:border-white/20"}`}
                >
                  <Bot className="w-3 h-3" />
                  {language === "en" ? "Agent (Soon)" : "Agent 执行（开发中）"}
                </button>
              </div>
              {execMode === "agent" && (
                <p className="text-[9px] text-purple-400/60 italic">
                  {language === "en" ? "Agent mode: multi-stage generation (design spec → skeleton → polish). Coming soon." : "Agent 模式：分阶段生成（设计规划 → 骨架 → 视觉增强），开发中。"}
                </p>
              )}
            </div>
          )}

          {/* Codex Run ID - 仅 Codex 模式 */}
          {isCodex && codexDebug?.runId && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Run ID" : "Run ID"}</label>
              <div className="bg-[#050508] border border-white/10 rounded-lg p-3 flex items-center gap-2">
                <span className="text-[10px] font-mono text-emerald-400/80 truncate flex-1">{codexDebug.runId}</span>
                <button
                  onClick={() => { try { navigator.clipboard.writeText(codexDebug.runId); } catch {} }}
                  className="text-slate-500 hover:text-slate-300 cursor-pointer shrink-0"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Codex Run Params - 仅 Codex 模式 */}
          {isCodex && codexDebug && (codexDebug.model || codexDebug.reasoningEffort) && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Run Params" : "运行参数"}</label>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#050508] border border-white/10 rounded-lg p-2 min-w-0">
                  <div className="text-[9px] text-slate-600 mb-1">model</div>
                  <div className="text-[10px] font-mono text-emerald-300 truncate">{codexDebug.model || "-"}</div>
                </div>
                <div className="bg-[#050508] border border-white/10 rounded-lg p-2 min-w-0">
                  <div className="text-[9px] text-slate-600 mb-1">reasoning</div>
                  <div className="text-[10px] font-mono text-emerald-300 truncate">{codexDebug.reasoningEffort || "-"}</div>
                </div>
                <div className="bg-[#050508] border border-white/10 rounded-lg p-2 min-w-0">
                  <div className="text-[9px] text-slate-600 mb-1">fast</div>
                  <div className="text-[10px] font-mono text-emerald-300">{codexDebug.fastMode ? "on" : "off"}</div>
                </div>
              </div>
            </div>
          )}

          {/* Status */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Status" : "状态"}</label>
            <div className={`rounded-lg p-3 text-xs font-bold flex items-center gap-2 ${statusColor} border`}>
              {statusIcon}
              {statusText}
            </div>
          </div>

          {/* Prompt Configuration 组：Global Context + System Prompt + User Prompt + Note */}
          <div className="rounded-xl border border-white/10 overflow-hidden">
            {/* 组头：标题 + 操作按钮 */}
            <div className="flex items-center justify-between px-3 py-2 bg-white/[0.03] border-b border-white/10">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {language === "en" ? "Prompt Configuration" : "Prompt 配置"}
              </span>
              <div className="flex items-center gap-1.5">
                {editing ? (
                  <>
                    <button
                      onClick={handleLoadVersions}
                      disabled={versionListLoading}
                      className="px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-semibold hover:bg-cyan-500/20 transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
                      title={language === "en" ? "Load from saved versions" : "从已保存版本载入"}
                    >
                      <History className="w-3 h-3" />
                      {versionListLoading ? (language === "en" ? "..." : "...") : (language === "en" ? "Versions" : "版本")}
                      <ChevronDown className={`w-2.5 h-2.5 transition-transform ${versionListOpen ? "rotate-180" : ""}`} />
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-slate-400 text-[10px] font-semibold hover:bg-white/10 transition cursor-pointer flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      {language === "en" ? "Cancel" : "取消"}
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="px-2.5 py-1 rounded-md bg-purple-500/20 border border-purple-500/30 text-purple-400 text-[10px] font-semibold hover:bg-purple-500/30 transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
                    >
                      <Save className="w-3 h-3" />
                      {saving ? (language === "en" ? "Saving..." : "保存中...") : (language === "en" ? "Save" : "保存")}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleEdit}
                    className="px-2.5 py-1 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] font-semibold hover:bg-purple-500/20 transition cursor-pointer flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    {language === "en" ? "Edit" : "编辑"}
                  </button>
                )}
              </div>
            </div>

            {/* 组内容 */}
            <div className="p-3 space-y-3">
              {/* 版本选择列表 - 仅 editing + versionListOpen 时显示 */}
              {editing && versionListOpen && (
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">
                    {language === "en" ? "Saved Versions · click to activate" : "已保存版本 · 点击激活使用"}
                  </label>
                  <div className="bg-[#050508] border border-white/10 rounded-lg max-h-48 overflow-y-auto">
                    {versionList.length === 0 ? (
                      <div className="p-3 text-[10px] text-slate-600 italic text-center">
                        {language === "en" ? "No saved versions" : "暂无已保存版本"}
                      </div>
                    ) : (
                      versionList.map((tpl, i) => (
                        <div
                          key={tpl.id || i}
                          className="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/5 last:border-b-0"
                        >
                          <button
                            onClick={() => handleActivateVersion(tpl)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left hover:bg-white/5 transition cursor-pointer rounded px-1 py-0.5"
                            title={language === "en" ? "Click to activate this version" : "点击直接激活此版本"}
                          >
                            {tpl.isActive && (
                              <span className="px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[9px] font-bold shrink-0">ACTIVE</span>
                            )}
                            <span className="text-[11px] text-slate-300 truncate">{tpl.name || `v${i + 1}`}</span>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleLoadVersionToEditor(tpl)}
                              className="text-slate-500 hover:text-purple-400 transition cursor-pointer p-0.5"
                              title={language === "en" ? "Load into editor (save as new version)" : "载入到编辑框（另存为新版本）"}
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <span className="text-[9px] text-slate-600">
                              {tpl.updatedAt ? new Date(tpl.updatedAt).toLocaleString(language === "en" ? "en-US" : "zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <p className="text-[9px] text-slate-600 italic">
                    {language === "en" ? "Click a version to activate it directly. Click ✏ to load into editor for modification." : "点击版本名 = 直接激活使用；点 ✏ = 载入到编辑框修改后另存为新版本。"}
                  </p>
                </div>
              )}

              {/* Global Generation Context - 注入到 System Prompt 的全局要求（只读） */}
              {globalSettings && (
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">
                    {language === "en" ? "Global Context · injected into System Prompt" : "全局上下文 · 注入到 System Prompt"}
                  </label>
                  <div className="bg-[#050508] border border-white/5 rounded-lg p-2.5">
                    <pre className="text-[10px] text-amber-300 whitespace-pre-wrap leading-relaxed font-mono">{globalPromptBlock}</pre>
                  </div>
                  {!includeAudience && (
                    <p className="text-[9px] text-slate-600 italic">
                      {language === "en" ? "Slice phase skips audience to avoid biasing chapter structure." : "切片阶段跳过 audience，避免对目录结构产生偏置。"}
                    </p>
                  )}
                </div>
              )}

              {/* System Prompt */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">
                    {hasActualPrompt
                      ? (language === "en" ? "System Prompt · Last Call" : "System Prompt · 上次调用")
                      : (language === "en" ? "System Prompt" : "System Prompt")}
                  </label>
                  {editing && (
                    <button
                      type="button"
                      onClick={() => setExpandedField("system")}
                      className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                      title={language === "en" ? "Expand editor" : "展开编辑"}
                    >
                      <Maximize2 className="w-2.5 h-2.5" />
                      {language === "en" ? "Expand" : "展开"}
                    </button>
                  )}
                </div>
                {editing ? (
                  <textarea
                    value={editSystemPrompt}
                    onChange={e => setEditSystemPrompt(e.target.value)}
                    rows={10}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-[11px] text-white font-mono placeholder-slate-500 focus:outline-none focus:border-purple-500/50 resize-y"
                  />
                ) : (
                  <div className="bg-[#050508] border border-white/5 rounded-lg p-2.5">
                    <pre className="text-[10px] text-slate-300 whitespace-pre-wrap leading-relaxed font-mono">{displayedSystemPrompt}</pre>
                  </div>
                )}
              </div>

              {/* User Prompt */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">
                    {hasActualPrompt
                      ? (language === "en" ? "User Prompt · Last Call" : "User Prompt · 上次调用")
                      : (language === "en" ? "User Prompt" : "User Prompt")}
                  </label>
                  {editing && (
                    <button
                      type="button"
                      onClick={() => setExpandedField("user")}
                      className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                      title={language === "en" ? "Expand editor" : "展开编辑"}
                    >
                      <Maximize2 className="w-2.5 h-2.5" />
                      {language === "en" ? "Expand" : "展开"}
                    </button>
                  )}
                </div>
                {editing ? (
                  <>
                    {/* 双层叠加：透明 textarea + 高亮渲染层（onScroll 同步高亮层） */}
                    <div className="relative rounded-lg border border-white/10 overflow-hidden h-40">
                      <div
                        ref={userPromptHighlightRef}
                        className="absolute inset-0 px-3 py-2 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words pointer-events-none overflow-hidden"
                        aria-hidden="true"
                      >
                        {renderPromptWithVars(editUserPrompt || "")}
                      </div>
                      <textarea
                        ref={userPromptTextareaRef}
                        value={editUserPrompt}
                        onChange={e => setEditUserPrompt(e.target.value)}
                        onScroll={syncInlineScroll}
                        className="relative w-full h-full px-3 py-2 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words bg-white/5 focus:outline-none focus:border-purple-500/50 resize-none caret-white"
                        style={{ color: "transparent", WebkitTextFillColor: "transparent" }}
                        placeholder={language === "en" ? "User prompt template, use {{variable}} to insert variables..." : "用户指令模板，使用 {{variable}} 插入变量..."}
                        spellCheck={false}
                      />
                    </div>
                    {/* 变量按钮 */}
                    <div className="flex flex-wrap gap-1.5">
                      {getAvailableVars(language).map(v => (
                        <button
                          key={v.var}
                          onClick={() => insertVariableAtCursor(v.var)}
                          className="text-[10px] px-2 py-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                          title={v.desc}
                        >
                          {v.var}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="bg-[#050508] border border-white/5 rounded-lg p-2.5">
                    <pre className="text-[10px] text-cyan-300 whitespace-pre-wrap leading-relaxed font-mono">{displayedUserPrompt}</pre>
                  </div>
                )}
              </div>

              {/* Note (read-only, from DB) */}
              {savedPrompt?.note && !editing && (
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">{language === "en" ? "Note" : "备注"}</label>
                  <div className="bg-[#050508] border border-white/5 rounded-lg p-2.5">
                    <p className="text-[10px] text-slate-400 whitespace-pre-wrap">{savedPrompt.note}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Codex Agent 事件流 - 仅 Codex 模式 */}
          {isCodex && codexDebug && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Agent Events" : "Agent 事件流"}</label>
                <span className="text-[9px] text-slate-600">{codexDebug.events.length} {language === "en" ? "events" : "条"}</span>
              </div>
              {codexDebug.events.length > 0 ? (
                <div className="text-[10px] font-mono bg-black/30 border border-white/5 rounded-lg p-2 max-h-40 overflow-auto space-y-0.5">
                  {codexDebug.events.slice(-30).map((ev: any, i: number) => (
                    <div key={i} className="text-slate-400 leading-relaxed flex gap-1">
                      <span className="text-slate-600 shrink-0">{typeof ev.type === 'string' ? ev.type.slice(0, 12) : 'evt'}</span>
                      <span className="truncate">{typeof ev.message === 'string' ? ev.message.slice(0, 120) : typeof ev.text === 'string' ? ev.text.slice(0, 120) : JSON.stringify(ev).slice(0, 120)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[10px] text-slate-600 italic py-2 text-center">{language === "en" ? "No events yet." : "暂无事件。"}</div>
              )}
            </div>
          )}

          {/* Codex 产物列表 - 仅 Codex 模式 */}
          {isCodex && codexDebug && codexDebug.artifacts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Artifacts" : "产物文件"}</label>
                <span className="text-[9px] text-slate-600">{codexDebug.artifacts.length} {language === "en" ? "files" : "个"}</span>
              </div>
              <div className="space-y-1">
                {codexDebug.artifacts.map((art: any, i: number) => (
                  <div key={i} className="text-[10px] font-mono bg-black/30 border border-white/5 rounded px-2 py-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1 py-0.5 rounded shrink-0 ${art.name === codexDebug.artifactName ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-500'}`}>{art.name === codexDebug.artifactName ? 'used' : 'file'}</span>
                      <span className="truncate text-slate-400">{art.name}</span>
                    </div>
                    <span className="text-slate-600 shrink-0">{art.size ? `${(art.size / 1024).toFixed(1)}KB` : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Codex 原始返回 */}
          {isCodex && codexDebug && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "Codex Raw Response" : "Codex 原始返回"}</label>
                {codexDebug.rawResponse && (
                  <button
                    onClick={() => { try { navigator.clipboard.writeText(codexDebug.rawResponse); } catch {} }}
                    className="text-[9px] text-slate-500 hover:text-slate-300 flex items-center gap-0.5 cursor-pointer"
                  >
                    <Copy className="w-2.5 h-2.5" /> {language === "en" ? "Copy" : "复制"}
                  </button>
                )}
              </div>
              {codexDebug.rawResponse ? (
                <div className="bg-[#050508] border border-white/10 rounded-lg p-3 max-h-64 overflow-y-auto">
                  <pre className="text-[10px] text-emerald-300 whitespace-pre-wrap leading-relaxed font-mono">{codexDebug.rawResponse.slice(0, 3000)}{codexDebug.rawResponse.length > 3000 ? `\n\n... (${codexDebug.rawResponse.length - 3000} ${language === "en" ? "more chars" : "字符剩余"})` : ''}</pre>
                </div>
              ) : (
                <div className="text-[10px] text-slate-600 italic py-2 text-center">{language === "en" ? "No response yet." : "暂无返回。"}</div>
              )}
              {codexDebug.artifactName && (
                <div className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                  <span className="px-1 py-0.5 rounded bg-emerald-500/15">artifact</span>
                  <span className="truncate">{codexDebug.artifactName}</span>
                  <span className="text-slate-500">{language === "en" ? "(HTML downloaded)" : "(已下载 HTML)"}</span>
                </div>
              )}
            </div>
          )}

          {/* API Raw Response - 仅 API 模式 */}
          {!isCodex && apiDebugInfo && apiDebugInfo.rawResponse && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{language === "en" ? "API Raw Response" : "API 原始返回"}</label>
              <div className="bg-[#050508] border border-white/10 rounded-lg p-3 max-h-64 overflow-y-auto">
                <pre className="text-[10px] text-emerald-300 whitespace-pre-wrap leading-relaxed font-mono">{apiDebugInfo.rawResponse}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer - 执行按钮 */}
        <div className="p-4 border-t border-white/10 shrink-0">
          <button
            onClick={handleExecute}
            disabled={editing || saving}
            className="w-full px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-sm font-bold border border-cyan-400/25 shadow-[0_0_15px_rgba(6,182,212,0.3)] transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed"
          >
            <Play className="w-3.5 h-3.5" />
            {executeLabel}
          </button>
        </div>
      </div>

      {/* Expanded Prompt Editor Overlay - 全屏编辑长 prompt */}
      <ExpandedPromptEditor
        open={!!expandedField}
        onClose={() => setExpandedField(null)}
        title={expandedField === "system"
          ? (language === "en" ? "System Prompt - Expanded" : "系统指令 - 展开编辑")
          : (language === "en" ? "User Prompt Template - Expanded" : "用户指令模板 - 展开编辑")}
        value={expandedField === "system" ? editSystemPrompt : editUserPrompt}
        onChange={(v) => expandedField === "system" ? setEditSystemPrompt(v) : setEditUserPrompt(v)}
        language={language}
        showVars={expandedField === "user"}
        entryLabel={{ icon: "🤖", name: title }}
        labelColor={drawerLabelColor}
      />
    </>
  );
};

export default ApiDebugDrawer;
