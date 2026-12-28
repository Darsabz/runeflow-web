'use strict';

// The field and the conversation read the same workspace records. A published
// brief, a worker report and a human observation each retain their own origin.
function strategySignal(priority) {
  const direction = executiveDirections(priority.id)[0] || null;
  const project = executiveProjectState(priority, direction);
  const deliverable = projectDeliverable(priority, direction, project);
  const reports = (deliverable?.reports || project?.reports || []).filter(report => report.observation || report.interpretation);
  const filedSources = [...new Set(reports.flatMap(report => report.sourceIds || []))];
  const measurement = projectLatestMeasurement(priority);
  const signal = {
    priorityId: priority.id, direction, project, reports, taskCount: project?.tasks.length || 0,
    measurement, deliverable, tone: 'watch', phase: 'Brief available', headline: priority.decision,
    change: priority.decisionFinding, consequence: priority.story.implication, nextStep: priority.recommendation,
    owner: priority.deliverable.owner, sourceIds: [...new Set([...priority.answers.risk.evidence, ...priority.answers.next.evidence])],
    recordIds: [], basis: 'Industry brief'
  };
  if (direction) {
    const task = project?.next;
    const worker = W(task?.status === 'Peer review' ? task.reviewer : task?.owner);
    const latest = reports.at(-1);
    Object.assign(signal, {
      phase: project?.tasks.length ? 'Team at work' : 'Assignment recorded', tone: 'working',
      headline: latest?.title || (task ? task.title : priority.deliverable.title),
      basis: latest ? 'Filed worker reports' : 'Project assignment',
      change: latest ? executiveProjectFinding(priority, reports) :
        'Leadership asked the team to “' + direction.text + '”',
      owner: worker?.name || priority.deliverable.owner,
      nextStep: task ? (worker?.name ? worker.name + ' · ' : '') + task.title : 'Open the assignment to review the work.',
      sourceIds: filedSources, recordIds: [direction.id]
    });
    if (latest?.limitation) signal.consequence = latest.limitation;
    if (project?.tasks.some(item => item.status === 'Blocked')) {
      const blocked = project.tasks.find(item => item.status === 'Blocked');
      signal.tone = 'blocked';
      signal.phase = 'Work blocked';
      signal.headline = blocked.title;
      signal.change = blocked.blockedReason || 'This assignment is blocked in the project room.';
      signal.consequence = 'The team needs this review before it can finish the assignment.';
      signal.owner = W(blocked.owner)?.name || 'Project lead';
      signal.nextStep = 'Open the project room to resolve the block and resume the review.';
      signal.basis = 'Project room';
    }
    if (deliverable) {
      const recorded = deliverable.choice;
      Object.assign(signal, {
        tone: recorded ? 'recorded' : deliverable.fullEvidence ? 'decision' : 'blocked',
        phase: recorded ? 'Decision recorded' : deliverable.fullEvidence ? 'Decision ready' : 'Evidence needed',
        headline: recorded?.label || deliverable.title,
        change: deliverable.finding,
        consequence: deliverable.recommendation, nextStep: deliverable.nextStep,
        owner: deliverable.owner, basis: reports.length ? 'Filed worker reports' : 'Project room'
      });
    }
    if (direction.status === 'Closed') {
      signal.phase = 'Review closed';
      signal.tone = 'recorded';
      if (!deliverable?.choice) signal.nextStep = 'Review the recorded outcome before commissioning further work.';
    }
    const update = direction.updates?.[0];
    if (update?.text && update.at >= Math.max(reports.at(-1)?.at || 0, direction.leadershipDecision?.at || 0)) {
      signal.change = update.text;
      signal.basis = 'Leadership update';
    }
  }
  if (measurement) {
    const {value, day} = measurement.measurement;
    signal.metricSummary = projectMeasurementText(priority, value) + ' on ' + executiveSnapshotDate(day) + '. ' + projectTargetGap(priority,value) + '.';
    // A dated observation can supersede the published metric independently of
    // whether the review is still working or the business decision is recorded.
    signal.consequence = 'Latest reported outcome · ' + signal.metricSummary;
    signal.recordIds = [...new Set([...signal.recordIds,measurement.recordId])];
  }
  return signal;
}

function strategyWords(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const STRATEGY_PRIORITY_TERMS = {
  streaming: /\b(stream(?:s|ing)?|live (?:event|final)|rehearsal plan|viewers?|playback)\b/,
  freshness: /\b(credit|lenders?|borrowers?|freshness)\b/,
  payments: /\b(payments|payment continuity|transaction banking|bank(?:ing)?|outbound|standby site|recovery clock)\b/
};

function strategyPortfolio(priorities,query) {
  const signals = priorities.map(strategySignal);
  const rank = {blocked: 0, decision: 1, working: 2, recorded: 3, watch: 4};
  signals.sort((a,b) => rank[a.tone] - rank[b.tone]);
  if (/\b(shared|overlap\w*|spread thin|stretched|same worker\w*|who is working across|capacity of (?:the |our )?team)\b/.test(query)) {
    const assignments = new Map();
    for (const signal of signals) {
      const working = new Set((signal.project?.tasks || []).filter(task => task.status !== 'Done')
        .flatMap(task => [task.owner,task.reviewer]).filter(Boolean));
      for (const id of working) {
        if (!assignments.has(id)) assignments.set(id,[]);
        assignments.get(id).push(signal);
      }
    }
    const overlaps = [...assignments].filter(([,entries]) => entries.length > 1);
    const lines = overlaps.map(([id,entries]) => (W(id)?.name || id) + ' is assigned to unfinished reviews in ' +
      entries.map(item => executivePriority(item.priorityId).shortName).join(' and ') + '.');
    return {title:'Workers shared across active reviews',kind:'portfolio',priorityId:null,
      answer: lines.length ? lines.join('\n') : 'No worker is assigned to unfinished reviews in more than one of these priorities.',
      recordIds: [...new Set(overlaps.flatMap(([,entries]) => entries.map(item => item.direction.id)))],
      noteIds:[],reportIds:[],sourceIds:[]};
  }
  const lines = signals.map(signal => {
    const item = EXEC_PRIORITIES.find(p => p.id === signal.priorityId);
    const detail = signal.measurement ? signal.metricSummary : signal.tone === 'blocked' ? signal.change :
      signal.tone === 'decision' ? signal.deliverable.recommendation : signal.tone === 'working' ? signal.nextStep :
      signal.tone === 'recorded' ? signal.direction.leadershipDecision?.label || signal.change : item.decisionFinding;
    return item.shortName + ' — ' + signal.phase + '. ' + detail;
  });
  return {
    title: 'Across priorities', answer: lines.join('\n\n'), kind: 'portfolio', priorityId: null,
    sourceIds: signals.flatMap(signal => signal.tone === 'watch' && !signal.measurement ? signal.sourceIds.slice(0,2) : []),
    reportIds: signals.flatMap(signal => signal.reports.at(-1)?.id ? [signal.reports.at(-1).id] : []),
    recordIds: [...new Set(signals.flatMap(signal => signal.measurement ? [signal.measurement.recordId] : signal.recordIds))], noteIds: []
  };
}

function strategyTerms(query) {
  const skip = new Set('what whats show can you please would could the this that from with into where which when will does tell your about have has more much team project than work details know explain help they should behind their here there then need just want give data information latest record evidence were are our for how why and all the'.split(' '));
  return [...new Set(query.split(' ').filter(word => word.length > 2 && !skip.has(word)).map(word => word.replace(/s$/, '')))];
}

// Match a named record or a specific business subject only. Generic questions
// use the curated lenses below; an unsupported request must stay unresolved.
function strategyFindSource(priority, terms) {
  const scored = priority.evidence.map(source => {
    const name = strategyTerms(strategyWords(source.title + ' ' + source.kind));
    const body = strategyTerms(strategyWords(source.finding));
    const score = terms.reduce((value, term) => value + (name.includes(term) ? 3 : body.includes(term) ? 1 : 0), 0);
    return {source, score};
  }).sort((a,b) => b.score - a.score);
  return scored[0]?.score >= 3 && scored[0].score > (scored[1]?.score || 0) ? scored[0].source : null;
}

function strategyMatchingNote(notes,terms) {
  let best = null, bestScore = 1;
  for (const note of notes) {
    const words = strategyTerms(strategyWords(note.text));
    const score = terms.filter(term => words.includes(term)).length;
    if (score > bestScore) { best = note; bestScore = score; }
  }
  return best;
}

function strategyWorkerLens(query,worker,role,source) {
  let subject = ' ' + query + ' ';
  for (const name of [worker.name,worker.role,worker.team,role?.name].filter(Boolean)) {
    subject = subject.replace(' ' + strategyWords(name) + ' ',' you ');
  }
  // Remove ordinary question framing, then match the scope of the question.
  // “What did Orion find?” becomes “find”; “Orion, give me the weather report” stays “weather report”.
  const topic = subject.trim().replace(/\byou s\b/g,'your')
    .replace(/^(?:(?:hey|please|can|could|you|your|give|tell|show|me|my|us|what|s|are|is|the|did|do|have|has|how|who|which|should|would|a|an|we|i|why)\s+)+/,'')
    .replace(/ (?:here|now|today|please|so far|on this|in this project|in this review|for this priority|for us|for the business)$/,'');
  if (/^(?:still (?:need to |to )?verify|need to verify|left to (?:check|verify)|needs? (?:checking|verification)|unverified|missing|uncertain|risks?|limitations?|block(?:ing|ed|ers?)|stuck)(?: (?:anything|you|the team|the review))?$/.test(topic)) return 'limitation';
  if (/^(?:next(?: (?:step|steps|action))?|recommend(?:ation|ations)?|do next)$/.test(topic)) return 'nextStep';
  if (/^(?:evidence|sources?|records?|know(?: (?:that|this))?|(?:check|verify)(?: (?:that|this))?|review method|method)(?: (?:did you use|supports? (?:this|that)))?$/.test(topic)) return 'method';
  if (/^(?:matter|meaning|impact|implications?|(?:that|this|it) mean|does (?:that|this|it) mean)$/.test(topic)) return 'interpretation';
  if (/^(?:find(?: out)?|found|learn|discover|uncover|findings?|reports?|assignment|working(?: on)?|work(?: on)?|status|changed|done|doing|progress|updates?|role|you|about you|happened|catch me up|brief me|takeaways?)$/.test(topic)) return 'observation';
  return source ? 'observation' : '';
}

function strategyInterpret(priority, text, workerId) {
  const query = strategyWords(text);
  const outsideProjects = /\b(outside (?:of )?(?:(?:these|the|our|my) )?(?:projects?|briefs?|priorities)|rest of (?:the |our )?workforce|workforce operations|operations (?:outside|beyond) (?:the |our )?briefs)\b/.test(query);
  const businessWide = /\b(across (?:the |our )?(?:business|workforce)|whole (?:business|company|workforce)|company wide|business wide)\b/.test(query);
  if (outsideProjects && typeof strategyOpsAnswer === 'function') return strategyOpsAnswer(workerId);
  const mentioned = EXEC_PRIORITIES.filter(item => STRATEGY_PRIORITY_TERMS[item.id]?.test(query));
  const portfolio = /\b(across (?:the |our )?(?:priorities|projects|teams|rooms)|portfolio|all (?:the |our |three )?(?:priorities|projects|teams|rooms)|as a whole|big picture|where (?:should|do) (?:i|we) focus|which (?:priority|project|team) needs)\b/.test(query);
  if (businessWide || portfolio || (mentioned.length > 1 && /\b(compare|versus|vs|both|across|and)\b/.test(query))) {
    const result = strategyPortfolio(mentioned.length > 1 ? mentioned : EXEC_PRIORITIES,query);
    if (businessWide && typeof strategyOpsAnswer === 'function') {
      const operations = strategyOpsAnswer();
      result.title = 'Across the business';
      result.answer += '\n\n' + operations.title + ' — ' + operations.answer;
      result.opsLinks = operations.opsLinks;
    }
    return result;
  }
  const focus = mentioned.length === 1 ? mentioned[0] : priority;
  const s = strategySignal(focus);
  function answer(kind,title,body,refs = {}) {
    return {priorityId:focus.id,kind,title,answer:body,sourceIds:[],reportIds:[],recordIds:[],noteIds:[],...refs};
  }
  const currentRefs = {
    sourceIds: s.sourceIds, reportIds: s.reports.map(r => r.id), recordIds: s.recordIds
  };
  const explicitWorker = workerId && W(workerId);
  const named = state.workers.find(worker => [worker.name, worker.role, worker.team]
    .some(label => label && (' ' + query + ' ').includes(' ' + strategyWords(label) + ' ')));
  const team = focus.teams.find(item => (' ' + query + ' ').includes(' ' + strategyWords(item.name) + ' '));
  const worker = explicitWorker || named || (team && W(team.worker));
  const notes = typeof strategyNotes === 'function' ? strategyNotes(focus.id) : [];
  const eligibleNotes = worker ? notes.filter(note => !note.to || note.to === worker.id) : notes;
  const terms = strategyTerms(query);
  if (/^(?:(?:please|can you|could you|i want you to) )*(?:send|email|release|deploy|publish|approve|purchase|buy|transfer|cancel|stop|pause|rerun|run|schedule|assign)\b/.test(query)) {
    return answer('unmatched','A direction needs your review','No work was assigned from this question. Use Share context to give the team your direction and review the assignment before starting work.');
  }

  const relatedNote = strategyMatchingNote(eligibleNotes, terms);
  if (/\b(context|notes?|guidance|constraints?|instructions?|did (?:i|we) (?:say|share|tell)|(?:i|we) shared)\b/.test(query) && !/\b(evidence|reviewed|findings?)\b/.test(query)) {
    const note = relatedNote || eligibleNotes.find(item => !worker || item.to === worker.id) || eligibleNotes[0];
    if (note) return answer('context','Context shared with the team',note.text,{noteIds:[note.id],workerId:note.to || undefined});
    return s.direction ? answer('assignment','Leadership’s assignment',s.direction.text,{recordIds:[s.direction.id]}) :
      answer('context','Project context','No human context has been shared for this priority yet. The published brief asks the team to ' + focus.projectMandate.charAt(0).toLowerCase() + focus.projectMandate.slice(1));
  }
  if (worker) {
    const report = s.reports.find(item => item.owner === worker.id);
    const task = s.project?.tasks.find(item => item.owner === worker.id);
    const role = focus.teams.find(item => item.worker === worker.id);
    const refs = {workerId:worker.id,recordIds:s.recordIds};
    const names = strategyTerms(strategyWords([worker.name, worker.role, worker.team, role?.name].filter(Boolean).join(' ')));
    const matched = strategyFindSource(focus,terms.filter(term => !names.includes(term)));
    const relevantSource = matched && (matched.worker === worker.id || report?.sourceIds?.includes(matched.id)) ? matched : null;
    const lens = strategyWorkerLens(query,worker,role,relevantSource);
    if (!lens) return answer('unmatched','More context needed','I could not connect that question to ' + worker.name + '’s work on this priority. Ask what the worker found, what still needs checking, or which step comes next.',{workerId:worker.id});
    if (report) return answer('worker',worker.name + '’s filed report',report[lens] || report.observation || report.interpretation,
      {...refs,sourceIds:report.sourceIds,reportIds:[report.id]});
    if (task) return answer('worker',worker.name + '’s assignment',task.status + ' · ' + task.title + '. ' +
      (task.blockedReason || 'There is no filed finding from this worker in the current review.'), refs);
    const briefSource = relevantSource || focus.evidence.find(item => item.id === role?.evidence);
    const briefAnswer = lens === 'limitation' ? briefSource?.limitation : lens === 'nextStep' ? briefSource?.nextStep : null;
    if (role) return answer('worker',worker.name + '’s contribution in the brief',(briefAnswer || role.contribution) +
      ' ' + (s.direction ? 'This worker has no assigned task in the current review.' : 'No project has been commissioned for this brief.'),
      {workerId:worker.id,sourceIds:[role.evidence]});
    return answer('worker',worker.name + ' · ' + worker.role,'This worker has no assigned review or filed finding for ' + focus.shortName + '.', refs);
  }
  if (/\b(since (?:yesterday|last week|i (?:left|last)|my last (?:visit|login))|today|yesterday)\b/.test(query) && /\b(chang\w*|happen\w*|since|new)\b/.test(query)) {
    return answer('latest','Latest available update','This brief has no saved comparison for that interval. ' + s.basis + ' · ' + s.change, currentRefs);
  }
  if (/\b(kpi|metric|performance|measured|measurement|target|on track|progress toward|how (?:far|close)|how (?:many|much) (?:streams|time|updates)|measurable outcome)\b/.test(query) && !/\b(outcome update|who)\b/.test(query)) {
    const update = s.measurement;
    if (update) return answer('metric',focus.metric,s.metricSummary + ' Reported source · ' + update.measurement.source, {recordIds:[update.recordId]});
    return answer('metric',focus.metric,projectMeasurementText(focus,focus.value) + ' on ' + executiveSnapshotDate(focus.asOf) +
      ' against a target of ' + projectMeasurementText(focus,focus.target) + '. ' + projectTargetGap(focus,focus.value) + '.',
      {sourceIds:[focus.evidence[0].id]});
  }
  if (/\b(who|people|roster|specialists?|which workers?|which teams?)\b/.test(query) && !/\b(who (?:owns|decides|signs|approves)|accountable)\b/.test(query)) {
    const currentTask = s.project?.next;
    const workers = s.direction?.teams || focus.teams.map(item => item.worker);
    const byline = workers.map(id => W(id)?.name || id).join(', ');
    const nextWorker = W(currentTask?.status === 'Peer review' ? currentTask.reviewer : currentTask?.owner);
    const body = !s.direction ? byline + ' contributed to the industry brief. There is no active project assignment.' :
      byline + ' received this assignment. ' + (currentTask ? (nextWorker?.name || 'The team') + ' · ' + currentTask.title + ' (' + currentTask.status.toLowerCase() + ').' :
      s.reports.length + ' worker ' + (s.reports.length === 1 ? 'report is' : 'reports are') + ' on file.');
    return answer('team',s.direction ? 'Assigned digital workers' : 'Workers behind the brief',body, currentRefs);
  }
  if (/\b(block\w*|stuck|waiting|risk\w*|unknown|uncertain\w*|confiden\w*|missing|limitation\w*|unverified|still (?:need to |to )?verify|left to (?:check|verify)|gap)\b/.test(query)) {
    if (s.tone === 'blocked') return answer('blocker',s.phase,s.change + ' ' + s.nextStep,currentRefs);
    const prefix = /\b(block\w*|stuck|waiting)\b/.test(query) ?
      (s.project ? 'No assigned review is currently marked blocked. ' : 'No review is running for this brief. ') : '';
    if (s.reports.length) {
      const last = s.reports.at(-1);
      return answer('risk','What remains to verify',prefix + (last.limitation || last.nextStep),{reportIds:[last.id],sourceIds:last.sourceIds});
    }
    return answer('risk','Risk in the published brief',prefix + focus.answers.risk.text,{sourceIds:focus.answers.risk.evidence});
  }
  if (/\b(next|recommend\w*|decid\w*|decision|should (?:we|i)|who (?:owns|signs|approves)|owner|accountable|need(?:s)? (?:me|my|a decision)|direction|sign off|attention)\b/.test(query)) {
    const body = s.deliverable?.choice ? 'Recorded choice · ' + s.deliverable.choice.label + '. ' + s.owner + ' · ' + s.nextStep :
      s.deliverable ? s.deliverable.recommendation + ' ' + s.owner + ' · ' + s.nextStep :
      s.direction ? s.phase + '. ' + s.nextStep : focus.decision + ' ' + focus.recommendation + ' Decision owner · ' + s.owner + '.';
    return answer('next',s.deliverable?.decisionLabel || 'What happens next',body,currentRefs);
  }
  const matchedSource = strategyFindSource(focus,terms);
  if (/\b(evidence|sources?|proof|records?|verify|show your work|based on|how do (?:you|we) know)\b/.test(query) || matchedSource) {
    if (matchedSource) {
      const linked = s.reports.filter(r => r.sourceIds?.[0] === matchedSource.id);
      return answer('evidence',matchedSource.title,matchedSource.finding + ' ' + matchedSource.limitation,
        {sourceIds:[matchedSource.id],reportIds:linked.map(r => r.id)});
    }
    const sources = focus.evidence.filter(item => s.sourceIds.includes(item.id));
    if (!sources.length) return answer('evidence','Evidence for this assignment','No reviewed source has been filed for this assignment yet.',{recordIds:s.recordIds});
    return answer('evidence',s.reports.length ? 'Records cited by the team' : 'Records behind the brief',sources.map(item => item.title).join(' · '),currentRefs);
  }
  if (/\b(change\w*|happen\w*|update\w*|summar\w*|status|overview|progress|finding\w*|what (?:did|have) (?:you|they|we) (?:find|found|learn)|matter\w*|stand|impact|outcome|result|deliverable|accomplish\w*|at stake|affect customers|situat\w*|what s new|what are (?:you|we|they) (?:doing|working)|brief me|catch me up|why (?:is (?:that|this) important|is that|so)|plain (?:english|language))\b/.test(query) || query === 'why' || mentioned.length === 1 && query.split(' ').length <= 3) {
    const refs = s.project && !s.reports.length && !s.measurement && s.tone === 'working' ?
      {...currentRefs,sourceIds:focus.answers.risk.evidence} : currentRefs;
    return answer('summary',s.phase,s.basis + ' · ' + s.change + ' ' + s.consequence,refs);
  }
  if (relatedNote) return answer('context','Related context shared with the team',relatedNote.text,{noteIds:[relatedNote.id]});
  return answer('unmatched','More context needed','I could not connect that question to a finding in this workspace. Ask about a named worker, a change, a source, or the decision that needs your attention.');
}
