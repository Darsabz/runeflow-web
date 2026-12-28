// A separate workspace retains the preceding version's browser data intact.
const COMMAND_KEY = 'runeflow.public-preview.command.v2';
const COMMAND_NOTICE_TYPES = ['decision','blocked','done'];
const COMMAND_WORK_TIME = 9000;
const commandClone = value => JSON.parse(JSON.stringify(value));
const commandOwn = (object,key) => Object.prototype.hasOwnProperty.call(object,key);
function commandId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() :
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
function commandInitial() {
  const seedEvent = (id,p,type,at,text,actor) => ({id,p,priority:p,type,at,text,actor,notify:false});
  return {
    version:2, revision:0, clockOrigin:Date.now(), visitLast:null,
    states:Object.fromEntries(Object.values(C.priorities).map(item => [item.id,item.state])),
    pending:{freshness:true}, decisions:{}, corrections:{}, verifiedFindings:{}, threads:{}, levels:{},
    directions:[], jobs:[], logs:[], rules:commandClone(C.rules), notifications:['decision','blocked'],
    events:[
      seedEvent('seed-hold','streaming','decision','2026-11-30T13:45:00Z','Kept the extra capacity option unsigned until the playback rehearsal.','Dariush'),
      seedEvent('seed-rehearsal','streaming','status','2026-11-30T13:46:00Z','The live final is awaiting its full-scale rehearsal.','Nova'),
      seedEvent('seed-credit','freshness','needs','2026-11-30T14:20:00Z','The next lender update needs a release decision.','Beacon'),
      seedEvent('seed-payments-status','payments','status','2026-11-30T15:20:00Z','The payments release moved from working to blocked.','Nova'),
      seedEvent('seed-payments-block','payments','blocked','2026-11-30T15:20:00Z','The release candidate has no witnessed file-test result.','Nova')
    ]
  };
}
function commandReadStored() {
  try {
    const data = JSON.parse(localStorage.getItem(COMMAND_KEY));
    if (data?.version !== 2 || !Number.isFinite(data.clockOrigin) || !Number.isInteger(data.revision)) return null;
    const base = commandInitial();
    for (const key of Object.keys(base)) {
      if (Array.isArray(base[key]) && !Array.isArray(data[key])) data[key] = base[key];
      else if (base[key] && typeof base[key] === 'object' && !Array.isArray(base[key]) &&
        (!data[key] || typeof data[key] !== 'object' || Array.isArray(data[key]))) data[key] = base[key];
    }
    return data;
  } catch { return null; }
}
let S = commandReadStored() || commandInitial();
let commandStorageAvailable = true;
function commandClock(now = Date.now()) {
  return Date.parse(C.asOf) + Math.max(0, Number(now) - S.clockOrigin);
}
function commandNow() { return new Date(commandClock()).toISOString(); }
function commandReload() {
  const next = commandReadStored();
  if (!next || (next.revision <= S.revision && next.updatedId === S.updatedId)) return false;
  if (next.revision < S.revision) return false;
  S = next;
  return true;
}
function commandStore() {
  try { localStorage.setItem(COMMAND_KEY,JSON.stringify(S)); commandStorageAvailable = true; }
  catch { commandStorageAvailable = false; }
}
function commandMutate(fn) {
  commandReload();
  const previous = commandClone(S);
  try {
    const result = fn(S);
    S.revision++;
    S.updatedId = commandId();
    commandStore();
    return result;
  } catch (error) {
    S = previous;
    throw error;
  }
}
if (!commandReadStored()) commandStore();

function commandBasePriority(pid) {
  if (!commandOwn(C.priorities,pid)) throw Error('Select a priority on the map.');
  return C.priorities[pid];
}
function commandWorker(wid) {
  if (!commandOwn(C.workers,wid)) throw Error('Select a worker from the catalog.');
  return C.workers[wid];
}
function commandText(value,max,label) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > max) throw Error(label + ' must contain between 1 and ' + max + ' characters.');
  return text;
}
function commandNotices(values) {
  if (!Array.isArray(values) || values.some(value => !COMMAND_NOTICE_TYPES.includes(value))) throw Error('Choose valid notification events.');
  return [...new Set(values)];
}
function commandEvent(pid,type,text,actor='Dariush',notices=S.notifications,at=commandNow()) {
  const preference = {needs:'decision',blocked:'blocked',done:'done'}[type];
  const ev = {id:commandId(), p:pid, priority:pid, type, at, text, actor, notify:!!preference && notices.includes(preference)};
  S.events.push(ev);
  return ev;
}
function commandStatus(pid) {
  return S.states[pid] || commandPriority(pid).state;
}
function commandWaiting() {
  return Object.keys(C.priorities).filter(pid => S.pending[pid])
    .sort((a,b) => commandPriority(a).deadline.localeCompare(commandPriority(b).deadline));
}
function commandDirectionReviewPending(direction) {
  if (!direction || direction.reviewPending === false) return false;
  return direction.reviewPending === true || direction.status === 'needs' ||
    (!direction.review && direction.status === 'done' && direction.fulfillment === 'Human review required');
}
function commandWaitingItems() {
  const waiting = commandWaiting().map(pid => ({key:'priority:' + pid, id:pid, priority:pid, type:'priority',
    decision:commandAdvice(pid).decision, deadline:commandPriority(pid).deadline}));
  for (const dir of S.directions.filter(commandDirectionReviewPending)) {
    waiting.push({key:'direction:' + dir.id,id:dir.id,priority:dir.priority,type:'direction',deadline:dir.deadline,
      decision:'Accept the ' + (dir.produced || 'work packet').toLowerCase() + ' for “' + dir.goal + '”, or return it with guidance?'});
  }
  return waiting.sort((a,b) => a.deadline.localeCompare(b.deadline));
}
function commandChangeStatus(pid,state,text,actor,notices,at) {
  const old = commandStatus(pid);
  if (old === state) return;
  S.states[pid] = state;
  commandEvent(pid,'status',text,actor,notices,at);
  if (['needs','blocked','done'].includes(state)) commandEvent(pid,state,text,actor,notices,at);
}
function commandLevelsFor(kind) {
  const action = C.actions.find(item => item.id === kind);
  if (!action) throw Error('Choose an action type.');
  return C.levels.slice(0,action.official ? 3 : 4);
}
function commandLevel(worker,kind) {
  commandWorker(worker);
  const allowed = commandLevelsFor(kind);
  const configured = S.levels[worker + ':' + kind];
  if (allowed.includes(configured)) return configured;
  return {inspect:'Act and report',test:'Act with approval',recommend:'Suggest',official:'Act with approval'}[kind] || allowed[0];
}
function commandSetLevel(worker,kind,level) {
  commandWorker(worker);
  if (!commandLevelsFor(kind).includes(level)) throw Error('Changes to official records always need human approval.');
  return commandMutate(() => S.levels[worker + ':' + kind] = level);
}
function commandSetNotifications(notices) {
  const valid = commandNotices(notices);
  return commandMutate(() => {
    S.notifications = valid;
    for (const job of S.jobs) if (job.status === 'working') job.notify = valid.slice();
    return valid;
  });
}
function commandLogs(pid) {
  return [...Object.values(C.logs),...S.logs].filter(log => !pid || log.priority === pid)
    .sort((a,b) => a.at.localeCompare(b.at));
}
function commandLastJob(pid,itemId,correctionId='') {
  return [...S.jobs].reverse().find(job => job.priority === pid && job.itemId === itemId && (job.correctionId || '') === correctionId);
}
function commandSuccessfulItem(pid) {
  const priority = commandBasePriority(pid);
  return [...S.jobs].reverse().filter(job => job.priority === pid && job.status === 'done' && !job.correctionId)
    .map(job => ({job, item:priority.open.find(item => item.id === job.itemId)})).find(entry => entry.item);
}
function commandBaseSettled(pid) {
  const priority = commandPriority(pid);
  const first = priority.settled.filter(item => item.logs?.some(id => commandLogs(pid).some(log => log.id === id)));
  const completed = priority.open.flatMap(item => {
    const job = commandLastJob(pid,item.id);
    if (job?.status !== 'done' || !job.logId) return [];
    return [{id:item.id,text:item.test.settledText,worker:item.worker,logs:[job.logId]}];
  });
  return [...first,...completed].map(item => S.verifiedFindings[pid + ':' + item.id] || item);
}
function commandSettled(pid) {
  return commandBaseSettled(pid).filter(item => !S.corrections[pid + ':' + item.id]);
}
function commandOpen(pid) {
  const priority = commandPriority(pid);
  const testItems = priority.open.filter(item => commandLastJob(pid,item.id)?.status !== 'done').map(item => ({...item,job:commandLastJob(pid,item.id)}));
  const unsettled = priority.settled.filter(item => !item.logs?.some(id => commandLogs(pid).some(log => log.id === id)));
  const corrections = commandBaseSettled(pid).filter(item => S.corrections[pid + ':' + item.id]).map(original => {
    const correction = S.corrections[pid + ':' + original.id];
    return {id:original.id,text:correction.text,worker:original.worker,due:priority.deadline,logs:[],originalLogs:original.logs,corrected:true,
      resolve:'Compare the proposed wording with the original source. A human must confirm any new interpretation.',job:commandLastJob(pid,original.id,correction.id)};
  });
  return [...testItems,...corrections,...unsettled.map(item => ({...item,due:priority.deadline,resolve:'Obtain a dated source record and verify this claim.'}))];
}
function commandPriority(pid) {
  const base = commandBasePriority(pid);
  const after = commandSuccessfulItem(pid)?.item.test.after || {};
  const extra = S.directions.filter(direction => direction.priority === pid).flatMap(direction => direction.workers);
  return {...base,...after, workers:[...new Set([...base.workers,...extra])]};
}
function commandAfter(pid) {
  return commandSuccessfulItem(pid)?.item.test.after || {};
}
function commandOptions(pid) { return commandAfter(pid).options || commandPriority(pid).options; }
function commandChart(pid) {
  const priority = commandPriority(pid);
  const verified = commandSuccessfulItem(pid);
  const chart = {...priority.chart};
  if (verified?.item.test.chartValues) {
    chart.values = verified.item.test.chartValues.slice();
    chart.logs = [verified.job.logId];
    chart.worker = verified.job.worker;
  }
  return chart;
}
function commandAdvice(pid) {
  const priority = commandPriority(pid);
  const verified = commandSuccessfulItem(pid);
  const after = verified?.item.test.after || {};
  const disputed = Object.keys(S.corrections).some(key => key.startsWith(pid + ':'));
  const logs = [...new Set([...(priority.recommendationLogs || []),...(verified ? [verified.job.logId] : [])])];
  return {
    recommendation:after.recommendation || priority.recommendation,
    confidence:disputed ? 'Low' : after.confidence || priority.confidence,
    confidenceWhy:disputed ? 'Leadership disputed a finding. Compare the proposed wording with the source before relying on it.' : after.confidenceWhy || priority.confidenceWhy,
    logs,worker:priority.recommendationWorker,what:after.what || priority.what,decision:after.decision || priority.decision,
    options:commandOptions(pid)
  };
}

// These stamps track the work being approved, so an unrelated change in either
// workspace does not invalidate an open decision.
function commandDecisionStamp(pid) {
  const advice = commandAdvice(pid);
  const checks = commandOpen(pid).map(item =>
    [item.id,S.corrections[pid+':'+item.id]?.id || '',item.job?.id || '',item.job?.status || '']);
  return JSON.stringify([!!S.pending[pid],S.decisions[pid]?.id || '',advice.logs,advice.confidence,
    advice.options.map(option => option.id),checks]);
}
function commandDirectionStamp(direction) {
  return JSON.stringify([direction.id,commandDirectionReviewPending(direction),direction.review?.id || '',
    direction.status,direction.logIds || []]);
}
function commandDecide(pid,optionId,expectedSignature) {
  return commandMutate(() => {
    if (expectedSignature !== undefined && commandDecisionStamp(pid) !== expectedSignature) {
      throw Error('The decision or its evidence changed. Review the current choice.');
    }
    const priority = commandPriority(pid);
    const option = commandOptions(pid).find(item => item.id === optionId);
    if (!option) throw Error('Choose a current option for this decision.');
    const before = S.decisions[pid];
    if (!S.pending[pid] && before?.optionId === optionId) return before;
    const open = commandOpen(pid);
    const gated = !!option.official && open.length > 0;
    const at = commandNow();
    const decision = {id:commandId(),priority:pid,optionId,label:option.label,author:'Dariush',at,
      priorOptionId:before?.optionId || '',official:!!option.official,executed:false,
      next:option.next,conditional:gated, gates:open.map(item => item.id)};
    S.decisions[pid] = decision;
    S.pending[pid] = false;
    commandEvent(pid,'decision',option.label + (gated ? ' · official release is conditional on verification and sign-off.' : '.'),'Dariush',[],at);
    const status = gated ? 'blocked' : option.state || (open.length ? 'working' : 'done');
    commandChangeStatus(pid,status,option.next || (priority.title + ' moved to ' + status + '.'),'Dariush',S.notifications,at);
    if (option.followUpCheck) {
      const lastJob = commandLastJob(pid,option.followUpCheck);
      const job = lastJob?.status === 'blocked' && lastJob.level === commandLevel(lastJob.worker,lastJob.kind)
        ? lastJob : commandStartCheck(pid,option.followUpCheck);
      decision.followUpJobId = job.id;
      if (job.status === 'blocked') {
        decision.next = job.result;
        commandChangeStatus(pid,'blocked',job.result,C.workers[job.worker].name,job.notify,at);
      }
    }
    return decision;
  });
}
function commandCorrectFinding(pid,id,input) {
  const text = commandText(input,900,'A corrected finding');
  return commandMutate(() => {
    const original = commandBaseSettled(pid).find(item => item.id === id);
    if (!original) throw Error('Only a filed worker finding can be corrected.');
    const key = pid + ':' + id;
    if (text === (S.corrections[key]?.text || original.text)) throw Error('Change the finding before saving a correction.');
    const correction = {id:commandId(),priority:pid,itemId:id,text,at:commandNow(),author:'Dariush',original:original.text,logs:[]};
    S.corrections[key] = correction;
    commandEvent(pid,'correction','Corrected the finding about “' + original.text + '”.','Dariush',[],correction.at).correctionId = correction.id;
    if (!S.pending[pid]) commandChangeStatus(pid,'blocked','A proposed correction needs to be checked against its source.','Dariush',S.notifications,correction.at);
    return correction;
  });
}
function commandSaveRule(pid,input,originId,originLabel) {
  commandPriority(pid);
  const text = commandText(input,500,'A standing rule');
  return commandMutate(() => {
    const correction = Object.values(S.corrections).find(item => item.priority===pid && item.id===originId);
    const decision = S.decisions[pid];
    const known = correction || (decision?.id===originId && decision) || S.events.find(e=>e.priority===pid &&
      (e.type==='decision' && e.id===originId || e.type==='correction' && e.correctionId===originId));
    if (!known) throw Error('A standing rule must refer to a saved decision or correction.');
    const duplicate = S.rules.find(item => item.priority===pid && item.originId===originId && item.text===text);
    if (duplicate) return duplicate;
    const origin = String(originLabel || known.label || ('Correction · ' + (known.original || known.text))).slice(0,900);
    const rule = {id:commandId(),priority:pid,text,author:'Dariush',date:commandNow(),origin,originId,action:correction?'inspect':'recommend',tags:[],mode:'review'};
    S.rules.push(rule);
    commandEvent(pid,'rule','Made a standing rule for ' + C.priorities[pid].title + '.');
    return rule;
  });
}

function commandGiveDirection(input) {
  const priority = commandPriority(input?.priority || input?.p);
  const goal = commandText(input.goal,500,'The goal');
  const workers = Array.isArray(input.workers) ? [...new Set(input.workers)] : [];
  if (!workers.length || workers.some(id => !commandOwn(C.workers,id))) throw Error('Choose at least one worker from the map.');
  const constraints = Array.isArray(input.constraints) ? input.constraints.join('\n').trim() : String(input.constraints || '').trim();
  if (constraints.length > 1500) throw Error('Keep constraints within 1,500 characters.');
  const day = String(input.deadline || '');
  const time = Date.parse(day + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== day || day < commandNow().slice(0,10)) {
    throw Error('Choose a valid deadline on or after today.');
  }
  if (!C.levels.includes(input.autonomy)) throw Error('Choose the autonomy granted for this direction.');
  const notify = commandNotices(input.notify || []);
  return commandMutate(() => {
    const at = commandNow();
    const dir = {id:commandId(),priority:priority.id,goal,workers,constraints,deadline:day,autonomy:input.autonomy,notify,
      status:'working',at,createdAt:at,readyAt:Date.now()+COMMAND_WORK_TIME,result:'',author:'Dariush',logIds:[]};
    S.directions.push(dir);
    commandEvent(priority.id,'direction',goal,'Dariush',notify,at).directionId = dir.id;
    return dir;
  });
}

function commandAssign(pid,itemId) {
  return commandMutate(() => commandStartCheck(pid,itemId));
}
function commandStartCheck(pid,itemId) {
  const item = commandOpen(pid).find(item => item.id === itemId);
  if (!item) {
    const existing = commandLastJob(pid,itemId);
    if (existing?.status === 'done') return existing;
    throw Error('Choose an unresolved question in this priority.');
  }
  const kind = item.corrected ? 'inspect' : 'test';
  const level = commandLevel(item.worker,kind);
  if (item.job?.status === 'working') return item.job;
  if (item.job?.humanReview && item.job.status === 'blocked') return item.job;
  const at = commandNow();
  const corr = item.corrected ? S.corrections[pid + ':' + itemId] : null;
  const job = {id:commandId(),priority:pid,itemId,worker:item.worker,status:'working',kind,
    level,approvedBy:'Dariush',assignedAt:at,readyAt:Date.now()+COMMAND_WORK_TIME,
    correctionId:corr?.id || '',notify:S.notifications.slice(),result:''};
  if (C.levels.indexOf(level) < 2) {
    job.status = 'blocked';
    job.result = C.workers[item.worker].name + ' is set to ' + level + ' for this action. Raise that action to Act with approval to run this check.';
  }
  S.jobs.push(job);
  if (job.status === 'blocked') {
    commandChangeStatus(pid,'blocked',job.result,'Dariush',job.notify,at);
    if (S.states[pid]==='blocked' && !S.events.some(e => e.at===at && e.text===job.result && e.type==='blocked')) {
      commandEvent(pid,'blocked',job.result,'Dariush',job.notify,at);
    }
  } else if (!S.pending[pid]) {
    commandChangeStatus(pid,'working',C.workers[item.worker].name + ' is checking the open question.',C.workers[item.worker].name,job.notify,at);
  }
  return job;
}
function commandFixtureChecks(fixture) {
  if (!Array.isArray(fixture) || !fixture.length) return [];
  return fixture.map(row => {
    let ok = false;
    if (row.op === 'eq' && row.observed !== undefined && row.expected !== undefined) {
      ok = JSON.stringify(row.observed) === JSON.stringify(row.expected);
    } else if (Number.isFinite(row.observed) && Number.isFinite(row.expected)) {
      ok = row.op === 'lte' ? row.observed <= row.expected : row.op === 'gte' && row.observed >= row.expected;
    }
    return {label:row.label,observed:row.observed,expected:row.expected,op:row.op,ok};
  });
}
function commandApplicableRules(pid,kind,worker) {
  return S.rules.filter(rule => rule.priority === pid && (!rule.action || rule.action === kind) && (!rule.worker || rule.worker === worker));
}
function commandRuleCheckpoints(log,rules) {
  if (!rules.length) return;
  log.ruleIds = rules.map(rule => rule.id);
  log.ruleChecks = rules.map(rule => ({id:rule.id,text:rule.text}));
  // Unstructured rules enter the handoff for human review. They never authorize an action.
  log.ran += ' Attached these standing criteria to the human review: ' + rules.map(rule => '“' + rule.text + '”').join(' ') + '.';
}
function commandFinishJob(job,at) {
  const priority = commandBasePriority(job.priority);
  const worker = C.workers[job.worker];
  const block = text => {
    job.status='blocked'; job.result=text; job.completedAt=at;
    commandChangeStatus(job.priority,'blocked',text,worker.name,job.notify,at);
  };
  if (C.levels.indexOf(commandLevel(job.worker,job.kind)) < 2) {
    block(worker.name + ' needs permission to complete this check.'); return;
  }
  if (job.correctionId) {
    const current = S.corrections[job.priority + ':' + job.itemId];
    if (current?.id !== job.correctionId) { job.status='superseded'; job.completedAt=at; return; }
    const original = commandBaseSettled(job.priority).find(item => item.id === job.itemId);
    const sourceLogs = commandLogs(job.priority).filter(log => original?.logs.includes(log.id));
    const log = {id:commandId(),priority:job.priority,worker:job.worker,at,sourceId:'review-' + job.id,source:'Finding correction review',
      sourceText:sourceLogs.map(entry => entry.source + '\n' + entry.sourceText).join('\n\n') || 'No supporting source supplied.',
      linkedLogIds:sourceLogs.map(entry => entry.id),read:'Original source and leadership’s proposed wording: “' + current.text + '”.',
      ran:'Retrieved the available original evidence for comparison. Kept the human correction separate from the recorded observation.',
      result:'The proposed wording still requires human verification against its source. The original source was preserved.'};
    commandRuleCheckpoints(log,commandApplicableRules(job.priority,'inspect',job.worker));
    const normalized = text => String(text || '').trim().replace(/\s+/g,' ').toLocaleLowerCase();
    const matches = sourceLogs.filter(entry => normalized(entry.result) === normalized(current.text));
    const restores = sourceLogs.length && normalized(original?.text) === normalized(current.text);
    if (matches.length || restores) {
      const support = matches.length ? matches : sourceLogs;
      log.ran += ' Compared the proposed text with the filed observation word for word.';
      log.result = 'The proposed wording matches a supported filed observation. “' + current.text + '”';
      S.verifiedFindings[job.priority + ':' + job.itemId] = {id:job.itemId,text:current.text,worker:job.worker,logs:[log.id,...support.map(entry => entry.id)]};
      delete S.corrections[job.priority + ':' + job.itemId];
      S.logs.push(log); job.logId=log.id; job.status='done'; job.result=log.result; job.completedAt=at;
      commandEvent(job.priority,'done',log.result,worker.name,job.notify,at);
      if (!commandOpen(job.priority).length) {
        S.pending[job.priority]=true;
        commandChangeStatus(job.priority,'needs','The revised finding now has supporting evidence.',worker.name,job.notify,at);
      } else if (!S.pending[job.priority]) {
        commandChangeStatus(job.priority,'working','The revised finding is verified. Other questions remain open.',worker.name,job.notify,at);
      }
      return;
    }
    S.logs.push(log); job.logId=log.id; job.humanReview=true; block(log.result); return;
  }
  const item = priority.open.find(entry => entry.id === job.itemId);
  const test = item?.test;
  if (!test) { block('A logged test procedure and fixture are required to verify the finding.'); return; }
  const checks = commandFixtureChecks(test.fixture);
  const passed = checks.length > 0 && checks.every(check => check.ok);
  const log = {id:commandId(),priority:job.priority,worker:job.worker,at,sourceId:'fixture-' + job.id,source:test.source,
    read:test.read,ran:'Checked the recorded staging output against the fixture acceptance criteria. ' + checks.map(check => check.label).join('; ') + '.',
    sourceText:checks.map(check => check.label + '\nObserved ' + JSON.stringify(check.observed) + ' · ' + check.op + ' ' + JSON.stringify(check.expected) + ' · ' + (check.ok?'Pass':'Fail')).join('\n\n'),
    checks,passed,procedure:test.ran,result:passed ? test.result : checks.length ? 'Failed checks: ' + checks.filter(check => !check.ok).map(check => check.label).join(', ') + '.' : 'There was no staged output to verify.'};
  // The staging receipt doubles as the evidence handed back for a release recommendation.
  const appliedRules = S.rules.filter(rule => rule.priority === job.priority && (!rule.worker || rule.worker === job.worker) &&
    (!rule.action || ['test','inspect','recommend'].includes(rule.action)));
  commandRuleCheckpoints(log,appliedRules);
  S.logs.push(log); job.logId=log.id; job.completedAt=at; job.result=log.result;
  if (!passed) { block(log.result); return; }
  job.status='done';
  commandEvent(job.priority,'done',item.test.settledText,worker.name,job.notify,at);
  if (!commandOpen(job.priority).length) {
    S.pending[job.priority]=true;
    commandChangeStatus(job.priority,'needs',priority.title + ' is ready for a decision after the staging check.',worker.name,job.notify,at);
  }
}
function commandDirectionRecords(dir) {
  const allowed = dir.workers.filter(worker => C.levels.indexOf(commandLevel(worker,'inspect')) >= 2);
  return commandLogs(dir.priority).filter(log => allowed.includes(log.worker) && !log.directionId);
}
function commandReviewDirection(directionId,choice,input='',expectedSignature) {
  if (!['accept','return'].includes(choice)) throw Error('Choose whether to accept or return this work.');
  const note = String(input || '').trim();
  if (note.length>1500 || (choice==='return' && note.length<5)) throw Error('Describe what the worker should change in 5 to 1,500 characters.');
  return commandMutate(() => {
    const dir = S.directions.find(item => item.id === directionId);
    if (!dir) throw Error('That direction is unavailable.');
    if (expectedSignature !== undefined && commandDirectionStamp(dir) !== expectedSignature) {
      throw Error('This work packet changed or was already reviewed. Reopen the current packet.');
    }
    const previous = dir.review;
    if (!commandDirectionReviewPending(dir)) {
      if (previous?.choice === choice && previous.note === note) return previous;
      throw Error('This direction has no work awaiting review.');
    }
    const at = commandNow();
    const label = choice === 'accept' ? 'Accepted ' + (dir.produced || 'work packet').toLowerCase() :
      'Returned ' + (dir.produced || 'work packet').toLowerCase() + ' with guidance';
    const event = commandEvent(dir.priority,'decision',label + ' · ' + dir.goal,'Dariush',[],at);
    event.directionId = dir.id;
    const review = {id:event.id,choice,optionId:choice,label,note,author:'Dariush',at,priority:dir.priority,directionId:dir.id,logIds:[...(dir.logIds||[])]};
    dir.review = review;
    (dir.reviewHistory ||= []).push(commandClone(review));
    dir.reviewPending = false;
    if (choice === 'accept') {
      dir.status='done'; dir.fulfillment='Accepted by leadership'; dir.acceptedAt=at;
      commandEvent(dir.priority,'done',label + ' for “' + dir.goal + '”.','Dariush',dir.notify,at).directionId=dir.id;
    } else {
      (dir.previousOutputs ||= []).push({produced:dir.produced,result:dir.result,logIds:[...(dir.logIds || [])],
        sourceLogIds:[...(dir.sourceLogIds || [])],at:dir.completedAt,reviewId:review.id});
      dir.guidance = note; dir.guidanceAt=at;
      dir.readyAt=Date.now()+COMMAND_WORK_TIME; dir.status='working'; dir.fulfillment='Revision requested';
      dir.result='Revision requested by Dariush. ' + note;
      commandEvent(dir.priority,'status','Revising “' + dir.goal + '” using leadership’s guidance.','Dariush',dir.notify,at).directionId=dir.id;
    }
    return review;
  });
}
function commandFinishDirection(direction,at) {
  // Read the records actually present at execution. The scope is evidence preparation;
  // the user's original goal and constraints remain visible for downstream judgment.
  const scope = new Set(direction.workers);
  const permitted = direction.workers.filter(worker => C.levels.indexOf(commandLevel(worker,'inspect')) >= 2);
  const level = C.levels.indexOf(direction.autonomy);
  const draft = level === 0;
  const suggest = level === 1;
  const prepareOnly = draft || suggest || !permitted.length;
  const sourceLogs = prepareOnly ? [] : commandDirectionRecords(direction);
  const sourcesBefore = direction.previousOutputs?.at(-1)?.sourceLogIds || [];
  const unchanged = Boolean(direction.guidance) && !prepareOnly && sourceLogs.every(log => sourcesBefore.includes(log.id));
  const guidance = direction.guidance ? ' Leadership requested: “' + direction.guidance + '”.' : '';
  const rules = S.rules.filter(rule => rule.priority === direction.priority && (!rule.worker || scope.has(rule.worker)));
  let produced='Evidence packet', result, procedure;
  if (prepareOnly) {
    produced = draft ? 'Draft work plan' : suggest ? 'Suggested work plan' : 'Access review';
    const proposed = commandOpen(direction.priority).filter(item => scope.has(item.worker)).map(item => item.resolve);
    const plan = proposed.join(' ') || 'Identify a source for the goal and agree how its result will be verified.';
    procedure = 'Prepared a plan from the supplied goal, constraints and open questions. No source record was accessed or changed.';
    result = !draft && !suggest ? 'The worker settings restrict record access. Review the read-records level before asking this team to collect evidence.' :
      (draft ? 'Draft for the team: ' : 'Suggested next step: ') + plan;
  } else {
    procedure = 'Collected records from the authorized workers, attached the original goal and constraints, and identified unresolved verification questions.';
    result = sourceLogs.length ? 'Prepared an evidence packet for “' + direction.goal + '”. Review the source findings against the original goal.' :
      'No records from the selected workers support this goal yet. The team needs a suitable source or test.';
  }
  if (unchanged) {
    result = 'No additional evidence from the selected workers addresses the requested revision.' + guidance + ' The packet is waiting for a new source or test.';
  } else if (direction.guidance) {
    result += guidance;
    procedure += ' Included the requested revision as a separate acceptance condition.';
  }
  const log = {id:commandId(),priority:direction.priority,worker:(prepareOnly ? direction.workers : permitted)[0],at,
    directionId:direction.id,sourceId:'handoff-' + direction.id,source:produced,
    linkedLogIds:sourceLogs.map(log => log.id),sourceText:sourceLogs.map(log => log.source + '\n' + log.result).join('\n\n') ||
      'Leadership goal: ' + direction.goal + '\nConstraints: ' + (direction.constraints || 'None supplied.'),
    read:prepareOnly ? 'The supplied leadership direction and the open questions on this priority.' :
      sourceLogs.length + ' filed worker record' + (sourceLogs.length===1?'':'s') + ' for this priority and selected team.',
    ran:procedure,result};
  log.openIds=commandOpen(direction.priority).map(item => item.id);
  commandRuleCheckpoints(log,rules);
  S.logs.push(log);
  direction.logIds=[log.id]; direction.sourceLogIds=log.linkedLogIds; direction.result=log.result;
  const ready = !unchanged && (draft || suggest || sourceLogs.length > 0);
  direction.completedAt=at; direction.status=ready ? 'needs' : 'blocked';
  direction.reviewPending=ready; direction.produced=produced; direction.fulfillment=ready ? 'Human review required' : 'Further input needed';
  direction.waitingForEvidence = !ready && !draft && !suggest;
  commandEvent(direction.priority,'status',(ready ? 'Ready for review' : 'Blocked') + ' · ' + direction.goal,
    C.workers[log.worker].name,direction.notify,at).directionId=direction.id;
  commandEvent(direction.priority,direction.status,ready ? produced + ' is ready to accept or return for “' + direction.goal + '”.' : log.result,
    C.workers[log.worker].name,direction.notify,at).directionId=direction.id;
}
function commandTick(now=Date.now()) {
  commandReload();
  const due = item => item.status==='working' && Number.isFinite(item.readyAt) && item.readyAt<=now;
  const canResume = dir => dir.status === 'blocked' && dir.waitingForEvidence &&
    commandDirectionRecords(dir).some(log => !dir.sourceLogIds?.includes(log.id));
  if (![...S.jobs,...S.directions].some(due) && !S.directions.some(canResume)) return false;
  return commandMutate(() => {
    const jobs = S.jobs.filter(due), directions = S.directions.filter(dir => due(dir) || canResume(dir));
    const at = new Date(commandClock(now)).toISOString();
    for (const job of jobs) commandFinishJob(job,at);
    for (const direction of directions) commandFinishDirection(direction,at);
    return !!(jobs.length || directions.length);
  });
}
