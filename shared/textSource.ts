export interface TextDirectoryItem {
  id: string;
  type: "chapter" | "section" | "subsection";
  title: string;
  page: string;
  level: number;
  sourceStart: number;
  sourceEnd: number;
}

interface TextModuleLike {
  title: string;
  coveredChapters?: string;
}

export interface SingleLessonModule extends TextModuleLike {
  id: string;
  sliceId: string;
  chapterIndex: string;
  summary: { learnedPoints: string[]; practicalProblems: string[] };
  designRationale: string;
  scriptStatus: "pending";
}

export function buildSingleLessonDirectory(fullText: string, title: string): TextDirectoryItem[] {
  if (!fullText.trim()) return [];
  return [{
    id: "text-section-1",
    type: "chapter",
    title: title.trim() || "粘贴文本课时",
    page: "",
    level: 1,
    sourceStart: 0,
    sourceEnd: fullText.length,
  }];
}

export function buildSingleLessonModule(title: string, id = `mod-text-${Date.now()}`): SingleLessonModule {
  const lessonTitle = title.trim() || "粘贴文本课时";
  return {
    id,
    sliceId: "S1",
    chapterIndex: "01",
    title: lessonTitle,
    coveredChapters: "1",
    summary: {
      learnedPoints: ["从本章节教材中提取并掌握核心知识"],
      practicalProblems: ["运用本章节内容完成互动学习任务"],
    },
    designRationale: "以用户粘贴的单章节教材为完整教学单元，直接进入内容结构化与互动设计。",
    scriptStatus: "pending",
  };
}

function cleanHeading(line: string): string | null {
  const trimmed = line.trim();
  const bracketed = trimmed.match(/^【(.+?)】$/);
  if (bracketed) return bracketed[1].trim();

  const markdown = trimmed.match(/^#{1,3}\s+(.+)$/);
  if (markdown) return markdown[1].trim();

  const numbered = trimmed.match(/^(\d+(?:\.\d+)*)[.、：:\s]+(.+)$/);
  if (numbered && trimmed.length <= 80) return `${numbered[1]}. ${numbered[2].trim()}`;

  const chineseLesson = trimmed.match(/^第\s*[\d一二三四五六七八九十百]+\s*[章节单元讲课]\s*[:：]?\s*(.*)$/);
  if (chineseLesson && trimmed.length <= 80) return trimmed;

  return null;
}

export function buildTextDirectory(fullText: string, fallbackTitle: string): TextDirectoryItem[] {
  const text = fullText.trim();
  if (!text) return [];

  const headings: Array<{ title: string; start: number }> = [];
  let offset = 0;
  for (const line of fullText.split(/\r?\n/)) {
    const title = cleanHeading(line);
    if (title) headings.push({ title, start: offset });
    offset += line.length + 1;
  }

  if (headings.length === 0) {
    return [{
      id: "text-section-1",
      type: "chapter",
      title: fallbackTitle.trim() || "粘贴文本",
      page: "",
      level: 1,
      sourceStart: 0,
      sourceEnd: fullText.length,
    }];
  }

  return headings.map((heading, index) => ({
    id: `text-section-${index + 1}`,
    type: index === 0 ? "chapter" : "section",
    title: heading.title,
    page: "",
    level: index === 0 ? 1 : 2,
    sourceStart: heading.start,
    sourceEnd: headings[index + 1]?.start ?? fullText.length,
  }));
}

export function formatPastedTextAsMarkdown(text: string): string {
  return text
    .split(/\r?\n/)
    .map(line => {
      const trimmed = line.trim();
      const bracketed = trimmed.match(/^【(.+?)】$/);
      if (bracketed) return `## ${bracketed[1].trim()}`;
      if (/^#{1,6}\s+/.test(trimmed)) return trimmed;
      if (/^\d+(?:\.\d+)*[.、：:]\s*\S+/.test(trimmed) && trimmed.length <= 80) {
        return `### ${trimmed}`;
      }
      return line;
    })
    .join("\n")
    .trim();
}

function coveredIndexes(coveredChapters: string | undefined, itemCount: number): number[] {
  const numbers = (coveredChapters || "").match(/\d+/g)?.map(Number) || [];
  if (numbers.length === 0) return Array.from({ length: itemCount }, (_, index) => index);

  const start = Math.max(1, numbers[0]);
  const end = Math.min(itemCount, numbers.length > 1 ? numbers[numbers.length - 1] : start);
  if (start > end) return Array.from({ length: itemCount }, (_, index) => index);
  return Array.from({ length: end - start + 1 }, (_, index) => start - 1 + index);
}

export function extractTextModuleContent(args: {
  fullText: string;
  module: TextModuleLike;
  directoryItems: Array<Partial<TextDirectoryItem>>;
}): { mappedRange: string; content: string } {
  const { fullText, module } = args;
  const directoryItems = args.directoryItems.filter(item =>
    typeof item.sourceStart === "number" && typeof item.sourceEnd === "number"
  );

  if (!fullText.trim()) {
    return { mappedRange: "文本内容为空", content: "### ⚠️ 暂无可提取文本" };
  }

  if (directoryItems.length === 0) {
    return {
      mappedRange: "完整文本",
      content: `# ${module.title}\n\n${formatPastedTextAsMarkdown(fullText)}`,
    };
  }

  const indexes = coveredIndexes(module.coveredChapters, directoryItems.length);
  const selected = indexes.map(index => directoryItems[index]).filter(Boolean);
  if (selected.length === 0) {
    return {
      mappedRange: "完整文本",
      content: `# ${module.title}\n\n${formatPastedTextAsMarkdown(fullText)}`,
    };
  }

  const start = selected[0].sourceStart as number;
  const end = selected[selected.length - 1].sourceEnd as number;
  const label = indexes.length === 1
    ? `文本段落 ${indexes[0] + 1}`
    : `文本段落 ${indexes[0] + 1}-${indexes[indexes.length - 1] + 1}`;

  return {
    mappedRange: label,
    content: `# ${module.title}\n\n> 来源：粘贴文本 · ${label}\n\n${formatPastedTextAsMarkdown(fullText.slice(start, end))}`,
  };
}
