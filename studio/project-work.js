// Prefer an explicit task reference. Older records may only identify the assigned specialist.
function projectReportsByTask(room, directionId, tasks) {
  const reports = new Map();
  for (const report of room.reports || []) {
    if (report.directionId !== directionId) continue;
    let task;
    if (report.taskId) {
      task = tasks.find(item => item.id === report.taskId);
    } else {
      const matches = tasks.filter(item => item.owner === report.owner);
      if (matches.length === 1) task = matches[0];
    }
    if (!task || task.owner !== report.owner) continue;
    const prior = reports.get(task.id);
    if (prior?.taskId && !report.taskId) continue;
    if (prior && Boolean(prior.taskId) === Boolean(report.taskId) && (prior.at || 0) > (report.at || 0)) continue;
    reports.set(task.id, report);
  }
  return reports;
}

function repairStoredProjectReports(workspace) {
  for (const room of workspace.rooms) {
    const priority = room.priorityId && executivePriority(room.priorityId);
    if (!priority) continue;
    const directions = new Set(room.tasks.map(task => task.directionId).filter(Boolean));
    for (const id of directions) {
      const tasks = room.tasks.filter(task => task.directionId === id);
      const reports = projectReportsByTask(room, id, tasks);
      for (const task of tasks) {
        if (reports.has(task.id) || task.status !== 'Done' || !Number.isFinite(task.completed) || task.completed <= 0) continue;
        // Restore only what was actually recorded on this task when it ran.
        const plan = task.plan;
        if (!plan || !['title','method','observation','interpretation','limitation','nextStep'].every(field => typeof plan[field] === 'string' && plan[field].trim())) continue;
        if (!Array.isArray(plan.sourceIds) || !plan.sourceIds.length || !plan.sourceIds.every(sourceId => priority.evidence.some(source => source.id === sourceId))) continue;
        projectRecordReport(room, task, task.completed, 'restored-report-' + task.id);
      }
    }
  }
}

// A direction commissions one bounded set of evidence reviews in its objective's room.
function projectStart(priority, direction) {
  const members = [...new Set(direction.teams)];
  const existing = state.rooms.find(room => room.priorityId === priority.id);
  if (existing?.tasks.some(task => task.directionId === direction.id)) {
    direction.roomId = existing.id;
    return existing;
  }
  const now = Date.now();
  const plans = members.map(id => planForProject(priority, id));
  const room = existing || {
    id: uid(), priorityId: priority.id, name: `${priority.shortName} working group`,
    kind: 'Project room', objective: priority.title, context: priority.prospect,
    lead: members[0], members: [], color: 'blue', icon: 'layers',
    created: now, tasks: [], messages: [], reports: [], lessons: []
  };
  if (!existing) state.rooms.unshift(room);
  direction.roomId = room.id;
  room.members = [...new Set([...room.members, ...members])];
  if (!members.includes(room.lead)) room.lead = members[0];
  room.messages.push({id: uid(), author: 'user', text: direction.text, type: 'direction', directionId: direction.id, at: now});
  let previous = '';
  members.forEach((owner, index) => {
    // The next specialist reviews the handoff before taking up their own part.
    const reviewer = members[index + 1] || (index > 0 ? members[index - 1] : '');
    const plan = plans[index];
    const task = {
      id: uid(), directionId: direction.id, title: plan.title, description: plan.method,
      plan, owner, reviewer, dependsOn: previous, created: now, status: 'Planned', attempt: 0
    };
    room.tasks.push(task);
    previous = task.id;
  });
  projectTick(now);
  return room;
}

function projectTaskBlock(room, task) {
  const previous = room.tasks.find(item => item.id === task.dependsOn);
  if (previous && previous.status !== 'Done') return `Waiting for “${previous.title}”`;
  for (const id of [task.owner, task.reviewer].filter(Boolean)) {
    const worker = W(id);
    if (!worker || !room.members.includes(id)) return 'An assigned worker is no longer in this room.';
    if (worker.status !== 'Running') return `${worker.name} is ${worker.status.toLowerCase()}. Resume or deploy the worker to continue.`;
    const readinessIssue = readyBlock(worker);
    if (readinessIssue) return readinessIssue;
    if (state.runs.some(run => run.worker === id && ['Queued', 'In progress'].includes(run.status) && !task.runIds?.includes(run.id))) {
      return `${worker.name} is finishing another assignment.`;
    }
  }
  return '';
}

function projectBeginTask(room, task, now = Date.now()) {
  if (!['Planned', 'Blocked'].includes(task.status)) return 'This contribution has already started.';
  const reason = projectTaskBlock(room, task);
  if (reason) return reason;
  const direction = executiveDirections(room.priorityId).find(item => item.id === task.directionId);
  const upstream = room.tasks.find(item => item.id === task.dependsOn);
  task.contextSnapshot = captureProjectContext(room, task, now);
  task.snapshot = {
    objective: room.objective, context: room.context, directionText: direction?.text || '',
    knowledge: (task.contextSnapshot.lessons || []).filter(lesson => lesson.scope === 'room'),
    notes: room.messages.filter(m => m.type === 'note').slice(-8).map(m => m.text),
    dependency: upstream ? {
      id: upstream.id, title: upstream.title, owner: upstream.owner, output: upstream.plan.observation,
      limitation: upstream.plan.limitation, nextStep: upstream.plan.nextStep
    } : null
  };
  task.status = 'Working';
  task.started = now;
  task.attempt++;
  task.blockedReason = '';
  task.held = false;
  task.output = '';
  task.review = '';
  task.runIds = [];
  const addRun = (worker, title, status, duration) => {
    const id = uid();
    task.runIds.push(id);
    state.runs.unshift({id, worker, title, status, duration, at: now, cost: 0, source: 'Project room', room: room.id, sharedTask: task.id, result: ''});
  };
  addRun(task.owner, task.title, 'In progress', 3);
  if (task.reviewer) addRun(task.reviewer, `Review ${task.title}`, 'Queued', 2);
  room.messages.push({id: uid(), author: task.owner, text: upstream ? `I’ve received ${W(upstream.owner)?.name || 'the team'}’s report on “${upstream.title}”. My next contribution is “${task.title}”.` : `I’m taking up “${task.title}” using the direction and source records in this room.`, type: 'update', task: task.id, at: now});
  return '';
}

function projectOutput(room, task) {
  const {plan, snapshot} = task;
  const priority = executivePriority(room.priorityId);
  const sources = priority.evidence.filter(record => plan.sourceIds.includes(record.id)).map(record => `${record.title} (${record.date})`);
  const sections = [
    ['Objective', snapshot.objective], ['Leadership direction', snapshot.directionText],
    ['Approach', plan.method], ['Observation', plan.observation], ['Interpretation', plan.interpretation],
    ['Still to verify', plan.limitation], ['Next step', plan.nextStep], ['Sources', sources.join('\n')]
  ];
  if (snapshot.dependency) {
    const {title, output, limitation, nextStep} = snapshot.dependency;
    sections.push(['Handoff received', [title, output, limitation, nextStep].filter(Boolean).join('\n')]);
  }
  if (snapshot.knowledge.length) sections.push(['Project guidance received', snapshot.knowledge.map(lesson => lesson.text).join('\n')]);
  if (snapshot.notes.length) sections.push(['Room notes at the start', snapshot.notes.join('\n')]);
  return sections.map(([label, value]) => `${label}\n${value}`).join('\n\n');
}

function projectAdvanceTask(room, task, now) {
  const problem = projectTaskBlock(room, task);
  if (problem) {
    blockRoomTask(room, task, problem, now);
    return true;
  }
  const elapsed = now - task.started;
  let changed = false;
  if (task.status === 'Working' && elapsed >= 2800) {
    task.output = projectOutput(room, task);
    const run = state.runs.find(item => item.id === task.runIds[0]);
    if (run) Object.assign(run, {status: 'Completed', result: task.output});
    if (task.reviewer) {
      task.status = 'Peer review';
      const reviewRun = state.runs.find(item => item.id === task.runIds[1]);
      if (reviewRun) Object.assign(reviewRun, {status: 'In progress', at: task.started + 2800});
      room.messages.push({id: uid(), author: task.owner, text: `${W(task.reviewer).name}, the finding is ready for review. ${task.plan.observation}`, task: task.id, type: 'handoff', at: task.started + 2800});
    }
    changed = true;
  }
  if (elapsed < (task.reviewer ? 4800 : 2800)) return changed;
  task.completed = task.started + (task.reviewer ? 4800 : 2800);
  task.status = 'Done';
  if (task.reviewer) {
    task.review = `${W(task.reviewer).name} reviewed the finding against its cited records. The report carries forward this limit: ${task.plan.limitation}`;
    const run = state.runs.find(item => item.id === task.runIds[1]);
    if (run) Object.assign(run, {status: 'Completed', result: task.review});
  }
  projectRecordReport(room, task, task.completed);
  room.messages.push({id: uid(), author: task.reviewer || task.owner, text: `${task.reviewer ? 'Reviewed' : 'Filed'} “${task.title}”. ${task.plan.nextStep}`, task: task.id, type: 'report', at: task.completed});
  return true;
}

function projectTick(now = Date.now()) {
  let changed = false;
  for (const room of state.rooms) {
    if (!room.priorityId) continue;
    for (const task of room.tasks) {
      if (!task.directionId || task.status === 'Done' || task.held) continue;
      if (['Working', 'Peer review'].includes(task.status)) {
        if (projectAdvanceTask(room, task, now)) changed = true;
        continue;
      }
      if (task.dependsOn && room.tasks.find(item => item.id === task.dependsOn)?.status !== 'Done') continue;
      const problem = projectBeginTask(room, task, now);
      if (problem) {
        if (task.status === 'Blocked' && task.blockedReason === problem) continue;
        task.status = 'Blocked';
        task.blockedReason = problem;
      }
      changed = true;
    }
  }
  return changed;
}

function projectTaskCard(room, task) {
  const owner = W(task.owner), reviewer = W(task.reviewer);
  const upstream = room.tasks.find(item => item.id === task.dependsOn);
  const inProgress = ['Working', 'Peer review'].includes(task.status);
  const detail = task.held ? 'Paused by the workspace administrator.' : task.blockedReason || '';
  return `<article class="board-task">
    <button class="task-title" data-action="room-task-view" data-id="${esc(task.id)}">${esc(task.title)}</button>
    <p>${esc(task.description)}</p>
    <div class="task-people"><span>${wi(owner || {})}<span>${esc(owner?.name || 'Unassigned')}<small>Owner</small></span></span>
    ${reviewer ? `<span class="handoff-arrow">${icon('arrow',14)}</span><span>${wi(reviewer)}<span>${esc(reviewer.name)}<small>Reviewer</small></span></span>` : ''}</div>
    ${upstream ? `<div class="task-dependency">${icon('layers',12)} Handoff from ${esc(W(upstream.owner)?.name || 'the previous owner')}${upstream.status==='Done'?' ✓':''}</div>` : ''}
    ${detail ? `<div class="task-wait">${icon('clock',12)} ${esc(detail)}</div>` : ''}
    <div class="task-bottom">${task.held ? button('Resume task','room-task-start','quiet',task.id,'play') : task.status==='Done' ? button('Read contribution','room-task-view','quiet',task.id,'file') : inProgress ? `<span class="live"><i class="dot pulse"></i>${task.status==='Working'?'In progress':'In review'}</span>${button('Cancel','room-task-cancel','quiet',task.id)}` : '<span class="muted tiny">Starts when ready</span>'}</div></article>`;
}

function projectShowTask(room, task) {
  modalContext = {kind: 'room-task', id: task.id};
  const direction = executiveDirections(room.priorityId).find(record => record.id === task.directionId);
  const upstream = room.tasks.find(item => item.id === task.dependsOn);
  modal(esc(task.title), `<div class="actions" style="justify-content:space-between"><span class="muted small">${esc(room.name)}</span>${badge(task.status)}</div>
    <p>${esc(task.description)}</p>
    <div class="kv" style="margin:20px 0"><div><label>OWNER</label><p>${esc(W(task.owner)?.name)}</p></div>
    ${task.reviewer ? `<div><label>PEER REVIEWER</label><p>${esc(W(task.reviewer)?.name)}</p></div>` : ''}
    ${upstream ? `<div><label>HANDOFF FROM</label><p>${esc(upstream.title)}</p></div>` : ''}</div>
    ${direction ? `<h3>Leadership direction</h3><p>${esc(direction.text)}</p>` : ''}
    ${task.blockedReason ? `<div class="notice warning">${esc(task.blockedReason)}</div>` : ''}
    ${task.output ? `<div class="result-box room-result">${esc(task.output)}</div>` : `<div class="notice">${task.status==='Working'?'The owner is preparing the evidence report.':'The worker starts automatically when the handoff and workspace are ready.'}</div>`}
    ${task.review ? `<h3 style="margin:20px 0 12px">Peer review</h3><p>${esc(task.review)}</p>` : ''}
    <div class="modal-actions">${task.status==='Done'?button('Download output','room-output-export','secondary',task.id,'download'):task.held?button('Resume task','room-task-start','primary',task.id,'play'):''}${button('Close','close-modal','secondary')}</div>`, true);
}
