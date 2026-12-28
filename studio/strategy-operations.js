'use strict';

// These records have their own owners and work queues outside the industry briefs.
function strategyOpsRecords(workerId = '') {
  const groups = {blocked:[], approvals:[], review:[], working:[], queued:[], finished:[]};
  const tasks = OP().tasks;
  const taskByKey = new Map(tasks.map(task => [task.id, task]));
  const runs = new Map(state.runs.map(run => [run.id, run]));
  const rooms = new Map(state.rooms.map(room => [room.id, room]));
  const pendingTasks = new Set();
  for (const approval of state.approvals) {
    if (approval.status !== 'Pending') continue;
    const task = taskByKey.get(approval.task);
    const run = runs.get(approval.run);
    if (task?.directionId || rooms.get(run?.room)?.priorityId) continue;
    const owner = approval.worker || task?.worker;
    if (workerId && workerId !== owner) continue;
    if (task) pendingTasks.add(task.id);
    groups.approvals.push({id:approval.id, action:'approval', owner, title:task?.title || approval.title,
      detail:approval.description || approval.impact, priority:task?.priority, at:approval.at || 0});
  }
  const statuses = {Blocked:'blocked','Needs review':'review',Working:'working',Queued:'queued',Rework:'queued',Accepted:'finished'};
  for (const task of tasks) {
    if (task.directionId || (workerId && task.worker !== workerId) || pendingTasks.has(task.id)) continue;
    const group = task.status === 'Awaiting approval' ? 'blocked' : statuses[task.status];
    if (!group) continue;
    const detail = task.status === 'Awaiting approval' ? 'The task is waiting for approval. Its pending proposal is missing.' :
      task.blockReason && group === 'blocked' ? task.blockReason :
      group === 'review' ? task.criteria : task.status === 'Rework' ? task.reviewNote || task.brief : task.brief;
    groups[group].push({id:task.id, action:'op-task', owner:task.worker, title:task.title, detail,
      priority:task.priority, at:task.acceptedAt || task.completed || task.started || task.created || 0});
  }
  for (const room of rooms.values()) {
    if (room.priorityId) continue;
    for (const task of room.tasks || []) {
      const owner = task.status === 'Peer review' && task.reviewer ? task.reviewer : task.owner;
      if (task.directionId || (workerId && owner !== workerId)) continue;
      const group = {Blocked:'blocked',Working:'working','Peer review':'working',Planned:'queued',Done:'finished'}[task.status];
      if (!group) continue;
      groups[group].push({id:task.id, action:'room-task-view', owner, roomId:room.id, title:task.title,
        detail:task.blockedReason || task.description, at:task.completed || task.started || task.created || 0});
    }
  }
  const priorityRank = {Urgent:3, High:2, Normal:1, Low:0};
  for (const [group, records] of Object.entries(groups)) {
    records.sort((a,b) => (group === 'finished' ? 0 : (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0)) || b.at - a.at);
  }
  return groups;
}

function strategyOpsCount(count, one, many) { return count + ' ' + (count === 1 ? one : many); }

function strategyOpsSummary(groups) {
  const attention = groups.blocked.length + groups.approvals.length + groups.review.length;
  const components = [
    [groups.blocked.length, 'blocked assignment','blocked assignments'],
    [groups.approvals.length, 'proposed action awaiting approval','proposed actions awaiting approval'],
    [groups.review.length, 'deliverable ready for review','deliverables ready for review']
  ].filter(([count]) => count).map(([count, one, many]) => strategyOpsCount(count, one, many));
  return {
    attention, headline:components.join(' · ') || 'No pending reviews or blocks',
    activity:[groups.working.length ? strategyOpsCount(groups.working.length,'assignment in progress','assignments in progress') : '',
      groups.queued.length ? strategyOpsCount(groups.queued.length,'assignment waiting to run','assignments waiting to run') : ''].filter(Boolean).join(' · ')
  };
}

function strategyOpsLine() {
  const groups = strategyOpsRecords();
  const {attention, activity} = strategyOpsSummary(groups);
  if (attention) return [
    [groups.approvals.length, 'approval', 'approvals'], [groups.review.length, 'review', 'reviews'],
    [groups.blocked.length, 'blocker', 'blockers']
  ].filter(([count]) => count).map(([count, one, many]) => strategyOpsCount(count, one, many)).join(' · ');
  return activity || 'No outstanding workforce assignments';
}

function strategyOpsControl() {
  return `<button type="button" class="quiet sw-ops-summary" data-action="strategy-ops-open" aria-label="Worker assignments" aria-describedby="sw-ops-count">
    ${icon('workers',16)}<span>Worker assignments<small id="sw-ops-count">${esc(strategyOpsLine())}</small></span></button>`;
}

function strategyOpsAnswer(workerId = '') {
  const groups = strategyOpsRecords(workerId);
  const {headline, activity} = strategyOpsSummary(groups);
  const priorityItem = groups.blocked[0] || groups.approvals[0] || groups.review[0];
  const active = groups.working[0] || groups.queued[0];
  const latest = groups.finished[0];
  const opsLinks = [];
  const statements = [headline + '.'];
  const describe = item => (W(item.owner)?.name || 'Assigned worker') + ' · ' + item.title;
  if (priorityItem) {
    statements.push(describe(priorityItem) + '.' + (priorityItem.detail ? ' ' + executiveExcerpt(priorityItem.detail,160) : ''));
    opsLinks.push({label:'Inspect ' + priorityItem.title, action:priorityItem.action, id:priorityItem.id});
  }
  if (active) {
    statements.push(activity + '. ' + (groups.working.length ? 'In progress' : 'Waiting to run') + ' · ' + describe(active) + '.');
    opsLinks.push({label:'Inspect ' + active.title, action:active.action, id:active.id});
  } else if (!priorityItem && latest) {
    statements.push('Latest completed work · ' + describe(latest) + '.');
    opsLinks.push({label:'Inspect ' + latest.title, action:latest.action, id:latest.id});
  } else if (!priorityItem) {
    statements.push('There are no recorded assignments in this scope.');
  }
  return {kind:'operations', priorityId:null, title:workerId && W(workerId) ? W(workerId).name + '’s workforce assignments' : 'Work outside the industry projects',
    answer:statements.join(' '), opsLinks, sourceIds:[], reportIds:[], noteIds:[], recordIds:[]};
}

function strategyOpsEntry(item) {
  const owner = W(item.owner);
  return `<div class="minirow"><div class="grow"><strong>${esc(item.title)}</strong>
    <small>${owner ? button(esc(owner.name),'exec-worker','quiet ex-link',owner.id) : 'Assigned worker'}${item.roomId ? ' · ' + button(esc(R(item.roomId)?.name || 'Breakout room'),'exec-room','quiet ex-link',item.roomId) : ''}</small>
    ${item.detail ? `<p>${esc(executiveExcerpt(item.detail,200))}</p>` : ''}</div>
    ${button('Inspect', item.action, 'quiet ex-link', item.id)}</div>`;
}

function strategyOpsAction(action) {
  if (action === 'strategy-ops-inbox') { closeModal(); opsSection = 'tasks'; opsFilter = 'All'; opsQuery = ''; go('inbox'); return true; }
  if (action !== 'strategy-ops-open') return false;
  const groups = strategyOpsRecords();
  const summary = strategyOpsSummary(groups);
  const sections = [
    ['blocked', 'Blocked work'], ['approvals','Proposals awaiting a decision'], ['review','Deliverables to accept'],
    ['working','In progress'], ['queued','Waiting to run']
  ];
  const body = sections.filter(([key]) => groups[key].length).map(([key,label]) => {
    const items = groups[key];
    return `<section class="ex-source"><h3>${esc(label)} · ${items.length}</h3>${strategyOpsEntry(items[0])}
      ${items.length > 1 ? `<details><summary>Show ${items.length - 1} more</summary>${items.slice(1).map(strategyOpsEntry).join('')}</details>` : ''}</section>`;
  }).join('');
  executiveModal('Work outside the industry projects', `<p class="ex-note">Current worker assignments, team rooms and approval requests in this workspace.</p>
    <div class="ex-answer"><h3>${esc(summary.headline)}</h3>${summary.activity ? `<p>${esc(summary.activity)}</p>` : ''}</div>
    ${body}${groups.finished.length ? `<details class="ex-source"><summary>Latest completed work</summary>${strategyOpsEntry(groups.finished[0])}</details>` : ''}
    <div class="modal-actions">${button('Close','close-modal','secondary')}${button('Open work inbox','strategy-ops-inbox','quiet')}</div>`);
  return true;
}
