export const artifactTypes = {
  'pre-class': {
    title: 'Pre-class diagnostic',
    description: 'Reveal prior knowledge and points of confusion before class.',
    icon: 'spark',
  },
  'concept-demo': {
    title: 'Dynamic concept demo',
    description: 'Turn an abstract idea into a guided, interactive explanation.',
    icon: 'orbit',
  },
  'group-activity': {
    title: 'Collaborative activity',
    description: 'Give groups evidence, roles, and a shared decision to make.',
    icon: 'people',
  },
  'live-quiz': {
    title: 'Gamified live quiz',
    description: 'Check understanding through a fast whole-class challenge.',
    icon: 'bolt',
  },
};

const baseSubtasks = [
  {
    id: 'source-map',
    title: 'Map source evidence',
    agent: 'Source reader',
    model: 'Fast model',
    outputTitle: 'Source evidence map',
    outputType: 'Research',
    summary: '8 source claims, 3 key terms, and the exact pages that support them.',
    sections: ['Key concepts', 'Source-linked claims', 'Terms to preserve'],
  },
  {
    id: 'learning-brief',
    title: 'Define learning outcomes',
    agent: 'Learning designer',
    model: 'Reasoning model',
    outputTitle: 'Learning goals & misconceptions',
    outputType: 'Teaching brief',
    summary: 'Three observable goals and four likely misconceptions to address in class.',
    sections: ['Success criteria', 'Prior knowledge', 'Likely misconceptions'],
  },
  {
    id: 'lesson-flow',
    title: 'Design the classroom flow',
    agent: 'Lesson planner',
    model: 'Fast model',
    outputTitle: 'Classroom flow',
    outputType: 'Lesson structure',
    summary: 'A 15-minute sequence with teacher prompts, student actions, and checkpoints.',
    sections: ['Hook · 2 min', 'Explore · 8 min', 'Explain · 5 min'],
  },
  {
    id: 'visual-storyboard',
    title: 'Storyboard the concept',
    agent: 'Visual explainer',
    model: 'Multimodal model',
    outputTitle: 'Concept storyboard',
    outputType: 'Visual content',
    summary: 'Four interactive scenes that reveal the abstract mechanism step by step.',
    sections: ['Scene 1 · Observe', 'Scene 2 · Manipulate', 'Scene 3 · Explain'],
  },
  {
    id: 'interaction-kit',
    title: 'Create participation moments',
    agent: 'Activity designer',
    model: 'Reasoning model',
    outputTitle: 'Interaction & question kit',
    outputType: 'Classroom activity',
    summary: 'Two discussion prompts, one prediction task, and three live-check questions.',
    sections: ['Prediction prompt', 'Pair discussion', 'Live understanding check'],
  },
  {
    id: 'final-experience',
    title: 'Assemble and verify',
    agent: 'Experience builder',
    model: 'Coding + verification',
    outputTitle: 'Interactive lesson experience',
    outputType: 'Final experience',
    summary: 'The classroom-ready experience assembled from all five editable content blocks.',
    sections: ['Interactive presentation', 'Teacher controls', 'Source verification'],
  },
];

export function createInitialState() {
  return {
    view: 'home',
    messages: [],
    workspace: {
      sidebarCollapsed: false,
      activeSection: 'plan',
    },
    task: {
      prompt: '',
      status: 'idle',
      artifactId: null,
      brief: null,
    },
    subtasks: [],
    contentItems: [],
    selectedContentId: null,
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
      artifactId: null,
      brief: null,
    },
    messages: [
      {
        role: 'user',
        content: normalizedPrompt,
        attachment: 'Teaching material.pdf',
      },
      {
        role: 'agent',
        content: 'I have the source and your initial intent. Before I plan the work, tell me about the students and classroom so the result is actually usable.',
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
    task: {
      ...state.task,
      status: 'brief-review',
      brief: normalizedBrief,
    },
    messages: [
      ...state.messages,
      {
        role: 'user',
        content: `Class context added: ${normalizedBrief.gradeSubject}, ${normalizedBrief.duration}, ${normalizedBrief.outputLanguage}.`,
        compact: true,
      },
      {
        role: 'agent',
        content: 'I have turned your answers into a task brief. Please confirm it before I choose an approach and plan the specialist work.',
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
      {
        role: 'agent',
        content: 'Update any classroom details below. I will refresh the task brief when you submit.',
        kind: 'briefing-card',
      },
    ],
  };
}

export function confirmBriefing(state) {
  if (state.task.status !== 'brief-review' || !state.task.brief) return state;
  return {
    ...state,
    task: { ...state.task, status: 'clarifying' },
    messages: [
      ...state.messages,
      {
        role: 'user',
        content: 'Confirm this task brief and continue.',
        compact: true,
      },
      {
        role: 'agent',
        content: 'Brief confirmed. Now choose the kind of classroom experience you want me to produce.',
        kind: 'artifact-choice',
      },
    ],
  };
}

export function selectArtifact(state, artifactId) {
  const artifact = artifactTypes[artifactId];
  if (!artifact || state.task.status !== 'clarifying') return state;

  return {
    ...state,
    task: {
      ...state.task,
      artifactId,
      status: 'planned',
    },
    subtasks: baseSubtasks.map((item) => ({
      ...item,
      status: 'queued',
    })),
    contentItems: [],
    selectedContentId: null,
    messages: [
      ...state.messages,
      {
        role: 'user',
        content: artifact.title,
        compact: true,
      },
      {
        role: 'agent',
        content: `I will create a ${artifact.title.toLowerCase()} as a classroom-ready experience. The work will produce six separate content blocks, so you can review and revise each part independently.`,
        kind: 'plan',
      },
    ],
  };
}

export function startExecution(state) {
  if (state.task.status !== 'planned') return state;

  return {
    ...state,
    task: { ...state.task, status: 'running' },
    subtasks: state.subtasks.map((task, index) => ({
      ...task,
      status: index === 0 ? 'running' : 'queued',
    })),
    messages: [
      ...state.messages,
      {
        role: 'agent',
        content: 'Plan approved. I am coordinating the specialist tasks now.',
        kind: 'progress',
      },
    ],
  };
}

export function advanceExecution(state) {
  if (state.task.status !== 'running') return state;

  const runningIndex = state.subtasks.findIndex((task) => task.status === 'running');
  if (runningIndex === -1) return state;

  const nextSubtasks = state.subtasks.map((task, index) => {
    if (index === runningIndex) return { ...task, status: 'complete' };
    if (index === runningIndex + 1) return { ...task, status: 'running' };
    return task;
  });
  const finished = runningIndex === state.subtasks.length - 1;
  const artifactType = artifactTypes[state.task.artifactId];
  const completedTask = state.subtasks[runningIndex];
  const completedContent = {
    id: completedTask.id,
    title: completedTask.outputTitle,
    type: completedTask.outputType,
    summary: completedTask.summary,
    sections: completedTask.sections,
    version: 1,
    revised: false,
  };
  const nextContentItems = [...state.contentItems, completedContent];

  return {
    ...state,
    task: { ...state.task, status: finished ? 'ready' : 'running' },
    subtasks: nextSubtasks,
    contentItems: nextContentItems,
    selectedContentId: completedContent.id,
    artifact: finished
      ? {
          id: state.task.artifactId,
          title: artifactType.title,
          version: 1,
          revised: false,
        }
      : state.artifact,
    messages: [
      ...state.messages,
      {
        role: 'agent',
        content: `${completedContent.title} is ready. It is now saved as an independent, editable content block.`,
        kind: 'content-ready',
        contentId: completedContent.id,
      },
      ...(finished
        ? [{
            role: 'agent',
            content: 'The complete lesson is assembled. You can open the content library and revise any individual block without regenerating everything.',
            kind: 'ready',
          }]
        : []),
    ],
  };
}

export function selectContent(state, contentId) {
  if (!state.contentItems.some((item) => item.id === contentId)) return state;
  return { ...state, selectedContentId: contentId };
}

export function reviseContent(state, contentId = state.selectedContentId, instruction = '') {
  const selected = state.contentItems.find((item) => item.id === contentId);
  if (!selected) return state;
  const nextVersion = selected.version + 1;
  const isFinalExperience = contentId === 'final-experience';

  return {
    ...state,
    selectedContentId: contentId,
    contentItems: state.contentItems.map((item) => item.id === contentId
      ? { ...item, version: nextVersion, revised: true }
      : item),
    artifact: isFinalExperience && state.artifact
      ? { ...state.artifact, version: nextVersion, revised: true }
      : state.artifact,
    messages: [
      ...state.messages,
      {
        role: 'user',
        content: instruction || `Revise “${selected.title}” to make it clearer and more classroom-ready.`,
        compact: true,
      },
      {
        role: 'agent',
        content: `${selected.title} is updated to Version ${nextVersion}. The other content blocks stay unchanged.`,
        kind: 'revision',
        contentId,
      },
    ],
  };
}

export function applyRevision(state) {
  return reviseContent(
    state,
    state.selectedContentId,
    'Make this content more visual and reduce the amount of text.',
  );
}

export function toggleSidebar(state) {
  return {
    ...state,
    workspace: {
      ...state.workspace,
      sidebarCollapsed: !state.workspace.sidebarCollapsed,
    },
  };
}

export function setWorkspaceSection(state, activeSection) {
  const allowedSections = ['plan', 'subtasks', 'result', 'data', 'versions'];
  if (!allowedSections.includes(activeSection)) return state;
  return {
    ...state,
    workspace: {
      ...state.workspace,
      activeSection,
    },
  };
}
