/**
 * 应用版本号集中管理
 *
 * 规范：
 *  - 每次完成代码修改并通过验证后，递增 patch（最后一位 +1）
 *  - 用户指定版本号时，按指定版本号更新
 *  - 同时更新 VERSION_HISTORY，记录本次变更内容
 *  - VERSION_UPDATED_AT 由 vite.config.ts 在构建/启动 dev server 时
 *    通过 define 注入 __BUILD_TIME__ 自动生成，无需手动维护
 */

// 由 vite.config.ts 的 define 注入；tsc --noEmit 时声明可见
declare const __BUILD_TIME__: string | undefined;

export const APP_VERSION = "1.5.0";
// 构建时自动注入；兜底用于非 Vite 环境（如纯 tsc）
export const VERSION_UPDATED_AT =
  typeof __BUILD_TIME__ !== "undefined"
    ? __BUILD_TIME__
    : new Date().toISOString().replace("T", " ").substring(0, 19);

export interface VersionEntry {
  version: string;
  updatedAt: string;
  /**
   * 该版本主 commit 的真实标题（通过 git log --format="%s" <hash> 获取）。
   * 例如 "feat: persist AI workflow settings across browsers"。
   * 不手写另一份摘要，与 git 历史保持一致。
   */
  note?: string;
  /**
   * 本次版本的具体变更内容（详细描述，可多条）。
   * 与 note（commit 标题）互补：note 是 git 历史的标题，changes 是面向用户的变更说明。
   */
  changes: string[];
  /**
   * 该版本对应的 git commit short hash（7 位）。
   * - 已提交版本：回填对应 commit 的 short hash
   * - 未提交版本：留空字符串，前端显示「未提交」
   * 回滚方式：git reset --hard <hash> 或 git checkout <hash>
   */
  gitCommit?: string;
}

/**
 * 版本历史（最新在前）
 */
export const VERSION_HISTORY: VersionEntry[] = [
  {
    version: "1.5.0",
    updatedAt: "2026-07-10 15:11:25 +0800",
    gitCommit: "080355f",
    note: "feat: build app visual optimization phase – exec mode selector, prompt version activation fix, language constraint hardening",
    changes: [
      "版本号进入 1.5.x：1.4.x 完成 AI 自检自修复能力建设，1.5.x 进入 Build App 视觉效果优化阶段，目标是提升生成 HTML 的视觉表现力和交互质量。",
      "ApiDebugDrawer 新增执行模式选择器（仅 Build App API 模式）：Calling Model 下方增加「单轮执行 / Agent 执行」切换按钮，Agent 模式标注开发中（分阶段生成：设计规划 → 骨架 → 视觉增强），本轮只加入口不接逻辑，为后续 agent 多阶段生成做 UI 准备。",
      "修复 Prompt 版本选择 bug：原 handleSelectVersion 只载入编辑框，handleSave 每次创建新模板，导致选择历史版本实际是复制成新版本而非激活原版本。拆分为 handleActivateVersion（PUT isActive=true 直接激活，后端自动互斥 deactivate）+ handleLoadVersionToEditor（载入编辑框另存为新版本），版本列表 UI 同步更新——点击版本名 = 直接激活使用，点 ✏ = 载入到编辑框修改后另存。",
      "语言约束强化（P0）：generation-context.ts 的 buildGenerationContextBlock 从一句话「面向使用者的内容」改为列出 5 个具体类别（UI 文案/提示语/对话内容/HTML 标签内文本/代码注释），zh-CN/zh-TW/en 三种语言各自对应措辞；新增 buildUserPromptLanguageHint + appendLanguageHintToUserPrompt，在 user prompt 末尾追加一句话强制约束，server.ts 4 个调用点（smart-split/script-gen/app-code/codex-build）双重注入 system 末尾详细列表 + user 末尾一句话，堵住 Build App 的代码语言错觉漏洞。",
      "历史数据补全：73 条 generated_app_code 记录（versionName='' 或 model=''）UPDATE 为「历史版本」/「unknown」，v1.3.15 之前覆盖式写入导致的空字段，前端不再显示「unknown · unknown」。",
    ],
  },
  {
    version: "1.4.1",
    updatedAt: "2026-07-08 11:41:01 +0800",
    gitCommit: "2669be9",
    note: "feat: build app self-check and auto-repair pipeline with iframe validation",
    changes: [
      "Build App 自检自修复能力落地（#11-#15 全部实现）：A model 生成完成后立即展示 preview，后台并行跑 iframe 运行时检测，发现错误自动调 B model 修复端点生成 ai-self-check 新版本，非阻塞通知用户，修复期间锁定代码编辑，用户可手动终止流程。",
      "#12 acorn 规则化修复增强：新增 applyRuleBasedFix 处理 5 类 JS 语法错误（缺分号/缺逗号/尾逗号/字符串未闭合/缺冒号），repairJsErrors 最多 5 轮修复循环，每轮修第一个错误后重新解析，修复记录透传到 _meta.jsRepairs，generate-app-code 端点 postProcessHtml → repairJsErrors → detectJsErrors 顺序调用。",
      "#13 iframe 运行时检测：新增 src/utils/iframeValidator.ts，在隐藏 iframe 中加载 HTML，5 类检测（JS 运行时错误 window.onerror / Promise 未捕获 unhandledrejection / DOM 元素存在性 / 渲染检查 body.scrollHeight / 轻量交互点击首个 button），sandbox=allow-scripts allow-same-origin，5s 超时兜底，独立隐藏 iframe 不影响用户已看到的 preview。",
      "#14 B model 修复端点：新增 POST /api/projects/:id/app-code-version/:versionId/repair，传原代码+错误列表给 AI，7 条修复规则 system instruction，复用完整后处理链（postProcessHtml + repairJsErrors + detectJsErrors），存为新版本 model=ai-self-check，超时 ≥ 600000ms。",
      "#15 后台非阻塞流程 UI + 锁定编辑：App.tsx 新增 triggerSelfCheckAndRepair 统一入口（iframe 检测 → 有 errors 自动调 B model → 非阻塞通知），repairStatus 状态机（idle/checking/repairing/done/cancelled/error），自检徽章 UI（amber 自检中/emerald 通过/red N 个问题）+ 可展开详情面板 + 顶部状态条（5 种状态+终止按钮+查看修复版按钮），修复期间 textarea readOnly + 保存按钮 disabled，新增版本对比入口。",
      "修复 iframe 检测永远卡在 'Running runtime checks...' 的 3 个 bug：①闭包旧值——triggerSelfCheckAndRepair 用闭包里的 selectedStep5ModuleId 判断 stillViewing 但 setState 异步值是旧的导致提前 return 且 repairStatus 没重置，改用 selfCheckModuleIdRef；②sandbox 限制——缺 allow-same-origin 导致 contentDocument 访问抛 SecurityError 检测逻辑全失效，补 allow-same-origin；③双重 load 监听——iframe.onload 和 addEventListener('load') 两个监听器逻辑混乱，合并为单个 onload handler 并在检测前先绑定 onerror + unhandledrejection。",
      "todo.md 更新：#2 #11-#15 标记已实施(v1.4.0)，#3（Debug Drawer 验证按钮）标记不再实施——被 #12 acorn 自动修复 + #13 iframe 自动检测的自动流程覆盖，手动按钮失去意义。",
      "新增 prompt_optimization.md：Prompt 优化设计文档，按 Script 和 Build App 两环节分开记录，每部分含整体愿景+优化点列表+独立优先级表，Script 6 节结构化输出方案（教学切片理解/整体流程/核心互动机制/交互流程与分镜/反馈与评估系统/UI-UX 方向建议），Build App 5 项约束（单场景一屏/状态管理/事件绑定/完成态/UI 描述模板 TBD），含 UI 偏好选择器设计和讨论记录。",
    ],
  },
  {
    version: "1.4.0",
    updatedAt: "2026-07-06 23:36:43 +0800",
    gitCommit: "5a1d968",
    note: "feat: immersive build progress UX with 3D code cube and code rain",
    changes: [
      "Build App 生成等待期 UX 升级：新增 BuildProgressStepper 组件，把原单一 spinner 升级为「2 节点 Stepper + 3D 代码立方体 + 背景代码流 + 时间显示 + 心跳文案」的沉浸式 loading，zh/en 双语适配，替代 7-8 分钟盯着 spinner 的干瘪体验。",
      "新增 CodeCube3D 组件：纯 CSS 3D 实现（perspective + transform-style: preserve-3d），中心 80px 立方体 6 面显示代码符号（</> {} () [] // ==）同时 rotateX+rotateY 8s 一周，内圈 3 个 cyan 粒子 4s、外圈 5 个紫色粒子 6s 反向轨道，地面椭圆阴影 2s 脉动，零新依赖。",
      "新增 CodeRainBackground 组件：50 行真实代码片段（function/const/DOM 操作/CSS）垂直向上 50s 无缝循环滚动，行末光标 1s 闪烁，透明度 0.10-0.15 不抢主视觉，顶/底渐变遮罩淡入淡出，营造 coding 中的氛围感。",
      "index.css 新增 7 个 keyframes：cubeRotate3D / orbitY4 / orbitY6Reverse / shadowPulse3D / faceGlow3D / codeScrollUp / caretBlink。",
      "Build App 编辑保存改为同版本更新（v1.3.15 遗留）：新增 updateAppCodeVersionCode DB 函数 + PUT /api/projects/:id/app-code-version/:versionId 端点，编辑后不创建 manual-edit 新版本，而是更新原版本 code 并在 versionName 末尾追加 (edited) 标记。",
      "todo.md 追加 #11-#15：Build App 自检自修复能力建设（Stepper / acorn 规则化修复 / iframe 检测 / B model 修复端点 / 后台非阻塞流程 UI），原 #2 自我修复机制拆分细化，#1 标记为已实施（v1.3.15）。",
      "版本号进入 1.4.x：1.3.x 完成 AI 配置与应用能力建设，1.4.x 进入 AI 自检自修复能力阶段。",
    ],
  },
  {
    version: "1.3.15",
    updatedAt: "2026-07-06 17:24:03 +0800",
    gitCommit: "438f4a0",
    note: "feat: harden build app pipeline with post-processing and timeout guards",
    changes: [
      "Build App 代码质量工程防御：新增 postProcessHtml（cheerio 解析修复标签嵌套错乱、未闭合标签、杂质内容）和 detectJsErrors（acorn 检测 <script> 块 JS 语法错误），在 generate-app-code 端点返回前调用，修复结果透传到 _meta.htmlRepairs / _meta.jsErrors。",
      "工程链路超时加固：后端 server.timeout / keepAliveTimeout 显式设为 600000ms（10 分钟），headersTimeout 设为 610000ms，避免 400-500s 的 AI 生成请求被默认 120s 超时掐断；前端 fetch 加 AbortController 10 分钟超时保护。",
      "Build App System Prompt 加固：代码默认 systemPrompt 新增 6 条输出约束（纯 HTML 无 markdown、DOMContentLoaded 包裹、try-catch 隔离、元素存在性检查、id 绑定事件、标签严格闭合且最后字符为 </html>）。",
      "提示词编辑体验优化：AIManagement 编辑弹窗和 ApiDebugDrawer 的系统指令/用户指令均支持「展开编辑」全屏 overlay；修复用户指令滚动条不同步问题（高亮层 onScroll 同步 scrollTop）；变量按钮改为光标位置插入。",
      "新增 prompt_0706.md：整理系统使用中的全部 prompt（代码默认 + DB active + 全局生成上下文），按 smart-split / script-gen / app-code / codex-build 分组，含变量映射、优先级逻辑、已知问题。",
      "合并 tangyin_dev 分支（v1.3.14 Codex 集成 + 运行时稳定性增强），零冲突自动合并。",
    ],
  },
  {
    version: "1.3.14",
    updatedAt: "2026-07-06 12:00:25 +0800",
    gitCommit: "67ec096",
    note: "feat: finalize codex integration and runtime hardening",
    changes: [
      "Codex server 全量接入：支持 model、reasoning_effort、fast_mode 参数持久化与运行时透传，前端配置页和 Debug Drawer 显示本次 Codex run 参数。",
      "增强本地运行稳定性：新增 stdio、HTTP socket 与进程级 EPIPE/ECONNRESET 防护，并将项目详情日志改为摘要化、单行化，避免大响应或断连导致 Node 进程退出。",
      "补齐 PDF 提取运行依赖：新增 Python requirements，锁定 PyMuPDF 与 pdf-oxide，降低 Step 3 本地提取因缺少 fitz/pdf_oxide 模块失败的概率。",
      "合并 main 后整理数据库迁移兼容：schema 统一到 v9，补齐 Paste Text、全局生成要求、AI 入口模型设置与 Codex 配置字段迁移。",
      "PR 前清理工程产物边界：更新 .gitignore，覆盖构建产物、环境变量、本地数据库、Agent 配置、上传/演示素材、Python/Node 缓存、日志和 IDE 文件。",
    ],
  },
  {
    version: "1.3.13",
    updatedAt: "2026-07-03 22:32:27",
    gitCommit: "837a98b",
    note: "feat: enhance AI debug STATUS, fix build app preview, unify module sidebar",
    changes: [
      "AI Config STATUS 增强：collectOpenAIStream 解析 SSE 末尾 usage chunk；callAIByProvider 返回 {content, meta}，meta 含 continuationRounds/elapsedMs/promptTokens/completionTokens/totalTokens/finishReason；ensureCompleteHtml 累加续写轮次和 token；3 个调用点 _meta.aiMeta 透传；ApiDebugDrawer STATUS 区显示计时器/模型名/token 数/续写轮次/耗时；calling 时前端计时器每秒刷新。",
      "修复 Build App Debug Drawer 显示 userPrompt 被截断 bug：calling 时去掉 markdown.substring(0, 5000) 截断；API 分支拿到 data._meta 时用真实 systemInstruction/userPrompt/aiMeta 覆盖 calling 时的预估值。",
      "Build App 生成中切换切片可正常预览其他切片：isGeneratingApp 改为 generatingModuleId（区分哪个切片在生成）；渲染层只在 selectedStep5ModuleId===generatingModuleId 时显示 spinner；生成完成时 only-if stillViewingThisModule 才 setFinalCode，避免覆盖其他切片预览；setModuleAppCodes 用 targetModuleId 避免存错切片。",
      "ModuleSidebar 组件统一 Step 3/4/5 切片列表 UI：variant prop（extract/script/build）控制状态徽章组合；build 模式下 generatingModuleId 对应切片显示 amber 闪烁「生成中」徽章。",
      "移除 AutomationPanel：删除 Automation.tsx 文件和 Step 3 的「开始自动生成」按钮，布局调整为 flex-1 占满。",
      "新增 todo.md：记录 9 项待办（代码质量优化层1-3、Debug 验证按钮、UI 风格确认阶段、自然语言修改 HTML、项目级风格一致性、单章节输入 UX、Prompt 模块化抽取）。",
    ]
  },
  {
    version: "1.3.12",
    updatedAt: "2026-07-03 16:27:07",
    gitCommit: "2f722f9",
    note: "feat: multi-version app code management, editable code view, UI refinements",
    changes: [
      "AI 调用阶段 maxTokens 调整：Slice 16384→20000、Script 6144→20000（消除必然续写，token 消耗降 3-4 倍）、Build App 32000→65000（适配 qwen3.7-max/glm-5.2 上限）。",
      "ApiDebugDrawer 去掉冗余 Mgmt 按钮；Edit 模式新增「版本」按钮，可从 Prompt Management 已保存版本中载入 systemPrompt/userPrompt 填充到编辑框（不自动保存，可继续修改）。",
      "AIManagement 4 处渐变按钮（New Prompt / Add API Key / 2 处 Modal Save）改为实色 cyan + glow，符合 UI 规范；Prompt Management 左侧栏目名称统一为切片/脚本生成/构建应用，右侧标题用 currentGroup 保持一致。",
      "Build App 多版本管理：generated_app_code 表新增 versionName/model/isActive 字段，移除覆盖式唯一索引改为多版本追加；新增 5 个 DB 函数（saveGeneratedAppCodeVersion/listAppCodeVersions/getAppCodeVersion/deleteAppCodeVersion/setActiveAppCodeVersion）；server.ts 新增版本列表/取版本/删版本/激活版本 4 个端点；orchestrator 自动模式同步改用新函数。",
      "Build App 版本切换 UI：Scene Simulation Game 顶部栏新增自定义下拉版本选择器（Preview/Code tab 左侧），每行显示「模型名·时间」，hover 显示删除按钮；支持切换版本预览、删除任意版本。",
      "Code 视图改为可编辑 textarea：Preview 基于最新 finalCode 实时渲染；新增「存为新版本」按钮，编辑后的代码可保存为 manual-edit 版本。",
      "UI-GUIDELINE.md 更新：5.6 渐变按钮改为全面禁止；新增 6.5-6.8 沉淀 Setting 页面 UI 模式（左侧导航+右侧内容、子 tab、概览卡片网格、表格）；8 项违规点状态更新。",
    ]
  },
  {
    version: "1.3.11",
    updatedAt: "2026-07-03 13:31:30",
    gitCommit: "2d5cfc3",
    note: "feat: unify AI config drawer UX across slice/script/build nodes",
    changes: [
      "统一三个 AI 节点的 setting 入口位置到按钮右侧：Slice 两处（首次切片、重新切片）的 Setting 齿轮从左侧移到 AI 按钮右侧，与 Script/Build 节点保持一致。",
      "ApiDebugDrawer 新增全局生成上下文（Global Generation Context）只读显示区块，通过 buildGenerationContextBlock 拼出实际注入 System Prompt 的文本；Slice 节点显示跳过 audience 的小字说明。",
      "ApiDebugDrawer 结构重构：Calling Model 改为可折叠（默认收起，只显示 Provider / model 摘要）；Global Context + System Prompt + User Prompt + Note 归入同一个 Prompt Configuration 容器，组头显示 Edit/Save/Cancel 操作按钮。",
      "ApiDebugDrawer 底部 Footer 从 Edit Prompt + Prompt Mgmt 改为单个执行按钮（执行切片/生成脚本/构建应用/启动 Codex 构建），点击后关闭抽屉并触发对应 onExecute 回调。",
      "Prompt Configuration 容器高度自适应：移除 Global Context/System Prompt/User Prompt 的 max-h 限制，内容自然撑开。",
      "User Prompt 编辑时支持变量标签：复用 AIManagement 的双层叠加方案（透明 textarea + 高亮渲染层 + 变量按钮），getAvailableVars 和 renderPromptWithVars 从 AIManagement 导出供 ApiDebugDrawer 复用。"
    ]
  },
  {
    version: "1.3.10",
    updatedAt: "2026-07-02 19:19:39",
    gitCommit: "4c91524",
    note: "fix: auto mode respects DB model settings, cascade delete, remove dead code",
    changes: [
      "修复自动模式（启动/恢复/重试）硬编码 deepseek-v4-flash 模型的问题：orchestrator 移除整个 model 参数透传链路，三个阶段改由 server.ts 端点统一从 ai_entry_model_settings 表读取模型，与手动模式行为一致。",
      "修复删除项目时残留孤立数据的问题：deleteProject 补齐 extracted_content 和 generated_app_code 两张表的级联删除（sql.js 默认不启用外键级联）。",
      "清理 callCodexRun 同步版死代码（约 110 行）：前端已改用 /api/codex-build/* 异步三步式，/api/generate-app-code 路由简化为纯 API 模式，消除范式不一致风险。",
      "优化 Codex 轮询间隔：queued 状态改 10s（Codex 尚未开始执行），running 状态保持 3s（保留 events 进度感知），减少长任务无意义请求。"
    ]
  },
  {
    version: "1.3.9",
    updatedAt: "2026-07-02 17:08:58",
    gitCommit: "57b36c9",
    note: "feat: persist AI workflow settings across browsers",
    changes: [
      "新增 ai_entry_model_settings 数据库表（schema v8），Slice/Script/Build 三个 AI 调用入口的 provider+model 改由服务端全局保存，解决多浏览器配置不一致问题。",
      "新增 ai-entry-model-settings.ts 共享契约：定义 valid call sites（slice/script/build）、非空规范化、默认值（deepseek/deepseek-v4-flash）和 bootstrap 合并行为。",
      "首次升级通过 POST /api/ai-entry-model-settings/bootstrap 把当前浏览器旧 localStorage 选择写入缺失行，之后所有浏览器读取同一份服务端配置；localStorage 仅作缓存兼容。",
      "server.ts 三个 AI 调用入口（parse-book/generate-script/generate-app-code）在调用前从数据库解析 provider+model，避免前端显示值与实际调用值不一致。",
      "ModelSelector/App.tsx/AIManagement 启动时触发 bootstrap，选择变更即时 PUT 到服务端；AI Management 概览从服务端加载，全新浏览器不再显示空条目。",
      "API Debug Drawer 的 Prompt 展示改为以 AI 接口 _meta.systemInstruction/_meta.userPrompt 返回的本次实际调用值为准（之前用数据库模板冒充实际值）；尚未调用时才回退显示模板，编辑模式始终只编辑模板。",
      "新增 tests/ai-entry-model-settings.test.ts 和 tests/debug-prompt.test.ts 覆盖共享契约和 Prompt 调试展示逻辑。",
    ],
  },
  {
    version: "1.3.8",
    updatedAt: "2026-07-02 13:30:12 +0800",
    gitCommit: "e500394",
    changes: [
      "Prompt Management 新增全局生成要求：Output Language 支持简体中文、繁体中文、英文，Audience Description 支持自由输入。",
      "Audience Description 自动保存历史、按规范化文本去重并按最近使用排序，可从历史复用或删除。",
      "全局生成要求统一追加到 Smart Split、Script、API Build 与 Codex Build 的最终 System Prompt，并明确覆盖 Prompt 主体中的冲突要求。",
    ],
  },
  {
    version: "1.3.7",
    updatedAt: "2026-07-02 12:52:20 +0800",
    gitCommit: "010adab",
    changes: [
      "新建项目新增 Upload PDF / Paste Text 输入来源选择，并持久化 sourceType。",
      "Paste Text 明确限定为单章节教材：不识别目录、不执行智能切片，创建唯一默认模块后跳过 Preview 与 Slice，直接进入 Extract。",
      "PDF 与 Text 使用独立提取适配器，但统一写入 extracted_content，后续 Script 与 Build App 沿用现有数据契约。",
    ],
  },
  {
    version: "1.3.6",
    updatedAt: "2026-07-01 14:41:19",
    gitCommit: "a0fba6f",
    changes: [
      "Codex Debug 改为独立小窗（drawer），复用 API 模式的 ApiDebugDrawer 组件，支持 codex-build aiEntry。",
      "Drawer 内可直接编辑 system/user prompt，保存为新版本到 Prompt Management（与 API 模式行为一致）。",
      "Codex 模式原有的内嵌展开面板替换为精简状态条（含配置/运行状态/停止按钮），详情点击齿轮图标打开 drawer。",
      "ApiDebugDrawer 扩展：codexDebug 可选 prop 传 runId/status/events/artifacts/rawResponse；codex 模式不显示 ModelSelector，改为显示 Run ID + Agent 事件流 + 产物列表 + 原始返回。",
    ],
  },
  {
    version: "1.3.5",
    updatedAt: "2026-07-01 00:00:00",
    gitCommit: "",
    changes: [
      "Codex prompt 使用修复：seedDefaults 创建时设 isActive=true（之前默认 inactive）；后端 /api/codex-build/start 加 DB 兜底，前端没传 prompt 时自动从 DB 读 active 的 codex-build prompt。",
      "Prompt Management 新增 Enable/On 切换按钮：可手动激活/停用 prompt；updatePromptTemplate 加互斥逻辑，设为 active 时自动把同 aiEntry 其他记录设为 inactive。",
    ],
  },
  {
    version: "1.3.4",
    updatedAt: "2026-07-01 14:19:09",
    gitCommit: "8dca558",
    changes: [
      "Prompt Management 左侧标签重构：3 个主组（Slice / Script Generation / Build App）替代原来的 4 个 AI_ENTRIES 平铺，Build App 组内通过 API / Codex CLI 子 tab 切换管理两套 prompt。数据层不变，仍是 4 个独立 aiEntry。",
      "Codex Debug 面板修复：之前显示 fixedPrompt（硬编码旧 API prompt），改为显示后端 start 返回的实际 systemPromptUsed + promptTextUsed（真实发给 Codex 的 codex-build prompt 摘要）。",
      "Codex 停止按钮：running 状态时构建按钮旁出现红色停止按钮，点击设置 codexAbortRef 中止前端轮询（Codex API 无 cancel 端点，服务端任务继续直到超时/完成，前端不再等待）。",
      "Events 接口容错：getCodexRunEvents 在 Codex API 返回非 200（run 刚启动 events 未产生）或网络错误时返回空数组而非抛 500，消除前端 net::ERR_ABORTED 报错。",
    ],
  },
  {
    version: "1.3.3",
    updatedAt: "2026-07-01 14:01:34",
    gitCommit: "1e1f087",
    changes: [
      "Codex Agent 范式重构（修复 ERR_ABORTED 根因）：诊断到 Codex 是异步 Agent（30s-30min），但原架构用同步 fetch 等待 + 期望 final_response 直接返回 HTML 字符串。workspace-write 模式下 Codex 会把 HTML 写到文件而非返回字符串，导致前端 extractValidHtml 找不到 <!DOCTYPE html> → 黑屏/超时。本次改为正确的 Agent 范式：①新增独立 codex-build prompt（aiEntry='codex-build'），system/user prompt 明确要求 Codex 把 HTML 写到 output/index.html，final_response 只返回文件名+简短总结；②getCodexRunResult 优先调 /artifacts 列文件 → 下载 HTML artifact 内容，fallback 到 final_response（兼容旧 LLM 范式）；③buildCodexPrompt 移除末尾的『直接输出 HTML 字符串』约束（与 Agent 范式冲突）。",
      "Prompt Management 新增 codex-build 分区：AIManagement.tsx 的 AI_ENTRIES 和 DEFAULT_PROMPTS 新增 codex-build entry（🤖 图标，emerald 色），独立 systemPrompt（agent 工作流规则：写文件到 output/、不自述 HTML、完整可运行）和 userPromptTemplate（DELIVERABLE 明确要求写 output/index.html）。前端 handleGenerateFinalApp 按 buildMode 分支加载 codex-build 或 app-code prompt，两套 prompt 完全解耦。API 模式（app-code）保持原 LLM 范式不动，作为兜底链路。",
      "Codex Debug 面板增强（events + artifacts）：新增 codexEvents/codexArtifacts/codexArtifactName 状态。轮询 status 时并行拉 /api/codex-build/:runId/events（不阻塞，失败容忍），展示 Agent 最近 15 条事件流（type + message/text）。完成后拉 /api/codex-build/:runId/artifacts 列出产物文件（名称+大小），标记实际下载的 HTML artifact。Raw Response 区显示 artifact 来源徽章（artifact output/index.html · 从产物下载 HTML）。",
      "后端新增 /api/codex-build/:runId/events 和 /api/codex-build/:runId/artifacts 两个调试接口，分别调 Codex API 的 GET /runs/{id}/events 和 GET /runs/{id}/artifacts。/api/codex-build/:runId/result 返回新增 artifactName 字段（标记 HTML 来源是 artifact 下载还是 final_response fallback）。",
    ],
  },
  {
    version: "1.3.2",
    updatedAt: "2026-07-01 13:25:45",
    gitCommit: "fba00bf",
    changes: [
      "Codex CLI 集成（阶段 2 独立配置）：新增 codex_configs 表（与 api_keys 完全独立，单条全局配置，id 固定 codex-default，upsert 语义），存储 token/defaultSandbox（read-only|workspace-write）/defaultTimeoutSeconds（30-1800，默认 120）/defaultSkills（逗号分隔的 Codex Superpowers skill 名）。新增 4 个 CRUD 函数 getCodexConfig/upsertCodexConfig/deleteCodexConfig/testCodexToken。",
      "AIManagement 新增 CodexTab：Token 输入（新建必填/编辑留空不修改）+ sandbox 下拉 + timeout 数字输入 + skills 复选框网格（预置 9 个 Codex Superpowers skills：$using-superpowers/$brainstorming/$test-driven-development/$systematic-debugging/$writing-plans/$executing-plans/$verification-before-completion/$requesting-code-review/$receiving-code-review）。顶部「测试连接」按钮调用 /api/codex-config/test 验证 token 有效性。SystemSettings 顶部 tab 从 models 改为 ai（AI），内含 models + codex 两个 channel 切换。",
      "后端 server.ts 新增 Codex API 调用：callCodexRun（同步版，用于 /api/generate-app-code?mode=codex 兼容）调用 codex-api.tangyinx.com，创建 run → 轮询状态（3s 间隔）→ 取 final_response。Prompt 拼接 skills 前缀 + system instruction + user prompt + 输出约束（强制纯 HTML 无 markdown）。新增 /api/codex-config CRUD + /api/codex-config/test 端点。",
      "Codex 异步轮询架构（修复 ERR_ABORTED）：原 /api/generate-app-code?mode=codex 同步 await 导致 HTTP 长时间 pending 被浏览器/Node 超时中止（net::ERR_ABORTED）。拆分为三段式：①POST /api/codex-build/start 创建 run 立即返回 runId；②前端每 3s 轮询 GET /api/codex-build/:runId/status 更新 queued/running/completed/failed + elapsed；③completed 后 GET /api/codex-build/:runId/result 拉取结果。服务端拆分 callCodexRun 为 startCodexRun/pollCodexRun/getCodexRunResult 三个独立函数。前端 handleGenerateFinalApp 按 buildMode 分支：codex 走异步轮询，api 保持原同步逻辑。",
      "Step 5 Build App 布局重构：移除顶部占空间的 Gamepad2 横幅，改为顶部紧凑栏（切片信息 + API/Codex 引擎切换分段按钮 + 构建按钮 + API 调试齿轮一行排列），Scene Simulation Game 用 flex-1 占满下方剩余空间。新增 codexDebugOpen（默认展开）和 lastCodexRaw（存 Codex 原始返回）状态。Codex 模式下在游戏区上方显示可折叠调试面板：runId（可复制）+ 实时状态徽章（queued/running · 12s/completed/failed）+ 发送给 Codex 的 Prompt（可复制）+ Codex 原始返回（截断 3000 字符，可复制）+ 错误信息。",
      "buildMode 切换器从 Provider 列表分离：原 Codex 混入 ModelSelector Provider 列表导致按钮变灰（buildModelConfig.model 为空时禁用）。重构为独立 buildMode 切换器（API/Codex 分段按钮），Codex 模式下按钮禁用条件改为 codexConfigured 检查，齿轮按钮始终打开 ApiDebugDrawer。",
    ],
  },
  {
    version: "1.3.1",
    updatedAt: "2026-06-30 17:32:22",
    gitCommit: "bd2f1d9",
    changes: [
      "阶段 2：动态模型选择。3 个 AI 调用入口（教材内容智能切片、生成互动脚本、开始构建）从硬编码 deepseek 模型改为用户可选 provider + model。点击调用按钮旁的齿轮图标调起 ApiDebugDrawer，原静态模型名 div 改为内嵌 ModelSelectorInline 组件，先选 provider（仅展示已配置 API Key 的厂商）再选 model（实时拉取该 provider 的可用模型列表）。",
      "新增 src/components/ModelSelector.tsx：导出 ModelSelectorInline（内联展开版，用于 ApiDebugDrawer 和 AIManagement 概览）和 loadStoredSelection/saveSelection（按 callSite 隔离的 localStorage 记忆）。3 个 callSite（slice/script/build）各自独立记忆，下次调用默认使用上次选择，未配置时回退 deepseek/deepseek-v4-flash。",
      "后端 server.ts 新增 callAIByProvider 统一调用函数：按 provider 从 api_keys 表查 key（找不到回退环境变量兼容旧配置），按 provider 拼 OpenAI 兼容 /chat/completions 端点（Gemini 走 /openai/chat/completions），保留自动续写/JSON 提取/重试逻辑。改造 /api/parse-book、/api/generate-script、/api/generate-app-code 三个端点接受 provider + model 参数，未传时回退默认值，orchestrator 自动模式不受影响。",
      "新增 src/providers.ts 共享厂商配置：PROVIDERS 常量统一管理 6 个厂商的 value/label/shortLabel/gradient/defaultBaseUrl，供 AIManagement 和 ModelSelector 复用，避免重复定义。",
      "AIManagement「AI 模型 API」tab 顶部新增「当前各调用入口使用的模型」概览卡片：3 列网格展示 slice/script/build 各自的 provider 图标 + 模型名，每张卡片右上角带编辑按钮，点击内联展开 ModelSelectorInline 直接切换模型（与 ApiDebugDrawer 共用同一 localStorage key，双向同步）。",
      "修复 API Key 丢失 bug：database.ts 初始化时 DROP TABLE IF EXISTS api_keys 语句每次重启 dev server 都清空用户已配置的密钥（阶段 1 遗留的开发期临时措施未及时删除）。改为纯 CREATE TABLE IF NOT EXISTS，密钥持久化保留。",
      "i18n：顶部「AI Management」按钮文案改为「Setting」（中英统一）。",
    ],
  },
  {
    version: "1.3.0",
    updatedAt: "2026-06-30 15:40:00",
    gitCommit: "bb34b49",
    changes: [
      "AI Management 架构重构：API Key 从「模型级别」提升到「厂商级别」。一个 API Key 对应一个 provider，可调用该 provider 下所有可用模型，不再需要为每个模型单独配置。具体使用哪个模型 + 哪个 prompt 在调用入口的配置面板选择，不在这里绑定。",
      "数据库新增 api_keys 表（id/provider/apiKey/baseUrl/createdAt/updatedAt），替代原 model_configs 表的模型级配置。开发期 DROP+CREATE 强制重建表结构以去除遗留的 name/isActive 列。新增 4 个 CRUD 函数（getAllApiKeys/getApiKeyById/createApiKey/updateApiKey/deleteApiKey）。",
      "后端新增 /api/api-keys CRUD 路由（GET/POST/PUT/DELETE），POST 不再要求 name 字段，只需 provider + apiKey + 可选 baseUrl。",
      "后端新增 GET /api/api-keys/:id/models 接口：用配置的 key 调用 provider 的 /models 端点，实时获取真实可用模型列表。支持 OpenAI 兼容格式（data:[{id}]）和 Gemini 格式（models:[{name}]），Gemini 用 query param 传 key，其他用 Bearer。",
      "前端 AIManagement.tsx（原 ModelManagement.tsx 改名）重构：删除 name 输入框、isActive 开关、静态 PROVIDER_MODELS 常量。ModelTab 列表项主标题改为 provider label（不再是 name），点「可用模型」按钮实时获取并缓存模型列表，获取失败显示错误信息。",
      "厂商从 3 个扩展到 6 个：DeepSeek（DS 蓝青）、Qwen（QW 紫粉）、MiniMax（MM 橙红）、Gemini（GM 蓝紫）、OpenAI（AI 翡翠绿）、GLM 智谱（GL 品红紫，Base URL: open.bigmodel.cn/api/paas/v4）。厂商选择从下拉框改为 3 列色块按钮网格。",
      "编辑 Modal 简化为：厂商选择 + API Key（新建必填，编辑留空表示不修改 + 二次确认）+ Base URL（placeholder 显示该 provider 默认 endpoint）。删除了 modelId/maxTokens/temperature/topP/linked prompt template 等模型级参数。",
    ],
  },
  {
    version: "1.2.21",
    updatedAt: "2026-06-29 01:00:00",
    gitCommit: "627fdb0",
    changes: [
      "恢复新建项目时的模式选择入口，但语义改为「初始路径引导」而非「项目标签」：v1.2.15 误删了模式选择的全部价值，本次只恢复其作为视觉引导/教育入口的职责（让用户在创建时知道有两种工作方式），仍保留 v1.2.15 的核心结论（模式不写 DB、不打项目标签、过程中可随时切换）。",
      "NewProjectModal 在项目名下方新增两张可点选卡片：托管模式（Rocket 图标，AI 自动执行全流程，产出后统一校验）/ 审核模式（ClipboardCheck 图标，AI 在人工监督下逐步生产，每步审核后进入下一步）。默认选中托管模式。编辑模式不显示卡片。",
      "NewProjectResult 新增 initialMode: 'managed' | 'review' 字段，仅作初始路径用，不写 DB。",
      "App.tsx handleNewProjectCreated 根据 initialMode 分流：托管模式自动调 useAutomationJob.start(projectId) 启动 orchestrator + setViewMode('task-manager') 进任务看板（失败回退 steps）；审核模式保持现状进 Step 1。",
      "底部 hint 根据所选模式显示不同提示文案。",
      "i18n：新增 7 个翻译键 npmModeLabel/npmModeManaged/npmModeReview/npmModeManagedDesc/npmModeReviewDesc/npmModeManagedHint/npmModeReviewHint，中英双语。",
    ],
  },
  {
    version: "1.2.20",
    updatedAt: "2026-06-29 00:20:00",
    gitCommit: "464b0df",
    changes: [
      "NewProjectModal 接入 i18n：之前弹窗全为硬编码中文，英文模式下也只显示中文。现提取 33 个翻译 key（npm* 前缀）到 LanguageContext 的 zh/en 双语，覆盖标题/副标题/上传提示/进度/错误/按钮等全部文案。带参数的文案（页数、切片数）通过本地 tf() helper 做 {key} 插值。编辑模式和新模式均支持中英切换。",
    ],
  },
  {
    version: "1.2.19",
    updatedAt: "2026-06-29 00:00:00",
    gitCommit: "20c8ab3",
    changes: [
      "修复 totalSlices 永远为 0 的 bug：updateAutomationJob 白名单缺少 totalSlices 字段，orchestrator 调用 updateAutomationJob(jobId, { totalSlices: slices.length }) 被静默忽略，进度条显示 0/0。修复：白名单加入 totalSlices。",
      "修复 ERR_ABORTED：React StrictMode 开发模式双重挂载导致 EventSource 在 CONNECTING 状态被 es.close() 中止，浏览器报 ERR_ABORTED。修复：useAutomationJob 的 SSE useEffect 用 setTimeout(0) 延迟创建 EventSource，StrictMode 第一次挂载的 timer 被 cleanup clearTimeout 取消，只有第二次真正创建连接。生产环境（无 StrictMode）不受影响。",
    ],
  },
  {
    version: "1.2.18",
    updatedAt: "2026-06-28 23:30:00",
    gitCommit: "b078c31",
    changes: [
      "修复 server 重启后僵尸 job 卡在 running 导致的连环问题：①前端 loadProject 误判有活跃任务，建 SSE 后因 orchestrator 已死永远无事件，切换视图时 es.close() 触发 ERR_ABORTED；②projectWriteLock 检测到 running job 锁住项目，用户无法编辑。修复：database.ts 新增 recoverStaleJobs()，server 启动时把所有 status=running 的 job 标记为 failed（error: 'Server restarted, job interrupted'），paused 保留（用户主动暂停的可恢复）。已验证：重启后僵尸 job job-1782658020953-5r883wi 已从 running 变为 failed。",
    ],
  },
  {
    version: "1.2.17",
    updatedAt: "2026-06-28 23:10:00",
    gitCommit: "731be20",
    changes: [
      "消除 AutomationPanel 与 TaskManager 职责重叠：AutomationPanel 精简为纯「开始自动生成」启动入口，删除进度看板/切片列表/下载按钮/SliceRow/StageBadge 等子组件（进度/暂停/取消/下载统一交 TaskManager 全屏看板）。job 启动后 App.tsx 自动切 task-manager 视图。渲染条件加 !automationJobId（有 job 时不渲染启动按钮）。修复切换视图时两个组件争抢同一 job 的 SSE 导致 ERR_ABORTED 的问题。useAutomationJob(null) 不建 SSE 连接，仅用 start()。",
    ],
  },
  {
    version: "1.2.16",
    updatedAt: "2026-06-28 22:40:00",
    gitCommit: "483c1f9",
    changes: [
      "修复 orchestrator 自动模式 extract 步骤被自身创建的活跃 job 锁住的严重 bug：projectWriteLock 判断「有活跃 job 即锁」，但 orchestrator 通过 internalPost 调 /api/projects/:id/extract-pages 时自己就是活跃 job，导致 409 自锁，extract 重试 3 次全部失败。修复方式：orchestrator 的 internalPost 调用统一带 x-internal-call: orchestrator header，projectWriteLock 识别该 header 放行内部编排调用（锁只针对用户手工入口）。同步新增 2 个单元测试覆盖该行为（内部调用放行 / 伪造 header 不放行）。",
    ],
  },
  {
    version: "1.2.15",
    updatedAt: "2026-06-27 14:00:00",
    gitCommit: "354153b",
    changes: [
      "弱化 executionMode 概念：NewProjectModal 新建项目不再强制选择自动/校验模式，直接进入 Step 1；AutomationPanel 移除 ModeToggle 模式切换组件，「开始自动生成」按钮始终显示；App.tsx 移除 executionMode state，视图切换由是否有活跃 automation job 自然表达（有活跃 job 进 task-manager，否则进 steps）",
      "清理根目录约 40 个 test_*.py/check_*.py 一次性调试脚本至 tests/scratch/，根目录只保留生产文件",
      "建立重构测试安全网：新增 tests/textbook-matcher.test.ts（21 个测试，覆盖 calculatePageRange/trimExtractedContent/filterAndFormatLines/calculateAutoPageOffset/findNextSibling/buildHeadingPattern 等 extract 核心纯函数）；新增 tests/project-lock.test.ts（5 个测试，覆盖锁定中间件 409/放行/容错/paused 锁定场景）；package.json 新增 test 脚本（tsx --test tests/*.test.ts），全部 33 测试通过",
      "提取 projectWriteLock 中间件到独立模块 middleware/projectLock.ts（工厂模式支持依赖注入，便于测试），server.ts 改为 import 引用，为后续 server.ts 路由拆分做准备",
    ],
  },
  {
    version: "1.2.14",
    updatedAt: "2026-06-27 10:30:00",
    gitCommit: "c2f3168",
    changes: [
      "新增项目内容锁定功能：自动化任务执行中（running）或暂停（paused）时，禁止手工写操作，避免自动流程与手工修改并发导致数据不一致",
      "后端新增 projectWriteLock 中间件 + getActiveAutomationJob 查询，对 /api/projects/:id 下的关键写接口（PUT 项目/PDF、POST scripts/extracted/app-code/extract-pages）返回 409 Conflict",
      "前端 isProjectLocked 状态驱动 Step 1-5 所有关键写操作按钮/输入框禁用（添加章节、目录标题/页码/删除、raw text、模块新增/删除、AI 重新切片、重新提取、生成/重试脚本、脚本编辑框、开始构建），并显示锁定提示 banner",
      "锁定触发条件仅依赖 backgroundJob.status，与项目初始选择的自动/手工模式解耦：用户可在无活跃任务时自由编辑，启动/暂停任务即锁定，取消/完成任务即解锁",
    ],
  },
  {
    version: "1.2.13",
    updatedAt: "2026-06-26 22:24:02",
    gitCommit: "a09733b",
    changes: [
      "修复 script/app 计数虚高（68/22、29/20）：module_scripts 和 generated_app_code 表加 (projectId, moduleId) 唯一索引，saveModuleScript/saveGeneratedAppCode 改 ON CONFLICT UPSERT（原随机 id + INSERT OR REPLACE 永不冲突导致重复行累积）",
      "getProjectCountStats 计数改 COUNT(DISTINCT moduleId)（双保险，即使有历史重复行也不会虚高）",
      "schema 初始化时自动清理存量重复行：每个 (projectId, moduleId) 只保留 MAX(createdAt) 那行",
      "My Projects 列表移除手工/自动模式标签，只保留自动任务运行状态标记（自动处理中/已暂停）",
    ],
  },
  {
    version: "1.2.12",
    updatedAt: "2026-06-26 18:40:30",
    gitCommit: "cdde110",
    changes: [
      "修复暂停后 script 7/20 误显 completed：getStageStatus 改用 doneCount >= modules.length 判断完成（原 every() 在 task 数 < 切片数时误判）",
      "修复 pause/resume/cancel 反应慢：三个操作加乐观更新 setJob，UI 立即切换状态不等 SSE 回程（orchestrator 协作式中断，实际停止需等当前 AI 调用完成）",
      "修复 cancel 后重启清空已有 script/app-code：runSliceScript 开头查 getModuleScripts 有则 skipped，runSliceAppCode 开头查 getGeneratedAppCode 有则 skipped（与 extract 断点续传逻辑一致）",
    ],
  },
  {
    version: "1.2.11",
    updatedAt: "2026-06-26 17:36:28",
    gitCommit: "e2a4317",
    changes: [
      "修复 MiniStage 误导性绿色：script 就绪在 build 阶段从绿色改为中性灰，只有当前阶段的 completed 才显示绿色完成标志（MiniStage 新增 isCurrent 参数）",
      "TaskManager 顶部 bar 重构为 4 种状态：未启用/已暂停/执行中/全部完成，按状态切换按钮组（启用/恢复/暂停/取消/查看详情/下载全部）；移除启动卡片，看板始终显示；移除冗余的「切换校验模式」按钮（功能与最小化重复）",
      "顶部进度条改为状态 alert：自动模式提示约 30 分钟生成全部互动 HTML 可最小化，手工模式提示可最小化或开启自动化；状态点移至最右，模式标签加粗闪动",
      "左侧时间线改为竖向 stepper：节点用圆点+竖向连接线（completed 实心 emerald/running 实心 cyan 脉冲/failed red/pending 空心灰），6 个节点撑满容器高度，进行中节点显示 N/总数计数",
      "运行中节点按钮新增从上到下流动渐变动效（tm-stage-running 伪元素 translateY 动画，方向与时间线节点向下排列一致）",
      "skipped 状态展示为 completed 绿色样式 + 「from history」小标签区分断点续传复用（统一状态视觉，tmFromHistory 翻译键）",
      "修复 build 阶段不显示进行中状态：getStageStatus 未处理 build→app-code 映射，stageKey='build' 查 t.stage==='build' 永远为空返回 pending",
      "修复 resume 后 task 计数虚高（66/22、24/22）：getPendingTasksForSlice 只查 status='pending' 导致 resume 时查不到已完成 task → 创建重复 task；重命名为 getTasksForSlice 去掉 status 过滤，复用已存在 task",
    ],
  },
  {
    version: "1.2.10",
    updatedAt: "2026-06-26 15:30:00",
    gitCommit: "bcc2da9",
    changes: [
      "自动模式创建项目后直接启动 orchestrator：handleNewProjectCreated 里 auto 模式 POST /api/automation/start 并 setAutomationJobId，进入 TaskManager 即显示看板，无需再点「开始自动生成」按钮",
      "修复最小化 TaskManager 后项目详情页进度不同步：onMinimize 从单纯 setViewMode 改为先 await loadProject 刷新 modules/savedScripts/directoryItems，再切 steps 视图，并 loadProjectList 刷新首页进度（根因：steps 用旧 state modules=[] 看不到已完成切片/脚本/app）",
      "TaskManager 目录提取结果展示分级结构：从平铺改为三级缩进（chapter 青色背景 + BookOpen 图标，section 白色虚线 + CornerDownRight + ml-6 缩进 + 左侧树形线，subsection 更浅 + ml-12），与 TOC 页面视觉一致",
      "TaskManager 切片按钮文案「切换到校验模式编辑此切片」改为「查看详情」（tmEditThisSlice 翻译键，中英双语）",
    ],
  },
  {
    version: "1.2.9",
    updatedAt: "2026-06-26 15:04:21",
    gitCommit: "fa9f101",
    changes: [
      "修复自动模式 extract 页码偏移量（pdfPageOffset）始终为 0 的严重 bug：根因是 server.ts PUT /api/projects/:id 路由解构遗漏 pdfPageOffset 字段，导致前端写入请求被丢弃，DB 永远保持默认值 0，后端 orchestrator 读取不到正确 offset；手工流程因用 React state 不受影响，自动流程后端读 DB 一直错误",
      "修复进入有活跃任务的 TaskManager 仍显示「开始自动生成」按钮的问题：loadProject 不恢复 automationJobId，现 /api/projects/:id 附加 latestJob 字段，loadProject 检测到 running/paused 自动恢复 automationJobId，进入即显示进度",
      "顶栏后台任务指示器合并进任务管理器按钮：删除独立的「后台运行中」指示器，状态（脉冲圆点 + 进度 N/M）直接展示在「任务管理器」按钮内，点击恢复对应项目",
      "My Projects 项目列表新增编辑按钮：复用 NewProjectModal 编辑模式，仅修改项目名称，调用 PUT /api/projects/:id 持久化",
      "自动模式创建项目后直接进入 TaskManager（不再先进 steps 再手动切换）",
    ],
  },
  {
    version: "1.2.8",
    updatedAt: "2026-06-26 13:46:03",
    gitCommit: "19adb14",
    changes: [
      "TaskManager 最小化到后台执行：移除左上角 ArrowLeft 返回按钮，在「切换校验模式」后新增「最小化到后台」按钮（Minimize2 图标），点击后切回步骤视图，服务端任务继续后台运行",
      "顶栏新增全局后台任务指示器：最小化后仍显示脉冲圆点 + 进度计数（N/M）+ 「查看」按钮，点击重新进入对应项目的 TaskManager；通过 3s 轮询 /api/automation/:jobId/status 更新状态（进入 TaskManager 时由 SSE 接管，停止轮询）",
      "My Projects 项目列表展示自动处理状态：running 显示「自动处理中 N/M」脉冲徽章，paused 显示「已暂停」徽章；后端 /api/projects 附加 automationStatus 字段（批量查询 getLatestJobsForProjects 避免 N+1）",
      "自动模式 Extract 步骤不再显示「自动模式/校验模式」切换面板和「开始自动生成」按钮：AutomationPanel 渲染条件增加 executionMode==='manual'，自动模式由后端 orchestrator 处理 extract，避免前端重复触发",
      "修复 changePdfPageOffset 使用 PATCH 与后端 PUT 路由不匹配导致「Failed to save pdfPageOffset」错误",
    ],
  },
  {
    version: "1.2.7",
    updatedAt: "2026-06-26 12:47:33",
    gitCommit: "9f1222c",
    changes: [
      "首屏改造为 split view 内的项目列表：左侧保留 AI 聊天面板，右侧新增 HomeView 组件展示使用说明 + 项目列表，移除原全屏首屏路由",
      "项目列表展示字段：项目名称、切片/脚本/app 完成进度条（ProgressPill 组件可视化 value/total），支持多选 checkbox + 批量删除",
      "后端新增 getProjectCountStats 函数批量统计项目的 scriptCount/appCount，/api/projects 接口返回 sliceCount/scriptCount/appCount，避免 N+1 查询",
      "顶部导航重构：移除原 5 步骤（Import/Slice/Extract/Script/Build App），改为 TaskManager 独立按钮（amber 样式 + Layers 图标）+ 5 步骤（Preview/Slice/Extract/Script/Build App）",
      "step 1 由 Import 改为 Preview（PDF 已在 NewProjectModal 绑定，无需重复上传），删除 step 1 的 5 Steps 说明卡片和 PDF 上传卡片（与 HomeView 重复）",
      "manual 模式也可切换 TaskManager 总览：去掉 executionMode==='auto' 限制，两种模式都能通过顶部按钮切换",
      "返回按钮文案 Home/首页 改为 back/返回，标题只显示项目名称（去掉模式/阶段后缀），移除 banner 新建项目按钮（新建只在首页项目列表操作）",
    ],
  },
  {
    version: "1.2.6",
    updatedAt: "2026-06-25 19:20:00",
    gitCommit: "c226521",
    changes: [
      "修复自动模式 extract 结果错误：orchestrator runSliceExtract 正则从 /P\\.?(\\d+).../i 改为 /P\\.(\\d+)(?:-(\\d+))?/（与前端完全一致），避免 P15-30 等格式前后端算出不同页码",
      "修复自动模式 extract 拼接格式与前端不一致：filterAndFormatLines 拼接从 += formatted + \\n\\n 改为 += formattedLines（与前端一致），trimExtractedContent 从条件调用改为总是调用",
      "修复自动模式 extract 默认 endPrinted=10 与前端不一致：改为 endPrinted=startPrinted（与前端一致）",
      "修复自动模式 script/app-code 字段不一致：SliceMeta 新增 chapterIndex 字段，script chapterIndex 从 slice.sliceId||coveredChapters 改为 slice.chapterIndex||slice.sliceId（与前端 mod.chapterIndex 一致），app-code chapterTitle 从 slice.title 改为 `${chapterIndex} · ${title}`（与前端一致）",
      "修复自动模式崩溃灰屏：orchestrator 断点续传分支 emit task_complete 缺 taskId，导致前端 useAutomationJob 每个事件都触发 fetchSnapshot 风暴（N 切片 × 3 阶段 × 2 事件 = 6N 次 fetchSnapshot），React 渲染队列积压崩溃；修复为先查找/创建 task 再 emit 带 taskId",
      "修复前端 useAutomationJob task 事件找不到 taskId 时立即 fetchSnapshot：改为 scheduleSnapshot 防抖（300ms 合并），避免 fetchSnapshot 风暴",
      "优化性能：runJobLoop 阶段 1 提前查一次 project + extracted_contents 传给 runSliceExtract 复用，避免每个切片重复 DB 查询（N 切片从 2N 次降到 2 次）",
      "通过端到端对比测试验证：3 个 module × 3 阶段（extract/script/app-code）= 9 项对比全部一致",
    ],
  },
  {
    version: "1.2.5",
    updatedAt: "2026-06-25 17:30:00",
    gitCommit: "34b7443",
    changes: [
      "修复 TaskManager 切片阶段显示「等待中」而非「进行中」：orchestrator 创建 Job 后立即设 status=running 并 emit job_progress，避免 parseBook 期间 isRunning=false",
      "修复自动模式 extract 阶段对话框疯狂弹消息 + 灰屏（根因一）：App.tsx activeStep===3 的批量提取 useEffect 在 executionMode==='auto' 时跳过，避免与 orchestrator 并发提取",
      "修复自动模式 extract 阶段对话框疯狂弹消息 + 灰屏（根因二，主因）：TaskManager 的 onRefreshProject 内联箭头函数每次渲染引用都变，导致 useEffect 无限循环；改用 useRef 稳定引用，useEffect 只依赖 parseBookDone",
      "修复自动模式 extract 结果错误（根因一）：App.tsx 手动调整 pdfPageOffset 只更新 state 未保存 DB，orchestrator 读到旧值；新增 changePdfPageOffset 统一入口同步 PATCH /api/projects/:id",
      "修复自动模式 extract 结果错误（根因二）：orchestrator 在 slice.pageRange 正则不匹配时不回退到 calculatePageRange（与前端不一致），导致 startPrinted/endPrinted 保持默认 1/10 提取错误页面",
      "orchestrator runSliceExtract 新增诊断日志（slice title/pageRange/coveredChapters/printed/offset/physical），便于排查前后端页码不一致",
    ],
  },
  {
    version: "1.2.4",
    updatedAt: "2026-06-25 16:49:50",
    gitCommit: "598fc54",
    changes: [
      "VersionEntry 新增 gitCommit 字段，回填历史版本对应的 commit short hash（1.2.1→f532eb5、1.2.0→2355b27、1.1.x→fc416b1）",
      "新增 /api/git-info 路由，通过 child_process execSync 读取当前 HEAD hash + 是否有未提交更改 + 分支名",
      "VersionTab UI 显示 git 状态：顶部「Git HEAD」栏显示当前 HEAD + dirty/clean 状态；每个版本卡片右侧显示 commit hash 按钮，点击复制 git reset --hard <hash> 回滚命令",
      "当前 HEAD 对应的版本卡片高亮显示「当前」标识，未提交版本显示「未提交」标签",
    ],
  },
  {
    version: "1.2.3",
    updatedAt: "2026-06-25 16:39:53",
    gitCommit: "", // 本次会话改动，尚未 commit
    changes: [
      "新增「版本备注」功能：SystemSettings 版本说明 tab 下每个版本增加可编辑备注框，失焦自动保存到 DB（version_notes 表）",
      "数据库迁移 v5：新增 version_notes 表（version PRIMARY KEY, note, updatedAt）",
      "新增 /api/version-notes GET/PUT 路由，支持读取全部备注与保存单个版本备注",
      "VersionTab UI 区分代码变更列表（version.ts 维护）与用户备注（DB 持久化），两者独立",
    ],
  },
  {
    version: "1.2.2",
    updatedAt: "2026-06-25 16:33:38",
    gitCommit: "", // 本次会话改动，尚未 commit
    changes: [
      "新增 shared/textbookMatcher.ts 共享纯函数层：抽离 calculatePageRange / filterAndFormatLines / trimExtractedContent / calculateAutoPageOffset，新增 PageRef 最小接口，前后端共用同一份 extract 逻辑",
      "数据库迁移 v4：projects 表新增 pdfPageOffset 字段，持久化印刷页→物理页偏移量，确保自动模式能读取前端计算的页码偏差",
      "前端 App.tsx：新建项目 / 重新提取 PDF 时将 pdfPageOffset 持久化到 DB；loadProject 时从 DB 恢复",
      "orchestrator 删除 computePageRange 复刻实现，import shared 纯函数；runSliceExtract 复刻手动模式 6 步流程（页码计算→offset 应用→extract-pages→filterAndFormatLines→图片嵌入→trimExtractedContent）",
      "orchestrator 新增 getSavedPrompt 复用 /api/prompt-templates，确保自动模式 AI 返回语言与手动模式一致",
    ],
  },
  {
    version: "1.2.1",
    updatedAt: "2026-06-25 13:05:00",
    gitCommit: "f532eb5",
    changes: [
      "TaskManager 左栏流程阶段文案改为「创建项目 / 目录提取 / 智能切片 / 内容提取 / 脚本生成 / 游戏生成」6 步并支持中英双语切换",
      "左栏点击对应阶段时，右栏展示该阶段的汇总信息（项目信息、目录列表、切片统计、各阶段进度）",
      "修复自动模式任务管理器中切片数据不显示的问题：通过 SSE 监听 parse_book_complete 事件触发项目数据刷新",
      "orchestrator 重构 runJobLoop 为阶段间串行：所有切片先 extract → 再统一 script → 最后统一 app-code，避免切片未完成就进入后续阶段",
      "App.tsx 传入 directoryItems / projectInfo / onRefreshProject 给 TaskManager，新建项目后自动加载项目数据",
      "新增 ProjectInfo 类型规范项目信息数据结构",
    ],
  },
  {
    version: "1.2.0",
    updatedAt: "2026-06-25 12:30:00",
    gitCommit: "2355b27",
    changes: [
      "新增「新建项目」弹窗：上传 PDF + 自动提取名称 + 选择自动/校验模式",
      "自动模式新增「任务管理器」三栏界面（流程时间线 + 切片列表 + 详情面板）",
      "App.tsx 新增 viewMode 状态，自动模式渲染 TaskManager 覆盖层",
      "顶部 Banner 新增「+ 新建项目」按钮和视图切换按钮",
      "移除 Step 1 的 AutomationPanel（模式选择已前置到新建项目弹窗）",
    ],
  },
  {
    version: "1.1.2",
    updatedAt: "2026-06-25 11:48:15",
    gitCommit: "fc416b1",
    changes: [
      "版本历史记录的更新时间精确到 hh:mm:ss",
    ],
  },
  {
    version: "1.1.1",
    updatedAt: "2026-06-25 11:45:30",
    gitCommit: "fc416b1",
    changes: [
      "新增「自动模式」和「校验模式」双模式架构",
      "模式选择入口提前到第一阶段（上传 PDF + 目录提取完成后）",
      "自动模式：一键启动，orchestrator 自动驱动 切片→内容提取→脚本生成→app 构建",
      "SSE 实时推送任务进度，前端进度看板动态更新",
      "支持暂停/恢复/取消/重试（单任务或全部重试）",
      "断点续传：服务重启后可恢复未完成的自动化任务",
      "新增版本说明 tab，记录版本更新历史",
    ],
  },
];
