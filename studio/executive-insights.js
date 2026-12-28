const briefingQuestions = [
  { id: 'combined', label: 'What is the biggest risk and opportunity?' },
  { id: 'risk', label: 'What is most at risk?' },
  { id: 'opportunity', label: 'Where is the best opportunity?' },
  { id: 'next', label: 'What should happen next?' }
];

function briefSourceDate(isoDay) {
  if (!isoDay) return '';
  const day = new Date(isoDay.slice(0, 10) + 'T12:00:00Z');
  if (Number.isNaN(day.getTime())) return isoDay;
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function briefSourceMeta(source) {
  return [source.kind, briefSourceDate(source.date), W(source.worker)?.name]
    .filter(Boolean).map(esc).join(' · ');
}

function briefSourceLinks(priority, ids) {
  return priority.evidence.filter(source => ids.includes(source.id)).map(source =>
    button(esc(source.title), 'exec-evidence', 'quiet ex-link', source.id, 'file')
  ).join('');
}

function latestBriefDirection(priority) {
  const latest = executiveDirections(priority.id)[0];
  if (!latest) return '';
  return `<section class="ex-history">
    <h3>Latest leadership direction</h3>
    <p>${esc(latest.text)}</p>
    ${latest.followup ? `<p><strong>Latest check-in</strong> · ${esc(latest.followup)}</p>` : ''}
    ${button('View direction history', 'exec-directions', 'quiet ex-link')}
  </section>`;
}

function showExecutiveEvidence(id = '') {
  const priority = EXEC_PRIORITIES.find(item => item.id === id || item.evidence.some(record => record.id === id)) || executivePriority();
  const source = priority.evidence.find(item => item.id === id);
  // Preserve a route to the answer that cited this source while the dialog is open.
  const prior = document.querySelector('#modal-root [role="dialog"]') ? modalContext : null;
  const returnTopic = prior?.priorityId === priority.id ? prior.returnTopic : '';
  modalContext = { kind: 'brief-evidence', priorityId: priority.id, returnTopic };

  const backToAnswer = returnTopic ? button('Back to answer', 'exec-answer', 'secondary', returnTopic) : '';
  if (!source) {
    const items = priority.evidence.map(item => `<div class="minirow ex-source-row">
      <div class="grow">
        <small>${briefSourceMeta(item)}</small>
        ${button(esc(item.title), 'exec-evidence', 'quiet ex-link', item.id)}
        <p>${esc(priority.teams.find(team => team.evidence === item.id)?.contribution || item.finding)}</p>
      </div>
    </div>`).join('');
    modal(esc(priority.story.sources), `<div class="ex-dialog">
      <p class="ex-note">${esc(priority.title)} · ${esc(priority.period)}</p>
      <div class="ex-source">${items || '<p>No source records for this priority yet.</p>'}</div>
      <div class="modal-actions">${backToAnswer}${button('Close', 'close-modal', 'secondary')}</div>
    </div>`, true);
    return;
  }

  const worker = W(source.worker);
  modal(esc(source.title), `<article class="ex-dialog">
    <p class="ex-note">${briefSourceMeta(source)}</p>
    <div class="ex-source"><h3>Source</h3><p>${esc(source.source)}</p></div>
    <section class="ex-answer"><h3>What the record shows</h3><p>${esc(source.finding)}</p></section>
    ${source.limitation ? `<section class="ex-answer"><h3>Limits of the evidence</h3><p>${esc(source.limitation)}</p></section>` : ''}
    ${source.nextStep ? `<section class="ex-answer"><h3>Next step</h3><p>${esc(source.nextStep)}</p></section>` : ''}
    <div class="modal-actions">
      ${button('All evidence', 'exec-evidence', 'secondary', priority.id)}
      ${backToAnswer}
      ${worker ? button('Open ' + esc(worker.name), 'exec-worker', 'primary', worker.id) : ''}
    </div>
  </article>`, true);
}

function showExecutiveQuestion(topic = '') {
  const priority = executivePriority();
  const direction = executiveDirections(priority.id)[0];
  const project = executiveProjectState(priority, direction);
  const questions = project
    ? [{ id: 'project', label: 'What has the project delivered?' }, ...briefingQuestions]
    : briefingQuestions;
  const question = questions.find(item => item.id === topic);
  modalContext = { kind: 'brief-question', priorityId: priority.id, returnTopic: question?.id || '' };
  if (!question) {
    modal('Briefing questions', `<div class="ex-dialog ex-ask">
      <p class="ex-note">${esc(priority.title)} · ${esc(priority.period)}</p>
      <div class="ex-options">${questions.map(item =>
        button(esc(item.label), 'exec-answer', 'secondary', item.id)
      ).join('')}</div>
    </div>`, true);
    return;
  }

  if (topic === 'project') {
    const {room, reports, tasks, next} = project;
    const output = projectDeliverable(priority, direction, project);
    const finding = output?.finding || executiveProjectFinding(priority, reports);
    const currentOwner = next?.status === 'Peer review' ? next.reviewer : next?.owner;
    modal(esc(question.label), `<div class="ex-dialog ex-ask">
      <p class="ex-note">${esc(priority.title)} · ${reports.length} of ${tasks.length} reports filed</p>
      ${projectOutcomeView(priority)}
      <section class="ex-answer"><h3>${esc(output?.title || 'Project findings')}</h3>
        <p>${esc(finding || (project.complete ? 'The team finished its assignment. No specialist report was saved.' : 'The selected team is preparing its first report.'))}</p>
        ${output ? `<h4>${output.choice ? 'Recorded decision' : 'Team recommendation'}</h4><p>${esc(output.choice?.label || output.recommendation)}</p>
          <h4>Next step · ${esc(output.owner)}</h4><p>${esc(output.nextStep)}</p>` : ''}
        <div class="ex-citations">${executiveReportLinks(reports)}</div>
      </section>
      ${next ? `<section class="ex-history"><h3>Current handoff</h3><p>${esc(W(currentOwner)?.name || 'Assigned worker')} · ${esc(next.title)}</p>
        ${next.blockedReason ? `<p>${esc(next.blockedReason)}</p>` : ''}</section>` : ''}
      ${latestBriefDirection(priority)}
      <div class="modal-actions">${button('Other questions', 'exec-question', 'quiet')}${output ? projectDeliverableActions(priority,direction,project) : button('Open project room', 'room-open', 'primary', room.id)}</div>
    </div>`, true);
    return;
  }

  const topics = topic === 'combined' ? ['risk', 'opportunity'] : [topic];
  const headings = { risk: 'Leading risk', opportunity: 'Best opportunity', next: 'Recommended next step' };
  const answers = topics.map(key => {
    const answer = priority.answers[key];
    if (!answer) return '';
    return `<section class="ex-answer">
      <h3>${headings[key]}</h3>
      <p>${esc(answer.text)}</p>
      <div class="ex-citations" aria-label="Supporting evidence">${briefSourceLinks(priority, answer.evidence)}</div>
    </section>`;
  }).join('');
  modal(esc(question.label), `<div class="ex-dialog ex-ask">
    <p class="ex-note">${esc(priority.title)} · ${esc(priority.period)}</p>
    ${answers}
    ${topic === 'next' ? latestBriefDirection(priority) : ''}
    <div class="modal-actions">
      ${button('Other questions', 'exec-question', 'secondary')}
      ${project?.complete ? projectDeliverableActions(priority,direction,project) : executiveProjectButton(priority, 'primary', priority.projectAction)}
    </div>
  </div>`, true);
}
