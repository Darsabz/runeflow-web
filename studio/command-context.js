'use strict';

const CONTEXT_QUESTIONS = ['What changed?', 'Who is working on this?', 'What is still unverified?'];

function contextTime(at, dayOnly = false) {
  if (!at) return '';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month:'short', day:'numeric', year:'numeric', timeZone:'UTC',
    ...(!dayOnly && String(at).length !== 10 ? {hour:'numeric', minute:'2-digit',timeZoneName:'short'} : {})
  }).format(d);
}

function contextButton(label, action, p, id, cls = 'cx-link', extras = '') {
  return `<button type="button" class="${cls}" data-act="${h(action)}" data-p="${h(p || '')}" data-id="${h(id || '')}" ${extras}>${h(label)}</button>`;
}

function contextHeading(title, priority) {
  return `${priority ? `<p class="cx-scope">${h(priority.title)}</p>` : ''}<h2 id="sheet-heading">${h(title)}</h2>`;
}

function contextLogs(p, ids) {
  const logs = commandLogs(p);
  const wanted = new Set(ids || []);
  return logs.filter(log => wanted.has(log.id)).sort((a,b) => new Date(b.at) - new Date(a.at));
}

function contextAnchor(p, id) {
  const priority = C.priorities[p];
  if (!priority) return null;
  const chart = commandChart(p);
  const advice = commandAdvice(p);
  const verification = commandSuccessfulItem(p)?.job.logId;
  const findLogs = ids => contextLogs(p, ids);
  const anchor = (label,text,worker,ids,kind = 'finding',extra = {}) => ({id, p, label,text,worker,logs:findLogs(ids),kind,...extra});
  const open = commandOpen(p).find(item => item.id === id);
  const settled = commandSettled(p).find(item => item.id === id);
  const original = priority.settled.find(item => item.id === id);
  const correction = S.corrections[p + ':' + id];
  if (correction && (original || settled || open?.corrected)) {
    return anchor('Revised finding',correction.text,original?.worker || settled?.worker || open?.worker,[], 'correction', {
      original:original || {text:correction.original}, originalLogs:findLogs(open?.originalLogs || original?.logs || settled?.logs), correction
    });
  }
  if (settled) return anchor('Team finding',settled.text,settled.worker,settled.logs,'finding');
  if (open) return anchor('Open question',open.text,open.worker,open.logs,'open',{open});
  const all = commandLogs(p);
  const worker = C.workers[id] || (id.startsWith('worker-') && C.workers[id.slice(7)]);
  const directed = worker && S.directions.find(direction => direction.priority === p && direction.workers?.includes(worker.id));
  if (worker && (priority.workers.includes(worker.id) || directed || all.some(item => item.worker === worker.id))) {
    const workerLogs = all.filter(r => r.worker === worker.id).map(r => r.id);
    const claims = commandSettled(p).filter(item => item.worker === worker.id);
    const details = claims[0]?.text || findLogs(workerLogs)[0]?.result || commandOpen(p).find(item => item.worker === worker.id)?.text || directed?.goal || worker.about;
    return anchor(worker.name + '’s contribution',details,worker.id,workerLogs,'worker');
  }
  const log = id.startsWith('record-') ? all.find(item => item.id === id.slice(7)) : all.find(item => item.id === id);
  if (log) return anchor('Logged result',log.result,log.worker,[log.id],Array.isArray(log.linkedLogIds) ? 'finding' : 'record');
  if (id === 'recommendation' || id === 'confidence') return anchor('Team recommendation',advice.recommendation,advice.worker || priority.recommendationWorker,advice.logs || priority.recommendationLogs || [],'recommendation');
  if (id === 'chart') return anchor(chart.title,chart.title + ' · ' + chart.labels.map((label, i) => label + ' ' + Number(chart.values[i]).toLocaleString('en-US') + ' ' + chart.unit).join(' · '),chart.worker,chart.logs,'chart');
  if (id === 'what') return anchor('What this is',advice.what || priority.what,chart.worker,advice.what && advice.what !== priority.what ? [...(priority.whatLogs || []),...(verification ? [verification] : [])] : priority.whatLogs || chart.logs,'brief');
  if (id === 'decision') return anchor('Decision needed',advice.decision || priority.decision,advice.worker || priority.recommendationWorker,advice.decision && advice.decision !== priority.decision ? [...(priority.decisionLogs || []),...(verification ? [verification] : [])] : priority.decisionLogs || priority.recommendationLogs,'decision');
  return null;
}

function contextAllRules(p) {
  return (S.rules || []).filter(rule => !p || p === 'all' || rule.priority === p);
}

function contextRuleChecked(log, id) {
  return (log.ruleChecks || []).some(check => check.id === id);
}

function contextRuleLabel(log, id) {
  return contextRuleChecked(log,id) ? 'Included in human review' : 'Applied rule';
}

function contextApplied(log) {
  const rules = (log.ruleIds || []).map(id => contextAllRules(log.priority).find(rule => rule.id === id)).filter(Boolean);
  return rules.map(rule => `<p class="cx-applied"><strong>${h(contextRuleLabel(log,rule.id))}</strong> · ${contextButton(rule.text,'rules',log.priority,rule.id)}</p>`).join('');
}

function contextQuestion(anchor, question) {
  const q = question.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\s]/g,' ').trim();
  const priority = C.priorities[anchor.p];
  const latest = anchor.logs[0];
  const who = C.workers[anchor.worker]?.name;
  const ids = anchor.logs.map(r => r.id);
  const response = (a, logs = ids) => ({a, logs:[...new Set(logs)]});
  const open = commandOpen(anchor.p);
  const assignedOpen = open.filter(item => item.id === anchor.id || item.worker === anchor.worker);
  const lens = priority.lens.map(l => l.title).join(' · ');
  const advice = commandAdvice(anchor.p);
  if (/^(?:please )?(?:execute|release|delete|deploy|approve|assign|publish|transfer|schedule|run)\b/.test(q))
    return response('Use the decision options, Assign, or Give direction to request an action. This thread can explain the selected item.',[]);
  const groundedWords = [anchor.text,priority.what,advice.recommendation,...anchor.logs.flatMap(log => [log.read,log.ran,log.result]),
    ...priority.lens.flatMap(l => [l.title,...l.criteria]),...open.flatMap(item => [item.text,item.resolve]),
    ...priority.workers.flatMap(id => [C.workers[id].name,C.workers[id].role])].join(' ').toLowerCase();
  const promptWords = new Set('a an the did you i our we me this these it by what that why where when who whom how is was were are has have had any about on for in of to as still yet now here current latest changed change happened update new since last checked reviewed verify evidence record source records sources read result results ran run find filed finding findings owns owner assigned working works workers worker team unverified confirmed certain confidence missing open next step should decision recommend recommended recommendation agree supports explain show tell summarize many much interpretation implications mean means take decide behind high medium low and or at kind point data figure number policy rules rule criteria lens help please blocker blocked can could would does do my with anything need own uncertainty risk test tested checks check done remain remains outstanding numbers prove proves'.split(' '));
  const normalize = word => word.replace(/(?:ing|ed|s)$/,'');
  const known = new Set(groundedWords.match(/[a-z0-9]+/g)?.map(normalize));
  const unknown = q.split(/\s+/).filter(word => word.length > 2 && !promptWords.has(word) && !known.has(normalize(word)));
  if (unknown.length && !CONTEXT_QUESTIONS.some(item => item.toLowerCase().replace(/[^a-z0-9 ]/g,'') === q)) {
    return response('The records for this item do not establish that. Ask about its source, the worker who checked it, or what remains open.',[]);
  }
  if (/\b(who|assigned|owner|working on|which worker)\b/.test(q)) {
    const owner = anchor.open?.job?.worker || anchor.worker;
    const ownRecord = anchor.logs.find(log => log.worker === owner);
    return response(owner && C.workers[owner] ?
      C.workers[owner].name + ' · ' + C.workers[owner].role + '. ' +
      (anchor.open ? (anchor.open.job ? 'Assigned to this check. ' : 'Named for this check. ') + anchor.open.resolve :
        ownRecord ? 'Recorded contribution: ' + ownRecord.result : latest ? 'The supporting check was recorded by ' + (C.workers[latest.worker]?.name || 'a team member') + '.' : 'This item has no supporting action on file.') :
      'The participating workers are ' + priority.workers.map(id => C.workers[id].name).join(', ') + '.');
  }
  if (/\b(unverified|unknown|uncertain|unresolved|unsettled|missing|limits?|assumptions?|block(?:ed|er|ing)?|still open|left to|need to (verify|check)|resolve|verify next)\b/.test(q)) {
    if (anchor.kind === 'correction') return response('A leader revised this finding. A worker must check the revised wording against a source record before it can be treated as verified.',[]);
    const items = assignedOpen.length ? assignedOpen : open;
    if (items.length) return response(items.slice(0,2).map(item => (item.id === anchor.id ? '' : item.text + ' ') +
      item.resolve + (item.due ? ' Target: ' + contextTime(item.due,true) + '.' : '')).join('\n\n'),items.flatMap(item => item.logs || []));
    return response('The listed checks for this priority are settled. The activity log contains the recorded results.',ids);
  }
  if (/\b(confiden\w*|how certain|how sure)\b/.test(q)) return response(advice.confidence + ' confidence. ' + advice.confidenceWhy,advice.logs);
  if (/\b(rule|rules|polic\w*|criteria|lens)\b/.test(q)) {
    const used = contextAllRules(anchor.p).filter(rule => anchor.logs.some(log => log.ruleIds?.includes(rule.id)));
    const lines = used.map(rule => {
      const verified = anchor.logs.some(log => log.ruleIds?.includes(rule.id) && !contextRuleChecked(log,rule.id));
      return (verified ? 'Applied rule' : 'Included for human review') + ' · ' + rule.text;
    });
    return response(['Read through ' + lens + '.',...lines].join('\n'),ids);
  }
  if (/\b(why|cause|reason)\b/.test(q) && (anchor.kind === 'finding' || anchor.kind === 'chart' || anchor.kind === 'record') &&
      !/\b(decision|recommend\w*|should we|next step)\b/.test(q)) {
    const check = anchor.logs.find(log => log.ran && log.result);
    if (!check) return response('Unverified: no supporting record.',[]);
    return response('The recorded check was: ' + check.ran + '\n' + check.result +
      (open.length ? '\nStill open: ' + (assignedOpen[0] || open[0]).text : ''),[check.id]);
  }
  if (/\b(why|recommend\w*|should we|decision|choice|next step|what next)\b/.test(q) && !/\b(source|evidence|test result)\b/.test(q)) {
    if (anchor.kind === 'open') return response(anchor.open.resolve,anchor.open.logs);
    return response(advice.recommendation + ' ' + advice.confidenceWhy,advice.logs);
  }
  if (/\b(source|evidence|record|read|test|ran|prove|checked|how do you know|how was|where did)\b/.test(q)) {
    if (!latest) return response('Unverified: no supporting record. There is no logged action for this wording.',[]);
    return response((C.workers[latest.worker]?.name || who || 'The team') + ' · ' + latest.source + '.\n' + latest.ran + '\n' + latest.result,[latest.id]);
  }
  if (/\b(chang\w*|happen\w*|update|result|found|finding|find|summari\w*|explain|mean|status|show|tell me|how many|how much)\b/.test(q)) {
    if (anchor.kind === 'correction') return response('Revised by ' + (anchor.correction.author || 'You') + ' · ' + anchor.text + ' The revision awaits verification.',[]);
    if (anchor.kind === 'chart') return response(anchor.text,ids);
    if (anchor.kind === 'decision' && S.decisions[anchor.p] && !S.pending[anchor.p]) {
      const chosen = S.decisions[anchor.p];
      return response((chosen.author || 'Leadership') + ' chose “' + chosen.label + '”. ' + (chosen.next || ''),ids);
    }
    if (anchor.kind === 'open') {
      const job = anchor.open.job;
      const status = job?.status === 'blocked' ? 'This check is blocked. ' : job ? 'The check was assigned. ' : 'This remains open. ';
      return response(status + anchor.open.resolve,anchor.open.logs);
    }
    if (latest) return response((C.workers[latest.worker]?.name || 'The team') + ' recorded this on ' + contextTime(latest.at,true) + ': ' + latest.result,[latest.id]);
    return response('Unverified: no supporting record. The team has not filed a result for this item.',[]);
  }
  return response('The records for this item do not answer that question. Ask about the finding, its source, the responsible worker, or what remains unverified.',[]);
}

function contextQuestionView(s, anchor) {
  const key = anchor.p + ':' + anchor.id;
  const entries = S.threads[key] || [];
  const worker = C.workers[anchor.worker];
  const prompt = worker ? 'Ask ' + worker.name + ' about' : 'Ask the team about';
  return `${contextHeading('Ask about this item',C.priorities[anchor.p])}
    <div class="cx-anchor cx-${anchor.kind === 'record' ? 'source' : 'finding'}"><span class="cx-label">${h(prompt)}${anchor.kind === 'record' ? ' · Source record' : ''}</span><p>${h(anchor.text)}</p>${!anchor.logs.length ? '<small class="cx-unsourced">Unverified: no supporting record</small>' : ''}</div>
    ${entries.length ? `<ol class="cx-thread" aria-label="Questions on this item">${entries.map(entry =>
      `<li><strong>${h(entry.q)}</strong><small class="cx-answer-kind">${entry.logs?.length ? 'Worker finding' : 'Item context'}</small><p>${h(entry.a)}</p>${contextLogs(anchor.p, entry.logs).map(log => contextButton(log.source,'log',anchor.p,'record-'+log.id)).join(' · ')}</li>`).join('')}</ol>` : ''}
    <div class="cx-chips" aria-label="Suggested questions">${CONTEXT_QUESTIONS.map((question,index) =>
      contextButton(question,'ctx-chip',anchor.p,anchor.id,'cx-chip',`data-choice="${index}"`)).join('')}</div>
    <form class="cx-form" data-submit="ctx-ask" data-p="${h(anchor.p)}" data-id="${h(anchor.id)}">
      <label for="cx-question">Your question</label><textarea id="cx-question" name="question" rows="2" maxlength="700" required placeholder="${h(worker ? 'Ask '+worker.name+' about this item…' : 'Ask about this item…')}"></textarea>
      <p class="cx-error" role="alert"></p><button type="submit" class="cx-primary">Ask ${h(worker?.name || 'the team')}</button></form>`;
}

function contextLogRow(log) {
  const worker = C.workers[log.worker];
  const compiled = Array.isArray(log.linkedLogIds);
  return `<article class="cx-log-row"><div class="cx-log-meta"><strong>${h(worker?.name || log.worker)}</strong><time datetime="${h(log.at)}">${h(contextTime(log.at))}</time></div>
    <div class="cx-log-read${compiled ? ' cx-log-packet' : ''}"><span class="cx-label">${compiled ? 'Worker finding' : 'Source record'} · Read</span>${contextButton(log.source,'source',log.priority,log.id,'cx-doc')}
      <p>${h(log.read)}</p></div>
    <dl class="cx-action-dl"><div><dt>Ran or checked</dt><dd>${h(log.ran)}</dd></div><div><dt>Recorded result</dt><dd>${h(log.result)}</dd></div></dl>
    ${contextApplied(log)}${contextButton(compiled ? 'Inspect worker record' : 'View source record','source',log.priority,log.id)}</article>`;
}

function contextLogView(s, anchor) {
  const logs = anchor.logs;
  return `${contextHeading('Activity log',C.priorities[anchor.p])}
    <div class="cx-anchor cx-finding"><span class="cx-label">${anchor.kind === 'record' ? 'Logged action' : 'Worker finding'} · ${h(anchor.label)}</span><p>${h(anchor.text)}</p></div>
    ${(anchor.kind === 'open' || !logs.length) ? '<p class="cx-unverified">Unverified: no supporting record for the requested result.</p>' : ''}
    ${logs.length ? `<div class="cx-log-list">${logs.map(contextLogRow).join('')}</div>` : ''}
    ${anchor.originalLogs?.length ? `<details class="cx-details"><summary>Original finding and its records</summary><p>${h(anchor.original?.text || '')}</p>${anchor.originalLogs.map(contextLogRow).join('')}</details>` : ''}
    ${contextButton('Ask about this item','ask',anchor.p,anchor.id,'cx-chip')}`;
}

function contextSourceView(p, id) {
  const priority = C.priorities[p];
  const log = commandLogs(p).find(item => item.id === id || item.sourceId === id);
  if (!log) return contextHeading('Source record unavailable',priority);
  const compiled = Array.isArray(log.linkedLogIds);
  const sourceLabel = compiled ? 'Worker finding' : 'Source record';
  const upstream = compiled ? contextLogs(p,log.linkedLogIds) : [];
  return `${contextHeading(sourceLabel,priority)}
    <article class="cx-document${compiled ? ' cx-log-packet' : ''}"><div class="cx-label">${h(sourceLabel)}</div><h3>${h(log.source)}</h3>
      <div class="cx-log-meta"><span>${h(log.sourceId)}</span><time>${h(contextTime(log.at))}</time></div>
      <p class="cx-source-text">${h(log.sourceText || log.read)}</p></article>
    ${compiled ? `<div class="cx-upstream"><h3>Supporting records</h3>${upstream.length ? upstream.map(item => contextButton(item.source,'source',p,item.id)).join(' · ') : '<p class="cx-unverified">Unverified: no supporting record</p>'}</div>` : ''}
    ${contextButton('View logged action','log',p,'record-'+log.id,'cx-chip')}`;
}

function contextLens(priority) {
  return `${contextHeading('Criteria behind this brief',priority)}<div class="cx-lens">${priority.lens.map(lens =>
    `<section><h3>${h(lens.title)}</h3><ul>${[].concat(lens.criteria || []).map(c => `<li>${h(c)}</li>`).join('')}</ul></section>`).join('')}</div>`;
}

function contextRules(s) {
  const p = s.p && s.p !== 'all' ? s.p : '';
  const priorities = p ? [C.priorities[p]].filter(Boolean) : Object.values(C.priorities);
  return `${contextHeading('How this team works',p ? C.priorities[p] : null)}${priorities.map(priority => {
    const rules = contextAllRules(priority.id);
    return `<section class="cx-rules">${!p ? `<h3>${h(priority.title)}</h3>` : ''}${rules.length ? rules.map(rule => {
      const logs = commandLogs(priority.id).filter(log => log.ruleIds?.includes(rule.id));
      const event = (S.events || []).find(item => item.id === rule.origin || item.id === rule.originId);
      const origin = rule.originLabel || event?.text || rule.origin || 'Team policy';
      return `<article class="cx-rule${s.id === rule.id ? ' cx-highlight' : ''}"><p>${h(rule.text)}</p>
        <small>${h(rule.author || 'Leadership')} · ${h(contextTime(rule.date || rule.at,true))}</small>
        <div>Origin · ${h(origin)}${event ? `<small> · ${h(event.actor || 'Leadership')} · ${h(contextTime(event.at))}</small>` : ''}</div>
        ${logs.length ? `<details class="cx-details"><summary>Cited in ${logs.length} recorded action${logs.length !== 1 ? 's' : ''}</summary>${logs.map(log =>
          contextButton(contextRuleLabel(log,rule.id) + ' · ' + log.source, 'log', priority.id,'record-'+log.id)).join('')}</details>` : ''}</article>`;
    }).join('') : '<p class="cx-muted">No standing rules for this team yet.</p>'}</section>`;
  }).join('')}`;
}

function contextCorrectionForm(anchor) {
  const priority = C.priorities[anchor.p];
  return `${contextHeading('Edit worker finding',priority)}
    <p class="cx-muted">Your revision stays alongside the original activity log until a worker verifies it.</p>
    <form class="cx-form" data-submit="ctx-correct" data-p="${h(anchor.p)}" data-id="${h(anchor.id)}">
      <label for="cx-finding">Revised finding</label><textarea id="cx-finding" name="finding" maxlength="600" required rows="3">${h(anchor.text)}</textarea>
      <p class="cx-error" role="alert"></p><button type="submit" class="cx-primary">Save revision</button></form>`;
}

function contextRuleForm(s, priority) {
  const suggestion = s.suggestion || 'Require supporting source records before using this finding in a decision.';
  return `${contextHeading('Make this a standing rule for this team?',priority)}
    ${s.originLabel ? `<p class="cx-muted">${h(s.originLabel)}</p>` : ''}
    <form class="cx-form" data-submit="ctx-save-rule" data-p="${h(priority.id)}" data-id="${h(s.id || '')}">
      <label for="cx-rule">Team rule</label><textarea id="cx-rule" name="rule" maxlength="300" required rows="2">${h(suggestion)}</textarea>
      <p class="cx-error" role="alert"></p><div class="cx-buttons"><button type="submit" class="cx-primary">Save standing rule</button>
      ${contextButton('Just this once','ctx-skip',priority.id,'','cx-chip')}</div></form>`;
}

function contextDependency(s) {
  const dependency = C.dependencies[Number(s.id)];
  if (!dependency) return contextHeading('Dependency unavailable');
  const labels = [C.priorities[dependency.from],C.priorities[dependency.to]];
  return `${contextHeading('Shared dependency')}
    <div class="cx-anchor cx-finding"><span class="cx-label">${h(labels.map(p=>p.title).join(' · '))}</span><h3>${h(dependency.label)}</h3><p>${h(dependency.detail)}</p></div>
    <div class="cx-log-list">${labels.flatMap(priority => contextLogs(priority.id,dependency.logIds)).map(contextLogRow).join('')}</div>`;
}

const CONTEXT_SCREEN_LABELS = {
  ask:'question', log:'activity log', source:'source record', lens:'criteria', rules:'team rules',
  'edit-finding':'finding', 'rule-prompt':'rule', dependency:'dependency',
  'direction-view':'assignment', catchup:'briefing', catalog:'worker catalog', settings:'settings'
};

function contextOpenSheet(type,p,id,extra = {}) {
  const previous = UI.sheet;
  if (!previous) return openSheet(type,p,id,extra);
  const {cxTrail, ...prev} = previous;
  const trail = [...(cxTrail || []), prev];
  const matching = trail.findIndex(entry => entry.type === type && entry.p === p && entry.id === id);
  // Reopening a record already in the trail returns to that place in the original investigation.
  if (matching >= 0) return openSheet(type,p,id,{...trail[matching],...extra,cxTrail:trail.slice(0,matching)});
  openSheet(type,p,id,{...extra,cxTrail:trail.length > 12 ? [trail[0],...trail.slice(-11)] : trail});
}

function commandContextSheet(s) {
  const body = contextRenderSheet(s);
  if (!body) return null;
  const previous = s.cxTrail?.at(-1);
  const back = previous ? contextButton('Back to ' + (CONTEXT_SCREEN_LABELS[previous.type] || 'previous view'),'ctx-back',s.p,s.id) : '';
  return body + `<nav class="cx-return" aria-label="Return from this item">${back}
    ${contextButton(UI.worker ? 'Return to worker' : UI.zoom ? 'Return to priority' : 'Return to map','ctx-map',s.p,s.id)}</nav>`;
}

function contextRenderSheet(s) {
  if (!s) return null;
  const p = s.p || UI.priority;
  const priority = C.priorities[p];
  if (s.type === 'rules') return contextRules(s);
  if (s.type === 'dependency') return contextDependency(s);
  if (!priority) return null;
  if (s.type === 'lens') return contextLens(priority);
  if (s.type === 'source') return contextSourceView(p,s.id);
  if (s.type === 'rule-prompt') return contextRuleForm(s,priority);
  if (!['ask','log','edit-finding'].includes(s.type)) return null;
  const anchor = contextAnchor(p, s.id || 'decision');
  if (!anchor) return contextHeading('Item unavailable',priority);
  if (s.type === 'ask') return contextQuestionView(s,anchor);
  if (s.type === 'log') return contextLogView(s,anchor);
  return contextCorrectionForm(anchor);
}

function contextSaveQuestion(p, id, input) {
  const anchor = contextAnchor(p,id);
  const q = String(input || '').trim();
  if (!anchor || !q || q.length > 700) throw new Error('Enter a question of up to 700 characters.');
  const result = contextQuestion(anchor,q);
  commandMutate(state => {
    const key = p + ':' + id;
    const thread = ((state || S).threads[key] ||= []);
    thread.push({q, a:result.a, logs:result.logs, at:commandNow()});
  });
}

function commandContextAction(action, el) {
  const p = el.dataset.p || UI.priority;
  const id = el.dataset.id || '';
  if (action === 'ctx-back' || action === 'ctx-map') {
    const trail = UI.sheet?.cxTrail || [];
    const prev = trail.at(-1);
    if (action === 'ctx-back' && prev) openSheet(prev.type,prev.p,prev.id,{...prev,cxTrail:trail.slice(0,-1)});
    else closeSheet();
    return true;
  }
  if (['ask','log','source','lens','rules','edit-finding','dependency'].includes(action)) {
    contextOpenSheet(action, action === 'rules' ? el.dataset.p || 'all' : p, id);
    return true;
  }
  if (!['ctx-ask','ctx-chip','ctx-correct','ctx-save-rule','ctx-skip'].includes(action)) return false;
  const form = el.tagName === 'FORM' ? el : el.closest('form');
  try {
    if (action === 'ctx-chip' || action === 'ctx-ask') {
      const q = action === 'ctx-chip' ? CONTEXT_QUESTIONS[Number(el.dataset.choice)] : form.elements.question.value;
      contextSaveQuestion(p,id,q);
      render();
      const input = document.getElementById('cx-question');
      if (input) input.focus({preventScroll:true});
    } else if (action === 'ctx-correct') {
      const revised = form.elements.finding.value.trim();
      if (!revised || revised.length > 600) throw new Error('Enter a revised finding of up to 600 characters.');
      const anchor = contextAnchor(p,id);
      if (!anchor || revised === anchor.text) throw new Error('Change the finding before saving your revision.');
      const event = commandCorrectFinding(p,id,revised);
      openSheet('rule-prompt',p,typeof event === 'string' ? event : event?.id || id,{
        originLabel:'Revision to “' + (anchor.original?.text || anchor.text) + '”',
        suggestion: 'Verify this finding against a source record: ' + revised.slice(0,220)
      });
    } else if (action === 'ctx-save-rule') {
      const rule = form.elements.rule.value.trim();
      if (!rule || rule.length > 300) throw new Error('Enter a rule of up to 300 characters.');
      commandSaveRule(p,rule,id,UI.sheet.originLabel || 'Leadership decision');
      openSheet('rules',p,'');
    } else closeSheet();
  } catch (error) {
    const box = form?.querySelector('.cx-error');
    if (box) box.textContent = error.message;
    else throw error;
  }
  return true;
}
