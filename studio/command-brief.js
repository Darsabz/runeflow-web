// The brief and the worker card are two views of the same selection on the map.
const briefStateNames = {needs:'Needs you', working:'Working', blocked:'Blocked', done:'Done', available:'Available to assign'};

function briefButton(pid, act, id, label, style, glyph, accessible) {
  return `<button type="button" class="cb-btn ${style || ''}" data-act="${h(act)}" data-p="${h(pid)}" data-id="${h(id || '')}"
    ${accessible ? `aria-label="${h(accessible)}" title="${h(accessible)}"` : ''}>${glyph ? ico(glyph,15) : ''}${h(label)}</button>`;
}

function briefAsk(pid, id, label) {
  return briefButton(pid,'ask',id,'','cb-icon cb-ask','message','Ask about ' + label);
}

function briefMark(kind) {
  return `<span class="cb-kind ${kind === 'source' ? 'cb-source' : 'cb-finding'}">${kind === 'source' ? 'Source record' : 'Worker finding'}</span>`;
}

function briefState(state) {
  return `<span class="cb-status cb-status-${h(state)}"><i aria-hidden="true">${state === 'done' ? '✓' : ''}</i>${h(briefStateNames[state] || state)}</span>`;
}

function briefOperationsLink(href, label, glyph) {
  return `<a class="cb-ops-link" href="${h(href)}">${ico(glyph,15)}${h(label)}</a>`;
}

function briefEvidenceButton(pid, id, label, source = false) {
  return briefButton(pid,'log',id, source ? 'View source record' : '', source ? 'cb-inline' : 'cb-icon','files','View source record for ' + label);
}

function briefDate(value, withYear = false) {
  const date = new Date(String(value).length === 10 ? value + 'T12:00:00Z' : value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',...(withYear ? {year:'numeric'} : {}),timeZone:'UTC'}).format(date);
}

function briefTraceable(claim, logs) {
  return !claim.unverified && !claim.corrected && (claim.logs || []).some(id => logs.some(item => item.id === id));
}

function briefChart(pid, chart) {
  if (!chart?.values || chart.values.length < 2) return '';
  const [observed,target] = chart.values;
  const duration = chart.kind === 'duration';
  const range = chart.kind === 'range';
  const max = Math.max(observed, target, 1);
  const ratio = Math.max(0, Math.min(100, 100 * Math.min(observed, target) / max));
  const limit = Math.max(0, Math.min(100, target / max * 100));
  const print = value => new Intl.NumberFormat('en-US').format(value) + (range ? 'M' : duration ? ' min' : '');
  const number = duration ? print(observed) : range ? print(observed) + ' / ' + print(target) : Math.round(observed / (target || 1) * 100) + '%';
  const labels = chart.labels.map((text,i) => `<span>${h(text)} <b>${h(print(chart.values[i]))}</b></span>`).join('');
  const legend = chart.labels.map((text,i) => text + ' ' + print(chart.values[i])).join('. ');
  return `<figure class="cb-chart cb-chart-${h(chart.kind)}${duration && observed <= target ? ' cb-within-limit' : ''}" aria-label="${h(chart.title + '. ' + legend)}">
    <figcaption><span class="cb-chart-title">${h(chart.title)}</span>
      <div class="cb-small-tools">${briefEvidenceButton(pid,'chart',chart.title)}${briefAsk(pid,'chart',chart.title)}</div></figcaption>
    <div class="cb-chart-body"><strong class="cb-chart-number">${h(number)}</strong><div>
      <div class="cb-meter" style="--cb-share:${Number.isFinite(ratio) ? ratio : 0}%;--cb-limit:${limit}%" aria-hidden="true"><i></i>${duration ? '<b></b>' : ''}</div>
      <div class="cb-chart-labels">${labels}</div>
    </div></div>
  </figure>`;
}

function briefDecision(pid, priority, status, worker = null) {
  const previous = S.decisions[pid];
  const pending = commandWaiting().includes(pid);
  const recorded = pending ? null : previous;
  const when = pending ? (worker ? worker.name + ' needs your decision' : 'Decision needed') :
    status === 'blocked' ? 'Decision after the file test' : status === 'working' ? 'Upcoming decision' : 'Decision record';
  return `<section class="cb-section cb-choice${worker && pending ? ' cb-attention' : ''}" aria-labelledby="cb-choice-heading">
    <div class="cb-label-row"><h3 class="cb-label" id="cb-choice-heading">${h(recorded ? 'Your decision' : when)}</h3>${briefAsk(pid,'decision',priority.decision)}</div>
    <p class="cb-question">${h(recorded?.label || priority.decision)}</p>
    ${worker && pending ? `<p class="cb-worker-advice"><strong>${h(worker.name)} recommends</strong> ${h(priority.recommendation)}</p>` : ''}
    ${pending && previous ? `<p class="cb-recorded-by">Previous choice · ${h(previous.label)}</p>` : ''}
    ${recorded ? `<div class="cb-recorded-by">Recorded by ${h(recorded.author || 'you')}${recorded.at ? ' · ' + h(briefDate(recorded.at,true)) : ''}</div>
      ${worker && recorded.next ? `<p class="cb-worker-advice">${h(recorded.next)}</p>` : ''}
      <div class="cb-options">${briefButton(pid,'revise',pid,'Revise decision','cb-alt')}</div>` :
      `<div class="cb-options" aria-label="Decision options">${priority.options.map(option =>
        briefButton(pid,'decide',option.id,option.label,option.recommended ? 'cb-main' : 'cb-alt')).join('')}</div>`}
  </section>`;
}

function briefRecommendation(pid, priority) {
  return `<section class="cb-section cb-recommend" aria-labelledby="cb-rec-heading">
    <div class="cb-label-row"><h3 id="cb-rec-heading" class="cb-label">Team recommendation</h3><div class="cb-small-tools">${briefMark('finding')}${briefAsk(pid,'recommendation',priority.recommendation)}</div></div>
    <p class="cb-recommendation-text">${h(priority.recommendation)}</p>
    <div class="cb-confidence"><strong>${h(priority.confidence)} confidence</strong><p>${h(priority.confidenceWhy)}</p></div>
  </section>`;
}

function briefSettledRow(pid, claim) {
  const name = C.workers[claim.worker]?.name;
  return `<li class="cb-fact"><span class="cb-fact-check" aria-hidden="true">✓</span><div>
    <p>${h(claim.text)}</p><div class="cb-fact-meta">${name ? `<span>${h(name)}</span>` : ''}
    ${briefEvidenceButton(pid,claim.id,claim.text)}${briefAsk(pid,claim.id,claim.text)}${briefButton(pid,'edit-finding',claim.id,'Edit','cb-minor',null,'Edit finding: ' + claim.text)}</div>
    </div></li>`;
}

function briefOpenRow(pid, item) {
  const name = C.workers[item.worker]?.name;
  const job = item.job;
  const blocked = job?.status === 'blocked';
  let action = briefButton(pid,'assign',item.id,'Assign','cb-assign','plus','Assign ' + (name || 'the team') + ' to ' + item.text);
  if (job && !blocked) {
    action = `<span class="cb-assigned">${ico('check',13)} ${job.status === 'done' ? 'Verification filed' : 'Assigned'}</span>`;
  } else if (blocked) {
    const kind = job.kind || (item.corrected ? 'inspect' : 'test');
    if (job.humanReview) action = '';
    else if (C.levels.indexOf(commandLevel(item.worker,kind)) < 2)
      action = briefButton(pid,'worker-level',item.worker,'Review autonomy','cb-assign','lock');
    else action = briefButton(pid,'assign',item.id,'Retry check','cb-assign',null,'Retry check for ' + item.text);
  }
  return `<li class="cb-open-row"><div class="cb-open-mark" aria-hidden="true"></div><div>
    <div class="cb-open-heading"><strong>${h(item.text)}</strong>${briefAsk(pid,item.id,item.text)}</div>
    ${item.corrected || item.unverified || !(item.logs || []).length ? '<span class="cb-unverified">Unverified: no supporting record</span>' : ''}
    <p>${h(item.resolve || 'Verify this finding against the underlying source record.')}</p>
    ${blocked ? `<p class="cb-blocked-note"><strong>Blocked</strong> · ${h(job.result || 'The check needs review before it can complete.')}</p>` : ''}
    ${item.corrected ? `<div class="cb-result-tools">${briefEvidenceButton(pid,item.id,item.text,true)}${briefButton(pid,'edit-finding',item.id,'Revise wording','cb-minor')}</div>` : ''}
    ${blocked && job.logId ? `<div class="cb-result-tools">${briefEvidenceButton(pid,'record-'+job.logId,'the blocked check',true)}</div>` : ''}
    <div class="cb-open-actions"><span>${h(name || 'Team')}${item.due ? ' · ' + h(briefDate(item.due)) : ''}</span>
    ${action}</div>
    </div></li>`;
}

function briefDetailSummary(title, meta, id) {
  return `<summary><span${id ? ' id="'+h(id)+'"' : ''}>${h(title)}</span><span class="cb-detail-meta">${h(meta)}</span>${ico('arrow',13)}</summary>`;
}

function briefEvidence(pid, logs) {
  return `<details class="cb-detail cb-evidence" data-brief-section="evidence">${briefDetailSummary('Evidence',logs.length+' '+(logs.length===1?'record':'records'))}
    <div class="cb-evidence-list">${logs.map(log => {
      const worker = C.workers[log.worker];
      return `<div class="cb-record"><div>${briefMark(log.directionId?'finding':'source')}<strong>${h(log.source)}</strong><small>${h(worker?.name || 'Team')} · ${h(briefDate(log.at))}</small></div>
        <div class="cb-small-tools">${briefEvidenceButton(pid,'record-'+log.id,log.source)}${briefAsk(pid,'record-'+log.id,log.source)}</div></div>`;
    }).join('') || '<p class="cb-muted">No activity has been recorded for this priority.</p>'}</div></details>`;
}

function briefPriority(pid) {
  const advice = commandAdvice(pid);
  const priority = {...commandPriority(pid), ...advice};
  const state = commandStatus(pid), logs = commandLogs(pid);
  const claims = commandSettled(pid);
  const settled = claims.filter(item => briefTraceable(item, logs));
  const open = [...commandOpen(pid)];
  for (const item of claims.filter(item => !briefTraceable(item, logs))) {
    if (!open.some(other => other.id === item.id)) open.push({...item,unverified:true});
  }
  return `<article class="command-brief cb-priority" data-panel-priority="${h(pid)}" aria-labelledby="cb-panel-title">
    <header class="cb-head"><div class="cb-title-row">${briefState(state)}<button type="button" class="cb-deadline" data-act="ask" data-p="${h(pid)}" data-id="decision" title="Ask about the decision deadline" aria-label="Ask about the decision due ${h(briefDate(priority.deadline,true))}">${ico('calendar',14)}Due ${h(briefDate(priority.deadline))}</button></div>
      <h2 id="cb-panel-title">${h(priority.title)}</h2>
      <div class="cb-what" role="group" aria-label="What this is"><p>${h(priority.what)} ${briefAsk(pid,'what',priority.title)}</p></div>
      <button type="button" class="cb-lens" data-act="lens" data-p="${h(pid)}" data-id="${h(pid)}">${ico('target',15)}<span><strong>Read through</strong> ${priority.lens.map(item => h(item.title)).join(' · ')}</span></button>
    </header>
    ${briefDecision(pid,priority,state)}
    ${briefRecommendation(pid,advice)}
    ${briefChart(pid,commandChart(pid))}
    <details class="cb-detail" data-brief-section="settled">${briefDetailSummary('Settled',settled.length+' verified '+(settled.length===1?'finding':'findings'),'cb-settled')}
      ${settled.length ? `<div class="cb-findings-key">${briefMark('finding')}</div><ul class="cb-facts">${settled.map(item => briefSettledRow(pid,item)).join('')}</ul>` : '<p class="cb-muted">No findings have been verified yet.</p>'}
    </details>
    <details class="cb-detail" data-brief-section="open"${state==='blocked' && open.length ? ' open' : ''}>${briefDetailSummary('Still open',open.length+(open.length===1?' question to resolve':' questions to resolve'),'cb-open')}
      ${open.length ? `<ul class="cb-facts">${open.map(item => briefOpenRow(pid,item)).join('')}</ul>` : '<p class="cb-muted">The team has verified all listed questions.</p>'}
    </details>
    ${briefEvidence(pid,logs)}
    <div class="cb-rules-footer">${briefOperationsLink(workOpsInboxHref(pid),'Open work inbox','files')}${briefButton(pid,'rules',pid,'How this team works','cb-inline','shield')}</div>
  </article>`;
}

function briefWorkerLevels(pid, worker) {
  const tooltip = 'Changes to official records always need human approval.';
  return `<details class="cb-detail cb-autonomy" data-brief-section="autonomy">${briefDetailSummary('Autonomy by action',C.actions.length+' permissions','cb-trust')}
    ${C.actions.map(action => {
      const level = commandLevel(worker.id,action.id);
      const max = action.official ? C.levels.indexOf('Act with approval') : C.levels.length - 1;
      return `<label class="cb-level-row"><span>${h(action.label)} ${action.official ? `<span class="cb-lock" title="${tooltip}" aria-label="${tooltip}" tabindex="0">${ico('lock',14)}</span>` : ''}</span>
        <select aria-label="${h(worker.name + ' autonomy for ' + action.label)}" data-act="level-change" data-p="${h(pid)}" data-worker="${h(worker.id)}" data-kind="${h(action.id)}">
          ${C.levels.map((option,index) => `<option value="${h(option)}"${index>max ? ' disabled' : ''}${option === level ? ' selected' : ''}>${h(option)}</option>`).join('')}
        </select></label>`;
    }).join('')}</details>`;
}

function briefWorkerDirections(pid, directions, workerId) {
  return directions.map(dir => {
    const pending = commandDirectionReviewPending(dir);
    const latest = dir.review;
    const label = pending ? 'Ready for your review' : dir.status === 'blocked' ? 'Blocked assignment' :
      dir.status === 'done' && latest?.choice === 'accept' ? 'Accepted work' : 'Current assignment';
    let unblock = '';
    if (dir.status === 'blocked') {
      const lacksAccess = dir.workers.every(id => C.levels.indexOf(commandLevel(id,'inspect')) < 2);
      unblock = lacksAccess ?
        briefButton(pid,'worker-level',workerId,'Review record access','cb-assign','lock') :
        briefButton(pid,'back-brief',pid,'Review priority evidence','cb-alt','files');
    }
    return `<section class="cb-section cb-assignment${pending?' cb-attention':''}">
      <h3 class="cb-label">${h(label)}</h3><p class="cb-request-goal">${h(dir.goal)}</p>
      ${dir.status === 'blocked' ? `<p class="cb-blocked-note">${h(dir.result)}</p>` : ''}
      ${pending || (dir.status === 'done' && latest) ? `<div class="cd-sheet">${commandDirectionReviewMarkup(dir)}</div>` : ''}
      <div class="cb-worker-links">${unblock}${briefButton(pid,'direction-view',dir.id,pending || dir.status === 'done' ? 'View work packet' : 'View assignment','cb-inline','files')}</div>
    </section>`;
  }).join('');
}

function briefWorker(pid, id) {
  const worker = C.workers[id], priority = commandPriority(pid);
  const logs = commandLogs(pid).filter(log => log.worker === id).sort((a,b) => +new Date(b.at)-+new Date(a.at));
  const newest = logs[0];
  const open = commandOpen(pid);
  const directions = S.directions.filter(dir => dir.priority === pid && dir.workers.includes(id));
  const waiting = workWorkerWaiting(pid,id);
  const status = cmWorkerState(priority,id,open,commandStatus(pid),directions,waiting);
  const ownsDecision = priority.recommendationWorker === id;
  const hasDecision = waiting.some(item => item.type === 'priority') || (ownsDecision && S.decisions[pid]);
  const needsFollowup = ownsDecision && S.decisions[pid] && commandStatus(pid) !== 'done';
  const checks = open.filter(item => item.worker === id || needsFollowup);
  const ready = directions.filter(commandDirectionReviewPending);
  const current = directions.filter(dir => !commandDirectionReviewPending(dir) && dir.status !== 'done');
  const accepted = directions.filter(dir => dir.status === 'done' && dir.review?.choice === 'accept')
    .sort((a,b) => Date.parse(b.review.at) - Date.parse(a.review.at)).slice(0,1);
  const ruleIds = [...new Set(logs.flatMap(log => (log.ruleIds || []).filter(id => !log.ruleChecks?.some(rule => rule.id === id))))];
  const applied = ruleIds.map(ruleId => S.rules.find(rule => rule.id === ruleId)).filter(Boolean);
  return `<article class="command-brief cb-worker" data-panel-worker="${h(worker.id)}" aria-labelledby="cb-worker-title">
    <header class="cb-head"><div class="cb-title-row">${briefButton(pid,'back-brief',pid,priority.title,'cb-inline','layers')}${briefState(status)}</div>
      <div class="cb-worker-heading"><span class="cb-worker-icon">${ico(worker.icon || 'people',24)}</span><div><h2 id="cb-worker-title">${h(worker.name)}</h2><p>${h(worker.role)}</p></div></div>
      ${status === 'done' || status === 'available' ? `<p class="cb-worker-about">${h(worker.about)}</p>` : ''}
    </header>
    ${hasDecision ? briefDecision(pid,{...priority,...commandAdvice(pid)},commandStatus(pid),worker) : ''}
    ${briefWorkerDirections(pid,ready,id)}
    ${checks.length ? `<section class="cb-section"><h3 class="cb-label">${needsFollowup ? 'Follow-up checks' : 'Open verification'}</h3><ul class="cb-facts">${checks.map(item => briefOpenRow(pid,item)).join('')}</ul></section>` : ''}
    ${briefWorkerDirections(pid,current,id)}
    <div class="cb-section cb-worker-links">
      ${briefButton(pid,'ask','worker-'+id,'Ask ' + worker.name,'cb-inline','question')}
      ${briefOperationsLink(workOpsWorkerHref(id),'Worker in Operations','people')}
      ${briefOperationsLink(workOpsInboxHref(pid,id),'Open work inbox','files')}
    </div>
    ${briefWorkerDirections(pid,accepted,id)}
    <section class="cb-section"><div class="cb-label-row"><h3 class="cb-label">Latest contribution</h3>${briefMark('finding')}</div>
      ${newest ? `<h4 class="cb-result-title">${h(newest.result)}</h4><div class="cb-result-tools">${briefEvidenceButton(pid,'record-'+newest.id,newest.source,true)}${briefAsk(pid,'record-'+newest.id,newest.result)}</div>` : '<p class="cb-unverified">Unverified: no supporting record</p>'}
      ${applied.map(rule => `<button type="button" class="cb-rule-citation" data-act="rules" data-p="${h(pid)}" data-id="${h(pid)}">${ico('shield',14)}<span><strong>Applied rule</strong> · ${h(rule.text)}</span></button>`).join('')}
    </section>
    ${briefWorkerLevels(pid,worker)}
    ${briefEvidence(pid,logs)}
  </article>`;
}

function commandPanel() {
  const pid = C.priorities[UI.priority] ? UI.priority : 'freshness';
  return UI.worker && C.workers[UI.worker] ? briefWorker(pid,UI.worker) : briefPriority(pid);
}
