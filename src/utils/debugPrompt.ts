export function resolveDisplayedPrompt(templatePrompt: string, runtimePrompt?: string): string {
  return runtimePrompt?.trim() ? runtimePrompt : templatePrompt;
}
