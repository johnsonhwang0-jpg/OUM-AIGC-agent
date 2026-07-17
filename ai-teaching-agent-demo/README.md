# AI Teaching Agent Demo

这是一个独立于现有业务代码的静态交互 Demo，用于向公司内部演示新的 AI Agent 产品思路。

## 演示路径

1. 在两列主页输入教学需求，或从 Discover 选择一个精品案例。
2. 在对话任务卡中补充学生情况、课堂场景、语言和设备等信息。
3. 确认任务简报后选择一种教学内容类型，再批准六步计划。
4. 观察每一步结果同时出现在主对话和右侧工作区。
5. 点击左侧 `Data`，查看异步更新的预习完成情况、关键发现和题目统计。
6. 返回 `Result`，打开任意中间产物并单独修改版本。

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

Demo 不调用真实模型，也不解析真实文件。执行、模型路由、版本修改和导出均为前端模拟。
