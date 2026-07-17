import {
  advanceExecution,
  applyRevision,
  artifactTypes,
  confirmBriefing,
  createInitialState,
  editBriefing,
  enterWorkspace,
  reviseContent,
  selectContent,
  selectArtifact,
  setWorkspaceSection,
  startExecution,
  submitBriefing,
  toggleSidebar,
} from './state.js';

const app = document.querySelector('#app');
const toastRegion = document.querySelector('#toast-region');

const featured = [
  {
    title: 'Inside a living system',
    meta: 'Middle school · Science',
    type: 'Dynamic concept demo',
    tone: 'coral',
    visual: 'cells',
  },
  {
    title: 'Decisions on the Silk Road',
    meta: 'Middle school · History',
    type: 'Collaborative activity',
    tone: 'sand',
    visual: 'route',
  },
  {
    title: 'Airport conversations',
    meta: 'Primary · English',
    type: 'Interactive scenario',
    tone: 'sky',
    visual: 'dialogue',
  },
  {
    title: 'Build a working circuit',
    meta: 'Middle school · Physics',
    type: 'Gamified live quiz',
    tone: 'lime',
    visual: 'circuit',
  },
  {
    title: 'Read the changing landscape',
    meta: 'Secondary · Geography',
    type: 'Dynamic concept demo',
    tone: 'violet',
    visual: 'terrain',
  },
  {
    title: 'What do students already know?',
    meta: 'Primary · Mathematics',
    type: 'Pre-class diagnostic',
    tone: 'rose',
    visual: 'blocks',
  },
];

let state = createInitialState();
let executionTimer = null;
let attachedFile = false;

function escapeHtml(value = '') {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function icon(name, size = 18) {
  const paths = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    library: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8"/>',
    gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 15v5h16v-5"/>',
    send: '<path d="m3 3 18 9-18 9 4-9z"/><path d="M7 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    collapse: '<path d="m15 18-6-6 6-6"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v11h14V10M9 21v-7h6v7"/>',
    file: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 13h6M9 17h6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    orbit: '<circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="9" ry="4.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9" transform="rotate(38 12 12)"/>',
    spark: '<path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 7 4.5"/>',
    bolt: '<path d="M13 2 5 14h7l-1 8 8-12h-7z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/>',
    download: '<path d="M12 3v12m0 0 5-5m-5 5-5-5"/><path d="M4 19v2h16v-2"/>',
    play: '<path d="m8 5 11 7-11 7z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20V7"/><path d="M2 20h22"/>',
  };

  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
}

function logo() {
  return `<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="brand-word">Arc</span>`;
}

function homeSidebar() {
  return `
    <aside class="home-sidebar">
      <a href="#" class="brand" aria-label="Arc home">${logo()}</a>
      <nav class="primary-nav" aria-label="Primary navigation">
        <button class="nav-item active" data-home-action="new">${icon('plus')}<span>New</span></button>
        <button class="nav-item">${icon('library')}<span>My</span></button>
        <button class="nav-item" data-scroll-gallery>${icon('gallery')}<span>Gallery</span></button>
        <button class="nav-item">${icon('history')}<span>Chat history</span></button>
      </nav>
      <button class="profile-button">${icon('user')}<span><strong>Johnson</strong><small>Internal demo</small></span></button>
    </aside>`;
}

function agentComposer() {
  return `
    <form class="agent-composer" id="home-composer">
      <textarea id="home-prompt" aria-label="Describe what you want to create" rows="3" placeholder="Describe what you want to create for your class…"></textarea>
      <div class="composer-footer">
        <div class="composer-tools">
          <button type="button" class="tool-button ${attachedFile ? 'attached' : ''}" id="attach-button">
            ${icon(attachedFile ? 'check' : 'upload')}
            <span>${attachedFile ? 'Material attached' : 'Upload material'}</span>
          </button>
          <button type="button" class="tool-button" id="paste-button">Paste text</button>
        </div>
        <button class="send-button" type="submit" aria-label="Start task">${icon('send', 20)}</button>
      </div>
    </form>`;
}

function featuredCards() {
  return featured.map((item, index) => `
    <article class="featured-card" data-featured-index="${index}" data-searchable="${escapeHtml(`${item.title} ${item.meta} ${item.type}`.toLowerCase())}">
      <button class="featured-visual tone-${item.tone} visual-${item.visual}" data-use-feature="${index}" aria-label="Use ${escapeHtml(item.title)} as a starting point">
        <span class="visual-shape shape-a"></span>
        <span class="visual-shape shape-b"></span>
        <span class="visual-shape shape-c"></span>
        <span class="preview-badge">Preview</span>
      </button>
      <div class="featured-copy">
        <p>${escapeHtml(item.type)}</p>
        <h3>${escapeHtml(item.title)}</h3>
        <span>${escapeHtml(item.meta)}</span>
      </div>
      <button class="card-arrow" data-use-feature="${index}" aria-label="Use as starting point">${icon('chevron')}</button>
    </article>`).join('');
}

function renderHome() {
  app.innerHTML = `
    <div class="home-shell">
      ${homeSidebar()}
      <main class="home-main">
        <section class="home-intro">
          <p class="product-label">AI teaching agent</p>
          <h1>Turn teaching intent<br />into something students can use.</h1>
          <p class="intro-copy">Start with a document, a rough idea, or an experience from the gallery. The agent plans the work and builds the classroom-ready result.</p>
          ${agentComposer()}
          <div class="quick-prompts" aria-label="Example prompts">
            <button data-prompt="Create a pre-class diagnostic from this material">Pre-class diagnostic</button>
            <button data-prompt="Visualize an abstract concept for classroom presentation">Dynamic concept demo</button>
            <button data-prompt="Design a collaborative activity for small groups">Collaborative activity</button>
            <button data-prompt="Build a short gamified classroom quiz">Gamified live quiz</button>
          </div>
        </section>

        <section class="discover-section" id="discover">
          <div class="discover-heading">
            <div>
              <h2>Discover</h2>
              <p>Curated teaching experiences, ready to preview and adapt.</p>
            </div>
            <div class="discover-controls">
              <button class="filter-button">Grade ${icon('chevron', 14)}</button>
              <button class="filter-button">Subject ${icon('chevron', 14)}</button>
              <button class="filter-button">Scenario ${icon('chevron', 14)}</button>
              <label class="search-control">${icon('search', 16)}<input id="gallery-search" type="search" placeholder="Search" aria-label="Search gallery" /></label>
            </div>
          </div>
          <div class="featured-grid" id="featured-grid">${featuredCards()}</div>
        </section>
      </main>
    </div>`;

  bindHomeEvents();
}

function workspaceRail() {
  const collapsed = state.workspace.sidebarCollapsed;
  const activeSection = state.workspace.activeSection;
  const artifactTitle = state.task.artifactId ? artifactTypes[state.task.artifactId].title : 'New teaching task';
  return `
    <aside class="workspace-rail ${collapsed ? 'collapsed' : ''}">
      <div class="workspace-rail-top">
        <a href="#" class="brand compact-brand" data-go-home aria-label="Back to home">${logo()}</a>
        <button class="icon-button rail-collapse" id="collapse-rail" aria-label="${collapsed ? 'Expand sidebar' : 'Collapse sidebar'}">${icon(collapsed ? 'chevron' : 'collapse')}</button>
      </div>
      <button class="rail-home" data-go-home aria-label="Home">${icon('home')}<span>Home</span></button>
      <div class="rail-task-block">
        <span class="rail-caption">Current task</span>
        <strong>${escapeHtml(artifactTitle)}</strong>
        <small>${state.task.status === 'ready' ? 'Ready to review' : 'Agent workspace'}</small>
      </div>
      <nav class="workspace-nav" aria-label="Workspace navigation">
        <button class="${activeSection === 'plan' ? 'active' : ''}" data-section="plan" aria-label="Plan">${icon('spark')}<span>Plan</span><em>${state.subtasks.filter((task) => task.status === 'complete').length}/${state.subtasks.length || 6}</em></button>
        <button class="${activeSection === 'subtasks' ? 'active' : ''}" data-section="subtasks" aria-label="Subtasks">${icon('clock')}<span>Subtasks</span></button>
        <button class="${activeSection === 'result' ? 'active' : ''}" data-section="result" aria-label="Result">${icon('gallery')}<span>Result</span>${state.contentItems.length ? `<i>${state.contentItems.length}</i>` : ''}</button>
        <button class="${activeSection === 'data' ? 'active' : ''}" data-section="data" aria-label="Data, 28 of 32 responses">${icon('chart')}<span>Data</span><em>28/32</em><b class="data-dot" aria-hidden="true"></b></button>
        <button class="${activeSection === 'versions' ? 'active' : ''}" data-section="versions" aria-label="Versions">${icon('history')}<span>Versions</span>${state.contentItems.some((item) => item.version > 1) ? '<i>New</i>' : ''}</button>
      </nav>
      <div class="rail-profile">${icon('user')}<span>Johnson</span></div>
    </aside>`;
}

function artifactChoiceMarkup() {
  return `<div class="artifact-choice-grid">
    ${Object.entries(artifactTypes).map(([id, item]) => `
      <button class="artifact-choice" data-artifact="${id}">
        <span class="choice-icon">${icon(item.icon)}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.description)}</small>
      </button>`).join('')}
  </div>`;
}

function planMarkup() {
  return `<div class="inline-plan">
    ${state.subtasks.map((task, index) => `
      <div class="inline-plan-row">
        <span>${String(index + 1).padStart(2, '0')}</span>
        <div><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.agent)}</small></div>
      </div>`).join('')}
    <button class="primary-action" id="approve-plan">Approve plan ${icon('chevron', 16)}</button>
  </div>`;
}

function briefingCardMarkup() {
  const brief = state.task.brief || {};
  return `<form class="briefing-card" id="briefing-form">
    <div class="briefing-heading"><span>${icon('spark', 16)}</span><div><strong>Complete the teaching context</strong><small>I inferred a starting point. Adjust anything that is different.</small></div></div>
    <div class="briefing-grid">
      <label class="brief-field"><span>Grade & subject</span><select name="gradeSubject" required>
        ${['Grade 7 · Science', 'Grade 5 · Mathematics', 'Grade 8 · History', 'Primary · English'].map((value) => `<option ${brief.gradeSubject === value ? 'selected' : ''}>${value}</option>`).join('')}
      </select></label>
      <label class="brief-field"><span>Class duration</span><select name="duration" required>
        ${['40 minutes', '45 minutes', '60 minutes', '90 minutes'].map((value) => `<option ${brief.duration === value ? 'selected' : ''}>${value}</option>`).join('')}
      </select></label>
      <label class="brief-field"><span>Teaching scenario</span><select name="scenario" required>
        ${['Open class', 'Regular lesson', 'Review lesson', 'Project workshop'].map((value) => `<option ${brief.scenario === value ? 'selected' : ''}>${value}</option>`).join('')}
      </select></label>
      <label class="brief-field"><span>Output language</span><select name="outputLanguage" required>
        ${['English', 'Simplified Chinese', 'Traditional Chinese', 'Bilingual · Chinese / English'].map((value) => `<option ${brief.outputLanguage === value ? 'selected' : ''}>${value}</option>`).join('')}
      </select></label>
      <label class="brief-field full"><span>Student profile</span><textarea name="studentProfile" rows="2" required placeholder="Class size, current level, learning gaps…">${escapeHtml(brief.studentProfile || '32 mixed-ability students; abstract mechanisms are difficult.')}</textarea></label>
      <label class="brief-field full"><span>Available devices</span><select name="devices" required>
        ${['Teacher screen + group tablets', 'Teacher screen only', 'One device per student', 'Shared computer room'].map((value) => `<option ${brief.devices === value ? 'selected' : ''}>${value}</option>`).join('')}
      </select></label>
      <label class="brief-field full"><span>Desired classroom outcome</span><textarea name="desiredOutcome" rows="2" required placeholder="What should students be able to do?">${escapeHtml(brief.desiredOutcome || 'Students can explain the mechanism using evidence and participate in discussion.')}</textarea></label>
    </div>
    <button class="primary-action briefing-submit" type="submit">Create task brief ${icon('chevron', 15)}</button>
  </form>`;
}

function briefSummaryMarkup() {
  const brief = state.task.brief;
  if (!brief) return '';
  const rows = [
    ['Class', brief.gradeSubject],
    ['Students', brief.studentProfile],
    ['Lesson', `${brief.duration} · ${brief.scenario}`],
    ['Language', brief.outputLanguage],
    ['Devices', brief.devices],
    ['Outcome', brief.desiredOutcome],
  ];
  return `<div class="brief-summary">
    <div class="brief-summary-top"><span>Task brief</span><strong>Ready for confirmation</strong></div>
    <dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
    <div class="brief-summary-actions"><button id="edit-brief" type="button">Edit details</button><button class="primary-action" id="confirm-brief" type="button">Confirm & choose output ${icon('chevron', 15)}</button></div>
  </div>`;
}

function messageMarkup(message) {
  const attachment = message.attachment ? `<div class="message-attachment">${icon('file')}<span><strong>${escapeHtml(message.attachment)}</strong><small>Source material · Demo file</small></span></div>` : '';
  let extra = '';
  if (message.kind === 'briefing-card' && state.task.status === 'briefing' && message === state.messages.at(-1)) extra = briefingCardMarkup();
  if (message.kind === 'brief-summary' && state.task.status === 'brief-review' && message === state.messages.at(-1)) extra = briefSummaryMarkup();
  if (message.kind === 'artifact-choice' && state.task.status === 'clarifying') extra = artifactChoiceMarkup();
  if (message.kind === 'plan' && state.task.status === 'planned') extra = planMarkup();
  if (message.kind === 'ready' && state.task.status === 'ready' && !state.artifact?.revised) {
    extra = `<button class="suggestion-action" id="apply-revision">Make it more visual and concise ${icon('spark', 16)}</button>`;
  }
  if (message.kind === 'content-ready' && message.contentId) {
    extra = `<button class="message-content-link" data-open-content="${escapeHtml(message.contentId)}">Open content ${icon('chevron', 14)}</button>`;
  }

  return `<div class="message ${message.role} ${message.compact ? 'compact' : ''}">
    ${message.role === 'agent' ? `<span class="agent-avatar">${logo()}</span>` : ''}
    <div class="message-body">${attachment}<p>${escapeHtml(message.content)}</p>${extra}</div>
  </div>`;
}

function agentThread() {
  const composerDisabled = ['briefing', 'brief-review', 'running'].includes(state.task.status);
  return `
    <main class="agent-column">
      <header class="agent-header">
        <div><span>Agent task</span><h1>${escapeHtml(state.task.artifactId ? artifactTypes[state.task.artifactId].title : 'New teaching task')}</h1></div>
        <button class="icon-button" aria-label="More options">${icon('more')}</button>
      </header>
      <div class="message-thread" id="message-thread">
        ${state.messages.map(messageMarkup).join('')}
        ${state.task.status === 'running' ? `<div class="agent-working"><span></span><span></span><span></span><p>Coordinating specialist tasks</p></div>` : ''}
      </div>
      <form class="workspace-composer" id="workspace-composer">
        <input type="text" id="workspace-prompt" placeholder="${composerDisabled ? 'Complete the task card above to continue…' : 'Ask the agent to change or explain anything…'}" ${composerDisabled ? 'disabled' : ''} />
        <button type="submit" aria-label="Send message" ${composerDisabled ? 'disabled' : ''}>${icon('send', 18)}</button>
      </form>
    </main>`;
}

function taskContextPanel() {
  const brief = state.task.brief;
  return `
    <section class="right-panel context-panel">
      <header class="panel-header"><span>Task context</span><button class="icon-button">${icon('more')}</button></header>
      <div class="source-card">
        <span>${icon('file', 20)}</span>
        <div><strong>Teaching material.pdf</strong><small>Source ready · Simulated</small></div>
      </div>
      <div class="context-group">
        <h3>Agent understanding <span class="context-status ${brief ? 'confirmed' : ''}">${brief ? 'Confirmed' : 'Needs input'}</span></h3>
        <dl>
          <div><dt>Class</dt><dd>${escapeHtml(brief?.gradeSubject || 'Inferred: middle school')}</dd></div>
          <div><dt>Students</dt><dd>${escapeHtml(brief?.studentProfile || 'Not confirmed')}</dd></div>
          <div><dt>Lesson</dt><dd>${escapeHtml(brief ? `${brief.duration} · ${brief.scenario}` : 'Not confirmed')}</dd></div>
          <div><dt>Language</dt><dd>${escapeHtml(brief?.outputLanguage || 'Not confirmed')}</dd></div>
          <div><dt>Devices</dt><dd>${escapeHtml(brief?.devices || 'Not confirmed')}</dd></div>
          <div><dt>Outcome</dt><dd>${escapeHtml(brief?.desiredOutcome || 'Not confirmed')}</dd></div>
        </dl>
      </div>
      <div class="context-note">${brief ? 'The brief is saved with this task. Confirm it in the conversation before the agent creates a plan.' : 'The agent asks for the minimum classroom information that materially changes the result.'}</div>
    </section>`;
}

function executionPanel() {
  return `
    <section class="right-panel execution-panel">
      <header class="panel-header"><span>Execution</span><strong>${state.subtasks.filter((task) => task.status === 'complete').length} / ${state.subtasks.length}</strong></header>
      <div class="execution-intro">
        <span class="artifact-mini-icon">${icon(artifactTypes[state.task.artifactId].icon, 22)}</span>
        <div><strong>${escapeHtml(artifactTypes[state.task.artifactId].title)}</strong><small>Agent-planned workflow</small></div>
      </div>
      <div class="execution-list">
        ${state.subtasks.map((task) => `
          <div class="execution-task ${task.status}">
            <span class="task-status">${task.status === 'complete' ? icon('check', 15) : task.status === 'running' ? '<i></i>' : ''}</span>
            <div><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.agent)} · ${escapeHtml(task.model)}</small></div>
            <em>${task.status}</em>
          </div>`).join('')}
      </div>
      <div class="routing-note"><strong>Cost-aware routing</strong><p>Each subtask is assigned to the smallest capable specialist. This execution is simulated.</p></div>
    </section>`;
}

function dataDashboardPanel() {
  const questions = [
    ['Q1 · Prior concept', '84%', 84],
    ['Q2 · Concept A / B', '48%', 48],
    ['Q3 · Evidence choice', '71%', 71],
    ['Q4 · Explain reasoning', '39%', 39],
  ];
  return `<section class="right-panel data-panel">
    <header class="panel-header data-header">
      <div><span>Pre-class data</span><strong>Student responses</strong></div>
      <div class="live-data-badge"><i></i>Live · updated just now</div>
    </header>
    <div class="data-body">
      <div class="data-overview">
        <div><span>Completed</span><strong>28<small>/32</small></strong><em>87.5%</em></div>
        <div><span>Accuracy</span><strong>67<small>%</small></strong><em>Class average</em></div>
        <div><span>Avg. time</span><strong>6<small>m 20s</small></strong><em>On target</em></div>
        <div><span>Confused</span><strong>8</strong><em>Self-reported</em></div>
      </div>
      <section class="data-findings">
        <div class="data-section-heading"><div><span>Agent summary</span><h3>Three things to know before class</h3></div><button data-demo-action="Teaching recommendations prepared">Turn into teaching actions ${icon('chevron', 14)}</button></div>
        <div class="finding-list">
          <article class="finding-card urgent"><span>Needs attention</span><strong>Concept A and B are being confused</strong><p>52% selected the same distractor in Q2. This is the strongest shared misconception.</p><small>${icon('file', 13)} Based on 28 responses</small></article>
          <article class="finding-card positive"><span>Can move faster</span><strong>The prerequisite is already secure</strong><p>84% answered the prior-concept check correctly with high confidence.</p><small>${icon('check', 13)} Evidence is consistent</small></article>
          <article class="finding-card neutral"><span>Follow up</span><strong>Eight students need targeted support</strong><p>They answered correctly but could not explain the reasoning in Q4.</p><small>${icon('people', 13)} View student group</small></article>
        </div>
      </section>
      <section class="question-performance">
        <div class="data-section-heading"><div><span>Question detail</span><h3>Where understanding breaks down</h3></div><button data-demo-action="Question details opened">View all questions</button></div>
        <div class="question-table">
          ${questions.map(([label, value, width]) => `<div class="question-row"><strong>${label}</strong><div class="question-bar"><i style="width:${width}%"></i></div><span class="${width < 50 ? 'low' : ''}">${value}</span></div>`).join('')}
        </div>
      </section>
    </div>
  </section>`;
}

function contentDocument(item) {
  return `<div class="content-document">
    <div class="content-summary-card">
      <span>${escapeHtml(item.type)}</span>
      <p>${escapeHtml(item.summary)}</p>
    </div>
    <div class="content-section-list">
      ${item.sections.map((section, index) => `<div class="content-section-row">
        <span>${String(index + 1).padStart(2, '0')}</span>
        <div><strong>${escapeHtml(section)}</strong><small>${index === 0 ? 'Grounded in source material' : 'Editable teaching content'}</small></div>
        ${icon('chevron', 14)}
      </div>`).join('')}
    </div>
    <div class="source-proof">${icon('file', 15)}<span><strong>Source-linked</strong><small>Open any claim to inspect its supporting page.</small></span></div>
  </div>`;
}

function finalExperienceContent(item) {
  return `${previewVisual()}
    <div class="evidence-strip">
      <span>${icon('file', 16)}</span>
      <div><strong>Grounded in the uploaded source</strong><small>4 claims linked · 0 unsupported statements flagged</small></div>
      ${icon('chevron', 15)}
    </div>
    <button class="present-button" data-demo-action="Presentation opened">${icon('play', 17)} Present experience</button>`;
}

function contentLibraryPanel() {
  const selected = state.contentItems.find((item) => item.id === state.selectedContentId) || state.contentItems.at(-1);
  const completed = state.contentItems.length;
  return `<section class="right-panel content-library-panel">
    <header class="panel-header content-library-header">
      <div><span>Task contents</span><strong>${completed} / ${state.subtasks.length} generated</strong></div>
      <div class="generation-state ${state.task.status}"><i></i>${state.task.status === 'running' ? 'Building' : 'Ready'}</div>
    </header>
    <div class="content-library-shell">
      <nav class="content-index" aria-label="Generated task contents">
        <span class="content-index-label">Content library</span>
        ${state.subtasks.map((task, index) => {
          const item = state.contentItems.find((content) => content.id === task.id);
          const active = item && selected?.id === item.id;
          return `<button class="content-index-item ${active ? 'active' : ''} ${item ? 'available' : 'pending'}" ${item ? `data-content-id="${item.id}"` : 'disabled'}>
            <span class="content-index-number">${item ? icon('check', 12) : String(index + 1).padStart(2, '0')}</span>
            <span><strong>${escapeHtml(task.outputTitle)}</strong><small>${item ? `Version ${item.version}` : task.status}</small></span>
          </button>`;
        }).join('')}
      </nav>
      <div class="content-detail">
        ${selected ? `<header class="content-detail-header">
          <div><span>${escapeHtml(selected.type)}</span><h2>${escapeHtml(selected.title)}</h2></div>
          <div class="content-detail-actions"><span>Version ${selected.version}</span><button class="icon-button" data-demo-action="Exported" aria-label="Export content">${icon('download')}</button></div>
        </header>
        ${selected.id === 'final-experience' && state.artifact ? finalExperienceContent(selected) : contentDocument(selected)}
        <button class="revise-content-button" id="revise-content">${icon('spark', 15)} Revise only this content</button>` : `<div class="content-empty">${icon('clock', 24)}<strong>First content block is being prepared</strong><span>Results will appear here as each specialist finishes.</span></div>`}
      </div>
    </div>
  </section>`;
}

function previewVisual() {
  const id = state.artifact.id;
  if (id === 'pre-class') {
    return `<div class="preview-canvas diagnostic-preview">
      <div class="preview-topline"><span>Question 3 of 6</span><em>02:18</em></div>
      <h3>Which idea best connects these observations?</h3>
      <div class="answer-stack"><span>A <i></i></span><span class="selected">B <i></i></span><span>C <i></i></span></div>
      <div class="preview-progress"><i style="width:48%"></i></div>
    </div>`;
  }
  if (id === 'group-activity') {
    return `<div class="preview-canvas group-preview">
      <div class="group-brief"><span>Shared challenge</span><h3>Build one evidence-based decision</h3></div>
      <div class="role-row"><span>Observer</span><span>Analyst</span><span>Challenger</span></div>
      <div class="evidence-board"><i></i><i></i><i></i><i></i></div>
      <button>Submit group decision</button>
    </div>`;
  }
  if (id === 'live-quiz') {
    return `<div class="preview-canvas quiz-preview">
      <div class="quiz-score"><span>Class challenge</span><strong>2,480</strong></div>
      <div class="quiz-orbit"><i></i><i></i><i></i><strong>72%</strong></div>
      <p>18 of 24 students chose the evidence-based answer.</p>
      <button>Reveal reasoning</button>
    </div>`;
  }
  return `<div class="preview-canvas concept-preview ${state.artifact.revised ? 'revised' : ''}">
    <div class="concept-toolbar"><span>Interactive concept</span><div><i></i><i></i><i></i></div></div>
    <div class="concept-stage">
      <span class="concept-node node-one">Input</span>
      <span class="concept-node node-two">Process</span>
      <span class="concept-node node-three">Outcome</span>
      <svg viewBox="0 0 500 220" aria-hidden="true"><path d="M112 94 C190 18 282 18 366 88"/><path d="M374 112 C294 198 190 198 112 122"/></svg>
      <div class="stage-core">${icon('orbit', 42)}<strong>Explore</strong></div>
    </div>
    <div class="concept-controls"><button>${icon('play', 14)} Play</button><input type="range" min="0" max="100" value="${state.artifact.revised ? 72 : 48}" aria-label="Concept variable"/><span>Variable</span></div>
  </div>`;
}

function artifactPanel() {
  return `
    <section class="right-panel artifact-panel">
      <header class="panel-header artifact-header">
        <div><span>Artifact preview</span><strong>Version ${state.artifact.version}</strong></div>
        <div class="panel-actions">
          <button class="icon-button" data-demo-action="Copy link" aria-label="Copy link">${icon('link')}</button>
          <button class="icon-button" data-demo-action="Exported" aria-label="Export">${icon('download')}</button>
        </div>
      </header>
      <div class="artifact-meta">
        <div><strong>${escapeHtml(state.artifact.title)}</strong><small>Classroom-ready · Source checked</small></div>
        <span class="verified-badge">${icon('check', 13)} Verified</span>
      </div>
      ${previewVisual()}
      <div class="evidence-strip">
        <span>${icon('file', 16)}</span>
        <div><strong>Grounded in the uploaded source</strong><small>4 claims linked · 0 unsupported statements flagged</small></div>
        ${icon('chevron', 15)}
      </div>
      <button class="present-button" data-demo-action="Presentation opened">${icon('play', 17)} Present experience</button>
    </section>`;
}

function rightPanel() {
  if (state.workspace.activeSection === 'data') return dataDashboardPanel();
  if (['briefing', 'brief-review', 'clarifying'].includes(state.task.status)) return taskContextPanel();
  if (state.task.status === 'planned' || (state.task.status === 'running' && state.contentItems.length === 0)) return executionPanel();
  if (state.contentItems.length > 0) return contentLibraryPanel();
  return taskContextPanel();
}

function renderWorkspace() {
  app.innerHTML = `
    <div class="workspace-shell ${state.workspace.sidebarCollapsed ? 'rail-is-collapsed' : ''}">
      ${workspaceRail()}
      ${agentThread()}
      ${rightPanel()}
    </div>`;

  bindWorkspaceEvents();
  requestAnimationFrame(() => {
    const thread = document.querySelector('#message-thread');
    if (thread) thread.scrollTop = thread.scrollHeight;
  });
}

function startSimulatedExecution() {
  state = startExecution(state);
  renderWorkspace();
  let steps = 0;
  clearInterval(executionTimer);
  executionTimer = setInterval(() => {
    state = advanceExecution(state);
    steps += 1;
    renderWorkspace();
    if (steps >= state.subtasks.length || state.task.status === 'ready') {
      clearInterval(executionTimer);
      executionTimer = null;
    }
  }, 780);
}

function showToast(message) {
  toastRegion.innerHTML = `<div class="toast">${icon('check', 16)}<span>${escapeHtml(message)} — demo action</span></div>`;
  window.setTimeout(() => { toastRegion.innerHTML = ''; }, 2400);
}

function bindHomeEvents() {
  const prompt = document.querySelector('#home-prompt');
  document.querySelector('#home-composer').addEventListener('submit', (event) => {
    event.preventDefault();
    state = enterWorkspace(state, prompt.value);
    render();
  });

  document.querySelectorAll('[data-prompt]').forEach((button) => {
    button.addEventListener('click', () => {
      prompt.value = button.dataset.prompt;
      prompt.focus();
    });
  });

  document.querySelector('#attach-button').addEventListener('click', () => {
    attachedFile = !attachedFile;
    renderHome();
    if (attachedFile) showToast('Teaching material attached');
  });

  document.querySelector('#paste-button').addEventListener('click', () => {
    prompt.value = 'Create a classroom-ready experience from the teaching content I pasted here.';
    prompt.focus();
  });

  document.querySelector('[data-scroll-gallery]').addEventListener('click', () => {
    document.querySelector('#discover').scrollIntoView({ behavior: 'smooth' });
  });

  document.querySelectorAll('[data-use-feature]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = featured[Number(button.dataset.useFeature)];
      state = enterWorkspace(state, `Create my own version of “${item.title}”.`);
      render();
    });
  });

  document.querySelector('#gallery-search').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll('.featured-card').forEach((card) => {
      card.hidden = query && !card.dataset.searchable.includes(query);
    });
  });
}

function bindWorkspaceEvents() {
  document.querySelectorAll('[data-go-home]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      clearInterval(executionTimer);
      executionTimer = null;
      state = createInitialState();
      render();
    });
  });

  document.querySelector('#collapse-rail').addEventListener('click', () => {
    state = toggleSidebar(state);
    renderWorkspace();
  });

  document.querySelectorAll('[data-section]').forEach((button) => {
    button.addEventListener('click', () => {
      state = setWorkspaceSection(state, button.dataset.section);
      renderWorkspace();
    });
  });

  document.querySelector('#briefing-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    state = submitBriefing(state, Object.fromEntries(formData.entries()));
    renderWorkspace();
  });

  document.querySelector('#edit-brief')?.addEventListener('click', () => {
    state = editBriefing(state);
    renderWorkspace();
  });

  document.querySelector('#confirm-brief')?.addEventListener('click', () => {
    state = confirmBriefing(state);
    renderWorkspace();
  });

  document.querySelectorAll('[data-artifact]').forEach((button) => {
    button.addEventListener('click', () => {
      state = selectArtifact(state, button.dataset.artifact);
      renderWorkspace();
    });
  });

  document.querySelector('#approve-plan')?.addEventListener('click', startSimulatedExecution);

  document.querySelector('#apply-revision')?.addEventListener('click', () => {
    state = applyRevision(state);
    renderWorkspace();
  });

  document.querySelectorAll('[data-open-content]').forEach((button) => {
    button.addEventListener('click', () => {
      state = selectContent(state, button.dataset.openContent);
      renderWorkspace();
    });
  });

  document.querySelectorAll('[data-content-id]').forEach((button) => {
    button.addEventListener('click', () => {
      state = selectContent(state, button.dataset.contentId);
      renderWorkspace();
    });
  });

  document.querySelector('#revise-content')?.addEventListener('click', () => {
    state = reviseContent(state);
    renderWorkspace();
  });

  document.querySelector('#workspace-composer').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.querySelector('#workspace-prompt');
    if (!input.value.trim()) return;
    if (state.selectedContentId) {
      state = reviseContent(state, state.selectedContentId, input.value.trim());
      renderWorkspace();
    } else {
      showToast('The agent captured your instruction');
      input.value = '';
    }
  });

  document.querySelectorAll('[data-demo-action]').forEach((button) => {
    button.addEventListener('click', () => showToast(button.dataset.demoAction));
  });
}

function render() {
  if (state.view === 'home') renderHome();
  else renderWorkspace();
}

render();
