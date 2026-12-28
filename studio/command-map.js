'use strict';

// Angles keep the identity of a place stable. Radius is recalculated whenever its decision horizon moves.
const CM_BEARINGS = {freshness:-143, payments:-27, streaming:143};
const CM_CREW_BEARINGS = {beacon:-137, nova:-43, muse:137, ledger:43};
const CM_STATES = {needs:'Needs you', working:'Working', blocked:'Blocked', done:'Done'};
const CM_ICONS = {freshness:'files', payments:'bank', streaming:'signal', beacon:'activity', nova:'server', muse:'brush', ledger:'money'};

function cmDate(day) {
  if (!day) return '';
  const value = new Date(day.length === 10 ? day + 'T12:00:00Z' : day);
  return Number.isNaN(+value) ? '' : value.toLocaleDateString('en-US',{month:'short', day:'numeric', timeZone:'UTC'});
}

function cmPoint(bearing, state, deadline) {
  const day = typeof commandClock === 'function' ? new Date(commandClock()).toISOString().slice(0,10) : C.asOf.slice(0,10);
  const elapsed = Date.parse(String(deadline || '').slice(0,10)) - Date.parse(day);
  const days = Number.isFinite(elapsed) ? Math.min(7, Math.max(0, elapsed / 86400000)) : 7;
  const radius = state === 'needs' ? 21 + days * 1.7 : state === 'blocked' ? 27 + days * 1.35 : state === 'working' ? 37 + days * .55 : 43;
  const angle = bearing * Math.PI / 180;
  return {x:+(50 + Math.cos(angle) * radius).toFixed(2), y:+(50 + Math.sin(angle) * radius).toFixed(2)};
}

function cmWorkerState(priority, workerId, open, state, directions, waiting = workWorkerWaiting(priority.id,workerId)) {
  if (waiting.length) return 'needs';
  const owned = open.filter(item => item.worker === workerId);
  const jobs = owned.map(item => item.job).filter(Boolean);
  const orders = directions.filter(item => item.workers.includes(workerId));
  if (jobs.some(job => job.status === 'blocked') || orders.some(item => item.status === 'blocked')) return 'blocked';
  if (jobs.some(job => job.status === 'working')) return 'working';
  if (owned.length && state !== 'done') return state === 'blocked' ? 'blocked' : 'working';
  if (orders.some(item => item.status === 'working')) return 'working';
  const evidence = commandLogs(priority.id).some(record => record.worker === workerId);
  return evidence || orders.some(item => item.status === 'done') ? 'done' : 'available';
}

function cmBackdrop() {
  const ticks = Array.from({length:72}, (_,i) => {
    const a = i * Math.PI / 36;
    const inner = i % 6 === 0 ? 44.1 : 45.4;
    return `M ${50 + inner*Math.cos(a)} ${50 + inner*Math.sin(a)} L ${50 + 46*Math.cos(a)} ${50 + 46*Math.sin(a)}`;
  }).join(' ');
  return `<svg class="cm-fieldwork" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs><radialGradient id="cm-horizon-light"><stop offset="0" stop-color="#234a7b" stop-opacity=".24"/><stop offset=".62" stop-color="#1a3961" stop-opacity=".14"/><stop offset="1" stop-color="#0e2647" stop-opacity=".07"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" fill="url(#cm-horizon-light)"/>
    <circle class="cm-outer-orbit" cx="50" cy="50" r="55"/>
    ${[15,29,44].map(radius=>`<circle class="cm-orbit" cx="50" cy="50" r="${radius}"/>`).join('')}
    <path class="cm-ticks" d="${ticks}"/>
  </svg>`;
}

function cmNetwork(points) {
  const links = [];
  const markers = [];
  C.dependencies.forEach((dependency,index) => {
    const a = points[dependency.from], b = points[dependency.to];
    if (!a || !b) return;
    const mid = {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    links.push(`<path d="M ${a.x} ${a.y} L ${b.x} ${b.y}"/>`);
    const names = C.priorities[dependency.from].title + ' and ' + C.priorities[dependency.to].title;
    markers.push(`<button type="button" class="cm-dependency" style="left:${mid.x}%;top:${mid.y}%" data-act="dependency" data-id="${index}" title="${h(dependency.label)}" aria-label="Inspect dependency between ${h(names)}: ${h(dependency.label)}"><span>${ico('link',13)}</span><small>${h(dependency.label)}</small></button>`);
  });
  return `<svg class="cm-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${links.join('')}</svg>${markers.join('')}`;
}

function cmDirectionState(direction) {
  return commandDirectionReviewPending(direction) ? 'needs' : direction.status;
}

function cmDirectionList(directions) {
  if (!directions.length) return '';
  const count = directions.length;
  const order = {needs:0,blocked:1,working:2,done:3};
  const entries = directions.slice().sort((a,b) => order[cmDirectionState(a)] - order[cmDirectionState(b)]);
  return `<details class="cm-assignments"><summary>${ico('files',15)} <span>Assignments</span> <b>${count}</b></summary>
    <div>${entries.map(item=>{
      const state = cmDirectionState(item);
      return `<button type="button" class="cm-order" data-act="direction-view" data-p="${h(item.priority)}" data-id="${h(item.id)}">
        <span>${h(item.goal)}</span><small><i class="cm-state-symbol cm-state-${h(state)}" aria-hidden="true"></i>${h(CM_STATES[state])}</small>
      </button>`;
    }).join('')}</div></details>`;
}

function cmStation({id,pid,title,icon,state,point,openCount,stakes,stakesLabel,deadline,selected,crew,pick,ping,directions,role}) {
  const quiet = state === 'done';
  const due = cmDate(deadline);
  const size = 29 + 5 * Math.min(3, Math.max(1, Number(stakes) || 1));
  const pos = id === 'payments' || point.y > 50 ? 'below' : 'above';
  const stateLabel = CM_STATES[state] || 'Available to assign';
  const label = [title, role, stateLabel, stakesLabel, due && state !== 'available' ? 'Review ' + due : '',openCount ? `${openCount} unverified ${openCount === 1 ? 'item' : 'items'}` : ''].filter(Boolean).join(' · ');
  const age = Math.max(0,Date.now() - Number(ping || 0));
  const pings = age < 2450;
  const acts = pick ? 'pick-worker' : crew ? 'worker' : 'zoom';
  const assignment = directions.find(commandDirectionReviewPending) || directions.find(item=>item.status==='blocked') || directions[0];
  const status = `${CM_STATES[state] ? `<i class="cm-state-symbol cm-state-${state}" aria-hidden="true"></i>` : ''}${stateLabel}`;
  return `<div class="cm-station cm-${state}${selected?' cm-selected':''}${pings?' cm-fresh-ping':''}" data-position="${pos}" data-side="${point.x<50?'left':'right'}" style="--x:${point.x};--y:${point.y};--base-d:${size}px;--ping-delay:-${Math.floor(age < 2450 ? age : 0)}ms">
    <span class="cm-fog${openCount?' cm-fog-visible':''}" aria-hidden="true"></span>
    <button type="button" class="cm-target" data-act="${acts}" data-id="${h(id)}" data-p="${h(pid)}" aria-label="${h((pick?'Select worker: ':'') + label)}" aria-pressed="${!!selected}" title="${h(label)}">
      <span class="cm-stone">${ico(quiet?'check':icon,crew?20:22)}${pick&&selected?'<b class="cm-selected-check">✓</b>':''}</span>
      <span class="cm-copy"><strong>${h(title)}</strong><span class="cm-status">${status}</span></span>
    </button>
    ${assignment ? `<button class="cm-assignment-pin" type="button" data-act="direction-view" data-p="${h(pid)}" data-id="${h(assignment.id)}" aria-label="${h('Open assignment: '+assignment.goal)}" title="${h(assignment.goal)}">${ico('files',12)}</button>` : ''}
  </div>`;
}

function cmLegend(picks) {
  return `<details class="cm-legend"><summary>${ico('question',15)}<span>Legend</span></summary>
    <div class="cm-legend-content" role="group" aria-label="Map legend"><div class="cm-scale">
      <span><i class="cm-distance-key" aria-hidden="true"></i>Closer means a decision is due sooner</span>
      <span><i class="cm-stakes-key" aria-hidden="true"></i>Larger means more is at stake</span>
    </div><div class="cm-keys">${Object.entries(CM_STATES).map(([state,label])=>`<span><i class="cm-state-symbol cm-state-${state}" aria-hidden="true"></i>${label}</span>`).join('')}
      <span><i class="cm-fog-key" aria-hidden="true"></i>Unverified</span>${picks?'':'<span><i class="cm-line-key" aria-hidden="true"></i>Dependency</span>'}</div></div>
  </details>`;
}

function commandMap() {
  const priority = commandPriority(UI.pick?.priority || UI.priority) || commandPriority('freshness');
  const crew = !!(UI.zoom || UI.pick);
  const selected = UI.pick?.workers || [];
  const directions = Array.isArray(S.directions) ? S.directions : [];
  const teamDirections = directions.filter(order=>order.priority === priority.id);
  const workerIds = UI.pick ? Object.keys(C.workers) : [...new Set([...priority.workers,...teamDirections.flatMap(item=>item.workers)])];
  const points = {};
  const stations = [];
  if (crew) {
    const open = commandOpen(priority.id);
    const state = commandStatus(priority.id);
    for (const id of workerIds) {
      const worker = C.workers[id];
      if (!worker) continue;
      const work = open.filter(item=>item.worker === id);
      const waiting = workWorkerWaiting(priority.id,id);
      const status = cmWorkerState(priority,id,open,state,teamDirections,waiting);
      const due = waiting[0]?.deadline || work.map(item=>item.due).filter(Boolean).sort()[0] || priority.deadline;
      const point = cmPoint(CM_CREW_BEARINGS[id],status,due);
      stations.push(cmStation({id,pid:priority.id,title:worker.name,icon:CM_ICONS[id],state:status,point,openCount:work.length,stakes:priority.stakes,stakesLabel:priority.stakesLabel,deadline:due,selected:UI.pick?selected.includes(id):UI.worker===id,crew:true,pick:!!UI.pick,ping:status==='needs'||status==='blocked'?UI.pings?.[priority.id]:0,directions:[],role:worker.role}));
    }
  } else {
    for (const id of Object.keys(C.priorities)) {
      const item = commandPriority(id);
      const state = commandStatus(item.id);
      const point = cmPoint(CM_BEARINGS[item.id],state,item.deadline);
      points[item.id] = point;
      stations.push(cmStation({id:item.id,pid:item.id,title:item.title,icon:CM_ICONS[item.id],state,point,openCount:commandOpen(item.id).length,stakes:item.stakes,stakesLabel:item.stakesLabel,deadline:item.deadline,selected:UI.priority===item.id,crew:false,pick:false,ping:UI.pings?.[item.id],directions:directions.filter(order=>order.priority===item.id)}));
    }
  }
  const mapCount=crew?workerIds.length:Object.keys(C.priorities).length;
  const focusWorker=crew && UI.worker && C.workers[UI.worker];
  const focusLabel=focusWorker?focusWorker.name:priority.title;
  return `<section class="cm-map${crew?' cm-worker-map':''}" aria-labelledby="cm-map-title">
    <header class="cm-map-head"><div class="cm-map-title"><h2 id="cm-map-title">${UI.pick?'Select workers':crew?h(priority.title):'Work map'}</h2><span class="cm-map-count">${mapCount} ${crew?(mapCount===1?'worker':'workers'):(mapCount===1?'priority':'priorities')}</span></div>
      <div class="cm-map-tools">${crew && !UI.pick ? `<button type="button" class="cm-zoom-out" data-act="zoom-out">${ico('minus',14)}Zoom out</button>` : UI.pick ? `<span class="cm-selected-count">${selected.length} selected</span>` : ''}${cmLegend(crew)}</div></header>
    <div class="cm-stage"><div class="cm-plane">${cmBackdrop()}${!crew?cmNetwork(points):''}
      <div class="cm-center" title="Your decision horizon"><span class="cm-center-mark"><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M3 9V4h5m12 0h5v5m0 10v5h-5m-12 0H3v-5" fill="none" stroke="currentColor" stroke-width="1.35"/><path d="m14 8 6 6-6 6-6-6z" fill="none" stroke="currentColor" stroke-width="1.65"/><circle cx="14" cy="14" r="1.5" fill="currentColor"/></svg></span><strong>You</strong></div>
      ${stations.join('')}</div>
      </div>${UI.pick?'':`<footer class="cm-map-footer"><span class="cm-focus-label"><span>${focusWorker?'Selected worker':'Selected priority'}</span><strong>${h(focusLabel)}</strong></span><button type="button" data-act="jump-section" data-id="task-host" class="cm-view-tasks">${ico('files',15)}View tasks</button></footer>${cmDirectionList(crew ? teamDirections : directions)}`}</section>`;
}
