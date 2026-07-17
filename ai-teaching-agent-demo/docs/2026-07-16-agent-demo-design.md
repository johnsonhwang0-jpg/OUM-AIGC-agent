# AI Teaching Agent Demo Design

## Goal

Build an isolated, clickable internal demo that communicates the next product direction: a teacher starts from a lightweight home page, submits a teaching request, then enters a three-column AI Agent workspace where planning, subtask execution, artifact review, revision, and export are simulated.

## Scope

- The demo lives entirely inside `ai-teaching-agent-demo/`.
- It does not modify or call the existing application, database, prompts, or APIs.
- All AI analysis, model routing, generation, and publishing are scripted simulations.
- The home page follows the approved two-column sketch.
- The Agent workspace uses three columns and a collapsible left task rail.
- One scripted journey is fully clickable; four teaching-output directions remain visible.

## Home page

The fixed left rail contains New, My, Gallery, Chat History, and the user entry. The main region contains a concise value statement, a large Agent composer with upload/paste affordances and scenario shortcuts, and a Discover gallery with Grade, Subject, Scenario, and Search filters.

Featured items are curated examples. They support Preview and Use as starting point conceptually, but the demo routes both actions into the scripted Agent journey.

## Agent workspace

After submitting a request, the page becomes:

1. A collapsible task rail containing the task title, plan, subtasks, artifacts, and versions.
2. A central main-agent conversation containing user intent, clarifying choices, plan confirmation, progress summaries, and revision prompts.
3. A right panel that evolves from task context to execution progress and finally to artifact preview and export.

### One conversation, many editable contents

The main conversation does not collapse the work into one final artifact. Every specialist step persists its own output in a task-level Content Library:

1. Source evidence map
2. Learning goals and misconceptions
3. Classroom flow
4. Concept storyboard
5. Interaction and question kit
6. Final interactive lesson experience

Each result also appears in the conversation when it is completed. Teachers can open, inspect, and revise one content block without regenerating the entire lesson. The final experience is an assembly of those independently editable contents, not the only saved result.

## Scripted journey

1. User enters or selects a request on the home page.
2. Workspace opens with the uploaded source represented as a simulated file.
3. Agent asks the user to select one of four artifact directions.
4. Agent presents a concise plan.
5. User starts execution.
6. Six subtasks advance through queued, running, and complete states, each persisting a browsable result.
7. The teacher opens any intermediate or final content from the conversation or Content Library.
8. The teacher revises one selected content block without changing the others.
9. The selected content changes to version 2; the final experience still exposes Share, Export, and Present actions.

## Visual direction

Internal product demo for company stakeholders. The interface should feel calm, credible, and product-ready rather than like a marketing landing page. Use a cool neutral canvas, white work surfaces, a single cobalt accent, restrained warm gallery thumbnails, clear typography, and purposeful progress motion.

## Verification

- Open through a local HTTP server.
- Verify home-to-workspace transition.
- Verify left task rail collapse and restore.
- Verify artifact selection, plan execution, staged progress, revision, and export feedback.
- Verify the layout at desktop and narrow viewport sizes.
