'use strict';

const commandNotifyLabels = {decision:'Decision needed', blocked:'Blocked', done:'Done'};
const commandLevelDescriptions = {
  'Draft':'Prepares work for a person to finish.',
  'Suggest':'Recommends the next action.',
  'Act with approval':'Waits for a person to approve an action.',
  'Act and report':'Completes permitted actions and reports the result.'
};
const commandOfficialLimit = 'Changes to official records always need human approval.';

function commandDirectionDraft(priorityId) {
  const priority = C.priorities[priorityId] || Object.values(C.priorities)[0];
  const today = commandNow().slice(0,10);
  return {
    priority:priority.id, goal:'', constraints:'', workers:[], deadline:priority.deadline < today ? today : priority.deadline,
    autonomy:'Suggest', notify:[...(S.notifications || ['decision','blocked'])]
  };
}

function commandDirectChecked(values, value) {
  return values.includes(value) ? ' checked' : '';
}

function commandDirectFormValues(form) {
  const data = new FormData(form);
  return {
    priority:String(data.get('priority') || ''), goal:String(data.get('goal') || ''),
    workers:data.getAll('workers').map(String), constraints:String(data.get('constraints') || ''),
    deadline:String(data.get('deadline') || ''), autonomy:String(data.get('autonomy') || 'Suggest'),
    notify:data.getAll('notify').map(String)
  };
}

// A render caused by a quiet map change must not discard an unfinished direction.
function commandDirectInput(el) {
  if (el?.closest?.('form[data-submit="direction-return"]') && el.name === 'guidance') {
    commandReturnDrafts.set(el.form.dataset.id,el.value);
    return;
  }
  const form = el?.closest?.('form[data-submit="direction-submit"]');
  if (!form || UI.sheet?.type !== 'direction') return;
  const draft = commandDirectFormValues(form);
  UI.sheet.draft = draft;
  if (el.name === 'autonomy') {
    const description = form.querySelector('.cd-level-detail');
    if (description) description.textContent = commandLevelDescriptions[draft.autonomy] || '';
  }
}

const commandReturnDrafts = new Map();

function commandDirectionReviewMarkup(direction) {
  const previous = direction.review;
  const entry = previous ? `<div class="cd-reviewed"><strong>${h(previous.choice === 'accept' ? 'Accepted' : 'Returned for more work')}</strong>
    <span>${h(previous.author)} · <time datetime="${h(previous.at)}">${h(new Intl.DateTimeFormat('en-US',{
      month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC',timeZoneName:'short'
    }).format(new Date(previous.at)))}</time></span>
    ${previous.note ? `<p>${h(previous.note)}</p>` : ''}</div>` : '';
  if (!commandDirectionReviewPending(direction)) return entry;
  const version = h(workRecord('direction:'+direction.id).signature);
  return `<section aria-label="Decision needed" class="cd-review">
    <h3>Accept this work or send it back?</h3>
    <div class="cd-review-actions"><button type="button" class="cd-primary" data-act="direction-accept" data-id="${h(direction.id)}" data-version="${version}">Accept work</button>
      <details class="cd-return"><summary>Return for more work</summary>
        <form data-submit="direction-return" data-id="${h(direction.id)}" data-version="${version}"><label class="cd-field">What should the team verify or change?
          <textarea name="guidance" minlength="5" maxlength="1500" required rows="2">${h(commandReturnDrafts.get(direction.id)||'')}</textarea></label>
          <p class="cd-error" role="alert" hidden></p>
          <button type="submit" class="cd-secondary">Return to team</button>
        </form></details>
    </div>${entry}</section>`;
}

function commandDirectDate(day) {
  if (!day || !/^\d{4}-\d\d-\d\d/.test(day)) return '';
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
    .format(new Date(day.slice(0,10) + 'T12:00:00Z'));
}

function commandWorkerToken(worker) {
  return `<span class="cd-worker-token cd-worker-${h(worker.id)}" aria-hidden="true">${ico(worker.icon || 'people',18)}</span>`;
}

function commandNotifyFields(selected) {
  return `<div class="cd-notify-options">${Object.entries(commandNotifyLabels).map(([id,label]) =>
    `<label class="cd-check"><input type="checkbox" name="notify" value="${id}"${commandDirectChecked(selected,id)}><span>${label}</span></label>`).join('')}</div>`;
}

function commandLockHint() {
  return `<span tabindex="0" role="img" class="cd-limit" aria-label="${commandOfficialLimit}" title="${commandOfficialLimit}">${ico('lock',15)}</span>`;
}

function commandDirectionForm(sheet) {
  const draft = sheet.draft || (sheet.draft = commandDirectionDraft(sheet.p || UI.priority));
  const choices = Object.values(C.workers);
  return `<div class="cd-sheet"><h2 id="sheet-heading">Give direction</h2>
    <form class="cd-form" data-submit="direction-submit">
      <label class="cd-field">Goal <textarea autofocus name="goal" maxlength="500" rows="2" required placeholder="What should the team accomplish?">${h(draft.goal)}</textarea></label>
      <label class="cd-field">Business priority<select name="priority">${Object.values(C.priorities).map(priority =>
        `<option value="${h(priority.id)}"${priority.id === draft.priority ? ' selected' : ''}>${h(priority.title)}</option>`).join('')}</select></label>
      <fieldset class="cd-fieldset"><legend>Workers</legend><div class="cd-worker-field">
        <div class="cd-worker-options">${choices.map(worker => `<label class="cd-worker-option"><input type="checkbox" name="workers" value="${h(worker.id)}"${commandDirectChecked(draft.workers,worker.id)}>
          ${commandWorkerToken(worker)}<span>${h(worker.name)}</span></label>`).join('')}</div>
        <button type="button" class="cd-link" data-act="directive-pick">${ico('target',16)}Pick on map</button>
      </div></fieldset>
      <label class="cd-field">Constraints <textarea name="constraints" maxlength="1500" rows="2" placeholder="For example, do not change production data.">${h(draft.constraints)}</textarea></label>
      <div class="cd-pair"><label class="cd-field">Deadline<input type="date" name="deadline" min="${h(commandNow().slice(0,10))}" value="${h(draft.deadline)}" required></label>
      <label class="cd-field">Autonomy level<select name="autonomy" aria-describedby="cd-autonomy-description">${C.levels.map(level =>
        `<option${level===draft.autonomy ? ' selected' : ''}>${h(level)}</option>`).join('')}</select></label></div>
      <div id="cd-autonomy-description" class="cd-permissions"><span class="cd-level-detail">${h(commandLevelDescriptions[draft.autonomy] || '')}</span>
        <div>${commandLockHint()}<span>${commandOfficialLimit}</span></div></div>
      <fieldset class="cd-fieldset"><legend>Notify me when</legend>${commandNotifyFields(draft.notify)}</fieldset>
      <p class="cd-error" role="alert" hidden></p>
      <div class="cd-actions"><button type="button" class="cd-secondary" data-act="close-sheet">Cancel</button>
        <button type="submit" class="cd-primary">Give direction</button></div>
    </form></div>`;
}

function commandDirectionDetail(sheet) {
  const direction = S.directions.find(item => item.id === sheet.id);
  if (!direction) return '<div class="cd-sheet"><h2 id="sheet-heading">Direction unavailable</h2><p>This direction is no longer in the workspace.</p></div>';
  const priority = C.priorities[direction.priority];
  const notifications = direction.notify.map(id => commandNotifyLabels[id]).filter(Boolean);
  const status = {working:'Working',needs:'Needs you',blocked:'Blocked',done:'Done'}[direction.status];
  const revising = direction.status === 'working' && direction.review?.choice === 'return';
  const result = !revising && typeof direction.result === 'string' ? direction.result : '';
  const logs = revising ? [] : direction.logIds || [];
  const history = direction.previousOutputs || [];
  const embedded = sheet.embedded || (UI.focusDirection===direction.id && !UI.sheet);
  return `<div class="cd-sheet"><p class="cd-overline">${h(priority.title)}</p><h2 id="sheet-heading">Team direction</h2>
    <p class="cd-goal">${h(direction.goal)}</p>
    ${commandDirectionReviewMarkup(direction)}
    ${status || result ? `<div class="cd-direction-status${result ? ' cd-output-finding' : ''}">${result ? '<small class="cd-finding-label">Worker finding</small>' : ''}
      ${status ? `<strong>${h(revising ? status : direction.produced || status)}${direction.fulfillment ? ' · '+h(direction.fulfillment) : ''}</strong>` : ''}
      ${result ? `<p>${h(result)}</p>` : ''}${logs.map(id => `<div class="cd-output-links">
        <button class="cd-link" type="button" data-act="log" data-p="${h(priority.id)}" data-id="record-${h(id)}">${ico('files',15)}View recorded work</button>
        <button class="cd-link" type="button" data-act="ask" data-p="${h(priority.id)}" data-id="record-${h(id)}">${ico('question',15)}Ask</button></div>`).join('')}</div>` : ''}
    ${history.length ? `<details class="cd-output-history"><summary>Previous work (${history.length})</summary>${history.slice().reverse().map(prior =>
      `<div class="cd-direction-status cd-output-finding"><small class="cd-finding-label">Worker finding</small>
        <strong>${h(prior.produced)}</strong><p>${h(prior.result)}</p>
        ${(prior.logIds || []).map(id => `<button class="cd-link" data-act="log" data-p="${h(priority.id)}" data-id="record-${h(id)}">View recorded work</button>`).join('')}
      </div>`).join('')}</details>` : ''}
    <dl class="cd-facts">
      <div><dt>Workers</dt><dd class="cd-inline-workers">${direction.workers.map(id => C.workers[id]).filter(Boolean).map(worker =>
        `<span>${commandWorkerToken(worker)}${h(worker.name)}</span>`).join('')}</dd></div>
      <div><dt>Constraints</dt><dd>${h(direction.constraints || 'No additional constraints specified.')}</dd></div>
      <div><dt>Deadline</dt><dd>${h(commandDirectDate(direction.deadline))}</dd></div>
      <div><dt>Autonomy</dt><dd>${h(direction.autonomy)} ${commandLockHint()}</dd></div>
      <div><dt>Notify me when</dt><dd>${h(notifications.join(' · ') || 'Notifications off')}</dd></div>
    </dl><div class="cd-actions"><a href="${h(workOpsInboxHref(priority.id,''))}">View in Work inbox</a>${embedded ? '' : '<button class="cd-secondary" type="button" data-act="close-sheet">Close</button>'}
    <button type="button" class="cd-primary" data-act="zoom" data-id="${h(priority.id)}">Show team on map</button></div></div>`;
}

function commandCatalogPriority(workerId) {
  const selected = C.priorities[UI.priority];
  if (selected?.workers.includes(workerId) || S.directions.some(item => item.priority === UI.priority && item.workers.includes(workerId))) return UI.priority;
  return Object.values(C.priorities).find(priority => priority.workers.includes(workerId))?.id || Object.keys(C.priorities)[0];
}

function commandWorkerCatalog() {
  return `<div class="cd-sheet"><h2 id="sheet-heading">Workers on the map</h2>
    <div class="cd-catalog">${Object.values(C.workers).map(worker =>
      `<button type="button" class="cd-catalog-row" data-act="worker" data-p="${h(commandCatalogPriority(worker.id))}" data-id="${h(worker.id)}">
        ${commandWorkerToken(worker)}<span><strong>${h(worker.name)}</strong><small>${h(worker.role)}</small></span>${ico('expand',16)}</button>`).join('')}</div>
    <div class="cd-actions"><a href="./operations.html#/workers">Open full worker catalog</a></div></div>`;
}

function commandWorkerLevels(sheet) {
  const worker = C.workers[sheet.id] || C.workers[UI.worker] || Object.values(C.workers)[0];
  return `<div class="cd-sheet"><p class="cd-overline">Worker autonomy</p><h2 id="sheet-heading">${h(worker.name)}</h2>
    <p class="cd-lead">${h(worker.role)}</p><div class="cd-levels">${C.actions.map(kind =>
      `<label class="cd-level"><span>${h(kind.label)} ${kind.official ? commandLockHint() : ''}</span>
        <select data-act="level-change" data-worker="${h(worker.id)}" data-kind="${h(kind.id)}" aria-label="${h(worker.name)} · ${h(kind.label)}">
        ${commandLevelsFor(kind.id).map(level => `<option${level===commandLevel(worker.id,kind.id) ? ' selected' : ''}>${h(level)}</option>`).join('')}</select>
      </label>`).join('')}</div><div class="cd-ladder">${C.levels.map((level,i) =>
      `<div><i aria-hidden="true" style="--cd-step:${i+1}"></i><span><strong>${h(level)}</strong> ${h(commandLevelDescriptions[level])}</span></div>`).join('')}</div>
    <div class="cd-actions"><button type="button" class="cd-secondary" data-act="close-sheet">Done</button></div></div>`;
}

function commandSettingsSheet() {
  return `<div class="cd-sheet"><h2 id="sheet-heading">Settings</h2><section class="cd-setting"><h3>Worker autonomy</h3>
    <div class="cd-setting-workers">${Object.values(C.workers).map(worker =>
      `<button type="button" class="cd-secondary" data-act="worker-level" data-id="${h(worker.id)}">${commandWorkerToken(worker)}${h(worker.name)}</button>`).join('')}</div></section>
    <form class="cd-setting" data-submit="change-notifications"><fieldset class="cd-fieldset"><legend>Notifications</legend>
      <p class="cd-small">Choose alerts for unassigned work and the defaults for new directions.</p>${commandNotifyFields(S.notifications)}</fieldset>
      <div class="cd-actions"><button type="submit" class="cd-primary">Save notifications</button></div></form></div>`;
}

function commandDirectSheet(sheet) {
  switch(sheet.type) {
    case 'direction': return commandDirectionForm(sheet);
    case 'direction-view': return commandDirectionDetail(sheet);
    case 'catalog': return commandWorkerCatalog();
    case 'settings': return commandSettingsSheet();
    case 'worker-level': return commandWorkerLevels(sheet);
    default: return null;
  }
}

function commandPickBar() {
  const pick = UI.pick;
  if (!pick) return '';
  const selectedNames = pick.workers.map(id => C.workers[id]?.name).filter(Boolean);
  return `<aside class="cd-pickbar" aria-label="Choose workers"><div><strong>Pick workers</strong>
    <span role="status">${h(selectedNames.length ? selectedNames.join(' · ') : 'Select a worker on the map.')}</span></div>
    <button type="button" class="cd-secondary" data-act="cancel-pick">Cancel</button>
    <button type="button" class="cd-primary" data-act="confirm-pick"${!pick.workers.length?' disabled':''}>Use selection</button></aside>`;
}

function commandFinishPick(confirmed) {
  const pick = UI.pick;
  if (!pick) return false;
  const draft = {...pick.draft,workers:confirmed ? [...pick.workers] : [...pick.draft.workers]};
  Object.assign(UI, pick.previous, {pick:null});
  render();
  openSheet('direction',draft.priority,'',{draft});
  return true;
}

function commandCancelPick() {
  return commandFinishPick(false);
}

function commandDirectAction(act, el) {
  if (act === 'direction-accept' || act === 'direction-return') {
    const id = el.dataset.id;
    const returning = act === 'direction-return';
    const note = returning ? String(new FormData(el).get('guidance')||'').trim() : '';
    try {
      const review = commandReviewDirection(id,returning ? 'return' : 'accept',note,el.dataset.version);
      commandReturnDrafts.delete(id);
      if (typeof cwNewEvents === 'function') cwNewEvents();
      render();
      if (returning) {
        openSheet('rule-prompt',review.priority,review.id,{
          suggestion:note,originLabel:'Returned work · ' + (S.directions.find(item => item.id === id)?.goal || 'Team direction')
        });
      }
    } catch (error) {
      const target = returning ? el.querySelector('.cd-error') : null;
      if (!target) throw error;
      target.hidden=false; target.textContent=error.message;
    }
    return true;
  }
  if (act === 'directive-pick') {
    const form = el.closest('form');
    if (!form || UI.sheet?.type !== 'direction') return true;
    const draft = commandDirectFormValues(form);
    const previous = {priority:UI.priority, zoom:UI.zoom, worker:UI.worker, focusDirection:UI.focusDirection};
    UI.pick = {draft,previous,priority:draft.priority,workers:[...draft.workers]};
    UI.priority = draft.priority; UI.zoom = true; UI.worker = null; UI.focusDirection = null;
    closeSheet();
    render();
    if (typeof document !== 'undefined') {
      cwJump('map-column');
      document.querySelector('#map-host [data-act="pick-worker"]')?.focus({preventScroll:true});
    }
    return true;
  }
  if (act === 'pick-worker') {
    if (!UI.pick || !C.workers[el.dataset.id]) return true;
    const id = el.dataset.id;
    const current = UI.pick.workers;
    UI.pick.workers = current.includes(id) ? current.filter(worker => worker !== id) : [...current,id];
    render();
    if (typeof document !== 'undefined') {
      const controls = document.querySelectorAll('#map-host [data-act="pick-worker"]');
      Array.from(controls).find(control => control.dataset.id === id)?.focus({preventScroll:true});
    }
    return true;
  }
  if (act === 'confirm-pick') return UI.pick?.workers.length ? commandFinishPick(true) : true;
  if (act === 'cancel-pick') { commandCancelPick(); return true; }
  if (act === 'direction-submit') {
    const input = commandDirectFormValues(el);
    const error = el.querySelector('.cd-error');
    try {
      if (!input.workers.length) throw new Error('Choose at least one worker.');
      const direction = commandGiveDirection(input);
      UI.priority = direction.priority; UI.worker = null; UI.zoom = false; UI.pick = null; UI.focusDirection = null;
      closeSheet();
      if (typeof cwSyncAddress === 'function') cwSyncAddress();
      render();
      if (typeof cwJump === 'function') cwJump('task-host');
    } catch (failure) {
      error.hidden = false; error.textContent = failure.message;
      if (!input.workers.length) el.querySelector('[name="workers"]')?.focus();
    }
    return true;
  }
  if (act === 'change-notifications') {
    commandSetNotifications(new FormData(el).getAll('notify').map(String));
    closeSheet();
    return true;
  }
  if (act === 'level-change') {
    if (el.tagName !== 'SELECT') return false;
    const {worker,kind} = el.dataset;
    if (!C.workers[worker] || !C.actions.some(action => action.id === kind)) return true;
    if (commandLevelsFor(kind).includes(el.value)) commandSetLevel(worker,kind,el.value);
    el.value = commandLevel(worker,kind);
    cwRenderMain();
    if (!UI.sheet) Array.from(document.querySelectorAll('select[data-act="level-change"]'))
      .find(select=>select.dataset.worker===worker && select.dataset.kind===kind)?.focus({preventScroll:true});
    return true;
  }
  return false;
}
