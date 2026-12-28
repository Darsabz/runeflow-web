'use strict';

// A review remembers the specific records on screen. Backdated evidence and work
// arriving while the briefing is open remain visible at the next review.
function strategyAssignmentChanges(priority, direction, previous) {
  const project = executiveProjectState(priority, direction);
  const reports = project?.reports || [];
  const updates = direction.updates || [];
  const decision = direction.leadershipDecision;
  const blocked = project?.next?.status === 'Blocked' ? project.next : null;
  const checkpoint = {
    reports: reports.map(item => item.id),
    updates: updates.map(item => item.id),
    decision: decision ? [decision.optionId, decision.at, direction.decisionHistory?.length || 0].join('/') : '',
    blocked: blocked ? [blocked.id, blocked.attempt, blocked.blockedReason].join('/') : '',
    complete: Boolean(project?.complete)
  };
  const seenReports = new Set(previous?.reports || []);
  const seenUpdates = new Set(previous?.updates || []);
  const newReports = reports.filter(item => !seenReports.has(item.id));
  const newUpdates = updates.filter(item => !seenUpdates.has(item.id));
  const counts = {
    assignments: previous ? 0 : 1,
    reports: newReports.length,
    outcomes: newUpdates.length,
    decisions: Number(Boolean(decision && checkpoint.decision !== previous?.decision)),
    completions: Number(checkpoint.complete && !previous?.complete),
    blockers: Number(Boolean(blocked && checkpoint.blocked !== previous?.blocked)),
    resolved: Number(Boolean(previous?.blocked && !blocked))
  };
  if (!Object.values(counts).some(Boolean)) return {checkpoint};

  let headline, detail, importance;
  const lastReport = newReports.at(-1);
  if (counts.blockers) {
    headline = (W(blocked.owner)?.name || 'An assigned worker') + ' is blocked';
    detail = blocked.blockedReason || 'The project room identifies the task that needs attention.';
    importance = 5;
  } else if (counts.decisions) {
    headline = decision.label;
    detail = decision.owner + ' owns the next step. ' + decision.nextStep;
    importance = 5;
  } else if (newUpdates.length) {
    const update = newUpdates[0];
    const measure = update.measurement;
    headline = measure ? priority.metric + ' measured at ' + projectMeasurementText(priority, measure.value, true) : 'Leadership recorded an outcome update';
    detail = measure ? execDayLabel(measure.day) + ' · ' + measure.source + '. ' + update.text : update.text;
    importance = 4;
  } else if (counts.completions) {
    const output = projectDeliverable(priority, direction, project);
    headline = output?.title || 'The assigned work is complete';
    detail = output?.recommendation || 'Open the assignment to inspect the recorded result.';
    importance = 4;
  } else if (lastReport) {
    headline = newReports.length === 1 ? (W(lastReport.owner)?.name || 'A specialist') + ' filed a finding' : newReports.length + ' specialists filed findings';
    detail = executiveProjectFinding(priority, newReports);
    importance = 3;
  } else if (counts.resolved) {
    headline = 'The project’s blocking condition cleared';
    detail = project?.next?.title ? 'The next assignment is “' + project.next.title + '”.' : 'Open the project to see its current handoff.';
    importance = 2;
  } else {
    headline = project ? 'The team received a new assignment' : 'Leadership recorded a direction';
    detail = direction.text;
    importance = 1;
  }
  const group = {
    counts, headline, detail, importance, assignment: direction.text, directionId: direction.id,
    reportId: lastReport?.id || '',
    memoId: (counts.decisions || counts.completions) && project?.complete && project.reports.length ? direction.id : '',
    at: Math.max(direction.created || 0, decision?.at || 0,
      newUpdates.reduce((latest,item) => Math.max(latest,item.at || 0), 0), lastReport?.at || 0)
  };
  return {checkpoint, group};
}

function strategyCatchupSnapshot() {
  const previous = state.executive?.strategyReview;
  const checkpoint = {directions:{}, notes:{}};
  const items = [];
  for (const priority of EXEC_PRIORITIES) {
    const groups = [];
    for (const direction of executiveDirections(priority.id)) {
      const change = strategyAssignmentChanges(priority, direction, previous?.directions?.[direction.id]);
      checkpoint.directions[direction.id] = change.checkpoint;
      if (change.group) groups.push(change.group);
    }
    const notes = strategyNotes(priority.id);
    const seenNotes = new Set(previous?.notes?.[priority.id] || []);
    const newNotes = notes.filter(item => !seenNotes.has(item.id));
    checkpoint.notes[priority.id] = notes.map(item => item.id);
    if (newNotes.length) {
      const note = newNotes[0];
      const recipient = note.to ? W(note.to)?.name || 'a specialist' : 'the team';
      groups.push({
        counts:{notes:newNotes.length}, headline:'Leadership shared context with ' + recipient,
        detail:note.text, at:note.at || 0, importance:2
      });
    }
    if (!groups.length) continue;
    groups.sort((a,b) => b.importance - a.importance || b.at - a.at);
    const {headline, detail, importance} = groups[0];
    items.push({priorityId:priority.id, headline, detail, importance, groups});
  }
  items.sort((a,b) => b.importance - a.importance || b.groups[0].at - a.groups[0].at);
  return {reviewedAt:previous?.at || 0, items, checkpoint};
}

function strategyCatchupControl() {
  const count = strategyCatchupSnapshot().items.length;
  const label = count ? 'Catch up · ' + count + (count === 1 ? ' priority' : ' priorities') : 'Catch up';
  return button(label, 'strategy-catchup-open', 'secondary', '', 'activity');
}

function strategyChangeCounts(counts) {
  const labels = {
    assignments:['assignment','assignments'], reports:['report','reports'], outcomes:['outcome update','outcome updates'],
    decisions:['decision','decisions'], completions:['completed review','completed reviews'], blockers:['blocker','blockers'],
    resolved:['blocker cleared','blockers cleared'], notes:['context note','context notes']
  };
  return Object.entries(counts).filter(([,count]) => count).map(([kind,count]) => count + ' ' + labels[kind][count === 1 ? 0 : 1]).join(' · ');
}

function strategyChangeGroup(group, primary, showAssignment) {
  const action = group.memoId ? button('Read project findings','project-deliverable-open','quiet ex-link',group.memoId,'file') :
    group.reportId ? button('Read specialist report','project-report-open','quiet ex-link',group.reportId,'file') :
    group.directionId ? button('View assignment','exec-log-item','quiet ex-link',group.directionId) : '';
  return `<div class="strategy-review-group"><small>${esc(strategyChangeCounts(group.counts))}</small>
    <${primary ? 'h4' : 'strong'}>${esc(group.headline)}</${primary ? 'h4' : 'strong'}>
    <p>${esc(executiveExcerpt(group.detail, 380))}</p>
    ${showAssignment && group.assignment && group.assignment !== group.detail ? `<p class="ex-note">Assignment · ${esc(executiveExcerpt(group.assignment, 100))}</p>` : ''}${action}</div>`;
}

function strategyOpenCatchup() {
  const {items, checkpoint, reviewedAt} = strategyCatchupSnapshot();
  const starting = !reviewedAt;
  const intro = starting ? (items.length ? 'This first review covers the project work and context already saved in your workspace.' :
    'These are the starting business questions. New assignments, worker findings and decisions will appear here as work happens.') :
    'Changes since your review on ' + date(reviewedAt) + '.';
  const rows = items.map(item => `<article class="ex-source strategy-review-row">
    <h3>${esc(executivePriority(item.priorityId).shortName)}</h3>
    ${strategyChangeGroup(item.groups[0], true, item.groups.length > 1)}
    ${item.groups.length > 1 ? `<details><summary>Other changes in this priority</summary>
      ${item.groups.slice(1).map(group => strategyChangeGroup(group, false, true)).join('')}</details>` : ''}
    ${button('Focus this priority','strategy-catchup-focus','secondary',item.priorityId)}
  </article>`).join('');
  const baseline = starting && !items.length ? EXEC_PRIORITIES.map(priority => `<article class="ex-source"><h3>${esc(priority.shortName)}</h3>
    <p>${esc(priority.decision)}</p>${button('Focus this priority','strategy-catchup-focus','quiet ex-link',priority.id)}</article>`).join('') : '';
  const quiet = !starting && !items.length ? '<p class="ex-answer">You’re up to date. The next substantive change will appear here.</p>' : '';
  executiveModal(starting ? 'Your portfolio briefing' : 'Since your last review', `<p class="ex-note">${esc(intro)}</p>
    ${rows || baseline || quiet}
    <div class="modal-actions">${button('Close','close-modal','secondary')}
      ${items.length || starting ? button('Mark as reviewed','strategy-catchup-review','primary') : ''}</div>`);
  modalContext = {kind:'strategy-catchup', checkpoint};
}

function strategyCatchupAction(action, id) {
  if (action === 'strategy-catchup-open') { strategyOpenCatchup(); return true; }
  if (action === 'strategy-catchup-review') {
    if (modalContext?.kind === 'strategy-catchup') {
      executiveState().strategyReview = {at:Date.now(), ...modalContext.checkpoint};
      persist();
      modalContext = null;
      closeModal();
      render();
      toast('Portfolio review saved.');
    }
    return true;
  }
  if (action === 'strategy-catchup-focus') {
    if (EXEC_PRIORITIES.some(item => item.id === id)) { closeModal(); executiveAction('exec-select', id); }
    return true;
  }
  return false;
}
