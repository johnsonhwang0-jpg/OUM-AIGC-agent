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

/**
 * 构建 system prompt 末尾的全局生成上下文块。
 *
 * 措辞强化（v1.4.2）：明确"面向使用者的内容"的范围，
 * 列出具体类别，避免 AI 把代码内的 UI 文案当作"代码语言"而不受约束。
 */
export function buildGenerationContextBlock(
  settings: GenerationContextSettings,
  options: GenerationContextOptions = {},
): string {
  const audience = settings.audienceDesc.trim();
  const includeAudience = options.includeAudience !== false;

  if (settings.outputLanguage === "en") {
    return [
      "[Global Generation Requirements]",
      "1. All text ultimately shown to learners must use English, including but not limited to:",
      "   - UI copy (buttons, titles, labels, navigation)",
      "   - Hints, feedback, error messages",
      "   - Dialogue, scene descriptions, character lines",
      "   - Visible text inside HTML tags",
      "   - Code comments (if any)",
      includeAudience && audience ? `2. Target audience: ${audience}` : null,
    ].filter(Boolean).join("\n");
  }

  if (settings.outputLanguage === "zh-TW") {
    return [
      "【全域生成要求】",
      "1. 所有最終展示給學習者的文字必須使用繁體中文，包括但不限於：",
      "   - UI 文案（按鈕、標題、標籤、導航）",
      "   - 提示語、回饋語、錯誤訊息",
      "   - 對話內容、場景描述、角色台詞",
      "   - HTML 標籤內的可見文字",
      "   - 程式碼註解（如有）",
      includeAudience && audience ? `2. 目標學習者：${audience}` : null,
    ].filter(Boolean).join("\n");
  }

  return [
    "【全域生成要求】",
    "1. 所有最终展示给学习者的文字必须使用简体中文，包括但不限于：",
    "   - UI 文案（按钮、标题、标签、导航）",
    "   - 提示语、反馈语、错误消息",
    "   - 对话内容、场景描述、角色台词",
    "   - HTML 标签内的可见文本",
    "   - 代码注释（如有）",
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

/**
 * 构建 user prompt 末尾的语言约束强化提示。
 *
 * 为什么需要：LLM 注意力机制里，user prompt 末尾的指令权重最高。
 * 仅靠 system prompt 末尾的约束，容易被长 user prompt（如 8000 字教材原文）
 * 的语言风格盖过。在 user prompt 末尾再追加强制约束，形成双重注入。
 *
 * 措辞要点：
 * - 明确"代码中的 UI 文案/提示/注释"也受约束（Build App 场景 AI 容易忽略）
 * - 短促有力，一句话，不啰嗦
 */
export function buildUserPromptLanguageHint(
  settings: GenerationContextSettings,
): string {
  if (settings.outputLanguage === "en") {
    return "[Language Requirement] All content above, including UI copy, hints, feedback, and code comments, must use English.";
  }
  if (settings.outputLanguage === "zh-TW") {
    return "【語言要求】以上所有內容，包括程式碼中的 UI 文案、提示、回饋、註解，必須使用繁體中文。";
  }
  return "【语言要求】以上所有内容，包括代码中的 UI 文案、提示、反馈、注释，必须使用简体中文。";
}

/**
 * 把语言约束 hint 追加到 user prompt 末尾。
 */
export function appendLanguageHintToUserPrompt(
  userPrompt: string,
  settings: GenerationContextSettings,
): string {
  const hint = buildUserPromptLanguageHint(settings);
  return `${userPrompt.trim()}\n\n${hint}`;
}
