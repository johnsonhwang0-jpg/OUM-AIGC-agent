export type OutputLanguage = "zh-CN" | "zh-TW" | "en";

export interface GenerationContextSettings {
  outputLanguage: OutputLanguage;
  audienceDesc: string;
}

export interface GenerationContextOptions {
  includeAudience?: boolean;
}

export function normalizeAudienceDescription(description: string): string {
  return description.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function buildGenerationContextBlock(
  settings: GenerationContextSettings,
  options: GenerationContextOptions = {},
): string {
  const audience = settings.audienceDesc.trim();
  const includeAudience = options.includeAudience !== false;

  if (settings.outputLanguage === "en") {
    return [
      "[Global Generation Requirements]",
      "1. All learner-facing content must use English.",
      includeAudience && audience ? `2. Target audience: ${audience}` : null,
    ].filter(Boolean).join("\n");
  }

  if (settings.outputLanguage === "zh-TW") {
    return [
      "【全域生成要求】",
      "1. 所有面向使用者的內容必須使用繁體中文。",
      includeAudience && audience ? `2. 目標學習者：${audience}` : null,
    ].filter(Boolean).join("\n");
  }

  return [
    "【全局生成要求】",
    "1. 所有面向用户的内容必须使用简体中文。",
    includeAudience && audience ? `2. 目标学习者：${audience}` : null,
  ].filter(Boolean).join("\n");
}

export function appendGenerationContext(
  basePrompt: string,
  settings: GenerationContextSettings,
  options: GenerationContextOptions = {},
): string {
  const base = basePrompt.trim();
  const block = buildGenerationContextBlock(settings, options);
  return base ? `${base}\n\n${block}` : block;
}
