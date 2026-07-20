import test from 'node:test';
import assert from 'node:assert/strict';

import {
  acceptReviewRevision,
  advanceExecution,
  approveReviewBlock,
  confirmBriefing,
  confirmOutputs,
  confirmScope,
  confirmTaskMatrix,
  createInitialState,
  enterWorkspace,
  getResultGroups,
  getReviewSummary,
  rejectReviewRevision,
  requestReviewRevision,
  reviseContent,
  selectResultGroup,
  selectReviewBlock,
  selectWorkItem,
  setWorkspaceSection,
  startExecution,
  submitBriefing,
} from '../state.js';

const completeBrief = {
  gradeSubject: 'Grade 7 · Science',
  studentProfile: '32 mixed-ability students; abstract mechanisms are difficult.',
  duration: '40 minutes',
  scenario: 'Open class',
  outputLanguage: 'English',
  devices: 'Teacher screen + group tablets',
  desiredOutcome: 'Students explain the mechanism using evidence.',
};

function createScopeReview(prompt = 'Create teaching materials from this uploaded chapter') {
  const workspace = enterWorkspace(createInitialState(), prompt);
  return confirmBriefing(submitBriefing(workspace, completeBrief));
}

function createMatrixReview() {
  const scoped = confirmScope(createScopeReview(), ['lesson-1', 'lesson-2']);
  return confirmOutputs(scoped, ['pre-class', 'concept-demo']);
}

function createRunningTask() {
  return startExecution(confirmTaskMatrix(createMatrixReview()));
}

test('starts on the two-column home experience', () => {
  const state = createInitialState();
  assert.equal(state.view, 'home');
  assert.equal(state.workspace.activeSection, 'brief');
  assert.equal(state.task.status, 'idle');
});

test('submitting a prompt starts a conversational briefing card', () => {
  const next = enterWorkspace(createInitialState(), 'Create an interactive teaching experience');
  assert.equal(next.view, 'workspace');
  assert.equal(next.task.status, 'briefing');
  assert.equal(next.workspace.activeSection, 'brief');
  assert.equal(next.messages.at(-1).kind, 'briefing-card');
});

test('a completed brief is confirmed in the conversation while the workspace mirrors it', () => {
  const workspace = enterWorkspace(createInitialState(), 'Create an interactive teaching experience');
  const next = submitBriefing(workspace, completeBrief);
  assert.equal(next.task.status, 'brief-review');
  assert.equal(next.workspace.activeSection, 'brief');
  assert.equal(next.messages.at(-1).kind, 'brief-summary');
});

test('confirming the brief produces an agent-proposed lesson scope', () => {
  const next = createScopeReview();
  assert.equal(next.task.status, 'scope-review');
  assert.equal(next.scopeSuggestions.length, 3);
  assert.equal(next.scopeSuggestions[0].id, 'lesson-1');
  assert.equal(next.messages.at(-1).kind, 'scope-review');
});

test('the teacher explicitly confirms the content scope', () => {
  const next = confirmScope(createScopeReview(), ['lesson-1', 'lesson-3']);
  assert.equal(next.task.status, 'output-selection');
  assert.deepEqual(next.task.selectedScopeIds, ['lesson-1', 'lesson-3']);
  assert.equal(next.subtasks.length, 0);
  assert.equal(next.messages.at(-1).kind, 'output-selection');
});

test('the teacher chooses outputs before the task matrix exists', () => {
  const scoped = confirmScope(createScopeReview(), ['lesson-1', 'lesson-2']);
  const next = confirmOutputs(scoped, ['pre-class', 'concept-demo']);
  assert.equal(next.task.status, 'matrix-review');
  assert.deepEqual(next.task.selectedOutputIds, ['pre-class', 'concept-demo']);
  assert.equal(next.subtasks.length, 4);
  assert.deepEqual(next.subtasks.map((item) => item.id), [
    'lesson-1-pre-class',
    'lesson-1-concept-demo',
    'lesson-2-pre-class',
    'lesson-2-concept-demo',
  ]);
  assert.equal(next.messages.at(-1).kind, 'matrix-review');
});

test('matrix confirmation is required before execution', () => {
  const matrix = createMatrixReview();
  assert.equal(startExecution(matrix).task.status, 'matrix-review');
  const planned = confirmTaskMatrix(matrix);
  assert.equal(planned.task.status, 'planned');
  assert.equal(startExecution(planned).task.status, 'running');
});

test('newly completed results get a badge without stealing preview focus', () => {
  let state = createRunningTask();
  const firstId = state.selectedWorkItemId;
  state = advanceExecution(state);
  assert.equal(state.selectedWorkItemId, firstId);
  assert.deepEqual(state.newResultIds, []);

  state = advanceExecution(state);
  assert.equal(state.selectedWorkItemId, firstId);
  assert.ok(state.newResultIds.includes('lesson-1-concept-demo'));

  state = selectWorkItem(state, 'lesson-1-concept-demo');
  assert.equal(state.selectedWorkItemId, 'lesson-1-concept-demo');
  assert.ok(!state.newResultIds.includes('lesson-1-concept-demo'));
});

test('batch results are grouped by lesson with nested outputs and aggregate new counts', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  state = advanceExecution(state);
  state = advanceExecution(state);
  const groups = getResultGroups(state);
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map((group) => group.tasks.length), [2, 2]);
  assert.equal(groups[0].completedCount, 2);
  assert.equal(groups[0].newCount, 1);
  assert.equal(groups[1].completedCount, 1);

  const switched = selectResultGroup(state, 'lesson-2');
  assert.equal(switched.selectedWorkItemId, 'lesson-2-pre-class');
  assert.equal(switched.newResultIds.includes('lesson-1-concept-demo'), true);
});

test('execution completes the exact teacher-confirmed result matrix', () => {
  let state = createRunningTask();
  while (state.task.status === 'running') state = advanceExecution(state);
  assert.equal(state.task.status, 'ready');
  assert.equal(state.contentItems.length, 4);
  assert.ok(state.subtasks.every((item) => item.status === 'complete'));
});

test('a completed result can be revised independently', () => {
  let state = createRunningTask();
  while (state.task.status === 'running') state = advanceExecution(state);
  const targetId = 'lesson-1-concept-demo';
  state = selectWorkItem(state, targetId);
  state = reviseContent(state, targetId, 'Use a familiar everyday example.');
  const revised = state.contentItems.find((item) => item.id === targetId);
  assert.equal(revised.version, 2);
  assert.equal(revised.revised, true);
  assert.ok(state.contentItems.filter((item) => item.version === 1).length === 3);
});

test('the asynchronous data dashboard does not change task progress', () => {
  const workspace = createScopeReview();
  const next = setWorkspaceSection(workspace, 'data');
  assert.equal(next.workspace.activeSection, 'data');
  assert.equal(next.task.status, 'scope-review');
});

test('the confirmed brief remains available as a read-only workspace section', () => {
  const scoped = createScopeReview();
  const next = setWorkspaceSection(scoped, 'brief');
  assert.equal(next.workspace.activeSection, 'brief');
  assert.equal(next.task.status, 'scope-review');
  assert.ok(next.task.brief);
});

test('generated results contain traceable content blocks with separate provenance and review levels', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  const result = state.contentItems[0];
  assert.ok(result.reviewBlocks.length >= 4);
  assert.deepEqual(new Set(result.reviewBlocks.map((block) => block.provenance.type)), new Set(['textbook-transform', 'authority', 'ai-design']));
  assert.ok(result.reviewBlocks.some((block) => block.reviewLevel === 'must-review'));
  assert.ok(result.reviewBlocks.some((block) => block.reviewLevel === 'recommended'));
  assert.ok(result.reviewBlocks.some((block) => block.reviewLevel === 'auto-passed'));
  assert.ok(result.reviewBlocks.every((block) => block.provenance.label && block.content));
});

test('review summaries roll up unresolved checkpoints without conflating source and status', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  const summary = getReviewSummary(state, state.contentItems[0].id);
  assert.equal(summary.total, 4);
  assert.equal(summary.mustReview, 1);
  assert.equal(summary.recommended, 1);
  assert.equal(summary.autoPassed, 2);
  assert.equal(summary.teacherApproved, 0);
  const groups = getResultGroups(state);
  assert.equal(groups[0].reviewCount, 2);
});

test('selecting a checkpoint opens feedback in conversation and approving it locks the block', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  const result = state.contentItems[0];
  const block = result.reviewBlocks.find((item) => item.reviewLevel === 'recommended');
  state = selectReviewBlock(state, block.id);
  assert.equal(state.selectedReviewBlockId, block.id);
  assert.equal(state.messages.at(-1).kind, 'review-feedback');
  state = approveReviewBlock(state, block.id);
  const approved = state.contentItems[0].reviewBlocks.find((item) => item.id === block.id);
  assert.equal(approved.reviewLevel, 'teacher-approved');
  assert.equal(approved.locked, true);
});

test('feedback creates a patch proposal and changes only the selected block after acceptance', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  const result = state.contentItems[0];
  const block = result.reviewBlocks.find((item) => item.reviewLevel === 'must-review');
  const originalContent = block.content;
  state = selectReviewBlock(state, block.id);
  state = requestReviewRevision(state, block.id, 'simplify');
  assert.equal(state.revisionProposal.blockId, block.id);
  assert.equal(state.messages.at(-1).kind, 'revision-proposal');
  assert.equal(state.contentItems[0].reviewBlocks.find((item) => item.id === block.id).content, originalContent);

  state = acceptReviewRevision(state);
  const changedResult = state.contentItems[0];
  const changedBlock = changedResult.reviewBlocks.find((item) => item.id === block.id);
  assert.notEqual(changedBlock.content, originalContent);
  assert.equal(changedBlock.reviewLevel, 'teacher-approved');
  assert.equal(changedBlock.locked, true);
  assert.equal(changedResult.version, 2);
  assert.equal(changedResult.reviewBlocks.filter((item) => item.content !== result.reviewBlocks.find((source) => source.id === item.id).content).length, 1);
});

test('a proposed revision can be rejected without changing the result', () => {
  let state = createRunningTask();
  state = advanceExecution(state);
  const result = state.contentItems[0];
  const block = result.reviewBlocks.find((item) => item.reviewLevel === 'must-review');
  state = requestReviewRevision(state, block.id, 'source');
  state = rejectReviewRevision(state);
  assert.equal(state.revisionProposal, null);
  assert.equal(state.contentItems[0].version, 1);
  assert.equal(state.contentItems[0].reviewBlocks.find((item) => item.id === block.id).content, block.content);
});
