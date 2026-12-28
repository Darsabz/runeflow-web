// Drafts and the current question stay with their priority while the workspace updates.
const strategyExchangeSessions = new Map();
const strategyExampleQuestions = ['What changed?', 'Who is working on this?', 'What is still unverified?'];

function strategyExchangeSession(priorityId) {
  if (!strategyExchangeSessions.has(priorityId)) {
    strategyExchangeSessions.set(priorityId, {
      mode:'ask', ask:'', share:'', askTo:'', shareTo:'', lastQuestion:null, notesOpen:false
    });
  }
  return strategyExchangeSessions.get(priorityId);
}

function strategyNotes(priorityId) {
  const shared = (state.executive?.contextNotes || []).filter(note => note.priorityId === priorityId);
  if (!priorityId) return shared;
  const roomNotes = state.rooms.filter(room => room.priorityId === priorityId).flatMap(room =>
    (room.messages || []).filter(message => message.author === 'user' && message.type === 'note' &&
      message.id && message.text && Number.isFinite(message.at)).map(message => ({
      id:'room:' + room.id + ':' + message.id, priorityId, text:message.text, to:'', at:message.at, fromRoom:room.name
    }))
  );
  return [...shared, ...roomNotes].sort((a,b) => b.at - a.at);
}

function strategyValidateRecipient(priority, to) {
  if (to && !priority.teams.some(team => team.worker === to && W(to) && W(to).status !== 'Retired')) {
    throw new Error('Choose a worker on this team.');
  }
}

function strategyStoreNote(priorityId, input, to = '') {
  const priority = EXEC_PRIORITIES.find(item => item.id === priorityId);
  if (!priority) throw new Error('Choose an active priority.');
  strategyValidateRecipient(priority, to);
  const text = String(input ?? '').trim();
  if (!text || text.length > 1500) throw new Error('Enter a note of up to 1,500 characters.');
  const note = {id:uid(), priorityId, text, to, at:Date.now()};
  (executiveState().contextNotes ||= []).unshift(note);
  event('Leadership context shared for ' + priority.shortName, 'Collaboration');
  return note;
}

function strategyRunQuestion(priorityId, input, workerId = '') {
  const priority = EXEC_PRIORITIES.find(item => item.id === priorityId);
  if (!priority) throw new Error('Choose an active priority.');
  strategyValidateRecipient(priority, workerId);
  const text = String(input ?? '').trim();
  if (!text || text.length > 1500) throw new Error('Enter a question of up to 1,500 characters.');
  const result = strategyInterpret(priority, text, workerId);
  strategyExchangeSession(priorityId).lastQuestion = {text, workerId};
  return result;
}

function strategyNoteMarkup(note, assign = false) {
  const target = note.to ? W(note.to)?.name || 'Former team member' : 'Whole team';
  return `<div class="sx-note"><div class="sx-byline"><strong>Leadership to ${esc(target)}</strong>
      ${executiveReportTime(note.at)}</div>
    <p>${esc(note.text)}</p>${note.fromRoom ? `<small>Shared in ${esc(note.fromRoom)}</small>` : ''}
    ${assign ? button('Use for an assignment', 'strategy-note-assign', 'quiet sx-link', note.id) : ''}
  </div>`;
}

function strategyRoomContext(priority, room) {
  if (!priority || !room || priority.id !== room.priorityId) return '';
  const notes = strategyNotes(priority.id);
  if (!notes.length) return '';
  return `<section class="sx-room-context" aria-label="Leadership context">
    <h2>Leadership context</h2>${strategyNoteMarkup(notes[0])}
    ${notes.length > 1 ? `<details><summary>Earlier context (${notes.length - 1})</summary>
      ${notes.slice(1).map(note => strategyNoteMarkup(note)).join('')}</details>` : ''}
  </section>`;
}

function strategyAnswerMarkup(priority, question) {
  if (!question) return '';
  const result = strategyInterpret(priority, question.text, question.workerId);
  const sources = EXEC_PRIORITIES.flatMap(item => item.evidence).filter(source => result.sourceIds?.includes(source.id));
  const reports = (state.rooms || []).flatMap(room => room.reports || []).filter(report => result.reportIds?.includes(report.id));
  const directions = executiveDirections().filter(item => result.recordIds?.includes(item.id));
  const notes = EXEC_PRIORITIES.flatMap(item => strategyNotes(item.id)).filter(note => result.noteIds?.includes(note.id));
  const workItems = result.opsLinks || [];
  const count = sources.length + reports.length + directions.length + notes.length + workItems.length;
  const scoped = EXEC_PRIORITIES.find(item => item.id === result.priorityId);
  const asker = question.workerId ? W(question.workerId)?.name : '';
  return `<article class="sx-answer" aria-labelledby="sx-answer-heading">
    <div class="sx-answer-byline"><span>${asker ? esc(asker) + ' · ' : ''}${result.kind === 'portfolio' ? 'Across priorities' : ['workforce','operations'].includes(result.kind) ? 'Across your workforce' : esc(scoped?.shortName || priority.shortName)}</span>
      <button class="quiet sx-link" type="button" data-action="strategy-clear-answer" data-id="${esc(priority.id)}">Dismiss</button></div>
    <p class="sx-question">${esc(question.text)}</p><h3 tabindex="-1" id="sx-answer-heading">${esc(result.title)}</h3>
    <p class="sx-answer-text">${esc(result.answer)}</p>
    ${count ? `<details class="sx-records" data-section="sx-records"><summary id="sx-records-toggle">${count} supporting record${count === 1 ? '' : 's'}</summary>
      <div class="sx-citations">
        ${reports.map(report => button(esc(report.title), 'project-report-open', 'quiet sx-link', report.id, 'file')).join('')}
        ${sources.map(source => button(esc(source.title), 'exec-evidence', 'quiet sx-link', source.id, 'file')).join('')}
        ${directions.map(item => button('Leadership assignment · ' + executiveReportTime(item.created), 'exec-log-item', 'quiet sx-link', item.id)).join('')}
        ${notes.map(note => strategyNoteMarkup(note)).join('')}
        ${workItems.map(item => button(esc(item.label), item.action, 'quiet sx-link', item.id, 'file')).join('')}
      </div></details>` : ''}
    ${result.kind === 'unmatched' ? button('Use this as team context', 'strategy-reframe', 'quiet sx-link', priority.id) : ''}
  </article>`;
}

function strategyExchange(priority) {
  const session = strategyExchangeSession(priority.id);
  const sharing = session.mode === 'share';
  const to = sharing ? session.shareTo : session.askTo;
  const notes = strategyNotes(priority.id);
  const choices = priority.teams.filter(team => W(team.worker) && W(team.worker).status !== 'Retired');
  const targetLabel = sharing ? 'Share with' : 'Ask';
  return `<section class="sx-exchange" id="strategy-exchange" data-priority="${esc(priority.id)}" aria-labelledby="sx-heading">
    <header class="sx-head"><h2 id="sx-heading">Work with this team</h2>
      <div class="sx-modes" role="group" aria-label="How to work with the team">
        ${[['ask','Ask a question'],['share','Share context']].map(([mode,label]) => `<button type="button" id="sx-mode-${mode}"
          data-action="strategy-mode" data-id="${mode}" aria-pressed="${mode === session.mode}">${label}</button>`).join('')}
      </div></header>
    <form id="sx-form" class="sx-form" data-priority="${esc(priority.id)}">
      <label class="sx-to" for="sx-recipient"><span>${targetLabel}</span><select id="sx-recipient" name="to" aria-label="${targetLabel} team or worker">
        <option value="">Whole team</option>${choices.map(team => `<option value="${esc(team.worker)}" ${to === team.worker ? 'selected' : ''}>${esc(W(team.worker).name)} · ${esc(team.name)}</option>`).join('')}
      </select></label>
      <label class="sx-input-label" for="sx-text">${sharing ? 'Context for this priority' : 'Your question'}</label>
      <textarea id="sx-text" name="text" rows="2" required maxlength="1500" placeholder="${sharing ? 'What constraint, decision, or detail should the team carry into its work?' : 'Ask about a change, a worker’s findings, or the decision ahead.'}">${esc(session[session.mode])}</textarea>
      <div class="sx-compose-footer">${sharing ? '<span class="sx-hint">Saved with this priority for upcoming work.</span>' :
        `<div class="sx-prompts" aria-label="Suggested questions">${strategyExampleQuestions.map((question,i) => `<button type="button" class="sx-prompt" data-action="strategy-prompt" data-id="${i}">${question}</button>`).join('')}</div>`}
        <button class="primary sx-submit" id="sx-submit" type="submit">${sharing ? 'Save context' : 'Get briefing'}</button></div>
      <p class="sx-error" id="sx-error" role="alert"></p>
    </form>
    ${strategyAnswerMarkup(priority, session.lastQuestion)}
    ${notes.length ? `<details class="sx-notes" id="sx-notes" ${session.notesOpen ? 'open' : ''}><summary id="sx-notes-toggle">Shared context (${notes.length})</summary>
      ${notes.map(note => strategyNoteMarkup(note, true)).join('')}</details>` : ''}
  </section>`;
}

// Preserve an active control and selection when incoming work or another tab refreshes the page.
function strategyExchangeFocus() {
  if (typeof document === 'undefined') return null;
  const el = document.activeElement;
  const root = el?.closest?.('#strategy-exchange');
  if (!root || !el.id) return null;
  return {id:el.id, priority:root.dataset.priority, start:el.selectionStart, end:el.selectionEnd};
}

function strategyBindExchange(focus) {
  if (typeof document === 'undefined') return;
  const root = $('#strategy-exchange');
  if (!root) return;
  const form = root.querySelector('#sx-form');
  const session = strategyExchangeSession(root.dataset.priority);
  const input = form.elements.text;
  const recipient = form.elements.to;
  input.oninput = () => { session[session.mode] = input.value; };
  recipient.onchange = () => { session[session.mode + 'To'] = recipient.value; };
  form.onsubmit = strategyExchangeSubmit;
  const notes = root.querySelector('#sx-notes');
  if (notes) notes.ontoggle = () => { if (notes.isConnected) session.notesOpen = notes.open; };
  if (focus?.priority !== root.dataset.priority) return;
  const el = document.getElementById(focus.id);
  if (!el || !root.contains(el)) return;
  el.focus({preventScroll:true});
  if (el === input && Number.isInteger(focus.start)) el.setSelectionRange(focus.start, focus.end);
}

function strategyRefreshExchange(priority, focusId) {
  const root = $('#strategy-exchange');
  if (!root || root.dataset.priority !== priority.id) return;
  root.outerHTML = strategyExchange(priority);
  strategyBindExchange({priority:priority.id, id:focusId});
  if (focusId === 'sx-answer-heading' || focusId === 'sx-notes-toggle') {
    document.getElementById(focusId)?.scrollIntoView({block:'nearest'});
  }
}

function strategyExchangeSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const priority = EXEC_PRIORITIES.find(item => item.id === form.dataset.priority);
  if (!priority || priority !== executivePriority()) return;
  const session = strategyExchangeSession(priority.id);
  const text = form.elements.text.value;
  const to = form.elements.to.value;
  try {
    if (session.mode === 'share') {
      strategyStoreNote(priority.id, text, to);
      session.share = '';
      session.notesOpen = true;
      if (document.querySelector('#strategy-reading')) render();
      strategyRefreshExchange(priority, 'sx-notes-toggle');
      toast('Context saved for ' + (W(to)?.name || 'the team') + '.');
    } else {
      strategyRunQuestion(priority.id, text, to);
      session.ask = '';
      strategyRefreshExchange(priority, 'sx-answer-heading');
    }
  } catch (error) { form.querySelector('#sx-error').textContent = error.message; }
}

function strategyExchangeAction(action, id) {
  if (!['strategy-mode','strategy-prompt','strategy-note-assign','strategy-clear-answer','strategy-reframe','strategy-focus','strategy-ask-worker','strategy-share-worker'].includes(action)) return false;
  const priority = executivePriority();
  const session = strategyExchangeSession(priority.id);
  if (action === 'strategy-focus' || action === 'strategy-ask-worker' || action === 'strategy-share-worker') {
    if (action !== 'strategy-focus') {
      if (!priority.teams.some(team => team.worker === id && W(id) && W(id).status !== 'Retired')) return true;
      session.mode = action === 'strategy-share-worker' ? 'share' : 'ask';
      session[session.mode + 'To'] = id;
    }
    if (document.querySelector('#modal-root [role="dialog"]')) closeModal();
    strategyRefreshExchange(priority, 'sx-text');
    $('#strategy-exchange')?.scrollIntoView({block:'center'});
  } else if (action === 'strategy-note-assign') {
    const note = strategyNotes(priority.id).find(item => item.id === id);
    if (note) directionForm(priority.id, note.text);
  } else if (action === 'strategy-mode' && (id === 'ask' || id === 'share')) {
    session.mode = id;
    strategyRefreshExchange(priority, 'sx-text');
  } else if (action === 'strategy-prompt') {
    const question = strategyExampleQuestions[id];
    if (typeof question !== 'string') return true;
    strategyRunQuestion(priority.id, question, session.askTo);
    strategyRefreshExchange(priority, 'sx-answer-heading');
  } else if (action === 'strategy-clear-answer' && id === priority.id) {
    session.lastQuestion = null;
    strategyRefreshExchange(priority, 'sx-text');
  } else if (action === 'strategy-reframe' && id === priority.id && session.lastQuestion) {
    session.share = session.lastQuestion.text;
    session.shareTo = session.lastQuestion.workerId;
    session.lastQuestion = null;
    session.mode = 'share';
    strategyRefreshExchange(priority, 'sx-text');
  }
  return true;
}
