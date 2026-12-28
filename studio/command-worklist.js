// Task presentation uses the same check, direction, and decision records as Operations.
const worklistTitles = {
  'credit-file-order':'Verify that lender files contain the latest balances',
  'payments-file-test':'Run the witnessed payment recovery test',
  'stream-full-rehearsal':'Test playback in both regions at 24M streams',
  'credit-lender-view':'Trace the outdated balance seen by a lender',
  'credit-concentration':'Identify the sources of late updates',
  'credit-overlap':'Check for overlapping borrower updates',
  'payments-late':'Measure the time to recover payments',
  'payments-posted-once':'Reconcile test instructions with posted payments',
  'stream-passing':'Verify playback at 18M concurrent streams',
  'stream-forecast':'Check the peak audience forecast',
  'stream-option':'Check the terms for extra event capacity'
};
const worklistPriorityTitles = {
  freshness:'Decide which lender files to release',
  payments:'Decide whether to roll out the payments update',
  streaming:'Decide whether to reserve extra event capacity'
};
const worklistStates = {
  needs:{label:'Needs you',icon:'flag'}, blocked:{label:'Blocked',icon:'alert'},
  open:{label:'Ready to assign',icon:'circle'}, working:{label:'In progress',icon:'clock'},
  done:{label:'Complete',icon:'check'}
};

function worklistAction(act,id,label) {
  return {act,id,label};
}

function worklistCheck(record,openItem) {
  const job=openItem?.job;
  let action=worklistAction('assign',record.id,'Assign');
  if (record.status==='working') {
    action=worklistAction('worker',record.workers[0],'View worker');
  } else if (record.status==='blocked') {
    if (job?.humanReview) action=worklistAction('edit-finding',record.id,'Review wording');
    else if (job && C.levels.indexOf(commandLevel(job.worker,job.kind))<2)
      action=worklistAction('worker-level',job.worker,'Review autonomy');
    else action=worklistAction('assign',record.id,'Retry check');
  } else if (record.status==='done' && record.logs.length) {
    action=worklistAction('log','record-'+record.logs[0],'View result');
  }
  return {...record, title:openItem?.corrected ? record.title : worklistTitles[record.id] || record.title,
    kind:openItem?.corrected?'Finding review':'Verification',
    date:record.receipt?.at || record.deadline, dateLabel:record.receipt?'Recorded':'Due',
    action};
}

function worklistRecords(pid) {
  const records=workRecords({priority:pid});
  const open=new Map(commandOpen(pid).map(item=>[item.id,item]));
  const checks=new Set(records.filter(record=>record.type==='check').map(record=>record.id));
  const rows=[];
  for (const record of records) {
    if (record.type==='check') rows.push(worklistCheck(record,open.get(record.id)));
    else if (record.type==='direction') {
      const done=record.status==='done';
      rows.push({...record,kind:'Team assignment',date:done && record.receipt?.at || record.deadline,
        dateLabel:done && record.receipt?.at?'Recorded':'Due',
        action:worklistAction('direction-view',record.id,record.pending?'Review work':done?'View output':'Open task')});
    } else if (record.type==='priority' && (record.pending || record.receipt)) {
      rows.push({...record,status:record.pending?'needs':'done',owner:record.pending?'You':record.receipt.author,
        title:worklistPriorityTitles[pid] || record.decision, kind:record.pending?'Decision':record.receipt.label,
        date:record.pending?record.deadline:record.receipt.at,dateLabel:record.pending?'Due':'Recorded',
        action:worklistAction('back-brief',pid,record.pending?'Review decision':'View decision')});
    }
  }
  const logs=new Map(commandLogs(pid).map(log=>[log.id,log]));
  for (const fact of commandSettled(pid)) {
    if (checks.has(fact.id) || fact.unverified) continue;
    const logged=fact.logs.map(id=>logs.get(id)).filter(Boolean).sort((a,b)=>b.at.localeCompare(a.at));
    if (!logged.length) continue;
    rows.push({key:'finding:'+pid+':'+fact.id,status:'done',title:worklistTitles[fact.id] || fact.text,
      kind:'Evidence review',workers:[fact.worker],date:logged[0].at,dateLabel:'Verified',
      action:worklistAction('log',fact.id,'View evidence')});
  }
  const order={needs:0,blocked:1,working:2,open:3,done:4};
  return rows.sort((a,b)=>order[a.status]-order[b.status] ||
    (a.status==='done'?b.date.localeCompare(a.date):a.date.localeCompare(b.date)));
}

function worklistRow(pid,row) {
  const state=worklistStates[row.status] || {label:row.status,icon:'circle'};
  const members=row.workers.map(id=>C.workers[id]).filter(Boolean);
  const owners=row.owner || members.map(worker=>worker.name).join(', ');
  const action=row.action;
  const ownerIcon=row.owner?'people':members.length===1 ? members[0].icon : 'people';
  return `<li class="wl-row" data-task-key="${h(row.key)}" data-status="${h(row.status)}">
    <div class="wl-task"><strong>${h(row.title)}</strong><small>${h(row.kind)}<span aria-hidden="true"> · </span>${h(row.dateLabel)} <time datetime="${h(row.date)}">${h(briefDate(row.date))}</time></small></div>
    <div class="wl-owner"><span class="wl-avatar" aria-hidden="true" data-member="${h(row.owner?'human':members.length===1?members[0].id:'team')}">${ico(ownerIcon,15)}</span><span>${h(owners)}</span></div>
    <span class="wl-state" data-state="${h(row.status)}">${ico(state.icon,14)}${h(state.label)}</span>
    <button type="button" class="wl-action" data-act="${h(action.act)}" data-p="${h(pid)}" data-id="${h(action.id)}" aria-label="${h(action.label+' · '+row.title)}">${h(action.label)}</button>
  </li>`;
}

function commandWorklist(pid) {
  const priority=commandPriority(pid);
  const rows=worklistRecords(pid);
  return `<section class="wl-section" aria-labelledby="wl-heading">
    <header class="wl-head"><div class="wl-heading-group"><h2 id="wl-heading">Tasks</h2><span class="wl-scope">${h(priority.title)}</span></div>
      <a class="wl-inbox" href="${h(workOpsInboxHref(pid))}">${ico('files',15)}Open work inbox</a></header>
    ${rows.length ? `<div class="wl-labels" aria-hidden="true"><span>Task</span><span>Owner</span><span>Status</span><span></span></div>
      <ul class="wl-list" role="list">${rows.map(row=>worklistRow(pid,row)).join('')}</ul>` :
    '<p class="wl-empty">This priority has no tasks yet.</p>'}
  </section>`;
}
