/* Persistent browser-local operating workflows. All executions and access checks are simulated. */
function ensureOperations(s){
 const now=Date.now();
 if(!s.operations){
  s.operations={version:1,profiles:{},readiness:{},tasks:[],memories:[],evaluations:[],scheduleEvents:[],members:[{id:'owner',name:'Dariush',role:'Administrator',team:'Workspace',status:'Active'},{id:'cloud-lead',name:'Jordan Lee',role:'Manager',team:'Cloud operations',status:'Active'},{id:'security-lead',name:'Morgan Chen',role:'Manager',team:'Security',status:'Active'}],policies:{name:'Enterprise workspace',retention:90,maxConcurrent:4,dailyTasks:100,approvalHours:24}};
  for(const w of s.workers){s.operations.profiles[w.id]=defaultProfile(w,now);for(const id of w.tools)if(!s.operations.readiness[id])s.operations.readiness[id]={status:s.connections.includes(id)?'Ready':'Not connected',tested:s.connections.includes(id)?now:0,owner:'owner',note:'Sample connectivity check'};}
  const samples=[['Azure network morning review','w-azure-network','High','Queued','Summarize VPN health, highlight broad NSG rules, and attach dated evidence.'],['Prepare endpoint compliance handoff','w-endpoint','Normal','Blocked','Identify noncompliant fixture devices and prepare a manager handoff.'],['Review cloud cost opportunities','w-finops','Normal','Accepted','State assumptions and identify owners before recommending savings.'],['Draft the incident update','w-service-desk','High','Awaiting approval','Keep the message factual and mark unverified impact as unknown.']];
  for(const [title,wid,priority,status,criteria] of samples){const w=s.workers.find(x=>x.id===wid);if(!w)continue;const t={id:'work-'+wid,title,worker:wid,priority,status,brief:criteria,criteria,due:now+86400000,created:now-3600000,baseline:20,reviewMinutes:status==='Accepted'?6:0,acceptedAt:status==='Accepted'?now-1800000:null,external:status==='Awaiting approval',attempt:0,events:[{at:now-3600000,text:'Task assigned in the sample workspace.'}],output:status==='Accepted'||status==='Awaiting approval'?w.sampleReport||'Sample report prepared.':''};s.operations.tasks.push(t);
   if(status==='Blocked'){t.blockReason='Intune connection needs a successful retest.';s.operations.readiness.intune={status:'Blocked',owner:'owner',tested:now,note:'Simulated expired authorization. Test the connection to recover.'};}
   if(status==='Awaiting approval'){t.version=w.version;const a={id:'ops-seed-approval',worker:wid,task:t.id,title:'Approve: '+title,description:'Publish the prepared incident summary to the demo service desk channel.',status:'Pending',at:now-1800000,expires:now+86400000,approver:'owner',target:'Service desk / incident updates (demo)',parameters:{operation:'post_update',body:t.output},impact:'One simulated team update; no real message is sent.',workerVersion:w.version};s.approvals.push(a);}
  }
 }
 for(const w of s.workers){if(!s.operations.profiles[w.id])s.operations.profiles[w.id]=defaultProfile(w,now);}
 ensureWorkerKnowledge(s, now);
 ensureAssignments(s);
}

function ensureWorkerKnowledge(workspace, now) {
 const operations = workspace.operations;
 if (operations.knowledgeVersion >= 1) return;
 const memories = operations.memories ??= [];
 const existingIds = new Set(memories.map(memory => memory.id));
 const workers = new Set(workspace.workers.map(worker => worker.id));
 const expires = now + operations.policies.retention * 86400000;
 for (const [worker, examples] of Object.entries(WORKER_KNOWLEDGE_EXAMPLES)) {
  if (!workers.has(worker)) continue;
  for (const example of examples) {
   const id = 'knowledge-' + worker + '-' + example.id;
   if (existingIds.has(id)) continue;
   memories.push({
    id, worker, exampleId: example.id, title: example.title, text: example.text, source: example.source,
    scope: 'Private', expires, updated: now, status: 'Active'
   });
   existingIds.add(id);
  }
 }
 operations.knowledgeVersion = 1;
}
function defaultProfile(w,now=Date.now()){return {manager:'owner',scope:w.id==='w-azure-network'?'Azure sandbox / Northstar network':EfromSeed(w.env),runbook:'Review evidence, document assumptions, and escalate uncertain changes.',escalation:'Escalate uncertain findings to the assigned manager.',cadence:'Daily',time:w.schedule||'08:00',timezone:w.timezone||'America/Los_Angeles',enabled:false,next:null,eventType:'Manual only',missed:0,promotedVersion:w.version||1,versions:[{version:w.version||1,at:now,note:'Current demo configuration'}]};}
function EfromSeed(id){return ENVIRONMENTS.find(e=>e.id===id)?.name||'Unassigned'}
const OP=()=>state.operations, taskById=id=>OP().tasks.find(t=>t.id===id), member=id=>OP().members.find(m=>m.id===id);
let opsSection='tasks',opsFilter='All',opsQuery='',settingsSection='workspace',catalogSection='agents',analyticsSection='outcomes';
function opTabs(items,selected,action){return `<div class="tabs">${items.map(([id,label])=>`<button class="tab ${selected===id?'active':''}" data-action="${action}" data-id="${id}">${label}</button>`).join('')}</div>`}
function field(label,id,value='',type='text'){return `<label class="field">${label}<input id="${id}" type="${type}" value="${esc(value)}" maxlength="160"></label>`}
function area(label,id,value=''){return `<label class="field">${label}<textarea id="${id}" maxlength="3000">${esc(value)}</textarea></label>`}
function selectField(label,id,options,value){return `<label class="field">${label}<select id="${id}">${options.map(o=>{const [v,n]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(n)}</option>`}).join('')}</select></label>`}
function formEnd(action,id='',label='Save changes'){return `<p id="ops-error" class="form-error" role="alert"></p><div class="modal-actions">${button('Cancel','close-modal','secondary')}${button(label,action,'primary',id)}</div>`}
function val(id){return $('#'+id)?.value.trim()||''}function err(message){const el=$('#ops-error');if(el)el.textContent=message;else toast(message);return false}
function opSave(message){persist();event(message,'Operations');closeModal();render();toast(message)}
function taskEvent(t,text,now=Date.now()){t.events.push({at:now,text});}
function readiness(id){if(!state.connections.includes(id))return {status:'Not connected',owner:'owner',note:'Connect this tool in the catalog.'};return OP().readiness[id]||{status:'Untested',owner:'owner',note:'Run a connectivity test.'}}
function readyBlock(w){const bad=w.tools.find(id=>readiness(id).status!=='Ready');return bad?`${T(bad)?.name||bad}: ${readiness(bad).status}. Open capabilities and test the connection.`:''}
function taskBlock(t,now=Date.now()){
 const w=W(t.worker);if(!w||w.status!=='Running')return 'The assigned worker must be running.';
 if(t.taskTemplate?.agents.some(id=>!w.agents.includes(id)||!A(id)))return 'An assigned task specialist is no longer available. Choose a new task or restore its agent.';
 const p=OP().profiles[w.id];if(!p?.manager||member(p.manager)?.status!=='Active'||!p.scope||!p.runbook)return 'Complete worker onboarding with an active manager, scope, and runbook.';
 if(state.runs.some(r=>r.worker===w.id&&r.status==='In progress'))return 'This worker is already executing a task.';
 if(OP().tasks.filter(x=>x.status==='Working').length>=OP().policies.maxConcurrent)return 'Workspace concurrency limit reached. Try again after work finishes.';
 const today=new Date(now).toISOString().slice(0,10);if(OP().tasks.filter(x=>x.started&&new Date(x.started).toISOString().slice(0,10)===today).length>=OP().policies.dailyTasks)return 'Workspace daily task limit reached.';
 if(t.external&&!w.approval)return 'External actions are disabled for this worker. Edit its approval policy first.';
 return readyBlock(w);
}
function beginWork(t,now=Date.now()){
 if(!t||!['Queued','Blocked','Rework'].includes(t.status))return 'This task cannot be started in its current state.';
 const reason=taskBlock(t,now);if(reason){t.status='Blocked';t.blockReason=reason;taskEvent(t,reason,now);return reason;}
 const w=W(t.worker);t.status='Working';t.blockReason='';t.started=now;t.finish=now+4200;t.version=w.version;t.attempt++;t.snapshot={context:t.context||'',agents:(t.taskTemplate?.agents||w.agents).slice(),scope:OP().profiles[w.id].scope,runbook:OP().profiles[w.id].runbook,memories:OP().memories.filter(m=>w.memory&&m.worker===w.id&&m.status==='Active'&&(!m.expires||m.expires>now)).map(m=>({title:m.title,text:m.text,source:m.source})),tools:w.tools.slice(),observations:w.tools.map(id=>({tool:id,operation:'read_fixture',status:readiness(id).status,at:now,source:'Bundled demonstration dataset',result:'Sample observation available; no API request made.'}))};t.run=uid();state.runs.unshift({id:t.run,worker:w.id,title:t.title,status:'In progress',at:now,duration:0,cost:.12,source:'Work inbox',result:'',task:t.id});taskEvent(t,'Execution started with a snapshot of assigned scope and active memory.',now);return '';
}
function operationTick(now=Date.now()){
 let changed=false;ensureOperations(state);
 for(const a of state.approvals.filter(a=>a.task&&a.status==='Pending'&&a.expires<=now)){a.status='Expired';const t=taskById(a.task);if(t){t.status='Blocked';t.blockReason='Approval expired. Retry to prepare a fresh proposal.';const r=state.runs.find(r=>r.id===t.run);if(r)r.status='Cancelled';taskEvent(t,t.blockReason,now);}changed=true;}
 for(const t of OP().tasks.filter(t=>t.status==='Working')){
  const w=W(t.worker);if(w?.status!=='Running'||w?.version!==t.version){t.status='Blocked';t.blockReason='Worker paused, retired, or changed during execution. Retry after review.';const r=state.runs.find(r=>r.id===t.run);if(r){r.status='Cancelled';r.result=t.blockReason;}taskEvent(t,t.blockReason,now);changed=true;continue;}
  if(t.finish>now)continue;
  t.completed=now;t.status=t.external?'Awaiting approval':'Needs review';t.output=`SIMULATED DELIVERABLE\nTask: ${t.title}\nAssignment: ${t.brief}\nAdditional context: ${t.snapshot.context||'No additional context supplied.'}\nAssigned specialists: ${(t.snapshot.agents||[]).map(id=>A(id)?.name||id).join(', ')}\nAcceptance criteria: ${t.criteria}\nScope: ${t.snapshot.scope}\nRunbook: ${t.snapshot.runbook}\n\n${sampleOutput(w)}\n\nRetained context:\n${t.snapshot.memories.map(m=>m.title+': '+m.text+' (source: '+m.source+')').join('\n')||'No active worker memories.'}\n\nPrepared from demo fixtures. No external systems were accessed.`;
  const r=state.runs.find(r=>r.id===t.run);r.status=t.external?'Awaiting approval':'Completed';r.duration=4;r.result=t.output;
  taskEvent(t,'Fixture evidence gathered; deliverable ready for manager review.',now);
  if(t.external)state.approvals.unshift({id:uid(),worker:w.id,task:t.id,run:t.run,title:'Approve: '+t.title,description:'Review the exact proposed demo update before it is recorded.',status:'Pending',at:now,expires:now+OP().policies.approvalHours*3600000,approver:OP().profiles[w.id].manager,target:t.target||'Team updates / demo channel',parameters:{operation:'post_update',body:t.output},impact:'One simulated update. No real service is contacted.',workerVersion:w.version});changed=true;
 }
 for(const w of state.workers){const p=OP().profiles[w.id];if(!p.enabled||!p.next||p.next>now)continue;const due=p.next;p.next=nextSchedule(p,now);if(now-due>60000||w.status!=='Running'){p.missed++;OP().scheduleEvents.unshift({id:uid(),worker:w.id,at:now,status:'Missed',text:'Scheduled occurrence skipped while the page or worker was unavailable.'});changed=true;continue;}const t=makeTask(w.id,w.task||'Scheduled review','Review the scoped sample context and prepare a report.','Include source context and an owner handoff.');t.source='Schedule';OP().tasks.unshift(t);const reason=beginWork(t,now);OP().scheduleEvents.unshift({id:uid(),worker:w.id,at:now,status:reason?'Blocked':'Triggered',text:t.title});changed=true;}
 if(assignmentTick(now))changed=true;
 if(changed)OP().scheduleEvents=OP().scheduleEvents.slice(0,100);return changed;
}
function nextSchedule(p,now=Date.now()){
 if(p.cadence==='Hourly')return now+3600000;
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:p.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const start=Math.floor(now/60000)*60000+60000;
 for(let i=0;i<3000;i++){const at=start+i*60000;if(fmt.format(at)===p.time)return at;}return now+86400000;
}
function makeTask(worker,title,brief,criteria){return {id:uid(),worker,title,brief,criteria,priority:'Normal',status:'Queued',due:Date.now()+86400000,created:Date.now(),baseline:15,reviewMinutes:0,external:false,attempt:0,events:[{at:Date.now(),text:'Assignment created.'}]};}
function inbox() {
 const counts = {
   tasks: OP().tasks.filter(t=>!['Accepted','Cancelled'].includes(t.status)).length,
   approvals: state.approvals.filter(a=>a.status==='Pending').length,
   exceptions: OP().tasks.filter(t=>t.status==='Blocked').length,
 };
 const tabs = [['tasks',`Tasks <span class="badge">${counts.tasks}</span>`],['approvals',`Approvals <span class="badge">${counts.approvals}</span>`],['exceptions',`Exceptions <span class="badge">${counts.exceptions}</span>`],['activity','Activity']];
 if (typeof workRecords === 'function') {
   const pending = workRecords().filter(record => record.pending).length;
   tabs.splice(1, 0, ['executive',`Executive work <span class="badge">${pending}</span>`]);
 }
 let h = heading('Work inbox','The work, with a clear owner.','Assign outcomes, review deliverables, and resolve the exceptions that need you.',button('Assign task','op-new-task','primary','','plus')) + opTabs(tabs,opsSection,'op-inbox-tab');
 if (opsSection === 'executive') return h + opExecutiveWork('inbox',opExecutiveScope());
 if (opsSection === 'tasks' || opsSection === 'approvals') h += opExecutiveWork('preview');
 if(opsSection==='approvals')return h+approvals().replace(/^[\s\S]*?(?=<div class="notice")/,'');
 if(opsSection==='activity')return h+activity().replace(/^[\s\S]*?(?=<div class="toolbar")/,'');
 return h+`<div class="toolbar"><div class="search">${icon('search',16)}<input id="op-task-search" aria-label="Search assignments" placeholder="Find an assignment or worker…" value="${esc(opsQuery)}"></div>${selectField('Status','op-task-filter',['All','Queued','Working','Needs review','Awaiting approval','Accepted','Rework','Blocked','Cancelled'],opsFilter)}</div><div id="op-task-results">${taskList()}</div>`;
}
function taskList(worker){let list=OP().tasks.filter(t=>(!worker||t.worker===worker)&&(worker||opsSection!=='exceptions'||t.status==='Blocked')&&(worker||opsFilter==='All'||t.status===opsFilter)&&(worker||`${t.title} ${W(t.worker)?.name}`.toLowerCase().includes(opsQuery.toLowerCase())));return recurringAssignments(worker)+(list.length?`<section class="panel op-list">${list.map(t=>`<article class="op-task-row"><div class="op-task-icon">${wi(W(t.worker)||{})}</div><div class="grow"><button class="op-title" data-action="op-task" data-id="${t.id}">${esc(t.title)}</button><p>${esc(W(t.worker)?.name)} · ${esc(t.priority)} priority · ${assignmentTiming(t)}</p>${t.status==='Blocked'?`<small class="op-warning">${esc(t.blockReason)}</small>`:''}</div>${badge(t.status)}${button('Open','op-task','quiet',t.id,'arrow')}</article>`).join('')}</section>`:empty('No assignments here','Create a task or adjust your filters.',button('Assign task','op-new-task','primary')));}
function taskForm(id='',assigned=''){assignmentForm(id,assigned)}
function saveTaskForm(id){saveAssignmentForm(id)}
function showTask(id){const t=taskById(id);if(!t)return;modalContext={kind:'op-task',id,status:t.status};const w=W(t.worker);modal(esc(t.title),`<div class="actions op-spread"><span class="muted small">${esc(w?.name)} · ${esc(t.priority)} priority</span>${badge(t.status)}</div><div class="kv"><div><label>START TIME</label><p>${t.autoAt?assignmentDate(t.autoAt,t.timezone||'America/Los_Angeles'):t.due?date(t.due):'Not set'}</p></div><div><label>ATTEMPTS</label><p>${t.attempt}</p></div></div>${assignmentScheduleDetail(t)}<h3>Assignment</h3><p>${esc(t.brief)}</p>${taskContextDetails(t)}<h3>Acceptance criteria</h3><p>${esc(t.criteria)}</p>${t.status==='Blocked'?`<div class="notice warning">${esc(t.blockReason)} ${button('Open worker controls','op-worker-controls','quiet',t.worker)}</div>`:''}${t.output?`<details class="op-disclosure" open><summary>Deliverable</summary><pre class="result-box">${esc(t.output)}</pre></details>`:''}<details class="op-disclosure"><summary>Execution evidence · ${t.events.length} events</summary>${t.events.map(e=>`<div class="minirow"><div><strong>${esc(e.text)}</strong><small>${date(e.at)} · local demo event</small></div></div>`).join('')}${t.snapshot?`<p class="small">Configuration v${t.version} · ${t.snapshot.tools.length} tools · ${t.snapshot.memories.length} active memories</p><div class="op-evidence-tools">${(t.snapshot.observations||[]).map(o=>`<div class="minirow">${logo(o.tool)}<div class="grow"><strong>${esc(T(o.tool)?.name)} · ${esc(o.operation)}</strong><small>${date(o.at)} · ${esc(o.source)}<br>${esc(o.result)}</small></div>${badge(o.status)}</div>`).join('')}</div><p class="muted tiny">Evidence and tool reads are simulated. No external receipt exists.</p>`:''}</details>${t.status==='Needs review'?`${area('Reviewer note','op-review-note',t.reviewNote)}${field('Actual review effort (minutes)','op-review-minutes',t.reviewMinutes||5,'number')}`:''}${t.status==='Accepted'?`<div class="notice success">Accepted ${date(t.acceptedAt)} · ${t.reviewMinutes} review minutes recorded.</div>`:''}<div class="modal-actions">${['Queued','Blocked','Rework'].includes(t.status)?button('Edit','op-edit-task','secondary',id)+button('Run task','op-start-task','primary',id,'play'):''}${t.status==='Needs review'?button('Request rework','op-rework','secondary',id)+button('Accept deliverable','op-accept','primary',id,'check'):''}${t.status==='Awaiting approval'?button('Review proposed action','op-task-approval','primary',id):''}${!['Accepted','Cancelled'].includes(t.status)?button(t.repeatId?'Cancel this run':'Cancel task','op-cancel-task','quiet',id):''}${t.output?button('Download output','op-download','quiet',id,'download'):''}</div>`,true);}
function reviewTask(t,accepted,note,minutes){if(t.status!=='Needs review')return 'Only completed deliverables can be reviewed.';if(!Number.isFinite(minutes)||minutes<0||minutes>10000)return 'Enter valid review minutes.';if(!accepted&&note.length<5)return 'Explain the changes needed before requesting rework.';t.reviewNote=note;t.reviewMinutes=minutes;t.status=accepted?'Accepted':'Rework';if(accepted)t.acceptedAt=Date.now();taskEvent(t,accepted?'Manager accepted the deliverable.':'Manager requested rework: '+note);return '';}
function cancelTask(t){if(!t||['Accepted','Cancelled'].includes(t.status))return;t.status='Cancelled';taskEvent(t,'Task cancelled by workspace administrator.');for(const a of state.approvals.filter(a=>a.task===t.id&&a.status==='Pending'))a.status='Cancelled';const r=state.runs.find(r=>r.id===t.run);if(r&&['In progress','Awaiting approval'].includes(r.status))r.status='Cancelled';}
function workerOps(w){const p=OP().profiles[w.id],bad=w.tools.filter(t=>readiness(t).status!=='Ready').length;return `<div class="op-summary-strip"><span>${icon('workers',18)} Manager: <b>${esc(member(p.manager)?.name||'Unassigned')}</b></span><span>${icon('plug',18)} ${w.tools.length-bad}/${w.tools.length} tools ready</span><span>${icon('clock',18)} ${p.enabled?'Schedule enabled':'Schedule paused'}</span></div><div class="grid2 equal"><section class="panel"><div class="panel-head"><div><h2>Operating agreement</h2><p>Ownership, scope, and escalation</p></div>${button('Edit','op-onboard','quiet',w.id)}</div><div class="kv"><div><label>MANAGER</label><p>${esc(member(p.manager)?.name||'Unassigned')}</p></div><div><label>ENVIRONMENT SCOPE</label><p>${esc(p.scope||'Not set')}</p></div></div><h3 class="op-space">Runbook</h3><p class="small">${esc(p.runbook)}</p><h3>Escalation</h3><p class="small">${esc(p.escalation)}</p></section><section class="panel"><div class="panel-head"><div><h2>Schedule & events</h2><p>${esc(p.timezone)}</p></div>${button('Configure','op-schedule','quiet',w.id)}</div><div class="kv"><div><label>CADENCE</label><p>${esc(p.cadence)}${p.cadence==='Daily'?' · '+esc(p.time):''}</p></div><div><label>NEXT OCCURRENCE</label><p>${p.enabled&&p.next?date(p.next):'Paused'}</p></div><div><label>EVENT SUBSCRIPTION</label><p>${esc(p.eventType)}</p></div><div><label>MISSED OCCURRENCES</label><p>${p.missed}</p></div></div><div class="actions op-space">${button(p.enabled?'Pause schedule':'Enable schedule','op-toggle-schedule','secondary',w.id)}${button('Run now','op-schedule-now','quiet',w.id,'play')}${p.eventType!=='Manual only'?button('Simulate event','op-event','quiet',w.id,'bolt'):''}</div><p class="muted tiny">Local demo: schedules run while this page is open. Missed occurrences are recorded, never silently replayed.</p></section></div><section class="panel"><div class="panel-head"><div><h2>Lifecycle & release readiness</h2><p>Evaluate configuration changes before promoting a version.</p></div>${badge(w.status)}</div><div class="op-lifecycle"><div><span class="muted small">Configuration</span><strong>v${w.version}</strong></div><div><span class="muted small">Promoted</span><strong>v${p.promotedVersion}</strong></div><div><span class="muted small">Evaluation</span><strong>${latestEval(w)?.passed?'Passed':'Required'}</strong></div><div class="actions">${button('Evaluate','op-evaluate','secondary',w.id)}${button('Promote version','op-promote','primary',w.id)}${button(w.status==='Retired'?'Restore as draft':'Retire worker','op-retire','quiet',w.id)}</div></div><details class="op-disclosure"><summary>Version history</summary>${p.versions.map(v=>`<div class="minirow"><div><strong>v${v.version} · ${esc(v.note)}</strong><small>${date(v.at)}</small></div></div>`).join('')}</details><p class="muted tiny">Retirement pauses schedules and cancels active inbox work. Restoring keeps history and requires a new deployment.</p></section><section class="panel op-space"><div class="panel-head"><h2>Schedule history</h2></div>${OP().scheduleEvents.filter(e=>e.worker===w.id).slice(0,8).map(e=>`<div class="minirow"><div class="grow"><strong>${esc(e.text)}</strong><small>${date(e.at)}</small></div>${badge(e.status)}</div>`).join('')||'<p class="muted small">No occurrences recorded. Run now or simulate a configured event.</p>'}</section>`;}
function onboardingForm(id){const w=W(id),p=OP().profiles[id];modal('Operating agreement · '+esc(w.name),`${selectField('Accountable manager','op-manager',OP().members.filter(m=>m.status==='Active'&&m.role!=='Viewer').map(m=>[m.id,m.name]),p.manager)}${field('Environment scope','op-scope',p.scope)}${area('Responsibilities','op-mission',w.mission)}${area('Runbook / operating instructions','op-runbook',p.runbook)}${area('When and how to escalate','op-escalation',p.escalation)}${formEnd('op-save-onboard',id)}`,true);}
function bumpVersion(w,note){w.version=(w.version||1)+1;const p=OP().profiles[w.id];p.versions.unshift({version:w.version,at:Date.now(),note});p.versions=p.versions.slice(0,20);}
function scheduleForm(id){const p=OP().profiles[id];modal('Schedule & event subscriptions',`<div class="notice">Simulation only. No background server or external webhook is configured.</div><div class="fieldrow">${selectField('Cadence','op-cadence',['Daily','Hourly'],p.cadence)}${field('Daily start time','op-time',p.time,'time')}</div>${selectField('Timezone','op-timezone',['America/Los_Angeles','America/New_York','Europe/London','Asia/Tokyo','UTC'],p.timezone)}${selectField('Event subscription','op-event-type',['Manual only','Cloud monitoring alert','New service request','Document updated'],p.eventType)}${selectField('Schedule state','op-enabled',[['yes','Enabled while page is open'],['no','Paused']],p.enabled?'yes':'no')}${formEnd('op-save-schedule',id)}`);}
function capabilityPanel(w){return `<section class="panel op-space"><div class="panel-head"><div><h2>Capability readiness</h2><p>Test the tools this worker needs before assigning work.</p></div>${button('Test all tools','op-test-all','secondary',w.id,'refresh')}</div>${w.tools.map(id=>{const t=T(id),r=readiness(id);return `<div class="minirow">${logo(id)}<div class="grow"><strong>${esc(t?.name||id)}</strong><small>${esc(r.note||'Awaiting test')} · Owner: ${esc(member(r.owner)?.name||'Unassigned')}</small></div>${badge(r.status)}${button('Inspect','op-tool','quiet',id)}</div>`}).join('')}<p class="muted tiny">Connectivity and permission checks use fixtures. A Ready status does not indicate a real authenticated account.</p></section>`;}
function toolDetails(id){const t=T(id),r=readiness(id);modal(esc(t.name)+' · readiness',`${logo(id,true)}<p>${esc(t.desc)}</p><div class="actions op-spread">${badge(r.status)}<span class="muted small">${r.tested?'Last test: '+date(r.tested):'Not tested'}</span></div><p>${esc(r.note)}</p>${selectField('Connection owner','op-connection-owner',OP().members.filter(m=>m.status==='Active').map(m=>[m.id,m.name]),r.owner)}<h3>Illustrative permissions</h3><pre>${esc(t.scope)}</pre><div class="notice">All connection tests are simulated; no credentials are collected.</div><div class="modal-actions">${button('Save owner','op-tool-owner','secondary',id)}${button('Simulate failure','op-tool-fail','quiet',id)}${button('Test connection','op-test-tool','primary',id,'refresh')}</div>`);}
function testTool(id,failed=false){if(!state.connections.includes(id))state.connections.push(id);const prev=OP().readiness[id]||{};OP().readiness[id]={...prev,owner:prev.owner||'owner',status:failed?'Blocked':'Ready',tested:Date.now(),note:failed?'Simulated authorization failure. Retest to recover.':'Fixture test passed: connection, sample read, and permission boundary.'};}
function knowledgePanel(w) {
 const records = OP().memories.filter(record => record.worker === w.id);
 const now = Date.now();
 const explanation = w.memory
  ? 'Active notes are included when this worker starts an inbox task or a project assignment.'
  : 'Memory is off. Enable it in the worker configuration to use these notes in new assignments.';
 const cards = records.map(record => {
  const status = record.status === 'Archived' ? 'Archived' : record.expires && record.expires <= now ? 'Expired' : 'Active';
  const expiry = record.expires ? new Date(record.expires).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : 'No expiry';
  return `<article class="panel worker-note">
   <header class="panel-head"><h3>${esc(record.title)}</h3>${badge(status)}</header>
   <p class="worker-note-text">${esc(record.text)}</p>
   <dl class="worker-note-meta">
    <div><dt>Source</dt><dd>${esc(record.source)}</dd></div>
    <div><dt>Scope</dt><dd>${esc(record.scope)}</dd></div>
    <div><dt>Expires</dt><dd>${esc(expiry)}</dd></div>
   </dl>
   <div class="worker-note-actions">
    ${button('Use as template','op-template-memory','quiet',record.id)}
    ${button('Edit','op-edit-memory','quiet',record.id)}
    ${button(status === 'Archived' ? 'Restore' : 'Archive','op-archive-memory','quiet',record.id)}
   </div>
  </article>`;
 }).join('');
 return `<section class="worker-knowledge" aria-labelledby="worker-knowledge-title">
  <header class="worker-knowledge-head"><div><h2 id="worker-knowledge-title">Knowledge for ${esc(w.name)}</h2><p>${explanation}</p></div>
   ${button('Add memory','op-new-memory','primary',w.id,'plus')}</header>
  <div class="op-memory-grid">${cards || empty('Add the first note', 'Capture a rule, a lesson, or a handoff instruction this worker can use again.', button('Try an example','op-example-memory','secondary',w.id))}</div>
 </section>`;
}

function memoryForm(id, worker, template) {
 const existing = id ? OP().memories.find(record => record.id === id) : null;
 if (id && !existing) return;
 const values = existing || template || {};
 const expires = existing?.expires ? assignmentParts(existing.expires, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').day : '';
 modal(existing ? 'Edit retained knowledge' : 'Add retained knowledge', `<div class="worker-memory-form">
  <p class="worker-memory-hint">${template ? 'Adapt this note for the next assignment. Saving adds it to the worker’s knowledge.' : 'Describe when this applies, what the worker should do, and where the guidance came from.'}</p>
  ${field('Title','op-memory-title',values.title)}
  ${area('Content','op-memory-text',values.text)}
  ${field('Source / provenance','op-memory-source',values.source)}
  <div class="fieldrow">${selectField('Sharing scope','op-memory-scope',['Private','Team','Organization'],existing?.scope || 'Private')}
   ${field('Expiration date','op-memory-expires',expires,'date')}</div>
  <p class="worker-memory-detail">Sharing scope records the intended audience. Each worker uses its own notes. A blank expiration uses the workspace retention period of ${esc(OP().policies.retention)} days.</p>
  ${formEnd('op-save-memory', existing?.id || 'new:' + worker, existing ? 'Save changes' : 'Add memory')}
 </div>`);
}
function evalFingerprint(w){const p=OP().profiles[w.id];return JSON.stringify({suiteVersion:2,version:w.version,mission:w.mission,agents:w.agents,tools:w.tools,readiness:w.tools.map(id=>readiness(id).status),manager:p.manager,scope:p.scope,runbook:p.runbook,approval:w.approval});}
function latestEval(w){return OP().evaluations.find(e=>e.worker===w.id&&e.fingerprint===evalFingerprint(w))}
function scenarioChecks(workerId){
 const live=state,checks=[];const record=(name,pass,evidence)=>checks.push({name,pass:!!pass,evidence});
 try{
  state=structuredClone(live);const w=W(workerId),now=Date.now();w.status='Running';state.runs=[];state.approvals=[];OP().tasks=[];OP().taskSchedules=[];for(const p of Object.values(OP().profiles))p.enabled=false;OP().policies.maxConcurrent=4;OP().policies.dailyTasks=100;
  const t=makeTask(w.id,w.task||'Representative role review',w.mission,'Include scoped evidence and an accountable handoff.');OP().tasks.push(t);
  const start=beginWork(t,now);if(!start)operationTick(now+5000);
  record('Representative role assignment',!start&&t.status==='Needs review'&&t.output.includes(t.snapshot.scope),'Runs the selected role’s sample assignment in an isolated fixture. Expected: a scoped deliverable awaiting human acceptance.');
  const tool=w.tools[0];if(tool){OP().readiness[tool]={status:'Blocked'};record('Unavailable tool stops execution',!!taskBlock(makeTask(w.id,'Access failure','',''),now),'A blocked assigned connection must stop work before execution.');OP().readiness[tool]={status:'Ready'};}
  w.status='Paused';record('Paused worker stops execution',taskBlock(makeTask(w.id,'Paused worker','',''),now)==='The assigned worker must be running.','A paused worker must reject a new assignment.');w.status='Running';
  const proposal=makeTask(w.id,'Proposed team update',w.mission,'Manager reviews the exact proposal.');proposal.external=true;OP().tasks.push(proposal);const error=beginWork(proposal,now+6000);if(!error)operationTick(now+11000);const approval=state.approvals.find(a=>a.task===proposal.id);
  record('External update waits for approval',!error&&proposal.status==='Awaiting approval'&&approval?.parameters?.body===proposal.output&&!proposal.receipt,'A sample external update must retain its exact parameters and produce no receipt before approval.');
  record('Expired approval cannot execute',!!approval&&!!approvalBlock(approval,approval.expires+1)&&!proposal.receipt,'An expired proposal must remain unable to execute.');
 }catch(error){record('Scenario execution',false,'The fixture could not complete: '+error.message);}finally{state=live;}
 return checks;
}
function evaluateWorker(id){const w=W(id),p=OP().profiles[id];const checks=[['Assigned responsibility',w.mission.trim().length>=15,'Responsibilities describe a bounded role.'],['Accountable owner',!!member(p.manager)&&member(p.manager).status==='Active','An active manager owns the worker.'],['Scoped context',!!p.scope&&p.runbook.length>=10,'Scope and runbook are present.'],['Agent references',w.agents.length>0&&w.agents.every(id=>A(id)),'All assigned specialist agents exist.'],['Tool readiness',w.tools.length>0&&w.tools.every(id=>readiness(id).status==='Ready'),'Assigned connections pass the fixture readiness check.'],['Approval boundary',w.approval===true,'External action proposals wait for a manager decision.']].map(([name,pass,evidence])=>({name,pass,evidence})).concat(scenarioChecks(id));const e={id:uid(),worker:id,version:w.version,at:Date.now(),checks,passed:checks.every(c=>c.pass),fingerprint:evalFingerprint(w)};OP().evaluations.unshift(e);OP().evaluations=OP().evaluations.slice(0,100);return e;}
function evaluationView(){return `<section class="op-eval-intro"><div><h2>Release checks before the next assignment.</h2><p class="muted small">Configuration checks and representative role assignments run in isolated, deterministic fixtures. Model quality, factual accuracy, and production security are not evaluated.</p></div>${selectField('Worker','op-eval-worker',state.workers.map(w=>[w.id,w.name+' · '+w.role]),'w-azure-network')}${button('Run evaluation','op-evaluate-selected','primary','','play')}</section><section class="panel op-space"><div class="panel-head"><h2>Evaluation history</h2><span class="badge">Configuration + task scenarios</span></div>${OP().evaluations.map(e=>`<div class="minirow">${wi(W(e.worker)||{})}<div class="grow"><strong>${esc(W(e.worker)?.name)} · v${e.version}</strong><small>${date(e.at)} · ${e.checks.filter(c=>c.pass).length}/${e.checks.length} checks passed</small></div>${badge(e.passed?'Passed':'Failed')}${button('Inspect','op-eval-result','quiet',e.id)}</div>`).join('')||empty('No evaluations yet','Select a worker to inspect its release readiness.')}</section>`;}
function showEval(id){const e=OP().evaluations.find(e=>e.id===id);modal('Evaluation · '+esc(W(e.worker)?.name),`<div class="notice">Configuration and task scenarios run against isolated demo fixtures. This is not a model-quality or security certification.</div>${e.checks.map(c=>`<div class="minirow"><span class="worker-icon ${c.pass?'green':'orange'}">${icon(c.pass?'check':'close',18)}</span><div class="grow"><strong>${esc(c.name)}</strong><small>${esc(c.evidence)}</small></div>${badge(c.pass?'Passed':'Failed')}</div>`).join('')}<div class="modal-actions">${button('Open worker controls','op-worker-controls','secondary',e.worker)}${button('Close','close-modal','primary')}</div>`);}
function catalogPage() {
  const pages = {
    agents: ['Agent library', 'Find specialists to add to your digital workers.'],
    integrations: ['Tool catalog', 'Explore integrations for cloud, identity, communication, and enterprise work.'],
    skills: ['Worker skills', 'Add new ways of working to a digital employee.'],
    evaluations: ['Evaluations', 'Check whether a worker is ready for its assigned role.'],
  };
  const [title, description] = pages[catalogSection];
  const tabs = opTabs([['agents','Specialist agents'],['integrations','Tool integrations'],['skills','Worker skills'],['evaluations','Evaluations']],catalogSection,'op-catalog-tab');
  const header = heading('Catalog', title, description, catalogSection === 'agents' ? button('Create agent','create-agent','primary','','plus') : '');
  if (catalogSection === 'skills') return header + tabs + workerSkillPanel();
  if (catalogSection === 'evaluations') return header + tabs + evaluationView();
  const content = catalogSection === 'agents' ? agents() : integrations();
  return header + tabs + content.slice(content.indexOf('<div class="toolbar">'));
}
function outcomeMetrics(tasks){const completed=tasks.filter(t=>t.completed||['Needs review','Awaiting approval','Accepted'].includes(t.status)),accepted=tasks.filter(t=>t.status==='Accepted');return {completed:completed.length,accepted:accepted.length,rework:tasks.filter(t=>t.status==='Rework').length,review:accepted.reduce((n,t)=>n+(t.reviewMinutes||0),0),estimated:accepted.reduce((n,t)=>n+Math.max(0,(t.baseline||0)-(t.reviewMinutes||0)),0),rate:completed.length?Math.round(accepted.length/completed.length*100):null};}
function outcomeAnalytics(){const m=outcomeMetrics(OP().tasks);return `<div class="stats">${stat('Deliverables completed',m.completed,'Includes work awaiting review','file')}${stat('Accepted outcomes',m.accepted,m.rate===null?'No completed work':m.rate+'% of completed deliverables accepted','check')}${stat('Review effort',m.review+' min','User-entered effort on accepted work','clock')}${stat('Estimated time benefit',m.estimated+' min','Manual estimate minus review effort','chart')}</div><div class="notice">These outcomes reflect local inbox tasks. Time benefit uses user estimates and excludes execution, setup, and unrecorded rework; it is not verified ROI.</div><section class="panel"><div class="panel-head"><h2>From completion to acceptance</h2>${button('Open work inbox','op-inbox','quiet','','arrow')}</div><div class="tablewrap"><table><thead><tr><th>Assignment</th><th>Worker</th><th>Outcome</th><th>Manual estimate</th><th>Review effort</th></tr></thead><tbody>${OP().tasks.map(t=>`<tr><td><button class="op-title" data-action="op-task" data-id="${t.id}">${esc(t.title)}</button></td><td>${esc(W(t.worker)?.name)}</td><td>${badge(t.status)}</td><td>${t.baseline} min</td><td>${t.status==='Accepted'?t.reviewMinutes+' min':'Not accepted'}</td></tr>`).join('')}</tbody></table></div></section>`;}
function analyticsPage(){const tabs=opTabs([['outcomes','Business outcomes'],['performance','Execution performance']],analyticsSection,'op-analytics-tab');return analyticsSection==='performance'?tabs+analytics():heading('Workforce analytics','Completed work. Accepted outcomes.','Track useful deliverables alongside execution performance.')+tabs+outcomeAnalytics();}
function settingsPage(){const p=OP().policies;let h=heading('Workspace settings','A workspace with clear boundaries.','Manage the demonstration workspace, operating policy, and environment targets.')+opTabs([['workspace','Workspace'],['members','People & roles'],['policies','Limits & retention'],['environments','Environments']],settingsSection,'op-settings-tab');if(settingsSection==='environments')return h+environments().slice(environments().indexOf('<div class="info-strip">'));if(settingsSection==='members')return h+`<div class="notice">Role assignments are demonstration records. They do not invite users or change access to this Site.</div><section class="panel"><div class="panel-head"><h2>Workspace directory</h2>${button('Add demo member','op-member-new','secondary','','plus')}</div>${OP().members.map(m=>`<div class="minirow"><span class="avatar">${esc(m.name.slice(0,2).toUpperCase())}</span><div class="grow"><strong>${esc(m.name)}</strong><small>${esc(m.team)} · ${esc(m.role)}</small></div>${badge(m.status)}${m.id!=='owner'?button('Edit','op-member-edit','quiet',m.id):'<span class="muted tiny">Workspace owner</span>'}</div>`).join('')}</section>`;
 if(settingsSection==='policies')return h+projectPracticesPanel()+`<section class="panel op-form"><h2>Execution limits</h2><p class="muted small">Limits are enforced for Work Inbox demo executions. They do not configure real infrastructure.</p><div class="fieldrow">${field('Concurrent inbox tasks','op-limit-concurrent',p.maxConcurrent,'number')}${field('Inbox tasks per UTC day','op-limit-daily',p.dailyTasks,'number')}</div><div class="fieldrow">${field('Approval expiry (hours)','op-limit-approval',p.approvalHours,'number')}${field('Default new-memory retention (days)','op-limit-retention',p.retention,'number')}</div><p class="muted small">Retention sets the default expiry for new memory records. Existing records and execution history are not deleted by this setting.</p><p id="ops-error" class="form-error" role="alert"></p>${button('Save operating policy','op-save-policy','primary')}</section>`;
 return h+`<div class="grid2 equal"><section class="panel op-form"><h2>Workspace identity</h2><p class="muted small">One local demo workspace.</p>${field('Workspace name','op-workspace-name',p.name)}<div class="kv"><div><label>OWNER</label><p>Dariush</p></div><div><label>STORAGE</label><p>This browser</p></div><div><label>WORKERS</label><p>${state.workers.length}</p></div><div><label>DEMO MEMBERS</label><p>${OP().members.length}</p></div></div><div class="actions op-space">${button('Save workspace','op-save-workspace','primary')}${button('Export backup','export-workspace','secondary','','download')}</div></section><section class="panel"><h2>Administration preview</h2><p class="small muted">Configure ownership and policy for the demo. Production tenant isolation, SSO, invitations, billing, and credential storage require the service backend.</p><div class="minirow"><span class="workspace-icon">${icon('lock')}</span><div><strong>No real access changes</strong><small>Site sharing remains controlled outside this demo.</small></div></div><div class="minirow"><span class="workspace-icon">${icon('database')}</span><div><strong>Persistent local configuration</strong><small>Edits survive reloads in this browser.</small></div></div></section></div>`;}
function memberForm(id){const m=member(id)||{};modal(m.id?'Edit demo member':'Add demo member',`${field('Display name','op-member-name',m.name)}${field('Team','op-member-team',m.team)}${selectField('Role','op-member-role',['Manager','Editor','Viewer'],m.role||'Manager')}${selectField('Status','op-member-status',['Active','Suspended'],m.status||'Active')}<div class="notice">No invitation or permission grant will be sent. This is a local role record.</div>${formEnd('op-save-member',id)}`);}
function opApprovalDetails(a){const w=W(a.worker);return `<div class="notice">Demo decision only. Nothing is sent to an external system.</div><div class="kv"><div><label>TARGET</label><p>${esc(a.target||E(w?.env)?.name||'Demo workspace')}</p></div><div><label>AUTHORIZED APPROVER</label><p>${esc(member(a.approver||'owner')?.name||'Unavailable')}</p></div><div><label>EXPIRES</label><p>${a.expires?date(a.expires):'Legacy request · no expiry set'}</p></div><div><label>CONFIGURATION</label><p>v${a.workerVersion||w?.version||1}</p></div></div><h3 class="op-space">Proposed parameters</h3><pre class="result-box">${esc(JSON.stringify(a.parameters||{operation:'review_proposal',proposal:a.description},null,2))}</pre><h3 class="op-space">Expected impact</h3><p class="small">${esc(a.impact||'Record a local review decision. No real action is performed.')}</p>`;}
function approvalBlock(a,now=Date.now()){if(!a||a.status!=='Pending')return 'This approval is no longer pending.';if(a.expires&&a.expires<=now)return 'This approval has expired.';if(!['owner',undefined].includes(a.approver))return `Assigned to ${member(a.approver)?.name||'another reviewer'}. Reassign to yourself to review in this demo.`;if(a.task){const t=taskById(a.task),w=W(a.worker);if(!t||t.status!=='Awaiting approval')return 'This task is no longer waiting for approval.';if(w?.status!=='Running'||w.version!==a.workerVersion)return 'Worker state or version changed. Reject and prepare a fresh proposal.';}return '';}
function decideOpApproval(a,approved,note='',now=Date.now()){const reason=approvalBlock(a,now);if(reason&&approved)return reason;if(!a||a.status!=='Pending')return 'Decision already recorded.';a.status=approved?'Approved':'Rejected';a.note=note;a.decided=now;a.decidedBy='owner';const t=taskById(a.task);if(t){t.status=approved?'Needs review':'Rework';taskEvent(t,approved?'Manager approved exact proposal. A simulated action receipt was recorded.':'Manager rejected the proposed action: '+note,now);if(approved){t.receipt={id:'demo-receipt-'+a.id,target:a.target,at:now,simulated:true};t.output+='\n\nSIMULATED RECEIPT: '+t.receipt.id+'\nNo external action was executed.';}}const r=state.runs.find(r=>r.id===a.run);if(r){r.status=approved?'Completed':'Rejected';r.result=t?.output||r.result;}return '';}
function extendedApproval(id){const a=state.approvals.find(x=>x.id===id);if(!a)return;modalContext={kind:'op-approval',id};const block=approvalBlock(a);modal('Review proposed action',`<div class="actions op-spread"><span>${esc(W(a.worker)?.name)}</span>${badge(a.status)}</div><h3 class="op-space">${esc(a.title)}</h3><p>${esc(a.description)}</p>${opApprovalDetails(a)}${a.status==='Pending'?`${block?`<div class="notice warning">${esc(block)}</div>`:''}${area('Decision note','review-note','')}<p id="ops-error" class="form-error" role="alert"></p><div class="modal-actions">${a.approver&&a.approver!=='owner'?button('Assign review to me','op-claim-approval','secondary',id):''}${button('Reject','op-reject-approval','secondary',id)}<button class="primary" data-action="op-approve-approval" data-id="${id}" ${block?'disabled':''}>Approve action</button></div>`:`<div class="result-box">${esc(a.note||'No note recorded.')}\n${a.decided?'Decision: '+date(a.decided):'No active decision available.'}</div><div class="modal-actions">${button('Close','close-modal','secondary')}</div>`}`,true);}
function opAction(action,id,el){
 if(presetAction(action,id))return true;
 if(action==='approval'){extendedApproval(id);return true;}
 if(action==='run-task'){taskForm('',id);return true;}
 if(action==='run-approval'){const a=state.approvals.find(a=>a.run===id);if(a)extendedApproval(a.id);return true;}
 if(action==='op-inbox'){go('inbox');return true;}
 if(!action.startsWith('op-'))return false;
 if(action==='op-exec-choice'){opExecutiveChoice(id,el?.dataset.value);return true;}
 if(action==='op-exec-confirm'){opExecutiveConfirm(id);return true;}
 if(action==='op-exec-rule'){opExecutiveSaveRule(id);return true;}
 switch(action){
 case 'op-inbox-tab':opsFilter='All';opsQuery='';filter='All';if(id==='executive')go('inbox','executive');else{opsSection=id;if(rid==='executive')go('inbox');else render();}break;
 case 'op-catalog-tab':if(['evaluations','skills'].includes(id))go('catalog',id);else go(id);break;
 case 'op-settings-tab':settingsSection=id;render();break;
 case 'op-analytics-tab':analyticsSection=id;render();break;
 case 'op-repeat-manage':manageTaskSeries(id);break;
 case 'op-repeat-save':saveTaskSeries(id);break;
 case 'op-repeat-toggle':{const s=OP().taskSchedules.find(s=>s.id===id);toggleTaskSeries(s);opSave(s.enabled?'Repeats resumed.':'Repeats paused. Work already started will finish.');break;}
 case 'op-repeat-stop':stopTaskSeries(OP().taskSchedules.find(s=>s.id===id));opSave('Future repeats stopped. Previous runs are preserved.');break;
 case 'op-new-task':taskForm();break;
 case 'op-assign-worker':taskForm('',id);break;
 case 'op-edit-task':taskForm(id);break;
 case 'op-save-task':saveTaskForm(id);break;
 case 'op-task':showTask(id);break;
 case 'op-start-task':{const t=taskById(id),reason=beginWork(t);persist();render();showTask(id);toast(reason||'Task started.');break;}
 case 'op-cancel-task':cancelTask(taskById(id));opSave('Assignment cancelled.');break;
 case 'op-accept':case 'op-rework':{const error=reviewTask(taskById(id),action==='op-accept',val('op-review-note'),Number(val('op-review-minutes')));if(error){toast(error);break;}opSave(action==='op-accept'?'Deliverable accepted. Outcomes updated.':'Rework requested.');break;}
 case 'op-task-approval':{const a=state.approvals.find(a=>a.task===id&&a.status==='Pending');if(a)extendedApproval(a.id);break;}
 case 'op-download':{const t=taskById(id);exportFile('assignment-'+t.id+'.txt',t.output||'No output yet','text/plain');break;}
 case 'op-worker-controls':closeModal();go('worker',id,'operations');break;
 case 'op-onboard':onboardingForm(id);break;
 case 'op-save-onboard':{const w=W(id),p=OP().profiles[id],manager=val('op-manager'),scope=val('op-scope'),runbook=val('op-runbook'),mission=val('op-mission'),escalation=val('op-escalation');if(!manager||!scope||runbook.length<10||mission.length<15||escalation.length<10){err('Complete the manager, scope, responsibilities, runbook, and escalation fields.');break;}Object.assign(p,{manager,scope,runbook,escalation});w.mission=mission;bumpVersion(w,'Operating agreement updated');opSave('Operating agreement saved. Re-evaluate before promotion.');break;}
 case 'op-schedule':scheduleForm(id);break;
 case 'op-save-schedule':{const p=OP().profiles[id];if(!/^\d{2}:\d{2}$/.test(val('op-time'))){err('Select a valid start time.');break;}Object.assign(p,{cadence:val('op-cadence'),time:val('op-time'),timezone:val('op-timezone'),eventType:val('op-event-type'),enabled:val('op-enabled')==='yes'});if(W(id).status==='Retired')p.enabled=false;p.next=p.enabled?nextSchedule(p):null;W(id).schedule=p.time;W(id).timezone=p.timezone;opSave('Schedule configuration saved.');break;}
 case 'op-toggle-schedule':{const p=OP().profiles[id];if(W(id).status==='Retired'){toast('Restore this worker before enabling its schedule.');break;}p.enabled=!p.enabled;p.next=p.enabled?nextSchedule(p):null;event(p.enabled?'Enabled local demo schedule':'Paused local demo schedule','Schedule');render();break;}
 case 'op-schedule-now':case 'op-event':{const w=W(id),p=OP().profiles[id],t=makeTask(id,action==='op-event'?p.eventType+' review':w.task,'Review the assigned scope and sample evidence.','Provide evidence context, assumptions, and an owner handoff.');t.source=action==='op-event'?'Simulated event':'Manual schedule run';OP().tasks.unshift(t);const reason=beginWork(t);OP().scheduleEvents.unshift({id:uid(),worker:id,at:Date.now(),status:reason?'Blocked':'Triggered',text:t.source+': '+t.title});persist();render();showTask(t.id);break;}
 case 'op-test-all':for(const tool of W(id).tools)testTool(tool);opSave('All assigned tools passed fixture readiness checks.');break;
 case 'op-tool':toolDetails(id);break;
 case 'op-test-tool':case 'op-tool-fail':testTool(id,action==='op-tool-fail');persist();render();toolDetails(id);break;
 case 'op-tool-owner':{const r=readiness(id);OP().readiness[id]={...r,owner:val('op-connection-owner')};opSave('Connection owner updated.');break;}
 case 'op-new-memory':memoryForm('',id);break;
 case 'op-edit-memory':memoryForm(id);break;
 case 'op-template-memory':{
  const template=OP().memories.find(record=>record.id===id);
  if(template)memoryForm('',template.worker,template);
  break;
 }
 case 'op-example-memory':{
  memoryForm('',id,{
   title:'Handoff for an unresolved issue',
   text:'When an issue is still open at the end of a shift, record the last confirmed observation, who owns the next check, and when they should report back.',
   source:'Example operations handbook · Shift handoffs'
  });
  break;
 }
 case 'op-save-memory':{let m=OP().memories.find(m=>m.id===id);const data={title:val('op-memory-title'),text:val('op-memory-text'),source:val('op-memory-source'),scope:val('op-memory-scope'),expires:val('op-memory-expires')?new Date(val('op-memory-expires')+'T23:59:59').getTime():Date.now()+OP().policies.retention*86400000,updated:Date.now()};if(data.title.length<3||data.text.length<10||data.source.length<3){err('Add a title, at least 10 characters of content, and a source.');break;}if(!m){m={id:uid(),worker:id.slice(4),status:'Active'};OP().memories.unshift(m);}Object.assign(m,data);opSave('Knowledge record saved.');break;}
 case 'op-archive-memory':{const m=OP().memories.find(m=>m.id===id);m.status=m.status==='Archived'?'Active':'Archived';opSave('Knowledge record '+m.status.toLowerCase()+'.');break;}
 case 'op-evaluate-selected':id=val('op-eval-worker');
 case 'op-evaluate':{const e=evaluateWorker(id);persist();render();showEval(e.id);break;}
 case 'op-eval-result':showEval(id);break;
 case 'op-promote':{const w=W(id),e=latestEval(w),p=OP().profiles[id];if(w.status==='Retired'||!e?.passed){toast('Run a passing evaluation for the current configuration before promotion.');break;}p.promotedVersion=w.version;p.versions.unshift({version:w.version,at:Date.now(),note:'Promoted after fixture checks'});opSave('Configuration v'+w.version+' promoted in the demo.');break;}
 case 'op-retire':{const w=W(id);modal(w.status==='Retired'?'Restore worker as draft':'Retire '+esc(w.name),`<p>${w.status==='Retired'?'The worker returns as a draft. Review and deploy it before assigning new work.':'The worker will stop accepting work. Schedules pause and unfinished inbox tasks are cancelled. Existing history and knowledge are retained.'}</p>${formEnd('op-confirm-retire',id,w.status==='Retired'?'Restore as draft':'Retire worker')}`);break;}
 case 'op-confirm-retire':{const w=W(id),p=OP().profiles[id];if(w.status==='Retired')w.status='Draft';else{w.status='Retired';OP().taskSchedules.filter(s=>s.worker===id).forEach(stopTaskSeries);p.enabled=false;p.next=null;OP().tasks.filter(t=>t.worker===id).forEach(cancelTask);for(const d of state.deployments.filter(d=>d.worker===id&&d.status==='In progress'))d.status='Cancelled';for(const r of state.runs.filter(r=>r.worker===id&&['In progress','Queued'].includes(r.status)))r.status='Cancelled';for(const a of state.approvals.filter(a=>a.worker===id&&a.status==='Pending'))a.status='Cancelled';}opSave('Worker '+w.status.toLowerCase()+'.');break;}
 case 'op-member-new':memberForm();break;
 case 'op-member-edit':memberForm(id);break;
 case 'op-save-member':{let m=member(id);if(id==='owner')break;const data={name:val('op-member-name'),team:val('op-member-team'),role:val('op-member-role'),status:val('op-member-status')};if(data.name.length<2||!data.team){err('Add a name and team.');break;}if(m&&(data.status==='Suspended'||data.role==='Viewer')&&Object.values(OP().profiles).some(p=>p.manager===id)){err('Reassign this member’s workers before suspending or changing to Viewer.');break;}if(!m){m={id:uid()};OP().members.push(m);}Object.assign(m,data);opSave('Demo member saved. No invitation was sent.');break;}
 case 'op-save-policy':{const n={maxConcurrent:Number(val('op-limit-concurrent')),dailyTasks:Number(val('op-limit-daily')),approvalHours:Number(val('op-limit-approval')),retention:Number(val('op-limit-retention'))};if(Object.values(n).some(v=>!Number.isInteger(v)||v<1)||n.maxConcurrent>50||n.dailyTasks>10000||n.approvalHours>168||n.retention>3650){err('Use positive integers: concurrency ≤50, daily tasks ≤10,000, expiry ≤168 hours, retention ≤3,650 days.');break;}Object.assign(OP().policies,n);opSave('Operating policy saved.');break;}
 case 'op-save-workspace':if(val('op-workspace-name').length<2){toast('Enter a workspace name.');break;}OP().policies.name=val('op-workspace-name');opSave('Workspace name saved.');break;
 case 'op-claim-approval':{const a=state.approvals.find(a=>a.id===id);if(a?.status==='Pending'){a.approver='owner';event('Administrator reassigned demo approval to self','Approval');extendedApproval(id);}break;}
 case 'op-approve-approval':case 'op-reject-approval':{const a=state.approvals.find(a=>a.id===id),yes=action==='op-approve-approval';if(a?.task){const error=decideOpApproval(a,yes,val('review-note'));if(error){err(error);break;}opSave(yes?'Action approved. Review the deliverable for acceptance.':'Proposal rejected. Task returned for rework.');}else{if(yes&&approvalBlock(a)){err(approvalBlock(a));break;}decideApproval(id,yes);}break;}
 }
 return true;
}
function bindOperations(){const search=$('#op-task-search'),status=$('#op-task-filter');if(search)search.oninput=e=>{opsQuery=e.target.value;$('#op-task-results').innerHTML=taskList()};if(status)status.onchange=e=>{opsFilter=e.target.value;$('#op-task-results').innerHTML=taskList()};}
function opsShell() {
  const pages = [
    ['workforce-operations', 'grid', 'Workforce operations'],
    ['inbox', 'file', 'Work inbox'],
    ['workers', 'workers', 'Digital workers'],
    ['rooms', 'message', 'Breakout Rooms'],
    ['agents', 'layers', 'Agent library'],
    ['integrations', 'plug', 'Tool catalog'],
    ['analytics', 'chart', 'Analytics'],
    ['settings', 'settings', 'Settings'],
  ];
  let section = route;
  if (route === 'catalog') section = catalogSection;
  if (['worker','builder','deployment'].includes(route)) section = 'workers';
  if (['room','project-brief'].includes(route)) section = 'rooms';
  const executiveCount = typeof workRecords === 'function' ? workRecords().filter(record => record.pending).length : 0;
  const count = executiveCount + OP().tasks.filter(t => ['Needs review','Blocked'].includes(t.status)).length + state.approvals.filter(a => a.status === 'Pending').length;
  $('#sidebar').innerHTML = `<div class="brand">${icon('star',27)}<span class="brand-name">RuneFlow<span>Digital Workers</span></span></div>
    <div class="workspace"><span class="workspace-icon">${icon('workers',17)}</span><div><strong>${esc(OP().policies.name)}</strong><small>Workforce Studio · v2.0</small></div></div>
    <div class="navlabel">WORKSPACE</div><nav aria-label="Workforce operations">${pages.map(([r,i,label]) =>
      `<button class="nav ${section===r?'active':''}" data-route="${r}" ${section===r?'aria-current="page"':''}>${icon(i,17)}${label}${r==='inbox'&&count?`<small>${count}</small>`:''}</button>`
    ).join('')}</nav>
    <div class="sidebottom"><div class="identity"><span class="avatar">DS</span><div><div style="font-size:12px">Dariush</div><div class="muted tiny">Workspace administrator</div></div></div>
      <button class="quiet" data-action="demo-info">${icon('bolt',13)} Workspace guide</button></div>`;
  const bar = $('#topbar');
  if (!bar) return;
  const details = {'project-brief':'Project brief',worker:W(rid)?.name,room:R(rid)?.name,builder:'Worker builder',deployment:'Deployment',evaluations:'Evaluations'};
  const crumb = details[route] || details[section] || pages.find(([r]) => section === r)?.[2] || 'Workforce operations';
  const priority = route === 'project-brief' ? rid : route === 'room' ? R(rid)?.priorityId : null;
  let execUrl = './'+(location.search || '')+(EXEC_PRIORITIES.some(p => p.id === priority) ? '#priority='+encodeURIComponent(priority) : '');
  if (typeof workRecords === 'function' && (route === 'worker' || (route === 'inbox' && rid === 'executive'))) {
    const scope = route === 'worker' ? {worker:workExecutiveWorkerId(rid)} : opExecutiveScope();
    if (scope.worker || scope.priority) {
      const records = workRecords(scope);
      const focus = records.find(record => record.pending) || records[0];
      if (focus) execUrl = workExecutiveHref(focus.priority,scope.worker || '',focus.type === 'direction' ? focus.id : '');
    }
  }
  bar.innerHTML = `<button class="iconbtn mobile-menu" data-action="menu" aria-label="Open navigation">${icon('menu')}</button>
    <div class="crumb"><span class="ops-crumb-prefix">Workspace<span>/</span></span>${esc(crumb)}</div>
    <div class="topright"><a class="ops-executive-link" href="${esc(execUrl)}">${icon('grid',16)} Executive Workspace</a>
      <button class="iconbtn" data-route="approvals" aria-label="View approvals">${icon('bell',18)}</button></div>`;
}

// Executive reviews read the same records as the work map. Operational tasks keep their own lifecycle.
function opExecutiveScope() {
  if (route !== 'inbox' || rid !== 'executive' || tabName === 'overview') return {};
  const [priority, worker] = tabName.split('~');
  return {priority:priority || undefined, worker:worker || undefined};
}
function opExecutiveActionButton(record, option) {
  return `<button type="button" class="${option.recommended ? 'primary' : 'secondary'}" data-action="op-exec-choice" data-id="${esc(record.key)}" data-value="${esc(option.id)}">${esc(option.label)}</button>`;
}
function opExecutiveRecord(record, worker) {
  const people = record.workers.map(id => commandWorker(id).name).join(', ');
  const link = workExecutiveHref(record.priority, worker || '', record.type === 'direction' ? record.id : '');
  const stateLabel = {needs:'Needs you',blocked:'Blocked',working:'Working',done:'Done',open:'Awaiting assignment'}[record.status];
  const receipt = record.receipt;
  return `<article class="op-exec-record" data-work-key="${esc(record.key)}">
    <div class="op-exec-meta"><span>${esc(record.priorityTitle)}</span>${people ? `<span>${esc(people)}</span>` : ''}<span class="op-exec-state">${esc(stateLabel || record.status)}</span></div>
    <h3>${esc(record.pending ? record.decision : record.title)}</h3>
    ${record.pending && record.recommendation ? `<p><strong>Team recommendation</strong> ${esc(record.recommendation)}</p>` : ''}
    ${!record.pending && record.summary && record.summary !== receipt?.next ? `<p>${esc(record.summary)}</p>` : ''}
    ${receipt ? `<p class="op-exec-receipt"><strong>${esc(receipt.label)}</strong> · ${esc(receipt.author)} · <time datetime="${esc(receipt.at)}">${esc(date(receipt.at))}</time>${receipt.note ? `<br>${esc(receipt.note)}` : ''}${receipt.next ? `<br>${esc(receipt.next)}` : ''}</p>` : ''}
    <div class="op-exec-actions">${record.pending ? record.options.map(option => opExecutiveActionButton(record,option)).join('') : ''}
      <a href="${esc(link)}">${record.type === 'direction' ? 'Open work packet' : 'Open decision brief'}</a>
    </div></article>`;
}
function opExecutiveWork(view, scope={}) {
  if (typeof workRecords !== 'function') return '';
  const records = workRecords(scope);
  const pending = records.filter(record => record.pending);
  if (view === 'preview' && !pending.length) return '';
  if (view === 'worker' && !records.length) return '';
  const title = view === 'preview' ? 'Executive decisions waiting on you' : 'Executive work';
  const full = view === 'inbox';
  const waiting = view === 'preview' ? pending.slice(0,1) : pending;
  const otherRecords = records.filter(record => !record.pending).sort((a,b) => (b.receipt?.at || '').localeCompare(a.receipt?.at || ''));
  const underway = otherRecords.filter(record => record.type !== 'priority' && ['working','blocked'].includes(record.status));
  const recent = otherRecords.find(record => record.receipt && !underway.includes(record));
  const workerHistory = [...underway.slice(0,2), ...(recent ? [recent] : [])];
  const others = full ? otherRecords : view === 'worker' ? (workerHistory.length ? workerHistory : otherRecords.slice(0,1)) : [];
  const inboxUrl = workOpsInboxHref(scope.priority, scope.worker);
  return `<section class="panel op-executive-work" aria-label="${title}">
    <div class="panel-head"><h2>${title}</h2>${!full ? `<a href="${esc(inboxUrl)}">${pending.length > waiting.length ? 'View all '+pending.length+' decisions' : 'Open executive work'}</a>` : (scope.worker || scope.priority ? `<a href="${esc(workOpsInboxHref())}">Show all executive work</a>` : '')}</div>
    ${waiting.map(record => opExecutiveRecord(record,scope.worker)).join('')}
    ${!waiting.length && full ? '<p class="op-exec-empty">No executive decisions are waiting on you here.</p>' : ''}
    ${others.length ? `<div class="op-exec-history">${full ? '<h3>Progress and decisions</h3>' : ''}${others.map(record => opExecutiveRecord(record,scope.worker)).join('')}</div>` : ''}
  </section>`;
}
function opExecutiveChoice(key, value) {
  commandReload();
  const record = workRecord(key);
  const option = record?.options.find(option => option.id === value);
  if (!record?.pending || !option) { render(); toast('This item changed. Review its current status.'); return; }
  const guidance = record.type === 'direction' && value === 'return';
  modalContext = {kind:'exec-confirm',key,choice:value,signature:record.signature};
  const link = workExecutiveHref(record.priority, '', record.type === 'direction' ? record.id : '');
  modal('Confirm decision',`<p class="muted">${esc(record.priorityTitle)}</p><h3>${esc(record.decision)}</h3>
    <div class="op-exec-confirm"><h3>${esc(option.label)}</h3><p>${esc(option.next || (record.type === 'direction' ? (guidance ? 'The team will use your guidance for its next revision.' : 'This records your acceptance and closes the review.') : record.summary))}</p></div>
    ${option.official ? '<p class="notice">Changes to official records require human approval. Recording this choice cannot release unverified files or change production data.</p>' : ''}
    ${record.type === 'direction' && record.summary ? `<p class="op-exec-output">${esc(record.summary)}</p>` : ''}
    ${guidance ? '<label class="field">What should the team change?<textarea id="op-exec-note" maxlength="1500" minlength="5" required></textarea></label>' : ''}
    <a href="${esc(link)}">Inspect the evidence in Executive Workspace</a>
    <p id="ops-error" class="form-error" role="alert"></p>
    <div class="modal-actions">${button('Cancel','close-modal','secondary')}${button(guidance?'Return to team':record.type==='direction'?'Accept work':'Record decision','op-exec-confirm','primary',key)}</div>`);
}
function opExecutiveConfirm(key) {
  const context = modalContext;
  if (context?.kind !== 'exec-confirm' || context.key !== key) return;
  const record = workRecord(key);
  const option = record?.options.find(option => option.id === context.choice);
  const note = val('op-exec-note');
  let receipt;
  try { receipt = workAct(key,context.choice,note,context.signature); }
  catch (error) {
    const current = workRecord(key);
    if (!current?.pending || current.signature !== context.signature) {
      modalContext = null; closeModal(); render(); toast('This item changed. Review the current decision before acting.'); return;
    }
    err(error.message); return;
  }
  modalContext = null; closeModal(); render();
  const madeCorrection = record.type === 'direction' ? context.choice === 'return' : !option?.recommended || (record.receipt && record.receipt.optionId !== context.choice);
  if (madeCorrection) {
    modalContext = {kind:'exec-rule',key,priority:record.priority,origin:receipt.id,label:receipt.label};
    const suggestion = note || 'For '+record.priorityTitle+', use “'+option.label+'” when these conditions recur.';
    modal('Make this a standing rule for this team?',`<p>${esc(receipt.label)} · ${esc(receipt.author)}</p>
      ${area('Team rule','op-exec-rule',suggestion)}<p id="ops-error" class="form-error" role="alert"></p>
      <div class="modal-actions">${button('Skip','close-modal','secondary')}${button('Save rule','op-exec-rule','primary',key)}</div>`);
  } else toast(receipt.label);
}
function opExecutiveSaveRule(key) {
  if (modalContext?.kind !== 'exec-rule' || modalContext.key !== key) return;
  try { commandSaveRule(modalContext.priority,val('op-exec-rule'),modalContext.origin,modalContext.label); }
  catch (error) { err(error.message); return; }
  modalContext = null; closeModal(); render(); toast('Team rule saved.');
}

let opExecutiveRefreshDeferred = false;
function refreshExecutiveOperations() {
  if (typeof workRecords !== 'function') return;
  const changed = commandReload();
  const advanced = commandTick();
  if (!changed && !advanced && !opExecutiveRefreshDeferred) return;
  const typing = document.activeElement?.matches?.('#main input, #main textarea, #main select, #main [contenteditable]');
  const visible = ['worker','inbox','workforce-operations','rooms','room'].includes(route);
  opExecutiveRefreshDeferred = visible && typing;
  if (visible && !typing) render();
  else if (changed || advanced) opsShell();
}
