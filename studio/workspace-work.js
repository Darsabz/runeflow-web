// The two workspaces read these records directly from the executive work engine.
// Operations worker IDs are existing persisted identities, independent of display names.
const WORK_OPERATIONS_WORKERS = Object.freeze({
  beacon: 'w-cloud-sre',
  nova: 'w-infra',
  muse: 'w-marketing',
  ledger: 'w-finops'
});

function workExecutiveWorkerId(operationsId) {
  return Object.keys(WORK_OPERATIONS_WORKERS).find(id => WORK_OPERATIONS_WORKERS[id] === operationsId) || '';
}

function workOpsWorkerHref(wid) {
  const id = Object.hasOwn(WORK_OPERATIONS_WORKERS,wid) && WORK_OPERATIONS_WORKERS[wid];
  return './operations.html' + (location.search || '') + (id ? '#/worker/' + encodeURIComponent(id) : '#/workers');
}

function workOpsInboxHref(pid='',wid='') {
  const priority = Object.hasOwn(C.priorities,pid) ? pid : '';
  const worker = Object.hasOwn(C.workers,wid) ? wid : '';
  const scope = priority || worker ? '/' + encodeURIComponent(priority) + '~' + encodeURIComponent(worker) : '';
  return './operations.html' + (location.search || '') + '#/inbox/executive' + scope;
}

function workExecutiveHref(pid,wid='',directionId='') {
  const root = './' + (location.search || '');
  if (!Object.hasOwn(C.priorities,pid)) return root;
  const params = new URLSearchParams({priority:pid,view:'team'});
  if (Object.hasOwn(C.workers,wid)) params.set('worker',wid);
  if (directionId) params.set('direction',directionId);
  return root + '#' + params.toString();
}

function workWorkerWaiting(pid,wid) {
  return commandWaitingItems().filter(item => {
    if (item.priority !== pid) return false;
    if (item.type === 'priority') return commandAdvice(pid).worker === wid;
    return S.directions.find(direction => direction.id === item.id)?.workers.includes(wid);
  });
}

function workPriorityRecord(pid) {
  const priority = commandPriority(pid);
  const advice = commandAdvice(pid);
  const receipt = S.decisions[pid] || null;
  const open = commandOpen(pid);
  return {key:'priority:'+pid,id:pid,type:'priority',priority:pid,priorityTitle:priority.title,workers:[advice.worker],
    title:priority.title,summary:advice.what,decision:advice.decision,recommendation:advice.recommendation,
    options:advice.options,open:open.map(item=>item.text),deadline:priority.deadline,status:commandStatus(pid),
    pending:!!S.pending[pid],logs:advice.logs,receipt,signature:commandDecisionStamp(pid)};
}

function workDirectionRecord(direction) {
  const pid = direction.priority;
  const pending = commandDirectionReviewPending(direction);
  const receipt = direction.review || null;
  const options = pending ? [{id:'accept',label:'Accept work'},{id:'return',label:'Return for more work'}] : [];
  const decision = pending ? 'Accept the ' + (direction.produced || 'work packet').toLowerCase() +
    ' for “' + direction.goal + '”, or return it with guidance?' : '';
  return {key:'direction:'+direction.id,id:direction.id,type:'direction',priority:pid,priorityTitle:commandBasePriority(pid).title,
    workers:direction.workers.slice(),title:direction.goal,summary:direction.result || direction.constraints || '',
    decision,recommendation:'',options,open:[],deadline:direction.deadline,status:pending?'needs':direction.status,pending,
    logs:[...new Set([...(direction.logIds || []),...(direction.sourceLogIds || [])])],
    receipt,signature:commandDirectionStamp(direction)};
}

function workCheckRecords(pid) {
  const priority = commandBasePriority(pid);
  const open = commandOpen(pid);
  const items = new Map(priority.open.map(item => [item.id,item]));
  for (const item of open) items.set(item.id,item);
  // Include the verification trail for a corrected finding after that finding becomes settled.
  for (const job of S.jobs.filter(item => item.priority === pid && item.correctionId)) {
    const finding = priority.settled.find(item => item.id === job.itemId);
    if (finding && !items.has(finding.id)) items.set(finding.id,finding);
  }
  return Array.from(items.values(),item => {
    const liveCorrection = S.corrections[pid+':'+item.id];
    const job = [...S.jobs].reverse().find(job => job.priority === pid && job.itemId === item.id &&
      (!liveCorrection || job.correctionId === liveCorrection.id));
    const worker = job?.worker || item.worker;
    const unassigned = !job;
    const summary = job?.result || item.resolve || '';
    const receipt = job?.logId ? {id:job.id,label:job.status === 'done'?'Check passed':'Check recorded',
      author:C.workers[worker].name,at:job.completedAt,next:job.result} : null;
    return {key:'check:'+pid+':'+item.id,id:item.id,type:'check',priority:pid,priorityTitle:priority.title,
      workers:[worker],title:item.text,summary,decision:'',recommendation:'',options:[],open:[],
      deadline:item.due || priority.deadline,status:unassigned?'open':job.status,
      pending:false,logs:job?.logId ? [job.logId] : [],receipt,signature:''};
  });
}

function workRecords({priority='',worker=''}={}) {
  const records = [];
  for (const pid of Object.keys(C.priorities)) {
    if (priority && priority !== pid) continue;
    records.push(workPriorityRecord(pid));
    for (const direction of S.directions) if (direction.priority === pid) records.push(workDirectionRecord(direction));
    records.push(...workCheckRecords(pid));
  }
  return worker ? records.filter(record => record.workers.includes(worker)) : records;
}

function workRecord(key) {
  const [kind,id] = String(key).split(':');
  if (kind === 'priority' && Object.hasOwn(C.priorities,id)) return workPriorityRecord(id);
  if (kind === 'direction') {
    const direction = S.directions.find(item => item.id === id);
    return direction ? workDirectionRecord(direction) : null;
  }
  if (kind === 'check' && Object.hasOwn(C.priorities,id)) return workCheckRecords(id).find(item=>item.key === key) || null;
  return null;
}

function workAct(key,choice,note,expectedSignature) {
  commandReload();
  const record = workRecord(key);
  if (!record?.pending || !expectedSignature || record.signature !== expectedSignature) {
    throw Error('This request changed or has already been reviewed. Open the current record before deciding.');
  }
  return record.type === 'priority'
    ? commandDecide(record.priority,choice,expectedSignature)
    : commandReviewDirection(record.id,choice,note,expectedSignature);
}
