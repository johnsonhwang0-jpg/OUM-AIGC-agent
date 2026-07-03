# UI Guideline

> 本文档从现有代码中提炼事实规范，作为后续 UI 统一调整的基准。
> 暗色主题 · Tailwind CSS 4 · 三套字体 · 语义化强调色。

---

## 1. 设计理念

**暗色优先，信息密度高于装饰。** 这是一个 AI 工具型应用，用户是开发者/教育工作者，需要长时间盯着屏幕工作。设计目标：

- **降低视觉噪音**：背景分层用深色 hex 梯度，不用渐变背景
- **语义化强调色**：每个颜色对应一个明确语义（cyan=主操作/emerald=成功/red=危险），不混用
- **克制装饰**：发光阴影仅用于主 CTA，渐变仅在 AIManagement 品牌表达处使用，其余纯色
- **结构即信息**：label 用 `uppercase tracking-wider` 体现层级，不靠装饰线

---

## 2. 颜色系统

### 2.1 背景层级（语义化 token，替代硬编码 hex）

当前代码用了 7+ 种硬编码 hex，建议在 `@theme` 中定义为语义 token：

| Token | 当前 hex | 用途 |
|---|---|---|
| `--color-bg-base` | `#050508` | 应用根背景、输入框背景（最深） |
| `--color-bg-panel` | `#0a0a0f` | 主面板、卡片、Drawer、Modal 主体 |
| `--color-bg-toolbar` | `#07070a` | 工具栏、侧栏、Toggle 容器 |
| `--color-bg-card` | `#09090e` | 表格、空状态卡片 |
| `--color-bg-nested` | `#050508` | 嵌套块、可折叠内容 |
| `--color-bg-modal` | `#0a0a0f` | Modal 容器（统一，不再用 `#1a1a2e` 紫调） |

**规则**：背景从深到浅分层，`base < panel < toolbar < card`。嵌套内容永远比父容器深或同色，不用更浅的色。

### 2.2 文字色

| 层级 | class | 用途 |
|---|---|---|
| 强调 | `text-white` | 标题、激活态、主按钮文字 |
| 正文 | `text-slate-200` | 默认正文、表格内容 |
| 次正文 | `text-slate-300` | 次级文字、表格单元格 |
| 标签 | `text-slate-400` | label、表头、inactive tab、icon |
| 提示 | `text-slate-500` | 占位提示、micro label、空状态 |
| 极弱 | `text-slate-600` | placeholder、禁用文字 |

### 2.3 强调色（语义化分工，不可混用）

| 强调色 | 语义 | 使用场景 |
|---|---|---|
| **cyan** | 主品牌 / 主操作 / 进行中 | 主 CTA、focus 边框、running 状态、品牌头像 |
| **purple** | Prompt 管理 / AI 配置 | AIManagement 主题、Prompt 编辑 focus |
| **emerald** | 成功 / 完成 / Codex | completed 状态、Codex 构建、API key 启用 |
| **amber** | 警告 / 暂停 / AI 解析 | paused 状态、警告横幅 |
| **red** | 危险 / 失败 / 删除 | failed 状态、删除按钮、取消按钮 |
| **blue** | 信息 / 文档 | info 卡片、说明区块 |

**规则**：
- `cyan` 是主品牌色，全局主 CTA 和 focus 统一用 cyan
- `purple` 仅用于 AIManagement 区域，不扩散到主应用
- `emerald`/`amber`/`red` 是状态色，不用于装饰
- ❌ **禁止** `green-400`/`yellow-400`（App.tsx:3240-3249 历史遗留，需改为 emerald/amber）

### 2.4 边框色

| 色值 | 用途 |
|---|---|
| `border-white/10` | **默认**：卡片、Modal、Drawer、分隔线 |
| `border-white/5` | 更轻的分隔（侧栏内） |
| `border-white/15` | 下拉浮层 |
| `border-white/20` | hover/选中态 |
| `border-{color}-500/20` | 强调色容器（如 `border-cyan-500/20`） |

---

## 3. 字体系统

### 3.1 字体族（`index.css` @theme 已定义）

```css
--font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;     /* 正文 */
--font-display: "Space Grotesk", sans-serif;                     /* 标题/品牌 */
--font-mono: "JetBrains Mono", ui-monospace, monospace;          /* 代码/ID/Prompt */
```

### 3.2 字号层级

| 层级 | class | 用途 |
|---|---|---|
| 页面标题 | `text-xl font-bold` | 页面 h1 |
| 区块标题 | `text-lg font-bold` | 区块 h2、Modal 标题 |
| 小节标题 | `text-base font-bold` | 小节 h3 |
| 正文 | `text-sm` | 段落、说明（14px） |
| 次正文 | `text-xs` | 表格、按钮文字、说明（12px） |
| 表头/标签 | `text-xs font-semibold text-slate-400 uppercase tracking-wider` | **强约定**：所有 label |
| micro label | `text-[10px] font-bold text-slate-500 uppercase tracking-wider` | Drawer/调试区 label |
| 极小 | `text-[9px]` | 仅用于状态徽章 meta，不用于正文 |

**规则**：
- `uppercase tracking-wider` 是 label 体系的强约定，表头、字段标签、micro label 必须遵守
- `font-mono` 用于：代码、Prompt 模板、ID、JSON、运行时输出
- ❌ **禁止** `text-[9px]`/`text-[8px]` 用于正文，仅限 meta 徽章

---

## 4. 间距与圆角

### 4.1 padding

| 场景 | 值 |
|---|---|
| 页面/大区段 | `p-6` |
| 卡片 | `p-4` 或 `p-6` |
| Modal header/footer | `px-6 py-4` |
| Drawer | `p-4` |
| 大按钮 | `px-6 py-2.5` |
| 中按钮 | `px-5 py-2` |
| 小按钮 | `px-3 py-1.5` 或 `px-2.5 py-1` |
| 表头/单元格 | `p-3` 或 `px-4 py-3` |

### 4.2 gap

| 值 | 用途 |
|---|---|
| `gap-1.5` | icon + 文字（最常见） |
| `gap-2` | 按钮组、紧凑项 |
| `gap-3` | 卡片间 |
| `space-y-4` | 表单字段 |
| `space-y-6` | 大区段 |

### 4.3 圆角

| 值 | 用途 |
|---|---|
| `rounded-2xl` | **卡片/Modal/Drawer/大容器**（铁律） |
| `rounded-xl` | 大按钮、Toggle 组、内嵌容器 |
| `rounded-lg` | 按钮、输入框、小卡、徽章 |
| `rounded-md` | tab、小 badge |
| `rounded-full` | 状态点、头像、pill |

---

## 5. 按钮系统

### 5.1 主按钮（Primary，实色 cyan + 发光阴影）

```tsx
// 大 CTA
className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold rounded-xl text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-400/25 transition cursor-pointer disabled:opacity-35 disabled:shadow-none"

// 中 CTA
className="bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] border border-cyan-400/20 transition cursor-pointer"
```

**用途**：页面/区块的主要执行动作（生成、构建、启动）。
**规则**：发光阴影 `shadow-[0_0_15-20px_rgba(6,182,212,0.3-0.4)]` 是主 CTA 的标志，其他按钮不用。

### 5.2 次要按钮（Secondary，白透明）

```tsx
className="px-5 py-2 border border-white/10 text-slate-300 bg-white/5 hover:bg-white/10 font-semibold rounded-xl text-sm transition cursor-pointer"
```

**用途**：取消、次要操作、Modal footer 的副按钮。

### 5.3 危险按钮（Danger，红色调）

```tsx
// 软调（默认）
className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer"
```

**用途**：删除、取消任务、停止。

### 5.4 幽灵按钮（Ghost，图标）

```tsx
className="p-2 rounded-lg hover:bg-white/10 text-slate-400 transition cursor-pointer"
```

**用途**：关闭、设置齿轮、纯图标操作。

### 5.5 色调按钮（Tinted，状态操作）

```tsx
className="bg-{color}-500/10 hover:bg-{color}-500/20 text-{color}-400 border border-{color}-500/20 rounded-lg px-2.5 py-1 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
```

**颜色映射**：
- start/resume → `cyan`
- cancel/stop → `red`
- pause → `amber`
- view/download → `emerald`
- retry → `orange`（唯一例外）

**用途**：TaskManager 操作、状态相关动作。

### 5.6 渐变按钮（❌ 已全面禁止）

**规则**：
- ❌ **禁止所有渐变按钮**，包括 `from-purple-500 to-cyan-500`、`from-emerald-500 to-teal-500`、半透明渐变等
- 所有原渐变按钮统一改为 **primary 实色 cyan 按钮**（见 5.1）
- 品牌表达通过图标、色调按钮（5.5）和容器边框色体现，不再用渐变按钮

---

## 6. 容器规范

### 6.1 卡片（Card）

```tsx
className="border border-white/10 rounded-2xl bg-[#0a0a0f] shadow-xl p-6"
```

**变体**：
- 交互卡片（hover）：加 `hover:border-cyan-500/30 transition`
- 空状态：`text-center` + 内部居中布局

### 6.2 Modal（三段式）

```tsx
// overlay
className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"

// container
className="bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-2xl max-w-2xl max-h-[85vh] flex flex-col"

// header
className="px-6 py-4 border-b border-white/10 flex items-center justify-between"

// body
className="flex-1 overflow-y-auto p-6 space-y-4"

// footer
className="px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3"
```

**规则**：Modal 背景统一用 `bg-[#0a0a0f]`，❌ 禁止 `bg-[#1a1a2e]` 紫调（AIManagement 历史遗留）。

### 6.3 Drawer（右侧滑出）

```tsx
// overlay
className="fixed inset-0 bg-black/50 z-40"

// panel
className="fixed top-0 right-0 h-full w-[520px] bg-[#0a0a0f] border-l border-white/10 z-50 flex flex-col shadow-2xl"

// header
className="p-4 border-b border-white/10 flex items-center justify-between shrink-0"

// body
className="flex-1 overflow-y-auto p-4 space-y-4"

// footer
className="p-4 border-t border-white/10 shrink-0"
```

### 6.4 输入框

```tsx
// 主应用（cyan focus）
className="bg-[#050508] border border-white/10 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-600 transition"

// AIManagement（purple focus，仅该区域）
className="bg-white/5 border border-white/10 focus:border-purple-500/50 outline-none rounded-lg px-3 py-2 text-sm text-white"
```

**规则**：
- 全局 focus 统一用 `cyan`，仅 AIManagement 区域用 `purple`
- textarea 用于代码/模板时加 `font-mono resize-y leading-relaxed`

### 6.5 左侧导航 + 右侧内容布局（Setting 页面范式）

```tsx
// 外层 flex 容器
className="flex h-full"

// 左侧导航栏
className="w-64 border-r border-white/10 flex flex-col shrink-0"
// 导航栏内部：分组 label + 导航项列表
className="p-4 space-y-2"
// 分组 label
className="text-[10px] uppercase tracking-wider text-slate-500 px-2 mb-2"

// 右侧内容区
className="flex-1 overflow-y-auto p-6"
```

**导航项样式**：
```tsx
// active（tinted 色块，用该组的语义色）
className="bg-{color}-500/20 border-{color}-500/40 text-{color}-300 p-3 rounded-lg border"

// inactive
className="bg-white/5 border-white/10 hover:bg-white/10 p-3 rounded-lg border"
```

**规则**：
- 左侧导航项名称必须与右侧主标题**完全一致**（点"智能切片"→右侧显示"智能切片"）
- 多子项组（如 Build App 含 API/Codex CLI）在右侧内容区顶部用子 tab 切换，左侧组名保持统一

### 6.6 子 tab 切换（组内多模式）

```tsx
// 容器
className="flex items-center gap-1 mb-4 pb-3 border-b border-white/5"

// active tab（tinted）
className="px-3 py-1.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-semibold"

// inactive tab
className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white border border-transparent text-xs font-semibold"
```

**规则**：子 tab 用于同一组内的模式切换（如 API vs Codex CLI），颜色跟随组语义色。

### 6.7 概览卡片网格（状态速览）

```tsx
// 网格容器
className="grid grid-cols-3 gap-4"

// 单张卡片
className="rounded-xl border border-white/10 bg-[#0a0a0f] p-4"
// 卡片内：图标 + 标题 + 摘要 + 编辑按钮（右上角）
```

**用途**：3 个 AI 调用入口的当前模型配置速览（CurrentModelsOverview）。
**规则**：卡片右上角放编辑入口（图标按钮），点击内联展开 ModelSelectorInline 切换。

### 6.8 表格（Prompt/Key 列表）

```tsx
// 外层
className="border border-white/10 rounded-xl overflow-hidden"

// thead
className="bg-white/5 border-b border-white/10"
// th
className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider"

// 行 hover
className="hover:bg-white/5"
```

**规则**：表格统一用 `rounded-xl` 外框，表头用 `uppercase tracking-wider` 强约定，状态列用徽章（5.5 色调按钮样式）。

---

## 7. 状态色映射

### 7.1 任务状态（权威定义）

| 语义 | 文字色 | 背景/边框 | 圆点 |
|---|---|---|---|
| success/completed | `text-emerald-400` | `bg-emerald-500/10 border-emerald-500/20` | `bg-emerald-400` |
| running/active | `text-cyan-300` | `bg-cyan-500/10 border-cyan-500/20` | `bg-cyan-400 animate-pulse` |
| failed/error | `text-red-400` | `bg-red-500/10 border-red-500/20` | `bg-red-400` |
| paused/warning | `text-amber-300` | `bg-amber-500/10 border-amber-500/20` | `bg-amber-400` |
| pending/idle | `text-slate-500` | `bg-white/5 border-white/10` | `bg-slate-600` |

**规则**：❌ 禁止 `green-400`/`yellow-400`（App.tsx:3240-3249 违规，需统一为 emerald/amber）。

### 7.2 引擎模式

| 模式 | 色 | 按钮样式 |
|---|---|---|
| API 构建 | cyan | primary 实色按钮 |
| Codex 构建 | emerald | primary 实色按钮（emerald 变体） |

---

## 8. 已知不一致点（需修正）

以下是从代码中发现的违反规范的地方，按优先级排序：

### ✅ 已修复

1. ~~**ApiDebugDrawer 执行按钮渐变**~~（v1.3.11 已改为实色 cyan）
2. ~~**AI 调用状态色用 green/yellow**~~（v1.3.11 已改为 emerald/amber）
3. ~~**AIManagement Modal 用紫调背景**~~（v1.3.11 已改为 `#0a0a0f`）
4. ~~**AIManagement 输入框用紫调背景**~~（v1.3.11 已改为 `#050508`）
5. ~~**ModelSelector 下拉用独立背景**~~（v1.3.11 已改为 `#0a0a0f`）
6. ~~**AIManagement 4 处渐变按钮**~~（New Prompt / Add API Key / 2 处 Modal Save，本次已改为实色 cyan + glow）
7. ~~**Prompt Management 左右名称不一致**~~（左侧"切片"→"智能切片"、"脚本生成"→"互动脚本生成"，右侧标题改用 group label，本次已修复）

### 🟢 低优先级（可保留）

8. **Step4 嵌套区用半透明背景**（`App.tsx:4149`）
   - 现状：`bg-[#030305]/60`
   - 修正：可保留，或改为 `bg-[#050508]`

9. **AI 重新切片按钮用 amber→orange 渐变**（`App.tsx:3311`）
   - 现状：`from-amber-500/10 to-orange-500/10`
   - 修正：可保留（AI 解析语义），或改为 tinted amber 按钮

---

## 9. 设计 Token 提取建议

建议在 `index.css` 的 `@theme` 中补充语义 token，替代硬编码 hex：

```css
@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Space Grotesk", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  /* 背景层级 */
  --color-bg-base: #050508;
  --color-bg-panel: #0a0a0f;
  --color-bg-toolbar: #07070a;
  --color-bg-card: #09090e;
}
```

使用时：`bg-bg-panel` 替代 `bg-[#0a0a0f]`，便于全局调整。

---

## 10. 后续调整计划

按本规范统一调整 UI，建议顺序：

1. ~~**先修违规点**：第 8 节高优先级 2 项（渐变按钮 + green/yellow 状态色）~~ ✅ 已完成
2. ~~**统一 Modal 背景**：AIManagement 3 处紫调改为 `#0a0a0f`~~ ✅ 已完成
3. ~~**AIManagement 渐变按钮全改实色 cyan**~~ ✅ 已完成
4. ~~**Prompt Management 左右名称一致**~~ ✅ 已完成
5. **提取 Token**：`@theme` 定义背景语义 token，全局替换硬编码 hex（待执行）
6. **抽象组件**：把 Card/Modal/Drawer/Button 抽成共享组件（可选，非必须）

---

*本文档基于 v1.3.11 代码现状提炼，随 UI 演进同步更新。最近一次更新：沉淀 Setting 页面 UI 模式（6.5-6.8）、全面禁止渐变按钮、修复 7 项违规点。*
