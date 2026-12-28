'use strict';

// Skills describe methods of work independently of integration connection status.
const WORKER_SKILLS_KEY = 'runeflow-public-preview-skills-v1';
const workerSkillRegistry = Object.freeze({
  computeruse: Object.freeze({
    id:'computeruse', name:'Computer use', provider:'OpenAI-compatible tooling', mode:'Supervised handoff',
    description:'Prepare a worker assignment for supervised browser and desktop work in an isolated execution environment.',
    source:'https://developers.openai.com/api/docs/guides/tools-computer-use',
    setup:'https://developers.openai.com/api/docs/guides/tools-computer-use'
  })
});

function workerSkillEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function workerSkillCanonical(id) {
  return typeof WORK_OPERATIONS_WORKERS !== 'undefined' && WORK_OPERATIONS_WORKERS[id] || id;
}
function workerSkillPerson(id) {
  const canonical=workerSkillCanonical(id);
  if (typeof state !== 'undefined') {
    const worker=state.workers.find(item=>item.id===canonical);
    if (worker) return {id:canonical,name:worker.name,role:worker.role,mission:worker.mission};
  }
  const short=typeof WORK_OPERATIONS_WORKERS !== 'undefined' ? Object.keys(WORK_OPERATIONS_WORKERS).find(key=>WORK_OPERATIONS_WORKERS[key]===canonical) : id;
  if (typeof C !== 'undefined' && C.workers[short]) {
    const worker=C.workers[short];
    return {id:canonical,name:worker.name,role:worker.role,mission:worker.about || ''};
  }
  return null;
}
function workerSkillPeople() {
  if (typeof state !== 'undefined') return state.workers.map(worker=>workerSkillPerson(worker.id));
  return Object.keys(C.workers).map(workerSkillPerson);
}
function workerSkillRead() {
  try {
    const stored=JSON.parse(localStorage.getItem(WORKER_SKILLS_KEY));
    if (stored?.version===1 && stored.assignments && Array.isArray(stored.handoffs)) return stored;
  } catch {}
  return {version:1,assignments:{},handoffs:[]};
}
function workerSkillSave(change) {
  const current=workerSkillRead();
  change(current);
  localStorage.setItem(WORKER_SKILLS_KEY,JSON.stringify(current));
  if (typeof CustomEvent==='function') window.dispatchEvent(new CustomEvent('worker-skills-changed'));
  return current;
}
function workerSkillAttached(workerId,skillId='computeruse') {
  const assigned=workerSkillRead().assignments[workerSkillCanonical(workerId)];
  return Array.isArray(assigned) && assigned.includes(skillId);
}
function workerSkillSet(workerId,skillId,enabled) {
  const person=workerSkillPerson(workerId);
  if (!person || !workerSkillRegistry[skillId]) throw new Error('Choose an existing worker and skill.');
  return workerSkillSave(store=>{
    const assigned=store.assignments[person.id];
    const skills=new Set(Array.isArray(assigned)?assigned:[]);
    if (enabled) skills.add(skillId); else skills.delete(skillId);
    store.assignments[person.id]=Array.from(skills);
  });
}
function workerSkillContext(workerId,context={}) {
  const person=workerSkillPerson(workerId);
  const priority=typeof C!=='undefined' && C.priorities[context.priority] ? commandPriority(context.priority) : null;
  const short=typeof WORK_OPERATIONS_WORKERS!=='undefined' ? Object.keys(WORK_OPERATIONS_WORKERS).find(id=>WORK_OPERATIONS_WORKERS[id]===person?.id) : workerId;
  const records=typeof workRecords==='function' ? workRecords({worker:short||'',priority:priority?.id||''}) : [];
  const active=records.find(item=>item.workers.includes(short) && ['working','open','blocked'].includes(item.status));
  return {
    priority:priority?.id||'',
    goal:context.goal || active?.title || (priority ? 'Prepare a reviewable update for '+priority.title+'.' : person?.mission || ''),
    context:priority?.what || person?.role || '',
    constraints:context.constraints || 'Prepare drafts and observations. Ask the human before sending, publishing, changing official records, or making infrastructure changes.'
  };
}
function workerSkillPanel(workerId='',context={}) {
  const e=workerSkillEscape,skill=workerSkillRegistry.computeruse;
  const person=workerSkillPerson(workerId);
  const values=workerSkillContext(person?.id||'',context);
  const attached=person && workerSkillAttached(person.id);
  const people=workerSkillPeople();
  const handoffs=workerSkillRead().handoffs.filter(item=>!person || item.worker===person.id).slice(-3).reverse();
  return `<section class="ws-skill-host" data-skill-worker="${e(person?.id||'')}" data-skill-priority="${e(values.priority)}">
    <header class="ws-heading"><div class="ws-symbol" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4m-3-10 3 5 2-3 3-1z"/></svg></div><div><span class="ws-provider">COMPUTER USE · SUPERVISED</span><h3>Computer use</h3></div><span class="ws-mode">Supervised handoff</span></header>
    <p class="ws-description">${e(skill.description)}</p>
    <div class="ws-availability"><span class="ws-availability-mark" aria-hidden="true"></span><div><strong>Execution service required</strong><p>This workspace prepares a bounded instruction packet. A server-side model and isolated browser or desktop must execute it and return evidence. No computer is connected here.</p></div></div>
    ${person?`<div class="ws-assigned"><span>${e(person.name)} · ${e(person.role)}</span><button type="button" data-skill-action="toggle" data-skill-worker="${e(person.id)}" aria-pressed="${Boolean(attached)}">${attached?'Remove skill':'Assign skill'}</button></div>`:`<div class="ws-assign-form"><label>Assign to a worker<select name="skill-worker">${people.map(worker=>`<option value="${e(worker.id)}">${e(worker.name)} · ${e(worker.role)}</option>`).join('')}</select></label><button type="button" data-skill-action="assign">Assign skill</button></div>`}
    ${attached?`<details class="ws-handoff" open><summary>Prepare a desktop task</summary><label>Goal<textarea name="skill-goal" rows="2" maxlength="2000">${e(values.goal)}</textarea></label><label>Constraints<textarea name="skill-constraints" rows="2" maxlength="2000">${e(values.constraints)}</textarea></label><div class="ws-buttons"><button type="button" data-skill-action="prepare">Prepare handoff</button><a href="${skill.setup}" target="_blank" rel="noopener noreferrer">Runtime documentation</a></div><div class="ws-prepared" aria-live="polite"></div></details>`:''}
    ${handoffs.length?`<details class="ws-history"><summary>Prepared handoffs · ${handoffs.length}</summary>${handoffs.map(item=>`<div class="ws-history-row"><strong>${e(item.goal)}</strong><span>${e(workerSkillPerson(item.worker)?.name||'Worker')} · Prepared ${e(new Date(item.at).toLocaleDateString())}</span><button type="button" data-skill-action="recopy" data-handoff-id="${e(item.id)}">Copy instructions</button></div>`).join('')}<p>Prepared handoffs are instruction packets. Completion is verified in the destination app.</p></details>`:''}
    <p class="ws-footnote">Direct runtime connection is unavailable in this build. Assigning this skill saves worker configuration in this browser.</p>
    <a class="ws-source" href="${skill.source}" target="_blank" rel="noopener noreferrer">Computer-use documentation</a>
    <p class="ws-feedback" role="status"></p>
  </section>`;
}
function workerSkillHandoff(workerId,context={}) {
  const person=workerSkillPerson(workerId);
  if (!person || !workerSkillAttached(person.id)) throw new Error('Assign Computer use to this worker first.');
  const goal=String(context.goal||'').trim(),constraints=String(context.constraints||'').trim();
  if (!goal || goal.length>2000) throw new Error('Add a goal of up to 2,000 characters.');
  if (!constraints || constraints.length>2000) throw new Error('Add constraints of up to 2,000 characters.');
  const values=workerSkillContext(person.id,context);
  const at=new Date().toISOString();
  const handoff={id:typeof crypto.randomUUID==='function'?crypto.randomUUID():String(Date.now()),worker:person.id,skill:'computeruse',goal,constraints,at,status:'prepared'};
  handoff.instructions=[
    'Desktop task for '+person.name+' ('+person.role+')',
    'Goal\n'+goal,
    'Context\n'+values.context,
    'Constraints\n'+constraints,
    'Human approval\nPause and ask before sending messages, publishing content, changing official records, making purchases, or changing infrastructure. The human will supervise the session.',
    'Return evidence\nSummarize the completed steps, unresolved questions and exact changes. Provide links to the source records and created artifacts. Label any unverified finding. Return the result to the worker assignment for review.'
  ].join('\n\n');
  workerSkillSave(store=>{store.handoffs.push(handoff);store.handoffs=store.handoffs.slice(-100);});
  return handoff;
}
async function workerSkillCopy(text,host) {
  try {await navigator.clipboard.writeText(text);return true;}
  catch {
    const place=host.querySelector('.ws-prepared') || host.querySelector('.ws-feedback');
    if(place)place.innerHTML=`<label>Copy these instructions<textarea readonly rows="7">${workerSkillEscape(text)}</textarea></label>`;
    return false;
  }
}
async function workerSkillAction(action,el) {
  const host=el.closest('.ws-skill-host');
  if(!host)return false;
  const worker=el.dataset.skillWorker || host.dataset.skillWorker;
  const priority=host.dataset.skillPriority;
  try {
    if(action==='toggle' || action==='assign') {
      const id=action==='assign'?host.querySelector('[name="skill-worker"]').value:worker;
      const enable=action==='assign'||!workerSkillAttached(id);
      workerSkillSet(id,'computeruse',enable);
      host.outerHTML=workerSkillPanel(id,{priority});
    } else if(action==='prepare') {
      const handoff=workerSkillHandoff(worker,{priority,goal:host.querySelector('[name="skill-goal"]').value,constraints:host.querySelector('[name="skill-constraints"]').value});
      host.querySelector('.ws-prepared').innerHTML=`<div class="ws-ready"><strong>Handoff ready</strong><p>Copy the instructions to your supervised execution service. Review its actions and return verified results to the assignment.</p><button type="button" data-skill-action="recopy" data-handoff-id="${workerSkillEscape(handoff.id)}">Copy instructions</button></div>`;
      host.querySelector('.ws-feedback').textContent='Instruction packet saved. Desktop execution has not started.';
    } else if(action==='recopy') {
      const handoff=workerSkillRead().handoffs.find(item=>item.id===el.dataset.handoffId);
      if(!handoff)throw new Error('This handoff is no longer available. Prepare a new one.');
      const copied=await workerSkillCopy(handoff.instructions,host);
      if(copied)host.querySelector('.ws-feedback').textContent='Instructions copied. Paste them into Computer use on your Mac.';
    } else return false;
  } catch(error) {
    const feedback=host.querySelector('.ws-feedback');
    if(feedback)feedback.textContent=error.message || 'The skill change could not be saved.';
  }
  return true;
}
if(typeof document!=='undefined') document.addEventListener('click',event=>{
  const button=event.target.closest('[data-skill-action]');
  if(button){event.preventDefault();workerSkillAction(button.dataset.skillAction,button);}
});
if(typeof window!=='undefined') window.addEventListener('storage',event=>{
  if(event.key!==WORKER_SKILLS_KEY || typeof route==='undefined' || typeof render!=='function')return;
  const skillsVisible=route==='catalog' && catalogSection==='skills' || route==='worker' && tabName==='agents';
  if(skillsVisible && !document.activeElement?.closest?.('.ws-handoff')) render();
});
