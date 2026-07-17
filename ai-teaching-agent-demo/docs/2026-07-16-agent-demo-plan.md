# AI Teaching Agent Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a standalone clickable demo of the two-column discovery home and three-column AI Agent teaching workspace.

**Architecture:** A zero-dependency static web app uses semantic HTML and CSS for the two layouts. A small JavaScript state machine controls the scripted journey, staged subtask progress, sidebar collapse, artifact variants, and simulated export feedback. Pure state transitions are separated so they can be tested with Node's built-in test runner.

**Tech Stack:** HTML5, CSS, JavaScript ES modules, Node.js built-in test runner, Python static server for browser verification.

## Global Constraints

- Create and modify files only inside `ai-teaching-agent-demo/`.
- Do not call existing application APIs or read the existing database.
- Do not install dependencies.
- All AI execution is simulated and clearly represented as a demo.
- Preserve the approved two-column home and collapsible three-column workspace.
- Do not commit or change the current Git branch.

---

### Task 1: State model and scripted transitions

**Files:**
- Create: `ai-teaching-agent-demo/state.js`
- Create: `ai-teaching-agent-demo/tests/state.test.js`

**Interfaces:**
- Produces: `createInitialState()`, `enterWorkspace(state, prompt)`, `selectArtifact(state, artifactId)`, `startExecution(state)`, `advanceExecution(state)`, `applyRevision(state)`.

- [ ] Write Node tests covering home state, workspace transition, artifact selection, execution completion, and revision version increment.
- [ ] Run `node --test ai-teaching-agent-demo/tests/state.test.js` and confirm the missing-module failure.
- [ ] Implement immutable state-transition functions.
- [ ] Re-run the state tests and confirm all pass.

### Task 2: Home and workspace structure

**Files:**
- Create: `ai-teaching-agent-demo/index.html`
- Create: `ai-teaching-agent-demo/styles.css`
- Create: `ai-teaching-agent-demo/app.js`
- Create: `ai-teaching-agent-demo/package.json`

**Interfaces:**
- Consumes: state transition functions from `state.js`.
- Produces: DOM regions `home-view`, `workspace-view`, `workspace-rail`, `agent-thread`, and `artifact-panel`.

- [ ] Add the semantic two-column home structure from the approved sketch.
- [ ] Add curated Discover cards and filter controls.
- [ ] Add the three-column workspace with collapsible task rail.
- [ ] Bind composer submission and curated-card actions to `enterWorkspace`.
- [ ] Add responsive CSS that turns the right artifact panel into a lower panel on narrow screens.
- [ ] Run the state tests and confirm they remain green.

### Task 3: Scripted Agent execution and artifact preview

**Files:**
- Modify: `ai-teaching-agent-demo/app.js`
- Modify: `ai-teaching-agent-demo/styles.css`

**Interfaces:**
- Consumes: `selectArtifact`, `startExecution`, `advanceExecution`, and `applyRevision`.
- Produces: clickable artifact choices, plan confirmation, progressive task states, versioned preview, and simulated export notices.

- [ ] Render four artifact direction choices in the Agent thread.
- [ ] Render a task plan after selection.
- [ ] Advance four subtasks on short timers after confirmation.
- [ ] Replace the right panel with an interactive preview after completion.
- [ ] Add a revision action that increments the artifact version and changes the preview.
- [ ] Add Present, Copy link, and Export interactions with explicit demo feedback.
- [ ] Re-run the state tests.

### Task 4: Browser verification and handoff

**Files:**
- Create: `ai-teaching-agent-demo/README.md`

**Interfaces:**
- Consumes: completed static demo.
- Produces: reproducible local run instructions and verification notes.

- [ ] Document `python3 -m http.server 8788 --directory ai-teaching-agent-demo`.
- [ ] Start the server and open the demo in a browser.
- [ ] Verify the complete scripted journey and browser console.
- [ ] Verify the narrow responsive layout.
- [ ] Record verified interactions in the README.

