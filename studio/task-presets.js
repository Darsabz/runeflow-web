/* Task starters are derived from the worker's currently assigned specialists. */
const TASK_STARTERS={
 query:[
  ['Analyze slow queries','Find expensive queries and explain likely bottlenecks.','Rank affected queries, cite execution-plan evidence, and propose tuning options without executing changes.','Database names, slow-query samples, time range, and latency targets.'],
  ['Prepare an index recommendation','Assess an index change before it reaches production.','State the query pattern, expected benefit, write/storage tradeoffs, validation steps, and rollback plan.','Table names, representative queries, current indexes, and workload constraints.']],
 backup:[
  ['Audit backup readiness','Review backup coverage and highlight recovery gaps.','List the databases reviewed, latest backup evidence, retention gaps, and owners for follow-up.','Databases, backup window, retention policy, and recovery objectives.'],
  ['Prepare a restore-test checklist','Plan a controlled recovery exercise.','Provide prerequisites, ordered test steps, recovery targets, and pass/fail criteria; do not initiate a restore.','Target database, isolated test environment, RPO/RTO, and maintenance window.']],
 quality:[
  ['Check data freshness','Identify stale datasets and delayed pipelines.','Compare observed freshness with expected SLAs, list affected consumers, and propose owner handoffs.','Datasets, pipeline names, expected refresh cadence, and reporting window.'],
  ['Investigate a data-quality anomaly','Explain unexpected changes in an important dataset.','Document reproducible checks, affected records, confidence, and unresolved assumptions.','Dataset or table, anomalous fields, sample records, and expected behavior.']],
 threat:[
  ['Investigate correlated security alerts','Connect related events into a focused investigation.','Include evidence references, suspected scope, confidence, and escalation recommendations.','Alert IDs, affected assets, indicators, and investigation window.'],
  ['Build an incident timeline','Reconstruct a security incident from observed events.','Order dated observations, separate evidence from hypotheses, and identify missing telemetry.','Incident ID, log sources, relevant identities, and start/end times.']],
 triage:[
  ['Prioritize the alert queue','Group duplicate alerts and identify urgent follow-ups.','Provide severity rationale, impacted services, proposed owners, and evidence for escalation.','Queue or alert IDs, severity rules, affected services, and business impact.'],
  ['Prepare an incident handoff','Give the next responder a clear starting point.','Summarize known impact, evidence, actions already taken, open questions, and next owner.','Incident ID, current findings, prior actions, and escalation contact.']],
 compliance:[
  ['Review a proposed change against policy','Check an action before it is approved.','Map the proposal to supplied policy requirements and list exceptions, evidence gaps, and review owners.','Proposed change, policy references, environment, and approval requirements.'],
  ['Prepare an audit evidence checklist','Organize evidence needed for a control review.','List each control, available source, missing evidence, and accountable owner.','Control framework, audit scope, evidence period, and existing documents.']],
 copy:[
  ['Draft a campaign brief','Turn an audience and objective into a clear campaign.','Include audience, message, channels, deliverables, and measurable goals; flag unsupported claims.','Product, audience, campaign objective, voice, and approved references.'],
  ['Write campaign email drafts','Prepare audience-specific email copy for review.','Provide subject lines, body variants, CTA, and claims that require validation.','Audience segment, offer, brand guidelines, tone, and desired CTA.']],
 creative:[
  ['Prepare a creative production brief','Translate campaign needs into design requirements.','Specify formats, dimensions, asset references, review milestones, and acceptance criteria.','Campaign, channels, required formats, approved assets, and deadline.'],
  ['Audit campaign asset readiness','Check whether the creative package is ready.','Inventory supplied assets, identify missing versions, and list owners and review status.','Asset folder, campaign requirements, brand rules, and approvers.']],
 growth:[
  ['Analyze campaign performance','Explain which campaign results need attention.','Compare the reporting period with its baseline, show metric definitions, and separate findings from hypotheses.','Campaign IDs, date range, goals, attribution assumptions, and comparison period.'],
  ['Review funnel conversion gaps','Locate the largest drop-offs in a customer journey.','Show stage-level conversion, data limitations, and prioritized experiments with success metrics.','Funnel stages, audience segment, reporting period, and conversion targets.']],
 infra:[
  ['Prepare an infrastructure change plan','Make a proposed change reviewable and reversible.','Include scope, dependencies, expected impact, validation, rollback, and required approvals.','Target resources, desired change, environment, maintenance window, and constraints.'],
  ['Review capacity headroom','Assess whether infrastructure can support expected demand.','Compare observed utilization with supplied thresholds and propose options with assumptions.','Cluster or service, demand forecast, utilization window, and capacity targets.']],
 health:[
  ['Review service health','Summarize operational signals and emerging risks.','Include dated metrics, deviations from baseline, affected services, and recommended owners.','Services, dashboards, time range, known incidents, and health thresholds.'],
  ['Investigate a telemetry anomaly','Explain an unusual service-health signal.','Correlate related metrics, list plausible causes with confidence, and propose investigation steps.','Metric or alert, affected service, baseline, recent changes, and time window.']],
 research:[
  ['Prepare an account brief','Organize approved customer context for the team.','Cover business priorities, known stakeholders, technical context, sources, and information gaps.','Account name, CRM records, recent discussions, and meeting objective.'],
  ['Map customer priorities and stakeholders','Connect a customer initiative to its decision process.','Cite supplied stakeholder roles, priorities, open questions, and suggested discovery topics.','Account, initiative, known contacts, meeting notes, and approved documents.']],
 present:[
  ['Prepare a customer meeting package','Create a focused agenda and technical discussion plan.','Provide an agenda, source-backed talking points, discovery questions, and next-step options.','Account, attendees, meeting objective, duration, and approved source material.'],
  ['Draft a technical presentation outline','Shape source material into a clear presentation.','Provide slide titles, key points, evidence references, and a closing call to action.','Audience, technical topic, desired outcome, slide count, and reference documents.']],
 support:[
  ['Triage the support queue','Identify urgent requests and appropriate handoffs.','Group requests, state priority rationale, link relevant knowledge, and flag unknowns.','Queue, ticket IDs, SLA rules, customer context, and reporting window.'],
  ['Draft a customer response','Prepare a grounded answer for a support request.','Use approved knowledge, address the request directly, and flag anything requiring specialist review.','Ticket, customer question, troubleshooting history, and approved knowledge articles.']],
 followup:[
  ['Review outstanding commitments','Find actions that need an owner or follow-up.','Extract explicit commitments, owners, stated due dates, and missing information without inventing deadlines.','Meeting notes, account or project, task sources, and reporting period.'],
  ['Draft a follow-up package','Turn a discussion into clear next steps.','Provide a summary, owner/action table, open questions, and a message draft for review.','Meeting notes, recipients, commitments, tone, and desired next step.']],
 code:[
  ['Review a code change','Identify actionable risks in a proposed change.','Reference affected files, explain findings, prioritize severity, and suggest validation.','Pull request or diff, repository, intended behavior, and test results.'],
  ['Assess release readiness','Summarize change risk before deployment.','Include changed components, test evidence, dependencies, unresolved issues, and rollback readiness.','Release version, changes, test evidence, target environment, and rollout plan.']],
 'azure-network':[
  ['Inspect VPN gateway connectivity','Investigate connection health and packet-loss signals.','Correlate gateway metrics, connection status, and routes; provide dated findings and an escalation plan.','Subscription, gateway or connection, affected sites, time range, and symptoms.'],
  ['Audit network security group rules','Identify broad or inconsistent network access rules.','List affected NSGs and rules, business justification gaps, and proposed changes for review.','Subscription, resource groups, NSGs, permitted traffic, and exception policy.'],
  ['Review Azure network routing','Check route consistency across a hub-and-spoke network.','Map relevant routes, flag unexpected next hops, and prepare validation and rollback steps.','VNets, subnets, route tables, connectivity requirements, and recent changes.']],
 'azure-ops':[
  ['Review Azure resource health','Identify unhealthy resources and capacity concerns.','List resources reviewed, dated health signals, affected workloads, and investigation owners.','Subscriptions, resource groups, reporting window, and service priorities.'],
  ['Check AKS workload readiness','Assess cluster and workload health before a change.','Summarize node/pod health, capacity, dependencies, and maintenance prerequisites.','AKS cluster, namespaces, workload, planned change, and maintenance window.']],
 endpoint:[
  ['Audit Intune device compliance','Find noncompliant devices and policy exceptions.','Group findings by policy and severity, identify owners, and propose staged remediation for review.','Device groups, policies, compliance window, exclusions, and escalation owners.'],
  ['Review endpoint patch coverage','Identify devices that need patch follow-up.','Show coverage, exposure, excluded devices, and a prioritized rollout checklist.','Device group, patch baseline, deployment rings, and permitted maintenance windows.']],
 identity:[
  ['Investigate Entra sign-in anomalies','Review unusual authentication activity.','Provide dated observations, affected identities, confidence, and owner validation before access changes.','Tenant, identity or sign-in IDs, investigation window, and known exceptions.'],
  ['Review privileged group membership','Identify stale or unexpected elevated access.','List memberships and evidence, confirm owner gaps, and prepare an access-review recommendation.','Directory, privileged groups, owner list, policy, and review period.']],
 'aws-ops':[
  ['Investigate CloudWatch alarms','Correlate AWS alarms and prepare a service handoff.','Include affected resources, dated metrics, recent changes, and a prioritized investigation plan.','AWS account, region, alarm IDs, services, and time window.'],
  ['Audit RDS backup readiness','Review database backup and recovery coverage.','List backup evidence, retention gaps, restore-test needs, and follow-up owners.','AWS account, region, RDS instances, retention policy, and recovery objectives.']],
 finops:[
  ['Analyze cloud spend variance','Explain what changed in cloud costs.','Break down variance by owner or service, state assumptions, and distinguish actual spend from estimates.','Accounts or subscriptions, date range, baseline, cost centers, and known changes.'],
  ['Find idle compute candidates','Prepare a review list of potentially unused resources.','Provide usage evidence, owner validation needs, estimated opportunity, and operational risks; do not stop resources.','Cloud accounts, resource groups, idle thresholds, exclusions, and reporting period.']],
 'cloud-sre':[
  ['Review service reliability objectives','Compare service signals with reliability targets.','Include SLI definitions, SLO performance, error-budget assumptions, and recommended follow-ups.','Services, SLOs, dashboards, reporting window, and incident history.'],
  ['Prepare a cross-cloud incident timeline','Correlate related events across cloud environments.','Create a dated timeline, separate observations from causes, and identify missing evidence and owners.','Incident, affected clouds/services, log references, and time boundaries.']],
 'service-desk':[
  ['Triage ServiceNow requests','Organize incoming requests into actionable handoffs.','Classify requests, show priority rationale, identify specialist owners, and list missing context.','Assignment group, ticket IDs, SLA rules, and relevant device or user context.'],
  ['Match requests to runbooks','Find approved operating guidance for common requests.','Link each request to relevant guidance, explain fit, and flag requests without supported procedures.','Requests, approved runbook sources, service scope, and policy exceptions.']]
};
let taskComposer={id:'',worker:'',preset:null,extras:{}};
function workerTaskPresets(w){
 if(!w)return [];
 const result=[];
 for(const id of w.agents){const a=A(id);if(!a)continue;
  const rows=TASK_STARTERS[id]||[[`Work with ${a.name}`,a.desc||'Complete a scoped specialist assignment.',a.instructions||'Provide evidence, assumptions, and an accountable handoff.','Target resources, objective, source material, constraints, and desired output.']];
  rows.forEach(([title,summary,criteria,contextHint],i)=>result.push({id:id+':'+i,title,summary,brief:summary+' Work within the assigned operating scope and use approved sources.',criteria,contextHint,agents:[id],agentNames:[a.name],icon:a.icon||w.icon,tools:w.tools.filter(t=>(a.tools||[]).includes(t)),minutes:20}));
 }
 if(!result.length)result.push({id:'worker:'+w.id,title:w.task||'Review assigned responsibilities',summary:w.mission||'Complete a task within this worker’s role.',brief:w.mission||'Review the assigned scope and prepare an accountable handoff.',criteria:'Include source evidence, unresolved assumptions, and a recommended next owner.',contextHint:'Objective, relevant resources, reference material, and constraints.',agents:[],agentNames:[],tools:[],icon:w.icon,minutes:15});
 return result;
}
function taskPicker(worker,all=false){
 const available=state.workers.filter(w=>w.status!=='Retired'),w=W(worker)||available[0];if(!w){toast('Create a worker before assigning work.');return;}
 taskComposer.worker=w.id;modalContext={kind:'task-picker',worker:w.id};const presets=workerTaskPresets(w),shown=all?presets:presets.slice(0,6);
 modal('What should '+esc(w.name)+' work on?',`<div class="task-picker-worker">${wi(w)}<div class="grow">${selectField('Digital worker','op-preset-worker',available.map(w=>[w.id,w.name+' · '+w.role]),w.id)}</div></div><div class="task-picker-intro"><h3>Suggested tasks</h3><p>Built around this worker’s assigned specialist agents. Choose a starting point, then add your context.</p></div><div class="task-preset-grid">${shown.map(p=>`<button class="task-preset-card" data-action="op-pick-preset" data-id="${esc(p.id)}"><span class="task-preset-icon">${icon(p.icon,20)}</span><strong>${esc(p.title)}</strong><span class="task-preset-description">${esc(p.summary)}</span><span class="task-preset-source">${esc(p.agentNames.join(' + ')||w.role)}</span></button>`).join('')}</div>${presets.length>6&&!all?button('Show all '+presets.length+' tasks','op-more-presets','quiet',w.id):''}<div class="task-custom-row"><div><strong>Something else in mind?</strong><p>Write your own assignment for this worker.</p></div>${button('Write a custom task','op-custom-assignment','secondary',w.id,'pen')}</div>`,true);
 $('#op-preset-worker').onchange=e=>{taskComposer.preset=null;taskPicker(e.target.value)};
}
function openAssignment(id='',worker=''){
 const t=taskById(id);taskComposer={id,worker:t?.worker||worker,preset:t?.taskTemplate||null,extras:{}};
 if(t)assignmentDetailsForm(id,t.worker,t.taskTemplate||null);else taskPicker(worker);
}
function captureTaskExtras(){return {context:val('op-context'),schedule:readAssignmentSchedule(),priority:val('op-priority'),external:val('op-external')==='yes'};}
function presetAction(action,id){
 if(action==='op-pick-preset'){const p=workerTaskPresets(W(taskComposer.worker)).find(p=>p.id===id);if(p){taskComposer.changed=true;taskComposer.preset=p;assignmentDetailsForm(taskComposer.id,taskComposer.worker,p);}return true;}
 if(action==='op-custom-assignment'){taskComposer.changed=true;taskComposer.preset=null;assignmentDetailsForm(taskComposer.id,id,null,true);return true;}
 if(action==='op-more-presets'){taskPicker(id,true);return true;}
 if(action==='op-change-task'){taskComposer.extras=captureTaskExtras();taskPicker(val('op-worker'));return true;}
 return false;
}
function taskPresetSummary(w,p){return `<div class="task-selected"><div class="task-selected-main">${wi(w)}<div class="grow"><span class="eyebrow">${esc(w.name)} · ${esc(w.role)}</span><h3>${esc(p?.title||'Custom assignment')}</h3><p>${esc(p?.summary||'Define the outcome you want this worker to deliver.')}</p></div></div>${p?`<div class="task-selected-agents">${icon('layers',15)} ${esc(p.agentNames?.join(' + ')||'Worker responsibilities')}${(p.tools||[]).map(id=>logo(id)).join('')}</div>`:''}${button('Choose a different task','op-change-task','quiet','','back')}</div>`;}
function taskContextDetails(t){return `${t.taskTemplate?`<p class="muted small">Task playbook: ${esc(t.taskTemplate.title)} · ${esc(t.taskTemplate.agentNames?.join(' + ')||'Worker responsibilities')}</p>`:''}${t.context?`<h3>Additional context</h3><p class="task-context-copy">${esc(t.context)}</p>`:''}`;}
