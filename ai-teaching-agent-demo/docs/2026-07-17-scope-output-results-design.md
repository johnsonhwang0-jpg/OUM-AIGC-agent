# Scope, Output, and Results-first Workspace Design

## Flow

1. The Agent gathers and confirms classroom context in the conversation.
2. The Agent proposes lesson-sized segments in the conversation; the teacher confirms, removes, merges, or narrows them there.
3. The teacher selects output types in the conversation. Nothing is selected automatically.
4. The conversation displays the exact task matrix and result count.
5. The teacher confirms in the conversation and starts generation.
6. The right workspace becomes a results-first preview with one tab per result.

## Ownership

- Conversation owns intent gathering and confirmation, including structured Brief, Scope, Output, and Matrix cards.
- The right workspace mirrors draft or confirmed state and presents execution/output objects. It never asks the teacher what the Agent should do.
- Agent owns structural analysis and recommendations.
- Teacher owns final content scope and output selection.
- System owns execution routing after explicit confirmation.

## Result behavior

Results use two levels: a lesson group first, then the outputs inside that lesson. The selected result remains selected while background work continues. New results roll up to a `New` count on their lesson group and never steal focus.

Execution progress is available through the left `Run` section and a compact overall count in Preview. The Run header has an explicit Back to results control, so returning does not depend on discovering the sidebar.

## Navigation

- `Brief`: read-only mirror of classroom context, language, devices, and teaching outcome.
- `Scope`: confirmed lesson boundaries and source range.
- `Results`: multi-tab result preview and actions.
- `Run`: internal work-item status.
- `Data`: asynchronous student response data.
- `Versions`: revisions.

There is no Batch entry and no Complete teaching package choice.

The same decision must never have two primary controls. Intent is confirmed in the conversation; the right workspace displays the resulting state and generated objects.

## Traceable review and revision

Every generated result contains stable review blocks. Provenance and review status are separate fields:

- Provenance: textbook transformation, authoritative reference, or AI teaching design.
- Review status: must review, recommended, automated checks passed, or teacher approved.

The right workspace displays the source, excerpt, automated check note, current content, and aggregate pending-review count. Selecting a checkpoint opens feedback choices in the conversation. Feedback creates a block-level before/after proposal; content changes only after conversational confirmation. Accepted blocks are rechecked, versioned, teacher-approved, and locked so later changes preserve them.
