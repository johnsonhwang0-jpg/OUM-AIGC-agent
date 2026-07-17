# Agent Task Briefing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a structured pre-planning briefing conversation and keep the workspace composer visible during long conversations.

**Architecture:** Extend the existing immutable state machine with `briefing` and `brief-review` task states. Render a structured card inside the main conversation, persist its answers in `task.brief`, and require explicit confirmation before exposing output selection. Keep the center column viewport-bound and make only `.message-thread` scroll.

**Tech Stack:** Vanilla JavaScript ES modules, HTML, CSS, Node built-in test runner.

## Global Constraints

- Modify only files inside `ai-teaching-agent-demo/`, plus the required project `MEMORY.md` architecture note.
- Do not call real AI models or parse real source files.
- Preserve the existing home page, six generated content blocks, and per-content revision flow.
- Do not create a Git commit or increment a version.

---

### Task 1: Briefing state machine

**Files:**
- Modify: `ai-teaching-agent-demo/state.js`
- Test: `ai-teaching-agent-demo/tests/state.test.js`

**Interfaces:**
- Produces: `submitBriefing(state, brief)`, `editBriefing(state)`, and `confirmBriefing(state)`.
- `brief` contains `gradeSubject`, `studentProfile`, `duration`, `scenario`, `outputLanguage`, `devices`, and `desiredOutcome` strings.

- [ ] Add a failing test asserting `enterWorkspace()` produces task status `briefing` and a `briefing-card` message.
- [ ] Add a failing test asserting `submitBriefing()` persists all seven fields, changes status to `brief-review`, and emits a `brief-summary` message.
- [ ] Add a failing test asserting `confirmBriefing()` changes status to `clarifying` and emits the existing output choice.
- [ ] Implement the three immutable state transitions and make `selectArtifact()` reject calls before confirmation.
- [ ] Run `node --test ai-teaching-agent-demo/tests/state.test.js`; expect all tests to pass.

### Task 2: Conversational briefing UI

**Files:**
- Modify: `ai-teaching-agent-demo/app.js`
- Modify: `ai-teaching-agent-demo/styles.css`

**Interfaces:**
- Consumes: `submitBriefing`, `editBriefing`, and `confirmBriefing` from `state.js`.
- Produces: `briefingCardMarkup()`, `briefSummaryMarkup()`, and updated task-context rendering.

- [ ] Render one structured in-conversation card with selectable grade/subject, scenario, language, duration, and devices plus short text inputs for student profile and desired outcome.
- [ ] Submit the card through `submitBriefing()` and show the task brief with `Confirm & choose output` and `Edit details` actions.
- [ ] Update the right task context from inferred/missing values to confirmed briefing values.
- [ ] Bind confirmation to `confirmBriefing()` so output selection appears only afterward.
- [ ] Run `node --check ai-teaching-agent-demo/app.js` and `node --check ai-teaching-agent-demo/state.js`; expect exit code 0.

### Task 3: Fixed composer layout and browser verification

**Files:**
- Modify: `ai-teaching-agent-demo/styles.css`
- Modify: `ai-teaching-agent-demo/README.md`

**Interfaces:**
- The workspace shell remains `height: 100vh` on desktop.
- `.agent-column` uses `height: 100vh; min-height: 0; overflow: hidden`.
- `.message-thread` uses `min-height: 0; overflow-y: auto` while `.workspace-composer` remains a non-shrinking sibling.

- [ ] Add the viewport and flex overflow constraints without changing the three-column workspace.
- [ ] Update the README scripted journey with briefing and confirmation steps.
- [ ] Run the full state test suite; expect zero failures.
- [ ] In the local browser, complete briefing, confirm it, plan and execute six outputs, then verify the composer remains visible and the console contains no warning/error logs.
