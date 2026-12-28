'use strict';

// A brief describes one business priority at the date of the reporting snapshot.
function executiveSnapshotDate(value, includeYear = true) {
  if (!value) return '';
  // A calendar day supplied by a team is independent of the visitor's timezone.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    return date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: includeYear ? 'numeric' : undefined});
  }
  return String(value);
}

function executiveTrend(priority) {
  const values = priority.series;
  const left = 54, right = 432, top = 18, bottom = 134;
  const ceiling = Math.max(1, priority.target, priority.baseline, ...values);
  const magnitude = 10 ** Math.floor(Math.log10(ceiling));
  const minimumValue = Math.min(priority.target, priority.baseline, ...values);
  const closeRange = minimumValue > ceiling / 2 && minimumValue < ceiling;
  // For a narrow range, label the shortened axis and keep percentages within their domain.
  const step = closeRange ? 10 ** Math.floor(Math.log10(ceiling - minimumValue)) : magnitude;
  const min = closeRange ? Math.floor(minimumValue / step) * step : 0;
  const gridCeiling = Math.ceil(ceiling / step) * step;
  const max = priority.unitFormat === 'percentage' ? Math.min(100, gridCeiling) : gridCeiling;
  const y = value => bottom - (value - min) / (max - min) * (bottom - top);
  const x = index => left + index / Math.max(1, values.length - 1) * (right - left);
  const points = values.map((value, index) => [x(index), y(value)]);
  const path = points.map(([px, py], i) => (i === 0 ? 'M' : 'L') + px.toFixed(2) + ' ' + py.toFixed(2)).join(' ');
  const last = points.at(-1);
  const gradientId = 'exec-trend-' + priority.id;
  const compact = priority.value >= 1000000;
  const chartUnit = priority.unitFormat === 'count' ? priority.unit : priority.unitFormat === 'currency' ? 'USD per month' : '';
  const chartDescription = values.map((value, i) => priority.labels[i] + ' ' + projectMeasurementText(priority, value)).join(', ');
  const ticks = [min, (min + max) / 2, max];
  const labelIndexes = [...new Set([0, Math.floor((values.length - 1) / 2), values.length - 1])];
  return `<figure class="ex-chart">
    <figcaption class="ex-chart-head">
      <span class="ex-kicker">${esc(priority.metric)}</span>
      <dl class="ex-chart-pair">
        <div><dt class="ex-chart-measured">Measured</dt><dd>${esc(executiveMetricNumber(priority,priority.value,compact))}</dd></div>
        <div><dt class="ex-chart-goal">Target</dt><dd>${esc(executiveMetricNumber(priority,priority.target,compact))}</dd></div>
      </dl>
      <span class="ex-chart-period">${chartUnit ? esc(chartUnit) + ' · ' : ''}${esc(priority.period)}</span>
    </figcaption>
    <svg class="ex-chart-plot" viewBox="0 0 450 161" role="img" aria-labelledby="ex-trend-title ex-trend-desc">
      <title id="ex-trend-title">${esc(priority.metric)} by reporting date</title>
      <desc id="ex-trend-desc">${esc(chartDescription)}. ${esc(priority.goalLabel || 'Target')}: ${esc(projectMeasurementText(priority, priority.target))}.</desc>
      <defs><linearGradient id="${esc(gradientId)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4589ff" stop-opacity=".33"/><stop offset="100%" stop-color="#4589ff" stop-opacity=".015"/></linearGradient></defs>
      ${ticks.map(value => `<line class="ex-chart-grid" x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/><text class="ex-chart-axis" x="${left - 7}" y="${y(value) + 4}" text-anchor="end">${esc(executiveMetricNumber(priority, value, true))}</text>`).join('')}
      ${last ? `<path class="ex-chart-area" d="${path} L${last[0]} ${bottom} L${left} ${bottom} Z" fill="url(#${esc(gradientId)})"/>` : ''}
      <line class="ex-chart-target" x1="${left}" x2="${right}" y1="${y(priority.target)}" y2="${y(priority.target)}" stroke-dasharray="5 5"/>
      <path class="ex-chart-line" d="${path}" fill="none"/>
      ${points.map(([px,py],i) => `<circle class="ex-chart-dot" cx="${px}" cy="${py}" r="${i === values.length - 1 ? '4.7' : '2.5'}"><title>${esc(priority.labels[i])} · ${esc(projectMeasurementText(priority,values[i]))}</title></circle>`).join('')}
      ${labelIndexes.filter(i => i >= 0).map(i => `<text class="ex-chart-axis" x="${x(i)}" y="155" text-anchor="${i === 0 ? 'start' : i === values.length - 1 ? 'end' : 'middle'}">${esc(priority.labels[i])}</text>`).join('')}
    </svg>
  </figure>`;
}

function executivePriorityReadout(priority) {
  const checkin = projectLatestMeasurement(priority);
  const value = checkin?.measurement.value ?? priority.value;
  let status = priority.status;
  if (checkin) {
    const met = priority.targetDirection === 'higher' ? value >= priority.target : value <= priority.target;
    status = met ? 'Target met' : 'Team check-in';
  }
  return projectMeasurementText(priority, value, value >= 1000000) + ' · ' + status;
}

function executiveProjectButton(priority, style, startLabel = 'Start project') {
  const latest = executiveDirections(priority.id)[0];
  const room = executiveProjectState(priority, latest)?.room || state.rooms.find(item => item.priorityId === priority.id);
  if (room) return button('Open project room','exec-room',style,room.id,'layers');
  if (latest?.status === 'Open') return button(esc(startLabel),'exec-start-project',style,latest.id,'play');
  return button(esc(startLabel),'exec-direct',style,priority.id,'play');
}

function executiveProjectStatus(project) {
  if (project.complete) return 'Project complete';
  return project.next?.status === 'Blocked' ? 'Project blocked' : 'Project underway';
}

function executiveReportCount(project) {
  const total = project.tasks.length;
  return project.reports.length + ' of ' + total + (total === 1 ? ' report' : ' reports');
}

function executiveReportTime(at) {
  if (!Number.isFinite(at) || at <= 0) return '';
  const stamp = new Date(at);
  return `<time datetime="${stamp.toISOString()}">${esc(stamp.toLocaleString(undefined, {month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'}))}</time>`;
}

function executiveSelector(selected) {
  return strategyField(selected.id);
}

function executiveProjectState(priority, direction) {
  if (!direction?.id || direction.priorityId !== priority.id) return null;
  const rooms = state.rooms.filter(item => item.priorityId === priority.id);
  const linked = rooms.find(item => item.id === direction.roomId);
  const room = linked?.tasks.some(task => task.directionId === direction.id) ? linked :
    rooms.find(item => item.tasks.some(task => task.directionId === direction.id)) || linked;
  if (!room) return null;
  const tasks = room.tasks.filter(task => task.directionId === direction.id);
  const byTask = projectReportsByTask(room, direction.id, tasks);
  const reports = Array.from(byTask.values()).sort((a, b) => (a.at || 0) - (b.at || 0));
  const blocked = tasks.find(task => task.status === 'Blocked');
  const active = tasks.find(task => task.status === 'Working' || task.status === 'Peer review');
  const planned = tasks.find(task => task.status === 'Planned');
  const complete = tasks.length > 0 && tasks.every(task => task.status === 'Done');
  return {room, tasks, reports, complete, lastReport:reports.at(-1), next: active || blocked || planned};
}

function executiveProjectFinding(priority, reports) {
  if (!reports.length) return '';
  // Use the primary record from each specialist who has actually reported.
  const reviewed = new Set(reports.map(report => report.sourceIds?.[0]));
  const finding = priority.syntheses?.find(item => item.sources.length && item.sources.every(source => reviewed.has(source)));
  if (finding) return finding.text;
  const latest = reports.at(-1);
  return latest.interpretation || latest.observation;
}

function executiveReportLinks(reports) {
  return reports.map(report => button(esc(W(report.owner)?.name || 'Worker') + '’s report', 'project-report-open', 'quiet ex-link', report.id, 'file')).join('');
}

function executiveContributions(priority, project) {
  return `<section class="ex-section ex-teams-section" aria-labelledby="ex-team-heading">
    <div class="ex-section-head"><h2 id="ex-team-heading">Team findings</h2><span>${priority.teams.length} specialties</span></div>
    <div class="ex-teams">
      ${priority.teams.map(team => {
        const worker = W(team.worker);
        const report = project?.reports.find(item => item.owner === team.worker);
        const copy = report?.observation || team.contribution;
        return `<button type="button" class="ex-team" data-action="${report ? 'project-report-open' : 'exec-team'}" data-id="${esc(report?.id || team.worker)}" aria-label="Read ${esc(team.name)} ${report ? 'project report' : 'team brief'}">
          <span class="ex-team-icon">${icon(worker?.icon || 'workers',20)}</span>
          <span class="ex-team-identity"><strong>${esc(team.name)}</strong><small>${esc(worker?.name || 'Team brief')}</small></span>
          <span class="ex-team-contribution">${esc(executiveExcerpt(copy, 210))}</span>
          <span class="ex-team-link">${report ? 'Read report' : 'View brief'}</span>
        </button>`;
      }).join('')}
    </div>
  </section>`;
}

function executiveExcerpt(text, limit) {
  const words = String(text || '').trim();
  if (words.length <= limit) return words;
  const firstPart = words.slice(0, limit);
  const lastSpace = firstPart.lastIndexOf(' ');
  return (lastSpace > limit * .65 ? firstPart.slice(0, lastSpace) : firstPart) + '…';
}

function executiveProjectBrief(priority, direction, project) {
  const {room, reports, next, complete} = project;
  const deliverable = projectDeliverable(priority, direction, project);
  const status = executiveProjectStatus(project);
  const title = deliverable?.title || priority.deliverable.title;
  const header = `<header class="ex-project-header"><span class="ex-project-status">${icon(complete ? 'check' : 'layers',16)} ${esc(status)}</span><span class="ex-report-total">${executiveReportCount(project)} filed</span></header>`;
  const recorded = deliverable?.choice;
  const hasOutput = complete && deliverable && reports.length > 0;
  if (hasOutput) {
    return `<section class="ex-project-brief" aria-labelledby="ex-project-heading">
      ${header}
      <div class="ex-project-layout">
        <div class="ex-project-finding">
          <span class="ex-kicker">${deliverable.fullEvidence ? 'Project deliverable' : 'Partial findings'}</span>
          <h2 id="ex-project-heading">${esc(title)}</h2>
          <p>${esc(deliverable.finding)}</p>
          <div class="ex-result-recommendation"><h3>Team recommendation</h3><p>${esc(deliverable.recommendation)}</p></div>
        </div>
        <div class="ex-project-handoff">
          <span class="ex-kicker">${recorded ? 'Decision recorded' : 'Who acts next'}</span>
          <strong>${esc(recorded?.label || deliverable.owner)}</strong>
          ${recorded ? `<small>${esc(recorded.owner || deliverable.owner)} · ${executiveReportTime(recorded.at)}</small>` : ''}
          <p>${esc(recorded?.nextStep || deliverable.nextStep)}</p>
        </div>
      </div>
      <div class="ex-project-actions">${projectDeliverableActions(priority,direction,project)}
        ${button('Open project room','room-open','quiet',room.id,'layers')}</div>
    </section>`;
  }

  const blocked = next?.status === 'Blocked';
  const actor = next?.status === 'Peer review' ? next.reviewer : next?.owner;
  const statusNote = complete ? 'The work is marked complete, but the team has no saved findings for this assignment.' :
    reports.length ? executiveProjectFinding(priority, reports) : priority.deliverable.purpose;
  return `<section class="ex-project-brief" aria-labelledby="ex-project-heading">
    ${header}
    <div class="ex-project-layout">
      <div class="ex-project-finding">
        <span class="ex-kicker">Expected deliverable</span><h2 id="ex-project-heading">${esc(title)}</h2>
        <p>${esc(statusNote)}</p>
        ${reports.length ? `<div class="ex-report-links">${executiveReportLinks(reports)}</div>` : ''}
      </div>
      <div class="ex-project-handoff">
        <span class="ex-kicker">${blocked ? 'Needs attention' : complete ? 'Next step' : 'Current assignment'}</span>
        ${actor ? `<strong>${esc(W(actor)?.name || 'Assigned worker')}</strong>` : ''}
        <p>${esc(next?.blockedReason || next?.title || 'Request a review of the source records to prepare the deliverable.')}</p>
      </div>
    </div>
    <div class="ex-project-actions">${complete ? projectDeliverableActions(priority,direction,project) : ''}
      ${button('Open project room','room-open',complete ? 'secondary' : 'primary',room.id,'layers')}
      ${button('Ask a question','exec-question','quiet','','message')}</div>
  </section>`;
}

function executiveDecision(priority, hasDirection) {
  const date = executiveSnapshotDate(priority.decisionBy, false);
  return `<section class="ex-hero ex-decision-brief" aria-labelledby="ex-finding-heading">
    <div class="ex-story">
      <div class="ex-decision-meta"><span class="ex-kicker">Leadership decision</span>
        <time datetime="${esc(priority.decisionBy)}">Due ${esc(date)}</time></div>
      <h2 id="ex-finding-heading">${esc(priority.decision)}</h2>
      <p>${esc(priority.decisionFinding)} ${esc(priority.decisionRationale)}</p>
      <div class="ex-recommendation"><h3>Recommendation</h3><p>${esc(priority.recommendation)}</p></div>
    </div>
    ${executiveTrend(priority)}
    <div class="ex-brief-actions">
      ${!hasDirection ? `<div class="ex-expected-output"><span>What the team will deliver</span><strong>${esc(priority.deliverable.title)}</strong></div>` : ''}
      ${hasDirection ? '' : executiveProjectButton(priority,'primary',priority.projectAction)}
      ${button('Review evidence','exec-evidence','ex-link','','file')}
      ${hasDirection ? '' : button('Ask a question','exec-question','ex-link','','message')}
    </div>
  </section>`;
}

function executiveDirectionSummary(priority, latest) {
  const closed = latest.status === 'Closed';
  const recipients = latest.teams.map(workerId => priority.teams.find(team => team.worker === workerId)?.name || W(workerId)?.name || workerId);
  const updatedAt = latest.updates?.[0]?.at;
  const closedDate = updatedAt ? new Date(updatedAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}) : '';
  const timing = closed ? ('Closed ' + closedDate).trim() : 'Next review ' + executiveSnapshotDate(latest.due);
  return `<section class="ex-next" aria-labelledby="ex-next-heading">
    <span class="ex-next-icon">${icon(closed ? 'check' : 'layers',23)}</span>
    <div class="ex-next-copy"><span class="ex-kicker">${closed ? 'Follow-up completed' : 'Direction in effect'}</span>
      <h2 id="ex-next-heading">${esc(executiveExcerpt(latest.text, 145))}</h2>
      <p>${esc(recipients.join(' · ') + ' · ' + timing)}
      ${latest.followup ? `<br><strong>Latest check-in</strong> · ${esc(executiveExcerpt(latest.followup, 220))}` : ''}</p></div>
    <div class="ex-actions">${executiveProjectButton(priority,'primary')}${button('Ask a question','exec-question','quiet','','message')}</div>
  </section>`;
}

function executivePreviousResult(priority, earlier) {
  for (const direction of earlier) {
    const result = executiveProjectState(priority, direction);
    if (!result?.complete || !result.reports.length) continue;
    return `<details class="ex-previous-result ex-snapshot-history">
      <summary>Previous project findings · ${executiveReportCount(result)}</summary>
      <p>${esc(direction.text)}</p><p>${esc(executiveProjectFinding(priority, result.reports))}</p>
      ${button('View project deliverable','project-deliverable-open','quiet',direction.id,'file')}
      <div class="ex-report-links">${executiveReportLinks(result.reports)}</div>
    </details>`;
  }
  return '';
}

function executiveFollowups(directions) {
  if (!directions.length) return '';
  const previous = directions.slice(1, 3);
  return `<section class="ex-section ex-followup" aria-labelledby="ex-followup-heading">
    <div class="ex-section-head"><h2 id="ex-followup-heading">Leadership follow-up</h2>
      <div class="actions">${button('View history','exec-directions','quiet')}${directions[0].status === 'Open' ? button('Add outcome update','exec-update','secondary',directions[0].id) : ''}${button('Request follow-up work','exec-direct','quiet','','pen')}</div></div>
    ${previous.length ? `<div class="ex-direction-list">${previous.map(item =>
      `<button type="button" class="ex-direction-row" data-action="exec-log-item" data-id="${esc(item.id)}">
        <span class="ex-direction-meta"><span class="ex-direction-status">${esc(item.status)}</span> · Review ${esc(executiveSnapshotDate(item.due))}</span>
        <strong>${esc(executiveExcerpt(item.text, 145))}</strong>
        <span class="ex-direction-teams">${esc(item.teams.map(workerId => W(workerId)?.name || workerId).join(' · '))}</span>
        ${item.followup ? `<span class="ex-direction-note">${esc(executiveExcerpt(item.followup, 160))}</span>` : ''}
      </button>`).join('')}</div>` : ''}
  </section>`;
}

function executiveViewSwitch(mode) {
  const views = [
    {mode: 'brief', label: 'Executive brief', action: 'exec-brief'},
    {mode: 'operations', label: 'Workforce operations', action: 'exec-operations'}
  ];
  return `<nav class="ex-views" aria-label="Overview views">${views.map(view =>
    view.mode === mode
      ? `<span aria-current="page">${view.label}</span>`
      : `<button type="button" data-action="${view.action}">${view.label}</button>`
  ).join('')}</nav>`;
}

let strategyLens = 'situation';
let strategyWorkerFocusId = '';

function strategyFocusedWorker(priority, signal) {
  const current = signal.project?.next;
  const owner = current?.status === 'Peer review' ? current.reviewer : current?.owner;
  return [strategyWorkerFocusId, owner, signal.reports.at(-1)?.owner, priority.teams[0]?.worker]
    .find(id => priority.teams.some(team => team.worker === id)) || '';
}

function strategyCompact() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1010px)').matches;
}

function strategyReadingAction(action, id, trigger) {
  if (action === 'strategy-map-return') {
    const field = document.querySelector('.strategy-field');
    field?.scrollIntoView({block:'start'});
    field?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    return true;
  }
  if (!['strategy-lens','strategy-worker-focus'].includes(action)) return false;
  const priority = executivePriority();
  if (action === 'strategy-worker-focus') {
    if (!priority.teams.some(team => team.worker === id)) return true;
    strategyLens = 'workers';
    strategyWorkerFocusId = id;
  } else {
    if (!['situation','workers','evidence'].includes(id)) return true;
    strategyLens = id;
  }
  const theater = document.querySelector('.sw-theater');
  if (theater) {
    theater.innerHTML = executiveSelector(priority) + strategyReading(priority, strategySignal(priority));
    const field = theater.querySelector('.strategy-field');
    if (action === 'strategy-worker-focus' && strategyCompact()) {
      theater.querySelector('#strategy-reading')?.focus();
    } else if (action === 'strategy-lens' && (trigger?.closest('.strategy-field') || (strategyCompact() && id === 'workers'))) {
      field?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      if (strategyCompact()) field?.scrollIntoView({block:'start'});
    } else {
      const selector = action === 'strategy-worker-focus' ? '[data-action="strategy-worker-focus"]' : '#strategy-reading [data-action="strategy-lens"]';
      [...theater.querySelectorAll(selector)].find(control => control.dataset.id === id)?.focus({preventScroll:true});
    }
  }
  return true;
}

function strategyWorkersView(priority, signal) {
  const id = strategyFocusedWorker(priority, signal);
  const team = priority.teams.find(item => item.worker === id);
  if (!team) return '';
  const {worker, phase, report, task, review, detail:workDetail} = strategyFieldWorker(priority, signal, team);
  const note = strategyNotes(priority.id).find(item => !item.to || item.to === id);
  const name = worker?.name || team.name;
  const active = Boolean(review || (task && task.status !== 'Done'));
  const topic = active ? 'Current assignment' : report ? 'Filed finding' : 'Contribution to this brief';
  const detail = active ? workDetail : report?.observation || team.contribution;
  const constraint = active ? task?.blockedReason : report?.limitation;
  const evidence = report ? button('Read ' + esc(name) + '’s report','project-report-open','quiet sw-record',report.id,'file') :
    button('View source record','exec-evidence','quiet sw-record',team.evidence,'file');
  return `<div class="sw-person-brief" data-worker="${esc(id)}" aria-live="polite">
    <div class="sw-person-heading"><span class="sw-avatar">${icon(worker?.icon || 'workers',19)}</span>
      <div><h3>${esc(name)}</h3><span>${esc(team.name)} · ${esc(phase)}</span></div></div>
    <div class="sw-person-point"><strong>${esc(topic)}</strong><p>${esc(detail)}</p></div>
    ${constraint && constraint !== detail ? `<div class="sw-person-point"><strong>${active ? 'Needs attention' : 'Still unverified'}</strong><p>${esc(constraint)}</p></div>` : ''}
    ${note ? `<details class="sw-shared"><summary>Context from leadership</summary><p>${esc(note.text)}</p></details>` : ''}
    ${evidence}
    ${worker && worker.status !== 'Retired' ? `<div class="sw-reading-actions">${button('Ask ' + esc(name),'strategy-ask-worker','primary',id,'message')}${button('Share context','strategy-share-worker','secondary',id)}</div>` : ''}
  </div>`;
}

function strategyRecordsView(priority, signal) {
  const measurement = signal.measurement;
  return `<div class="sw-records">
    ${measurement ? `<p class="sw-record-heading">Latest measured outcome</p>${button(esc(measurement.measurement.source) + ' · ' + esc(projectMeasurementText(priority, measurement.measurement.value)), 'exec-log-item','quiet sw-record',measurement.recordId,'file')}` : ''}
    ${signal.reports.length ? `<p class="sw-record-heading">Filed by this team</p>${signal.reports.map(report =>
      button(esc(report.title), 'project-report-open', 'quiet sw-record', report.id, 'file')).join('')}` : ''}
    <p class="sw-record-heading">Industry source records</p>
    ${priority.evidence.map(record => button(esc(record.title),'exec-evidence','quiet sw-record',record.id,'file')).join('')}
  </div>`;
}

function strategyReading(priority, signal) {
  const {direction, project, deliverable} = signal;
  const choice = deliverable?.choice;
  const note = strategyNotes(priority.id)[0];
  let consequenceLabel = deliverable || !direction ? 'Team recommendation' : 'Why it matters';
  if (signal.measurement) consequenceLabel = 'Measured outcome';
  const consequence = !direction && !signal.measurement ? priority.recommendation : signal.consequence;
  const action = deliverable ? projectDeliverableActions(priority,direction,project) :
    executiveProjectButton(priority, 'primary', priority.projectAction);
  const currentWorker = project?.next && (project.next.status === 'Peer review' ? project.next.reviewer : project.next.owner);
  const ownerLabel = currentWorker && !project.complete ? 'Working now' : choice ? 'Next owner' : 'Decision owner';
  const current = currentWorker && project.next.status !== 'Blocked' && !project.complete;
  const showBlocked = signal.tone === 'blocked' && !project?.complete;
  const body = strategyLens === 'workers' ? strategyWorkersView(priority, signal) :
    strategyLens === 'evidence' ? strategyRecordsView(priority, signal) :
    `<div class="sw-situation" aria-live="polite">
      <span class="sw-context-label">${esc(signal.basis)}</span><h3>${esc(signal.headline)}</h3>
      <p>${esc(signal.change)}</p>
      <div class="sw-consequence"><strong>${consequenceLabel}</strong><p>${esc(consequence)}</p></div>
      <div class="sw-owner"><span>${showBlocked ? 'Needs help' : ownerLabel}</span> ${currentWorker && (current || showBlocked) ?
        button(esc(signal.owner), 'strategy-ask-worker','quiet',currentWorker,'workers') : `<strong>${esc(signal.owner)}</strong>`}</div>
      ${choice || signal.tone === 'blocked' ? `<p class="sw-next"><strong>Next step</strong> · ${esc(signal.nextStep)}</p>` : ''}
      ${note ? `<details class="sw-shared" data-section="focus-context"><summary>Your latest context · ${esc(note.to ? W(note.to)?.name || 'Team member' : 'Whole team')}</summary><p>${esc(note.text)}</p></details>` : ''}
      <div class="sw-reading-actions">${action}</div>
    </div>`;
  return `<section id="strategy-reading" tabindex="-1" class="sw-reading" data-tone="${esc(signal.tone)}" aria-label="Focus on ${esc(priority.shortName)}">
    <header><div><button class="sw-back-map" data-action="strategy-map-return" type="button">Back to work map</button><span class="sw-context-label">In focus</span><h2>${esc(priority.shortName)}</h2></div>
      <span class="sw-phase">${esc(signal.phase)}</span></header>
    <div class="sw-lenses" role="group" aria-label="Explore this priority">${[['situation','Situation'],['workers','Workers'],['evidence','Evidence']].map(([id,label]) =>
      `<button type="button" data-action="strategy-lens" data-id="${id}" aria-pressed="${id === strategyLens}">${label}</button>`).join('')}</div>
    ${body}
    ${strategyLens !== 'workers' ? `<button type="button" class="sw-talk" data-action="strategy-focus">${icon('message',17)}Work with this team</button>` : ''}
  </section>`;
}

function strategyAttention() {
  const portfolio = EXEC_PRIORITIES.map(priority => ({priority, signal:strategySignal(priority)}));
  const groups = [
    ['blocked', 'Needs your attention'], ['decision','Ready for your decision'],
    ['working', 'Work underway'], ['recorded','Leadership decision or outcome recorded']
  ];
  const clauses = groups.map(([tone,label]) => {
    const matched = portfolio.filter(({signal}) => signal.tone === tone);
    return matched.length ? `<span><strong>${label}</strong> · ${matched.map(({priority}) =>
      `<button type="button" data-action="exec-select" data-id="${esc(priority.id)}">${esc(priority.shortName)}</button>`).join(', ')}</span>` : '';
  }).filter(Boolean);
  if (clauses.length) return clauses.join('<span class="sw-divider" aria-hidden="true"></span>');
  return '<span>Three decisions are in view: capacity for a live final, the next credit update for lenders, and the timing of a payments software release.</span>';
}

function executiveOverview() {
  const priority = executivePriority();
  const signal = strategySignal(priority);
  const {project, direction:latest} = signal;
  const directions = executiveDirections(priority.id);
  const reportingDate = executiveSnapshotDate(priority.asOf);
  const outcome = projectOutcomeView(priority);
  const latestCheckIn = latest?.updates?.[0];
  const filedAt = project?.lastReport?.at;
  const decidedAt = latest?.leadershipDecision?.at;
  let dateline = 'Industry scenarios · ' + esc(reportingDate || priority.period);
  if (decidedAt && decidedAt >= (filedAt || 0) && decidedAt >= (latestCheckIn?.at || 0)) {
    dateline = 'Leadership decision recorded · ' + executiveReportTime(decidedAt);
  } else if (latestCheckIn?.at && (!filedAt || latestCheckIn.at >= filedAt)) {
    dateline = 'Latest outcome update · ' + executiveReportTime(latestCheckIn.at);
  } else if (filedAt) {
    dateline = 'Latest worker report · ' + executiveReportTime(filedAt);
  } else if (latest?.created) {
    dateline = 'Assignment recorded · ' + executiveReportTime(latest.created);
  }
  return `<div class="ex-home sw-workspace" data-workspace-brief="${esc(priority.id)}">
    <header class="ex-pagehead sw-header"><div class="ex-heading"><h1>Executive brief</h1></div>${executiveViewSwitch('brief')}</header>
    <section class="sw-attention" aria-label="Across your workforce">
      <div class="sw-attention-copy"><strong class="sw-context-label">Across your workforce</strong><div>${strategyAttention()}</div></div>
      <div class="sw-portfolio-tools">${strategyOpsControl()}${strategyCatchupControl()}</div>
    </section>
    <div class="sw-theater">${executiveSelector(priority)}${strategyReading(priority,signal)}</div>
    ${strategyExchange(priority)}
    <div class="sw-references">
      <details class="sw-disclosure" data-section="brief"><summary><span>Decision brief and project record</span><small>${esc(priority.shortName)}</small></summary>
        <div class="sw-dossier"><p class="ex-dateline">${dateline}</p>
          ${outcome}
          ${project ? executiveProjectBrief(priority, latest, project) : latest ? executiveDirectionSummary(priority, latest) : ''}
          ${project ? `<details class="ex-snapshot-history ex-assignment" data-section="assignment"><summary>Project assignment${latest.followup ? ' and latest update' : ''}</summary>
            <p>${esc(latest.text)}</p>
            <small>${esc(latest.teams.map(id => W(id)?.name || id).join(' · '))} · Review ${esc(executiveSnapshotDate(latest.due))}</small>
            ${latest.followup ? `<p><strong>Latest outcome update</strong> · ${esc(latest.followup)}</p>` : ''}
          </details>` : ''}
          ${latest || outcome ? `<details class="ex-snapshot-history" data-section="baseline"><summary>Original business brief · ${esc(reportingDate)}</summary>${executiveDecision(priority, true)}</details>` : executiveDecision(priority, false)}
          ${executivePreviousResult(priority,directions.slice(1))}
          ${executiveContributions(priority,project)}
          ${executiveFollowups(directions)}
        </div>
      </details>
    </div>
  </div>`;
}
