// Workers receive a copy at the start of a project assignment. Workspace
// edits affect future copies and leave the original assignment context intact.
const PROJECT_PRACTICE_LIMIT = 6;
const PROJECT_STARTER_PRACTICES = [
  {
    id: 'practice-outcome', title: 'Lead with the customer outcome',
    text: 'Open a progress report with the customer or business outcome at stake. Explain how the finding changes the team’s next decision.',
    owner: 'Workspace leadership', source: 'Workspace starter guide', active: true
  },
  {
    id: 'practice-handoff', title: 'Make the handoff usable',
    text: 'Give the next owner the dated source, the remaining uncertainty and the condition that would let them act.',
    owner: 'Operations', source: 'Workspace starter guide', active: true
  }
];

function projectPracticeRecords() {
  return state.projectPractices ||= PROJECT_STARTER_PRACTICES.map(item => ({...item}));
}

function projectPracticesSnapshot() {
  return projectPracticeRecords().filter(item => item.active).slice(0, PROJECT_PRACTICE_LIMIT)
    .map(({id, title, text}) => ({id, title, text}));
}

function projectSavePractice(id, input) {
  const records = projectPracticeRecords();
  const current = id ? records.find(item => item.id === id) : null;
  if (id && !current) throw new Error('This practice is no longer available.');
  const draft = {active: input.active === true};
  for (const [key, label, min, max] of [
    ['title', 'Practice name', 3, 72], ['text', 'Guidance', 10, 300],
    ['owner', 'Owner', 2, 80], ['source', 'Source', 2, 120]
  ]) {
    const value = String(input[key] ?? '').trim();
    if (value.length < min || value.length > max) throw new Error(label + ' needs ' + min + '–' + max + ' characters.');
    draft[key] = value;
  }
  if (records.some(item => item.id !== id && item.title.toLowerCase() === draft.title.toLowerCase())) {
    throw new Error('Choose a name that distinguishes this practice from the others.');
  }
  if (draft.active && records.filter(item => item.active && item.id !== id).length >= PROJECT_PRACTICE_LIMIT) {
    throw new Error('Retire an active practice before enabling another. Workers can receive up to six practices.');
  }
  if (current && Object.keys(draft).every(key => current[key] === draft[key])) return current;
  const wasActive = current?.active;
  const created = !current;
  const record = current || {id: uid()};
  Object.assign(record, draft);
  if (created) records.push(record);
  const verb = created ? (record.active ? 'added and enabled' : 'added') :
    wasActive === record.active ? 'updated' : record.active ? 'enabled' : 'retired';
  event('Practice ' + verb + ' · ' + record.title + ' · ' + record.owner, 'Ways of working');
  return record;
}

function projectPracticesPanel() {
  const records = projectPracticeRecords();
  const active = records.filter(item => item.active);
  const inactive = records.filter(item => !item.active);
  const recent = state.events.filter(item => item.type === 'Ways of working').slice(0, 6);
  function practiceRow(item) {
    return `<div class="minirow"><div class="grow"><strong>${esc(item.title)}</strong>
      <p class="small">${esc(item.text)}</p><small>${esc(item.owner)} · ${esc(item.source)}</small></div>
      <div class="actions">${button('Edit','practice-edit','quiet',item.id)}
      ${button(item.active ? 'Retire' : 'Enable',item.active ? 'practice-retire' : 'practice-enable','secondary',item.id)}</div></div>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>Ways of working</h2>
    <p>Workers receive active company practices when they start a project assignment.</p></div>
    ${button('Add practice','practice-new','secondary','','plus')}</div>
    ${active.map(practiceRow).join('') || '<p class="muted small">No practices are active. Enable a company practice to give workers shared guidance on their next assignment.</p>'}
    ${inactive.length ? '<details class="op-space"><summary>Inactive practices (' + inactive.length + ')</summary>' + inactive.map(practiceRow).join('') + '</details>' : ''}
    ${recent.length ? '<details class="op-space"><summary>Recent changes</summary>' + recent.map(item => '<div class="minirow"><div class="grow"><strong>' + esc(item.text) + '</strong><small>' + esc(date(item.at)) + '</small></div></div>').join('') + '</details>' : ''}
    </section>`;
}

function projectPracticeForm(current) {
  const item = current || {};
  executiveModal(current ? 'Edit company practice' : 'Add company practice', `
    <form id="project-practice-form" class="ex-fields">
      <label class="field">Practice name<input name="title" required minlength="3" maxlength="72" value="${esc(item.title)}" placeholder="e.g. Write for the customer"></label>
      <label class="field">Guidance for the worker<textarea name="text" required minlength="10" maxlength="300" placeholder="Describe the habit a worker should apply.">${esc(item.text)}</textarea></label>
      <div class="fieldrow">
        <label class="field">Practice owner<input name="owner" required minlength="2" maxlength="80" value="${esc(item.owner)}" placeholder="Team or person"></label>
        <label class="field">Source<input name="source" required minlength="2" maxlength="120" value="${esc(item.source)}" placeholder="Handbook, standard or decision"></label>
      </div>
      <fieldset class="ex-options"><legend>Assignment context</legend><label><input name="active" type="checkbox" ${item.active ? 'checked' : ''}>
        Include in new project assignments</label></fieldset>
      <p class="form-error" id="practice-error" role="alert"></p>
      <div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save practice</button></div>
    </form>`);
  $('#project-practice-form').onsubmit = e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    try {
      projectSavePractice(item.id, {title:data.get('title'), text:data.get('text'), owner:data.get('owner'), source:data.get('source'), active:data.has('active')});
    } catch (error) {
      $('#practice-error').textContent = error.message;
      return;
    }
    closeModal(); render(); toast('Company practice saved.');
  };
}

function projectPracticeAction(action, id) {
  if (!['practice-new','practice-edit','practice-retire','practice-enable'].includes(action)) return false;
  if (action === 'practice-new') { projectPracticeForm(); return true; }
  const item = projectPracticeRecords().find(record => record.id === id);
  if (!item) { toast('This practice is no longer available.'); return true; }
  if (action === 'practice-edit') { projectPracticeForm(item); return true; }
  try { projectSavePractice(id, {...item, active: action === 'practice-enable'}); }
  catch (error) { toast(error.message); return true; }
  render(); toast(action === 'practice-enable' ? 'Practice enabled for new assignments.' : 'Practice retired from new assignments.');
  return true;
}
