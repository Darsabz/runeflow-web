'use strict';

// A project can finish the assigned work before every specialty needed for the business decision has reported.
function projectDeliverable(priority, direction, project) {
  const spec = priority?.deliverable;
  if (!spec || !project?.complete || direction?.priorityId !== priority.id || project.room?.priorityId !== priority.id) return null;
  if (!project.tasks.length || project.tasks.some(task => task.directionId !== direction.id)) return null;
  const reports = project.reports.filter(report => report.directionId === direction.id &&
    (report.observation?.trim() || report.interpretation?.trim()));
  const covered = new Set(reports.map(report => {
    const source = priority.evidence.find(item => item.id === report.sourceIds?.[0] && item.worker === report.owner);
    return source?.id;
  }));
  const missingSources = spec.requiredSources.filter(id => !covered.has(id));
  const fullEvidence = reports.length === project.tasks.length && spec.requiredSources.length > 0 && !missingSources.length;
  const choice = direction.leadershipDecision || null;
  const result = {
    title:spec.title, purpose:spec.purpose, finding:spec.finding, recommendation:spec.recommendation,
    owner:choice?.owner || spec.owner, nextStep:choice?.nextStep || spec.nextStep, decisionLabel:spec.decisionLabel,
    choice, fullEvidence, missingSources, reports
  };
  if (fullEvidence) return result;

  const last = reports.at(-1);
  const missingReviews = missingSources.map(id => priority.evidence.find(source => source.id === id)?.title).filter(Boolean);
  result.title = reports.length ? spec.title + ' · partial findings' : 'No report available';
  result.finding = last?.observation || last?.interpretation || 'The assigned tasks are marked complete. This round has no saved worker finding.';
  result.recommendation = last?.nextStep || 'Commission a new review so the team can return a supported recommendation.';
  result.nextStep = missingReviews.length
    ? 'Request a full team review that includes ' + missingReviews.join(', ') + '.'
    : 'Request a full team review to collect the outstanding reports.';
  result.decisionLabel = 'Request full team review';
  return result;
}

function projectDeliverableActions(priority, direction, project) {
  const output = projectDeliverable(priority, direction, project);
  if (!output) return '';
  const canDecide = direction.status === 'Open';
  const actions = [];
  if (canDecide && output.fullEvidence) {
    actions.push(button(output.choice ? 'Revise decision' : esc(output.decisionLabel), 'project-decision-open', 'primary', direction.id));
  } else if (canDecide) {
    actions.push(button('Request full team review', 'project-deliverable-followup', 'primary', direction.id));
  }
  if (output.reports.length) {
    actions.push(button(output.fullEvidence ? 'Read decision memo' : 'Read partial findings',
      'project-deliverable-open', actions.length ? 'secondary' : 'primary', direction.id, 'file'));
  }
  return actions.join('');
}

function projectDeliverableContext(directionId) {
  const direction = executiveDirections().find(item => item.id === directionId);
  const priority = EXEC_PRIORITIES.find(item => item.id === direction?.priorityId);
  if (!priority) return null;
  const project = executiveProjectState(priority, direction);
  const output = projectDeliverable(priority, direction, project);
  return output ? {priority, direction, output} : null;
}

function recordProjectDecision(directionId, optionId, previousAt) {
  const context = projectDeliverableContext(directionId);
  if (!context || !context.output.fullEvidence || context.direction.status !== 'Open') {
    throw new Error('A decision needs an open assignment with the completed team review.');
  }
  const {priority, direction, output} = context;
  const option = priority.deliverable.options.find(item => item.id === optionId);
  if (!option) throw new Error('Choose a decision to save.');
  if (direction.leadershipDecision?.optionId === optionId) return direction.leadershipDecision;
  if (previousAt !== undefined && (direction.leadershipDecision?.at || 0) !== previousAt) {
    throw new Error('This decision has changed. Reopen it to review the latest choice.');
  }
  if (direction.leadershipDecision) (direction.decisionHistory ||= []).push(direction.leadershipDecision);
  direction.leadershipDecision = {optionId:option.id, label:option.label, nextStep:option.nextStep, owner:output.owner, at:Date.now()};
  event('Leadership decision for ' + priority.shortName + ' — ' + option.label, 'Leadership');
  return direction.leadershipDecision;
}

function projectDeliverableMarkdown(priority, direction, output) {
  const sections = [
    '# ' + output.title, output.purpose, '## Assignment\n' + direction.text,
    '## What the team found\n' + output.finding,
    '## Recommendation\n' + output.recommendation
  ];
  if (output.choice) sections.push('## Recorded decision\n' + output.choice.label + '\n\n' + new Date(output.choice.at).toISOString());
  sections.push('## Next step\n' + output.owner + ' — ' + output.nextStep, '## Supporting reports');
  for (const report of output.reports) {
    const sources = priority.evidence.filter(source => report.sourceIds?.includes(source.id));
    sections.push('### ' + report.title, (W(report.owner)?.name || 'Worker') + ' · ' + (report.observation || report.interpretation));
    if (report.limitation) sections.push('Still to verify — ' + report.limitation);
    if (report.nextStep) sections.push('Proposed next step — ' + report.nextStep);
    if (sources.length) sections.push(sources.map(source => '- ' + source.title + ' · ' + source.date + ' · ' + source.source).join('\n'));
  }
  return sections.join('\n\n') + '\n';
}

function showProjectDeliverable({priority, direction, output}) {
  const choice = output.choice;
  executiveModal(output.title, `
    <p class="ex-note">${esc(priority.shortName)} · ${output.reports.length} filed ${output.reports.length === 1 ? 'report' : 'reports'}</p>
    <section class="ex-answer"><h3>What the team found</h3><p>${esc(output.finding)}</p></section>
    <dl class="pw-report-facts">
      <div><dt>Team recommendation</dt><dd>${esc(output.recommendation)}</dd></div>
      ${choice ? `<div><dt>Recorded decision</dt><dd>${esc(choice.label)} · ${executiveReportTime(choice.at)}</dd></div>` : ''}
      <div><dt>Next step</dt><dd>${esc(output.nextStep)}</dd></div>
      <div><dt>Accountable owner</dt><dd>${esc(output.owner)}</dd></div>
    </dl>
    <details class="ex-source"><summary>Assignment and supporting reports</summary><p>${esc(direction.text)}</p>
      <div class="pw-source-list">${output.reports.map(report => button(esc(report.title), 'project-report-open', 'quiet ex-link', report.id, 'file')).join('')}</div>
    </details>
    ${direction.decisionHistory?.length ? `<details class="ex-source"><summary>Previous decisions</summary>
      <ul>${direction.decisionHistory.slice().reverse().map(item => `<li>${esc(item.label)} · ${executiveReportTime(item.at)}</li>`).join('')}</ul>
    </details>` : ''}
    <div class="modal-actions">${button('Close','close-modal','quiet')}
      ${button('Download memo (.md)','project-deliverable-download','secondary',direction.id,'download')}
      ${direction.status !== 'Open' ? '' : output.fullEvidence
        ? button(choice ? 'Revise decision' : esc(output.decisionLabel),'project-decision-open','primary',direction.id)
        : button('Request full team review','project-deliverable-followup','primary',direction.id)}
    </div>`);
}

function showProjectDecision({priority, direction, output}) {
  if (!output.fullEvidence || direction.status !== 'Open') return;
  const previousAt = output.choice?.at || 0;
  executiveModal(output.decisionLabel, `
    <p class="ex-note">${esc(output.title)}</p>
    <section class="ex-answer"><h3>Team recommendation</h3><p>${esc(output.recommendation)}</p></section>
    <form class="ex-fields" id="project-decision-form">
      <fieldset class="ex-options"><legend>Choose the next step for ${esc(output.owner)}</legend>
        ${priority.deliverable.options.map(option => `<label><input required type="radio" name="option" value="${esc(option.id)}" ${output.choice?.optionId === option.id ? 'checked' : ''}>
          <span>${esc(option.label)}<small>${esc(option.nextStep)}</small></span></label>`).join('')}
      </fieldset>
      <p class="ex-note">Your choice is saved in this workspace. The named owner carries out the next step.</p>
      <p id="project-decision-error" class="form-error" role="alert"></p>
      <div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="primary">Save decision</button></div>
    </form>`);
  $('#project-decision-form').onsubmit = e => {
    e.preventDefault();
    try {
      recordProjectDecision(direction.id, new FormData(e.currentTarget).get('option'), previousAt);
    } catch (error) { $('#project-decision-error').textContent = error.message; return; }
    closeModal();
    render();
    toast('Decision saved to the project brief and breakout room.');
  };
}

function projectDeliverableAction(action, id) {
  if (!['project-deliverable-open','project-decision-open','project-deliverable-followup','project-deliverable-download'].includes(action)) return false;
  const context = projectDeliverableContext(id);
  if (!context) return true;
  const {priority, direction, output} = context;
  if (action === 'project-deliverable-open' && output.reports.length) showProjectDeliverable(context);
  if (action === 'project-decision-open') showProjectDecision(context);
  if (action === 'project-deliverable-followup' && !output.fullEvidence && direction.status === 'Open') directionForm(priority.id);
  if (action === 'project-deliverable-download' && output.reports.length) {
    exportFile(priority.id + '-decision-memo-' + direction.id + '.md', projectDeliverableMarkdown(priority, direction, output), 'text/markdown;charset=utf-8');
  }
  return true;
}
