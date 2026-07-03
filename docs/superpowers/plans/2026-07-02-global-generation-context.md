# Global Generation Context Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add system-wide output-language and reusable audience-description settings that are appended to every generation prompt.

**Architecture:** Store one global settings row plus a deduplicated audience history table. A shared pure formatter builds the authoritative generation-context block; every AI endpoint appends it to the resolved system prompt, while Prompt Management edits and previews the same settings.

**Tech Stack:** React 19, TypeScript, Express, SQL.js, node:test.

---

### Task 1: Shared prompt context formatter

**Files:**
- Create: `generation-context.ts`
- Create: `tests/generation-context.test.ts`

- [ ] Write failing tests for language labels, audience normalization, conditional audience output, and conflict precedence wording.
- [ ] Run the focused test and confirm it fails because the formatter is missing.
- [ ] Implement the formatter and rerun the focused test.

### Task 2: Persistence and API

**Files:**
- Modify: `database.ts`
- Modify: `server.ts`

- [ ] Add schema v7 tables for the global settings singleton and audience history.
- [ ] Add get/save settings and list/delete audience-profile APIs.
- [ ] Deduplicate descriptions by normalized text and update `lastUsedAt` when reused.

### Task 3: Prompt execution integration

**Files:**
- Modify: `server.ts`

- [ ] Append the shared context after the resolved system prompt in Smart Split.
- [ ] Append the same context in Script Generation, API Build App, and Codex Build.
- [ ] Return the final resolved prompts in existing debug metadata.

### Task 4: Prompt Management UI

**Files:**
- Modify: `src/components/AIManagement.tsx`

- [ ] Add the output-language select with Simplified Chinese, Traditional Chinese, and English.
- [ ] Add a freeform audience textarea with searchable/reusable history choices.
- [ ] Save new descriptions into history, reuse exact normalized matches, and show the final appended block preview.

### Task 5: Release and verification

**Files:**
- Modify: `package.json`
- Modify: `src/version.ts`
- Modify: `MEMORY.md`

- [ ] Increment the release version and document the architecture decision.
- [ ] Run all tests, lint, build, and browser validation.
- [ ] Commit the feature, retrieve its real commit time, then backfill version metadata in a second commit.
