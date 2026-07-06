# MEMORY.md

## 项目定位

- 项目名：`booktogame-ai-agent`。
- 目标：把教材或 PDF 内容处理为可运行、可预览、可下载的沉浸式互动模拟/游戏。
- 当前工作目录：`/Users/johnsonhwang/Desktop/OUM-AIGC-V2-immersive-simulation/booktogame-ai-agent`。

## 技术与运行

- 前端使用 React 19 + TypeScript + Vite 6 + Tailwind CSS 4。
- 后端使用 Express + TypeScript，由 `tsx server.ts` 启动。
- 持久化使用 SQL.js，本地数据库文件位于项目根目录 `booktogame.db`。
- 常用命令：
  - 开发：`npm run dev`
  - 类型检查：`npm run lint`
  - 生产构建：`npm run build`

## 工作约定

- 先读取 `AGENTS.md` 和本文件，再执行项目任务。
- 普通开发不自动提交 Git 或升级版本；仅在 Johnson 明确要求版本提交时执行。版本历史 note/changes 从主 commit 的真实标题回填，时间与 hash 同样以 Git 记录为准。
- UI 预览要通过浏览器检查页面身份、首屏内容、控制台和至少一个主要交互。
- 不记录 `.env` 中的凭据值，只记录凭据文件位置。
- `uploads/` 和 `booktogame.db` 可能包含用户生成的数据，不随意清理或覆盖。

## 已知事项

- 2026-07-02：Slice、Script、Build 三个 AI API 节点的 provider/model 改由 `ai_entry_model_settings` 数据库表全局保存，服务端是唯一真实来源。首次升级通过 `/api/ai-entry-model-settings/bootstrap` 把当前浏览器旧 localStorage 选择写入缺失行，之后所有浏览器读取同一份配置；三类 AI 接口在调用前也从数据库解析模型，避免前端显示值与实际调用值不一致。
- 2026-07-02：API Debug Drawer 的 Prompt 展示必须以 AI 接口 `_meta.systemInstruction` / `_meta.userPrompt` 返回的本次实际调用值为准，不能用数据库 Prompt 模板冒充实际值。尚未调用时才回退显示模板；编辑模式始终只编辑模板，避免把运行时全局语言/Audience 拼接结果保存回模板。
- 2026-07-02：Script 步骤采用与 Slice/Extract 一致的底部阶段导航：左侧返回 Extract，右侧进入 Build App，中间显示脚本完成数。首次生成与失败重试只出现在内容状态区；顶部只保留“生成设置”，脚本完成后额外提供次级“重新生成”。移除无实际跳转作用的“确认脚本”和侧栏中的跨阶段返回按钮，避免同一动作出现多个入口。
- 2026-07-02：Global Generation Requirements 默认收起，收起态只展示当前语言与 Audience 摘要；展开后编辑。运行时要求追加到 System Prompt：Slice 仅注入 outputLanguage，Script Generation、API Build 与 Codex Build 注入 outputLanguage + audienceDesc。生成区块保持简洁，不包含“适应该学习者”或“冲突时以本区块为准”等扩展指令。
- 2026-06-25：项目根目录最初缺少 `AGENTS.md` 和 `MEMORY.md`。
- 2026-06-25：预期模板目录 `~/.codex/templates/` 不存在，因此依据用户提供的规则和仓库结构创建了最小可用版本。
- 2026-06-25：工作区已有未跟踪的 `uploads/pdf_images/proj-*` 目录，属于用户数据，后续操作必须保留。
- 2026-06-25：本地开发入口为 `http://localhost:8080`；`server.ts` 在开发模式中把 Vite 作为 Express 中间件挂载，因此前端页面和 `/api/*` 共用 8080 端口。
- 2026-06-25：核心产品流程为 5 阶段：导入 PDF → AI 教材切片 → 原文提取/映射 → 生成沉浸式模拟脚本 → 生成、预览并下载独立 HTML 游戏。
- 2026-06-25：已有项目可从 SQL.js 数据库恢复目录、切片、脚本、提取内容和生成代码；浏览器实测成功加载一个包含 171 个目录节点、14 个切片的项目。
- 2026-06-25：浏览器实测 `http://localhost:8080` 首屏、项目列表展开和项目恢复均正常，未发现控制台 warning/error。
- 2026-06-25：`server.ts:1308` 曾把布尔值传给 DashScope 的 `maxTokens` 参数；本次已改为显式传入 `6144`，`npm run lint` 已恢复通过。
- 2026-06-25：三处 AI 调用并未统一接入“模型管理”配置：`model_configs` 表当前为空，slice 强制使用 DeepSeek `deepseek-v4-flash`，script 仅依据进程启动时的 `AI_PROVIDER` 分支，build app 仅依据前端传入的模型字符串在 DeepSeek/Qwen 间二选一。
- 2026-06-25：`.env` 中 DeepSeek 与 DashScope 的密钥和当前模型均通过最小上游请求验证（HTTP 200）；因此 API 基础连通性不是当前主因。
- 2026-06-25：更正先前诊断：不能用 HTTP 200 和存在 `slices` 判断 slice 的 AI 调用成功，因为 `/api/parse-book` 在上游失败或 JSON 解析失败时也返回 HTTP 200 和启发式模板。必须检查 `_meta.error`；此前约 9.6 秒的最小 slice 结果不能作为真实 AI 成功证据。
- 2026-06-25：DashScope script 分支存在确定性参数错误：`callDashScope(finalPromptText, finalSystemInstruction, "", false)` 把 `false` 传给 `maxTokens`，实际形成 `max_tokens: false`，DashScope 返回 HTTP 400 `Range of max_tokens should be [1, 131072]`；应把 `false` 放在第 5 个 `jsonMode` 参数，并显式传入数值 token 上限。
- 2026-06-25：已启用的 prompt 模板使用双花括号变量，但服务端替换规则不一致；smart-split 的 `{{bookTitle}}` 不会被当前 `{title}` 规则替换，其他双花括号变量替换后会残留一层花括号。这主要影响提示词正确性和生成质量，不是网络连通性问题。
- 2026-06-25：使用最近项目的 171 个目录节点完整复现 slice：约 60.8 秒后返回 HTTP 200，但 `_meta.error` 为 `AI API调用失败: terminated，使用启发式fallback`，生成的 10 个切片是本地启发式模板。
- 2026-06-25：绕过本地服务直接发送同一份约 13.5KB 的非流式 DeepSeek 请求，约 61.1 秒出现 `UND_ERR_SOCKET: other side closed`；socket 已写出完整请求但只读取约 651 bytes，说明连接由 DeepSeek 对端或中间网络/CDN关闭。
- 2026-06-25：同一完整请求改为 `stream: true` 后约 1.7 秒收到 SSE 首包，约 56 秒收到首段正文，并持续保持连接。因此当前非中国出口下的主要故障是长耗时 DeepSeek 非流式请求在约 60 秒被关闭；小型终端测试能快速结束，所以会成功。
- 2026-06-25：`server.ts` 已存在 `callDeepSeekStream`，但 slice、script、build app 三个主入口均未使用；slice 的 fallback 又被包装为 HTTP 200，导致前端无法区分真实 AI 成功和降级结果。
- 2026-06-25：网络排查补充：shell 配置、当前环境、launchctl、npm 和 macOS `scutil --proxy` 均未发现显式 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY`；但机器存在 `utun10` 透明隧道，Node 请求使用本地地址 `172.19.0.1` 出口，因此流量由系统级隧道路由而不是环境变量代理接管。
- 2026-06-25：DNS 缓存不是主要原因：完整 slice 的非流式失败可在全新启动的独立 Node 进程中稳定复现，而同一进程的小请求和流式大请求成功；仅重启长期运行服务无法解决。
- 2026-06-25：IPv6 不是主要原因：失败请求的 socket 明确连接 IPv4 `36.150.244.216:443`。
- 2026-06-25：TLS/证书不是主要原因：同一目标、同一 Prompt 的流式请求成功完成 TLS、返回 HTTP 200 并持续收到 SSE 数据；故障发生在请求建立后等待非流式完整响应的阶段。
- 2026-06-25：当前最符合证据的网络层解释是透明隧道/出口线路或 DeepSeek 边缘节点对约 60 秒无正文的长非流式连接进行关闭；流式传输能持续产生数据并保持连接。
- 2026-06-25：海外调用修复采用“上游 SSE 流式读取、Express 对前端仍返回原 JSON”架构；公共客户端位于 `ai-stream.ts`，覆盖 DeepSeek 和 DashScope。
- 2026-06-25：DeepSeek `deepseek-v4-flash` 对结构化长任务启用 thinking 时会先消耗大量推理 token；请求增加 `thinking: { type: "disabled" }` 后，真实 171 节点 Slice 在当前海外出口约 39.2 秒完成，`_meta.error` 为空且未触发 fallback。
- 2026-06-25：真实长请求验证：Script 约 42.3 秒返回 17,443 字符；DeepSeek Build App 约 53.9 秒返回 29,891 字符完整 HTML。
- 2026-06-25：流式客户端支持保留中断前的正文，并能从“残缺前缀 + 模型重新输出的完整 JSON”中恢复最后一份可解析 JSON。
- 2026-06-25：提示词变量统一由 `prompt-template.ts` 处理，同时支持 `{{variable}}` 与 `{variable}`；真实 Slice 验证无未替换变量。
- 2026-06-25：Slice fallback 响应增加 `degraded` 和 `fallbackType`；前端检测到 `_meta.error` 或降级标记后进入错误态，不再保存为正常 AI 切片。
- 2026-06-25：完成双模式（自动模式/校验模式）全自动化流程开发。核心文件：`orchestrator.ts`（任务编排器）、`src/hooks/useAutomationJob.ts`（SSE 监听）、`src/components/Automation.tsx`（控制面板）。数据库新增 `automation_jobs`、`automation_tasks` 表及 `projects.executionMode` 字段（Schema v2→v3 迁移）。`server.ts` 新增 `/api/automation/*` 路由（start/status/stream/pause/resume/cancel/retry/download-all）。任务编排驱动 extract→script→app-code 流水线，支持重试（3 次，退避 0/10s/30s）、断点续传（已完成阶段自动跳过）、SSE 实时推送。实测：13 切片项目，首个切片 extract→script→app-code 全链路打通，HTML 产出正确。
- 2026-06-25：修复 `orchestrator.ts` 中 `backoffs[0] = 0` 被 `||` 吞掉的 bug：`0 || 60_000` 返回 60 秒等待，导致首次尝试就卡 60 秒。改用 `??` 运算符修复。
- 2026-06-25：模式切换 API 为 `PUT /api/projects/:id/execution-mode`，body `{ executionMode: "auto" | "manual" }`。前端 `App.tsx` 在第三阶段顶部渲染 `AutomationPanel`，支持模式切换、启动/暂停/恢复/取消/重试、进度看板和切片列表。
- 2026-06-25：修复 TaskManager 切片状态显示"等待中"而非"进行中"：`startAutomationJob` 创建 Job 时 DB 默认 status="pending"，直到 `runJobLoop`（parseBook 完成后）才更新为 "running"。期间 `isRunning=false`，前端 `getStageStatus` 对 slice 阶段返回 "pending"。修复：`orchestrator.ts` 创建 Job 后立即 `updateAutomationJob({ status: "running" })` 并 emit `job_progress`，确保切片生成阶段侧边栏显示"进行中"。
- 2026-06-25：修复自动模式 extract 阶段对话框疯狂弹消息 + 灰屏（根因一）：`App.tsx` 在 `activeStep===3` 时 useEffect 自动批量提取，与后端 orchestrator 的 extract 流程并发执行，同一切片被提取两次，频繁 setState 触发渲染崩溃。修复：useEffect 在 `executionMode === "auto"` 时直接 return，自动模式由 orchestrator 独占 extract。
- 2026-06-25：修复自动模式 extract 阶段对话框疯狂弹消息 + 灰屏（根因二，主因）：`App.tsx` 传给 TaskManager 的 `onRefreshProject` 是**内联箭头函数**，每次渲染引用都变。TaskManager 的 `useEffect(..., [parseBookDone, onRefreshProject])` 因此无限循环：`parseBookDone` true → `loadProject` → `addAgentMessage` → 重新渲染 → `onRefreshProject` 引用又变 → useEffect 再触发 → 消息堆积 → React 崩溃灰屏。修复：TaskManager 用 `useRef` 保存 `onRefreshProject`，useEffect 只依赖 `parseBookDone`。**此为 React 内联函数 + useEffect 依赖项的典型陷阱，后续所有传给子组件的回调必须用 useCallback 或 ref 稳定引用**。
- 2026-06-25：修复自动模式 extract 结果错误（与手动模式不一致）根因一：`App.tsx` 中手动调整 `pdfPageOffset`（+/-/输入/重新计算）只更新 React state，**未保存到 DB**。后端 orchestrator 从 DB 读到旧值 → 页码偏移不对 → extract 错误页面。修复：新增 `changePdfPageOffset` 统一入口（useCallback 依赖 currentProjectId），同时更新 state 和 PATCH `/api/projects/:id`。**所有需要后端读取的状态修改必须同步 DB**。
- 2026-06-25：修复自动模式 extract 结果错误根因二：`orchestrator.ts` 的 `runSliceExtract` 在 `slice.pageRange` 存在但正则不匹配时，`startPrinted/endPrinted` 保持默认 1/10，**不回退到 `calculatePageRange`**。前端 `getExtractedTextForModuleAsync` 在同样情况下回退。修复：正则不匹配时回退到 `calculatePageRange`（与前端一致）。同时新增 extract 诊断日志（slice title/pageRange/coveredChapters/printed/offset/physical），便于排查。
- 2026-06-25：版本升级 v1.2.5：本次修复涉及 3 个文件（orchestrator.ts、src/App.tsx、src/components/TaskManager.tsx），解决 TaskManager 状态显示、灰屏、extract 结果错误三类问题。
- 2026-06-25：版本升级 v1.2.6：自动模式与手动模式完全对齐。通过端到端对比测试验证 3 个 module × 3 阶段（extract/script/app-code）= 9 项对比全部一致。
- 2026-06-25：自动模式 extract 结果错误根因三（v1.2.6 核心 bug）：`orchestrator.ts` 的 `runSliceExtract` 页码正则与前端不一致。后端 `/P\.?(\d+).../i`（点号可选）+ `/(\d+)\s*[-–—]\s*(\d+)/`（纯数字），前端 `/P\.(\d+)(?:-(\d+))?/`（点号必需）。导致 `P15-30` / `15-30` 格式：前端回退 calculatePageRange，后端直接用数字 → 两个入口算出不同页码 → 提取不同页面内容。修复：后端正则改为与前端完全一致。**自动模式和手动模式必须使用同一套 shared 函数和相同的正则/默认值/拼接逻辑，不能各自实现**。
- 2026-06-25：自动模式 extract 拼接格式与前端不一致：后端 `+= formatted + "\n\n"`（多了 \n\n），前端 `+= formattedLines`。修复：与前端一致。trimExtractedContent 后端 `if (coveredChapters)` 条件调用，前端总是调用。修复：与前端一致。默认 endPrinted 后端 10，前端 startPrinted。修复：与前端一致。
- 2026-06-25：自动模式 script/app-code 字段不一致：SliceMeta 缺 `chapterIndex` 字段。script 的 `chapterIndex` 后端用 `slice.sliceId || slice.coveredChapters`，前端用 `mod.chapterIndex`。app-code 的 `chapterTitle` 后端用 `slice.title`，前端用 `${mod.chapterIndex} · ${mod.title}`。修复：SliceMeta 新增 `chapterIndex?: string`，两个阶段字段映射与前端完全一致。
- 2026-06-25：自动模式崩溃灰屏根因三（v1.2.6）：orchestrator 断点续传分支 emit `task_complete` **缺 taskId**。前端 `useAutomationJob` 的 `task_complete` 监听器 `findIndex(t => t.id === data.taskId)` 找不到（taskId=undefined → -1），触发 `fetchSnapshot(jobId)`。N 个切片 × 3 阶段 × 2 事件（task_update + task_complete）= **6N 次 fetchSnapshot**，每次都 `fetch + setTasks + setJob`，React 处理大量并发状态更新 → 渲染队列积压 → 后半段崩溃灰屏。修复：断点续传分支先查找/创建 task 标记 skipped，emit 时带 taskId。**所有 SSE 事件 emit 时必须包含 taskId，否则前端会触发 fetchSnapshot 风暴**。
- 2026-06-25：前端 useAutomationJob 防抖优化：task 事件找不到 taskId 时不再立即 `fetchSnapshot`，改为 `scheduleSnapshot` 防抖（300ms 合并），避免 N 个事件 → N 次 fetchSnapshot → setTasks 风暴。新增 `pendingSnapshotRef` 和 `scheduleSnapshot` useCallback。
- 2026-06-25：orchestrator 性能优化：`runJobLoop` 阶段 1 提前查一次 `project + extracted_contents` 传给 `runSliceExtract` 复用。此前每个切片都 `getProject + queryExtracted`，N 切片 = 2N 次 DB 查询。修复后 N 切片 = 2 次。`runSliceExtract` 函数签名新增 `project?` 和 `existingExtracts?` 参数。
- 2026-06-25：**工作约定（React 内联函数 + useEffect 依赖陷阱）**：传给子组件的回调函数必须用 `useCallback` 或 `useRef` 稳定引用，否则每次渲染引用都变会导致依赖该回调的 `useEffect` 无限循环。此为灰屏问题的典型根因。
- 2026-06-25：**工作约定（状态修改需同步 DB）**：所有需要后端读取的状态修改（如 pdfPageOffset）必须同步保存到 DB，不能只更新 React state。否则后端 orchestrator 从 DB 读到旧值导致行为不一致。
- 2026-06-25：**工作约定（两个入口一套逻辑）**：自动模式（orchestrator）和手动模式（前端 App.tsx）在 extract/script/app-code 三阶段必须使用同一套 shared 函数（calculatePageRange / filterAndFormatLines / trimExtractedContent）和相同的正则/默认值/拼接逻辑，不能各自实现。修改任一端时必须同步另一端，并通过端到端对比测试验证。
- 2026-06-25：**工作约定（SSE 事件 emit 规范）**：所有 SSE 事件 emit 时必须包含 taskId（如 task_update/task_complete/task_failed），否则前端 useAutomationJob 的监听器 findIndex 找不到会触发 fetchSnapshot 风暴。断点续传分支也必须先创建/查找 task 再 emit。
- 2026-06-27：版本升级 v1.2.14：新增项目内容锁定功能。后端 `projectWriteLock` 中间件 + `getActiveAutomationJob` 查询，对关键写接口返回 409；前端 `isProjectLocked` 状态（依赖 `backgroundJob.status`）驱动 Step 1-5 写操作按钮禁用 + 锁定 banner。锁定触发条件仅依赖活跃任务状态（running/paused），与项目初始 executionMode 解耦。
- 2026-06-27：版本升级 v1.2.15：弱化 executionMode 概念 + 建立重构测试安全网。
  - **executionMode 弱化**：NewProjectModal 新建项目不再强制选模式；AutomationPanel 移除 ModeToggle；App.tsx 移除 executionMode state，视图切换由是否有活跃 automation job 决定（有活跃 job→task-manager，否则→steps）。projects.executionMode 字段仍保留（DB 兼容），但前端不再依赖它做视图分支。Step 2「智能切片」按钮和 Step 3 AutomationPanel 不再受 manual 模式条件限制，随时可用。
  - **调试脚本清理**：根目录约 40 个 test_*.py/check_*.py 一次性调试脚本迁移至 tests/scratch/，根目录只保留生产文件（pdf_extractor_oxide.py 等生产脚本保留）。
  - **测试安全网建立**：新增 `npm test` 脚本（`tsx --test tests/*.test.ts`）。新增 tests/textbook-matcher.test.ts（21 测试，覆盖 shared/textbookMatcher.ts 的 extract 核心纯函数）；新增 tests/project-lock.test.ts（5 测试，覆盖锁定中间件）。全部 33 测试通过。**约定：测试用 node:test + tsx，characterization 风格（先记录现有真实行为，重构后行为不变即通过）**。
  - **projectWriteLock 提取**：从 server.ts 内联定义提取到 middleware/projectLock.ts，采用工厂模式 `createProjectWriteLock(getActiveJob)` 支持依赖注入，默认导出 `projectWriteLock`（用 database.js 的 getActiveAutomationJob）。server.ts 改为 import 引用。此为 server.ts 路由拆分的第一步，也是测试可注入的前提。
- 2026-06-27：**工作约定（测试先行于重构）**：对无测试安全网的大重构（如 server.ts 拆分），先为核心纯函数和中间件建立 characterization 测试，再做重构。测试反映当前真实行为（而非理想行为），重构后测试仍通过即验证行为不变。
- 2026-06-27：**待办（todo.MD）**：3 项 UX 改进已记录到 todo.MD 待处理——①锁定 banner 增加「暂停以编辑」快捷动作；②缺「快速重跑单切片」入口；③三栏布局响应式适配（iPad 小屏）。后续 server.ts 路由拆分（projects/ai/automation/prompts）+ shared service 提取（替代 internalPost 自调用）也已排期，需在测试安全网扩充后进行。
- 2026-06-28：**严重 bug 修复 v1.2.16**：orchestrator 自动模式 extract 步骤被 projectWriteLock 自锁。根因：锁判断「有活跃 job 即锁」，但 orchestrator 自己就是活跃 job，通过 internalPost 调 /api/projects/:id/extract-pages 时被 409 拦截，extract 重试 3 次全失败。修复：orchestrator internalPost 统一带 `x-internal-call: orchestrator` header，projectWriteLock 识别该 header 放行内部编排调用（锁只针对用户手工入口）。**教训：锁中间件必须区分「用户手工入口」和「内部编排调用」，否则 orchestrator 会自己锁自己。** 新增 2 个单元测试覆盖该行为。此 bug 也加速了待办第4项「提取 shared service 替代 internalPost」的必要性——若 orchestrator 不走 HTTP 而走 shared service 函数，就不会有这种自锁问题。
- 2026-06-29：客户 milestone 演示视频采用约 5 分钟英文独立成片：Johnson 全程不出镜，以姓名/职位动态图形卡和英文旁白表明 Product Manager 身份；视频介绍 Autopilot/Copilot 双模式和五阶段链路（导入教材→生成切片→抽取正文/图片/表格/练习→生成情景脚本→生成互动 HTML），随后诚实说明当前视觉差距，并用 `demovideo/attachment1.mp4` 展示尚未接入系统的独立视觉实验；所有视频制作素材统一放在 `demovideo/`。
- 2026-06-29：演示视频使用系统中已有的完整项目做状态巡览，不新建项目、不重新上传教材、不触发切片/抽取/脚本/HTML 的 AI 生成任务；实时生成等待时间长且增加演示风险，视频必须诚实展示已完成结果而非伪装实时执行。
- 2026-06-29：演示数据固定为：`proj-1782457894902-yyri1s5` 展示 Autopilot 全流程（数据库核验 20 个切片均有提取、脚本和 HTML）；`proj-1782108211460-12opwih` 展示 Copilot；视觉前后对比使用其 S3（模块 `mod-3-1782108846651`）当前 HTML 与 `demovideo/attachment1.mp4`，两者基于同一切片。
- 2026-07-01：**架构决策（Codex 异步轮询）**：Step 5 Build App 的 Codex 模式从同步 fetch 改为异步轮询架构。根因：Codex 是异步 Agent（30s-30min），原 `/api/generate-app-code` 同步 `await callCodexRun()` 导致 HTTP 请求长时间 pending 无数据流，被浏览器/Node.js keepAlive/requestTimeout 中止报 `net::ERR_ABORTED`。新架构三步走：①`POST /api/codex-build/start` 创建 Codex run 立即返回 runId；②前端每 3s 轮询 `GET /api/codex-build/:runId/status` 更新状态（queued/running/completed/failed）+ elapsed 秒数；③status=completed 后 `GET /api/codex-build/:runId/result` 拉取结果。服务端拆分 `callCodexRun` 为 `startCodexRun`/`pollCodexRun`/`getCodexRunResult` 三个独立函数（[server.ts#L368-L456](file:///Users/johnsonhwang/Desktop/OUM-AIGC-V2-immersive-simulation/booktogame-ai-agent/server.ts#L368)）。前端 `handleGenerateFinalApp` 按 `buildMode` 分支：codex 走异步轮询，api 保持原同步逻辑（[App.tsx#L2301](file:///Users/johnsonhwang/Desktop/OUM-AIGC-V2-immersive-simulation/booktogame-ai-agent/src/App.tsx#L2301)）。新增状态 `codexRunId`/`codexRunStatus`/`codexRunElapsed` 驱动调试面板进度显示。**教训：长耗时异步 Agent 不能用同步 HTTP fetch 等待，必须拆分为 start/poll/result 三段式。** 旧的 `/api/generate-app-code?mode=codex` 仍保留向后兼容，但前端不再调用。
- 2026-07-01：**架构决策（Step 5 布局重构）**：移除 Build App 顶部占空间的 `Gamepad2` 横幅，改为顶部紧凑栏（切片信息 + API/Codex 引擎切换 + 构建按钮 + 调试齿轮一行排列），Scene Simulation Game 占满下方剩余空间。Codex 模式下在游戏区上方显示可折叠调试面板（runId + Prompt + 原始返回 + 状态徽章）。新增 `codexDebugOpen`（默认展开）和 `lastCodexRaw`（存 Codex 原始返回）状态。
- 2026-07-01：**架构决策（Codex Agent 范式重构 v1.3.3）**：诊断到 `Codex run running after 181s` + 黑屏的根因是**范式错配**——Codex 是异步 Agent（workspace-write 模式下会把 HTML 写到文件），但原架构期望 `final_response` 直接返回 HTML 字符串，导致 `extractValidHtml` 找不到 `<!DOCTYPE html>`。修复：①新增独立 `codex-build` aiEntry（Prompt Management 第 4 个分区），system/user prompt 明确要求 Codex 把 HTML 写到 `output/index.html`，`final_response` 只返回文件名+简短总结；②`getCodexRunResult` 优先调 `/artifacts` 列文件 → 下载 HTML artifact 内容，fallback 到 `final_response`（兼容旧 LLM 范式）；③`buildCodexPrompt` 移除末尾的『直接输出 HTML 字符串』约束（与 Agent 范式冲突）；④前端按 `buildMode` 分支加载 `codex-build` 或 `app-code` prompt，两套完全解耦，API 模式作为兜底不动。**教训：Agent 调用必须用 artifact 机制获取文件产物，不能期望 final_response 返回代码字符串。**
- 2026-07-01：**架构决策（Codex Debug 面板增强）**：新增 `codexEvents`/`codexArtifacts`/`codexArtifactName` 状态。轮询 status 时并行拉 `/api/codex-build/:runId/events`（不阻塞，失败容忍），展示 Agent 最近 15 条事件流（type + message/text）。完成后拉 `/api/codex-build/:runId/artifacts` 列出产物文件（名称+大小），标记实际下载的 HTML artifact。后端新增 `/events` 和 `/artifacts` 两个调试接口，`/result` 返回新增 `artifactName` 字段标记 HTML 来源。
- 2026-07-02：**架构决策（单章节 Paste Text 输入）**：新建项目支持 `Upload PDF / Paste Text`。Paste Text 被明确限定为单章节教材，不做目录识别和智能切片；创建时生成唯一默认模块，跳过 Preview 与 Slice 直接进入 Extract。项目通过 `sourceType` 区分输入适配器，PDF 继续按页提取，Text 将完整原文结构化为 Markdown，但两者统一写入 `extracted_content`，后续 Script 与 Build App 复用同一数据契约。
- 2026-07-02：**架构决策（全局生成要求）**：Output Language 与 Audience Description 属于系统/客户级配置，不跟项目走。Prompt Management 保存单例 `global_generation_settings`；Audience Description 进入独立历史表并按规范化文本去重。服务端在 Smart Split、Script、API Build、Codex Build 四个入口解析原 Prompt 后统一追加权威生成要求区块，冲突时以该区块为准，确保手动与自动流程一致。
- 2026-07-03：**架构决策（Codex server 全量接入）**：Codex server 最新能力已上线，本项目全量接入 `model` / `reasoning_effort` / `fast_mode`。新增 `codex-api.ts` 统一规范化 Codex run 参数并生成 `/runs` 请求体；`codex_configs` schema 升级到 v6，持久化 `defaultModel`、`defaultReasoningEffort`、`fastMode`；`server.ts` 创建 Codex run 时透传这些字段，`/api/codex-build/start` 返回实际使用参数；前端 Codex 配置页支持模型、推理强度和加速模式，Step 5 状态条与 Debug Drawer 显示本次 run 参数。凭据仍只记录位置，不记录值。
- 2026-07-03：**踩坑记录（generate-script 报错根因）**：本地流程中 `/api/generate-script` 看似报错，实际根因是前置 `GET /api/projects/:id` 日志把完整 project 对象打印到 stdout，其中包含超大 `pdfData` base64、`bookContentText` 和 `rawBlueprintData`，导致终端输出通道触发 `write EPIPE`，Node 进程退出，后续接口表现为失败。修复：新增 `logging.ts` 的 `summarizeProjectForLog`，项目详情日志只输出字段长度、计数和必要元数据；测试 `tests/logging.test.ts` 锁定日志摘要不得包含大字段内容。
- 2026-07-03：**踩坑记录（stdio EPIPE 二次修复）**：项目日志摘要化后，服务仍可能在 Codex/PTY 等输出消费者关闭时因 `process.stdout`/`process.stderr` 的未处理 `EPIPE` 事件退出。补充 `stdio-guard.ts`，在 `server.ts` 启动初期为 stdout/stderr 安装 error handler：仅忽略 `EPIPE`，其它 stream 错误继续抛出；`tests/stdio-guard.test.ts` 锁定该行为。复测真实 `/api/generate-script` 返回 200，服务进程保持存活。
- 2026-07-03：**踩坑记录（HTTP socket EPIPE 真正触发点）**：用户在自己的 shell 启动后仍复现 `GET /api/projects/:id` 后 `Error: write EPIPE`，说明 stdio 防护不足；更准确根因是项目详情接口一次性向浏览器返回约 17MB 响应（含 `pdfData` 等大字段），客户端取消/中断连接时 HTTP socket 抛出未处理 `EPIPE`。新增 `http-socket-guard.ts` 并在 `app.listen` 返回的 server 上监听 `connection`，仅忽略 HTTP socket 的 `EPIPE`/`ECONNRESET`，其它错误继续抛出；`tests/http-socket-guard.test.ts` 锁定行为。复测连续中断 8 次项目详情请求后 `/api/projects` 仍返回 200。后续工程化应进一步拆分项目详情接口：元数据先返回，大字段按需加载。
- 2026-07-03：**踩坑记录（EPIPE 最后防线 + 日志单行化）**：用户从 Step 2 切到 Step 3 仍在 `Project found` 日志后复现 `write EPIPE`，说明仅依赖 stdout/http socket 局部 listener 不足。补充 `installProcessPipeErrorHandler`：进程级 `uncaughtException` 只忽略 `EPIPE`/`ECONNRESET`，其它异常继续抛出；并把项目详情日志改为 `formatProjectSummaryForLog` 单行字符串，避免 `console.log` 展开对象产生多次写入。复测：项目详情 17MB 正常返回，连续中断 8 次详情请求后服务仍存活；Step 2→3 的 extract smoke 在当前 Codex 环境因 Python 缺 `fitz` 返回 500，但服务未崩。
- 2026-07-03：**踩坑记录（Step 3 Python 提取依赖）**：`/api/projects/:id/extract-pages` 调用 `python3 pdf_extractor_oxide.py`，运行时依赖 `PyMuPDF`（提供 `fitz`）和 `pdf-oxide`（提供 `pdf_oxide`）。本地系统 Python `/Library/Developer/CommandLineTools/usr/bin/python3` 缺这两个包时，Step 2→3 会返回 500 `ModuleNotFoundError: No module named 'fitz'`。已用 `python3 -m pip install --user PyMuPDF pdf-oxide` 安装并新增 `requirements.txt` 锁定 `PyMuPDF==1.26.5`、`pdf-oxide==0.3.70`；真实 `extract-pages` 1 页烟测返回 200。
- 2026-07-03：**合并记录（main 冲突处理）**：main 的 Paste Text / 全局生成要求 / AI 入口模型设置与本地 Codex 参数迁移发生 schema 版本号碰撞，后续以 v9 作为合并后 schema 版本，并在迁移中补齐 `projects.sourceType` 与 `codex_configs` 新字段，避免已处在旧 v6 的本地数据库漏跑另一侧迁移。
- 2026-07-06：**工程化参考项目**：`/Users/tangyin/PROJECTS/ninth_hosp_vein_api` 是可参考的 Python Django 2.2 + Django REST Framework 3.8.2 后端项目，包含 app 分层、DRF serializer/view、统一响应、权限、审计日志、签名校验、文件存储、MySQL/Redis/Docker 配置等基础设施；但该项目年代较旧且医院业务耦合较重，更适合作为工程化思路参考，不宜原样照搬到当前 AI Agent 后端。
- 2026-07-06：**后端工程化底座**：已在 `/Users/tangyin/PROJECTS/backend_framework` 初始化干净的现代 Django 后端框架，目标栈为 Python 3.12 + Django 5.2 LTS + DRF 3.17 + Celery/Redis，包含分环境 settings、统一响应/异常、health API、基础 app 边界（common/accounts/projects/files/ai/jobs）、测试与 README。依赖同时维护 `pyproject.toml`、`requirements.txt` 和 `requirements-dev.txt`，便于现代包管理与传统部署/交接两种方式使用。当前本机默认 `python3` 是 3.9.6，运行该框架前需安装 Python 3.12 并创建 `.venv`。
- 2026-07-06：**后端框架目录整理**：`/Users/tangyin/PROJECTS/backend_framework/.gitignore` 已扩展覆盖 macOS/IDE、Python 缓存、虚拟环境、`.env` 与证书、本地 SQLite/DB、media/staticfiles/logs、Celery beat 文件、coverage、build/dist/egg-info 和临时目录；清理了空的 `scripts/` 目录和 `compileall` 生成的 `__pycache__`。该目录当前尚未 `git init`，后续需先决定独立仓库还是并入主项目。
- 2026-07-06：**PR 前 .gitignore 整理**：主项目 `/Users/tangyin/PROJECTS/OUM/OUM-AIGC-agent/.gitignore` 已按依赖、构建产物、环境变量/凭据、本地数据库、Agent 本地配置、用户生成数据、Python/Node 缓存、日志、IDE/系统文件重新分组；确认 `.env.example` 不被忽略，`.env`、`booktogame.db`、`.db-backups/`、`dist/`、`uploads/`、`demovideo/`、`node_modules/`、`.venv/`、`__pycache__/`、日志等本地产物会被忽略。`uploads/` 中约 4946 个文件虽已被历史 Git 索引跟踪，但当前分支相对 `main` 的 PR diff 不包含它们。
