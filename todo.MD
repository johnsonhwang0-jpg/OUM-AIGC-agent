# TODO 目录

| # | 项目 | 优先级 | 状态 | 改动量 | 核心价值 |
|---|------|--------|------|--------|----------|
| 1 | [Build App 代码质量优化 - HTML 结构验证 + 健壮清洗](#1-build-app-代码质量优化---html-结构验证--健壮清洗) | 🔴 高 | 已实施(v1.3.15) | 中等 | 直击续写拼接根因，比正则清洗可靠一个数量级 |
| 2 | [Build App 代码质量优化 - 自我修复机制](#2-build-app-代码质量优化---自我修复机制) | 🟡 中 | 已实施(v1.4.0，通过 #11-#15 落地) | 大改动 | AI 自检自修，终极质量保障 |
| 3 | [Debug Drawer 验证按钮](#3-debug-drawer-验证按钮) | 🟢 低 | 不再实施（被 #12 #13 自动覆盖） | 小改动 | 辅助定位 HTML/JS 错误 |
| 4 | [Build App 前置 UI 风格确认阶段](#4-build-app-前置-ui-风格确认阶段) | 🟡 中 | 未决策 | 中大改动 | 先看再选，避免盲生成试错 |
| 5 | [通过自然语言对话修改已生成的 HTML](#5-通过自然语言对话修改已生成的-html) | 🟡 中 | 未决策 | 中大改动 | 局部手术式修改，修改行为=不满意标注 |
| 6 | [项目级风格一致性](#6-项目级风格一致性) | 🟡 中 | 未决策 | 小改动 | 零成本消除切片间风格割裂 |
| 7 | [单章节输入 UX 优化](#7-单章节输入-ux-优化) | 🟡 中 | 未决策 | 中改动 | 单章节路径从临时支持升级为一等公民 |
| 8 | [Prompt 模块化抽取](#8-prompt-模块化抽取) | 🟡 中 | 未决策 | 中改动 | 固定约束复用，提升生成一致性与可维护性 |
| 9 | [AI 调用量与成本统计](#9-ai-调用量与成本统计) | 🟡 中 | 未决策 | 中改动 | 量化 AI 消耗，支撑成本优化决策 |
| 11 | [Build App 自检自修复 - Stepper 进度条 + 心跳文案](#11-build-app-自检自修复---stepper-进度条--心跳文案) | 🔴 高 | 已实施(v1.4.0) | 中改动 | 生成等待期 UX，多语言适配 |
| 12 | [Build App 自检自修复 - acorn 规则化修复增强](#12-build-app-自检自修复---acorn-规则化修复增强) | 🔴 高 | 已实施(v1.4.0) | 小改动 | 即时后处理层，自动修复 JS 语法错误 |
| 13 | [Build App 自检自修复 - iframe 检测能力](#13-build-app-自检自修复---iframe-检测能力) | 🔴 高 | 已实施(v1.4.0) | 中改动 | 前端运行时错误检测，含交互验证 |
| 14 | [Build App 自检自修复 - B model 修复端点](#14-build-app-自检自修复---b-model-修复端点) | 🔴 高 | 已实施(v1.4.0) | 中改动 | 后端 AI 修复能力，生成修复版本 |
| 15 | [Build App 自检自修复 - 后台非阻塞流程 UI + 锁定编辑](#15-build-app-自检自修复---后台非阻塞流程-ui--锁定编辑) | 🔴 高 | 已实施(v1.4.0) | 中大改动 | 整合 #12-#14，串成完整自检自修复流程 |

> **#11-#15 归属说明**：均为「Build App 代码自检自修复」能力建设，是旧 #2（自我修复机制）的拆分细化。v1.4.0 已全部落地。
> **#3 不再实施**：原方案是"Debug Drawer 加手动验证按钮"，现 #12（acorn 自动修复）+ #13（iframe 自动检测）已实现自动检测+自动修复流程，手动按钮失去存在意义。

## 实施建议顺序

1. **#1 已实施**（v1.3.15）：cheerio + acorn 后处理 + 超时加固已落地
2. **#2 #11-#15 已实施**（v1.4.0）：自检自修复能力全部落地，#3 随之不再实施
3. **再做 #6**：零成本，立刻见效
4. **然后做 #5**：根本性降低试错成本，配合 #1 的 cheerio 解析精确定位
5. **#4** 按需求紧迫度排
6. **#7** 作为产品体验优化，独立排期
7. **#8** 可与其他项协同（prompt 加固内容可直接做成模块化片段）
8. **#9** 可在 STATUS 增强后顺势做（aiMeta 已含 token 数，只需落库 + 统计面板）

---

## 1. Build App 代码质量优化 - HTML 结构验证 + 健壮清洗

**优先级**：🔴 高 | **状态**：待实施 | **改动量**：中等（新增依赖 + 重写清洗逻辑）

### 方案

**位置**：`src/App.tsx` 的 `extractValidHtml`、`server.ts` 的 `dedupeOverlap` 和 HTML 后处理

#### 2.1 用 cheerio 替换正则清洗

```typescript
// 当前：extractValidHtml 用正则删除 ``` 标记 + indexOf 找 DOCTYPE
// 改为：用 cheerio 解析拼接结果
import * as cheerio from 'cheerio';
const $ = cheerio.load(html);
// 1. 检测 <script> 标签内容是否语法完整（用 acorn 解析）
// 2. 检测标签闭合平衡（cheerio 自动修复简单错乱）
// 3. 丢弃 <html> 外的杂质
const cleanHtml = $.html();
```

**为什么有效**：cheerio 能自动修复标签嵌套错乱，acorn 能检测 JS 语法错误并定位。比当前的正则清洗可靠一个数量级。

#### 2.2 改进 dedupeOverlap

- 检测窗口从 600 扩到 2000
- 找不到重叠时，检查最后一个未闭合标签，在续写前补上

**改动范围**：新增 cheerio + acorn 依赖，重写 extractValidHtml，改进 dedupeOverlap。

---

## 3. Build App 代码质量优化 - 层3 自我修复机制

**优先级**：🟡 中 | **状态**：已实施(v1.4.0，通过 #11-#15 落地) | **改动量**：大改动（新增 puppeteer + 验证端点 + 循环）

### 方案

**位置**：新增后端端点 + 前端调用

#### 流程

```
1. AI 生成 HTML
   ↓
2. puppeteer 加载 HTML
   ↓
3. 捕获 console.error 和 JS 异常
   ↓
4. 若有错误，把错误信息 + 原代码回喂 AI：
   "以下 HTML 有这些错误，请修复"
   ↓
5. AI 返回修复版
   ↓
6. 重复直到无错误或达到 3 次上限
```

**为什么有效**：形成闭环，AI 自己调试自己的代码，相当于给 AI 配了一个"测试工程师"。

**代价**：
- 引入 puppeteer（~200MB 依赖）
- 每次 build 多花 5-10s 做验证
- 需要 dev server 装 chromium

**改动范围**：新增 puppeteer 依赖，新增验证端点，前端 build 流程加验证循环。

### 实施建议

层1+层2 做完后能避免层3 频繁触发（省 token），建议作为 v2 目标。

---

## 4. Debug Drawer 验证按钮

**优先级**：🟢 低 | **状态**：不再实施（被 #12 #13 自动覆盖） | **改动量**：小改动

### 方案

在 Debug Drawer 里加一个"验证"按钮，手动触发 HTML 结构检查 + JS 语法检查，把错误信息展示出来。这样能快速定位是 HTML 结构问题还是 JS 逻辑问题，而不是只能看到"渲染失败"。

---

## 5. Build App 前置 UI 风格确认阶段

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：中大改动

### 背景

当前流程：Script → AI 直接生成完整 HTML（60K+ tokens，几十秒）。UI 风格完全不可控，不满意只能重新盲生成，每次试错成本极高。

希望增加一个"UI 小样"阶段：在投入大成本前，先低成本确认 UI 方向，用户挑一个或用自然语言描绘想要的风格，再进入 build app。

### 三种实现思路

#### 思路 A：AI 生成多个 UI 小样

脚本完成后，AI 先生成 3-4 个不同风格的小样 HTML，用户挑一个或用自然语言调整，选定后把风格作为 build app 的输入。

- 成本：每个小样 ~5K tokens，4 个 ~20K（比一次完整 build 60K 便宜 1/3）
- 优点：最贴合脚本内容，AI 可以根据脚本主题生成定制风格
- 缺点：小样质量本身不可控，可能 4 个都不满意

#### 思路 B：预设风格模板库

系统预设 6-8 个 UI 风格（极简/赛博朋克/卡通/复古/商务/手绘/暗黑...），每个模板有缩略图 + 结构化样式参数（主色/辅色/字体/圆角/阴影/氛围），用户挑选或用自然语言微调，参数注入 build prompt。

- 成本：几乎零（预设的，不调 AI）
- 优点：可控、快、用户一眼能看出差异
- 缺点：表现力受限，预设风格未必贴合具体脚本内容（"儿童英语教学"和"急救流程模拟"需要的风格差异巨大，预设模板很难覆盖）

#### 思路 C：混合（推荐）

系统提供 6-8 个基础风格锚点（带缩略图）+ AI 基于脚本内容生成 2-3 个定制小样。用户可以在任意一个基础上用自然语言调整。

- 成本：2-3 个 AI 小样 ~15K tokens
- 优点：既有快速锚点（避免用户从零想），又有 AI 定制（贴合脚本）
- 缺点：实现复杂度最高

### 待决策的 5 个关键点

#### 1. 小样形态

| 形态 | 内容 | 成本 | 体现程度 |
|------|------|------|----------|
| 完整场景 demo | 实现脚本的第一个场景完整交互 | ~10K tokens/个 | 最高，能看真实效果 |
| 纯风格 demo | 配色 + 字体 + 几个关键组件（按钮/卡片/对话框）+ 一句话氛围词 | ~3K tokens/个 | 中等，只看视觉方向 |
| CSS variables + 组件片段 | 只输出颜色变量 + 3-5 个组件的样式 | ~2K tokens/个 | 最低，最抽象 |

倾向：纯风格 demo——小样的目的是确认"视觉方向"不是"完整效果"，且成本低。完整场景 demo 太接近最终 build，失去"廉价确认"的意义。

#### 2. 生成几个小样

- 3 个：覆盖度刚好，选择不疲劳（推荐）
- 4 个：多一个备选
- 2 个：太少，差异不明显

#### 3. 自然语言调整的交互

用户说"我要更暗一点、更科技感"后，两种处理：

- A. 重新生成小样：把调整意见 + 原小样回喂 AI，生成新小样。用户能看到调整后效果。成本 +5K tokens/次
- B. 直接注入 build prompt：不重新生成小样，把调整意见作为风格描述直接塞进 build app 的 prompt。用户看不到调整后小样，盲赌最终效果。成本 0

倾向：A——既然加了小样阶段，就要让用户在小样阶段闭环确认，不要把不确定性推到昂贵的 build 阶段。

#### 4. 风格如何传递给 build app

两种方式：

- 小样 HTML 直接注入：把选定的小样 HTML 作为 build prompt 的一部分："请参考以下 UI 风格示例实现完整应用"。AI 能看到具体样式代码，还原度高。但 prompt 体积 +3-5K tokens
- 结构化参数注入：把小样的风格抽成参数（主色/辅色/字体风格/圆角/阴影/氛围词），注入 prompt。prompt 紧凑但抽象，AI 还原度取决于参数描述精度

倾向：小样 HTML 直接注入——AI 看代码比看参数描述准得多，且多 3-5K tokens 相对 60K 总量可接受。

#### 5. 流程位置

- A. 作为 Step 5 的子步骤：Step 5 先选风格再 build，UI 上是同一个 step 的两个阶段
- B. 独立成新 Step 5，Build App 变 Step 6：流程更清晰，但步骤数变多

倾向：A——避免步骤膨胀，且风格选择和 build 是强关联的，放一起更顺。

### 成本/收益账

| 方案 | tokens | 耗时 | 风格可控性 |
|------|--------|------|-----------|
| 当前（盲生成） | 60K | 30-60s | 零，看运气 |
| 思路 A（4 小样 + build） | 20K + 60K = 80K | +15s | 高，先看再选 |
| 思路 C（3 锚点 + 3 小样 + build） | 0 + 15K + 60K = 75K | +10s | 最高 |

关键收益：避免一次"不满意重新 build"（120K）就回本。假设当前不满意率 50%，平均生成 1.5 次才满意 = 90K，加小样阶段后 75-80K 一次搞定，反而省 token。

### 延伸问题

小样生成是否要和脚本内容耦合：

- 耦合：AI 看着脚本生成风格，"儿童英语教学"自动出活泼风格，"急救流程"自动出严肃风格。智能但不可控
- 不耦合：小样只展示纯视觉风格，用户自己判断哪个适合这个脚本。可控但需要用户有审美判断

倾向：部分耦合——AI 生成定制小样时参考脚本主题，但预设锚点保持中性，让用户最终决定。

### 状态

未决策，待 Johnson 考虑。

---

## 6. 通过自然语言对话修改已生成的 HTML

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：中大改动

### 背景

当前 Code 视图已支持手动编辑，但手改太累。希望支持用户用自然语言描述修改需求，AI 对已有 HTML 做局部修改，保留其他部分。

### 核心价值

**修改行为本身就是不满意标注**：
- 满意就不会改 → 不改 = 满意
- 改了 = 不满意，且改的位置就是不满意的地方
- 无需额外打分系统，修改记录天然就是质量反馈数据

这是"局部手术"方案——用户选中某个场景/元素或直接描述需求，AI 只改目标部分，避免全推倒重来。配合层2的 cheerio 解析能精确定位场景边界。

### 待决策点

- **修改粒度**：用户选中元素改 vs 全局描述"把第二步的反馈改得更明显"由 AI 定位
- **修改范围**：只改 HTML/CSS/JS 内容 vs 也允许改交互逻辑
- **历史记录**：每次对话修改是否存为新版本（与多版本管理打通）
- **上下文窗口**：60K HTML 全量塞 prompt 太大，需考虑截断/分段策略

### 状态

未决策，待 Johnson 考虑。

---

## 7. 项目级风格一致性

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：小改动（仅 prompt 注入）

### 背景

当前每个切片独立 build，同一项目下 N 个切片可能出 N 种风格，体验割裂。教材类产品强调整体感。

### 思路

第一个切片 build 完成后，其风格作为"项目基调"保存。后续切片 build 时，把项目基调注入 prompt："请保持与以下已构建切片一致的视觉风格"。

### 核心价值

零成本改动（只加一段 prompt 注入），但产品质感提升明显。避免用户看到同一本教材的 5 个切片像 5 个不同产品。

### 待决策点

- **基调来源**：第一个 build 的切片 vs 用户在小样阶段选定的风格（与 UI 小样方案耦合）
- **注入内容**：完整 HTML 作为参考（还原度高但 prompt 膨胀）vs 抽取风格参数（主色/字体/圆角等，紧凑但抽象）
- **基调变更**：用户中途换风格时，已构建的切片是否要批量重新生成

### 状态

未决策，待 Johnson 考虑。

---

## 8. 单章节输入 UX 优化

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：中改动

### 背景

当前系统默认是全书作为输入（PDF 上传 → 切片 → 多切片流程）。单章节输入（粘贴文本）只是临时做了个支持，UX 不丝滑：

- 粘贴文本路径直接生成一个默认切片 S1（`buildSingleLessonModule`），跳过了切片流程
- 单章节路径在 Step 1/2 的 UI 里没有作为"一等公民"对待，用户感知是"临时凑合"
- 全书流程和单章节流程的切换不顺畅，缺少明确的入口区分

### 核心价值

单章节是高频使用场景（老师拿一节课的教材内容做互动），不应让用户感觉是"二等流程"。优化后能提升这个核心场景的体验流畅度。

### 待决策点

- **入口区分**：Step 1 是否提供"全书上传 / 单章节粘贴"的明确模式切换（vs 当前混在一个入口里）
- **切片流程**：单章节是否仍跳过切片直接 S1，还是允许用户手动分多个小切片（一节课拆成多个互动）
- **UI 文案**：单章节路径下的 Step 2/3 文案是否需要调整（避免出现"切片列表"这种多切片语境的词）
- **状态记忆**：是否记住用户上次选择的输入模式

### 状态

未决策，待 Johnson 考虑。

---

## 9. Prompt 模块化抽取

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：中改动

### 背景

当前 build app 等 prompt 是大段整体文本，里面的约束混在一起：UI 风格约束、交互行为约束、代码规范约束、输出格式约束都写在一坨。导致：
- 修改某个约束时容易误伤其他约束
- 不同 prompt 间有重复约束但无法复用（如"输出纯 HTML 不要 markdown"在多处出现）
- 难以针对某类约束单独迭代（如想升级交互规范时不影响 UI 规范）

### 核心思路

把 prompt 按职责拆成可复用的模块化片段（snippet），每个片段聚焦一类约束，通过组合拼装成完整 prompt。

**举例——build app 的 prompt 可拆成**：

| 模块 | 内容 | 复用场景 |
|------|------|----------|
| `output-format` | 只输出纯 HTML、不要 markdown 标记、不要解释文字 | build app / 局部修改 / 小样生成 |
| `ui-constraint` | UI 风格约束（视觉一致性、配色、字体、圆角等） | build app / 小样生成 |
| `interaction-constraint` | 交互行为约束（步骤推进、反馈机制、状态管理） | build app / 局部修改 |
| `code-quality` | 代码规范（DOMContentLoaded、try-catch、id 绑定事件等） | build app / 局部修改 |
| `script-context` | 脚本内容注入（变量替换） | build app 专属 |
| `style-reference` | 项目基调/小样风格注入 | build app（与 #7 #5 耦合） |

### 核心价值

1. **一致性**：同一约束（如"不要 markdown 标记"）在所有 prompt 里措辞统一，避免某处漏改
2. **可维护性**：修改交互规范只改 `interaction-constraint` 一个片段，所有用它的 prompt 同步生效
3. **可迭代**：可以单独 A/B 测试某个模块的措辞效果
4. **与 #1 协同**：#1 的 prompt 加固内容（DOMContentLoaded、try-catch 等）直接做成 `code-quality` 模块，避免散落在各处

### 待决策点

- **存储方式**：硬编码在代码里（简单）/ 存 DB 可编辑（灵活但复杂）/ 部分硬编码部分可编辑
- **与现有 prompt-templates 的关系**：是替换现有 template 还是作为 template 的"构建块"（用户在 template 里引用 `{{snippet:code-quality}}`）
- **粒度**：粗粒度（5-6 个模块）vs 细粒度（10+ 个模块）
- **版本管理**：模块片段是否需要版本化（迭代时能回退）

### 与其他 todo 的协同

- **#1**：层1 的 prompt 加固内容直接做成 `code-quality` 模块
- **#5**：小样生成 prompt 复用 `output-format` / `ui-constraint` 模块
- **#6**：局部修改 prompt 复用 `code-quality` / `interaction-constraint` 模块
- **#7**：项目基调注入通过 `style-reference` 模块实现

### 状态

未决策，待 Johnson 考虑。

---

## 10. AI 调用量与成本统计

**优先级**：🟡 中 | **状态**：未决策 | **改动量**：中改动

### 背景

当前 AI 调用消耗完全是黑箱：
- 不知道一个项目从头到尾花了多少 tokens
- 不知道哪个阶段（slice/script/build）是 token 大户
- 不知道续写机制实际多吃了多少 tokens
- 无法量化"maxTokens 调大后到底省了多少"
- 无法估算单项目/单用户的 API 成本

STATUS 增强后，`aiMeta` 已包含 `promptTokens` / `completionTokens` / `totalTokens` / `continuationRounds` / `elapsedMs` / `finishReason`，但这些数据只在 Debug Drawer 里临时展示，没有落库，调用完就丢了。

### 核心思路

每次 AI 调用完成后，把 `aiMeta` + 上下文信息（项目/切片/阶段/模型）落库，提供统计面板。

**数据模型**（新增 `ai_call_logs` 表）：

| 字段 | 说明 |
|------|------|
| id | 主键 |
| projectId | 关联项目 |
| moduleId | 关联切片（可空） |
| stage | `slice` / `script` / `build` |
| model | 模型名 |
| provider | 供应商 |
| promptTokens | 输入 token 数 |
| completionTokens | 输出 token 数 |
| totalTokens | 总 token 数 |
| continuationRounds | 续写轮次 |
| elapsedMs | 耗时（毫秒） |
| finishReason | 结束原因（stop/length/interrupted） |
| createdAt | 调用时间 |

**统计维度**：
- 按项目：单项目总消耗、各阶段占比
- 按阶段：slice/script/build 的平均 token/耗时
- 按模型：不同模型的 token 效率对比
- 按时间：日/周/月趋势
- **成本估算**：基于模型定价表（prompt/completion 单价）计算金额

### 统计面板设计

**位置**：Setting 页新增"用量统计"tab，或独立成新页面

**核心指标卡**：
- 今日/本周/本月总 tokens
- 今日/本周/本月总成本（估算）
- 今日/本周/本月调用次数
- 平均续写轮次

**图表**：
- 各阶段 token 占比（饼图）
- 每日 token 消耗趋势（折线图）
- 各模型消耗对比（柱状图）
- 续写轮次分布（直方图）

**明细表**：可筛选项目/阶段/时间范围，导出 CSV

### 待决策点

- **定价表维护**：硬编码在代码里 vs 存 DB 可编辑 vs 从 API 实时查（各供应商是否有 pricing API）
- **统计范围**：只统计本项目本地数据 vs 支持多项目汇总（如果未来要多用户）
- **面板位置**：Setting 里一个 tab vs 独立路由 vs Dashboard 首页
- **成本估算精度**：用各供应商官方定价 vs 用户自定义实际采购价
- **是否统计 Codex 模式**：Codex 调用的 token 数需要从 events 里解析，格式和 API 模式不同

### 与现有数据的协同

- **aiMeta 已就绪**：`callAIByProvider` 返回的 meta 字段直接落库即可，无需改 AI 调用逻辑
- **与 #6 协同**：自然语言修改也是 AI 调用，同样落库统计，能对比"一次 build vs 多次局部修改"的成本差异
- **与 maxTokens 优化协同**：能量化验证 maxTokens 调整对续写轮次和总 token 的影响

### 状态

未决策，待 Johnson 考虑。

---

## 11. Build App 自检自修复 - Stepper 进度条 + 心跳文案

**优先级**：🔴 高 | **状态**：已实施(v1.4.0) | **改动量**：中改动（新增组件 + 多语言文案）

### 背景

Build App 单次生成耗时 400-500s，当前 UI 只有一个 spinner + "生成中"文字，用户在 7-8 分钟等待中完全不知道进展到哪了、还要等多久，体验极差。

### 目标

在 Step 5 Build App 生成期间，把单一的 spinner 升级为分阶段 stepper + 心跳文案，让用户清楚知道：
- 当前在哪个阶段（A model 生成中 / 收尾中）
- 已用时间 + 预计还需
- 后台正在做什么（拟人化文案，随时间切换）

### 方案

#### 11.1 Stepper 结构（2 节点）

```
[1. AI 构建中] ────── [2. 收尾]
     ●                 ○
   进行中
```

- 节点 1：AI 构建中（A model 生成，占 95% 时间，~400s）
- 节点 2：收尾（cheerio+acorn 后处理 + 版本落库，~1-2s）

> 故意只做 2 节点不做 4 节点：用户不需要知道 AI 内部在干嘛，只需要知道"还在生成 vs 快好了"。节点越多，节点间切换的误差越大（AI 生成时长方差大），反而让进度条不准。

#### 11.2 心跳文案（随时间切换）

每 15-30s 切换一条，循环播放，文案来自 `global_generation_settings.outputLanguage`：

**zh（简体）**：
```ts
const HEARTBEATS_ZH = [
  "正在阅读脚本内容，构思交互结构…",
  "设计场景布局和视觉风格…",
  "编写 DOM 结构和样式…",
  "实现交互逻辑和状态管理…",
  "渲染关键组件和动画效果…",
  "校验代码完整性和标签闭合…",
  "打磨细节，即将完成…",
];
```

**zh-TW（繁体）**：
```ts
const HEARTBEATS_ZH_TW = [
  "正在閱讀腳本內容，構思互動結構…",
  "設計場景布局和視覺風格…",
  "編寫 DOM 結構和樣式…",
  "實現互動邏輯和狀態管理…",
  "渲染關鍵元件和動畫效果…",
  "校驗程式碼完整性和標籤閉合…",
  "打磨細節，即將完成…",
];
```

**en（英文）**：
```ts
const HEARTBEATS_EN = [
  "Reading the script, designing interaction structure…",
  "Crafting scene layout and visual style…",
  "Writing DOM structure and CSS…",
  "Implementing interaction logic and state…",
  "Rendering key components and animations…",
  "Verifying code integrity and tag closure…",
  "Polishing details, almost done…",
];
```

#### 11.3 时间显示

- **已用时间**：从生成开始计时，`mm:ss` 格式，每秒刷新
- **预计还需**：基于历史平均耗时（先硬编码 400s，后续 #9 落库后可用真实平均值）

```
已用 03:24 · 预计还需 01:16
```

#### 11.4 多语言适配

- 文案来源：从 `global_generation_settings.outputLanguage` 读取（已有字段）
- 支持 `zh-CN` / `zh-TW` / `en` 三种
- 组件内部维护三套文案常量，按当前语言选择
- 兜底：未匹配时 fallback 到 `zh-CN`

### 改动范围

- 新增组件 `BuildProgressStepper`（或内联到 Step 5 区域）
- App.tsx：生成中状态从 spinner 切换到 Stepper
- 复用现有 `globalGenerationSettings.outputLanguage`，无需新增状态

### 验收标准

- [ ] 生成开始即显示 Stepper，节点 1 高亮"进行中"
- [ ] 心跳文案每 20s 左右切换，语言与全局设置一致
- [ ] 已用时间每秒刷新，格式 `mm:ss`
- [ ] 生成完成后节点 1 变绿勾，节点 2 快速闪过，Stepper 消失
- [ ] 切语言后（zh↔en）下次生成文案随之变化

---

## 12. Build App 自检自修复 - acorn 规则化修复增强

**优先级**：🔴 高 | **状态**：已实施(v1.4.0) | **改动量**：小改动（增强现有 detectJsErrors）

### 背景

v1.3.15 已有 `detectJsErrors`（acorn 检测 JS 语法错误），但**只检测不修复**。常见的可规则化修复的错误（缺分号、缺逗号、多余尾逗号、单引号/双引号不匹配）目前都依赖 B model 修复，浪费 token。

### 目标

把 acorn 从"只检测"升级为"检测 + 规则化修复"，能自动修掉一类低级语法错误，让 B model 只处理真正需要语义理解的错误。

### 方案

#### 12.1 可规则化修复的错误类型

| 错误类型 | acorn 报错信息 | 修复策略 |
|---------|---------------|---------|
| 缺分号 | `Unexpected token` 后跟行尾 | 在报错位置前插入 `;` |
| 缺逗号 | `Unexpected token }` 或 `Unexpected identifier` | 在报错位置前插入 `,` |
| 多余尾逗号 | `Unexpected token )` 在函数调用末尾 | 删除尾逗号 |
| 单引号字符串未闭合 | `Unterminated string constant` | 补 `'` 或改用模板字符串 |
| 对象字面量缺冒号 | `Unexpected token ,` 在对象属性后 | 插入 `:` |

#### 12.2 修复循环

```ts
function repairJsErrors(jsCode: string): { code: string; repairs: string[] } {
  let code = jsCode;
  const repairs: string[] = [];
  for (let i = 0; i < 5; i++) {  // 最多 5 轮，避免死循环
    const errors = detectJsErrors(code);
    if (errors.length === 0) break;
    const fixed = applyRuleBasedFix(code, errors[0]);  // 每轮只修第一个错误
    if (!fixed) break;  // 无法规则化修复，交给 B model
    repairs.push(`修复: ${errors[0]}`);
    code = fixed.code;
  }
  return { code, repairs };
}
```

#### 12.3 与现有流程的整合

```
generate-app-code 端点：
  rawHtml = AI 生成
  ↓
  postProcessHtml(rawHtml)  // cheerio 修复 HTML（已有）
  ↓
  repairJsErrors(extractedJs)  // 新增：acorn 规则化修复
  ↓
  detectJsErrors(repairedJs)   // 复查，剩余错误透传给前端
  ↓
  返回 { code, _meta: { htmlRepairs, jsRepairs, jsErrors } }
```

### 改动范围

- `server.ts`：新增 `repairJsErrors` + `applyRuleBasedFix` 函数
- `generate-app-code` 端点：在 `detectJsErrors` 前调用 `repairJsErrors`
- `_meta` 新增 `jsRepairs` 字段（修复记录）

### 验收标准

- [ ] 喂入"缺分号"的 JS，能自动修复并通过 acorn 复查
- [ ] 喂入"缺逗号"的 JS，能自动修复
- [ ] 无法规则化修复的错误（如真正的语法结构错误）仍透传到 `jsErrors`
- [ ] `_meta.jsRepairs` 记录每条修复
- [ ] 修复循环有上限（5 轮），不会死循环

---

## 13. Build App 自检自修复 - iframe 检测能力

**优先级**：🔴 高 | **状态**：已实施(v1.4.0) | **改动量**：中改动（新增前端检测模块）

### 背景

当前只有后端静态检测（cheerio+acorn），无法发现运行时错误（如 `undefined is not a function`、DOM 元素不存在、事件绑定失败）。需要前端 iframe 动态加载生成的 HTML，捕获运行时错误。

### 目标

A model 生成代码并立即展示给用户后，后台用隐藏 iframe 加载同一份 HTML，捕获：
- JS 运行时错误（`window.onerror` + `unhandledrejection`）
- 关键 DOM 元素是否存在
- 轻量交互验证（点击主按钮是否触发预期行为）
- 渲染检查（iframe body 是否有可见内容）

### 方案

#### 13.1 检测流程

```
A model 生成 → 立即展示给用户
                ↓（后台并行）
                iframe 加载 HTML
                ↓
                ├─ window.onerror → 收集 JS 错误
                ├─ unhandledrejection → 收集 Promise 错误
                ├─ DOM 检查：document.querySelectorAll('[id]') 是否有预期元素
                ├─ 渲染检查：document.body.scrollHeight > 0
                └─ 轻量交互：dispatchEvent(new Event('click')) on 主按钮
                ↓
                2-3s 后汇总检测结果
                ├─ 无错误 → 静默通过
                └─ 有错误 → 触发 #14 B model 修复
```

#### 13.2 检测能力清单

| 检测项 | 实现方式 | 能发现的问题 |
|-------|---------|------------|
| JS 错误捕获 | `iframe.contentWindow.onerror` | undefined 访问、类型错误、函数调用失败 |
| Promise 错误 | `iframe.contentWindow.addEventListener('unhandledrejection')` | async 错误未捕获 |
| DOM 元素检查 | `querySelectorAll('[id]')` 列表 | 关键元素是否存在 |
| 渲染检查 | `body.scrollHeight / offsetWidth` | 白屏、布局塌陷 |
| 轻量交互 | `dispatchEvent(new Event('click'))` | 事件绑定失败、状态切换异常 |

#### 13.3 安全边界

- iframe 用 `sandbox="allow-scripts"` 加载，禁止访问父窗口
- 检测时长硬上限 5s，超时即判定"检测失败"（不阻塞用户）
- 检测过程不影响用户已看到的 preview（独立隐藏 iframe）

### 改动范围

- 新增 `src/utils/iframeValidator.ts`
- App.tsx：生成完成后异步触发 iframe 检测
- 检测结果存入 state，供 #15 UI 整合层使用

### 验收标准

- [ ] 喂入含 `undefinedFunc()` 的 HTML，能捕获到 ReferenceError
- [ ] 喂入 body 为空的 HTML，能检测到"渲染异常"
- [ ] 检测在 5s 内完成，超时有兜底
- [ ] 检测过程不影响用户操作（独立 iframe）
- [ ] 检测结果可被 #15 的 UI 流程消费

---

## 14. Build App 自检自修复 - B model 修复端点

**优先级**：🔴 高 | **状态**：已实施(v1.4.0) | **改动量**：中改动（新增后端端点）

### 背景

#12 acorn 修复只能处理规则化语法错误，#13 iframe 检测只能发现问题。真正"修代码"需要 AI 理解错误语义并重写有问题的部分——这是 B model 的职责。

### 目标

新增后端端点，接收"原代码 + 错误列表"，调用 B model 生成修复版，存为新版本（`model=ai-self-check`），返回给前端供版本对比。

### 方案

#### 14.1 端点契约

```
POST /api/projects/:id/app-code/:moduleId/repair
Body: {
  versionId: string,        // 原版本 id
  errors: string[],         // 来自 #12 #13 的错误列表
  repairModel?: {           // 可选，默认从 ai_entry_model_settings 读
    provider: string,
    model: string,
  }
}
Response: {
  newVersionId: string,
  code: string,
  _meta: { aiMeta, htmlRepairs, jsErrors }
}
```

#### 14.2 修复 Prompt 结构

```ts
const REPAIR_SYSTEM_PROMPT = `
你是一名前端代码修复专家。下面是一段有错误的 HTML 应用代码，以及检测到的错误列表。
请基于错误列表修复代码，保留所有正确部分不变，只修改有问题的部分。
- 输出完整的修复后 HTML（不要 diff）
- 不要解释，直接输出代码
- 保持原有视觉风格和交互逻辑
- 确保所有 HTML 标签严格闭合，最后一个字符是 </html>
`;

const REPAIR_USER_PROMPT = `
## 原代码
${originalCode}

## 检测到的错误
${errors.map((e, i) => `${i+1}. ${e}`).join('\n')}

请修复以上错误，输出完整 HTML。
`;
```

#### 14.3 版本管理

- 修复版存为新版本，`model = "ai-self-check"`，`versionName = "AI 自检修复 · ${时间}"`
- 不自动激活，由用户在版本对比后决定是否切换
- 与 v1.3.15 的多版本管理（`saveGeneratedAppCodeVersion`）对接

### 改动范围

- `server.ts`：新增 `POST /api/projects/:id/app-code/:moduleId/repair` 端点
- 复用现有 `callAIByProvider` + `postProcessHtml` + `detectJsErrors`
- 复用现有 `saveGeneratedAppCodeVersion` 存新版本

### 验收标准

- [ ] curl 调用端点，传入错误列表，能返回修复版 code
- [ ] 修复版存为新版本，model 标记为 `ai-self-check`
- [ ] 修复版同样经过 cheerio+acorn 后处理
- [ ] 原版本不被修改
- [ ] 超时配置 ≥ 600000ms（与 generate-app-code 一致）

---

## 15. Build App 自检自修复 - 后台非阻塞流程 UI + 锁定编辑

**优先级**：🔴 高 | **状态**：已实施(v1.4.0) | **改动量**：中大改动（前端流程整合）

### 背景

#12 #13 #14 是三个独立能力，本项是把它们串成完整流程的 UI 整合层。核心原则（Johnson 原话）：

> "生成代码后立即展示给用户看，哪怕要走自检和修复流程也要先把最开始的代码结果 preview 给用户。"
> "如果有 AI 修复在执行，就不要让用户编辑代码，除非用户把 AI 检测+修复流程给手动终止了。"

### 目标

A model 生成完成后：
1. 立即展示 preview（不等检测/修复）
2. 后台并行跑 #12（已在前置环节完成）+ #13 iframe 检测
3. 检测有问题才触发 #14 B model 修复（非阻塞，状态条提示）
4. 修复期间锁定代码编辑，用户可手动终止流程

### 方案

#### 15.1 完整流程

```
Step 1: A model 生成 (400s) — 显示 #11 Stepper
    ↓
Step 2: 即时后处理 (<1s) — cheerio + acorn 规则化修复（#12）
    ↓
✅ 立即展示给用户（preview + code 可切换）
    │
    │  后台并行：
    │  Step 3: iframe 检测 (2-3s)（#13）
    │    ├─ 无错误 → 静默通过，状态条显示"自检通过"
    │    └─ 有错误 → Step 4
    │  Step 4: B model 修复 (400s)（#14）
    │    → 生成新版本 model=ai-self-check
    │    → 非阻塞通知用户"修复完成，是否查看修复版？"
    └─ 用户可继续操作
```

#### 15.2 状态条 UI

preview 顶部新增非阻塞状态条（不遮挡内容）：

```
状态 1（检测中）：🔍 正在自检代码... [查看详情]
状态 2（检测通过）：✅ 自检通过
状态 3（修复中）：🔧 AI 正在修复 3 个问题... [终止] [查看详情]
状态 4（修复完成）：✅ 修复版已生成 [查看修复版] [忽略]
状态 5（用户终止）：⚠️ 已终止自检流程，代码可编辑
```

#### 15.3 代码编辑锁定

修复期间（状态 3）：
- Code 视图 textarea 设为 `readOnly`
- 顶部提示"AI 修复进行中，代码已锁定"
- 提供"终止 AI 检测+修复"按钮
- 用户点击终止 → 状态 5 → 恢复编辑能力

#### 15.4 版本对比

修复完成后，状态 4 的"查看修复版"按钮：
- 打开版本对比弹窗（左右分栏：原版 vs 修复版）
- preview 各自渲染
- 用户选择"使用修复版"（激活修复版）或"保留原版"

### 改动范围

- `App.tsx`：新增 `selfCheckState`（idle/checking/clean/repairing/done/aborted）
- 新增状态条组件
- Code 视图根据 `selfCheckState` 控制 `readOnly`
- 串联 #12 #13 #14 的调用时序
- 版本对比弹窗（可复用现有版本切换 UI）

### 验收标准

- [ ] A model 生成完成后，preview 立即可见，不等 iframe 检测
- [ ] 后台 iframe 检测在 5s 内完成，无错误时状态条静默显示"自检通过"
- [ ] 有错误时自动触发 B model 修复，状态条显示"修复中"
- [ ] 修复期间 Code 视图只读，顶部有锁定提示
- [ ] "终止"按钮可中止修复流程，恢复编辑能力
- [ ] 修复完成后非阻塞通知，不强制切换 preview
- [ ] 版本对比弹窗能左右分栏预览原版/修复版

### 依赖

- #12 acorn 规则化修复（前置）
- #13 iframe 检测（前置）
- #14 B model 修复端点（前置）
