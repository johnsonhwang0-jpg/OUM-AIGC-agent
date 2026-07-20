# Multi-work-item Execution Board Implementation Plan

**Goal:** Demonstrate one conversational task being split into coordinated internal work items and executed on the right-side board.

**Architecture:** Add a teaching-package artifact type and derive its work items from a package-specific template. Reuse the existing immutable execution state machine and upgrade the right execution panel to group shared preparation and output work. Keep the existing single-output path compatible.

## Tasks

1. Add failing state tests for a teaching package containing shared preparation and four output work items.
2. Implement package-specific work-item creation and milestone-friendly execution state.
3. Add a recommended teaching-package option to the existing conversational output selection.
4. Replace the flat execution list with a grouped plan/run/results board.
5. Verify task briefing → package selection → plan approval → staged completion → Data/Result switching in the browser.
