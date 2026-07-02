# Paste Text Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow a single textbook chapter to be pasted as text and enter the workflow directly at Extract.

**Architecture:** Persist a `sourceType` discriminator on projects. PDF retains Preview and Slice; pasted text creates one default lesson module, skips both stages, and shares the same downstream extracted-content contract through a text-specific extraction adapter.

**Tech Stack:** React 19, TypeScript, Express, SQL.js, node:test.

---

### Task 1: Text extraction contract

**Files:**
- Create: `shared/textSource.ts`
- Create: `tests/text-source.test.ts`

- [ ] Write failing tests for heading preservation, slice scoping, and plain-text fallback.
- [ ] Run `npm test -- tests/text-source.test.ts` and confirm the missing module failure.
- [ ] Implement the smallest shared text extraction helper that satisfies the tests.
- [ ] Re-run the focused test and the full test suite.

### Task 2: Project persistence and orchestration

**Files:**
- Modify: `database.ts`
- Modify: `server.ts`
- Modify: `orchestrator.ts`

- [ ] Add a schema migration and API persistence for `sourceType`.
- [ ] Create one default lesson module for pasted text without running TOC recognition or smart slicing.
- [ ] Route Text projects through the shared text extractor and save the same extracted-content record used by PDF projects.

### Task 3: Project creation and manual workflow

**Files:**
- Modify: `src/components/NewProjectModal.tsx`
- Modify: `src/App.tsx`
- Modify: `src/utils/textbookMatcher.ts`
- Modify: `src/i18n/LanguageContext.tsx`

- [ ] Add the Upload PDF / Paste Text source selector, text editor, and single-chapter scope explanation.
- [ ] Persist the selected source and restore it when reopening a project.
- [ ] Skip Preview/Slice, hide PDF-only controls, and make manual Extract use the shared text adapter.

### Task 4: Release metadata and verification

**Files:**
- Modify: `package.json`
- Modify: `src/version.ts`
- Modify: `MEMORY.md`

- [ ] Increment both version declarations and add an uncommitted version-history entry.
- [ ] Record the source-adapter decision in project memory.
- [ ] Run tests, lint, build, and browser smoke coverage for both source choices.
