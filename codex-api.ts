export type CodexSandbox = "read-only" | "workspace-write";
export type CodexReasoningEffort = "low" | "medium" | "high" | "xhigh";

export interface CodexRunConfig {
  defaultSandbox: CodexSandbox;
  defaultTimeoutSeconds: number;
  defaultSkills: string;
  defaultModel: string;
  defaultReasoningEffort: CodexReasoningEffort;
  fastMode: boolean;
}

export interface CodexRunRequestBody {
  prompt: string;
  sandbox: CodexSandbox;
  timeout_seconds: number;
  model: string;
  reasoning_effort: CodexReasoningEffort;
  fast_mode: boolean;
}

export type CodexConfigInput = Partial<Omit<CodexRunConfig, "defaultReasoningEffort">> & {
  defaultReasoningEffort?: string;
};

const DEFAULT_MODEL = "gpt-5.5";
const DEFAULT_REASONING_EFFORT: CodexReasoningEffort = "medium";
const ALLOWED_REASONING_EFFORTS = new Set<CodexReasoningEffort>(["low", "medium", "high", "xhigh"]);

export function normalizeCodexConfig(config: CodexConfigInput | null | undefined): CodexRunConfig {
  const rawReasoningEffort = String(config?.defaultReasoningEffort || DEFAULT_REASONING_EFFORT).trim().toLowerCase();
  const reasoningEffort = ALLOWED_REASONING_EFFORTS.has(rawReasoningEffort as CodexReasoningEffort)
    ? rawReasoningEffort as CodexReasoningEffort
    : DEFAULT_REASONING_EFFORT;
  const rawModel = String(config?.defaultModel || "").trim();

  return {
    defaultSandbox: config?.defaultSandbox === "workspace-write" ? "workspace-write" : "read-only",
    defaultTimeoutSeconds: Math.min(1800, Math.max(30, Number(config?.defaultTimeoutSeconds) || 120)),
    defaultSkills: typeof config?.defaultSkills === "string" ? config.defaultSkills : "",
    defaultModel: rawModel || DEFAULT_MODEL,
    defaultReasoningEffort: reasoningEffort,
    fastMode: config?.fastMode === true,
  };
}

export function buildCodexRunRequestBody(prompt: string, config: CodexRunConfig): CodexRunRequestBody {
  const normalized = normalizeCodexConfig(config);
  return {
    prompt,
    sandbox: normalized.defaultSandbox,
    timeout_seconds: normalized.defaultTimeoutSeconds,
    model: normalized.defaultModel,
    reasoning_effort: normalized.defaultReasoningEffort,
    fast_mode: normalized.fastMode,
  };
}
