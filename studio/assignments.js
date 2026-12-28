/* Assignment timing and recurrence. Runs share the existing inbox execution boundary. */
const assignmentPatterns=['Once','Daily','Weekdays','Weekly','Monthly'];
const assignmentZones=['America/Los_Angeles','America/New_York','Europe/London','Asia/Tokyo','Asia/Singapore','UTC'];
const assignmentFormats=new Map();
function assignmentParts(at,zone){
 if(!assignmentFormats.has(zone))assignmentFormats.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
 const p=Object.fromEntries(assignmentFormats.get(zone).formatToParts(at).map(p=>[p.type,p.value]));
 return {day:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};
}
function assignmentAt(day,time,zone){
 const wall=Date.parse(day+'T'+time+':00Z');if(!Number.isFinite(wall))return NaN;
 let guess=wall;
 for(let i=0;i<4;i++){const p=assignmentParts(guess,zone);const delta=wall-Date.parse(p.day+'T'+p.time+':00Z');if(!delta)return guess;guess+=delta;}
 // A nonexistent spring-forward time runs at the first valid local time after it.
 let next=Infinity;
 for(let m=-180;m<=180;m++){const at=guess+m*60000,p=assignmentParts(at,zone);if(p.day===day&&p.time===time)return at;if(p.day===day&&p.time>time)next=Math.min(next,at);}
 return Number.isFinite(next)?next:NaN;
}
function addAssignmentDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function repeatDateMatches(s,day){
 const d=new Date(day+'T12:00:00Z'),anchor=new Date(s.startDate+'T12:00:00Z');
 if(s.pattern==='Weekdays')return d.getUTCDay()>0&&d.getUTCDay()<6;
 if(s.pattern==='Weekly')return d.getUTCDay()===anchor.getUTCDay();
 if(s.pattern==='Monthly')return d.getUTCDate()===Math.min(anchor.getUTCDate(),new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate());
 return true;
}
function nextAssignment(s,after){
 let day=assignmentParts(after,s.timezone).day;if(day<s.startDate)day=s.startDate;
 for(let i=0;i<370;i++,day=addAssignmentDays(day,1)){
  if(s.endDate&&day>s.endDate)return null;
  if(!repeatDateMatches(s,day))continue;
  const at=assignmentAt(day,s.time,s.timezone);if(at>after)return at;
 }
 return null;
}
function ensureAssignments(s){
 const o=s.operations;o.taskSchedules??=[];
 if((o.assignmentVersion||0)<1){
  for(const t of o.tasks){if(t.status==='Queued'&&t.due&&!t.autoAt){const d=new Date(t.due);d.setHours(0,0,0,0);t.autoAt=d.getTime();t.autoStart=true;}}
  o.assignmentVersion=1;
 }
}
const taskSeries=t=>t?.repeatId?OP().taskSchedules.find(s=>s.id===t.repeatId):null;
function assignmentDate(at,zone){return new Intl.DateTimeFormat(undefined,{timeZone:zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(at);}
function assignmentTiming(t){const s=taskSeries(t),at=t.autoAt||t.due;return `${at?(t.started?'Scheduled for ':t.autoStart?'Starts ':'Due ')+esc(assignmentDate(at,t.timezone||s?.timezone||'America/Los_Angeles')):'No start time'}${t.timezone?' · '+esc(t.timezone):''}${s?' · '+esc(s.pattern)+(s.stopped?' · Repeats stopped':!s.enabled?' · Repeats paused':''):''}`;}
function recurringAssignments(worker){
 const list=OP().taskSchedules.filter(s=>(!worker||s.worker===worker)&&!s.stopped);
 if(!list.length)return '';
 return `<details class="op-recurring panel"><summary>${icon('refresh',15)} Recurring assignments <span class="badge">${list.length}</span></summary>${list.map(s=>`<div class="minirow"><div class="grow"><strong>${esc(s.template.title)}</strong><small>${esc(W(s.worker)?.name)} · ${esc(s.pattern)} at ${esc(s.time)} · ${esc(s.timezone)}<br>${s.enabled&&s.next?'Next: '+assignmentDate(s.next,s.timezone):s.enabled?'Schedule complete':'Paused'}${s.endDate?' · Ends '+esc(s.endDate):''}</small></div>${button('Manage schedule','op-repeat-manage','quiet',s.id)}</div>`).join('')}</details>`;
}
function assignmentScheduleDetail(t){const s=taskSeries(t);return `<section class="op-assignment-timing"><span>${icon('clock',16)} ${assignmentTiming(t)}</span>${t.autoStart&&!t.started?'<p class="muted small">Starts automatically when its start time arrives and the worker is available.</p>':''}${s?`<div class="actions op-space"><span class="muted small">${s.stopped?'Future repeats stopped.':!s.enabled?'Future repeats paused.':s.next?'Next run: '+assignmentDate(s.next,s.timezone):'Final occurrence.'}</span>${button('Manage schedule','op-repeat-manage','quiet',s.id)}</div>`:''}</section>`;}
function assignmentScheduleFields(s,editing=false){return `<div class="op-assignment-schedule"><h3>When should this run?</h3><div class="fieldrow">${field('Start date','op-start-date',s.startDate,'date')}${field('Run at','op-start-time',s.time,'time')}</div><div class="fieldrow">${selectField('Repeat','op-repeat',assignmentPatterns.map(p=>[p,p==='Once'?'Does not repeat':p]),s.pattern)}${selectField('Timezone','op-task-timezone',assignmentZones,s.timezone)}</div><div id="op-repeat-until" ${s.pattern==='Once'?'hidden':''}>${field('Repeat until (optional)','op-repeat-end',s.endDate||'','date')}</div><p class="muted small">${editing?'Changes take effect at the next future occurrence.':'A start time that has already passed runs immediately.'} Future runs start automatically while the workspace is open.</p></div>`;}
function bindAssignmentFields(){const repeat=$('#op-repeat');if(repeat)repeat.onchange=()=>{$('#op-repeat-until').hidden=repeat.value==='Once'};}
function assignmentForm(id='',assigned=''){openAssignment(id,assigned)}
function assignmentDetailsForm(id='',assigned='',preset=null,custom=false){
 modalContext={kind:'assignment-edit',id};
 const t=taskById(id)||{},w=W(assigned||t.worker),s=taskSeries(t);if(!w)return;
 const extras=taskComposer.extras||{},timezone=t.timezone||s?.timezone||OP().profiles[w.id]?.timezone||'America/Los_Angeles',parts=assignmentParts(t.autoAt||t.due||Date.now(),timezone);
 const schedule=extras.schedule||{startDate:parts.day,time:parts.time,timezone,pattern:s?.stopped?'Once':s?.pattern||'Once',endDate:s?.endDate||''};
 const values=t.id&&!taskComposer.changed?t:preset?{title:preset.title,brief:preset.brief,criteria:preset.criteria,baseline:preset.minutes,external:false}:{};
 taskComposer.preset=preset;taskComposer.worker=w.id;
 const context=extras.context??t.context??'',detailFields=`${field('Task title','op-title',values.title)}${area('Brief','op-brief',values.brief)}${area('Acceptance criteria','op-criteria',values.criteria)}`;
 const options=`<div class="fieldrow">${selectField('Priority','op-priority',['Normal','High','Urgent'],extras.priority||values.priority||'Normal')}${field('Estimated manual effort (minutes)','op-baseline',values.baseline??15,'number')}</div>${selectField('Deliverable','op-external',[['no','Report only'],['yes','Propose a team update for approval']],(extras.external??values.external)?'yes':'no')}`;
 modal(t.id?'Edit assignment':'Assign task',`${taskPresetSummary(w,preset)}<input id="op-worker" type="hidden" value="${esc(w.id)}">${!preset?detailFields:''}<label class="field task-context-label">${preset?'Add context':'Additional context'} <span class="muted tiny">Optional</span><textarea id="op-context" maxlength="3000" placeholder="${esc(preset?.contextHint||'Relevant resources, source material, constraints, or special instructions…')}">${esc(context)}</textarea><small>The worker’s operating scope and runbook are already included.</small></label>${preset?`<div class="task-outcome-preview"><span class="eyebrow">Expected outcome</span><p>${esc(values.criteria)}</p></div>`:''}<details class="op-disclosure task-assignment-options"><summary>Customize task details & options</summary>${preset?detailFields:''}${options}</details><details class="op-disclosure task-assignment-timing"><summary>Schedule & repeat <span>${esc(schedule.startDate)} · ${esc(schedule.time)} · ${schedule.pattern==='Once'?'Does not repeat':esc(schedule.pattern)}</span></summary>${assignmentScheduleFields(schedule)}</details>${s?'<p class="muted small op-space">Edits apply to this assignment and future repeats. Previous outputs stay unchanged.</p>':''}${formEnd('op-save-task',id,t.id?'Save changes':'Assign task')}`,true);bindAssignmentFields();
}
function readAssignmentSchedule(){return {startDate:val('op-start-date'),time:val('op-start-time'),timezone:val('op-task-timezone'),pattern:val('op-repeat'),endDate:val('op-repeat')==='Once'?'':val('op-repeat-end')};}
function scheduleError(s){
 if(!assignmentPatterns.includes(s.pattern)||!assignmentZones.includes(s.timezone)||!/^\d{4}-\d{2}-\d{2}$/.test(s.startDate)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))return 'Choose a valid start date, time, timezone, and repeat pattern.';
 if(!Number.isFinite(assignmentAt(s.startDate,s.time,s.timezone)))return 'Choose a valid start time.';
 if(s.endDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(s.endDate)||s.endDate<s.startDate))return 'The repeat end date must be on or after the start date.';
 if(s.pattern!=='Once'&&!nextAssignment(s,assignmentAt(s.startDate,s.time,s.timezone)-1))return 'No run falls within these dates. Extend the repeat end date.';
 return '';
}
function configureAssignment(t,data,schedule,now=Date.now()){
 Object.assign(t,data);t.autoAt=schedule.pattern==='Once'?assignmentAt(schedule.startDate,schedule.time,schedule.timezone):nextAssignment(schedule,assignmentAt(schedule.startDate,schedule.time,schedule.timezone)-1);t.due=t.autoAt;t.timezone=schedule.timezone;t.autoStart=true;t.status='Queued';t.blockReason='';
 let s=taskSeries(t);
 if(schedule.pattern==='Once'){if(s)stopTaskSeries(s);delete t.repeatId;t.status='Queued';t.autoStart=true;}
 else{if(!s){s={id:uid(),skipped:0};OP().taskSchedules.push(s);}Object.assign(s,schedule,{worker:t.worker,template:{...data},enabled:true,stopped:false,next:t.autoAt,pendingTask:t.id});t.repeatId=s.id;}
 assignmentTick(now);return t;
}
function saveAssignmentForm(id){
 let t=taskById(id);if(t&&!['Queued','Blocked','Rework'].includes(t.status))return err('Only waiting assignments can be edited.');
 const data={title:val('op-title'),worker:val('op-worker'),priority:val('op-priority'),brief:val('op-brief'),criteria:val('op-criteria'),baseline:Number(val('op-baseline')),external:val('op-external')==='yes',context:val('op-context'),taskTemplate:taskComposer.preset?structuredClone(taskComposer.preset):null},schedule=readAssignmentSchedule();
 if(data.title.length<5||data.brief.length<10||data.criteria.length<10||!W(data.worker)||W(data.worker).status==='Retired')return err('Add a title, available worker, and at least 10 characters for the brief and acceptance criteria.');
 if(data.taskTemplate?.agents.some(id=>!W(data.worker).agents.includes(id)||!A(id)))return err('This worker’s specialists changed. Choose an available task again.');
 if(!Number.isFinite(data.baseline)||data.baseline<1||data.baseline>10000)return err('Manual effort must be between 1 and 10,000 minutes.');
 const error=scheduleError(schedule);if(error)return err(error);
 if(!t){t=makeTask(data.worker,data.title,data.brief,data.criteria);OP().tasks.unshift(t);}
 // A reviewed or failed occurrence is retried only through an explicit edit or run action.
 delete t.started;configureAssignment(t,data,schedule);
 opSave(t.status==='Working'?'Task assigned and started.':t.status==='Blocked'?'Assignment saved. Resolve its blocker to start automatically.':'Task scheduled. It will start automatically.');
}
function assignmentTick(now=Date.now()){
 let changed=false;
 for(const s of OP().taskSchedules){
  if(!s.enabled||s.stopped||!s.next||s.next>now)continue;
  let t=taskById(s.pendingTask);
  const pending=OP().tasks.some(t=>t.repeatId===s.id&&t.id!==s.pendingTask&&['Queued','Working','Blocked','Rework'].includes(t.status));
  if(!t&&!pending){t=makeTask(s.worker,s.template.title,s.template.brief,s.template.criteria);Object.assign(t,s.template,{id:s.id+':'+s.next,repeatId:s.id,autoAt:s.next,due:s.next,timezone:s.timezone,autoStart:true});if(!taskById(t.id))OP().tasks.unshift(t);}
  if(pending&&!t)s.skipped++;
  s.next=nextAssignment(s,now);s.pendingTask=null;changed=true;
 }
 for(const t of OP().tasks.slice().sort((a,b)=>(a.autoAt||0)-(b.autoAt||0))){
  if(!t.autoStart||t.started||!['Queued','Blocked'].includes(t.status)||!t.autoAt||t.autoAt>now)continue;
  const s=taskSeries(t);if(s&&(!s.enabled||s.stopped))continue;
  const reason=taskBlock(t,now);
  if(reason){const waiting=/already executing|concurrency limit|daily task limit/.test(reason),status=waiting?'Queued':'Blocked';if(t.status!==status||t.blockReason!==reason){t.status=status;t.blockReason=reason;taskEvent(t,reason,now);changed=true;}continue;}
  beginWork(t,now);t.autoStart=false;changed=true;
 }
 return changed;
}
function stopTaskSeries(s){s.enabled=false;s.stopped=true;s.next=null;s.pendingTask=null;for(const t of OP().tasks.filter(t=>t.repeatId===s.id&&!t.started&&['Queued','Blocked'].includes(t.status)))cancelTask(t);}
function toggleTaskSeries(s,now=Date.now()){
 s.enabled=!s.enabled;if(s.enabled){s.next=nextAssignment(s,now);for(const t of OP().tasks.filter(t=>t.repeatId===s.id&&!t.started&&['Queued','Blocked'].includes(t.status))){if(s.next){t.autoAt=s.next;t.due=s.next;s.pendingTask=t.id;t.status='Queued';t.blockReason='';}else cancelTask(t);}}
}
function manageTaskSeries(id){modalContext={kind:'repeat-edit',id};const s=OP().taskSchedules.find(s=>s.id===id);if(!s)return;modal('Recurring assignment',`<h3>${esc(s.template.title)}</h3><p class="muted small">${esc(W(s.worker)?.name)} · ${s.stopped?'Stopped':s.enabled?'Active':'Paused'}</p>${assignmentScheduleFields(s,true)}<p class="muted small">Schedule changes apply to future runs. Work already started keeps its output and approval history.${s.skipped?' '+s.skipped+' overlapping occurrences skipped.':''}</p>${formEnd('op-repeat-save',id,'Update schedule')}<div class="modal-actions">${!s.stopped?button(s.enabled?'Pause repeats':'Resume repeats','op-repeat-toggle','secondary',id)+button('Stop repeating','op-repeat-stop','quiet',id):''}</div>`,true);bindAssignmentFields();}
function saveTaskSeries(id){const s=OP().taskSchedules.find(s=>s.id===id),next=readAssignmentSchedule(),error=scheduleError(next);if(error)return err(error);if(next.pattern==='Once'){stopTaskSeries(s);opSave('Future repeats stopped.');return;}
 const at=nextAssignment(next,Date.now());if(!at)return err('No future occurrence remains. Extend the end date.');
 for(const t of OP().tasks.filter(t=>t.repeatId===id&&!t.started&&['Queued','Blocked'].includes(t.status)))cancelTask(t);
 Object.assign(s,next,{next:at,enabled:true,stopped:false,pendingTask:null});opSave('Repeat schedule updated.');
}
