type ProjectLike = {
  id?: string;
  name?: string;
  pdfFileName?: string;
  pdfData?: string | null;
  bookTitle?: string;
  bookContentText?: string;
  directoryItems?: string;
  modules?: string;
  aiMeta?: string;
  rawBlueprintData?: string;
  executionMode?: string;
  pdfPageOffset?: number;
  createdAt?: string;
  updatedAt?: string;
};

function countJsonArray(raw: string | undefined): number {
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function summarizeProjectForLog(project: ProjectLike | null | undefined) {
  if (!project) return null;
  return {
    id: project.id,
    name: project.name,
    pdfFileName: project.pdfFileName,
    hasPdfData: !!project.pdfData,
    bookTitle: project.bookTitle,
    bookContentTextLength: project.bookContentText?.length || 0,
    directoryItemsLength: project.directoryItems?.length || 0,
    directoryItemCount: countJsonArray(project.directoryItems),
    modulesLength: project.modules?.length || 0,
    moduleCount: countJsonArray(project.modules),
    aiMetaLength: project.aiMeta?.length || 0,
    rawBlueprintDataLength: project.rawBlueprintData?.length || 0,
    executionMode: project.executionMode,
    pdfPageOffset: project.pdfPageOffset,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export function formatProjectSummaryForLog(project: ProjectLike | null | undefined): string {
  const summary = summarizeProjectForLog(project);
  if (!summary) return "not_found";

  return [
    `id=${summary.id || ""}`,
    `name=${JSON.stringify(summary.name || "")}`,
    `pdf=${summary.hasPdfData ? "yes" : "no"}`,
    `bookText=${summary.bookContentTextLength}`,
    `directory=${summary.directoryItemCount}/${summary.directoryItemsLength}`,
    `modules=${summary.moduleCount}/${summary.modulesLength}`,
    `aiMeta=${summary.aiMetaLength}`,
    `rawBlueprint=${summary.rawBlueprintDataLength}`,
    `offset=${summary.pdfPageOffset ?? 0}`,
  ].join(" ");
}
