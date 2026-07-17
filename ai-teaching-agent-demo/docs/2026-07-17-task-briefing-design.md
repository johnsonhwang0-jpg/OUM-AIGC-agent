# Agent Task Briefing Design

## Goal

Before planning, the teaching Agent must collect enough classroom context to avoid generating a generic result. The interaction should still feel conversational rather than like a traditional setup form.

## Approved flow

1. The teacher submits a teaching request and optional source material.
2. The Agent infers what it can from the request and source.
3. The Agent presents one compact structured card inside the conversation to collect the missing information.
4. The teacher supplies grade and subject, student profile, class duration, teaching scenario, output language, available devices, and desired classroom outcome.
5. The Agent produces an editable task brief and asks the teacher to confirm it.
6. Only after confirmation does the Agent ask for an output direction and create the execution plan.

## Interaction design

The structured card groups related fields so the teacher does not need to answer eight separate messages. Frequently used values are selectable chips; student profile and desired outcome use short free-text fields. The right-side task context updates from missing to confirmed as the card is submitted.

The task brief is displayed as a conversational summary with a clear `Confirm & plan` action and a secondary `Edit details` action. This provides a deliberate checkpoint before the Agent commits time and cost to planning.

## Conversation layout

The workspace remains viewport-height. The center column is a flex container with a fixed header and fixed composer. Only the message thread scrolls. Long conversations must never push the composer outside the visible workspace.

## Demo boundaries

- All inference, data extraction, planning, and generation remain simulated.
- The form uses representative defaults so the internal demo can be completed quickly.
- The existing home page and multi-content library remain unchanged.

## Acceptance criteria

- Selecting an output type is impossible before task briefing and confirmation.
- Submitting the briefing card updates the task context and produces a summary message.
- Confirming the summary continues to output selection and planning.
- The composer stays visible after the conversation contains many messages.
