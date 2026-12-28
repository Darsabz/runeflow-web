'use strict';
// Synthetic enterprise telemetry is isolated from saved executive work and integrations.
const enterpriseView={scope:'company',layer:'work',selected:null,attention:false};
const enterpriseFormat=n=>Number(n||0).toLocaleString('en-US');
const enterpriseIsCore=()=>Boolean(UI.worker||UI.zoom||UI.pick||UI.focusDirection||studioView.inspector||enterpriseView.scope==='core');
const enterpriseBaseMap=commandMap;
commandMap=function(){
  if(enterpriseIsCore())return enterpriseBaseMap().replaceAll('Runtime not connected','Simulated runtime').replaceAll('Not connected','Simulation active').replaceAll('No inference session','Inference · simulated');
  return enterpriseMap(esSnapshot(),enterpriseView);
};
const enterpriseBaseRefresh=studioRefresh;
studioRefresh=function(){enterpriseBaseRefresh();enterpriseRefresh();};
const enterpriseBaseAction=studioAction;
studioAction=function(action,id){
  if(!UI.pick&&action==='reset'){enterpriseAction('company');return;}
  if(!UI.pick&&action==='close-focus'&&!enterpriseIsCore()){
    if(enterpriseView.selected){enterpriseView.selected=null;cwRenderMain();}
    else enterpriseAction('company');
    return;
  }
  return enterpriseBaseAction(action,id);
};
const enterpriseBaseSheet=commandContextSheet;
commandContextSheet=function(sheet){
  if(sheet.type==='enterprise-runtime')return enterpriseRuntime();
  if(sheet.type==='enterprise-connections')return enterpriseConnections();
  if(sheet.type==='enterprise-search')return enterpriseSearch();
  if(sheet.type==='enterprise-desktop')return desktopSimMarkup();
  if(sheet.type==='enterprise-review')return enterpriseReview(sheet.id);
  return enterpriseBaseSheet(sheet);
};
function enterpriseRefresh(){
  const snap=esSnapshot(),core=enterpriseIsCore(),dept=ES.teams.find(t=>t.id===enterpriseView.scope);
  document.body.classList.toggle('es-core',core);
  document.body.classList.toggle('es-company',!core&&!dept);
  document.body.classList.toggle('es-department',!core&&Boolean(dept));
  document.body.classList.toggle('es-paused',snap.paused);
  document.body.style.setProperty?.('--es-speed',snap.speed);
  document.body.classList.toggle('es-attention',enterpriseView.attention);
  document.getElementById('enterprise-controls').innerHTML=`<span class="ee-sim-state" title="Synthetic telemetry and connections. No external systems are accessed."><i></i>Simulation ${snap.paused?'paused':'running'}</span><div class="ee-playback"><button data-enterprise="pause" aria-label="${snap.paused?'Resume':'Pause'} enterprise simulation">${snap.paused?'▶':'Ⅱ'}</button><button data-enterprise="speed" data-id="1" aria-pressed="${snap.speed===1}">1×</button><button data-enterprise="speed" data-id="4" aria-pressed="${snap.speed===4}">4×</button></div>`;
  document.getElementById('enterprise-metrics').innerHTML=`${enterpriseMetric('total','Digital workers',snap.total,'people')}${enterpriseMetric('working','Working autonomously',snap.working,'activity')}${enterpriseMetric('completed','Outputs verified',snap.completed,'check')}<button class="ee-metric ee-fabric-metric" data-enterprise="connections"><span>${ico('network',17)} Execution fabric</span><strong>${snap.tools.filter(t=>t.connected).length}<small>services connected</small></strong><div class="ee-mini-bars">${Array.from({length:22},(_,i)=>`<i style="--h:${25+(i*29)%70}%;--d:${i*.13}s"></i>`).join('')}</div></button>`;
  const toolbar=document.getElementById('studio-toolbar');
  if(core){
    toolbar.innerHTML=toolbar.innerHTML.replace('<span>Unconnected</span>','<span>Simulation</span>').replace('data-studio="models"','data-enterprise="runtime"');
    toolbar.insertAdjacentHTML('afterbegin',`<button class="ee-back" data-enterprise="company">${ico('layers',16)}Enterprise</button>`);
    document.getElementById('enterprise-breadcrumb').innerHTML=`<button data-enterprise="company">Enterprise</button><span>/</span><strong>Priority team</strong><span class="ee-breadcrumb-note">Assignments linked to Operations</span>`;
  }else{
    toolbar.innerHTML=`<div class="st-layers" role="group" aria-label="Enterprise layers">${[['work','Work','activity'],['agents','Agents','network'],['models','Models','server'],['tools','Tools','link']].map(([id,label,icon])=>`<button data-enterprise="layer" data-id="${id}" aria-pressed="${enterpriseView.layer===id}">${ico(icon,16)}${label}</button>`).join('')}</div><button class="ee-attention" data-enterprise="attention" aria-pressed="${enterpriseView.attention}">${ico('target',16)}Attention lens</button><div class="ee-toolbar-spacer"></div><button class="ee-search" data-enterprise="search">${ico('people',16)}Find worker</button><label class="ee-scale">Workforce scale<select id="enterprise-scale" aria-label="Simulated workforce size">${[384,1248,12480].map(n=>`<option value="${n}" ${snap.total===n?'selected':''}>${enterpriseFormat(n)} workers</option>`).join('')}</select></label>`;
    document.getElementById('enterprise-breadcrumb').innerHTML=`<button data-enterprise="company" ${!dept?'aria-current="page"':''}>Enterprise</button>${dept?`<span>/</span><strong>${h(dept.name)}</strong>`:'<span>/</span><strong>All departments</strong>'}<span class="ee-breadcrumb-note">${dept?'Select a worker to inspect their assignment':'Select a department to zoom in'}</span>`;
    const sidebar=Boolean(dept);
    document.getElementById('priority-panel').hidden=true;
    document.getElementById('studio-summary').hidden=!sidebar;
    document.getElementById('studio-detail').hidden=true;
    document.getElementById('studio-context').innerHTML='';
    if(sidebar){
      document.getElementById('detail-label').textContent=enterpriseView.selected?'Worker focus':'Department focus';
      document.getElementById('studio-summary').innerHTML=enterpriseView.selected?enterpriseWorker(enterpriseView.selected):enterpriseDepartment(dept.id);
    }
  }
  if(core&&UI.worker){document.getElementById('studio-context').insertAdjacentHTML('beforeend',`<button class="ee-session-entry" data-enterprise="desktop" data-id="${h(UI.worker)}">${ico('compass',17)}<span><strong>Open ${h(C.workers[UI.worker].name)}’s desktop</strong><small>Inspect a complete simulated assignment</small></span><b>↗</b></button>`);}
  document.getElementById('enterprise-insights').innerHTML=enterpriseInsights(snap);
  document.getElementById('studio-camera').innerHTML=core?document.getElementById('studio-camera').innerHTML:`<span class="ee-map-scale">${dept?'INDIVIDUAL WORKERS':'AGGREGATED WORKFORCE'}</span><button data-enterprise="core">${ico('people',16)}Core team</button><button data-enterprise="company" aria-label="Fit enterprise view">${ico('expand',16)}</button>`;
}
function enterpriseMetric(field,label,value,icon){return `<div class="ee-metric"><span>${ico(icon,17)}${label}</span><strong data-es-global="${field}">${enterpriseFormat(value)}</strong><svg class="ee-spark" viewBox="0 0 140 30" aria-hidden="true"><path d="M0 27L10 22L20 25L30 17L40 19L50 10L60 16L70 10L80 12L90 5L100 9L110 4L120 7L140 1"/></svg></div>`;}
function enterpriseMix(team){return `<div class="ee-work-mix" aria-label="${team.working} working, ${team.available} available, ${team.blocked} blocked, ${team.needs} policy holds">${['working','available','blocked','needs'].map(state=>`<i class="ee-mix-${state}" style="width:${team[state]/team.total*100}%"></i>`).join('')}</div><div class="ee-mix-legend"><span><i class="ee-mix-working"></i><b data-es-team="${h(team.id)}" data-es-field="working">${enterpriseFormat(team.working)}</b> working</span><span><i class="ee-mix-available"></i><b data-es-team="${h(team.id)}" data-es-field="available">${enterpriseFormat(team.available)}</b> available</span><span><i class="ee-mix-blocked"></i><b data-es-team="${h(team.id)}" data-es-field="blocked">${team.blocked}</b> blocked</span><span><i class="ee-mix-needs"></i><b data-es-team="${h(team.id)}" data-es-field="needs">${team.needs}</b> policy holds</span></div>`;}
function enterpriseDepartment(id){
  const t=esDepartment(id);if(!t)return '';
  const model=esSnapshot().models.find(m=>m.id===t.model);
  return `<div class="ee-department-detail"><span class="ee-overline">${h(t.region||'Global operations')}</span><h2>${h(t.name)}</h2><div class="ee-dept-number">${enterpriseFormat(t.total)}<span>digital workers</span></div>${enterpriseMix(t)}<section><h3>Working toward</h3><p>${h(t.mission)}</p><div class="ee-outcome">${ico('target',18)}${h(t.outcome)}</div></section><section><h3>Current assignment</h3><p data-es-team="${h(t.id)}" data-es-field="current">${h(t.current)}</p><div class="ee-progress"><i style="width:${t.progress}%" data-es-progress="${h(t.id)}"></i></div></section><button class="ee-primary" data-enterprise="review" data-id="${h(t.id)}">Review policy holds · <span data-es-team="${h(t.id)}" data-es-field="needs">${t.needs}</span></button><section class="ee-dept-execution"><h3>Execution environment</h3><span>${ico('server',16)}${h(model?.name||t.model)}</span><span>${ico('people',16)}Led by ${h(t.lead.name)}</span><div>${t.tools.map(id=>`<span class="ee-tag">${h(ES.tools.find(x=>x.id===id)?.name||id)}</span>`).join('')}</div></section><button class="ee-secondary" data-enterprise="worker" data-id="${h(t.lead.id)}">Inspect ${h(t.lead.name)}</button></div>`;
}
function enterpriseFindWorker(id){for(const t of ES.teams){const w=esWorkers(t.id).find(w=>w.id===id);if(w)return w;}return null;}
function enterpriseWorker(id){
  const w=enterpriseFindWorker(id);if(!w)return '';
  const model=ES.models.find(x=>x.id===(w.modelId||w.model)),tool=ES.tools.find(x=>x.id===w.tool);
  return `<div class="ee-department-detail ee-worker-detail"><button class="ee-text-button" data-enterprise="team" data-id="${h(w.team)}">${h(ES.teams.find(t=>t.id===w.team)?.name)}</button><span class="ee-worker-orb">${h(w.name.slice(0,1))}</span><h2>${h(w.name)}</h2><p class="ee-role">${h(w.role)}</p><span class="ee-worker-status" data-es-worker="${h(w.id)}" data-es-worker-field="status" data-status="${h(w.status)}">${h(w.status)}</span><section><h3>Current assignment</h3><p data-es-worker="${h(w.id)}" data-es-worker-field="task">${h(w.task)}</p><div class="ee-progress"><i data-es-worker="${h(w.id)}" data-es-worker-field="progress" style="width:${w.progress}%"></i></div><small data-es-worker="${h(w.id)}" data-es-worker-field="stage">${h(w.stage)}</small></section><section class="ee-dept-execution"><h3>Inside this worker</h3><span>${ico('network',16)}${h(w.agent)}</span><span>${ico('server',16)}${h(model?.name||w.model)}</span><span>${ico('link',16)}${h(tool?.name||w.tool)}</span></section><section><h3>Latest output</h3><div class="ee-artifact">${ico('files',22)}<div><strong>${h(typeof w.artifact==='string'?w.artifact:w.artifact?.title||w.artifact?.name||'Verified execution record')}</strong><small>Synthetic evidence · recorded in this scenario</small></div></div></section><button class="ee-secondary" data-enterprise="desktop">Browse worker desktop sessions</button></div>`;
}
function enterpriseInsights(snap){
  const waiting=commandWaitingItems(),events=snap.events.filter(e=>e.type==='output').slice(0,3);
  return `<article class="ee-insight"><header><span>${ico('target',17)}Human judgment</span><b>${waiting.length} waiting</b></header><h2>Your decisions. In context.</h2>${waiting.length?waiting.slice(0,2).map(item=>`<button class="ee-decision-link" data-studio="priority" data-id="${h(item.priority)}"><span>${h(C.priorities[item.priority].title)}</span>${ico('expand',16)}</button>`).join(''):'<p>Your priority decisions are up to date.</p>'}<button class="ee-text-button" data-enterprise="attention">Inspect simulated policy holds <span data-es-global="needs">${snap.needs}</span></button></article><article class="ee-insight"><header><span>${ico('check',17)}Recent outcomes</span><small>Simulation</small></header><div id="enterprise-outcomes">${enterpriseEvents(events)}</div></article><article class="ee-insight ee-desktop-card"><header><span>${ico('compass',17)}Desktop execution</span><b>Computer use</b></header><div class="ee-desktop-visual" aria-hidden="true"><div><i></i><i></i><i></i></div><span></span><span></span><span></span><b></b></div><h2>See the work happen.</h2><p>Four workers. Realistic app workspaces. Evidence you can inspect.</p><button class="ee-primary" data-enterprise="desktop">Explore desktop sessions</button></article>`;
}
function enterpriseEvents(events){return events.length?events.map(e=>`<div class="ee-result"><span class="ee-result-check">${ico('check',14)}</span><div><strong>${h(e.title||e.message||e.summary||e.type||'Verified output')}</strong><small>${h(e.teamName||ES.teams.find(t=>t.id===e.team)?.name||'Enterprise')} · ${h(e.artifact?.title||e.artifact||e.result||'Evidence captured')}</small></div></div>`).join(''):'<p>Workers are preparing the next verified outputs.</p>';}
function enterpriseRuntime(){const snap=esSnapshot();return `<div class="ee-wide-sheet"><span class="ee-overline">SIMULATED EXECUTION FABRIC</span><h2 id="sheet-heading">Intelligence, in service.</h2><p>Model pools powering the workforce across departments. All telemetry shown here is synthetic.</p><div class="ee-model-grid">${snap.models.map(m=>`<article data-es-model="${h(m.id)}"><div class="ee-model-top">${ico('server',24)}<span>Serving</span></div><h3>${h(m.name)}</h3><p>${h(m.provider)}</p><div class="ee-model-stats"><span><strong data-es-model-field="endpoints">${m.endpoints}</strong>endpoints</span><span><strong><b data-es-model-field="latencyMs">${m.latencyMs}</b><small>ms</small></strong>latency</span><span><strong><b data-es-model-field="utilization">${m.utilization}</b><small>%</small></strong>utilization</span></div><div class="ee-progress"><i data-es-model-field="utilizationBar" style="width:${m.utilization}%"></i></div><small><b data-es-model-field="tokensPerSecond">${enterpriseFormat(m.tokensPerSecond)}</b> tokens / second · simulated</small></article>`).join('')}</div><button class="ee-secondary" data-runtime="open">Configure model runtime</button><button class="ee-secondary" data-enterprise="connections">Inspect services</button></div>`;}
function enterpriseConnections(){const s=esSnapshot();return `<div class="ee-wide-sheet"><span class="ee-overline">ENTERPRISE CONNECTIONS · SIMULATED</span><h2 id="sheet-heading">One connected workforce.</h2><p>Illustrative connections across cloud, identity, data, communication and computer use. No external accounts are accessed.</p><div class="ee-connections">${s.tools.map((t,i)=>`<button data-enterprise="connection" data-id="${h(t.id)}" data-es-tool="${h(t.id)}"><span class="ee-service-mark" style="--service-color:${['#80b3ff','#63e5da','#c1a0ff','#f0c784'][i%4]}">${ico(({cloud:'server',identity:'lock',data:'database',communication:'message',security:'shield'})[t.category.toLowerCase()]||'layers',24)}</span><span><strong>${h(t.name)}</strong><small>${h(t.category)}</small></span><span class="ee-service-status ${t.status==='degraded'?'is-degraded':''}"><b data-es-tool-field="status">${h(t.status==='degraded'?'Degraded':'Connected')}</b><small><b data-es-tool-field="latencyMs">${t.latencyMs}</b> ms</small></span></button>`).join('')}</div><div id="enterprise-connection-detail" class="ee-connection-detail">Select a service to inspect its activity.</div></div>`;}
function enterpriseSearchRows(query=''){
  const q=query.toLowerCase().trim();const workers=ES.teams.flatMap(t=>esWorkers(t.id)).filter(w=>`${w.name} ${w.role} ${w.team}`.toLowerCase().includes(q));
  return `<p class="ee-search-count">${workers.length} representative workers · grouped workforce view</p><div class="ee-search-results">${workers.slice(0,30).map(w=>`<button data-enterprise="worker" data-id="${h(w.id)}"><span class="ee-search-avatar">${h(w.name[0])}</span><span><strong>${h(w.name)}</strong><small>${h(w.role)} · ${h(ES.teams.find(t=>t.id===w.team)?.name)}</small></span><b>${h(w.status)}</b></button>`).join('')||'<p>No workers match. Try a department or role.</p>'}</div>`;
}
function enterpriseSearch(){return `<span class="ee-overline">WORKFORCE DIRECTORY</span><h2 id="sheet-heading">Find the right worker.</h2><label class="ee-search-field">Name, department or role<input id="enterprise-search-input" placeholder="Try Nova, security, finance…" autocomplete="off"></label><div id="enterprise-search-results">${enterpriseSearchRows()}</div>`;}
function enterpriseReview(id){const t=esDepartment(id);if(!t)return '';return `<span class="ee-overline">SIMULATED POLICY REVIEW</span><h2 id="sheet-heading">${h(t.name)}: release staged work?</h2><p>${t.needs} ${t.needs===1?'worker is':'workers are'} waiting at policy checkpoints. The proposed plan stays within the staging environment and existing permissions.</p><div class="ee-review-plan"><h3>Scope of approval</h3><p>${h(t.mission)}</p><ul><li>Read existing records and prepare validation artifacts.</li><li>Run tests in the isolated staging environment.</li><li>Return evidence before any change to official records.</li></ul></div>${t.needs?`<button class="ee-primary" data-enterprise="resolve" data-id="${h(id)}">Approve simulated staging plan</button>`:'<p class="ee-success">All current policy holds for this team are resolved.</p>'}<p class="ee-muted">This updates the enterprise simulation only.</p>`;}
function enterpriseMapFocus(){document.getElementById('map-column').scrollIntoView?.({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
function enterpriseClearFocus(){UI.worker=null;UI.zoom=false;UI.focusDirection=null;studioView.inspector=false;studioView.tab='brief';enterpriseView.selected=null;cwSyncAddress();}
function enterpriseAction(action,id){
  if(UI.pick)return;
  if(action==='company'||action==='core'){enterpriseClearFocus();enterpriseView.scope=action;closeSheet();cwRenderMain();enterpriseMapFocus();}
  else if(action==='team'){if(!ES.teams.some(t=>t.id===id))return;enterpriseClearFocus();enterpriseView.scope=id;closeSheet();cwRenderMain();enterpriseMapFocus();}
  else if(action==='worker'){
    if(Object.hasOwn(C.workers,id)){enterpriseView.scope='core';closeSheet();studioAction('worker',id);}
    else{const w=enterpriseFindWorker(id);if(!w)return;enterpriseClearFocus();enterpriseView.scope=w.team;enterpriseView.selected=id;closeSheet();cwRenderMain();enterpriseMapFocus();}
  }
  else if(action==='layer'){if(!['work','agents','models','tools'].includes(id))return;enterpriseView.layer=id;cwRenderMain();}
  else if(action==='pause'){esControl('toggle');enterpriseRefresh();}
  else if(action==='speed'){esControl('speed',Number(id));enterpriseRefresh();}
  else if(action==='scale'){esControl('scale',Number(id));enterpriseView.selected=null;cwRenderMain();}
  else if(action==='attention'){const core=enterpriseIsCore();if(core){enterpriseClearFocus();enterpriseView.scope='company';}enterpriseView.attention=!enterpriseView.attention;if(core)cwRenderMain();else enterpriseRefresh();enterpriseMapFocus();}
  else if(action==='desktop'){desktopSessionPrepare(id);openSheet('enterprise-desktop',UI.priority,id||'');}
  else if(['runtime','connections','search','review'].includes(action))openSheet('enterprise-'+action,UI.priority,id||'');
  else if(action==='resolve'){esControl('resolve',id);closeSheet();cwRenderMain();commandToast('Staging plan approved in the simulation. Policy holds released.');}
  else if(action==='connection'){
    const t=esSnapshot().tools.find(t=>t.id===id);if(!t)return;
    document.getElementById('enterprise-connection-detail').innerHTML=`<div data-es-tool="${h(t.id)}"><strong>${h(t.name)} · <b data-es-tool-field="status">${h(t.status)}</b></strong><p><b data-es-tool-field="requests">${enterpriseFormat(t.requests)}</b> requests · <b data-es-tool-field="latencyMs">${t.latencyMs}</b> ms latency · <b data-es-tool-field="utilization">${t.utilization}</b>% utilization</p></div><small>Simulated connection. No credentials or external requests.</small>${id==='computeruse'?'<button class="ee-secondary" data-enterprise="desktop">Open desktop session</button>':''}`;
  }
}
function enterprisePulse(){
  if(document.visibilityState==='hidden')return;
  const snap=esTick();
  document.querySelectorAll('[data-es-global]').forEach(el=>{el.textContent=enterpriseFormat(snap[el.dataset.esGlobal]);});
  document.querySelectorAll('[data-es-total]').forEach(el=>{el.textContent=enterpriseFormat(snap[el.dataset.esTotal]);});
  document.querySelectorAll('[data-es-field]').forEach(el=>{
    const id=el.dataset.esTeam||el.closest('[data-es-team]')?.dataset.esTeam;
    const t=snap.teams.find(t=>t.id===id),field=el.dataset.esField;
    if(!t||t[field]==null)return;
    if(field==='current'&&enterpriseView.layer!=='work'&&el.closest('.em-map'))return;
    el.textContent=typeof t[field]==='number'?enterpriseFormat(t[field]):t[field];
  });
  document.querySelectorAll('.em-department[data-es-team]').forEach(el=>{
    const t=snap.teams.find(t=>t.id===el.dataset.esTeam);if(!t)return;
    el.dataset.needs=String(t.needs);
    el.setAttribute('aria-label',`Open ${t.name} · ${enterpriseFormat(t.total)} workers · ${t.needs} policy holds`);
    const badge=el.querySelector('.em-attention');if(badge)badge.hidden=!t.needs;
    ['working','needs','blocked','available'].forEach(state=>{const bar=el.querySelector('.em-capacity-'+state);if(bar)bar.style.width=t[state]/t.total*100+'%';});
  });
  document.querySelectorAll('[data-es-progress]').forEach(el=>{const t=snap.teams.find(t=>t.id===el.dataset.esProgress);if(t)el.style.width=t.progress+'%';});
  if(enterpriseView.scope!=='company'&&enterpriseView.scope!=='core'){
    const workers=esWorkers(enterpriseView.scope);
    document.querySelectorAll('[data-es-worker-field]').forEach(el=>{
      const id=el.dataset.esWorker||el.closest('[data-es-worker]')?.dataset.esWorker;
      const w=workers.find(w=>w.id===id);if(!w)return;
      const field=el.dataset.esWorkerField;
      if(field==='progress'){el.style.width=w.progress+'%';return;}
      if(field==='task'&&enterpriseView.layer!=='work'&&el.closest('.em-map'))return;
      if(w[field]!=null)el.textContent=w[field];
    });
    document.querySelectorAll('.em-worker-pod[data-es-worker]').forEach(el=>{
      const w=workers.find(w=>w.id===el.dataset.esWorker);if(!w)return;
      ['working','needs','blocked','available'].forEach(state=>el.classList.toggle('em-worker-'+state,w.status===state));
      const label=emWorkerLabel(w,enterpriseView.layer,snap);
      el.setAttribute('aria-label',`Inspect ${w.name} · ${EM_STATES[w.status]||w.status} · ${label}`);
      const title=el.querySelector('.em-worker-task');if(title)title.title=label;
    });
  }
  document.querySelectorAll('[data-es-model-field]').forEach(el=>{
    const model=snap.models.find(m=>m.id===el.closest('[data-es-model]')?.dataset.esModel);if(!model)return;
    const field=el.dataset.esModelField;
    if(field==='utilizationBar')el.style.width=model.utilization+'%';else el.textContent=enterpriseFormat(model[field]);
  });
  document.querySelectorAll('[data-es-tool-field]').forEach(el=>{
    const tool=snap.tools.find(t=>t.id===el.closest('[data-es-tool]')?.dataset.esTool);if(!tool)return;
    const field=el.dataset.esToolField;
    el.textContent=field==='status'?(tool.status==='degraded'?'Degraded':'Connected'):enterpriseFormat(tool[field]);
    if(field==='status')el.closest('.ee-service-status')?.classList.toggle('is-degraded',tool.status==='degraded');
  });
  const results=document.getElementById('enterprise-outcomes');if(results)results.innerHTML=enterpriseEvents(snap.events.filter(e=>e.type==='output').slice(0,3));
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-enterprise]');if(el){e.preventDefault();enterpriseAction(el.dataset.enterprise,el.dataset.id);}});
document.addEventListener('change',e=>{if(e.target.id==='enterprise-scale')enterpriseAction('scale',e.target.value);});
document.addEventListener('input',e=>{if(e.target.id==='enterprise-search-input')document.getElementById('enterprise-search-results').innerHTML=enterpriseSearchRows(e.target.value);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!UI.sheet&&!UI.pick&&!enterpriseIsCore()&&enterpriseView.scope!=='company')enterpriseAction('company');});
window.addEventListener('worker-skills-changed',()=>{if(!enterpriseIsCore())document.getElementById('map-host').innerHTML=commandMap();});
document.addEventListener('DOMContentLoaded',()=>{window.setInterval(enterprisePulse,1000);});
