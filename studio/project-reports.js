'use strict';

// Checkpoints preserve what the team knew when it reported. A lesson is a
// separate, editable decision about which guidance to carry into later work.
function projectRecordReport(room, task, now = Date.now(), reportId) {
  if (!room?.priorityId || !task?.directionId || task.status !== 'Done') return null;
  const reports = room.reports ||= [];
  const existing = reports.find(report => report.taskId === task.id);
  if (existing) return existing;
  const priority = executivePriority(room.priorityId);
  const plan = task.plan || planForProject(priority, task.owner);
  if (!plan) return null;
  const report = {
    id: reportId || uid(), taskId: task.id, directionId: task.directionId, at: now,
    owner: task.owner, reviewer: task.reviewer || '', title: plan.title,
    method: plan.method, observation: plan.observation, interpretation: plan.interpretation,
    limitation: plan.limitation, nextStep: plan.nextStep, lesson: plan.lesson,
    sourceIds: (plan.sourceIds || []).filter(id => priority.evidence.some(source => source.id === id))
  };
  reports.push(report);
  return report;
}

function lessonValues(text, scope) {
  const value = String(text || '').trim();
  const sharing = scope === 'project' ? 'room' : scope;
  if (value.length < 5 || value.length > 1500) throw new Error('Enter a lesson between 5 and 1,500 characters.');
  if (!['room','worker'].includes(sharing)) throw new Error('Choose who should carry this lesson forward.');
  return {text: value, scope: sharing};
}

function retainProjectLesson(room, reportId, text, scope = 'room', now = Date.now()) {
  const report = room.reports?.find(item => item.id === reportId);
  if (!report) throw new Error('Open the progress report that supports this lesson.');
  const values = lessonValues(text, scope);
  const lessons = room.lessons ||= [];
  const existing = lessons.find(item => item.reportId === reportId && item.scope === values.scope && item.status === 'Active');
  if (existing && existing.text !== values.text) throw new Error('A lesson from this report is already retained for this audience. Open it to make a correction.');
  if (existing) return existing;
  const lesson = {id:uid(), roomId:room.id, owner:report.owner, reportId, ...values, status:'Active', created:now, updated:now, history:[]};
  lessons.push(lesson);
  return lesson;
}

function reviseProjectLesson(room, lessonId, text, scope, now = Date.now()) {
  const lesson = room.lessons?.find(item => item.id === lessonId);
  if (!lesson || lesson.status !== 'Active') throw new Error('Choose a current lesson to correct.');
  const values = lessonValues(text, scope);
  if (lesson.text === values.text && lesson.scope === values.scope) return lesson;
  const duplicate = room.lessons.some(item => item.id !== lesson.id && item.reportId === lesson.reportId && item.scope === values.scope && item.status === 'Active');
  if (duplicate) throw new Error('This audience already has a retained lesson from this report.');
  lesson.history.push({text:lesson.text, scope:lesson.scope, status:lesson.status, at:lesson.updated, changed:now});
  Object.assign(lesson, values, {updated:now});
  return lesson;
}

function archiveProjectLesson(room, lessonId, now = Date.now()) {
  const lesson = room.lessons?.find(item => item.id === lessonId);
  if (!lesson) throw new Error('This lesson could not be found.');
  if (lesson.status === 'Archived') return lesson;
  lesson.history.push({text:lesson.text, scope:lesson.scope, status:lesson.status, at:lesson.updated, changed:now});
  lesson.status = 'Archived';
  lesson.updated = now;
  return lesson;
}

function projectTaskContext(room, workerId) {
  if (!room.members?.includes(workerId)) return [];
  return (state.rooms || []).flatMap(origin => (origin.lessons || [])
    .filter(lesson => lesson.status === 'Active' && (
      (lesson.scope === 'room' && origin.id === room.id) || (lesson.scope === 'worker' && lesson.owner === workerId)
    ))
    .map(lesson => ({id:lesson.id, text:lesson.text, scope:lesson.scope, owner:lesson.owner, roomId:origin.id, reportId:lesson.reportId, updated:lesson.updated})))
    .sort((a,b) => b.updated - a.updated);
}

function projectEntry(collection, id) {
  for (const room of state.rooms || []) {
    const item = room[collection]?.find(entry => entry.id === id);
    if (item) return {room, item};
  }
  return {};
}

function projectDirectionsFor(room) {
  return executiveDirections(room.priorityId).filter(item => item.roomId === room.id || room.tasks.some(task => task.directionId === item.id));
}

function projectReportByline(report) {
  const owner = W(report.owner);
  return [owner?.name || 'Former worker', owner?.role, date(report.at)].filter(Boolean).join(' · ');
}

function projectReportRow(report) {
  return `<article class="pw-report-row">
    <div class="pw-report-meta">${esc(projectReportByline(report))}</div>
    <h3>${button(esc(report.title),'project-report-open','quiet ex-link',report.id)}</h3>
    <p>${esc(report.observation)}</p>
  </article>`;
}

function lessonAudience(lesson) {
  return lesson.scope === 'room' ? 'Project team' : (W(lesson.owner)?.name || 'Worker') + '’s practice';
}

function projectLessonRow(lesson) {
  return `<div class="pw-knowledge-row">
    <div class="pw-report-meta">${esc(lessonAudience(lesson))} · ${lesson.status === 'Archived' ? 'Archived' : 'Retained'} ${esc(date(lesson.updated))}</div>
    <p>${esc(lesson.text)}</p>${button('Inspect lesson','project-lesson-open','quiet ex-link',lesson.id,'arrow')}
  </div>`;
}

function projectHandoff(project) {
  const task = project?.next;
  if (task) {
    const owner = W(task.status === 'Peer review' ? task.reviewer : task.owner);
    const active = task.status === 'Working' || task.status === 'Peer review';
    const status = {Working:'Preparing a report','Peer review':'Checking the handoff',Planned:'Next in sequence',Blocked:'Needs attention'}[task.status];
    return `<span class="pw-kicker">${esc(status)}</span><h3>${esc(task.title)}</h3>
      <p>${task.status === 'Blocked' ? esc(task.blockedReason || 'Open this task to inspect its requirements.') :
        task.status === 'Peer review' ? esc((owner?.name || 'The reviewer') + ' is checking the work before it reaches the brief.') :
        esc((owner?.name || 'The owner') + (active ? ' is reviewing the source records.' : ' owns the next handoff.'))}</p>
      ${button('Inspect task','room-task-view','quiet ex-link',task.id,'arrow')}`;
  }
  if (project?.complete) {
    return `<span class="pw-kicker">Project complete</span>
      <p>${esc(project.lastReport?.nextStep || 'The team finished its assignment. A saved specialist report is needed to establish its finding.')}</p>`;
  }
  return '<span class="pw-kicker">Next handoff</span><p>Choose the work for this team in the executive brief.</p>';
}

function projectRoomView(room) {
  const priority = executivePriority(room.priorityId);
  const direction = projectDirectionsFor(room)[0];
  const project = executiveProjectState(priority, direction);
  const tasks = project?.tasks || [];
  const history = room.reports || [];
  const reports = project?.reports || [];
  const older = history.filter(report => report.directionId !== direction?.id);
  const lessons = (room.lessons || []).filter(lesson => lesson.scope === 'room');
  const active = lessons.filter(lesson => lesson.status === 'Active').reverse();
  const archived = lessons.filter(lesson => lesson.status === 'Archived').reverse();
  const candidates = projectLessonCandidates(room);
  const candidate = candidates[0];
  const spec = priority.deliverable;
  const output = project?.complete ? projectDeliverable(priority, direction, project) : null;
  const briefLink = EXEC_PRIORITIES.includes(priority)
    ? (project?.complete ? 'Read the updated brief' : 'Open project brief')
    : 'Read archived brief';
  let brief;
  if (output) {
    brief = `<section class="pw-brief pw-finished-brief" aria-label="Project deliverable">
      <div class="pw-brief-top"><span class="pw-kicker">Project complete · Project brief updated</span>
        ${button(briefLink,'project-priority','quiet ex-link',priority.id,'file')}</div>
      <h2>${esc(output.title)}</h2>
      <p class="pw-result-recommendation"><strong>${output.choice ? 'Decision recorded' : 'Team recommendation'}</strong> ${esc(output.choice?.label || output.recommendation)}</p>
      <div class="pw-brief-grid">
        <div><span class="pw-kicker">What the team found</span><p>${esc(output.finding)}</p></div>
        <div class="pw-handoff"><span class="pw-kicker">Who acts next</span><h3>${esc(output.owner)}</h3><p>${esc(output.nextStep)}</p></div>
      </div>
      <div class="pw-result-actions">${projectDeliverableActions(priority, direction, project)}</div>
    </section>`;
  } else {
    brief = `<section class="pw-brief" aria-label="Project brief">
      <div class="pw-brief-top"><span class="pw-kicker">${spec && !project?.complete ? 'Expected deliverable' : 'Business objective'}</span>
        ${button(briefLink,'project-priority','quiet ex-link',priority.id,'file')}</div>
      <h2>${esc(spec?.title || priority.title)}</h2><p>${esc(spec?.purpose || priority.decision)}</p>
      <div class="pw-brief-grid"><div class="pw-direction">
        <span class="pw-kicker">Team assignment</span><p>${esc(direction?.text || priority.recommendation)}</p>
        ${direction ? `<div class="pw-report-meta">Follow up ${esc(execDayLabel(direction.due))} · ${esc(directionPeople(direction))}</div>
          ${direction.status === 'Closed' ? '<span class="badge">Direction closed</span>' :
            !spec ? button('Record check-in','exec-update','quiet ex-link',direction.id,'plus') : ''}` : ''}
      </div><div class="pw-handoff">${projectHandoff(project)}</div></div>
    </section>`;
  }
  return `<div class="pw-room">${brief}
    ${strategyRoomContext(priority,room)}
    <div class="pw-lower"><section class="pw-panel"><div class="panel-head"><div><h2>Specialist reports</h2>
      <p>${tasks.length ? reports.length + ' of ' + tasks.length + ' reports filed for this assignment' : 'Evidence from the project team'}</p></div></div>
      ${reports.length ? reports.slice().reverse().map(projectReportRow).join('') :
        `<p class="pw-empty">${project?.complete ? 'No report was saved for this direction.' : 'The first report will appear here when the team finishes its source review.'}</p>`}
      ${older.length ? `<details><summary>Earlier reports (${older.length})</summary>${older.slice().reverse().map(projectReportRow).join('')}</details>` : ''}
    </section><section class="pw-panel"><div class="panel-head"><div><h2>Project memory</h2><p>Guidance carried into this team’s next assignment</p></div></div>
      ${active.map(projectLessonRow).join('') || '<p class="pw-empty">No lessons retained for this project yet.</p>'}
      ${candidate ? `<div class="pw-knowledge-row"><span class="pw-kicker">Suggested by ${esc(W(candidate.owner)?.name || 'the team')}</span><p>${esc(candidate.lesson)}</p>
        ${button(candidates.length === 1 ? 'Review suggested lesson' : 'Review ' + candidates.length + ' suggested lessons','project-lesson-review','quiet ex-link',room.id,'arrow')}</div>` : ''}
      ${archived.length ? `<details><summary>Archived lessons (${archived.length})</summary>${archived.map(projectLessonRow).join('')}</details>` : ''}
    </section></div></div>`;
}

function projectWorkerContext(worker) {
  const rooms = (state.rooms || []).filter(room => room.priorityId && room.members.includes(worker.id));
  const practices = (state.rooms || []).flatMap(room => (room.lessons || []).filter(lesson => lesson.scope === 'worker' && lesson.owner === worker.id));
  if (!rooms.length && !practices.length) return '';
  return `<section class="panel pw-worker"><div class="panel-head"><div><h2>Project context</h2>
    <p>How ${esc(worker.name)} contributes across business priorities</p></div></div>
    ${rooms.map(room => {
      const direction = projectDirectionsFor(room).find(item => item.teams.includes(worker.id));
      const task = room.tasks.find(item => item.directionId === direction?.id && item.owner === worker.id);
      const received = projectTaskContext(room,worker.id).filter(lesson => lesson.scope === 'room');
      return `<div class="pw-worker-row"><span class="pw-kicker">${esc(executivePriority(room.priorityId).shortName)}</span>
        <h3>${esc(task?.title || room.name)}</h3>
        ${direction ? `<p>${esc(direction.text)}</p>` : ''}
        <div class="pw-report-meta">${esc(task?.status || 'Room member')} · ${received.length} shared lesson${received.length === 1 ? '' : 's'}</div>
        <div class="actions">${button('Open project','room-open','quiet ex-link',room.id,'arrow')}
          ${direction ? button('Direction history','exec-log-item','quiet ex-link',direction.id) : ''}</div></div>`;
    }).join('')}
    ${practices.length ? `<h3>Worker practice</h3>${practices.filter(lesson => lesson.status === 'Active').map(projectLessonRow).join('')}
      ${practices.some(lesson => lesson.status === 'Archived') ? `<details><summary>Archived worker lessons</summary>${practices.filter(lesson => lesson.status === 'Archived').map(projectLessonRow).join('')}</details>` : ''}` : ''}
  </section>`;
}

function projectReportContext(room, task) {
  const context = task?.contextSnapshot || {};
  const prior = (room.reports || []).find(report => report.id === context.priorReportId) ||
    (task?.dependsOn && (room.reports || []).find(report => report.taskId === task.dependsOn));
  const shared = (context.lessons || context.knowledge || task?.snapshot?.knowledge || []).filter(item => item.scope === 'room' || item.scope === 'project');
  const practices = context.practices || [];
  const leadership = context.leadershipContext || [];
  if (!leadership.length && !context.measurement && !prior && !shared.length && !practices.length && !context.runbook && !context.scope) return '';
  return `<section class="ex-answer"><h3>Context at the start of this assignment</h3>
    ${context.measurement ? `<p><strong>Latest measure when work began</strong> · ${esc(projectMeasurementText(executivePriority(room.priorityId),context.measurement.value))} on ${esc(execDayLabel(context.measurement.day))}. Source: ${esc(context.measurement.source)}</p>` : ''}
    ${prior ? button('Handoff from ' + esc(W(prior.owner)?.name || 'the team') + ' · ' + esc(prior.title),'project-report-open','quiet ex-link',prior.id,'file') : ''}
    ${leadership.length ? `<details><summary>Context shared by leadership (${leadership.length})</summary>
      ${leadership.map(note => `<div class="pw-knowledge-row"><small>${esc(note.fromRoom || (note.to ? W(note.to)?.name || 'Assigned worker' : 'Whole team'))} · ${executiveReportTime(note.at)}</small><p>${esc(note.text)}</p></div>`).join('')}</details>` : ''}
    ${shared.length ? '<h4>Retained project lessons</h4>' + shared.map(item => `<p>${esc(item.text)}</p>`).join('') : ''}
    ${practices.length ? `<details><summary>Company practices (${practices.length})</summary>
      ${practices.map(item => `<div class="pw-knowledge-row"><strong>${esc(item.title)}</strong><p>${esc(item.text)}</p></div>`).join('')}</details>` : ''}
    ${context.runbook || context.scope ? `<details><summary>Assignment scope and runbook</summary>
      ${context.scope ? `<p>${esc(context.scope)}</p>` : ''}${context.runbook ? `<p>${esc(context.runbook)}</p>` : ''}</details>` : ''}
    </section>`;
}

function showProjectReport(id) {
  const {room, item:report} = projectEntry('reports',id);
  if (!report) return;
  const priority = executivePriority(room.priorityId);
  const task = room.tasks.find(item => item.id === report.taskId);
  const direction = executiveDirections(room.priorityId).find(item => item.id === report.directionId);
  const sources = priority.evidence.filter(source => report.sourceIds.includes(source.id));
  const lesson = room.lessons?.find(item => item.reportId === id && item.scope === 'room' && item.status === 'Active');
  modalContext = {kind:'project-report', id};
  modal(esc(report.title), `<article class="ex-dialog">
    <p class="ex-note">${esc(projectReportByline(report))}${report.reviewer ? ' · Reviewed by ' + esc(W(report.reviewer)?.name || 'former worker') : ' · Individual report'}</p>
    <section class="ex-source"><span class="pw-kicker">Objective</span><h3>${esc(priority.title)}</h3><p>${esc(task?.contextSnapshot?.direction || direction?.text || room.objective)}</p></section>
    <dl class="pw-report-facts">${[['Approach',report.method],['What the records show',report.observation],['What it could mean',report.interpretation],['Still to verify',report.limitation],['Next handoff',report.nextStep]]
      .map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
    <section class="ex-answer"><h3>Source records</h3><div class="pw-source-list">${sources.map(source =>
      button(esc(source.title),'project-source-open','quiet ex-link',source.id,'file')).join('')}</div></section>
    ${projectReportContext(room,task)}
    ${report.lesson ? `<section class="ex-answer"><h3>Suggested practice</h3><p>${esc(report.lesson)}</p>
      ${lesson ? button('Inspect retained lesson','project-lesson-open','quiet ex-link',lesson.id,'arrow') :
        button('Retain a lesson','project-lesson-new','quiet ex-link',report.id,'plus')}</section>` : ''}
    <div class="modal-actions">${button('Open project','project-room-open','secondary',room.id,'layers')}${button('Close','close-modal','secondary')}</div>
  </article>`, true);
}

function showReportSource(id) {
  const reportId = modalContext?.kind === 'project-report' ? modalContext.id : '';
  const {room, item:report} = projectEntry('reports',reportId);
  const source = room && executivePriority(room.priorityId).evidence.find(item => item.id === id);
  if (!source || !report.sourceIds.includes(id)) return;
  modalContext = {kind:'project-source', id, reportId};
  modal(esc(source.title), `<article class="ex-dialog"><p class="ex-note">${esc(source.kind)} · ${esc(executiveSnapshotDate(source.date))}</p>
    <div class="ex-source"><h3>${esc(source.source)}</h3><p>${esc(source.finding)}</p></div>
    <section class="ex-answer"><h3>Scope of this record</h3><p>${esc(source.limitation)}</p></section>
    <div class="modal-actions">${button('Back to progress report','project-report-open','secondary',reportId,'back')}${button('Close','close-modal','secondary')}</div></article>`, true);
}

function projectLessonCandidates(room) {
  return (room.reports || []).filter(report => report.lesson &&
    !room.lessons?.some(lesson => lesson.reportId === report.id) &&
    !room.reportOnly?.some(decision => decision.reportId === report.id)).slice().reverse();
}

function showProjectLessonReview(room) {
  const candidates = projectLessonCandidates(room);
  modalContext = {kind:'project-lesson-review', id:room.id};
  modal('Review project learning', `<div class="ex-dialog"><p class="ex-note">${esc(room.name)}</p>
    <p>Choose which practices future assignments should use. A finding can also stay with the report that documented it.</p>
    ${candidates.map(report => `<article class="ex-source"><span class="pw-kicker">${esc(W(report.owner)?.name || 'Worker')}</span>
      <h3>${esc(report.title)}</h3><p>${esc(report.lesson)}</p><div class="actions">
        ${button('Retain a lesson','project-lesson-new','secondary',report.id,'plus')}
        ${button('Keep in report only','project-report-only','quiet ex-link',report.id)}</div></article>`).join('') ||
      '<p class="pw-empty">Every suggested practice has been reviewed.</p>'}
    <div class="modal-actions">${button('Close','close-modal','secondary')}</div></div>`,true);
}

function showProjectLesson(id) {
  const {room,item:lesson} = projectEntry('lessons',id);
  if (!lesson) return;
  const report = room.reports.find(item => item.id === lesson.reportId);
  const history = (lesson.history || []).filter(entry => entry.scope === 'room' || route === 'worker');
  modalContext = {kind:'project-lesson', id};
  modal('Retained lesson', `<article class="ex-dialog"><p class="ex-note">${esc(room.name)} · ${esc(lessonAudience(lesson))} · ${esc(lesson.status)}</p>
    <div class="ex-source"><p>${esc(lesson.text)}</p></div>
    <p class="pw-dialog-note">${lesson.status === 'Archived' ? 'Archived lessons are excluded from future assignments.' : lesson.scope === 'room' ? 'Members receive this guidance when they start the next task in this project.' : 'This practice follows its author into the next project where they are assigned.'}</p>
    ${report ? `<section class="ex-answer"><h3>Originating report</h3>${button(esc(report.title),'project-report-open','quiet ex-link',report.id,'file')}</section>` : ''}
    ${history.length ? `<details><summary>Earlier versions (${history.length})</summary>${history.slice().reverse().map(entry =>
      `<div class="pw-knowledge-row"><div class="pw-report-meta">${esc(date(entry.at))} · ${esc(lessonAudience({...lesson,scope:entry.scope}))}</div><p>${esc(entry.text)}</p></div>`).join('')}</details>` : ''}
    <div class="modal-actions">${lesson.status === 'Active' ? button('Archive lesson','project-lesson-archive','secondary',id) + button('Correct lesson','project-lesson-edit','primary',id,'pen') : button('Close','close-modal','secondary')}</div>
  </article>`, true);
}

function editProjectLesson(id, editing) {
  const {room,item} = projectEntry(editing ? 'lessons' : 'reports',id);
  if (!item) return;
  const report = editing ? room.reports.find(entry => entry.id === item.reportId) : item;
  if (!report) return;
  const workerName = W(report.owner)?.name || 'The worker';
  modalContext = {kind:'project-lesson-edit',id};
  modal(editing ? 'Correct retained lesson' : 'Retain a lesson', `<div class="ex-dialog">
    <p class="ex-note">${esc(report.title)} · ${esc(workerName)}</p>
    <form id="pw-lesson-form" class="ex-fields"><label class="field">What should carry forward?
      <textarea name="text" minlength="5" maxlength="1500" required>${esc(editing ? item.text : report.lesson)}</textarea></label>
      <label class="field">Use this guidance for<select name="scope">
        <option value="room">This project’s team</option><option value="worker" ${editing && item.scope === 'worker' ? 'selected' : ''}>${esc(workerName)}’s practice across projects</option>
      </select></label><p class="ex-note">The original progress report stays available as the source.</p>
      <p id="pw-lesson-error" role="alert" class="form-error"></p><div class="modal-actions"><button class="secondary" type="button" data-action="close-modal">Cancel</button>
      <button class="primary" type="submit">${editing ? 'Save correction' : 'Save lesson'}</button></div></form></div>`, true);
  $('#pw-lesson-form').onsubmit = e => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const current = R(room.id);
    try {
      const lesson = editing ? reviseProjectLesson(current,id,fields.get('text'),fields.get('scope')) :
        retainProjectLesson(current,id,fields.get('text'),fields.get('scope'));
      event((editing ? 'Corrected' : 'Retained') + ' a project lesson from ' + workerName,'Knowledge');
      closeModal(); render(); showProjectLesson(lesson.id);
      toast(editing ? 'Lesson corrected for future assignments.' : 'Lesson retained for future assignments.');
    } catch (error) { $('#pw-lesson-error').textContent = error.message; }
  };
}

function projectReportAction(action, id) {
  switch (action) {
    case 'project-priority':
      if (EXEC_PRIORITIES.some(priority => priority.id === id)) {
        executiveState().priority = id; persist(); closeModal(); go('project-brief',id);
      } else showArchivedExecutiveBrief(id);
      break;
    case 'project-room-open': if (R(id)) { closeModal(); go('room',id); } break;
    case 'project-report-open': showProjectReport(id); break;
    case 'project-source-open': showReportSource(id); break;
    case 'project-lesson-review': if (R(id)) showProjectLessonReview(R(id)); break;
    case 'project-report-only': {
      const {room,item} = projectEntry('reports',id);
      if (!item || !projectLessonCandidates(room).some(candidate => candidate.id === id)) break;
      (room.reportOnly ||= []).push({reportId:id, at:Date.now()});
      event('Completed a learning review in ' + room.name,'Knowledge');
      render(); showProjectLessonReview(room); toast('Finding kept in the report.');
      break;
    }
    case 'project-lesson-open': showProjectLesson(id); break;
    case 'project-lesson-new': editProjectLesson(id,false); break;
    case 'project-lesson-edit': editProjectLesson(id,true); break;
    case 'project-lesson-archive': {
      const {room,item} = projectEntry('lessons',id);
      if (!item || item.status === 'Archived') break;
      archiveProjectLesson(room,id); event('Archived a lesson from ' + room.name,'Knowledge');
      closeModal(); render(); toast('Lesson archived. Its report and revision history remain available.');
      break;
    }
    default: return false;
  }
  return true;
}
