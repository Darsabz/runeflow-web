'use strict';

const SF_WORKSTATIONS = {
  beacon:{x:19,y:28,area:'Reliability',color:'#8bbaff',initial:'B'},
  nova:{x:81,y:28,area:'Infrastructure',color:'#6de5d1',initial:'N'},
  muse:{x:19,y:73,area:'Customer experience',color:'#c7a0ff',initial:'M'},
  ledger:{x:81,y:73,area:'Financial assurance',color:'#e3c88c',initial:'L'}
};
const SF_TASK_LABELS = {
  'credit-file-order':'Verify the latest lender balances',
  'payments-file-test':'Run the payment recovery test',
  'stream-full-rehearsal':'Rehearse playback at 24M streams'
};
const SF_STATUS_LABELS = {needs:'Needs your decision',blocked:'Blocked',working:'In progress',open:'Ready to assign',done:'Evidence ready',available:'Available'};
const SF_CAPABILITIES = {beacon:['Service health','Incident triage'],nova:['Infrastructure','Staging tests'],muse:['Audience analysis','Campaign planning'],ledger:['Cost analysis','Financial evidence']};

function sfWorkerWork(id,filter) {
  const scoped=filter && filter!=='all' && Object.hasOwn(C.priorities,filter)?filter:'';
  const records=workRecords({worker:id,priority:scoped});
  const active=records.filter(record=>record.pending || ['working','blocked','open'].includes(record.status))
    .map(record=>({...record,status:record.status==='open' && commandStatus(record.priority)==='blocked'?'blocked':record.status}));
  const rank={needs:0,blocked:1,working:2,open:3};
  active.sort((a,b)=>(rank[a.status]??4)-(rank[b.status]??4));
  const job=active[0];
  if(job) return {pid:job.priority,status:job.pending?'needs':job.status,
    title:job.type==='priority'?commandAdvice(job.priority).decision:SF_TASK_LABELS[job.id] || job.title,
    fullTitle:job.title,record:job.key,logs:job.logs,kind:job.type};
  const logs=commandLogs(scoped).filter(log=>log.worker===id);
  const latest=logs.at(-1);
  const memberPriority=Object.keys(C.priorities).find(pid=>commandPriority(pid).workers.includes(id));
  return {pid:latest?.priority || scoped || memberPriority,status:latest?'done':'available',
    title:latest?.result || 'Ready for a new assignment',fullTitle:latest?.result || 'Ready for a new assignment',record:latest?'record-'+latest.id:'',logs:latest?[latest.id]:[],kind:'evidence'};
}

function sfWorkerDesk(id,layer,filter) {
  const seat=SF_WORKSTATIONS[id];
  const worker=C.workers[id];
  const work=sfWorkerWork(id,filter);
  const selected=UI.pick?UI.pick.workers.includes(id):UI.worker===id;
  const inTeam=filter==='all' || !Object.hasOwn(C.priorities,filter) || commandPriority(filter).workers.includes(id);
  const attrs=UI.pick?`data-act="pick-worker" data-id="${h(id)}"`:`data-studio="worker" data-id="${h(id)}" data-p="${h(work.pid)}"`;
  const status=SF_STATUS_LABELS[work.status] || work.status;
  const names=typeof studioAgentNames==='function'?studioAgentNames(id):SF_CAPABILITIES[id];
  const agentNames=Array.isArray(names)?names:SF_CAPABILITIES[id];
  const configuredModel=typeof studioOpsWorker==='function'?studioOpsWorker(id)?.model:'';
  const modelLabel=String(configuredModel || '').replace(/\s*·\s*demo\s*$/i,'').trim() || 'Model unassigned';
  const line=layer==='agents'?agentNames.join(' · '):layer==='models'?modelLabel:work.title;
  const context=layer==='agents'?(typeof studioAgentNames==='function'?'Specialist agents':'Specialist capabilities'):layer==='models'?'Runtime not connected':status;
  return `<section class="sf-workstation sf-${h(id)} sf-state-${h(work.status)}${selected?' sf-selected':''}${!inTeam?' sf-outside':''}" style="--sx:${seat.x}%;--sy:${seat.y}%;--sf-worker:${seat.color}" aria-label="${h(worker.name+' workstation')}">
    <div class="sf-area-label">${h(seat.area)}</div>
    <button type="button" class="sf-desk" ${attrs} aria-pressed="${selected}" aria-label="${h((UI.pick?'Select ':'Inspect ')+worker.name+' · '+context+' · '+line)}">
      <span class="sf-monitor"><span class="sf-monitor-top">${ico(worker.icon,13)}<span>${h(worker.name)}</span><i class="sf-monitor-led"></i></span><span class="sf-monitor-lines" aria-hidden="true"><i></i><i></i><i></i></span></span>
      <span class="sf-keyboard" aria-hidden="true"></span><span class="sf-trackpad" aria-hidden="true"></span>
      <span class="sf-seat" aria-hidden="true"><span>${seat.initial}</span></span>
      ${selected?'<span class="sf-selection-corner" aria-hidden="true"></span>':''}
    </button>
    <button type="button" class="sf-worker-caption" ${attrs} aria-pressed="${selected}">
      <span class="sf-worker-caption-head"><strong>${h(worker.name)}</strong><span class="sf-worker-status"><i></i>${h(context)}</span></span>
      <span class="sf-task-line" title="${h(line)}">${h(line)}</span>
    </button>
    ${layer==='agents'?`<div class="sf-agent-tokens" aria-label="${h(worker.name+' capabilities')}">${agentNames.slice(0,3).map(name=>`<span>${ico('layers',12)}${h(name)}</span>`).join('')}</div>`:''}
    ${layer==='models'?'<div class="sf-model-caption">'+ico('server',12)+' No inference session</div>':''}
  </section>`;
}

function sfProjectTable(filter) {
  const projects=Object.keys(C.priorities).map(pid=>{
    const priority=commandPriority(pid),status=commandStatus(pid);
    const labels={needs:'Decision',blocked:'Blocked',working:'Working',done:'Complete'};
    const selected=filter===pid;
    return `<button type="button" class="sf-project sf-project-${h(status)}${selected?' sf-project-selected':''}" data-studio="priority" data-id="${h(pid)}" aria-pressed="${selected}" aria-label="${h(priority.title+' · '+labels[status])}"><span class="sf-project-icon">${ico(CM_ICONS[pid],15)}</span><span><strong>${h(priority.title)}</strong><small>${h(labels[status] || status)}</small></span></button>`;
  });
  return `<div class="sf-collaboration"><div class="sf-area-label sf-collaboration-label">Shared work</div>
    <div class="sf-table-chairs" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="sf-project-table">${projects.join('')}</div>
    <div class="sf-table-caption">${ico('people',13)} Shared context · 3 priorities</div>
  </div>`;
}

function sfArchitecture() {
  return `<svg class="sf-architecture" viewBox="0 0 1060 650" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id="sf-floor-glow" x1="0" x2="1"><stop offset="0" stop-color="#527ca6" stop-opacity=".04"/><stop offset=".5" stop-color="#547493" stop-opacity=".10"/><stop offset="1" stop-color="#527ca6" stop-opacity=".04"/></linearGradient></defs>
    <rect x="25" y="27" width="1010" height="594" rx="12" fill="url(#sf-floor-glow)" class="sf-floor-outline"/>
    <path class="sf-outer-wall" d="M 471 621 H 25 V 27 H 1035 V 621 H 590"/>
    <path class="sf-inner-wall" d="M 354 27 V 267 M 354 367 V 621 M 706 27 V 267 M 706 367 V 621 M 25 330 H 260 M 315 330 H 354 M 706 330 H 745 M 800 330 H 1035"/>
    <path class="sf-glass" d="M 354 101 V 220 M 354 403 V 548 M 706 101 V 220 M 706 403 V 548"/>
    <path class="sf-door" d="M 354 267 H 403 A 49 49 0 0 1 354 316 M 706 367 H 657 A 49 49 0 0 1 706 318 M 260 330 V 285 A 45 45 0 0 1 305 330 M 800 330 V 375 A 45 45 0 0 1 755 330 M 471 621 V 569 A 52 52 0 0 1 523 621"/>
    <path class="sf-window" d="M 88 27 H 278 M 781 27 H 972 M 25 98 V 252 M 1035 398 V 551"/>
    <path class="sf-carpet" d="M 73 110 H 311 V 275 H 73 Z M 749 110 H 987 V 275 H 749 Z M 73 390 H 311 V 554 H 73 Z M 749 390 H 987 V 554 H 749 Z"/>
  </svg>`;
}

function sfWorkConnections(filter) {
  const activePriority=Object.hasOwn(C.priorities,filter)?filter:UI.priority;
  const members=commandPriority(activePriority).workers;
  return `<svg class="sf-flow-lines" viewBox="0 0 1060 650" preserveAspectRatio="none" aria-label="Workers collaborating on ${h(C.priorities[activePriority].title)}">
    ${members.map(id=>{
      const seat=SF_WORKSTATIONS[id];if(!seat)return '';
      const x=1060*seat.x/100,y=650*seat.y/100;
      const working=S.jobs.some(job=>job.worker===id && job.priority===activePriority && job.status==='working') || S.directions.some(item=>item.priority===activePriority && item.workers.includes(id) && item.status==='working');
      return `<path class="sf-flow${working?' sf-flow-active':''}" d="M ${x} ${y} H ${x<530?378:682} V 324 H 530"/>`;
    }).join('')}
  </svg>`;
}

function studioFloor() {
  const view=typeof studioView!=='undefined'?studioView:{};
  const filter=UI.pick?UI.pick.priority:(view.filter || 'all');
  const layer=view.layer || 'work';
  return `<section class="sf-floor" data-layer="${h(layer)}" aria-label="Digital worker studio from above">
    <div class="sf-canvas" tabindex="0" aria-label="Studio floor. Select a worker or shared project to inspect its work.">
      ${sfArchitecture()}${sfWorkConnections(filter)}
      <span class="sf-orientation" aria-hidden="true">TOP VIEW</span>
      <div class="sf-model-rack"><button type="button" data-studio="models" aria-label="Inspect model runtime · Not connected"><span class="sf-rack-shape" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>Model runtime</strong><small>Not connected</small></span></button></div>
      ${Object.keys(SF_WORKSTATIONS).map(id=>sfWorkerDesk(id,layer,filter)).join('')}
      ${sfProjectTable(filter)}
      <div class="sf-computer-desk"><button type="button" data-studio="skill" data-id="computeruse" aria-label="Inspect Computer use supervised computer-use skill"><span class="sf-laptop" aria-hidden="true"><i></i></span><span><strong>Computer use</strong><small>Computer use · Supervised handoff</small></span></button></div>
      <div class="sf-plant sf-plant-one" aria-hidden="true"><i></i><i></i><i></i></div><div class="sf-plant sf-plant-two" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="sf-entry" aria-hidden="true">STUDIO</div>
    </div>
    <footer class="sf-floor-key"><div><span><i class="sf-key-needs"></i>Needs you</span><span><i class="sf-key-working"></i>Working</span><span><i class="sf-key-blocked"></i>Blocked</span><span><i class="sf-key-evidence"></i>Evidence ready</span></div><span class="sf-pan-hint">Scroll sideways to explore</span></footer>
  </section>`;
}
