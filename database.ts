import initSqlJs, { Database } from "sql.js";
import fs from "fs";
import path from "path";
import { normalizeAudienceDescription } from "./generation-context.js";
import {
  AI_ENTRY_CALL_SITES,
  DEFAULT_AI_ENTRY_MODEL_SELECTION,
  normalizeAiEntryModelSelection,
  type AiEntryCallSite,
  type AiEntryModelSelection,
} from "./ai-entry-model-settings.js";

let db: Database | null = null;
const DB_PATH = path.join(process.cwd(), "booktogame.db");
const DB_BACKUP_DIR = path.join(process.cwd(), ".db-backups");

// 数据库 schema 版本号，每次修改 schema 时递增
const CURRENT_SCHEMA_VERSION = 9;

/**
 * 在修改数据库 schema 前创建备份
 * 防止 schema 迁移失败导致数据丢失
 */
function backupDatabaseBeforeMigration(database: Database): void {
  if (!fs.existsSync(DB_BACKUP_DIR)) {
    fs.mkdirSync(DB_BACKUP_DIR, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(DB_BACKUP_DIR, `booktogame-backup-${timestamp}.db`);

  try {
    const data = database.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(backupPath, buffer);
    console.log(`💾 数据库迁移前已备份到: ${backupPath}`);
  } catch (e) {
    console.error("⚠️ 数据库备份失败:", e);
  }
}

/**
 * 获取当前数据库 schema 版本
 */
function getSchemaVersion(database: Database): number {
  try {
    const result = database.exec(`SELECT value FROM schema_version WHERE key = 'version'`);
    if (result.length > 0 && result[0].values.length > 0) {
      return result[0].values[0][0] as number;
    }
  } catch (e) {
    // schema_version 表不存在
  }
  return 0;
}

/**
 * 设置数据库 schema 版本
 */
function setSchemaVersion(database: Database, version: number): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS schema_version (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    )
  `);
  database.run(`INSERT OR REPLACE INTO schema_version (key, value) VALUES ('version', ?)`, [version]);
  saveDatabase(database);
}

/**
 * 安全地执行 ALTER TABLE 迁移
 */
function safeAlter(database: Database, sql: string, description: string): void {
  try {
    database.run(sql);
    console.log(`✅ 迁移成功: ${description}`);
  } catch (e: any) {
    // 列已存在或其他错误，静默忽略
    console.log(`⏭️  跳过迁移: ${description} (${e.message})`);
  }
}

export interface Project {
  id: string;
  name: string;
  pdfFileName: string;
  pdfData: string | null;
  bookTitle: string;
  bookContentText: string;
  directoryItems: string;
  modules: string;
  aiMeta: string; // AI调用元数据 JSON
  rawBlueprintData: string; // AI返回的原始切片数据 JSON
  executionMode?: "auto" | "manual"; // 项目级执行模式偏好
  pdfPageOffset?: number; // 印刷页→物理页偏移量（前端 calculateAutoPageOffset 算出后存 DB）
  sourceType?: "pdf" | "text";
  createdAt: string;
  updatedAt: string;
}

export interface ModuleScript {
  id: string;
  projectId: string;
  moduleId: string;
  script: string;
  createdAt: string;
}

export interface ExtractedContent {
  id: string;
  projectId: string;
  moduleId: string;
  content: string;
  createdAt: string;
}

export interface GeneratedAppCode {
  id: string;
  projectId: string;
  moduleId: string;
  code: string;
  createdAt: string;
}

export interface PromptTemplate {
  id: string;
  aiEntry: string; // "smart-split" | "script-gen" | "app-code"
  name: string;
  systemPrompt: string | null;
  userPromptTemplate: string | null;
  isActive: boolean;
  note: string | null; // 备注：记录测试效果、为什么好/不好
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  id: string;
  promptTemplateId: string;
  systemPrompt: string | null;
  userPromptTemplate: string | null;
  version: number;
  note: string | null;
  effectRating: string | null;
  createdAt: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  modelId: string;
  apiKey: string | null;
  baseUrl: string | null;
  maxTokens: number;
  temperature: number;
  topP: number;
  promptTemplateId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AiEntryModelSetting extends AiEntryModelSelection {
  callSite: AiEntryCallSite;
  updatedAt: string;
}

export type OutputLanguage = "zh-CN" | "zh-TW" | "en";

export interface AudienceProfile {
  id: string;
  description: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface GlobalGenerationSettings {
  outputLanguage: OutputLanguage;
  audienceProfileId: string | null;
  audienceDesc: string;
  updatedAt: string | null;
}

// ==================== API Key（provider 级别）====================
// 一个 API Key 对应一个 provider，可调用该 provider 下所有可用模型。
// 具体用哪个 model + prompt 在调用入口的配置面板选择，不在这里绑定。
// 不含 name / isActive：标识用 provider label，启用状态在调用入口决定。
export interface ApiKey {
  id: string;
  provider: string;       // deepseek | qwen | minimax | gemini | openai
  apiKey: string;         // 明文存储（阶段 1）；阶段 1 后半场做 DB 加密
  baseUrl: string | null;  // 可选，覆盖 provider 默认 endpoint
  createdAt: string;
  updatedAt: string;
}

// Codex CLI 配置（与 api_keys 完全独立，单条全局配置）
// 与 Model API 的差异：单 token 认证、固定 base URL、无 provider/model 概念、
// 有 sandbox/timeout/skills 等 Codex 专属参数。
export interface CodexConfig {
  id: string;
  token: string;           // Bearer token，明文存储（与 api_keys 一致策略）
  defaultSandbox: "read-only" | "workspace-write";  // 默认 read-only
  defaultTimeoutSeconds: number;  // 30-1800，默认 120
  defaultSkills: string;   // 逗号分隔的 skill 名（如 "$using-superpowers,$test-driven-development"），可为空
  defaultModel: string;    // Codex API model，默认 gpt-5.5
  defaultReasoningEffort: "low" | "medium" | "high" | "xhigh"; // 默认 medium
  fastMode: boolean;       // 是否启用 Codex API fast_mode，默认 false
  createdAt: string;
  updatedAt: string;
}

// ==================== 自动化编排 ====================

export type AutomationJobStatus = "pending" | "running" | "paused" | "completed" | "partial" | "cancelled" | "failed";
export type AutomationTaskStage = "extract" | "script" | "app-code";
export type AutomationTaskStatus = "pending" | "running" | "completed" | "failed" | "skipped";

export interface AutomationJob {
  id: string;
  projectId: string;
  status: AutomationJobStatus;
  totalSlices: number;
  completedSlices: number;
  failedSlices: number;
  concurrency: number;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationTask {
  id: string;
  jobId: string;
  projectId: string;
  moduleId: string;
  sliceId: string | null;
  sliceTitle: string | null;
  stage: AutomationTaskStage;
  status: AutomationTaskStatus;
  attempts: number;
  maxAttempts: number;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

async function initDatabase(): Promise<Database> {
  const SQL = await initSqlJs();

  let database: Database;

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    database = new SQL.Database(buffer);
    console.log("📁 数据库已加载:", DB_PATH);
  } else {
    database = new SQL.Database();
    console.log("🆕 创建新数据库:", DB_PATH);
  }

  // 创建基础表
  database.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      pdfFileName TEXT,
      pdfData TEXT,
      bookTitle TEXT,
      bookContentText TEXT,
      directoryItems TEXT,
      modules TEXT,
      aiMeta TEXT,
      rawBlueprintData TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS module_scripts (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      moduleId TEXT NOT NULL,
      script TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_scripts_project ON module_scripts(projectId)`);
  // 加唯一索引前清理存量重复行：每个 (projectId, moduleId) 只保留最新一行
  // 此前 saveModuleScript 每次生成新 id + INSERT OR REPLACE 不触发替换 → 重复行累积
  database.run(`
    DELETE FROM module_scripts WHERE id NOT IN (
      SELECT id FROM module_scripts s1
      WHERE s1.createdAt = (
        SELECT MAX(s2.createdAt) FROM module_scripts s2
        WHERE s2.projectId = s1.projectId AND s2.moduleId = s1.moduleId
      )
    )
  `);
  database.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_scripts_project_module ON module_scripts(projectId, moduleId)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS extracted_content (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      moduleId TEXT NOT NULL,
      content TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_extracted_project ON extracted_content(projectId)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS generated_app_code (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      moduleId TEXT NOT NULL,
      code TEXT,
      createdAt TEXT NOT NULL,
      versionName TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT '',
      isActive INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  // 兼容老库：为已存在的表补齐新字段（CREATE TABLE IF NOT EXISTS 不会添加新列）
  try {
    database.run(`ALTER TABLE generated_app_code ADD COLUMN versionName TEXT NOT NULL DEFAULT ''`);
  } catch {}
  try {
    database.run(`ALTER TABLE generated_app_code ADD COLUMN model TEXT NOT NULL DEFAULT ''`);
  } catch {}
  try {
    database.run(`ALTER TABLE generated_app_code ADD COLUMN isActive INTEGER NOT NULL DEFAULT 0`);
  } catch {}

  // 老数据迁移：把每条记录标记为 active（老表里每个 module 只有一份，自然就是 active）
  database.run(`UPDATE generated_app_code SET isActive = 1 WHERE isActive = 0 AND id IN (
    SELECT MIN(id) FROM generated_app_code GROUP BY projectId, moduleId
  )`);

  // 旧唯一索引（如存在）删除，改为普通索引支持多版本
  try { database.run(`DROP INDEX IF EXISTS idx_app_code_project_module`); } catch {}
  database.run(`CREATE INDEX IF NOT EXISTS idx_app_code_project_module ON generated_app_code(projectId, moduleId)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_app_code_project ON generated_app_code(projectId)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS prompt_templates (
      id TEXT PRIMARY KEY,
      aiEntry TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL DEFAULT 'Untitled',
      systemPrompt TEXT,
      userPromptTemplate TEXT,
      isActive INTEGER DEFAULT 0,
      note TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_prompt_templates_entry ON prompt_templates(aiEntry)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS prompt_versions (
      id TEXT PRIMARY KEY,
      promptTemplateId TEXT NOT NULL,
      systemPrompt TEXT,
      userPromptTemplate TEXT,
      version INTEGER NOT NULL,
      note TEXT,
      effectRating TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (promptTemplateId) REFERENCES prompt_templates(id) ON DELETE CASCADE
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_prompt_versions_template ON prompt_versions(promptTemplateId)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS model_configs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      modelId TEXT NOT NULL,
      apiKey TEXT,
      baseUrl TEXT,
      maxTokens INTEGER DEFAULT 16000,
      temperature REAL DEFAULT 0.7,
      topP REAL DEFAULT 0.9,
      promptTemplateId TEXT,
      isActive INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (promptTemplateId) REFERENCES prompt_templates(id) ON DELETE SET NULL
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_model_configs_prompt ON model_configs(promptTemplateId)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS ai_entry_model_settings (
      callSite TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS audience_profiles (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      normalizedDescription TEXT NOT NULL UNIQUE,
      createdAt TEXT NOT NULL,
      lastUsedAt TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS global_generation_settings (
      id TEXT PRIMARY KEY,
      outputLanguage TEXT NOT NULL DEFAULT 'zh-CN',
      audienceProfileId TEXT,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (audienceProfileId) REFERENCES audience_profiles(id) ON DELETE SET NULL
    )
  `);

  // API Key 表（provider 级别，阶段 1 新增）
  // 表结构已在阶段 1 稳定，不再 DROP，避免清空用户已配置的密钥
  database.run(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      apiKey TEXT NOT NULL,
      baseUrl TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  // Codex CLI 配置表（阶段 2 新增，与 api_keys 独立）
  // 单条全局配置：id 固定为 "codex-default"，upsert 语义
  database.run(`
    CREATE TABLE IF NOT EXISTS codex_configs (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL,
      defaultSandbox TEXT NOT NULL DEFAULT 'read-only',
      defaultTimeoutSeconds INTEGER NOT NULL DEFAULT 120,
      defaultSkills TEXT NOT NULL DEFAULT '',
      defaultModel TEXT NOT NULL DEFAULT 'gpt-5.5',
      defaultReasoningEffort TEXT NOT NULL DEFAULT 'medium',
      fastMode INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  // ==================== Schema 迁移系统 ====================
  // 检查当前 schema 版本
  const currentVersion = getSchemaVersion(database);

  if (currentVersion < CURRENT_SCHEMA_VERSION) {
    console.log(`🔄 Schema 迁移: v${currentVersion} → v${CURRENT_SCHEMA_VERSION}`);
    // 迁移前先备份
    backupDatabaseBeforeMigration(database);
  }

  // v0 → v1: 添加 projects 表缺失的列
  if (currentVersion < 1) {
    safeAlter(database, `ALTER TABLE projects ADD COLUMN aiMeta TEXT`, "projects.aiMeta");
    safeAlter(database, `ALTER TABLE projects ADD COLUMN rawBlueprintData TEXT`, "projects.rawBlueprintData");
    safeAlter(database, `ALTER TABLE prompt_templates ADD COLUMN aiEntry TEXT NOT NULL DEFAULT ''`, "prompt_templates.aiEntry");
    safeAlter(database, `ALTER TABLE prompt_templates ADD COLUMN name TEXT NOT NULL DEFAULT 'Untitled'`, "prompt_templates.name");
    safeAlter(database, `ALTER TABLE prompt_templates ADD COLUMN note TEXT`, "prompt_templates.note");
    setSchemaVersion(database, 1);
  }

  // v1 → v2: 当前版本，无需额外迁移（schema 已包含所有列）
  if (currentVersion < 2) {
    // v2 的 schema 已经通过 CREATE TABLE IF NOT EXISTS 创建
    // 这里不需要额外迁移
    setSchemaVersion(database, 2);
  }

  // v2 → v3: 自动化编排（projects.executionMode + automation_jobs + automation_tasks）
  if (currentVersion < 3) {
    safeAlter(database, `ALTER TABLE projects ADD COLUMN executionMode TEXT DEFAULT 'manual'`, "projects.executionMode");

    database.run(`
      CREATE TABLE IF NOT EXISTS automation_jobs (
        id TEXT PRIMARY KEY,
        projectId TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        totalSlices INTEGER DEFAULT 0,
        completedSlices INTEGER DEFAULT 0,
        failedSlices INTEGER DEFAULT 0,
        concurrency INTEGER DEFAULT 1,
        startedAt TEXT,
        finishedAt TEXT,
        error TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);
    database.run(`CREATE INDEX IF NOT EXISTS idx_auto_jobs_project ON automation_jobs(projectId)`);

    database.run(`
      CREATE TABLE IF NOT EXISTS automation_tasks (
        id TEXT PRIMARY KEY,
        jobId TEXT NOT NULL,
        projectId TEXT NOT NULL,
        moduleId TEXT NOT NULL,
        sliceId TEXT,
        sliceTitle TEXT,
        stage TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER DEFAULT 0,
        maxAttempts INTEGER DEFAULT 3,
        startedAt TEXT,
        finishedAt TEXT,
        error TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY (jobId) REFERENCES automation_jobs(id) ON DELETE CASCADE
      )
    `);
    database.run(`CREATE INDEX IF NOT EXISTS idx_auto_tasks_job ON automation_tasks(jobId, status)`);
    setSchemaVersion(database, 3);
  }

  // v3 → v4: 保存 pdfPageOffset（印刷页→物理页偏移量）
  // 前端在解析 PDF 时通过 calculateAutoPageOffset 算出偏移量，
  // 之前只存在内存 state 里，后端 orchestrator 读不到，
  // 导致自动模式 extract 页码对不齐。此字段持久化到 DB。
  if (currentVersion < 4) {
    safeAlter(database, `ALTER TABLE projects ADD COLUMN pdfPageOffset INTEGER DEFAULT 0`, "projects.pdfPageOffset");
    setSchemaVersion(database, 4);
  }

  // v4 → v5: 版本备注表
  // VERSION_HISTORY（version.ts）只记录发版时的代码变更，
  // 用户希望对每个版本追加额外的备注（独立于 changes），
  // 这些备注由用户在前端 SystemSettings 编辑，需持久化到 DB。
  if (currentVersion < 5) {
    database.run(`
      CREATE TABLE IF NOT EXISTS version_notes (
        version TEXT PRIMARY KEY,
        note TEXT NOT NULL DEFAULT '',
        updatedAt TEXT NOT NULL
      )
    `);
    setSchemaVersion(database, 5);
  }

  // v5 → v6: 项目输入源支持 PDF 与粘贴文本
  if (currentVersion < 6) {
    safeAlter(database, `ALTER TABLE projects ADD COLUMN sourceType TEXT DEFAULT 'pdf'`, "projects.sourceType");
    setSchemaVersion(database, 6);
  }

  // v6 → v7: 全局输出语言与可复用 Audience Description 历史
  if (currentVersion < 7) {
    database.run(`
      CREATE TABLE IF NOT EXISTS audience_profiles (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        normalizedDescription TEXT NOT NULL UNIQUE,
        createdAt TEXT NOT NULL,
        lastUsedAt TEXT NOT NULL
      )
    `);
    database.run(`
      CREATE TABLE IF NOT EXISTS global_generation_settings (
        id TEXT PRIMARY KEY,
        outputLanguage TEXT NOT NULL DEFAULT 'zh-CN',
        audienceProfileId TEXT,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY (audienceProfileId) REFERENCES audience_profiles(id) ON DELETE SET NULL
      )
    `);
    setSchemaVersion(database, 7);
  }

  // v7 → v8: 三个 AI 调用入口的全局模型选择，跨浏览器共享
  if (currentVersion < 8) {
    database.run(`
      CREATE TABLE IF NOT EXISTS ai_entry_model_settings (
        callSite TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    setSchemaVersion(database, 8);
  }

  // v8 → v9: 合并 main 与本地 Codex 迁移后的兼容修复
  // 两条分支曾同时占用 v6：main 用于 projects.sourceType，本地分支用于 Codex 参数。
  // 因此这里用 safeAlter 再补齐两边字段，确保已经处在旧 v6/v8 的本地数据库也不会漏迁移。
  if (currentVersion < 9) {
    safeAlter(database, `ALTER TABLE projects ADD COLUMN sourceType TEXT DEFAULT 'pdf'`, "projects.sourceType");
    safeAlter(database, `ALTER TABLE codex_configs ADD COLUMN defaultModel TEXT NOT NULL DEFAULT 'gpt-5.5'`, "codex_configs.defaultModel");
    safeAlter(database, `ALTER TABLE codex_configs ADD COLUMN defaultReasoningEffort TEXT NOT NULL DEFAULT 'medium'`, "codex_configs.defaultReasoningEffort");
    safeAlter(database, `ALTER TABLE codex_configs ADD COLUMN fastMode INTEGER NOT NULL DEFAULT 0`, "codex_configs.fastMode");
    setSchemaVersion(database, 9);
  }

  saveDatabase(database);
  return database;
}

function saveDatabase(database: Database): void {
  const data = database.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

export async function getDatabase(): Promise<Database> {
  if (!db) {
    db = await initDatabase();
  }
  return db;
}

export async function createProject(
  name: string,
  pdfFileName?: string,
  pdfData?: string,
  bookTitle?: string,
  bookContentText?: string,
  directoryItems?: string,
  modules?: string,
  aiMeta?: string,
  rawBlueprintData?: string,
  sourceType: "pdf" | "text" = "pdf"
): Promise<Project> {
  const database = await getDatabase();
  const id = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO projects (id, name, pdfFileName, pdfData, bookTitle, bookContentText, directoryItems, modules, aiMeta, rawBlueprintData, sourceType, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      name,
      pdfFileName || null,
      pdfData || null,
      bookTitle || "",
      bookContentText || "",
      directoryItems || "",
      modules || "",
      aiMeta || "",
      rawBlueprintData || "",
      sourceType,
      now,
      now
    ]
  );

  saveDatabase(database);

  return {
    id,
    name,
    pdfFileName: pdfFileName || "",
    pdfData: pdfData || null,
    bookTitle: bookTitle || "",
    bookContentText: bookContentText || "",
    directoryItems: directoryItems || "",
    modules: modules || "",
    aiMeta: aiMeta || "",
    rawBlueprintData: rawBlueprintData || "",
    sourceType,
    createdAt: now,
    updatedAt: now
  };
}

export async function updateProject(
  id: string,
  updates: Partial<Pick<Project, "name" | "bookTitle" | "bookContentText" | "directoryItems" | "modules" | "pdfFileName" | "pdfData" | "aiMeta" | "rawBlueprintData" | "executionMode" | "pdfPageOffset" | "sourceType">>
): Promise<void> {
  const database = await getDatabase();
  const now = new Date().toISOString();

  const fields: string[] = [];
  const values: any[] = [];

  if (updates.name !== undefined) {
    fields.push("name = ?");
    values.push(updates.name);
  }
  if (updates.bookTitle !== undefined) {
    fields.push("bookTitle = ?");
    values.push(updates.bookTitle);
  }
  if (updates.bookContentText !== undefined) {
    fields.push("bookContentText = ?");
    values.push(updates.bookContentText);
  }
  if (updates.directoryItems !== undefined) {
    fields.push("directoryItems = ?");
    values.push(updates.directoryItems);
  }
  if (updates.modules !== undefined) {
    fields.push("modules = ?");
    values.push(updates.modules);
  }
  if (updates.pdfFileName !== undefined) {
    fields.push("pdfFileName = ?");
    values.push(updates.pdfFileName);
  }
  if (updates.pdfData !== undefined) {
    fields.push("pdfData = ?");
    values.push(updates.pdfData);
  }
  if (updates.aiMeta !== undefined) {
    fields.push("aiMeta = ?");
    values.push(updates.aiMeta);
  }
  if (updates.rawBlueprintData !== undefined) {
    fields.push("rawBlueprintData = ?");
    values.push(updates.rawBlueprintData);
  }
  if (updates.executionMode !== undefined) {
    fields.push("executionMode = ?");
    values.push(updates.executionMode);
  }
  if (updates.pdfPageOffset !== undefined) {
    fields.push("pdfPageOffset = ?");
    values.push(updates.pdfPageOffset);
  }
  if (updates.sourceType !== undefined) {
    fields.push("sourceType = ?");
    values.push(updates.sourceType);
  }

  if (fields.length === 0) return;

  fields.push("updatedAt = ?");
  values.push(now);
  values.push(id);

  database.run(`UPDATE projects SET ${fields.join(", ")} WHERE id = ?`, values);
  saveDatabase(database);
}

export async function updateProjectPdf(id: string, pdfFileName: string, pdfData: string): Promise<void> {
  const database = await getDatabase();
  const now = new Date().toISOString();

  database.run(
    `UPDATE projects SET pdfFileName = ?, pdfData = ?, updatedAt = ? WHERE id = ?`,
    [pdfFileName, pdfData, now, id]
  );
  saveDatabase(database);
}

export async function getProject(id: string): Promise<Project | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM projects`);

  if (result.length === 0) {
    return null;
  }

  const columns = result[0].columns;
  const idIndex = columns.indexOf("id");

  const matchingRow = result[0].values.find(row => row[idIndex] === id);

  if (!matchingRow) {
    return null;
  }

  const project: Project = {
    id: matchingRow[idIndex] as string,
    name: (matchingRow[columns.indexOf("name")] as string) || "",
    pdfFileName: (matchingRow[columns.indexOf("pdfFileName")] as string) || "",
    pdfData: matchingRow[columns.indexOf("pdfData")] as string | null,
    bookTitle: (matchingRow[columns.indexOf("bookTitle")] as string) || "",
    bookContentText: (matchingRow[columns.indexOf("bookContentText")] as string) || "",
    directoryItems: (matchingRow[columns.indexOf("directoryItems")] as string) || "",
    modules: (matchingRow[columns.indexOf("modules")] as string) || "",
    aiMeta: (matchingRow[columns.indexOf("aiMeta")] as string) || "",
    rawBlueprintData: (matchingRow[columns.indexOf("rawBlueprintData")] as string) || "",
    executionMode: ((): "auto" | "manual" => {
      const idx = columns.indexOf("executionMode");
      const val = idx >= 0 ? (matchingRow[idx] as string) : null;
      return val === "auto" ? "auto" : "manual";
    })(),
    pdfPageOffset: ((): number => {
      const idx = columns.indexOf("pdfPageOffset");
      const val = idx >= 0 ? (matchingRow[idx] as number) : 0;
      return typeof val === "number" ? val : 0;
    })(),
    sourceType: ((): "pdf" | "text" => {
      const idx = columns.indexOf("sourceType");
      return idx >= 0 && matchingRow[idx] === "text" ? "text" : "pdf";
    })(),
    createdAt: matchingRow[columns.indexOf("createdAt")] as string,
    updatedAt: matchingRow[columns.indexOf("updatedAt")] as string
  };

  return project;
}

export async function getAllProjects(): Promise<Project[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM projects ORDER BY updatedAt DESC`);

  if (result.length === 0) {
    return [];
  }

  const columns = result[0].columns;

  return result[0].values.map(row => ({
    id: row[columns.indexOf("id")] as string,
    name: row[columns.indexOf("name")] as string,
    pdfFileName: (row[columns.indexOf("pdfFileName")] as string) || "",
    pdfData: row[columns.indexOf("pdfData")] as string | null,
    bookTitle: (row[columns.indexOf("bookTitle")] as string) || "",
    bookContentText: (row[columns.indexOf("bookContentText")] as string) || "",
    directoryItems: (row[columns.indexOf("directoryItems")] as string) || "",
    modules: (row[columns.indexOf("modules")] as string) || "",
    aiMeta: (row[columns.indexOf("aiMeta")] as string) || "",
    rawBlueprintData: (row[columns.indexOf("rawBlueprintData")] as string) || "",
    executionMode: ((): "auto" | "manual" => {
      const idx = columns.indexOf("executionMode");
      const val = idx >= 0 ? (row[idx] as string) : null;
      return val === "auto" ? "auto" : "manual";
    })(),
    pdfPageOffset: ((): number => {
      const idx = columns.indexOf("pdfPageOffset");
      const val = idx >= 0 ? (row[idx] as number) : 0;
      return typeof val === "number" ? val : 0;
    })(),
    sourceType: ((): "pdf" | "text" => {
      const idx = columns.indexOf("sourceType");
      return idx >= 0 && row[idx] === "text" ? "text" : "pdf";
    })(),
    createdAt: row[columns.indexOf("createdAt")] as string,
    updatedAt: row[columns.indexOf("updatedAt")] as string
  }));
}

export async function deleteProject(id: string): Promise<void> {
  const database = await getDatabase();
  // 级联清理所有关联数据（sql.js 默认不启用外键级联，需手动删）
  database.run(`DELETE FROM module_scripts WHERE projectId = ?`, [id]);
  database.run(`DELETE FROM extracted_content WHERE projectId = ?`, [id]);
  database.run(`DELETE FROM generated_app_code WHERE projectId = ?`, [id]);
  database.run(`DELETE FROM automation_tasks WHERE projectId = ?`, [id]);
  database.run(`DELETE FROM automation_jobs WHERE projectId = ?`, [id]);
  database.run(`DELETE FROM projects WHERE id = ?`, [id]);
  saveDatabase(database);
}

export async function saveModuleScript(projectId: string, moduleId: string, script: object): Promise<void> {
  const database = await getDatabase();
  // 用 (projectId, moduleId) 派生固定 id，配合唯一索引实现真正的 UPSERT
  // 此前用 Date.now()+random 生成 id，INSERT OR REPLACE 永不冲突 → 重复行累积
  const id = `script-${projectId}-${moduleId}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO module_scripts (id, projectId, moduleId, script, createdAt)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(projectId, moduleId) DO UPDATE SET script = excluded.script, createdAt = excluded.createdAt`,
    [id, projectId, moduleId, JSON.stringify(script), now]
  );
  saveDatabase(database);
}

export async function getModuleScripts(projectId: string): Promise<ModuleScript[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM module_scripts WHERE projectId = ?`, [projectId]);

  if (result.length === 0) {
    return [];
  }

  const columns = result[0].columns;

  return result[0].values.map(row => ({
    id: row[columns.indexOf("id")] as string,
    projectId: row[columns.indexOf("projectId")] as string,
    moduleId: row[columns.indexOf("moduleId")] as string,
    script: row[columns.indexOf("script")] as string,
    createdAt: row[columns.indexOf("createdAt")] as string
  }));
}

export async function saveExtractedContent(projectId: string, moduleId: string, content: string): Promise<void> {
  const database = await getDatabase();
  const id = `extracted-${projectId}-${moduleId}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT OR REPLACE INTO extracted_content (id, projectId, moduleId, content, createdAt)
     VALUES (?, ?, ?, ?, ?)`,
    [id, projectId, moduleId, content, now]
  );
  saveDatabase(database);
}

export async function getExtractedContents(projectId: string): Promise<ExtractedContent[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM extracted_content WHERE projectId = ?`, [projectId]);

  if (result.length === 0) {
    return [];
  }

  const columns = result[0].columns;

  return result[0].values.map(row => ({
    id: row[columns.indexOf("id")] as string,
    projectId: row[columns.indexOf("projectId")] as string,
    moduleId: row[columns.indexOf("moduleId")] as string,
    content: row[columns.indexOf("content")] as string,
    createdAt: row[columns.indexOf("createdAt")] as string
  }));
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    saveDatabase(db);
    db.close();
    db = null;
  }
}

export interface AppCodeVersion {
  id: string;
  projectId: string;
  moduleId: string;
  code: string;
  createdAt: string;
  versionName: string;
  model: string;
  isActive: boolean;
}

/**
 * 保存一次新生成的 App 代码为新版本（不覆盖旧版本）。
 * 同时把该 module 下其他版本设为 inactive，新版本为 active。
 * versionName 形如 "切片名_模型名_2026-07-03 14:30"。
 */
export async function saveGeneratedAppCodeVersion(
  projectId: string,
  moduleId: string,
  code: string,
  versionName: string,
  model: string,
): Promise<AppCodeVersion> {
  const database = await getDatabase();
  const id = `appcode-${projectId}-${moduleId}-${Date.now()}`;
  const now = new Date().toISOString();

  // 先把同 module 的其他版本设为 inactive
  database.run(
    `UPDATE generated_app_code SET isActive = 0 WHERE projectId = ? AND moduleId = ?`,
    [projectId, moduleId],
  );
  // 插入新版本并标记为 active
  database.run(
    `INSERT INTO generated_app_code (id, projectId, moduleId, code, createdAt, versionName, model, isActive)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [id, projectId, moduleId, code, now, versionName, model],
  );
  saveDatabase(database);

  return {
    id,
    projectId,
    moduleId,
    code,
    createdAt: now,
    versionName,
    model,
    isActive: true,
  };
}

/**
 * 列出某 module 下所有版本（最新在前），不含 code 正文（避免传输过大）。
 */
export async function listAppCodeVersions(projectId: string, moduleId: string): Promise<Omit<AppCodeVersion, 'code'>[]> {
  const database = await getDatabase();
  const result = database.exec(
    `SELECT id, projectId, moduleId, createdAt, versionName, model, isActive
     FROM generated_app_code
     WHERE projectId = ? AND moduleId = ?
     ORDER BY createdAt DESC`,
    [projectId, moduleId],
  );

  if (result.length === 0) return [];

  const cols = result[0].columns;
  return result[0].values.map(row => ({
    id: row[cols.indexOf('id')] as string,
    projectId: row[cols.indexOf('projectId')] as string,
    moduleId: row[cols.indexOf('moduleId')] as string,
    createdAt: row[cols.indexOf('createdAt')] as string,
    versionName: row[cols.indexOf('versionName')] as string,
    model: row[cols.indexOf('model')] as string,
    isActive: Boolean(row[cols.indexOf('isActive')]),
  }));
}

/**
 * 获取指定版本的完整 code。
 */
export async function getAppCodeVersion(versionId: string): Promise<AppCodeVersion | null> {
  const database = await getDatabase();
  const result = database.exec(
    `SELECT id, projectId, moduleId, code, createdAt, versionName, model, isActive
     FROM generated_app_code WHERE id = ?`,
    [versionId],
  );

  if (result.length === 0 || result[0].values.length === 0) return null;

  const cols = result[0].columns;
  const row = result[0].values[0];
  return {
    id: row[cols.indexOf('id')] as string,
    projectId: row[cols.indexOf('projectId')] as string,
    moduleId: row[cols.indexOf('moduleId')] as string,
    code: row[cols.indexOf('code')] as string,
    createdAt: row[cols.indexOf('createdAt')] as string,
    versionName: row[cols.indexOf('versionName')] as string,
    model: row[cols.indexOf('model')] as string,
    isActive: Boolean(row[cols.indexOf('isActive')]),
  };
}

/**
 * 更新指定版本的 code（用户手动编辑后保存），不创建新版本。
 * 同时在 versionName 末尾追加 " (edited)" 标记（已含则不重复追加）。
 */
export async function updateAppCodeVersionCode(versionId: string, code: string): Promise<void> {
  const database = await getDatabase();
  // 先查当前 versionName，决定是否追加 (edited)
  const result = database.exec(
    `SELECT versionName FROM generated_app_code WHERE id = ?`,
    [versionId],
  );
  if (result.length === 0 || result[0].values.length === 0) {
    throw new Error("Version not found");
  }
  const currentName = result[0].values[0][0] as string;
  const newName = currentName.includes("(edited)")
    ? currentName
    : `${currentName} (edited)`;
  database.run(
    `UPDATE generated_app_code SET code = ?, versionName = ? WHERE id = ?`,
    [code, newName, versionId],
  );
  saveDatabase(database);
}

/**
 * 删除指定版本。若删除的是 active 版本，会把同 module 最新的一条设为 active。
 */
export async function deleteAppCodeVersion(versionId: string): Promise<void> {
  const database = await getDatabase();

  // 先查这条记录所属的 projectId/moduleId/isActive
  const result = database.exec(
    `SELECT projectId, moduleId, isActive FROM generated_app_code WHERE id = ?`,
    [versionId],
  );
  if (result.length === 0 || result[0].values.length === 0) return;

  const cols = result[0].columns;
  const row = result[0].values[0];
  const projectId = row[cols.indexOf('projectId')] as string;
  const moduleId = row[cols.indexOf('moduleId')] as string;
  const wasActive = Boolean(row[cols.indexOf('isActive')]);

  database.run(`DELETE FROM generated_app_code WHERE id = ?`, [versionId]);

  // 如果删的是 active，把同 module 剩余最新一条设为 active
  if (wasActive) {
    database.run(
      `UPDATE generated_app_code SET isActive = 1
       WHERE id = (
         SELECT id FROM generated_app_code
         WHERE projectId = ? AND moduleId = ?
         ORDER BY createdAt DESC LIMIT 1
       )`,
      [projectId, moduleId],
    );
  }
  saveDatabase(database);
}

/**
 * 把指定版本设为 active（同 module 其他版本自动 inactive）。
 */
export async function setActiveAppCodeVersion(versionId: string): Promise<void> {
  const database = await getDatabase();

  const result = database.exec(
    `SELECT projectId, moduleId FROM generated_app_code WHERE id = ?`,
    [versionId],
  );
  if (result.length === 0 || result[0].values.length === 0) return;

  const cols = result[0].columns;
  const row = result[0].values[0];
  const projectId = row[cols.indexOf('projectId')] as string;
  const moduleId = row[cols.indexOf('moduleId')] as string;

  database.run(
    `UPDATE generated_app_code SET isActive = 0 WHERE projectId = ? AND moduleId = ?`,
    [projectId, moduleId],
  );
  database.run(`UPDATE generated_app_code SET isActive = 1 WHERE id = ?`, [versionId]);
  saveDatabase(database);
}

/**
 * 兼容旧接口：返回某 module 当前 active 版本的 code（无则返回最新一条）。
 */
export async function getGeneratedAppCode(projectId: string, moduleId: string): Promise<string | null> {
  const database = await getDatabase();
  const result = database.exec(
    `SELECT code FROM generated_app_code
     WHERE projectId = ? AND moduleId = ?
     ORDER BY isActive DESC, createdAt DESC
     LIMIT 1`,
    [projectId, moduleId],
  );

  if (result.length === 0 || result[0].values.length === 0) {
    return null;
  }

  return result[0].values[0][0] as string;
}

// 批量统计：用于首页项目列表展示 slice/script/app 完成进度
// 单次 GROUP BY 查询避免 N+1 问题
export async function getProjectCountStats(projectIds: string[]): Promise<Record<string, { scriptCount: number; appCount: number }>> {
  if (projectIds.length === 0) return {};
  const database = await getDatabase();
  const result: Record<string, { scriptCount: number; appCount: number }> = {};
  for (const id of projectIds) {
    result[id] = { scriptCount: 0, appCount: 0 };
  }

  // 统计每个项目的脚本数（按 moduleId 去重，避免历史重复行干扰）
  const scriptsResult = database.exec(
    `SELECT projectId, COUNT(DISTINCT moduleId) as cnt FROM module_scripts WHERE projectId IN (${projectIds.map(() => '?').join(',')}) GROUP BY projectId`,
    projectIds
  );
  if (scriptsResult.length > 0) {
    const cols = scriptsResult[0].columns;
    for (const row of scriptsResult[0].values) {
      const pid = row[cols.indexOf("projectId")] as string;
      const cnt = row[cols.indexOf("cnt")] as number;
      if (result[pid]) result[pid].scriptCount = cnt;
    }
  }

  // 统计每个项目的 app 数（按 moduleId 去重，避免历史重复行干扰）
  const appResult = database.exec(
    `SELECT projectId, COUNT(DISTINCT moduleId) as cnt FROM generated_app_code WHERE projectId IN (${projectIds.map(() => '?').join(',')}) GROUP BY projectId`,
    projectIds
  );
  if (appResult.length > 0) {
    const cols = appResult[0].columns;
    for (const row of appResult[0].values) {
      const pid = row[cols.indexOf("projectId")] as string;
      const cnt = row[cols.indexOf("cnt")] as number;
      if (result[pid]) result[pid].appCount = cnt;
    }
  }

  return result;
}

// Prompt Template functions
export async function getGlobalGenerationSettings(): Promise<GlobalGenerationSettings> {
  const database = await getDatabase();
  const result = database.exec(`
    SELECT s.outputLanguage, s.audienceProfileId, p.description, s.updatedAt
    FROM global_generation_settings s
    LEFT JOIN audience_profiles p ON p.id = s.audienceProfileId
    WHERE s.id = 'global'
  `);

  if (result.length === 0 || result[0].values.length === 0) {
    return { outputLanguage: "zh-CN", audienceProfileId: null, audienceDesc: "", updatedAt: null };
  }

  const row = result[0].values[0];
  const language = row[0] === "zh-TW" || row[0] === "en" ? row[0] : "zh-CN";
  return {
    outputLanguage: language,
    audienceProfileId: (row[1] as string | null) || null,
    audienceDesc: (row[2] as string | null) || "",
    updatedAt: (row[3] as string | null) || null,
  };
}

export async function getAudienceProfiles(): Promise<AudienceProfile[]> {
  const database = await getDatabase();
  const result = database.exec(`
    SELECT id, description, createdAt, lastUsedAt
    FROM audience_profiles
    ORDER BY lastUsedAt DESC, createdAt DESC
  `);
  if (result.length === 0) return [];
  return result[0].values.map(row => ({
    id: row[0] as string,
    description: row[1] as string,
    createdAt: row[2] as string,
    lastUsedAt: row[3] as string,
  }));
}

export async function saveGlobalGenerationSettings(data: {
  outputLanguage: OutputLanguage;
  audienceDesc?: string;
}): Promise<GlobalGenerationSettings> {
  const database = await getDatabase();
  const outputLanguage: OutputLanguage = data.outputLanguage === "zh-TW" || data.outputLanguage === "en"
    ? data.outputLanguage
    : "zh-CN";
  const description = (data.audienceDesc || "").trim();
  const now = new Date().toISOString();
  let audienceProfileId: string | null = null;

  if (description) {
    const normalized = normalizeAudienceDescription(description);
    const existing = database.exec(
      `SELECT id FROM audience_profiles WHERE normalizedDescription = ?`,
      [normalized],
    );
    if (existing.length > 0 && existing[0].values.length > 0) {
      audienceProfileId = existing[0].values[0][0] as string;
      database.run(
        `UPDATE audience_profiles SET description = ?, lastUsedAt = ? WHERE id = ?`,
        [description, now, audienceProfileId],
      );
    } else {
      audienceProfileId = `aud-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      database.run(
        `INSERT INTO audience_profiles (id, description, normalizedDescription, createdAt, lastUsedAt) VALUES (?, ?, ?, ?, ?)`,
        [audienceProfileId, description, normalized, now, now],
      );
    }
  }

  database.run(
    `INSERT OR REPLACE INTO global_generation_settings (id, outputLanguage, audienceProfileId, updatedAt) VALUES ('global', ?, ?, ?)`,
    [outputLanguage, audienceProfileId, now],
  );
  saveDatabase(database);
  return { outputLanguage, audienceProfileId, audienceDesc: description, updatedAt: now };
}

export async function deleteAudienceProfile(id: string): Promise<boolean> {
  const database = await getDatabase();
  database.run(`UPDATE global_generation_settings SET audienceProfileId = NULL WHERE audienceProfileId = ?`, [id]);
  database.run(`DELETE FROM audience_profiles WHERE id = ?`, [id]);
  saveDatabase(database);
  return true;
}

export async function getAiEntryModelSettings(): Promise<Record<AiEntryCallSite, AiEntryModelSetting>> {
  const database = await getDatabase();
  const result = database.exec(`SELECT callSite, provider, model, updatedAt FROM ai_entry_model_settings`);
  const stored = new Map<string, AiEntryModelSetting>();
  if (result.length > 0) {
    for (const row of result[0].values) {
      const callSite = row[0] as AiEntryCallSite;
      if (AI_ENTRY_CALL_SITES.includes(callSite)) {
        stored.set(callSite, {
          callSite,
          provider: row[1] as string,
          model: row[2] as string,
          updatedAt: row[3] as string,
        });
      }
    }
  }

  return Object.fromEntries(AI_ENTRY_CALL_SITES.map(callSite => [
    callSite,
    stored.get(callSite) || {
      callSite,
      ...DEFAULT_AI_ENTRY_MODEL_SELECTION,
      updatedAt: "",
    },
  ])) as Record<AiEntryCallSite, AiEntryModelSetting>;
}

export async function getAiEntryModelSetting(callSite: AiEntryCallSite): Promise<AiEntryModelSetting> {
  const settings = await getAiEntryModelSettings();
  return settings[callSite];
}

export async function saveAiEntryModelSetting(
  callSite: AiEntryCallSite,
  selection: AiEntryModelSelection,
): Promise<AiEntryModelSetting> {
  const database = await getDatabase();
  const normalized = normalizeAiEntryModelSelection(selection);
  const updatedAt = new Date().toISOString();
  database.run(
    `INSERT INTO ai_entry_model_settings (callSite, provider, model, updatedAt) VALUES (?, ?, ?, ?)
     ON CONFLICT(callSite) DO UPDATE SET provider = excluded.provider, model = excluded.model, updatedAt = excluded.updatedAt`,
    [callSite, normalized.provider, normalized.model, updatedAt],
  );
  saveDatabase(database);
  return { callSite, ...normalized, updatedAt };
}

export async function bootstrapAiEntryModelSettings(
  preferred: Partial<Record<AiEntryCallSite, AiEntryModelSelection>> = {},
): Promise<Record<AiEntryCallSite, AiEntryModelSetting>> {
  const database = await getDatabase();
  const existing = database.exec(`SELECT callSite FROM ai_entry_model_settings`);
  const existingSites = new Set(
    existing.length > 0 ? existing[0].values.map(row => row[0] as string) : [],
  );
  const now = new Date().toISOString();

  for (const callSite of AI_ENTRY_CALL_SITES) {
    if (existingSites.has(callSite)) continue;
    const selection = normalizeAiEntryModelSelection(preferred[callSite]);
    database.run(
      `INSERT INTO ai_entry_model_settings (callSite, provider, model, updatedAt) VALUES (?, ?, ?, ?)`,
      [callSite, selection.provider, selection.model, now],
    );
  }
  saveDatabase(database);
  return getAiEntryModelSettings();
}

export async function getAllPromptTemplates(aiEntry?: string): Promise<PromptTemplate[]> {
  const database = await getDatabase();
  const query = aiEntry
    ? `SELECT * FROM prompt_templates WHERE aiEntry = ? ORDER BY isActive DESC, createdAt DESC`
    : `SELECT * FROM prompt_templates ORDER BY isActive DESC, createdAt DESC`;
  const result = database.exec(query, aiEntry ? [aiEntry] : []);

  if (result.length === 0) return [];

  return result[0].values.map((row) => ({
    id: row[0] as string,
    aiEntry: row[1] as string,
    name: row[2] as string,
    systemPrompt: row[3] as string | null,
    userPromptTemplate: row[4] as string | null,
    isActive: (row[5] as number) === 1,
    note: row[6] as string | null,
    createdAt: row[7] as string,
    updatedAt: row[8] as string,
  }));
}

export async function getPromptTemplate(id: string): Promise<PromptTemplate | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM prompt_templates WHERE id = ?`, [id]);

  if (result.length === 0 || result[0].values.length === 0) return null;

  const row = result[0].values[0];
  return {
    id: row[0] as string,
    aiEntry: row[1] as string,
    name: row[2] as string,
    systemPrompt: row[3] as string | null,
    userPromptTemplate: row[4] as string | null,
    isActive: (row[5] as number) === 1,
    note: row[6] as string | null,
    createdAt: row[7] as string,
    updatedAt: row[8] as string,
  };
}

export async function createPromptTemplate(data: {
  aiEntry: string;
  name: string;
  systemPrompt?: string;
  userPromptTemplate?: string;
  note?: string;
  isActive?: boolean;
}): Promise<PromptTemplate> {
  const database = await getDatabase();
  const id = `pt-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO prompt_templates (id, aiEntry, name, systemPrompt, userPromptTemplate, isActive, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.aiEntry,
      data.name,
      data.systemPrompt || null,
      data.userPromptTemplate || null,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : 0,
      data.note || null,
      now,
      now,
    ]
  );
  saveDatabase(database);

  return {
    id,
    aiEntry: data.aiEntry,
    name: data.name,
    systemPrompt: data.systemPrompt || null,
    userPromptTemplate: data.userPromptTemplate || null,
    isActive: data.isActive !== undefined ? data.isActive : false,
    note: data.note || null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updatePromptTemplate(id: string, data: {
  name?: string;
  systemPrompt?: string;
  userPromptTemplate?: string;
  note?: string;
  isActive?: boolean;
}): Promise<PromptTemplate | null> {
  const database = await getDatabase();
  const existing = await getPromptTemplate(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updated = {
    name: data.name ?? existing.name,
    systemPrompt: data.systemPrompt !== undefined ? data.systemPrompt : existing.systemPrompt,
    userPromptTemplate: data.userPromptTemplate !== undefined ? data.userPromptTemplate : existing.userPromptTemplate,
    note: data.note !== undefined ? data.note : existing.note,
    isActive: data.isActive !== undefined ? data.isActive : existing.isActive,
  };

  database.run(
    `UPDATE prompt_templates SET name=?, systemPrompt=?, userPromptTemplate=?, note=?, isActive=?, updatedAt=? WHERE id=?`,
    [
      updated.name,
      updated.systemPrompt,
      updated.userPromptTemplate,
      updated.note,
      updated.isActive ? 1 : 0,
      now,
      id,
    ]
  );
  // 同一 aiEntry 下互斥：设为 active 时，把同 aiEntry 其他记录设为 inactive
  if (updated.isActive) {
    database.run(
      `UPDATE prompt_templates SET isActive=0 WHERE aiEntry=? AND id != ?`,
      [existing.aiEntry, id]
    );
  }
  saveDatabase(database);

  return { ...existing, ...updated, updatedAt: now };
}

export async function deletePromptTemplate(id: string): Promise<boolean> {
  const database = await getDatabase();
  database.run(`DELETE FROM prompt_templates WHERE id = ?`, [id]);
  saveDatabase(database);
  return true;
}

// Prompt Version functions
export async function getPromptVersions(promptTemplateId: string): Promise<PromptVersion[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM prompt_versions WHERE promptTemplateId = ? ORDER BY version DESC`, [promptTemplateId]);
  
  if (result.length === 0) return [];
  
  return result[0].values.map((row) => ({
    id: row[0] as string,
    promptTemplateId: row[1] as string,
    systemPrompt: row[2] as string | null,
    userPromptTemplate: row[3] as string | null,
    version: row[4] as number,
    note: row[5] as string | null,
    effectRating: row[6] as string | null,
    createdAt: row[7] as string,
  }));
}

export async function createPromptVersion(data: {
  promptTemplateId: string;
  systemPrompt?: string;
  userPromptTemplate?: string;
  version: number;
  note?: string;
  effectRating?: string;
}): Promise<PromptVersion> {
  const database = await getDatabase();
  const id = `pv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO prompt_versions (id, promptTemplateId, systemPrompt, userPromptTemplate, version, note, effectRating, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.promptTemplateId,
      data.systemPrompt || null,
      data.userPromptTemplate || null,
      data.version,
      data.note || null,
      data.effectRating || null,
      now,
    ]
  );
  saveDatabase(database);

  return {
    id,
    promptTemplateId: data.promptTemplateId,
    systemPrompt: data.systemPrompt || null,
    userPromptTemplate: data.userPromptTemplate || null,
    version: data.version,
    note: data.note || null,
    effectRating: data.effectRating || null,
    createdAt: now,
  };
}

export async function updatePromptVersion(id: string, data: {
  note?: string;
  effectRating?: string;
}): Promise<PromptVersion | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM prompt_versions WHERE id = ?`, [id]);
  if (result.length === 0 || result[0].values.length === 0) return null;

  const row = result[0].values[0];
  const existing: PromptVersion = {
    id: row[0] as string,
    promptTemplateId: row[1] as string,
    systemPrompt: row[2] as string | null,
    userPromptTemplate: row[3] as string | null,
    version: row[4] as number,
    note: row[5] as string | null,
    effectRating: row[6] as string | null,
    createdAt: row[7] as string,
  };

  database.run(
    `UPDATE prompt_versions SET note=?, effectRating=? WHERE id=?`,
    [
      data.note !== undefined ? data.note : existing.note,
      data.effectRating !== undefined ? data.effectRating : existing.effectRating,
      id,
    ]
  );
  saveDatabase(database);

  return { ...existing, note: data.note !== undefined ? data.note : existing.note, effectRating: data.effectRating !== undefined ? data.effectRating : existing.effectRating };
}

export async function deletePromptVersion(id: string): Promise<boolean> {
  const database = await getDatabase();
  database.run(`DELETE FROM prompt_versions WHERE id = ?`, [id]);
  saveDatabase(database);
  return true;
}

// Version Note functions（用户对版本历史的额外备注，独立于 VERSION_HISTORY.changes）
export interface VersionNote {
  version: string;
  note: string;
  updatedAt: string;
}

export async function getAllVersionNotes(): Promise<VersionNote[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT version, note, updatedAt FROM version_notes ORDER BY version DESC`);
  if (result.length === 0) return [];
  return result[0].values.map((row) => ({
    version: row[0] as string,
    note: row[1] as string,
    updatedAt: row[2] as string,
  }));
}

export async function setVersionNote(version: string, note: string): Promise<VersionNote> {
  const database = await getDatabase();
  const updatedAt = new Date().toISOString();
  database.run(
    `INSERT INTO version_notes (version, note, updatedAt) VALUES (?, ?, ?)
     ON CONFLICT(version) DO UPDATE SET note = excluded.note, updatedAt = excluded.updatedAt`,
    [version, note, updatedAt]
  );
  saveDatabase(database);
  return { version, note, updatedAt };
}

// Model Config functions
export async function getAllModelConfigs(): Promise<ModelConfig[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM model_configs ORDER BY createdAt DESC`);
  
  if (result.length === 0) return [];
  
  return result[0].values.map((row) => ({
    id: row[0] as string,
    name: row[1] as string,
    provider: row[2] as string,
    modelId: row[3] as string,
    apiKey: row[4] as string | null,
    baseUrl: row[5] as string | null,
    maxTokens: row[6] as number,
    temperature: row[7] as number,
    topP: row[8] as number,
    promptTemplateId: row[9] as string | null,
    isActive: (row[10] as number) === 1,
    createdAt: row[11] as string,
    updatedAt: row[12] as string,
  }));
}

export async function getModelConfig(id: string): Promise<ModelConfig | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM model_configs WHERE id = ?`, [id]);
  
  if (result.length === 0 || result[0].values.length === 0) return null;
  
  const row = result[0].values[0];
  return {
    id: row[0] as string,
    name: row[1] as string,
    provider: row[2] as string,
    modelId: row[3] as string,
    apiKey: row[4] as string | null,
    baseUrl: row[5] as string | null,
    maxTokens: row[6] as number,
    temperature: row[7] as number,
    topP: row[8] as number,
    promptTemplateId: row[9] as string | null,
    isActive: (row[10] as number) === 1,
    createdAt: row[11] as string,
    updatedAt: row[12] as string,
  };
}

export async function createModelConfig(data: {
  name: string;
  provider: string;
  modelId: string;
  apiKey?: string;
  baseUrl?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  promptTemplateId?: string;
  isActive?: boolean;
}): Promise<ModelConfig> {
  const database = await getDatabase();
  const id = `mc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO model_configs (id, name, provider, modelId, apiKey, baseUrl, maxTokens, temperature, topP, promptTemplateId, isActive, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.name,
      data.provider,
      data.modelId,
      data.apiKey || null,
      data.baseUrl || null,
      data.maxTokens || 16000,
      data.temperature || 0.7,
      data.topP || 0.9,
      data.promptTemplateId || null,
      data.isActive ? 1 : 0,
      now,
      now,
    ]
  );
  saveDatabase(database);

  return {
    id,
    name: data.name,
    provider: data.provider,
    modelId: data.modelId,
    apiKey: data.apiKey || null,
    baseUrl: data.baseUrl || null,
    maxTokens: data.maxTokens || 16000,
    temperature: data.temperature || 0.7,
    topP: data.topP || 0.9,
    promptTemplateId: data.promptTemplateId || null,
    isActive: data.isActive || false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateModelConfig(id: string, data: {
  name?: string;
  provider?: string;
  modelId?: string;
  apiKey?: string;
  baseUrl?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  promptTemplateId?: string;
  isActive?: boolean;
}): Promise<ModelConfig | null> {
  const database = await getDatabase();
  const existing = await getModelConfig(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updated = {
    name: data.name ?? existing.name,
    provider: data.provider ?? existing.provider,
    modelId: data.modelId ?? existing.modelId,
    apiKey: data.apiKey !== undefined ? data.apiKey : existing.apiKey,
    baseUrl: data.baseUrl !== undefined ? data.baseUrl : existing.baseUrl,
    maxTokens: data.maxTokens ?? existing.maxTokens,
    temperature: data.temperature ?? existing.temperature,
    topP: data.topP ?? existing.topP,
    promptTemplateId: data.promptTemplateId !== undefined ? data.promptTemplateId : existing.promptTemplateId,
    isActive: data.isActive !== undefined ? data.isActive : existing.isActive,
  };

  database.run(
    `UPDATE model_configs SET name=?, provider=?, modelId=?, apiKey=?, baseUrl=?, maxTokens=?, temperature=?, topP=?, promptTemplateId=?, isActive=?, updatedAt=? WHERE id=?`,
    [
      updated.name,
      updated.provider,
      updated.modelId,
      updated.apiKey,
      updated.baseUrl,
      updated.maxTokens,
      updated.temperature,
      updated.topP,
      updated.promptTemplateId,
      updated.isActive ? 1 : 0,
      now,
      id,
    ]
  );
  saveDatabase(database);

  return { ...updated, id, createdAt: existing.createdAt, updatedAt: now };
}

export async function deleteModelConfig(id: string): Promise<boolean> {
  const database = await getDatabase();
  database.run(`DELETE FROM model_configs WHERE id = ?`, [id]);
  saveDatabase(database);
  return true;
}

// ==================== API Key CRUD（provider 级别）====================

export async function getAllApiKeys(): Promise<ApiKey[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT id, provider, apiKey, baseUrl, createdAt, updatedAt FROM api_keys ORDER BY createdAt DESC`);
  if (result.length === 0) return [];
  return result[0].values.map((row) => ({
    id: row[0] as string,
    provider: row[1] as string,
    apiKey: row[2] as string,
    baseUrl: (row[3] as string | null) || null,
    createdAt: row[4] as string,
    updatedAt: row[5] as string,
  }));
}

export async function getApiKeyById(id: string): Promise<ApiKey | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT id, provider, apiKey, baseUrl, createdAt, updatedAt FROM api_keys WHERE id = ?`, [id]);
  if (result.length === 0 || result[0].values.length === 0) return null;
  const row = result[0].values[0];
  return {
    id: row[0] as string,
    provider: row[1] as string,
    apiKey: row[2] as string,
    baseUrl: (row[3] as string | null) || null,
    createdAt: row[4] as string,
    updatedAt: row[5] as string,
  };
}

export async function createApiKey(data: {
  provider: string;
  apiKey: string;
  baseUrl?: string | null;
}): Promise<ApiKey> {
  const database = await getDatabase();
  const id = `ak-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();
  database.run(
    `INSERT INTO api_keys (id, provider, apiKey, baseUrl, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, data.provider, data.apiKey, data.baseUrl || null, now, now]
  );
  saveDatabase(database);
  return {
    id, provider: data.provider, apiKey: data.apiKey,
    baseUrl: data.baseUrl || null, createdAt: now, updatedAt: now,
  };
}

export async function updateApiKey(id: string, data: {
  provider?: string;
  apiKey?: string;
  baseUrl?: string | null;
}): Promise<ApiKey | null> {
  const database = await getDatabase();
  const existing = await getApiKeyById(id);
  if (!existing) return null;
  const updated = {
    provider: data.provider ?? existing.provider,
    apiKey: data.apiKey !== undefined ? data.apiKey : existing.apiKey,
    baseUrl: data.baseUrl !== undefined ? data.baseUrl : existing.baseUrl,
  };
  const now = new Date().toISOString();
  database.run(
    `UPDATE api_keys SET provider=?, apiKey=?, baseUrl=?, updatedAt=? WHERE id=?`,
    [updated.provider, updated.apiKey, updated.baseUrl, now, id]
  );
  saveDatabase(database);
  return { ...existing, ...updated, updatedAt: now };
}

export async function deleteApiKey(id: string): Promise<boolean> {
  const database = await getDatabase();
  database.run(`DELETE FROM api_keys WHERE id = ?`, [id]);
  saveDatabase(database);
  return true;
}

// ==================== Codex Config CRUD（单条全局配置）====================
// 与 api_keys 不同：Codex 只有一个 token，全局唯一配置。
// 使用固定 id "codex-default"，upsert 语义：没记录就插入，有就更新。

const CODEX_CONFIG_ID = "codex-default";

export async function getCodexConfig(): Promise<CodexConfig | null> {
  const database = await getDatabase();
  const result = database.exec(
    `SELECT id, token, defaultSandbox, defaultTimeoutSeconds, defaultSkills, defaultModel, defaultReasoningEffort, fastMode, createdAt, updatedAt FROM codex_configs WHERE id = ?`,
    [CODEX_CONFIG_ID]
  );
  if (result.length === 0 || result[0].values.length === 0) return null;
  const row = result[0].values[0];
  return {
    id: row[0] as string,
    token: row[1] as string,
    defaultSandbox: row[2] as "read-only" | "workspace-write",
    defaultTimeoutSeconds: row[3] as number,
    defaultSkills: row[4] as string,
    defaultModel: row[5] as string,
    defaultReasoningEffort: row[6] as "low" | "medium" | "high" | "xhigh",
    fastMode: row[7] === 1,
    createdAt: row[8] as string,
    updatedAt: row[9] as string,
  };
}

export async function upsertCodexConfig(data: {
  token: string;
  defaultSandbox: "read-only" | "workspace-write";
  defaultTimeoutSeconds: number;
  defaultSkills: string;
  defaultModel: string;
  defaultReasoningEffort: "low" | "medium" | "high" | "xhigh";
  fastMode: boolean;
}): Promise<CodexConfig> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const existing = await getCodexConfig();

  if (existing) {
    database.run(
      `UPDATE codex_configs SET token=?, defaultSandbox=?, defaultTimeoutSeconds=?, defaultSkills=?, defaultModel=?, defaultReasoningEffort=?, fastMode=?, updatedAt=? WHERE id=?`,
      [data.token, data.defaultSandbox, data.defaultTimeoutSeconds, data.defaultSkills, data.defaultModel, data.defaultReasoningEffort, data.fastMode ? 1 : 0, now, CODEX_CONFIG_ID]
    );
    saveDatabase(database);
    return {
      ...existing,
      token: data.token,
      defaultSandbox: data.defaultSandbox,
      defaultTimeoutSeconds: data.defaultTimeoutSeconds,
      defaultSkills: data.defaultSkills,
      defaultModel: data.defaultModel,
      defaultReasoningEffort: data.defaultReasoningEffort,
      fastMode: data.fastMode,
      updatedAt: now,
    };
  }

  database.run(
    `INSERT INTO codex_configs (id, token, defaultSandbox, defaultTimeoutSeconds, defaultSkills, defaultModel, defaultReasoningEffort, fastMode, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [CODEX_CONFIG_ID, data.token, data.defaultSandbox, data.defaultTimeoutSeconds, data.defaultSkills, data.defaultModel, data.defaultReasoningEffort, data.fastMode ? 1 : 0, now, now]
  );
  saveDatabase(database);
  return {
    id: CODEX_CONFIG_ID,
    token: data.token,
    defaultSandbox: data.defaultSandbox,
    defaultTimeoutSeconds: data.defaultTimeoutSeconds,
    defaultSkills: data.defaultSkills,
    defaultModel: data.defaultModel,
    defaultReasoningEffort: data.defaultReasoningEffort,
    fastMode: data.fastMode,
    createdAt: now,
    updatedAt: now,
  };
}

export async function deleteCodexConfig(): Promise<boolean> {
  const database = await getDatabase();
  database.run(`DELETE FROM codex_configs WHERE id = ?`, [CODEX_CONFIG_ID]);
  saveDatabase(database);
  return true;
}

// ==================== 自动化编排 CRUD ====================

function rowToJob(row: any[], columns: string[]): AutomationJob {
  return {
    id: row[columns.indexOf("id")] as string,
    projectId: row[columns.indexOf("projectId")] as string,
    status: row[columns.indexOf("status")] as AutomationJobStatus,
    totalSlices: (row[columns.indexOf("totalSlices")] as number) || 0,
    completedSlices: (row[columns.indexOf("completedSlices")] as number) || 0,
    failedSlices: (row[columns.indexOf("failedSlices")] as number) || 0,
    concurrency: (row[columns.indexOf("concurrency")] as number) || 1,
    startedAt: (row[columns.indexOf("startedAt")] as string) || null,
    finishedAt: (row[columns.indexOf("finishedAt")] as string) || null,
    error: (row[columns.indexOf("error")] as string) || null,
    createdAt: row[columns.indexOf("createdAt")] as string,
    updatedAt: row[columns.indexOf("updatedAt")] as string,
  };
}

function rowToTask(row: any[], columns: string[]): AutomationTask {
  return {
    id: row[columns.indexOf("id")] as string,
    jobId: row[columns.indexOf("jobId")] as string,
    projectId: row[columns.indexOf("projectId")] as string,
    moduleId: row[columns.indexOf("moduleId")] as string,
    sliceId: (row[columns.indexOf("sliceId")] as string) || null,
    sliceTitle: (row[columns.indexOf("sliceTitle")] as string) || null,
    stage: row[columns.indexOf("stage")] as AutomationTaskStage,
    status: row[columns.indexOf("status")] as AutomationTaskStatus,
    attempts: (row[columns.indexOf("attempts")] as number) || 0,
    maxAttempts: (row[columns.indexOf("maxAttempts")] as number) || 3,
    startedAt: (row[columns.indexOf("startedAt")] as string) || null,
    finishedAt: (row[columns.indexOf("finishedAt")] as string) || null,
    error: (row[columns.indexOf("error")] as string) || null,
    createdAt: row[columns.indexOf("createdAt")] as string,
    updatedAt: row[columns.indexOf("updatedAt")] as string,
  };
}

export async function createAutomationJob(projectId: string, totalSlices: number, concurrency: number = 1): Promise<AutomationJob> {
  const database = await getDatabase();
  const id = `job-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO automation_jobs (id, projectId, status, totalSlices, completedSlices, failedSlices, concurrency, startedAt, finishedAt, error, createdAt, updatedAt)
     VALUES (?, ?, 'pending', ?, 0, 0, ?, NULL, NULL, NULL, ?, ?)`,
    [id, projectId, totalSlices, concurrency, now, now]
  );
  saveDatabase(database);

  return {
    id,
    projectId,
    status: "pending",
    totalSlices,
    completedSlices: 0,
    failedSlices: 0,
    concurrency,
    startedAt: null,
    finishedAt: null,
    error: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getAutomationJob(jobId: string): Promise<AutomationJob | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM automation_jobs WHERE id = ?`, [jobId]);
  if (result.length === 0 || result[0].values.length === 0) return null;
  return rowToJob(result[0].values[0], result[0].columns);
}

export async function getLatestAutomationJob(projectId: string): Promise<AutomationJob | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM automation_jobs WHERE projectId = ? ORDER BY createdAt DESC LIMIT 1`, [projectId]);
  if (result.length === 0 || result[0].values.length === 0) return null;
  return rowToJob(result[0].values[0], result[0].columns);
}

// 查询项目是否有活跃的自动化任务（running / paused）
// 用于内容锁定：自动任务执行期间禁止前端手工写入关键数据
export async function getActiveAutomationJob(projectId: string): Promise<AutomationJob | null> {
  const database = await getDatabase();
  const result = database.exec(
    `SELECT * FROM automation_jobs WHERE projectId = ? AND status IN ('running', 'paused') ORDER BY createdAt DESC LIMIT 1`,
    [projectId]
  );
  if (result.length === 0 || result[0].values.length === 0) return null;
  return rowToJob(result[0].values[0], result[0].columns);
}

// 批量查询多个项目的最近 automation job，避免 N+1
export async function getLatestJobsForProjects(projectIds: string[]): Promise<Record<string, AutomationJob | null>> {
  const result: Record<string, AutomationJob | null> = {};
  for (const id of projectIds) result[id] = null;
  if (projectIds.length === 0) return result;
  const database = await getDatabase();
  const placeholders = projectIds.map(() => "?").join(",");
  // 取每个项目 createdAt 最大的一条：用窗口函数或子查询。sql.js 支持 ROW_NUMBER
  const rows = database.exec(
    `SELECT * FROM (
       SELECT *, ROW_NUMBER() OVER (PARTITION BY projectId ORDER BY createdAt DESC) AS rn FROM automation_jobs
       WHERE projectId IN (${placeholders})
     ) WHERE rn = 1`,
    projectIds
  );
  if (rows.length > 0) {
    const cols = rows[0].columns;
    for (const v of rows[0].values) {
      const job = rowToJob(v, cols);
      result[job.projectId] = job;
    }
  }
  return result;
}

export async function updateAutomationJob(jobId: string, updates: Partial<AutomationJob>): Promise<void> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const fields: string[] = [];
  const values: any[] = [];

  const allowed: (keyof AutomationJob)[] = ["status", "totalSlices", "completedSlices", "failedSlices", "concurrency", "startedAt", "finishedAt", "error"];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(updates[key] as any);
    }
  }
  if (fields.length === 0) return;

  fields.push("updatedAt = ?");
  values.push(now);
  values.push(jobId);

  database.run(`UPDATE automation_jobs SET ${fields.join(", ")} WHERE id = ?`, values);
  saveDatabase(database);
}

/**
 * 启动时清理僵尸 job：server 重启意味着所有 orchestrator 进程已死，
 * DB 里残留的 running job 永远不会再推进，且会触发 projectWriteLock 锁住项目。
 * 把所有 running 的 job 标记为 failed，让前端能正常恢复（用户可重试或取消）。
 * paused 的 job 保留（用户主动暂停的，可能想恢复）。
 */
export async function recoverStaleJobs(): Promise<number> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const result = database.run(
    `UPDATE automation_jobs
     SET status = 'failed', error = 'Server restarted, job interrupted', finishedAt = ?, updatedAt = ?
     WHERE status = 'running'`,
    [now, now]
  );
  if (result.changes > 0) saveDatabase(database);
  return result.changes;
}

export async function createAutomationTask(data: {
  jobId: string;
  projectId: string;
  moduleId: string;
  sliceId?: string;
  sliceTitle?: string;
  stage: AutomationTaskStage;
  maxAttempts?: number;
}): Promise<AutomationTask> {
  const database = await getDatabase();
  const id = `task-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const now = new Date().toISOString();

  database.run(
    `INSERT INTO automation_tasks (id, jobId, projectId, moduleId, sliceId, sliceTitle, stage, status, attempts, maxAttempts, startedAt, finishedAt, error, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, NULL, NULL, NULL, ?, ?)`,
    [id, data.jobId, data.projectId, data.moduleId, data.sliceId || null, data.sliceTitle || null, data.stage, data.maxAttempts || 3, now, now]
  );
  saveDatabase(database);

  return {
    id,
    jobId: data.jobId,
    projectId: data.projectId,
    moduleId: data.moduleId,
    sliceId: data.sliceId || null,
    sliceTitle: data.sliceTitle || null,
    stage: data.stage,
    status: "pending",
    attempts: 0,
    maxAttempts: data.maxAttempts || 3,
    startedAt: null,
    finishedAt: null,
    error: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getAutomationTasksByJob(jobId: string): Promise<AutomationTask[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM automation_tasks WHERE jobId = ? ORDER BY createdAt ASC`, [jobId]);
  if (result.length === 0) return [];
  return result[0].values.map(row => rowToTask(row, result[0].columns));
}

export async function getAutomationTask(taskId: string): Promise<AutomationTask | null> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM automation_tasks WHERE id = ?`, [taskId]);
  if (result.length === 0 || result[0].values.length === 0) return null;
  return rowToTask(result[0].values[0], result[0].columns);
}

export async function updateAutomationTask(taskId: string, updates: Partial<AutomationTask>): Promise<void> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const fields: string[] = [];
  const values: any[] = [];

  const allowed: (keyof AutomationTask)[] = ["status", "attempts", "startedAt", "finishedAt", "error"];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(updates[key] as any);
    }
  }
  if (fields.length === 0) return;

  fields.push("updatedAt = ?");
  values.push(now);
  values.push(taskId);

  database.run(`UPDATE automation_tasks SET ${fields.join(", ")} WHERE id = ?`, values);
  saveDatabase(database);
}

// 获取某个切片在该 job 下的所有任务（用于断点续传：resume 时需复用已存在 task，避免创建重复）
// 此前只查 status='pending'，导致 resume 时查不到已完成/跳过的 task → 创建新 task → 计数虚高
export async function getTasksForSlice(jobId: string, moduleId: string): Promise<AutomationTask[]> {
  const database = await getDatabase();
  const result = database.exec(`SELECT * FROM automation_tasks WHERE jobId = ? AND moduleId = ? ORDER BY createdAt ASC`, [jobId, moduleId]);
  if (result.length === 0) return [];
  return result[0].values.map(row => rowToTask(row, result[0].columns));
}
