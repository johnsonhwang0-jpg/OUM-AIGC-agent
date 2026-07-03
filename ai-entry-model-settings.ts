export const AI_ENTRY_CALL_SITES = ["slice", "script", "build"] as const;

export type AiEntryCallSite = (typeof AI_ENTRY_CALL_SITES)[number];

export interface AiEntryModelSelection {
  provider: string;
  model: string;
}

export const DEFAULT_AI_ENTRY_MODEL_SELECTION: AiEntryModelSelection = {
  provider: "deepseek",
  model: "deepseek-v4-flash",
};

export function isAiEntryCallSite(value: unknown): value is AiEntryCallSite {
  return typeof value === "string" && AI_ENTRY_CALL_SITES.includes(value as AiEntryCallSite);
}

export function normalizeAiEntryModelSelection(value?: Partial<AiEntryModelSelection> | null): AiEntryModelSelection {
  const provider = value?.provider?.trim();
  const model = value?.model?.trim();
  return provider && model ? { provider, model } : { ...DEFAULT_AI_ENTRY_MODEL_SELECTION };
}
