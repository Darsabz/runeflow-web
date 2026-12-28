// These editorial scenarios use fixed, illustrative source records. The measurement
// period of a source can precede the briefing date (for example, a closed bill).
const ARCHIVED_EXEC_PRIORITIES = [
  {
    id: 'growth',
    shortName: 'Customer growth',
    goalDate: '2026-11-30',
    title: 'Grow trials with the current budget',
    metric: 'Customer trials',
    value: 1840,
    target: 2000,
    unit: 'trials',
    unitSingular: 'trial',
    sourceHint: 'Trial account register and reporting period',
    unitFormat: 'count',
    targetDirection: 'higher',
    baseline: 68,
    series: [68, 285, 570, 904, 1258, 1571, 1840],
    labels: ['Nov 1', 'Nov 4', 'Nov 8', 'Nov 12', 'Nov 16', 'Nov 20', 'Nov 24'],
    period: 'Nov 1–24, 2026',
    asOf: '2026-11-24',
    goalLabel: 'November target',
    outcomeLabel: 'Month to date',
    status: '160 trials to target',
    headline: 'Trial sign-ups are slowing at peak hours',
    summary: 'Campaign traffic grew 18% on the same weekly spend. More visitors abandoned registration at peak hours, when the form also took longer to load.',
    decision: 'Where should the next week of growth effort go?',
    recommendation: 'Hold campaign spend flat for a week and test a faster registration flow. Compare conversion at the same hours before buying more traffic.',
    prospect: '160 more trials would meet the monthly goal. The effect of a faster sign-up flow is still unknown.',
    question: 'Where are we losing potential customers?',
    teams: [
      { name: 'Marketing', worker: 'w-marketing', contribution: 'Paid visits rose 18% while weekly spend held at $4,200.', evidence: 'growth-funnel' },
      { name: 'Infrastructure', worker: 'w-infra', contribution: 'The registration page slowed during the same evening hours.', evidence: 'growth-latency' },
      { name: 'Database', worker: 'w-dba', contribution: 'A repeat lookup accounts for 48% of database time in slow requests.', evidence: 'growth-query' },
      { name: 'Security', worker: 'w-security', contribution: 'An isolated test can use synthetic sign-ups and existing controls.', evidence: 'growth-controls' }
    ],
    evidence: [
      {
        id: 'growth-funnel', title: 'Paid traffic and registration funnel', worker: 'w-marketing', kind: 'Campaign report', date: '2026-11-24',
        source: 'Muse · Campaign ledger and registration funnel',
        finding: 'The dashboard counts 1,840 distinct trial accounts opened Nov 1–24. Comparing Nov 18–24 with Nov 11–17, paid visits rose from 10,000 to 11,800 at $4,200 spend in each week. Peak-hour registration abandonment rose from 22% to 29%.',
        limitation: 'A change in visitor mix could also explain abandonment. The comparison does not isolate page speed.',
        nextStep: 'Compare registration starts and completed trials for the same channels and hours in the pilot.'
      },
      {
        id: 'growth-latency', title: 'Peak-hour registration latency', worker: 'w-infra', kind: 'Service observation', date: '2026-11-24',
        source: 'Nova · Registration service timing report',
        finding: 'From 5 to 7 p.m. Pacific, the 95th-percentile registration response rose from 1.2 seconds on Nov 11–17 to 3.1 seconds on Nov 18–24. The abandonment increase occurred in the same window.',
        limitation: 'The timing data covers requests that reached the service. It cannot account for visitors who left earlier.',
        nextStep: 'Instrument the pilot cohort and track completion alongside response time.'
      },
      {
        id: 'growth-query', title: 'Repeated lookup in slow registrations', worker: 'w-dba', kind: 'Database review', date: '2026-11-23',
        source: 'Orion · Registration query sample',
        finding: 'In a sample of 60 slow registration requests, a repeated account lookup used 48% of total database time. Orion identified a query change for an isolated trial.',
        limitation: 'The sample contains slow requests only. It does not estimate the effect on all visitors or prove how many trials could be recovered.',
        nextStep: 'Compare the two query plans using synthetic registrations and a representative load.'
      },
      {
        id: 'growth-controls', title: 'Registration pilot scope', worker: 'w-security', kind: 'Control review', date: '2026-11-24',
        source: 'Sentinel · Pilot data and access review',
        finding: 'The proposed staging test uses synthetic registrations, an isolated database and the existing test identity. Security found no additional access requirement in that scope.',
        limitation: 'The review covers the isolated pilot. A production rollout requires its own review.',
        nextStep: 'Retain the trial scope and document results before proposing a production change.'
      }
    ],
    answers: {
      risk: { text: 'More paid traffic could send additional visitors into a frustrating registration flow. Peak-hour abandonment rose seven percentage points while page responses slowed. The cause still needs testing.', evidence: ['growth-funnel', 'growth-latency'] },
      opportunity: { text: 'The clearest experiment is the repeated account lookup. It consumed 48% of database time in the slow-request sample. A staged change could improve registration with the current campaign budget.', evidence: ['growth-query', 'growth-controls', 'growth-funnel'] },
      next: { text: 'Keep spend steady. Ask Database and Infrastructure to test the query change within the reviewed scope, then have Marketing compare completed trials at matched hours and channels.', evidence: ['growth-query', 'growth-latency', 'growth-funnel', 'growth-controls'] }
    }
  },
  {
    id: 'recovery',
    shortName: 'Service resilience',
    title: 'Prove recovery for critical services',
    metric: 'Services with a verified restore',
    value: 3,
    target: 4,
    unit: 'of 4 services',
    maxValue: 4,
    gapUnit: 'services',
    gapUnitSingular: 'service',
    sourceHint: 'Timed restore and application validation record',
    unitFormat: 'count',
    targetDirection: 'higher',
    baseline: 1,
    series: [1, 1, 2, 2, 3, 3, 3],
    labels: ['Nov 1', 'Nov 4', 'Nov 8', 'Nov 12', 'Nov 16', 'Nov 20', 'Nov 24'],
    period: 'Nov 1–24, 2026',
    asOf: '2026-11-24',
    goalLabel: 'Coverage target',
    outcomeLabel: 'Verified this review cycle',
    status: 'Orders test pending',
    headline: 'Orders recovery still needs a timed test',
    summary: 'Three of four critical services have demonstrated recovery within two hours. The orders database has a complete backup record. Its recovery time is still unknown.',
    decision: 'Which service should get the next recovery drill?',
    recommendation: 'Reserve the next rehearsal window for Orders. Ask the teams to time a restore and verify a test order before reporting the result.',
    prospect: 'One timed drill would establish whether the two-hour recovery commitment is achievable for Orders.',
    question: 'What is our biggest database recovery exposure?',
    teams: [
      { name: 'Database', worker: 'w-dba', contribution: 'All 24 daily Orders backups are present. Restore duration is unmeasured.', evidence: 'recovery-backups' },
      { name: 'Infrastructure', worker: 'w-infra', contribution: 'An isolated environment is available for the rehearsal.', evidence: 'recovery-window' },
      { name: 'Security', worker: 'w-security', contribution: 'A restricted rehearsal identity and a data cleanup checklist are ready.', evidence: 'recovery-controls' },
      { name: 'Site reliability', worker: 'w-cloud-sre', contribution: 'Three services met the two-hour target after an application check.', evidence: 'recovery-register' }
    ],
    evidence: [
      {
        id: 'recovery-register', title: 'Critical service recovery register', worker: 'w-cloud-sre', kind: 'Recovery register', date: '2026-11-24',
        source: 'Beacon · November recovery exercise register',
        finding: 'As of Nov 1, Catalog had a qualifying 72-minute result. Billing qualified on Nov 8 at 96 minutes and Identity on Nov 16 at 84 minutes. Each exercise included its application check. Orders is the only critical service without a timed result for this cycle.',
        limitation: 'These results cover the recorded exercise conditions. They cannot guarantee the same times in a live incident.',
        nextStep: 'Record elapsed time and a successful test order for the remaining service.'
      },
      {
        id: 'recovery-backups', title: 'Orders backup coverage', worker: 'w-dba', kind: 'Backup inventory', date: '2026-11-24',
        source: 'Orion · Orders backup manifest',
        finding: 'The manifest contains every expected daily Orders backup from Nov 1 through Nov 24. The latest entry completed its integrity check. No entry in the exercise register records an end-to-end Orders restore time.',
        limitation: 'Backup integrity establishes that an artifact is available. It does not measure recovery or application availability.',
        nextStep: 'Restore a recent backup in isolation and time the full path to a successful order.'
      },
      {
        id: 'recovery-window', title: 'Isolated rehearsal capacity', worker: 'w-infra', kind: 'Capacity plan', date: '2026-11-23',
        source: 'Nova · Recovery rehearsal planning sheet',
        finding: 'An isolated environment can match the Orders database storage and compute profile. The platform team offered a three-hour window so it can measure a restore even if it exceeds the two-hour target.',
        limitation: 'The window is a proposal. No rehearsal has started and production traffic is outside its scope.',
        nextStep: 'Confirm the window and application owner before the rehearsal.'
      },
      {
        id: 'recovery-controls', title: 'Orders rehearsal controls', worker: 'w-security', kind: 'Control review', date: '2026-11-24',
        source: 'Sentinel · Isolated recovery checklist',
        finding: 'The checklist specifies a restricted test identity, a segregated environment and cleanup of restored data. The exercise owner has a checklist for access review and cleanup evidence.',
        limitation: 'The plan must be checked against the environment in use on the day of the drill.',
        nextStep: 'Capture evidence for identity scope and cleanup in the exercise record.'
      }
    ],
    answers: {
      risk: { text: 'A checkout outage could exceed the two-hour recovery commitment. Orders has backups for all 24 days, but no timed end-to-end restore in the current review cycle. The actual duration is unknown.', evidence: ['recovery-register', 'recovery-backups'] },
      opportunity: { text: 'One focused rehearsal would close the only critical-service evidence gap. Capacity and a control checklist are available. A measured result would let leadership decide whether further investment is warranted.', evidence: ['recovery-register', 'recovery-window', 'recovery-controls'] },
      next: { text: 'Reserve the proposed window for Orders. Ask Database and Site reliability to report elapsed time through a successful test order, and ask Security to confirm cleanup.', evidence: ['recovery-window', 'recovery-register', 'recovery-controls'] }
    }
  },
  {
    id: 'cost',
    shortName: 'Cloud economics',
    title: 'Bring cloud spend back within budget',
    metric: 'Monthly billed spend',
    value: 19872,
    target: 18400,
    unit: 'USD/month',
    sourceHint: 'Billing statement and billing period',
    unitFormat: 'currency',
    targetDirection: 'lower',
    baseline: 18050,
    series: [18050, 18190, 18620, 19100, 19872],
    labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
    period: 'Jun–Oct 2026 · closed bills',
    asOf: '2026-11-24',
    goalLabel: 'Monthly budget',
    outcomeLabel: 'October close',
    status: '8% over budget',
    headline: 'Five cloud resources merit a cost review',
    summary: 'October closed $1,472 above budget. Five lightly used resources could release up to $620 a month. Two also serve as standby capacity.',
    decision: 'Which savings candidates should owners validate first?',
    recommendation: 'Review the three development resources first. Keep the two standby resources in service until their recovery owners confirm capacity requirements.',
    prospect: 'Up to $620/month identified. Realized savings from these five candidates are $0 to date.',
    question: 'Where is our best cost-reduction opportunity?',
    teams: [
      { name: 'FinOps', worker: 'w-finops', contribution: 'Five candidates represent up to $620/month at current rates.', evidence: 'cost-ledger' },
      { name: 'AWS operations', worker: 'w-aws-ops', contribution: 'Three development resources account for $410/month of the estimate.', evidence: 'cost-development' },
      { name: 'Cloud operations', worker: 'w-azure-ops', contribution: 'Two standby resources account for the remaining $210/month.', evidence: 'cost-standby' },
      { name: 'Site reliability', worker: 'w-cloud-sre', contribution: 'Both standby resources are listed in service recovery plans.', evidence: 'cost-recovery' }
    ],
    evidence: [
      {
        id: 'cost-ledger', title: 'Closed bills and savings estimate', worker: 'w-finops', kind: 'Cost ledger', date: '2026-11-24',
        source: 'Ledger · Monthly cloud cost ledger',
        finding: 'Closed bills rose from $18,050 in June to $19,872 in October against a monthly budget of $18,400. Five candidate resources currently cost $620/month in total. No change has been applied and no savings from these candidates have been booked.',
        limitation: 'The $620 is an upper bound at current rates. November billing is open. At October usage, capturing all $620 would still leave $852/month above budget.',
        nextStep: 'Validate workload ownership, then compare invoices against a documented usage-adjusted baseline after any approved change.'
      },
      {
        id: 'cost-development', title: 'Development resource review', worker: 'w-aws-ops', kind: 'Utilization review', date: '2026-11-23',
        source: 'Nimbus · Development compute inventory',
        finding: 'Three development instances were lightly used through the November review window. Their combined recurring cost is $410/month. They have named application owners and no standby tag.',
        limitation: 'Low average utilization can hide scheduled or infrequent work. The $410 is potential gross savings only.',
        nextStep: 'Ask application owners to verify scheduled jobs and agree a reversible test window.'
      },
      {
        id: 'cost-standby', title: 'Standby capacity inventory', worker: 'w-azure-ops', kind: 'Resource inventory', date: '2026-11-23',
        source: 'Cirrus · Azure capacity inventory',
        finding: 'The remaining two lightly used resources are tagged for standby and cost $210/month together. They are included in the $620 total.',
        limitation: 'Idle capacity can be intentional. The inventory alone cannot establish that either resource is safe to remove.',
        nextStep: 'Obtain the recovery owners’ capacity assessment before proposing a change.'
      },
      {
        id: 'cost-recovery', title: 'Recovery dependency check', worker: 'w-cloud-sre', kind: 'Dependency review', date: '2026-11-24',
        source: 'Beacon · Service recovery dependencies',
        finding: 'Both standby resources appear in active service recovery plans. The plans call for spare capacity during failover and do not yet name replacement capacity.',
        limitation: 'The dependency review cannot establish a smaller safe capacity allocation.',
        nextStep: 'Test the recovery scenario with approved capacity before assigning a realizable savings figure.'
      }
    ],
    answers: {
      risk: { text: 'Removing standby capacity could weaken recovery. Two of the five candidates appear in active recovery plans and account for $210/month of the estimate. The teams have yet to validate a substitute.', evidence: ['cost-standby', 'cost-recovery'] },
      opportunity: { text: 'The three development resources offer up to $410/month for owner validation. All five total $620/month in potential gross savings. Realized savings from this proposal are $0.', evidence: ['cost-development', 'cost-ledger'] },
      next: { text: 'Start with the three development owners. Confirm scheduled usage and a reversible test window. Give FinOps a follow-up to reconcile the next closed bill. Even the full $620 would leave an $852 gap at October usage.', evidence: ['cost-development', 'cost-ledger', 'cost-recovery'] }
    }
  }
];

// Historical rooms use their original snapshot and source identities. Reading
// one leaves the selection in the current executive portfolio intact.
function showArchivedExecutiveBrief(id) {
  const priority = ARCHIVED_EXEC_PRIORITIES.find(item => item.id === id);
  if (!priority) return;
  const room = state.rooms.find(item => item.priorityId === id);
  const directions = executiveDirections(id);
  executiveModal('Archived brief · ' + priority.shortName, `
    <p class="ex-note">${esc(priority.period)} · Snapshot ${esc(execDayLabel(priority.asOf))}</p>
    <section class="ex-source"><h3>${esc(priority.title)}</h3><p>${esc(priority.summary)}</p>
      <strong>${esc(projectMeasurementText(priority,priority.value))}</strong>
      <small>${esc(priority.goalLabel)} · ${esc(projectMeasurementText(priority,priority.target))}</small>
    </section>
    ${projectOutcomeView(priority)}
    <h3>Original source records</h3>
    ${priority.evidence.map(source => `<details class="ex-source">
      <summary>${esc(source.title)}</summary><p>${esc(source.finding)}</p>
      <small>${esc(source.source)} · ${esc(execDayLabel(source.date))}</small>
      <p>${esc(source.limitation)}</p></details>`).join('')}
    ${directions.length ? '<h3>Direction and check-ins</h3>' + directions.map(item =>
      `<div class="minirow"><div class="grow"><strong>${esc(item.text)}</strong>
       <small>${esc(item.status)} · ${esc(date(item.created))}</small></div>
       ${button('View history','exec-log-item','quiet',item.id)}</div>`).join('') : ''}
    <div class="modal-actions">${button('Close','close-modal','secondary')}
      ${room ? button('Open project room','exec-room','primary',room.id,'layers') : ''}</div>`);
}
