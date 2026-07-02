# Persist AI Entry Models Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist the last selected Slice, Script, and Build API models in the server database so every browser uses the same non-empty configuration.

**Architecture:** Add a three-row `ai_entry_model_settings` table keyed by call site. Bootstrap it once from existing browser localStorage values, then treat server values as authoritative for UI initialization and AI execution. Keep localStorage only as migration/cache compatibility.

**Tech Stack:** TypeScript, React 19, Express, SQL.js, Node test runner.

---

### Task 1: Shared contract

**Files:** Create `ai-entry-model-settings.ts`; test `tests/ai-entry-model-settings.test.ts`.

- [ ] Define valid call sites, non-empty normalization, defaults, and bootstrap merge behavior.
- [ ] Run the focused test and confirm it fails before implementation, then passes.

### Task 2: Database and API

**Files:** Modify `database.ts`, `server.ts`.

- [ ] Add schema v8 and `ai_entry_model_settings`.
- [ ] Add bootstrap/get/upsert database functions.
- [ ] Add GET, bootstrap, and PUT API routes with validation.
- [ ] Resolve Slice, Script, and API Build models from the database before each AI call.

### Task 3: Frontend persistence

**Files:** Modify `src/components/ModelSelector.tsx`, `src/App.tsx`, `src/components/AIManagement.tsx`.

- [ ] Bootstrap server settings from legacy localStorage once on application startup.
- [ ] Persist every selector change to the server and keep localStorage as a cache.
- [ ] Load AI Management overview from the server so a fresh browser never shows empty entries.

### Task 4: Release and publish

**Files:** Modify `package.json`, `src/version.ts`, `MEMORY.md`, generated `dist/*`.

- [ ] Run tests, type checking, production build, and browser verification.
- [ ] Bump to v1.3.9 and commit the main changes.
- [ ] Read the real commit subject, hash, and timestamp; backfill version history and commit metadata.
- [ ] Push the current branch to GitHub.
