# Multi-work-item Execution Board Design

## Product model

The product keeps one entry point and one conversation per user task. There is no separate batch mode. When a request contains multiple outputs, chapters, classes, or languages, the main Agent translates it into internal work items.

The terms shown to users are `Task plan`, `Execution`, and `Results`. `Batch` remains an implementation detail.

## Demo scenario

The first demonstrated priority is one chapter producing four coordinated outputs:

1. Pre-class diagnostic
2. Dynamic concept demo
3. Collaborative activity
4. Gamified live quiz

All outputs inherit the same confirmed task brief. Shared source analysis and learning alignment run once before the four output builders.

## Interaction

After the teacher confirms the task brief, the Agent offers a recommended `Complete teaching package` direction alongside the four existing single-output directions. Selecting it produces a structured plan on the right.

The same board progresses through three states:

- Plan: grouped work items, dependencies, output count, and approval action.
- Run: queued, running, completed, and failed states with overall progress.
- Results: completed outputs remain grouped under the same teaching task.

The center conversation reports plan creation, execution start, significant milestones, and completion. Routine work-item updates remain in the right board.

## Scope boundary

- No new home-page entry.
- No separate child conversations.
- No real concurrent execution or AI calls.
- The existing task briefing, fixed composer, Data entry, per-result revision, and rollback baseline remain intact.
