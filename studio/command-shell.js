'use strict';

const UI = {priority:'freshness', zoom:false, worker:null, pick:null, sheet:null, focusDirection:null, pings:{}, menu:false};
let visitBoundary = null;
let waitingCursor = null;
let opener = null;
let toastTimer;
let seenEvents = new Set();
let renderedWorkRevision;

function h(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

const cwGlyphs = {
  layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  bank:'<path d="m3 8 9-5 9 5zm2 12h14M7 10v7m5-7v7m5-7v7"/>',
  server:'<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M6 7.5h2m-2 9h2"/>',
  activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  files:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  people:'<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  shield:'<path d="m12 3 8 3v6c0 4-3.5 7.5-8 9-4.5-1.5-8-5-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 10h18"/>',
  signal:'<path d="M4 19v-4m5 4v-8m5 8V7m5 12V3"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  question:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.2 2.1C12.5 12 12 12.5 12 14m0 3h.01"/>',
  expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  minus:'<path d="M5 12h14"/>', plus:'<path d="M5 12h14m-7-7v14"/>',
  home:'<path d="m3 10 9-7 9 7v11h-7v-7h-4v7H3z"/>',
  brush:'<path d="m14 6 4 4M5 17l-1 4 4-1L21 7l-4-4z"/>',
  network:'<circle cx="5" cy="12" r="2.4"/><circle cx="18" cy="5" r="2.4"/><circle cx="18" cy="19" r="2.4"/><path d="m7 11 8.5-4.7M7 13l8.5 4.7"/>',
  money:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/>',
  database:'<ellipse cx="12" cy="5.7" rx="8" ry="3.3"/><path d="M4 6v12c0 4.5 16 4.5 16 0V6M4 12c0 4.5 16 4.5 16 0"/>',
  share:'<circle cx="5" cy="12" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m7.2 10.9 8.5-4.6m-8.5 6.8 8.5 4.6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v5.9l4.1 2.2"/>',
  more:'<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>', circle:'<circle cx="12" cy="12" r="8"/>',
  alert:'<path d="m12 3 10 17H2zM12 9v5m0 3h.01"/>', copy:'<rect x="8" y="8" width="12" height="13" rx="1"/><path d="M16 8V3H3v13h5"/>',
  link:'<path d="m10 14 4-4m-7 5-1 1a3 3 0 0 0 4 4l4-4a3 3 0 0 0 0-4m3-3 1-1a3 3 0 0 0-4-4l-4 4a3 3 0 0 0 0 4"/>',
  settings:'<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  flag:'<path d="M5 22V3m0 1c6-4 8 4 15 0v10c-7 4-9-4-15 0"/>',
  message:'<path d="M3 4h18v13H9l-5 4v-4H3zM7 9h10m-10 4h6"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.3 4.9-4.9 2.3 2.3-4.9z"/>',
  arrow:'<path d="m9 5 7 7-7 7"/>', book:'<path d="M3 5c4-2 6-1 9 1 3-2 5-3 9-1v14c-4-2-6-1-9 1-3-2-5-3-9-1zm9 1v14"/>'
};
function ico(name, size=18) {
  const alias = {pulse:'activity',users:'people',workers:'people',user:'people',pen:'brush',edit:'brush',file:'files',document:'files',finance:'money',chart:'signal',history:'clock',watch:'clock',chat:'message',external:'link',chevron:'arrow',bolt:'activity',broadcast:'signal',eye:'target',briefcase:'files',zoom:'expand',chevronDown:'arrow',credit:'database',payments:'bank',streaming:'activity',direction:'compass'};
  return `<svg aria-hidden="true" focusable="false" width="${Number(size)||18}" height="${Number(size)||18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${cwGlyphs[name]||cwGlyphs[alias[name]]||cwGlyphs.layers}</svg>`;
}

function commandToast(message) {
  const node = document.getElementById('cw-status');
  node.textContent = message;
  node.classList.toggle('on', Boolean(message));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.textContent=''; node.classList.remove('on'); },3600);
}
function cwTime(value) {
  const t = new Date(value);
  return Number.isFinite(+t) ? new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(t)+' UTC' : '';
}
function cwBar() {
  const n = commandWaitingItems().length;
  return `<div class="cw-brand"><span class="cw-brandmark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <div class="cw-product"><strong>RuneFlow</strong> Digital Workers</div></div>
    <a class="cw-operations-link" href="./operations.html#/workforce-operations">${ico('layers',17)}<span>Workforce Operations</span></a>
    <nav aria-label="Workspace controls">
      <button class="cw-wait" data-act="waiting" ${!n?'disabled':''} aria-label="${n} waiting on you"><span class="cw-count">${n}</span><span>Waiting on you</span></button>
      <button class="cw-since" data-act="since" title="Since you were away">${ico('clock')}<span>Since you were away</span></button>
      <button class="cw-direct" data-act="direction">${ico('compass')}<span>Give direction</span></button>
      <button class="cw-share" data-act="share" aria-label="Share" title="Share">${ico('share')}<span>Share</span></button>
      <button class="cw-more" data-act="menu" aria-label="More workspace options" aria-haspopup="true" aria-expanded="${UI.menu}" title="More workspace options">${ico('more',21)}</button>
    </nav>`;
}
function cwMenu() {
  return UI.menu ? `<nav class="cw-menu" aria-label="Workspace options">
    <div class="cw-menu-group" role="group" aria-label="Workforce Operations">
      <a href="./operations.html#/workers">${ico('people')} Worker catalog</a>
      <a href="./operations.html#/integrations">${ico('link')} Tool catalog</a>
      <a href="./operations.html#/agents">${ico('layers')} Agent library</a>
      <a href="./operations.html#/rooms">${ico('network')} Breakout Rooms</a>
      <a href="./operations.html#/analytics">${ico('chart')} Analytics</a>
    </div>
    <button data-act="catalog">${ico('target')} Workers on the map</button>
    <button data-act="rules" data-p="all">${ico('book')} How this team works</button>
    <button data-act="settings">${ico('settings')} Executive settings</button>
  </nav>` : '';
}
function cwHash() {
  const parts=new URLSearchParams();
  parts.set('priority',UI.priority);
  if (UI.zoom) parts.set('view','team');
  if (UI.worker) parts.set('worker',UI.worker);
  if (UI.focusDirection) parts.set('direction',UI.focusDirection);
  return '#'+parts.toString();
}
function cwSyncAddress() {
  try { history.replaceState(null,'',cwHash()); } catch {}
}
function cwRestoreFocusLink() {
  const params=new URLSearchParams(location.hash.slice(1));
  const p=params.get('priority');
  if (!Object.hasOwn(C.priorities,p)) return;
  UI.priority=p;UI.focusDirection=null;
  const w=params.get('worker');
  const direction=params.get('direction');
  if (direction && S.directions.some(item=>item.id===direction && item.priority===p)) UI.focusDirection=direction;
  UI.worker=!UI.focusDirection && cwTargetWorker(p,w)?w:null;
  UI.zoom=Boolean(UI.focusDirection||UI.worker)||params.get('view')==='team';
}
function cwTeam(priority) {
  if (UI.pick) return '';
  const open = commandOpen(priority.id);
  const directions = S.directions.filter(item=>item.priority===priority.id);
  const state = commandStatus(priority.id);
  const members = priority.workers.map(id=>{
    const worker=C.workers[id];
    const status=cmWorkerState(priority,id,open,state,directions);
    return `<button type="button" class="cw-member" data-act="worker" data-p="${h(priority.id)}" data-id="${h(id)}" aria-pressed="${id===UI.worker}">
      <span class="cw-member-icon" data-worker="${h(id)}">${ico(worker.icon,18)}</span>
      <span class="cw-member-name"><strong>${h(worker.name)}</strong><small>${h(worker.role)}</small></span>
      <span class="cw-member-state" data-state="${h(status)}">${h(CM_STATES[status] || 'Available')}</span>
    </button>`;
  });
  return `<section class="cw-team" aria-labelledby="cw-team-heading"><h2 id="cw-team-heading">Priority team</h2><div>${members.join('')}</div></section>`;
}
function cwDisclosureKey(detail) {
  return detail.dataset.briefSection || detail.querySelector('summary')?.textContent;
}
function cwRenderMain() {
  const oldPanel = document.getElementById('priority-panel');
  const key = UI.priority+':'+(UI.focusDirection||UI.worker||'');
  const savedDetails = new Map(oldPanel.dataset.key===key ? Array.from(oldPanel.querySelectorAll('details'), d=>[cwDisclosureKey(d),d.open]) : []);
  const mapHost=document.getElementById('map-host');
  const legendWasOpen=Boolean(mapHost.querySelector('.cm-legend[open]'));
  const mapKey=UI.pick?'pick':UI.zoom?'team:'+UI.priority:'world';
  const assignmentsWereOpen=mapHost.dataset.key===mapKey && Boolean(mapHost.querySelector('.cm-assignments[open]'));
  const day=new Date(commandClock());
  const dateText=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(day);
  document.getElementById('workspace-date').innerHTML=`${ico('calendar',15)}<time datetime="${day.toISOString().slice(0,10)}">${h(dateText)}</time>`;
  document.getElementById('command-bar').innerHTML=cwBar();
  mapHost.innerHTML=commandMap();
  mapHost.dataset.key=mapKey;
  const legend=mapHost.querySelector('details.cm-legend');
  if(legend && legendWasOpen)legend.open=true;
  const assignments=mapHost.querySelector('details.cm-assignments');
  if(assignments && assignmentsWereOpen)assignments.open=true;
  document.getElementById('pick-bar').innerHTML=commandPickBar()||'';
  document.getElementById('team-host').innerHTML=cwTeam(commandPriority(UI.priority));
  const direction=UI.focusDirection && S.directions.find(d=>d.id===UI.focusDirection && d.priority===UI.priority);
  document.getElementById('detail-label').textContent=direction?'Work packet':UI.worker?'Worker detail':'Decision brief';
  const taskHost=document.getElementById('task-host');
  taskHost.innerHTML=commandWorklist(UI.priority);
  taskHost.inert=Boolean(UI.pick);
  document.getElementById('work-details').inert=Boolean(UI.pick);
  if (direction) {
    const detail=commandDirectSheet({type:'direction-view',p:UI.priority,id:direction.id,embedded:true});
    oldPanel.innerHTML='<div class="cw-direction-detail">'+detail.replace('id="sheet-heading"','id="direction-heading"')+'</div>';
  } else oldPanel.innerHTML=commandPanel();
  oldPanel.dataset.key=key;
  for (const d of oldPanel.querySelectorAll('details')) {
    const id=cwDisclosureKey(d);
    if(savedDetails.has(id)) d.open=savedDetails.get(id);
  }
  document.getElementById('menu-host').innerHTML=cwMenu();
  renderedWorkRevision=S.updatedId;
}
function render() { cwRenderMain(); cwRenderSheet(); }
function cwJump(id) {
  const target=document.getElementById(id);
  if (!target) return;
  target.focus({preventScroll:true});
  target.scrollIntoView?.({block:'start'});
}
function cwFocus(p,w=null,zoom=true,landOnDecision=false) {
  if (!Object.hasOwn(C.priorities,p)) return;
  UI.priority=p; UI.focusDirection=null; UI.zoom=zoom; UI.worker=cwTargetWorker(p,w)?w:null;
  UI.menu=false; UI.sheet=null; UI.pick=null;
  cwSyncAddress(); render();
  cwJump(!zoom?'map-column':UI.worker || landOnDecision?'priority-panel':'task-host');
}
function openSheet(type,p=UI.priority,id='',extra={}) {
  if (!UI.sheet) opener=document.activeElement;
  UI.menu=false;
  UI.sheet={type,p:p||UI.priority,id:id||'',...extra};
  if (type==='choice') UI.sheet.signature=cwDecisionSignature(UI.sheet.p);
  document.getElementById('menu-host').innerHTML='';
  cwRenderSheet();
  const close=document.querySelector('#sheet-host .cw-dismiss');
  close?.focus({preventScroll:true});
}
function closeSheet() {
  UI.sheet=null;
  cwRenderSheet();
  if (opener?.isConnected) opener.focus({preventScroll:true});
  opener=null;
}
function cwDecisionSignature(pid) {
  return workRecord('priority:'+pid).signature;
}
function cwDecideSheet(sheet) {
  const p=commandPriority(sheet.p);
  const existing=S.decisions[p.id];
  const picked=p.options.find(o=>o.id===sheet.id);
  if (!picked) return `<h2 id="sheet-heading">Revise decision</h2><p>${h(p.decision)}</p>
    <div class="cw-choice-list">${p.options.map(o=>`<button data-act="decide" data-p="${p.id}" data-id="${h(o.id)}" ${o.id===existing?.optionId?'aria-current="true"':''}>${h(o.label)}${o.id===existing?.optionId?' · Current decision':''}</button>`).join('')}</div>`;
  const open=commandOpen(p.id);
  return `<h2 id="sheet-heading">${existing?'Revise decision':'Confirm decision'}</h2><p class="cw-sub">${h(p.title)}</p>
    <div class="cw-choice"><h3>${h(picked.label)}</h3><p>${h(picked.next)}</p></div>
    ${open.length && picked.official ? `<p class="cw-note">${ico('lock')} Source checks are outstanding. This records your direction. Any release of official records still needs the required test and human approval.</p>` : ''}
    <div class="cw-sheet-actions"><button data-act="close-sheet">Cancel</button><button class="cw-primary" data-act="save-choice" data-p="${h(p.id)}" data-id="${h(picked.id)}">Record decision</button></div>`;
}
function cwChoice(p,id) {
  commandReload();
  const priority=commandPriority(p);
  if (UI.sheet?.type==='choice' && UI.sheet.signature && cwDecisionSignature(p)!==UI.sheet.signature) {
    openSheet('choice',p);cwRenderMain();commandToast('The decision changed. Review the latest evidence and choices.');return;
  }
  const option=priority?.options.find(item=>item.id===id);
  if (!option) return;
  const before=S.decisions[p];
  const saved=commandDecide(p,id,UI.sheet?.type==='choice'?UI.sheet.signature:undefined);
  cwNewEvents();UI.focusDirection=null;
  UI.worker=UI.priority===p ? UI.worker : null;
  UI.priority=p;UI.zoom=true;
  cwSyncAddress();
  if ((before && before.optionId!==id) || (!before && !option.recommended)) {
    const rule=priority.ruleSuggestion || ({
      freshness:'Require a verified file comparison before releasing credit updates to lenders.',
      streaming:'Base event capacity commitments on witnessed playback tests in both regions.',
      payments:'Require a witnessed recovery test and matched ledger totals before releasing payments software.'
    })[p];
    openSheet('rule-prompt',p,saved.id,{suggestion:rule,originLabel:(before?'Revised decision: ':'Decision: ')+option.label});
  } else { closeSheet();commandToast('Decision recorded · '+saved.label); }
  cwRenderMain();
  if (!UI.sheet) document.getElementById('priority-panel').focus({preventScroll:true});
}

function cwCatchupGroups() {
  const boundary=visitBoundary?new Date(visitBoundary).getTime():-Infinity;
  const events=S.events.filter(event=>new Date(event.at).getTime()>boundary).slice().sort((a,b)=>+new Date(b.at)-+new Date(a.at));
  const waiting=commandWaitingItems().map(item=>({pid:item.priority,text:item.decision,actor:'Needs your decision',id:item.key,directionId:item.type==='direction'?item.id:''}));
  const group=(types,collapse=false)=>{
    const unique=new Set();
    return events.filter(e=>types.includes(e.type)).filter(e=>{
      const key=collapse?(e.directionId||e.p||e.priority):e.id;
      if(unique.has(key)) return false;
      unique.add(key);return true;
    }).map(e=>({pid:e.p||e.priority,text:e.text,actor:e.actor,at:e.at,id:e.id,directionId:e.directionId}));
  };
  return [
    ['Decisions waiting on you',waiting],['Decisions made',group(['decision'])],
    ['Status changes',group(['status','needs','done','direction'],true)],['New blockers',group(['blocked'],true)]
  ];
}
function cwSince() {
  const copy=visitBoundary?'Since your last visit · '+cwTime(visitBoundary):'Your first visit · current decisions and the latest recorded changes';
  return `<h2 id="sheet-heading">Since you were away</h2><p class="cw-sub">${h(copy)}</p>${cwCatchupGroups().map(([title,items])=>{
    const row=item=>`<button class="cw-catch-row" data-act="locate" data-p="${h(item.pid)}" data-id="${h(item.directionId||'')}"><span>${h(C.priorities[item.pid]?.title||'Workspace')} · ${h(C.workers[item.actor]?.name||item.actor||'Team')}${item.at?' · '+h(cwTime(item.at)):''}</span><strong>${h(item.text)}</strong></button>`;
    return `<section class="cw-catch-group"><h3>${title}<span>${items.length}</span></h3>
      ${items.length?items.slice(0,3).map(row).join(''):'<p class="cw-empty">None</p>'}
      ${items.length>3?`<details><summary>${items.length-3} earlier</summary>${items.slice(3).map(row).join('')}</details>`:''}</section>`;
  }).join('')}`;
}
function cwShareText() {
  const p=commandPriority(UI.priority), advice=commandAdvice(p.id);
  return [p.title,p.what,p.decision,'Team recommendation: '+advice.recommendation,
    S.decisions[p.id]?'Decision recorded: '+S.decisions[p.id].label:'',
    'Settled:',...commandSettled(p.id).map(item=>'• '+item.text),
    'Still open:',...commandOpen(p.id).map(item=>'• '+item.text+' '+item.resolve),
    'Sources:',...commandLogs(p.id).map(log=>'• '+log.source+' · '+log.at)].filter(Boolean).join('\n');
}
function cwShareAddress() {return new URL(cwHash(),location.href).href;}
function cwShare() {
  const url=cwShareAddress();
  return `<h2 id="sheet-heading">Share this view</h2><p class="cw-sub">${h(C.priorities[UI.priority].title)}${UI.worker?' · '+h(C.workers[UI.worker].name):''}</p>
    <label class="cw-field">Workspace link<input type="url" readonly value="${h(url)}"></label>
    <p class="cw-note">The link opens this map position. To share the findings and choices saved in this browser, copy the current brief.</p>
    <div class="cw-sheet-actions"><button data-act="copy-brief">${ico('files')}Copy current brief</button><button class="cw-primary" data-act="copy-view">${ico('copy')}Copy link</button></div>
    <div id="cw-share-manual"></div>`;
}
async function cwCopy(act) {
  const value=act==='copy-view'?cwShareAddress():cwShareText();
  try {await navigator.clipboard.writeText(value);commandToast(act==='copy-view'?'Workspace link copied.':'Current brief copied.');}
  catch {
    const slot=document.getElementById('cw-share-manual');
    if(slot){slot.innerHTML=`<label class="cw-field">Select and copy<textarea readonly rows="4">${h(value)}</textarea></label>`;slot.querySelector('textarea').select();}
  }
}
function cwDirectionFocus(pid,id) {
  const stored=S.directions.find(d=>d.id===id && d.priority===pid);
  if (!stored) return cwFocus(pid);
  UI.priority=pid;UI.zoom=true;UI.worker=null;UI.focusDirection=id;
  UI.menu=false;UI.sheet=null;UI.pick=null;
  cwSyncAddress();render();cwJump('priority-panel');
}
function cwRenderSheet() {
  const target=document.getElementById('sheet-host');
  const sheet=UI.sheet;
  if (!sheet) {
    target.innerHTML='';document.body.classList.remove('sheet-open');return;
  }
  let content=commandContextSheet(sheet)||commandDirectSheet(sheet);
  if (!content) {
    if (sheet.type==='since') content=cwSince();
    else if (sheet.type==='share') content=cwShare();
    else if (sheet.type==='choice') content=cwDecideSheet(sheet);
  }
  if (!content) {UI.sheet=null;target.innerHTML='';document.body.classList.remove('sheet-open');return;}
  target.innerHTML=`<div class="cw-scrim"><section class="cw-dialog" data-sheet="${h(sheet.type)}" role="dialog" aria-modal="true" aria-labelledby="sheet-heading">
      <button type="button" class="cw-dismiss" data-act="close-sheet" aria-label="Close panel">${ico('close',19)}</button>
      ${content}<p id="cw-error" role="alert"></p></section></div>`;
  document.body.classList.add('sheet-open');
}
function cwNewEvents(allowPing=true) {
  const added=S.events.filter(e=>!seenEvents.has(e.id));
  seenEvents=new Set(S.events.map(e=>e.id));
  if (!allowPing) return;
  for(const event of added) {
    if(event.notify && ['needs','blocked','done'].includes(event.type)) UI.pings[event.p||event.priority]=Date.now();
  }
}
function cwTargetWorker(p,w) {
  return Object.hasOwn(C.workers,w)&&(C.priorities[p].workers.includes(w)||S.directions.some(d=>d.priority===p&&d.workers.includes(w)));
}
function cwAction(act,el) {
  const id=el.dataset.id||'';
  const pid=el.dataset.p||UI.priority;
  if (commandContextAction(act,el)||commandDirectAction(act,el)) return;
  if (act==='jump-section') {
    if (['map-column','task-host','priority-panel'].includes(id)) cwJump(id);
    return;
  }
  if(act==='waiting'){
    const pending=commandWaitingItems();
    if(pending.length) {
      const at=pending.findIndex(item=>item.key===waitingCursor);
      const next=pending[(at+1)%pending.length];
      waitingCursor=next.key;
      if(next.type==='direction') cwDirectionFocus(next.priority,next.id); else cwFocus(next.priority,null,true,true);
    }
  } else if(act==='direction-view'||(act==='locate'&&id)) cwDirectionFocus(pid,id);
  else if(act==='zoom'||act==='locate') cwFocus(act==='zoom'?id:pid,null,true,act==='locate');
  else if(act==='worker') cwFocus(pid,id);
  else if(act==='back-brief') cwFocus(pid,null,true,true);
  else if(act==='zoom-out') cwFocus(UI.priority,null,false);
  else if(act==='more'||act==='menu'){
    UI.menu=!UI.menu;document.getElementById('menu-host').innerHTML=cwMenu();
    document.querySelector('[data-act="menu"]')?.setAttribute('aria-expanded',String(UI.menu));
    if(UI.menu)document.querySelector('.cw-menu a[href], .cw-menu button')?.focus();
  } else if(act==='close'||act==='close-sheet') closeSheet();
  else if(act==='decide'||act==='revise') openSheet('choice',pid,act==='decide'?id:'');
  else if(act==='save-choice') cwChoice(pid,id);
  else if(act==='assign') {
    commandAssign(pid,id);cwNewEvents();cwRenderMain();commandToast('Assigned to '+(C.workers[commandOpen(pid).find(x=>x.id===id)?.worker]?.name||'the team')+'.');
  } else if(act==='copy-view'||act==='copy-brief') return cwCopy(act);
  else if(['ask','log','source','lens','rules','edit-finding','dependency','direction','direction-view','catalog','settings','worker-level','since','share'].includes(act)) openSheet(act,pid,id);
}
function cwPerform(act,el) {
  try {cwAction(act,el);}
  catch(error) {
    const box=document.getElementById('cw-error');
    if(box) box.textContent=error.message||'This action could not be saved.';
    else commandToast(error.message||'This action could not be saved.');
  }
}
function cwRefresh() {
  const active=document.activeElement;
  const oldFocus=active?.dataset?.act;
  const oldId=active?.dataset?.id;
  const focusRegion=active?.closest?.('#team-host, #map-host, #priority-panel, #task-host, #command-bar') || document;
  const held=Boolean(document.querySelector('#sheet-host')?.contains(active));
  const changed=commandTick();
  if (!changed && renderedWorkRevision===S.updatedId) return;
  cwNewEvents();cwRenderMain();
  if(UI.sheet && ['since','choice','direction-view','rules','log','source'].includes(UI.sheet.type) &&
     !(UI.sheet.type==='direction-view' && held && active?.matches('textarea')))cwRenderSheet();
  if(!held && oldFocus) [...focusRegion.querySelectorAll('[data-act]')].find(el=>el.dataset.act===oldFocus&&el.dataset.id===oldId)?.focus({preventScroll:true});
}
function cwVisit() {
  visitBoundary=S.visitLast||null;
  commandMutate(s=>{s.visitLast=new Date(commandClock()).toISOString();});
}
// Restore bookmarks from the original single-page Operations workspace.
function cwForwardOperations() {
  const route = location.hash.replace(/^#\/?/, '').split('/')[0];
  const operationsRoutes = ['workforce-operations', 'workers', 'worker', 'builder', 'deployment', 'rooms', 'room', 'project-brief', 'inbox', 'activity', 'approvals', 'catalog', 'integrations', 'agents', 'analytics', 'settings', 'environments'];
  if (!operationsRoutes.includes(route)) return false;
  location.replace('./operations.html' + (location.search || '') + location.hash);
  return true;
}
function cwLandOnLinkedWork() {
  if (UI.zoom) cwJump(UI.worker || UI.focusDirection?'priority-panel':'task-host');
}
function cwBoot() {
  if (cwForwardOperations()) return;
  cwRestoreFocusLink();
  cwVisit();cwNewEvents(false);commandTick();cwNewEvents();render();cwLandOnLinkedWork();
  document.addEventListener('click',e=>{
    if(e.target.closest('.skip-link')) {
      e.preventDefault();
      cwJump(UI.pick?'map-column':'task-host');
      return;
    }
    const el=e.target.closest('[data-act]');
    if(el) {
      if(el.matches('select,option,input,textarea,form')||el.disabled) return;
      cwPerform(el.dataset.act,el);return;
    }
    if(e.target.classList.contains('cw-scrim')) closeSheet();
    if(UI.menu&&!e.target.closest('.cw-menu')) {UI.menu=false;cwRenderMain();}
  });
  document.addEventListener('input',e=>commandDirectInput(e.target));
  document.addEventListener('change',e=>{
    commandDirectInput(e.target);
    if(e.target.matches('select[data-act]')) cwPerform(e.target.dataset.act,e.target);
  });
  document.addEventListener('submit',e=>{
    if(!e.target.dataset.submit)return;
    e.preventDefault();cwPerform(e.target.dataset.submit,e.target);
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') {
      if(UI.sheet) closeSheet();
      else if(UI.pick) commandCancelPick();
      else if(UI.menu){UI.menu=false;cwRenderMain();document.querySelector('[data-act="menu"]')?.focus();}
      else if(UI.zoom){cwFocus(UI.priority,null,false);document.querySelector('#map-host [data-act="zoom"][data-id="'+UI.priority+'"]')?.focus({preventScroll:true});}
    }
    if(e.key==='Tab'&&UI.sheet) {
      const entries=[...document.querySelectorAll('.cw-dialog button:not(:disabled),.cw-dialog a[href],.cw-dialog summary,.cw-dialog input:not(:disabled),.cw-dialog select:not(:disabled),.cw-dialog textarea:not(:disabled)')].filter(el=>el.getClientRects().length);
      if(entries.length && e.shiftKey && document.activeElement===entries[0]){e.preventDefault();entries.at(-1).focus();}
      else if(entries.length&&!e.shiftKey&&document.activeElement===entries.at(-1)){e.preventDefault();entries[0].focus();}
    }
  });
  window.addEventListener('storage',e=>{
    if(e.key===COMMAND_KEY)cwRefresh();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)cwRefresh();});
  window.addEventListener('hashchange',()=>{if(cwForwardOperations()||!location.hash.startsWith('#priority='))return;UI.sheet=null;UI.pick=null;cwRestoreFocusLink();render();cwLandOnLinkedWork();});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){commandMutate(s=>{s.visitLast=new Date(commandClock()).toISOString();});}
    else {cwVisit();cwRefresh();}
  });
  window.setInterval(cwRefresh,1000);
}
document.addEventListener('DOMContentLoaded',cwBoot);
