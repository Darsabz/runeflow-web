// Leadership decisions and follow-ups belong to the current browser workspace.
function executivePriority(id) {
  if (id === undefined) {
    return EXEC_PRIORITIES.find(priority => priority.id === state.executive?.priority) || EXEC_PRIORITIES[0];
  }
  return EXEC_PRIORITIES.find(priority => priority.id === id) || ARCHIVED_EXEC_PRIORITIES.find(priority => priority.id === id);
}

function executiveDirections(priorityId) {
  const records = state.executive?.directions || [];
  return priorityId ? records.filter(item => item.priorityId === priorityId) : records;
}

function executiveState() {
  return state.executive ||= {priority: EXEC_PRIORITIES[0].id, directions: []};
}

function execToday() {
  return assignmentParts(Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').day;
}

function execDayLabel(day) {
  return new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'})
    .format(new Date(day + 'T12:00:00Z'));
}

function recordExecutiveDirection(priorityId, input) {
  const priority = EXEC_PRIORITIES.find(item => item.id === priorityId);
  if (!priority) throw new Error('Choose a business priority.');
  const text = String(input.text || '').trim();
  if (text.length < 5 || text.length > 1500) throw new Error('Enter direction between 5 and 1,500 characters.');
  const teams = [...new Set(input.teams || [])];
  const eligible = priority.teams.map(team => team.worker).filter(id => W(id) && W(id).status !== 'Retired');
  if (!teams.length || !teams.every(team => eligible.includes(team))) throw new Error('Choose at least one participating team with an available worker.');
  const due = String(input.due || '');
  const timestamp = new Date(due + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !Number.isFinite(timestamp.getTime()) || timestamp.toISOString().slice(0,10) !== due || due < execToday()) {
    throw new Error('Choose a valid follow-up date from today onward.');
  }
  const record = {id:uid(), priorityId, text, due, teams, created:Date.now(), status:'Open', followup:'', updates:[]};
  executiveState().directions.unshift(record);
  projectStart(priority, record);
  event('Leadership direction recorded for ' + priority.title, 'Leadership');
  return record;
}

function recordExecutiveUpdate(directionId, input) {
  const record = executiveDirections().find(item => item.id === directionId);
  if (!record || record.status === 'Closed') throw new Error('This direction is no longer open for check-ins.');
  const text = String(input.text || '').trim();
  if (text.length < 5 || text.length > 1500) throw new Error('Describe the result in 5 to 1,500 characters.');
  if (!['Open','Closed'].includes(input.status)) throw new Error('Choose an open or closed status.');
  const taskId = input.task || '';
  if (taskId) {
    const task = taskById(taskId);
    if (!task || task.status !== 'Accepted' || !record.teams.includes(task.worker)) {
      throw new Error('Choose an accepted deliverable from a team receiving this direction.');
    }
  }
  const measurement = projectMeasurement(executivePriority(record.priorityId), input.measurement);
  record.updates.unshift({id:uid(), at:Date.now(), text, task:taskId, ...(measurement ? {measurement} : {})});
  record.status = input.status;
  record.followup = text;
  event('Follow-up recorded for ' + executivePriority(record.priorityId).title, 'Leadership');
  return record;
}

function executiveModal(title, body) {
  modalContext = {kind:'executive'};
  modal(esc(title), '<div class="ex-dialog">' + body + '</div>', true);
}

function directionForm(priorityId, initialText) {
  const priority = executivePriority(priorityId);
  if (!EXEC_PRIORITIES.includes(priority)) return;
  const choices = priority.teams.filter(team => W(team.worker) && W(team.worker).status !== 'Retired');
  if (!choices.length) return toast('No participating workers are available for direction.');
  const today = execToday();
  const nextWeek = addAssignmentDays(today, 7);
  const decisionDate = priority.decisionBy;
  const followup = decisionDate >= today && decisionDate < nextWeek ? decisionDate : nextWeek;
  const room = state.rooms.find(item => item.priorityId === priority.id);
  executiveModal(room ? 'Request follow-up work' : 'Start project', `
    <div class="ex-source"><span class="ex-kicker">Project deliverable</span>
      <h3>${esc(priority.deliverable.title)}</h3><p>${esc(priority.deliverable.purpose)}</p></div>
    <form id="ex-direction-form" class="ex-fields">
      <label class="field">Instructions for the team
        <textarea name="text" maxlength="1500" minlength="5" required>${esc(typeof initialText === 'string' ? initialText : priority.projectMandate)}</textarea>
      </label>
      <fieldset class="ex-options"><legend>Project team</legend>
        ${choices.map(team => `<label><input type="checkbox" name="teams" value="${esc(team.worker)}" checked> <span>${esc(team.name)} <small>${esc(W(team.worker).name)}</small></span></label>`).join('')}
      </fieldset>
      <label class="field">Follow-up date<input type="date" name="due" min="${execToday()}" value="${followup}" required></label>
      <p class="ex-note">The selected workers will file their reports in ${room ? esc(room.name) : 'a shared breakout room'}. You can review their deliverable and decide what happens next here or in the room.</p>
      <p class="form-error" id="ex-form-error" role="alert"></p>
      <div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">${room ? 'Start follow-up work' : 'Start project'}</button></div>
    </form>`);
  $('#ex-direction-form').onsubmit = e => {
    e.preventDefault();
    const input = new FormData(e.currentTarget);
    let record;
    try {
      record = recordExecutiveDirection(priority.id, {text:input.get('text'), teams:input.getAll('teams'), due:input.get('due')});
    } catch (error) { $('#ex-form-error').textContent = error.message; return; }
    closeModal(); go('room',record.roomId); toast('Direction shared with the project team.');
  };
}

function directionPeople(record) {
  const priority = executivePriority(record.priorityId);
  return record.teams.map(id => priority.teams.find(team => team.worker === id)?.name || W(id)?.name || 'Former team').join(', ');
}

function executiveLog(recordId = '') {
  const record = executiveDirections().find(item => item.id === recordId);
  const priority = record ? executivePriority(record.priorityId) : executivePriority();
  const items = record ? [record] : executiveDirections(priority.id);
  executiveModal(record ? 'Direction and check-ins' : 'Direction history', `
    <p class="ex-note">${esc(priority.title)}</p>
    ${items.map(item => {
      const project = executiveProjectState(priority, item);
      return `<article class="ex-source ex-history">
      <div class="actions"><strong>${esc(item.status)}</strong><span>Follow up ${execDayLabel(item.due)}</span></div>
      <p>${esc(item.text)}</p><small>${esc(directionPeople(item))} · Recorded ${esc(date(item.created))}</small>
      ${project ? `<div class="ex-checkin"><strong>${executiveProjectStatus(project)}</strong> · ${executiveReportCount(project)} filed
        ${project.lastReport?.at ? `<small> · ${executiveReportTime(project.lastReport.at)}</small>` : ''}
        ${project.complete && project.reports.length && priority.deliverable ? button('View project deliverable','project-deliverable-open','secondary',item.id,'file') : ''}
        ${item.leadershipDecision ? `<p><strong>Recorded decision</strong> · ${esc(item.leadershipDecision.label)}</p><p>${esc(item.leadershipDecision.nextStep)}</p>` : ''}
        ${project.reports.length ? `<div class="ex-report-links">${executiveReportLinks(project.reports)}</div>` : ''}</div>` : ''}
      ${project?.room ? button('Open project room','exec-room','quiet',project.room.id,'message') :
        item.status === 'Open' && EXEC_PRIORITIES.includes(priority) ? button('Start project','exec-start-project','secondary',item.id) : ''}
      ${(item.updates || []).map(update => `<div class="ex-checkin"><strong>${esc(date(update.at))}</strong><p>${esc(update.text)}</p>
        ${update.measurement ? `<small>${esc(projectMeasurementText(priority,update.measurement.value))} · ${esc(execDayLabel(update.measurement.day))} · Source: ${esc(update.measurement.source)}</small>` : ''}
        ${update.task && taskById(update.task) ? button(esc(taskById(update.task).title),'exec-deliverable','quiet',update.task,'file') : ''}</div>`).join('')}
      ${item.status === 'Open' ? button('Add outcome update','exec-update','secondary',item.id) : ''}
    </article>`;
    }).join('') || '<p class="ex-empty">Leadership direction and team check-ins for this priority will appear here.</p>'}
    <div class="modal-actions">${button('Close','close-modal','secondary')}</div>`);
}

function checkinForm(id) {
  const record = executiveDirections().find(item => item.id === id);
  if (!record || record.status !== 'Open') return executiveLog(id);
  const tasks = OP().tasks.filter(task => task.status === 'Accepted' && record.teams.includes(task.worker));
  executiveModal('Add outcome update', `
    <div class="ex-source"><strong>${esc(executivePriority(record.priorityId).title)}</strong><p>${esc(record.text)}</p>
    <small>Follow up ${execDayLabel(record.due)} · ${esc(directionPeople(record))}</small></div>
    <form id="ex-checkin-form" class="ex-fields">
    <label class="field">What changed?<textarea name="text" required minlength="5" maxlength="1500" placeholder="Record the finding and how it affects this priority."></textarea></label>
    ${tasks.length ? `<label class="field">Supporting deliverable <small>Optional</small><select name="task"><option value="">Choose an accepted deliverable</option>
      ${tasks.map(task => `<option value="${esc(task.id)}">${esc(task.title)} · ${esc(W(task.worker)?.name)}</option>`).join('')}</select></label>` : ''}
    ${projectMeasurementFields(executivePriority(record.priorityId))}
    <label class="field">Follow-up status<select name="status"><option value="Open">Keep open</option><option value="Closed">Close direction</option></select></label>
    <p class="form-error" id="ex-form-error" role="alert"></p>
    <div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save outcome update</button></div>
    </form>`);
  $('#ex-checkin-form').onsubmit = e => {
    e.preventDefault();
    const input = new FormData(e.currentTarget);
    try {
      recordExecutiveUpdate(id, {text:input.get('text'), status:input.get('status'), task:input.get('task'),
        measurement:{value:input.get('measureValue'), day:input.get('measureDay'), source:input.get('measureSource')}});
    } catch (error) { $('#ex-form-error').textContent = error.message; return; }
    closeModal(); render(); executiveLog(id); toast('Outcome update saved.');
  };
}

function executiveWorkerPanel(worker) {
  const items = executiveDirections().filter(item => !item.roomId && item.teams.includes(worker.id));
  if (!items.length) return '';
  return `<section class="panel ex-worker-directions"><div class="panel-head"><div><h2>Leadership direction</h2><p>Business priorities shared with ${esc(worker.name)}</p></div></div>
    ${items.map(item => `<div class="minirow"><div class="grow"><strong>${esc(executivePriority(item.priorityId).title)}</strong>
      <p>${esc(item.text)}</p><small>${esc(item.status)} · Follow up ${execDayLabel(item.due)}</small></div>
      ${button('View direction','exec-log-item','secondary',item.id)}</div>`).join('')}</section>`;
}

function executiveTeam(id) {
  const priority = executivePriority();
  const team = priority.teams.find(item => item.worker === id);
  if (!team) return;
  const worker = W(id);
  const assigned = executiveDirections(priority.id).filter(item => item.teams.includes(id));
  const accepted = OP().tasks.filter(task => task.worker === id && task.status === 'Accepted')
    .sort((a,b) => (b.acceptedAt || 0) - (a.acceptedAt || 0)).slice(0, 3);
  executiveModal(team.name, `
    <p class="ex-note">${esc(priority.title)} · ${esc(worker?.name || 'Former worker')}</p>
    <div class="ex-source"><strong>Contribution in this briefing</strong><p>${esc(team.contribution)}</p>
    ${button('View supporting evidence','exec-evidence','quiet',team.evidence,'file')}</div>
    <h3>Leadership direction</h3>${assigned.map(item => `<div class="minirow"><div class="grow"><strong>${esc(item.text)}</strong><small>${esc(item.status)} · Follow up ${execDayLabel(item.due)}</small></div>${button('View','exec-log-item','quiet',item.id)}</div>`).join('') || '<p class="ex-note">No direction recorded for this team on this priority.</p>'}
    ${accepted.length ? '<h3>Recent accepted work</h3>' + accepted.map(task => button(esc(task.title),'exec-deliverable','quiet',task.id,'file')).join('') : ''}
    <div class="modal-actions">${button('Close','close-modal','secondary')}${worker ? button('Open worker','exec-worker','secondary',id) + button('Ask ' + esc(worker.name),'strategy-ask-worker','primary',id,'message') : ''}</div>`);
}

function executiveAction(action, id) {
  if (!action.startsWith('exec-')) return false;
  switch (action) {
    case 'exec-select':
      if (EXEC_PRIORITIES.some(p => p.id === id)) {
        if (executiveState().priority !== id) strategyWorkerFocusId = '';
        executiveState().priority = id; persist(); render();
        const selected = [...document.querySelectorAll('.strategy-field [data-action="exec-select"]')].find(el => el.dataset.id === id);
        if (strategyCompact()) document.querySelector('#strategy-reading')?.focus();
        else selected?.focus({preventScroll:true});
      }
      break;
    case 'exec-brief': go('overview'); break;
    case 'exec-operations': go('workforce-operations'); break;
    case 'exec-evidence': showExecutiveEvidence(id); break;
    case 'exec-question': case 'exec-answer': showExecutiveQuestion(id); break;
    case 'exec-team': executiveTeam(id); break;
    case 'exec-worker': closeModal(); go('worker',id); break;
    case 'exec-room': {
      const room = R(id);
      if (room) {
        if (EXEC_PRIORITIES.some(priority => priority.id === room.priorityId)) { executiveState().priority = room.priorityId; persist(); }
        closeModal(); go('room',id);
      }
      break;
    }
    case 'exec-start-project': {
      const record = executiveDirections().find(item => item.id === id);
      if (!record || record.status !== 'Open') { toast('This direction is closed.'); break; }
      const priority = EXEC_PRIORITIES.find(item => item.id === record.priorityId);
      if (!priority) { executiveLog(id); break; }
      executiveState().priority = record.priorityId;
      const room = projectStart(priority,record);
      event('Opened project for ' + room.name,'Leadership');
      closeModal(); go('room',room.id); break;
    }
    case 'exec-direct':
      if (id && id !== executivePriority().id) {
        if (!EXEC_PRIORITIES.some(priority => priority.id === id)) break;
        if (executiveState().priority !== id) strategyWorkerFocusId = '';
        executiveState().priority = id; persist(); render();
      }
      directionForm(id || executivePriority().id);
      break;
    case 'exec-directions': executiveLog(); break;
    case 'exec-log-item': executiveLog(id); break;
    case 'exec-update': checkinForm(id); break;
    case 'exec-deliverable': if (taskById(id)) showTask(id); break;
    default: return false;
  }
  return true;
}

function workforceOperations() {
  return overview();
}

function operationsProjectBrief() {
  const priority = EXEC_PRIORITIES.find(item => item.id === rid);
  if (!priority) return empty('Project brief unavailable', 'Open a project from its breakout room.', button('Breakout rooms','rooms','secondary'));
  const {project, direction} = strategySignal(priority);
  const directions = executiveDirections(priority.id);
  const related = project ? button('Open breakout room','exec-room','secondary',project.room.id,'message') : '';
  return `<section class="ex-home sw-workspace">
    ${heading('Workforce operations / Project brief', esc(priority.shortName), '', related)}
    ${projectOutcomeView(priority)}
    ${project ? executiveProjectBrief(priority, direction, project) : direction ? executiveDirectionSummary(priority, direction) : executiveDecision(priority, false)}
    ${project || direction ? `<details class="ex-snapshot-history"><summary>Original business brief</summary>${executiveDecision(priority, true)}</details>` : ''}
    ${executivePreviousResult(priority,directions.slice(1))}
    ${executiveContributions(priority,project)}
    ${executiveFollowups(directions)}
  </section>`;
}
