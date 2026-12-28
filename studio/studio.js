'use strict';
const studioView = {layer:'work',filter:'all',zoom:1,inspector:false,tab:'brief'};
function studioOpsWorker(id) {
  let saved;
  try { saved=JSON.parse(localStorage.getItem('runeflow-public-preview-v2-workspace')); } catch {}
  const oid=WORK_OPERATIONS_WORKERS[id];
  return saved?.workers?.find(w=>w.id===oid) || window.SEED_WORKERS?.find(w=>w.id===oid);
}
function studioAgentNames(id) {
  const worker=studioOpsWorker(id);
  return (worker?.agents||[]).map(a=>(window.AGENTS||[]).find(item=>item.id===a)?.name||a);
}
function studioWorkerRecord(id) {
  const records=workRecords({worker:id}).filter(r=>studioView.filter==='all'||r.priority===studioView.filter);
  const order={needs:0,blocked:1,working:2,open:3,done:4};
  return records.sort((a,b)=>(order[a.status]??5)-(order[b.status]??5))[0];
}
function studioWorkerPriority(id) {
  return sfWorkerWork(id,studioView.filter).pid || UI.priority;
}
function studioStatus(status) {return ({needs:'Needs you',blocked:'Blocked',working:'Working',open:'Ready to assign',done:'Complete'})[status]||'Available';}
const studioOriginalBar=cwBar;
cwBar=function(){return studioOriginalBar().replace('<nav aria-label="Workspace controls">','<a class="st-classic" href="./executive.html">Executive brief</a><nav aria-label="Workspace controls">');};
commandMap=studioFloor;
const studioOriginalRender=cwRenderMain;
cwRenderMain=function(){studioOriginalRender();studioRefresh();};
const studioOriginalWorker=briefWorker;
briefWorker=function(pid,id){
  const work=sfWorkerWork(id,pid);
  let panel=studioOriginalWorker(pid,id).replace(/<span class="cb-status cb-status-[^"]+">[\s\S]*?<\/span>/,
    `<span class="cb-status cb-status-${h(work.status)}"><i aria-hidden="true">${work.status==='done'?'✓':''}</i>${h(SF_STATUS_LABELS[work.status]||'Available')}</span>`);
  if(work.kind==='priority' && !workWorkerWaiting(pid,id).length){
    panel=panel.replace('</header>',`</header><section class="cb-section st-current-focus"><h3 class="cb-label">Current focus</h3><p>${h(work.title)}</p>${briefButton(pid,'back-brief',pid,'Open project decision','cb-primary','layers')}</section>`);
  }
  return panel;
};
const studioOriginalContext=commandContextSheet;
commandContextSheet=function(sheet){
  if(sheet.type==='studio-skills')return `<h2 id="sheet-heading">Computer-use skill</h2>${workerSkillPanel(sheet.id||UI.worker||'nova',{priority:sheet.p,goal:studioWorkerRecord(sheet.id||UI.worker||'nova')?.title||'',constraints:'Use the assigned test environment. Request human approval before sending, publishing, or changing official records.'})}`;
  if(sheet.type==='studio-models')return studioModels(true);
  return studioOriginalContext(sheet);
};
function studioModels(dialog=false){return `<div class="st-models"><h2 ${dialog?'id="sheet-heading"':''}>Model runtime</h2><p>Configured intelligence for each worker. Connect a serving endpoint to execute model requests.</p>${Object.values(C.workers).map(w=>`<div class="st-model-row"><div>${ico(w.icon)}<strong>${h(w.name)}</strong></div><span>${h((studioOpsWorker(w.id)?.model||'Compatible reasoning').replace(/\s*·\s*demo/i,''))}</span><small>Runtime not connected</small></div>`).join('')}<a href="./operations.html#/environments">Open environments</a></div>`;}
function studioRefresh(){
  document.getElementById('studio-nav').innerHTML=[['home','Studio',null],['people','Workforce','workers'],['network','Rooms','rooms'],['layers','Catalog','catalog'],['signal','Analytics','analytics']].map(([icon,label,route])=>route?`<a href="./operations.html#/${route}" title="${label}">${ico(icon,21)}<span>${label}</span></a>`:`<button data-studio="reset" class="active" aria-label="Studio home">${ico(icon,21)}<span>${label}</span></button>`).join('')+`<button data-studio="skill" title="Computer-use skills">${ico('compass',21)}<span>Skills</span></button>`;
  document.getElementById('studio-toolbar').innerHTML=`<div class="st-layers" role="group" aria-label="Studio layers">${[['work','Work','layers'],['agents','Agents','network'],['models','Models','server']].map(([id,label,icon])=>`<button data-studio="layer" data-id="${id}" aria-pressed="${studioView.layer===id}">${ico(icon,16)}${label}</button>`).join('')}</div><label class="st-filter">Project<select id="studio-filter" aria-label="Filter studio by project"><option value="all">All priorities</option>${Object.values(C.priorities).map(p=>`<option value="${p.id}" ${studioView.filter===p.id?'selected':''}>${h(p.title)}</option>`).join('')}</select></label><button class="st-tools" data-studio="models">${ico('server',15)}Runtime <span>Unconnected</span></button>`;
  document.getElementById('studio-camera').innerHTML=`<button data-studio="zoom-out" aria-label="Zoom out studio">${ico('minus',16)}</button><button data-studio="fit" aria-label="Fit studio">${Math.round(studioView.zoom*100)}%</button><button data-studio="zoom-in" aria-label="Zoom in studio">${ico('plus',16)}</button>`;
  document.getElementById('map-host').style.setProperty?.('--studio-zoom',studioView.zoom);
  const focus=studioView.inspector||Boolean(UI.worker||UI.focusDirection||UI.zoom);
  document.getElementById('priority-panel').hidden=!focus||studioView.tab!=='brief';
  document.getElementById('studio-summary').hidden=focus;
  document.getElementById('studio-detail').hidden=!focus||studioView.tab==='brief';
  document.getElementById('detail-label').textContent=focus?(UI.worker?C.workers[UI.worker].name:'Project focus'):'Studio at a glance';
  document.getElementById('studio-context').innerHTML=focus?`<div class="st-context-tabs"><button data-studio="tab" data-id="brief" aria-pressed="${studioView.tab==='brief'}">${UI.worker?'Work':'Decision'}</button><button data-studio="tab" data-id="agents" aria-pressed="${studioView.tab==='agents'}">Agents</button><button data-studio="tab" data-id="skills" aria-pressed="${studioView.tab==='skills'}">Skills</button></div>`:'';
  const waiting=commandWaitingItems();
  document.getElementById('studio-summary').innerHTML=`<div class="st-summary-intro"><div class="st-attention-number">${waiting.length}<span>${waiting.length===1?'decision needs':'decisions need'} your attention</span></div><p>Select a worker’s desk to see their assignment, evidence, agents and skills.</p></div><div class="st-project-list">${Object.values(C.priorities).map(p=>`<button data-studio="priority" data-id="${p.id}"><span class="st-project-icon" data-status="${commandStatus(p.id)}">${ico(p.id==='freshness'?'database':p.id==='payments'?'bank':'signal',20)}</span><span><strong>${h(p.title)}</strong><small>${studioStatus(commandStatus(p.id))} · ${commandPriority(p.id).workers.length} workers</small></span>${ico('expand',14)}</button>`).join('')}</div><button class="st-computeruse-entry" data-studio="skill">${ico('compass',20)}<span><strong>Computer use</strong><small>Supervised computer-use skill</small></span><span class="st-new">New</span></button><div class="st-footnote">The studio reflects saved scenario work. Model runtimes and desktop control require a connected execution service.</div>`;
  if(focus && studioView.tab==='agents'){
    const ids=UI.worker?[UI.worker]:commandPriority(UI.priority).workers;
    document.getElementById('studio-detail').innerHTML=`<div class="st-agent-panel"><h3>Inside the team</h3><p>Specialist agents configured for these workers in Operations.</p>${ids.map(id=>`<section><strong>${h(C.workers[id].name)}</strong>${studioAgentNames(id).map(name=>`<div>${ico('network',15)}${h(name)}</div>`).join('')||'<p>No agents assigned.</p>'}<a href="${workOpsWorkerHref(id)}">Manage worker</a></section>`).join('')}</div>`;
  } else if(focus && studioView.tab==='skills')document.getElementById('studio-detail').innerHTML=workerSkillPanel(UI.worker||'nova',{priority:UI.priority,goal:studioWorkerRecord(UI.worker||'nova')?.title||''});
  document.getElementById('studio-workers').innerHTML=Object.values(C.workers).map(w=>{const rec=sfWorkerWork(w.id,studioView.filter);return `<button data-studio="worker" data-id="${w.id}" class="st-worker-tile ${UI.worker===w.id?'selected':''}" style="--worker-color:${({beacon:'#78b8ff',nova:'#63d7c1',muse:'#c4a0ff',ledger:'#f1c58a'})[w.id]}"><div class="st-worker-tile-top"><span class="st-person">${ico(w.icon,20)}</span><strong>${h(w.name)}</strong><span class="st-status" data-status="${rec?.status||'available'}">${h(SF_STATUS_LABELS[rec?.status]||'Available')}</span></div><p>${h(rec?.fullTitle||rec?.title||'Available for a new assignment')}</p><small>${studioAgentNames(w.id).length} agents${typeof workerSkillAttached==='function'&&workerSkillAttached(w.id,'computeruse')?' · Computer use assigned':''}</small></button>`;}).join('');
}
function studioAction(action,id){
  if(UI.pick) {
    if(action==='worker') commandDirectAction('pick-worker',{dataset:{id}});
    return;
  }
  if(action==='worker'){studioView.inspector=true;studioView.tab='brief';cwFocus(studioWorkerPriority(id),id);}
  else if(action==='priority'){studioView.inspector=true;studioView.tab='brief';cwFocus(id,null,true,true);}
  else if(action==='layer'){studioView.layer=['work','agents','models'].includes(id)?id:'work';cwRenderMain();}
  else if(action==='tab'){studioView.tab=['brief','agents','skills'].includes(id)?id:'brief';studioRefresh();}
  else if(action==='close-focus'||action==='reset'){studioView.inspector=false;studioView.tab='brief';UI.worker=null;UI.zoom=false;UI.focusDirection=null;cwSyncAddress();cwRenderMain();}
  else if(action==='models')openSheet('studio-models');
  else if(action==='skill')openSheet('studio-skills',UI.priority,UI.worker||'nova');
  else if(action==='evidence'){const log=commandLogs(UI.priority).at(-1);if(log)openSheet('log',UI.priority,'record-'+log.id);}
  else if(['zoom-in','zoom-out','fit'].includes(action)){studioView.zoom=action==='fit'?1:Math.min(1.6,Math.max(.7,studioView.zoom+(action==='zoom-in'?.15:-.15)));document.getElementById('map-host').style.setProperty?.('--studio-zoom',studioView.zoom);studioRefresh();}
}
const studioOriginalJump=cwJump;
cwJump=function(id){
  if(id==='map-column'){studioOriginalJump(id);return;}
  if(id==='task-host' && !UI.zoom){document.querySelector('.st-task-drawer')?.setAttribute('open','');studioOriginalJump(id);return;}
  studioView.inspector=true;studioView.tab='brief';studioRefresh();
  document.getElementById('priority-panel').focus({preventScroll:true});
  if(window.matchMedia('(max-width: 1000px)').matches)document.getElementById('work-details').scrollIntoView?.({block:'start'});
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-studio]');if(el)studioAction(el.dataset.studio,el.dataset.id);});
document.addEventListener('change',e=>{if(e.target.id==='studio-filter'){studioView.filter=e.target.value;UI.priority=Object.hasOwn(C.priorities,e.target.value)?e.target.value:UI.priority;UI.worker=null;UI.zoom=false;studioView.inspector=false;cwSyncAddress();cwRenderMain();}});
window.addEventListener('worker-skills-changed',()=>{document.getElementById('map-host').innerHTML=studioFloor();});
window.addEventListener('storage',e=>{if(e.key==='runeflow-public-preview-v2-workspace')cwRenderMain();});
