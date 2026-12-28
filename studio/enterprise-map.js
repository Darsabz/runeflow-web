'use strict';

// A bounded spatial representation: company marks are aggregates; team marks are
// representative workers. Even the largest simulation draws only 216 seats.
const EM_COLORS = ['#78b8ff','#61dec9','#bc9bff','#e7c68a','#77d1f3','#8c9dff'];
const EM_LAYER_NAMES = {work:'Current activity',agents:'Specialist agents',models:'Model activity',tools:'Connected systems'};
const EM_STATES = {working:'Working',available:'Available',blocked:'Blocked',needs:'Policy hold',done:'Complete'};
function emEscape(value) {return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function emNumber(value) {return Number(value||0).toLocaleString('en-US');}
function emText(value) {return typeof value==='string'?value:value?.name||value?.title||'';}
function emGlyph(name,size=18) {
  const paths={
    cloud:'M7 17a5 5 0 1 1 0-10 6 6 0 0 1 11.6 2A4 4 0 0 1 18 17H7Z',
    infrastructure:'M4 3h16v6H4zM4 15h16v6H4zM8 6h1M8 18h1M12 9v6',
    customer:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M18 8h4M20 6v4M18 15a4 4 0 0 1 4 4v2',
    finance:'M3 20h18M5 16v-5M12 16V6M19 16V3',
    security:'M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4ZM8 12l3 3 5-6',
    data:'M4 5c0-4 16-4 16 0s-16 4-16 0ZM4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7',
    model:'M6 3h12v18H6zM9 7h6M9 11h6M9 15h6M3 7h3M18 7h3M3 15h3M18 15h3',
    tools:'M8 7H4v10h4M16 7h4v10h-4M8 12h8M9 9l-3 3 3 3M15 9l3 3-3 3',
    agent:'M12 3v3M6 7h12v11H6zM9 11h.01M15 11h.01M9 15h6M3 10v5M21 10v5M9 18v3M15 18v3',
    check:'m5 12 4 4L19 6',expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    stack:'m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
    eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    screen:'M3 3h18v14H3zM8 21h8M12 17v4M7 7h6M7 11h10'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.stack}"/></svg>`;
}
function emTeamCounts(team) {
  return [{key:'working',value:team.working},{key:'needs',value:team.needs},{key:'blocked',value:team.blocked},{key:'available',value:team.available}];
}
function emSeats(team,index) {
  const total=Math.max(1,team.total),counts=emTeamCounts(team),states=[];
  for(let i=0;i<36;i++) {
    const n=i/36*total;let sum=0,status='available';
    for(const count of counts){sum+=count.value||0;if(n<sum){status=count.key;break;}}
    states.push(`<span class="em-seat em-seat-${status}" style="--seat-delay:-${((i*1.3+index*.8)%8).toFixed(1)}s" aria-hidden="true"><i></i><b></b></span>`);
  }
  return states.join('');
}
function emDepartmentCard(team,index,layer,snapshot) {
  const e=emEscape,color=team.color||EM_COLORS[index],counts=emTeamCounts(team);
  const model=snapshot.models?.find(item=>item.id===team.model);
  const toolNames=(team.tools||[]).slice(0,2).map(id=>snapshot.tools?.find(item=>item.id===id)?.name||id);
  const detail=layer==='agents'?`${emNumber(team.total)} workers · Specialist agent teams`:layer==='models'?`${model?.name||emText(team.model)} · Serving`:layer==='tools'?toolNames.join(' · '):emText(team.current)||emText(team.mission);
  return `<button type="button" class="em-department em-department-${e(team.id)}" data-enterprise="team" data-id="${e(team.id)}" data-map-team="${e(team.id)}" data-es-team="${e(team.id)}" data-needs="${team.needs}" style="--department-color:${e(color)};--pod-index:${index}" aria-label="Open ${e(team.name)} · ${emNumber(team.total)} workers · ${emNumber(team.needs)} policy holds">
    <span class="em-department-head"><span class="em-department-icon">${emGlyph(team.id,20)}</span><span class="em-department-title">${e(team.name)}</span><span class="em-department-zoom">${emGlyph('expand',15)}</span></span>
    <span class="em-department-metric"><strong data-map-metric="total" data-es-field="total">${emNumber(team.total)}</strong><span>digital workers</span><span class="em-attention" ${team.needs?'':'hidden'}><b data-es-field="needs">${emNumber(team.needs)}</b> held</span></span>
    <span class="em-seat-field" aria-hidden="true">${emSeats(team,index)}</span>
    <span class="em-department-work"><i class="em-flow-dot"></i><span data-map-current data-es-field="current">${e(detail)}</span></span>
    <span class="em-capacity-bar" aria-label="${emNumber(team.working)} working, ${emNumber(team.needs)} policy holds, ${emNumber(team.blocked)} blocked, ${emNumber(team.available)} available">${counts.map(c=>`<i class="em-capacity-${c.key}" style="width:${Math.max(0,c.value||0)/Math.max(1,team.total)*100}%"></i>`).join('')}</span>
  </button>`;
}
function emCircuit() {
  const paths=['M175 210V320H550','M550 210V320','M925 210V320H550','M175 455V350H550','M550 455V350','M925 455V350H550'];
  return `<svg class="em-circuit" viewBox="0 0 1100 680" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="em-route-light"><stop stop-color="#5d8cff"/><stop offset=".5" stop-color="#7cdbf3"/><stop offset="1" stop-color="#9ba8ff"/></linearGradient></defs>
    <path class="em-main-bus" d="M30 320H1070M30 350H1070"/>
    ${paths.map((path,i)=>`<path class="em-route-bed" d="${path}"/><path class="em-route-motion em-route-motion-${i}" d="${path}" style="--route-delay:-${i*1.2}s"/>`).join('')}
    <path class="em-outline" d="M36 32H1064V648H36Z"/><path class="em-corner-light" d="M36 76V32h44M1020 32h44v44M1064 604v44h-44M80 648H36v-44"/>
  </svg>`;
}
function emCore(snapshot) {
  const total=snapshot.total||snapshot.scale||snapshot.teams.reduce((sum,t)=>sum+t.total,0);
  const working=snapshot.working||snapshot.teams.reduce((sum,t)=>sum+t.working,0);
  return `<div class="em-core"><span class="em-core-orbit em-core-orbit-one"></span><span class="em-core-orbit em-core-orbit-two"></span><span class="em-core-cross"></span><button type="button" data-enterprise="runtime" aria-label="Inspect enterprise model runtime" class="em-core-button">${emGlyph('stack',21)}<strong>Enterprise core</strong><span><b data-es-total="working">${emNumber(working)}</b> workers executing</span></button><span class="em-core-caption">${emNumber(total)} coordinated · Shared memory & policy</span></div>`;
}
function emModelBackbone(snapshot) {
  const models=(snapshot.models||[]).slice(0,4);
  return `<div class="em-backbone"><span class="em-backbone-label">${emGlyph('model',15)} Intelligence layer</span>${models.map(model=>`<button type="button" data-enterprise="runtime" data-id="${emEscape(model.id)}"><i></i>${emEscape(model.name)}<span>${emNumber(model.endpoints||1)} endpoints</span></button>`).join('')}</div>`;
}
function emConnectedStrip(snapshot) {
  const tools=(snapshot.tools||[]).slice(0,7);
  return `<div class="em-connected-strip"><span>${emGlyph('tools',16)} Connected fabric</span>${tools.map(tool=>`<button type="button" data-enterprise="connections" data-id="${emEscape(tool.id)}"><i class="em-connected-dot"></i>${emEscape(tool.name)}</button>`).join('')}<button type="button" class="em-connection-more" data-enterprise="connections">${snapshot.tools?.length||0} systems</button></div>`;
}
function emCompany(snapshot,view) {
  const layer=view.layer||'work';
  return `<div class="em-company-canvas" data-map-scope="company" data-map-layer="${emEscape(layer)}">
    ${emCircuit()}<div class="em-map-caption"><span>WORKFORCE NETWORK</span><span>${EM_LAYER_NAMES[layer]||EM_LAYER_NAMES.work}</span></div>
    <div class="em-map-orientation">${emGlyph('eye',14)} TOP-DOWN</div>
    <div class="em-department-grid">${snapshot.teams.map((team,i)=>emDepartmentCard(team,i,layer,snapshot)).join('')}</div>
    ${emCore(snapshot)}<div class="em-scale-caption">Each workstation represents a group of digital workers. Select a division to look inside.</div>
  </div>${layer==='models'?emModelBackbone(snapshot):emConnectedStrip(snapshot)}`;
}
function emWorkerLabel(worker,layer,snapshot) {
  if(layer==='agents')return emText(worker.agent)||'Specialist agent';
  if(layer==='models')return snapshot.models?.find(m=>m.id===worker.model)?.name||emText(worker.model)||'Model endpoint';
  if(layer==='tools')return snapshot.tools?.find(t=>t.id===worker.tool)?.name||emText(worker.tool)||'Connected system';
  return emText(worker.task)||'Preparing the next assignment';
}
function emWorkerPod(worker,index,team,view,snapshot) {
  const e=emEscape,selected=view.selected===worker.id,status=worker.status||'working',label=emWorkerLabel(worker,view.layer,snapshot);
  return `<button type="button" class="em-worker-pod em-worker-${e(status)}${selected?' em-worker-selected':''}${index===0?' em-worker-lead':''}" data-enterprise="worker" data-id="${e(worker.id)}" data-map-worker="${e(worker.id)}" data-es-worker="${e(worker.id)}" style="--seat-delay:-${index*.4}s" aria-pressed="${selected}" aria-label="Inspect ${e(worker.name)} · ${e(EM_STATES[status]||status)} · ${e(label)}">
    <span class="em-worker-top"><span>${index===0?'Team lead':e(worker.role)}</span><i title="${e(EM_STATES[status]||status)}"></i></span>
    <span class="em-workbench"><span class="em-workbench-screen"><i></i><i></i><i></i></span><span class="em-workbench-keyboard"></span><span class="em-workbench-seat">${e(worker.name?.slice(0,1)||'W')}</span>${selected?'<span class="em-worker-selection"></span>':''}</span>
    <strong class="em-worker-name">${e(worker.name)}</strong><span class="em-worker-task" data-es-worker-field="task" title="${e(label)}">${e(label)}</span>
    <span class="em-worker-progress"><i data-es-worker-field="progress" style="width:${Math.max(0,Math.min(100,worker.progress||0))}%"></i></span>
  </button>`;
}
function emDepartment(snapshot,view) {
  const team=snapshot.teams.find(item=>item.id===view.scope);
  if(!team)return emCompany(snapshot,{...view,scope:'company'});
  const workers=typeof esWorkers==='function'?esWorkers(team.id).slice(0,24):[];
  return `<div class="em-team-canvas" style="--department-color:${emEscape(team.color||'#78b8ff')}" data-map-scope="${emEscape(team.id)}" data-map-layer="${emEscape(view.layer||'work')}">
    <div class="em-team-hud"><div class="em-team-title">${emGlyph(team.id,24)}<div><span>${emEscape(team.region||'Enterprise workspace')}</span><strong>${emEscape(team.name)}</strong></div></div><div class="em-team-metric"><strong>${emNumber(team.total)}</strong><span>workers in this division</span></div><button type="button" data-enterprise="company">${emGlyph('stack',16)} Company view</button></div>
    <div class="em-team-mission"><span class="em-mission-label">SHARED OBJECTIVE</span><strong>${emEscape(emText(team.mission))}</strong><span class="em-team-working"><b data-es-team="${emEscape(team.id)}" data-es-field="working">${emNumber(team.working)}</b> working · <b data-es-team="${emEscape(team.id)}" data-es-field="needs">${emNumber(team.needs)}</b> policy holds</span></div>
    <div class="em-worker-grid">${workers.map((worker,i)=>emWorkerPod(worker,i,team,view,snapshot)).join('')}</div>
    <div class="em-team-footer"><span>Showing ${workers.length} representative stations across ${emNumber(team.total)} workers</span><span>Shared context · Shared policy · Independent execution</span></div>
  </div>${view.layer==='models'?emModelBackbone(snapshot):emConnectedStrip(snapshot)}`;
}
function enterpriseMap(snapshot,view={scope:'company',layer:'work'}) {
  if(!snapshot?.teams?.length)return '<div class="em-empty">Preparing enterprise simulation…</div>';
  return `<section class="em-map" aria-label="Enterprise workforce map">${view.scope&&view.scope!=='company'?emDepartment(snapshot,view):emCompany(snapshot,view)}<div class="em-map-legend"><span><i class="em-legend-working"></i>Working</span><span><i class="em-legend-needs"></i>Policy hold</span><span><i class="em-legend-blocked"></i>Blocked</span><span><i class="em-legend-available"></i>Available</span><span class="em-legend-provenance">Simulated activity</span></div></section>`;
}
