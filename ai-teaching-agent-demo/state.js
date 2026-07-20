export const artifactTypes = {
  'pre-class': {
    title: 'Pre-class diagnostic',
    description: 'Reveal prior knowledge and points of confusion before class.',
    icon: 'spark',
    agent: 'Assessment designer',
    model: 'Reasoning model',
    summary: 'A short diagnostic that reveals prior knowledge and confusion.',
    sections: ['Student link', 'Diagnostic questions', 'Data signals'],
  },
  'concept-demo': {
    title: 'Dynamic concept demo',
    description: 'Turn an abstract idea into a guided, interactive explanation.',
    icon: 'orbit',
    agent: 'Visual explainer',
    model: 'Multimodal model',
    summary: 'An interactive visual explanation of the core mechanism.',
    sections: ['Scene sequence', 'Interactive variable', 'Teacher prompts'],
  },
  'group-activity': {
    title: 'Collaborative activity',
    description: 'Give groups evidence, roles, and a shared decision to make.',
    icon: 'people',
    agent: 'Activity designer',
    model: 'Reasoning model',
    summary: 'A role-based investigation with evidence and a shared decision.',
    sections: ['Group roles', 'Evidence cards', 'Decision prompt'],
  },
  'live-quiz': {
    title: 'Gamified live quiz',
    description: 'Check understanding through a fast whole-class challenge.',
    icon: 'bolt',
    agent: 'Assessment designer',
    model: 'Fast model',
    summary: 'A fast whole-class understanding check aligned to the lesson goals.',
    sections: ['Question set', 'Game loop', 'Teacher reveal'],
  },
};

const defaultScopeSuggestions = [
  {
    id: 'lesson-1',
    title: 'Lesson 1 · Foundations and key structure',
    source: 'Pages 1–4',
    concepts: 3,
    duration: '40 min',
    rationale: 'A coherent foundation that fits one lesson.',
  },
  {
    id: 'lesson-2',
    title: 'Lesson 2 · Mechanism and change',
    source: 'Pages 5–9',
    concepts: 2,
    duration: '40 min',
    rationale: 'One abstract mechanism that benefits from its own explanation.',
  },
  {
    id: 'lesson-3',
    title: 'Lesson 3 · Application and evidence',
    source: 'Pages 10–15',
    concepts: 3,
    duration: '45 min',
    rationale: 'An application sequence with a separate evidence task.',
  },
];

export function createInitialState() {
  return {
    view: 'home',
    messages: [],
    workspace: {
      sidebarCollapsed: false,
      activeSection: 'brief',
    },
    task: {
      prompt: '',
      status: 'idle',
      brief: null,
      selectedScopeIds: [],
      selectedOutputIds: [],
    },
    scopeSuggestions: [],
    subtasks: [],
    contentItems: [],
    selectedWorkItemId: null,
    selectedContentId: null,
    selectedReviewBlockId: null,
    revisionProposal: null,
    newResultIds: [],
    artifact: null,
  };
}

export function enterWorkspace(state, prompt) {
  const normalizedPrompt = prompt.trim() || 'Help me create an interactive teaching experience.';
  return {
    ...state,
    view: 'workspace',
    task: {
      prompt: normalizedPrompt,
      status: 'briefing',
      brief: null,
      selectedScopeIds: [],
      selectedOutputIds: [],
    },
    workspace: { ...state.workspace, activeSection: 'brief' },
    messages: [
      { role: 'user', content: normalizedPrompt, attachment: 'Teaching material.pdf' },
      {
        role: 'agent',
        content: 'I have the source and your initial intent. Before I analyze the course boundaries, tell me about the students and classroom.',
        kind: 'briefing-card',
      },
    ],
  };
}

export function submitBriefing(state, brief) {
  if (state.task.status !== 'briefing') return state;
  const normalizedBrief = Object.fromEntries(
    Object.entries(brief).map(([key, value]) => [key, String(value || '').trim()]),
  );
  return {
    ...state,
    task: { ...state.task, status: 'brief-review', brief: normalizedBrief },
    workspace: { ...state.workspace, activeSection: 'brief' },
    messages: [
      ...state.messages,
      { role: 'user', content: `Class context added: ${normalizedBrief.gradeSubject}, ${normalizedBrief.duration}, ${normalizedBrief.outputLanguage}.`, compact: true },
      {
        role: 'agent',
        content: 'I have organized the classroom information into a task brief. Confirm it here, then I will propose lesson-sized content boundaries.',
        kind: 'brief-summary',
      },
    ],
  };
}

export function editBriefing(state) {
  if (state.task.status !== 'brief-review') return state;
  return {
    ...state,
    task: { ...state.task, status: 'briefing' },
    messages: [
      ...state.messages,
      { role: 'agent', content: 'Update any classroom details below.', kind: 'briefing-card' },
    ],
  };
}

export function confirmBriefing(state) {
  if (state.task.status !== 'brief-review' || !state.task.brief) return state;
  return {
    ...state,
    task: { ...state.task, status: 'scope-review' },
    scopeSuggestions: defaultScopeSuggestions.map((item) => ({ ...item })),
    workspace: { ...state.workspace, activeSection: 'scope' },
    messages: [
      ...state.messages,
      { role: 'user', content: 'Confirm this task brief and analyze the material.', compact: true },
      {
        role: 'agent',
        content: 'I found three lesson-sized units in the source. Review the suggested boundaries below and confirm what is in scope.',
        kind: 'scope-review',
      },
    ],
  };
}

export function confirmScope(state, selectedScopeIds) {
  if (state.task.status !== 'scope-review') return state;
  const validIds = selectedScopeIds.filter((id) => state.scopeSuggestions.some((item) => item.id === id));
  if (!validIds.length) return state;
  return {
    ...state,
    task: { ...state.task, status: 'output-selection', selectedScopeIds: validIds },
    messages: [
      ...state.messages,
      { role: 'user', content: `Use ${validIds.length} selected lesson unit${validIds.length > 1 ? 's' : ''}.`, compact: true },
      {
        role: 'agent',
        content: 'Scope confirmed. Now choose which results you want me to generate. I will not add any output automatically.',
        kind: 'output-selection',
      },
    ],
  };
}

function createWorkItems(state, outputIds) {
  const scopes = state.scopeSuggestions.filter((item) => state.task.selectedScopeIds.includes(item.id));
  return scopes.flatMap((scope) => outputIds.map((outputId) => {
    const output = artifactTypes[outputId];
    return {
      id: `${scope.id}-${outputId}`,
      scopeId: scope.id,
      scopeTitle: scope.title,
      outputId,
      title: `Build ${output.title.toLowerCase()}`,
      outputTitle: output.title,
      outputType: 'Teaching result',
      agent: output.agent,
      model: output.model,
      summary: output.summary,
      sections: output.sections,
      group: scope.title,
      kind: 'output',
      status: 'queued',
    };
  }));
}

export function confirmOutputs(state, selectedOutputIds) {
  if (state.task.status !== 'output-selection') return state;
  const validIds = [...new Set(selectedOutputIds)].filter((id) => artifactTypes[id]);
  if (!validIds.length) return state;
  const subtasks = createWorkItems(state, validIds);
  return {
    ...state,
    task: { ...state.task, status: 'matrix-review', selectedOutputIds: validIds },
    subtasks,
    selectedWorkItemId: subtasks[0]?.id || null,
    selectedContentId: subtasks[0]?.id || null,
    contentItems: [],
    newResultIds: [],
    messages: [
      ...state.messages,
      { role: 'user', content: `Generate ${validIds.length} selected result type${validIds.length > 1 ? 's' : ''}.`, compact: true },
      {
        role: 'agent',
        content: `The exact task matrix contains ${subtasks.length} results. Review and confirm it below before generation starts.`,
        kind: 'matrix-review',
      },
    ],
  };
}

export function confirmTaskMatrix(state) {
  if (state.task.status !== 'matrix-review' || !state.subtasks.length) return state;
  return {
    ...state,
    task: { ...state.task, status: 'planned' },
    workspace: { ...state.workspace, activeSection: 'results' },
    messages: [
      ...state.messages,
      { role: 'user', content: `Confirm and generate ${state.subtasks.length} results.`, compact: true },
    ],
  };
}

export function startExecution(state) {
  if (state.task.status !== 'planned') return state;
  return {
    ...state,
    task: { ...state.task, status: 'running' },
    workspace: { ...state.workspace, activeSection: 'results' },
    subtasks: state.subtasks.map((task, index) => ({ ...task, status: index === 0 ? 'running' : 'queued' })),
    messages: [
      ...state.messages,
      { role: 'agent', content: 'Generation started. Results will appear as tabs on the right; new tabs will not interrupt what you are reviewing.', kind: 'progress' },
    ],
  };
}

export function advanceExecution(state) {
  if (state.task.status !== 'running') return state;
  const runningIndex = state.subtasks.findIndex((task) => task.status === 'running');
  if (runningIndex === -1) return state;
  const completedTask = state.subtasks[runningIndex];
  const nextSubtasks = state.subtasks.map((task, index) => {
    if (index === runningIndex) return { ...task, status: 'complete' };
    if (index === runningIndex + 1) return { ...task, status: 'running' };
    return task;
  });
  const finished = runningIndex === state.subtasks.length - 1;
  const scope = state.scopeSuggestions.find((item) => item.id === completedTask.scopeId);
  const reviewBlocks = createReviewBlocks(completedTask, scope);
  const completedContent = {
    id: completedTask.id,
    scopeId: completedTask.scopeId,
    scopeTitle: completedTask.scopeTitle,
    outputId: completedTask.outputId,
    title: completedTask.outputTitle,
    type: completedTask.outputType,
    summary: completedTask.summary,
    sections: completedTask.sections,
    version: 1,
    revised: false,
    reviewBlocks,
  };
  const isSelected = completedTask.id === state.selectedWorkItemId;
  return {
    ...state,
    task: { ...state.task, status: finished ? 'ready' : 'running' },
    subtasks: nextSubtasks,
    contentItems: [...state.contentItems, completedContent],
    newResultIds: isSelected ? state.newResultIds : [...state.newResultIds, completedTask.id],
    artifact: finished ? { id: 'task-results', title: 'Teaching task results', version: 1, revised: false } : state.artifact,
    messages: [
      ...state.messages,
      {
        role: 'agent',
        content: `${completedTask.scopeTitle} · ${completedTask.outputTitle} is ready${isSelected ? ' in the current preview' : ' in a new result tab'}.`,
        kind: 'content-ready',
        contentId: completedTask.id,
      },
      ...(finished ? [{ role: 'agent', content: 'All confirmed results are ready. You can review or revise them without leaving this task.', kind: 'ready' }] : []),
    ],
  };
}

function createReviewBlocks(task, scope) {
  const scopeSource = scope?.source || 'Uploaded teaching material';
  const designLabel = task.outputId === 'pre-class' ? 'Answer and feedback logic' : task.outputId === 'concept-demo' ? 'Interactive causal sequence' : 'Activity interaction design';
  return [
    {
      id: `${task.id}-core`,
      title: 'Core concept explanation',
      content: 'The core explanation follows the source sequence and uses the same causal relationship.',
      provenance: { type: 'textbook-transform', label: 'Textbook transformation', source: `${scopeSource} · core concept`, excerpt: 'Source passage linked to the explanation and terminology.' },
      reviewLevel: 'auto-passed',
      checkNote: 'Citation alignment and semantic consistency checks passed.',
      locked: false,
    },
    {
      id: `${task.id}-terms`,
      title: 'Key terminology',
      content: 'Terminology is aligned to the curriculum definition used for this grade level.',
      provenance: { type: 'authority', label: 'Authoritative reference', source: 'Curriculum standard · current approved terminology', excerpt: 'Grade-level terminology and concept boundary verified.' },
      reviewLevel: 'auto-passed',
      checkNote: 'Terminology and grade-level checks passed.',
      locked: false,
    },
    {
      id: `${task.id}-logic`,
      title: designLabel,
      content: task.outputId === 'pre-class'
        ? 'The answer logic uses one best answer and two plausible distractors based on common misconceptions.'
        : 'The interaction reveals the mechanism in three steps and asks students to predict the outcome.',
      provenance: { type: 'ai-design', label: 'AI teaching design', source: 'Designed by the Agent from the confirmed teaching intent', excerpt: 'No direct source passage; teacher judgment is required.' },
      reviewLevel: 'must-review',
      checkNote: 'High-impact teaching logic requires teacher confirmation.',
      locked: false,
    },
    {
      id: `${task.id}-prompt`,
      title: 'Teacher prompt and pacing',
      content: 'Ask students to explain their choice before revealing the model explanation.',
      provenance: { type: 'ai-design', label: 'AI teaching design', source: 'Agent-created classroom facilitation', excerpt: 'Pedagogical suggestion rather than a factual source claim.' },
      reviewLevel: 'recommended',
      checkNote: 'Check fit with this class and lesson timing.',
      locked: false,
    },
  ];
}

export function selectWorkItem(state, workItemId) {
  if (!state.subtasks.some((item) => item.id === workItemId)) return state;
  return {
    ...state,
    selectedWorkItemId: workItemId,
    selectedContentId: workItemId,
    selectedReviewBlockId: state.selectedWorkItemId === workItemId ? state.selectedReviewBlockId : null,
    revisionProposal: state.selectedWorkItemId === workItemId ? state.revisionProposal : null,
    newResultIds: state.newResultIds.filter((id) => id !== workItemId),
  };
}

export function getResultGroups(state) {
  return state.task.selectedScopeIds.map((scopeId) => {
    const scope = state.scopeSuggestions.find((item) => item.id === scopeId);
    const tasks = state.subtasks.filter((item) => item.scopeId === scopeId);
    const reviewCount = state.contentItems
      .filter((item) => item.scopeId === scopeId)
      .flatMap((item) => item.reviewBlocks || [])
      .filter((block) => ['must-review', 'recommended'].includes(block.reviewLevel)).length;
    return {
      id: scopeId,
      title: scope?.title || tasks[0]?.scopeTitle || scopeId,
      tasks,
      completedCount: tasks.filter((item) => item.status === 'complete').length,
      newCount: tasks.filter((item) => state.newResultIds.includes(item.id)).length,
      reviewCount,
    };
  });
}

export function getReviewSummary(state, workItemId = null) {
  const blocks = state.contentItems
    .filter((item) => !workItemId || item.id === workItemId)
    .flatMap((item) => item.reviewBlocks || []);
  return {
    total: blocks.length,
    mustReview: blocks.filter((block) => block.reviewLevel === 'must-review').length,
    recommended: blocks.filter((block) => block.reviewLevel === 'recommended').length,
    autoPassed: blocks.filter((block) => block.reviewLevel === 'auto-passed').length,
    teacherApproved: blocks.filter((block) => block.reviewLevel === 'teacher-approved').length,
  };
}

function findReviewBlock(state, blockId) {
  for (const item of state.contentItems) {
    const block = (item.reviewBlocks || []).find((candidate) => candidate.id === blockId);
    if (block) return { item, block };
  }
  return null;
}

export function selectReviewBlock(state, blockId) {
  const match = findReviewBlock(state, blockId);
  if (!match) return state;
  return {
    ...state,
    selectedWorkItemId: match.item.id,
    selectedContentId: match.item.id,
    selectedReviewBlockId: blockId,
    newResultIds: state.newResultIds.filter((id) => id !== match.item.id),
    messages: [
      ...state.messages,
      { role: 'agent', content: `Review “${match.block.title}”. I have opened its source and checks on the right. What would you like to do?`, kind: 'review-feedback', blockId },
    ],
  };
}

export function approveReviewBlock(state, blockId = state.selectedReviewBlockId) {
  const match = findReviewBlock(state, blockId);
  if (!match) return state;
  return {
    ...state,
    contentItems: state.contentItems.map((item) => item.id === match.item.id ? {
      ...item,
      reviewBlocks: item.reviewBlocks.map((block) => block.id === blockId ? { ...block, reviewLevel: 'teacher-approved', locked: true } : block),
    } : item),
    messages: [
      ...state.messages,
      { role: 'user', content: `Approve and lock “${match.block.title}”.`, compact: true },
      { role: 'agent', content: 'This block is teacher-approved and locked. Later revisions will preserve it.', kind: 'review-approved', blockId },
    ],
  };
}

export function requestReviewRevision(state, blockId = state.selectedReviewBlockId, feedback = 'simplify') {
  const match = findReviewBlock(state, blockId);
  if (!match) return state;
  const afterByFeedback = {
    simplify: 'Use a familiar classroom example and shorter language while preserving the cited concept and answer logic.',
    source: 'Remove unsupported wording and rebuild this block directly from the cited source passage.',
    difficulty: 'Reduce the cognitive load, add one scaffolded clue, and keep the original learning objective.',
  };
  const feedbackLabel = { simplify: 'Simplify for my students', source: 'Re-ground in the source', difficulty: 'Reduce the difficulty' }[feedback] || feedback;
  const proposal = {
    blockId,
    workItemId: match.item.id,
    feedback,
    before: match.block.content,
    after: afterByFeedback[feedback] || `Revise this block based on the teacher feedback: ${feedback}`,
    impact: 'Only this content block will change; other results and locked blocks stay unchanged.',
  };
  return {
    ...state,
    revisionProposal: proposal,
    messages: [
      ...state.messages,
      { role: 'user', content: `${feedbackLabel}: “${match.block.title}”.`, compact: true },
      { role: 'agent', content: 'I prepared a block-level revision. Review the before/after difference below before applying it.', kind: 'revision-proposal', blockId },
    ],
  };
}

export function acceptReviewRevision(state) {
  const proposal = state.revisionProposal;
  if (!proposal) return state;
  const match = findReviewBlock(state, proposal.blockId);
  if (!match) return state;
  const nextVersion = match.item.version + 1;
  return {
    ...state,
    revisionProposal: null,
    contentItems: state.contentItems.map((item) => item.id === proposal.workItemId ? {
      ...item,
      version: nextVersion,
      revised: true,
      reviewBlocks: item.reviewBlocks.map((block) => block.id === proposal.blockId ? {
        ...block,
        content: proposal.after,
        reviewLevel: 'teacher-approved',
        locked: true,
        checkNote: 'Teacher-approved after block-level revision.',
      } : block),
    } : item),
    messages: [
      ...state.messages,
      { role: 'user', content: 'Accept this block-level change.', compact: true },
      { role: 'agent', content: `The change is applied as Version ${nextVersion}, rechecked, and locked. Other content stayed unchanged.`, kind: 'revision-accepted', blockId: proposal.blockId },
    ],
  };
}

export function rejectReviewRevision(state) {
  if (!state.revisionProposal) return state;
  return {
    ...state,
    revisionProposal: null,
    messages: [
      ...state.messages,
      { role: 'user', content: 'Keep the original block.', compact: true },
      { role: 'agent', content: 'The proposal was discarded. The result remains unchanged.', kind: 'revision-rejected' },
    ],
  };
}

export function selectResultGroup(state, scopeId) {
  const firstTask = state.subtasks.find((item) => item.scopeId === scopeId);
  return firstTask ? selectWorkItem(state, firstTask.id) : state;
}

export function selectContent(state, contentId) {
  return selectWorkItem(state, contentId);
}

export function reviseContent(state, contentId = state.selectedWorkItemId, instruction = '') {
  const selected = state.contentItems.find((item) => item.id === contentId);
  if (!selected) return state;
  const nextVersion = selected.version + 1;
  return {
    ...state,
    selectedWorkItemId: contentId,
    selectedContentId: contentId,
    contentItems: state.contentItems.map((item) => item.id === contentId ? { ...item, version: nextVersion, revised: true } : item),
    messages: [
      ...state.messages,
      { role: 'user', content: instruction || `Revise “${selected.title}”.`, compact: true },
      { role: 'agent', content: `${selected.title} is updated to Version ${nextVersion}. Other results stay unchanged.`, kind: 'revision', contentId },
    ],
  };
}

export function applyRevision(state) {
  return reviseContent(state, state.selectedWorkItemId, 'Make this result more visual and reduce the amount of text.');
}

export function toggleSidebar(state) {
  return { ...state, workspace: { ...state.workspace, sidebarCollapsed: !state.workspace.sidebarCollapsed } };
}

export function setWorkspaceSection(state, activeSection) {
  const aliases = { plan: 'scope', subtasks: 'run', result: 'results' };
  const normalized = aliases[activeSection] || activeSection;
  const allowedSections = ['brief', 'scope', 'results', 'run', 'data', 'versions'];
  if (!allowedSections.includes(normalized)) return state;
  return { ...state, workspace: { ...state.workspace, activeSection: normalized } };
}

// Compatibility for older scripted calls; new UI uses confirmOutputs().
export function selectArtifact(state, artifactId) {
  return state.task.status === 'output-selection' ? confirmOutputs(state, [artifactId]) : state;
}
