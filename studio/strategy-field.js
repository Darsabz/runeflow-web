'use strict';

// Each route ends at the same coordinates as its priority on the plot.
function strategyField(selectedId) {
  const selected = selectedId || executivePriority().id;
  if (strategyLens === 'workers') return strategyTeamField(executivePriority(selected));
  const priorities = EXEC_PRIORITIES;
  const widePositions = [
    {x: 13, y: 22, path: 'M 26 60 L 26 49 Q 26 47 24.8 45.4 L 14.2 31.5 Q 13 30 13 27.8 V 22'},
    {x: 57, y: 27, path: 'M 26 60 L 37 44 Q 38.2 42.5 40 42.5 H 46 Q 47.5 42.5 48.7 40.8 L 57 27'},
    {x: 55, y: 72, path: 'M 26 60 H 39 Q 40.6 60 41.8 61.5 L 48 70.5 Q 49 72 51 72 H 55'}
  ];
  const compact = priorities.length > widePositions.length;
  const signals = priorities.map(priority => strategySignal(priority));
  const positions = priorities.map((_, index) => {
    const y = 25 + (index + .25) * 72 / priorities.length;
    return {wide: widePositions[index], narrow: {x: 25, y, path: `M 10 10 V ${y - 4} Q 10 ${y} 14 ${y} H 25`}};
  });
  function connectors(layout) {
    if (layout === 'wide' && compact) return '';
    return `<svg class="sf-routes sf-${layout}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${positions.map((position, i) =>
      `<path class="sf-route${priorities[i].id === selected ? ' sf-active-route' : ''}" d="${position[layout].path}"/>`
    ).join('')}</svg>`;
  }
  const stations = priorities.map((priority, index) => {
    const signal = signals[index];
    const {wide, narrow} = positions[index];
    const title = priority.shortName || priority.title;
    const crew = signal.project ? [...new Set(signal.project.tasks.map(task => task.owner))] : priority.teams.map(team => team.worker);
    const filed = new Set(signal.reports.map(report => report.owner));
    const coverage = signal.project ? `${executiveProjectStatus(signal.project)} · ${executiveReportCount(signal.project)} filed` : `${crew.length} specialties in this brief`;
    const reading = executivePriorityReadout(priority);
    const selectedNode = priority.id === selected;
    const units = crew.map((id, i) => {
      const step = 100 / crew.length;
      const length = step * .66;
      return `<circle class="${filed.has(id) ? 'sf-filed' : ''}" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${length} ${100 - length}" transform="rotate(${-90 + (i + .17) * 360 / crew.length} 24 24)"/>`;
    }).join('');
    return `<article class="sf-station${selectedNode ? ' sf-selected' : ''}" data-priority-id="${esc(priority.id)}" data-tone="${esc(signal.tone)}" aria-label="${esc(title)}"
      style="--sf-x:${wide?.x ?? narrow.x}%;--sf-y:${wide?.y ?? narrow.y}%;--sf-small-x:${narrow.x}%;--sf-small-y:${narrow.y}%">
      <button type="button" class="sf-select" data-action="exec-select" data-id="${esc(priority.id)}" aria-pressed="${selectedNode}" aria-describedby="sf-reading-${esc(priority.id)}">
        <span class="sf-marker" aria-hidden="true"><svg class="sf-crew" viewBox="0 0 48 48" focusable="false">${units}</svg>${icon(priority.icon || 'layers', 20)}</span>
        <span class="sf-label"><strong>${esc(title)}</strong><span class="sf-phase"><i aria-hidden="true"></i>${esc(signal.phase)}</span></span>
      </button>
      <span class="sf-visually-hidden" id="sf-reading-${esc(priority.id)}">${esc(coverage)}. ${esc(reading)}.</span>
      <div class="sf-station-actions">${executiveProjectButton(priority,'sf-project-action')}
        ${selectedNode ? button('See workers','strategy-lens','sf-project-action','workers') : ''}</div>
    </article>`;
  }).join('');
  const selectedSignal = signals[priorities.findIndex(priority => priority.id === selected)];
  return `<section class="strategy-field${compact ? ' sf-many' : ''}" aria-labelledby="sf-title" style="--sf-count:${priorities.length}">
    <header class="sf-head"><h2 id="sf-title">Work map</h2><span>Select a priority</span></header>
    <div class="sf-stage" role="group" aria-label="Industry briefs and their connection to leadership">
      <div class="sf-orbit" aria-hidden="true"></div>
      ${connectors('wide')}${connectors('narrow')}
      <button type="button" class="sf-hub" data-action="strategy-catchup-open" aria-label="Your position · Review changes"><span class="sf-hub-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M4 12V6h6m12 0h6v6m0 8v6h-6m-12 0H4v-6"/><path d="m16 10 6 6-6 6-6-6z"/></svg></span><strong>You</strong><small>Review changes</small></button>
      ${stations}
    </div>
    <div class="sf-key"><span class="sf-key-item"><i class="sf-focus-key" aria-hidden="true"></i>Current focus</span>
      ${signals.some(signal => signal.reports.length) ? '<span class="sf-key-item"><i class="sf-report-key" aria-hidden="true"></i>Report filed</span>' : ''}
      <span class="sf-visually-hidden" aria-live="polite">${esc(priorities.find(priority => priority.id === selected)?.shortName || '')}${selectedSignal ? ' · ' + esc(selectedSignal.phase) : ''}</span>
    </div>
  </section>`;
}

function strategyFieldWorker(priority, signal, team) {
  const worker = W(team.worker);
  const tasks = signal.project?.tasks || [];
  const owned = tasks.filter(item => item.owner === team.worker);
  const task = owned.find(item => item.status !== 'Done') || owned.at(-1);
  const review = tasks.find(item => item.status === 'Peer review' && item.reviewer === team.worker);
  const report = signal.reports.filter(item => item.owner === team.worker).at(-1);
  let phase = 'Brief contributor', tone = 'watch', detail = team.contribution;
  if (task?.status === 'Blocked') {
    phase = 'Blocked'; tone = 'blocked'; detail = task.blockedReason || task.title;
  } else if (review) {
    phase = 'Reviewing a peer'; tone = 'working'; detail = 'Reviewing ' + (W(review.owner)?.name || 'a colleague') + '’s work on “' + review.title + '”.';
  } else if (task && task.status !== 'Done') {
    phase = task.status === 'Peer review' ? 'In peer review' : task.status;
    tone = /^Working|Peer review$/.test(task.status) ? 'working' : 'planned';
    detail = task.status === 'Peer review' && W(task.reviewer) ? W(task.reviewer).name + ' is reviewing “' + task.title + '”.' : task.title;
  } else if (report) {
    phase = 'Report filed'; tone = 'filed'; detail = report.title + '. ' + (report.observation || report.interpretation || '');
  } else if (task) {
    phase = 'Complete · no report'; detail = task.title;
  } else if (signal.direction?.teams.includes(team.worker)) {
    phase = 'Assigned'; tone = 'planned'; detail = signal.direction.text;
  } else if (signal.direction) {
    phase = 'Outside assignment'; detail = 'Contributed to the industry brief for ' + priority.shortName + '.';
  }
  return {worker,phase,tone,detail,task,report,review};
}

function strategyTeamField(priority) {
  const signal = strategySignal(priority);
  const selected = strategyFocusedWorker(priority, signal);
  const members = priority.teams.map(team => ({team, ...strategyFieldWorker(priority, signal, team)}));
  const wide = [
    {x:12,y:20, path:'M 43 47 H 36 Q 34 47 32.5 45 L 19 24 Q 16.5 20 14.5 20 H 12'},
    {x:58,y:20, path:'M 43 47 L 51 35 Q 52 33 52 31 V 27 Q 52 25 54 23 L 58 20'},
    {x:12,y:77, path:'M 43 47 H 35 Q 33 47 31.5 49.5 L 17 74 Q 15 77 12 77'},
    {x:58,y:77, path:'M 43 47 L 49 58 Q 50 60 50 62 V 65 Q 50 67 52 70 L 58 77'}
  ];
  const narrow = members.map((_, i) => {
    const y = 28 + i * 68 / members.length;
    return {x:23,y, path: `M 10 10 V ${y-3} Q 10 ${y} 13 ${y} H 23`};
  });
  const compact = members.length > wide.length;
  function lines(layout, positions) {
    if (layout === 'wide' && compact) return '';
    const paths = members.map((member,i) => {
      const inProject = member.task || member.review || signal.direction?.teams.includes(member.team.worker);
      return `<path class="sf-route${inProject ? '' : ' sf-contributor-route'}${member.team.worker === selected ? ' sf-active-route' : ''}" d="${positions[i].path}"/>`;
    });
    const peer = signal.project?.tasks.find(item => item.status === 'Peer review');
    if (peer) {
      const owner = positions[members.findIndex(member => member.team.worker === peer.owner)];
      const reviewer = positions[members.findIndex(member => member.team.worker === peer.reviewer)];
      if (owner && reviewer && owner !== reviewer) {
        const cx = layout === 'narrow' ? 3 : (owner.x + reviewer.x)/2 + (owner.x === reviewer.x ? -9 : 0);
        const cy = (owner.y + reviewer.y)/2 - (owner.y === reviewer.y ? 18 : 0);
        paths.push(`<path class="sf-route sf-peer-route" d="M ${owner.x} ${owner.y} Q ${cx} ${cy} ${reviewer.x} ${reviewer.y}"/>`);
      }
    }
    return `<svg class="sf-routes sf-${layout}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${paths.join('')}</svg>`;
  }
  const markers = members.map((member,i) => {
    const {team,worker,phase,tone,detail} = member;
    const point = wide[i] || narrow[i];
    const name = worker?.name || team.name;
    const active = team.worker === selected;
    return `<article class="sf-station sf-worker${active ? ' sf-selected' : ''}" data-tone="${esc(tone)}" style="--sf-x:${point.x}%;--sf-y:${point.y}%;--sf-small-x:${narrow[i].x}%;--sf-small-y:${narrow[i].y}%">
      <button type="button" class="sf-select sf-worker-select" data-action="strategy-worker-focus" data-id="${esc(team.worker)}" aria-pressed="${active}" aria-label="${esc(name + ', ' + team.name + ', ' + phase)}" aria-describedby="sf-person-${esc(team.worker)}" title="${esc(detail)}">
        <span class="sf-marker sf-person-marker" aria-hidden="true">${icon(worker?.icon || 'workers',20)}</span>
        <span class="sf-label"><strong>${esc(name)}</strong><span class="sf-role">${esc(team.name)}</span><span class="sf-phase"><i aria-hidden="true"></i>${esc(phase)}</span></span>
      </button><span class="sf-visually-hidden" id="sf-person-${esc(team.worker)}">${esc(detail)}</span>
    </article>`;
  }).join('');
  const activeReview = members.find(member => member.review);
  return `<section class="strategy-field sf-team-field${compact ? ' sf-many' : ''}" data-priority-id="${esc(priority.id)}" aria-labelledby="sf-title" style="--sf-count:${members.length}">
    <header class="sf-head"><h2 id="sf-title">Worker map</h2>${button('All priorities','strategy-lens','sf-layer-action','situation','layers')}</header>
    <div class="sf-stage" role="group" aria-label="Specialists contributing to ${esc(priority.shortName)}">
      <div class="sf-orbit" aria-hidden="true"></div>${lines('wide',wide)}${lines('narrow',narrow)}
      <div class="sf-hub sf-team-hub"><span class="sf-hub-mark" aria-hidden="true">${icon(priority.icon,24)}</span><strong>${esc(priority.shortName)}</strong></div>${markers}
    </div>
    <div class="sf-key"><span class="sf-key-item"><i class="sf-focus-key" aria-hidden="true"></i>Selected worker</span>
      ${activeReview ? `<span class="sf-key-item"><i class="sf-review-key" aria-hidden="true"></i>${esc(activeReview.worker?.name || 'Reviewer')} is reviewing ${esc(W(activeReview.review.owner)?.name || 'a peer')}’s work</span>` : ''}
    </div>
  </section>`;
}
