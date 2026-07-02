export type OutputLanguage = "zh-CN" | "zh-TW" | "en";

export interface GenerationContextSettings {
  outputLanguage: OutputLanguage;
  audienceDesc: string;
}

export function normalizeAudienceDescription(description: string): string {
  return description.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function buildGenerationContextBlock(settings: GenerationContextSettings): string {
  const audience = settings.audienceDesc.trim();

  if (settings.outputLanguage === "en") {
    return [
      "[Global Generation Requirements]",
      "1. All learner-facing content must use English.",
      audience ? `2. Target audience: ${audience}` : null,
      audience ? "3. Adapt difficulty, wording, examples, roles, and interaction complexity to this target audience." : null,
      "If any language or audience requirement in the base prompt conflicts with this block, this block takes precedence.",
    ].filter(Boolean).join("\n");
  }

  if (settings.outputLanguage === "zh-TW") {
    return [
      "【全域生成要求】",
      "1. 所有面向使用者的內容必須使用繁體中文。",
      audience ? `2. 目標學習者：${audience}` : null,
      audience ? "3. 內容難度、表達方式、案例、角色設定和互動複雜度必須適合該目標學習者。" : null,
      "若 Prompt 主體中的語言或受眾要求與本區塊衝突，以本區塊為準。",
    ].filter(Boolean).join("\n");
  }

  return [
    "【全局生成要求】",
    "1. 所有面向用户的内容必须使用简体中文。",
    audience ? `2. 目标学习者：${audience}` : null,
    audience ? "3. 内容难度、表达方式、案例、角色设定和互动复杂度必须适应该目标学习者。" : null,
    "若 Prompt 主体中的语言或受众要求与本区块冲突，以本区块为准。",
  ].filter(Boolean).join("\n");
}

export function appendGenerationContext(basePrompt: string, settings: GenerationContextSettings): string {
  const base = basePrompt.trim();
  const block = buildGenerationContextBlock(settings);
  return base ? `${base}\n\n${block}` : block;
}
