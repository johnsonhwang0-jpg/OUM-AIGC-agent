# AI Teaching Agent Demo

这是一个独立于现有业务代码的静态交互 Demo，用于向公司内部演示新的 AI Agent 产品思路。

## 演示路径

1. 在两列主页输入教学需求，或从 Discover 选择一个精品案例。
2. 在对话中补充并确认学生情况、课堂场景、语言和设备等信息；右侧 `Brief` 只同步展示草稿或已确认摘要。
3. Agent 在对话中提出课程范围建议，老师明确勾选本次要处理的章节。
4. 老师继续在对话中选择需要的产出类型，并确认系统展开的精确任务矩阵。
5. `Results` 按“课程组 → 组内成果”两级展示；后台新完成的成果只增加 `New` 标记，不会抢走老师当前查看的成果。
6. 在 `Run` 查看内部执行进度，并通过显式返回按钮回到成果；在 `Data` 查看异步更新的学情统计。
7. 打开任意成果查看内容块级来源与四级审查点，只处理“必须审核”和“建议审核”的部分。
8. 从右侧选中审查点，在对话中确认反馈；接受前后差异后仅修改该内容块、升级版本并锁定。
9. 分享成果或准备插入 PPT。

长对话只滚动中间消息区域；输入框固定在工作台底部，不会随消息增长移出视口。

## 本地运行

```bash
python3 -m http.server 8788 --directory ai-teaching-agent-demo
```

打开 `http://127.0.0.1:8788/`。

## 验证

```bash
node --check ai-teaching-agent-demo/app.js
node --check ai-teaching-agent-demo/state.js
node --test ai-teaching-agent-demo/tests/state.test.js
```

Demo 不调用真实模型，也不解析真实文件。范围分析、任务拆分、执行、版本修改和导出均为前端模拟。
