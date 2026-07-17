# Asynchronous Data Entry Design

## Decision

One conversation represents one teaching task. Student response collection runs asynchronously and must not interrupt the content-generation conversation with routine updates.

The collapsible left task rail contains a `Data` entry with a compact completion indicator such as `28/32` and a new-data dot. The complete dashboard is never squeezed into the rail. Clicking `Data` changes only the right workspace panel.

## Dashboard scope

The right-side data dashboard contains three levels:

1. Class overview: submission count, average accuracy, average time, and reported confusion.
2. Key findings: the most important misconception, a well-mastered prerequisite, and students needing attention.
3. Question statistics: question-level accuracy and response distribution, expandable when needed.

Routine data changes update the badge silently. The main Agent conversation only surfaces a message when a finding is significant enough to change the teacher's classroom plan.

## Demo behavior

- `Data` is available throughout the task and displays a simulated `28/32` response count.
- Clicking it sets `workspace.activeSection` to `data` and renders the dashboard on the right.
- Clicking `Plan`, `Subtasks`, or `Result` returns to the task's normal right-side state.
- Collapsing the rail preserves an accessible `Data` label and notification state.
