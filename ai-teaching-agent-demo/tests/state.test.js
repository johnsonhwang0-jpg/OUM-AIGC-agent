import test from 'node:test';
import assert from 'node:assert/strict';

import {
  advanceExecution,
  applyRevision,
  confirmBriefing,
  createInitialState,
  enterWorkspace,
  submitBriefing,
  reviseContent,
  selectContent,
  selectArtifact,
  setWorkspaceSection,
  startExecution,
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

function createConfirmedWorkspace(prompt = 'Build a classroom experience') {
  const workspace = enterWorkspace(createInitialState(), prompt);
  return confirmBriefing(submitBriefing(workspace, completeBrief));
}

test('starts on the two-column home experience', () => {
  const state = createInitialState();

  assert.equal(state.view, 'home');
  assert.equal(state.workspace.sidebarCollapsed, false);
  assert.equal(state.task.status, 'idle');
});

test('submitting a prompt enters the agent workspace', () => {
  const initial = createInitialState();
  const next = enterWorkspace(initial, 'Create an interactive teaching experience');

  assert.equal(next.view, 'workspace');
  assert.equal(next.task.status, 'briefing');
  assert.equal(next.task.prompt, 'Create an interactive teaching experience');
  assert.equal(next.messages.at(-1).kind, 'briefing-card');
});

test('briefing answers become a reviewable task brief before output selection', () => {
  const workspace = enterWorkspace(createInitialState(), 'Create a visual lesson');
  const next = submitBriefing(workspace, completeBrief);

  assert.equal(next.task.status, 'brief-review');
  assert.deepEqual(next.task.brief, completeBrief);
  assert.equal(next.messages.at(-1).kind, 'brief-summary');
});

test('confirming the task brief unlocks output selection', () => {
  const workspace = enterWorkspace(createInitialState(), 'Create a visual lesson');
  const reviewed = submitBriefing(workspace, completeBrief);
  const next = confirmBriefing(reviewed);

  assert.equal(next.task.status, 'clarifying');
  assert.equal(next.messages.at(-1).kind, 'artifact-choice');
});

test('an artifact cannot be selected before the task brief is confirmed', () => {
  const workspace = enterWorkspace(createInitialState(), 'Create a visual lesson');
  const next = selectArtifact(workspace, 'concept-demo');

  assert.equal(next.task.status, 'briefing');
  assert.equal(next.task.artifactId, null);
});

test('the asynchronous data dashboard is opened without changing task progress', () => {
  const workspace = createConfirmedWorkspace();
  const next = setWorkspaceSection(workspace, 'data');

  assert.equal(next.workspace.activeSection, 'data');
  assert.equal(next.task.status, 'clarifying');
  assert.equal(next.messages.length, workspace.messages.length);
});

test('selecting an artifact creates an executable plan', () => {
  const workspace = createConfirmedWorkspace('Help me create something interactive');
  const next = selectArtifact(workspace, 'concept-demo');

  assert.equal(next.task.artifactId, 'concept-demo');
  assert.equal(next.task.status, 'planned');
  assert.equal(next.subtasks.length, 6);
  assert.ok(next.subtasks.every((task) => task.status === 'queued'));
  assert.deepEqual(next.contentItems, []);
});

test('execution persists one browsable content item after every subtask', () => {
  const planned = selectArtifact(
    createConfirmedWorkspace(),
    'concept-demo',
  );
  let state = startExecution(planned);

  assert.equal(state.task.status, 'running');
  assert.equal(state.subtasks[0].status, 'running');

  state = advanceExecution(state);

  assert.equal(state.contentItems.length, 1);
  assert.equal(state.contentItems[0].id, 'source-map');
  assert.equal(state.selectedContentId, 'source-map');
  assert.equal(state.messages.at(-1).kind, 'content-ready');

  while (state.task.status === 'running') state = advanceExecution(state);

  assert.equal(state.task.status, 'ready');
  assert.ok(state.subtasks.every((task) => task.status === 'complete'));
  assert.equal(state.contentItems.length, 6);
  assert.equal(state.selectedContentId, 'final-experience');
  assert.equal(state.artifact.version, 1);
});

test('a teacher can open and revise one intermediate content item', () => {
  const planned = selectArtifact(
    createConfirmedWorkspace(),
    'concept-demo',
  );
  let state = startExecution(planned);
  state = advanceExecution(state);
  state = advanceExecution(state);
  state = selectContent(state, 'learning-brief');
  state = reviseContent(state, 'learning-brief', 'Make the misconceptions more specific.');

  const revisedItem = state.contentItems.find((item) => item.id === 'learning-brief');
  assert.equal(state.selectedContentId, 'learning-brief');
  assert.equal(revisedItem.version, 2);
  assert.equal(revisedItem.revised, true);
  assert.match(state.messages.at(-1).content, /Learning goals/i);
});

test('revision produces a second artifact version', () => {
  const planned = selectArtifact(
    createConfirmedWorkspace(),
    'concept-demo',
  );
  let state = startExecution(planned);
  for (let index = 0; index < state.subtasks.length; index += 1) {
    state = advanceExecution(state);
  }

  const revised = applyRevision(state);

  assert.equal(revised.artifact.version, 2);
  assert.equal(revised.artifact.revised, true);
  assert.match(revised.messages.at(-1).content, /version 2/i);
});
