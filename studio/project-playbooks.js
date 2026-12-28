// Each assignment reviews the records already in the brief. A proposed test,
// approval or change remains a handoff until someone supplies its result.
const ARCHIVED_PROJECT_PLAYBOOKS = {
  'growth-funnel': {
    title: 'Find where paid visitors leave registration',
    method: 'Compare spend, paid visits and peak-hour abandonment across the two campaign weeks.',
    observation: 'At $4,200 each week, paid visits rose from 10,000 to 11,800. Peak-hour abandonment rose from 22% to 29%.',
    interpretation: 'Bringing in visitors is only part of the trial goal. A change in the mix of visitors could explain some of the drop-off.',
    nextStep: 'Give Infrastructure the campaign comparison window. For a pilot, count completed trials by channel during the same hours.',
    lesson: 'When comparing registration changes, match the acquisition channel and time of day and count completed trials.'
  },
  'growth-latency': {
    title: 'Trace the peak-hour registration slowdown',
    also: ['growth-funnel'],
    method: 'Align the registration timing report with the funnel comparison for the same two weeks.',
    observation: 'From 5 to 7 p.m. Pacific, the slowest 5% of responses took at least 3.1 seconds in the later week, up from 1.2 seconds. Abandonment also rose.',
    interpretation: 'The timing makes a speed improvement worth testing. The two reports cannot isolate the cause of a lost trial.',
    nextStep: 'Give Marketing the timing window and specify how a pilot will link each registration start to completion and response time.',
    lesson: 'Capture the start, duration and outcome of a registration together so the team can relate service speed to customer experience.'
  },
  'growth-query': {
    title: 'Identify a registration query worth testing',
    also: ['growth-controls'],
    method: 'Read the slow-request sample and check the proposed query comparison against the staging scope.',
    observation: 'In 60 slow registrations, a repeated account lookup used 48% of database time. The reviewed test scope allows synthetic registrations in isolation.',
    interpretation: 'The lookup is a specific candidate for a staged comparison. Its share of database time does not predict the number of trials recovered.',
    nextStep: 'Give Infrastructure the two query plans to compare under representative load. Return measured timings before making a rollout recommendation.',
    lesson: 'Use a slow-request sample to choose what to test. Include ordinary requests when estimating the impact across customers.'
  },
  'growth-controls': {
    title: 'Define the boundary for the registration pilot',
    method: 'Check the proposed experiment against the reviewed data, database and identity scope.',
    observation: 'The staging proposal uses synthetic sign-ups, an isolated database and the existing test identity. It fits the access already reviewed.',
    interpretation: 'Database and Infrastructure have a defined boundary for a pilot. Production use would need a separate review.',
    nextStep: 'Give the test owner the reviewed scope and ask for the configuration and results alongside any proposal to roll out the change.',
    lesson: 'Keep a pilot’s data, identity and environment with its results so a later team knows where the review applies.'
  },
  'recovery-backups': {
    title: 'Establish what the Orders backup proves',
    also: ['recovery-register'],
    method: 'Reconcile the November Orders backup manifest with the service recovery register.',
    observation: 'All 24 expected daily backups are listed. The latest passed its integrity check. The register has no timed Orders restore for this cycle.',
    interpretation: 'A backup is available for a rehearsal. How long customers would wait to place an order remains an open question.',
    nextStep: 'Hand the backup reference to the rehearsal owner and ask Site reliability to time through the first successful test order.',
    lesson: 'Record backup integrity separately from elapsed recovery through a successful application transaction.'
  },
  'recovery-window': {
    title: 'Prepare the Orders rehearsal window',
    also: ['recovery-register'],
    method: 'Compare the rehearsal proposal with the two-hour service commitment and the checks in the recovery register.',
    observation: 'The proposed three-hour window allows a timed overrun against the two-hour target. The isolated environment can match the Orders storage and compute profile.',
    interpretation: 'The team has a plausible place and duration for the drill. Scheduling it still requires a confirmed window and application owner.',
    nextStep: 'Ask the application owner to confirm the window and who will place the test order. Share those details with Database and Site reliability.',
    lesson: 'Reserve enough time to measure a missed recovery target, and name the person who can verify application recovery.'
  },
  'recovery-controls': {
    title: 'Prepare the evidence checklist for the drill',
    method: 'Review the Orders rehearsal checklist for identity, isolation and cleanup evidence.',
    observation: 'The checklist calls for a restricted test identity, a segregated environment and evidence that restored data was cleaned up.',
    interpretation: 'The rehearsal owner knows which controls to document. The actual environment and cleanup still need verification on the day.',
    nextStep: 'Give the rehearsal owner the checklist. Request identity and isolation evidence before the drill and a cleanup record at closeout.',
    lesson: 'Assign ownership of cleanup evidence when a rehearsal is planned, while the team can still verify the temporary environment.'
  },
  'recovery-register': {
    title: 'Set the acceptance test for Orders recovery',
    also: ['recovery-backups'],
    method: 'Read the qualifying service exercises and compare their acceptance criteria with the Orders record.',
    observation: 'Catalog, Billing and Identity qualified within two hours with application checks. Orders has backup evidence and still needs a timed exercise.',
    interpretation: 'Orders is the single remaining gap in coverage. A time through a successful test order will show whether it meets the commitment.',
    nextStep: 'Ask the exercise owner to time the restore through a successful order and attach the transaction result to the register.',
    lesson: 'Define the customer-visible finish condition before timing a recovery exercise so teams report comparable results.'
  },
  'cost-ledger': {
    title: 'Reconcile cost candidates with the budget gap',
    also: ['cost-development', 'cost-standby'],
    method: 'Compare the closed October bill with budget and reconcile candidate costs across development and standby inventories.',
    observation: 'October was $1,472 over budget. Development accounts for $410/month and standby for $210/month of potential reductions. Booked savings are $0.',
    interpretation: 'Even the full $620 would leave an $852 gap at October usage. The development candidates give owners a bounded first review.',
    nextStep: 'Ask operations owners to validate each candidate. After any approved change, reconcile the next closed bill against a usage-adjusted baseline.',
    lesson: 'Keep identified cost, owner-validated opportunity and invoiced savings separate when reporting progress against budget.'
  },
  'cost-development': {
    title: 'Prepare the development owner review',
    method: 'Check the three candidate instances for recurring cost, usage, owner and standby designation.',
    observation: 'The three lightly used development instances cost $410/month together. Each has a named application owner and none carries a standby tag.',
    interpretation: 'The owners can validate an identifiable set of resources. A quiet average could hide infrequent jobs.',
    nextStep: 'Ask each application owner for the job schedule and a reversible test window. Return the eligible candidates and remaining dependencies to FinOps.',
    lesson: 'Look for scheduled and infrequent jobs with the application owner before using low average activity to justify a change.'
  },
  'cost-standby': {
    title: 'Map the standby resources to their recovery use',
    also: ['cost-recovery'],
    method: 'Match the two Azure standby inventory entries to the active recovery plans.',
    observation: 'The two standby resources cost $210/month together. Both appear in recovery plans that call for spare capacity during failover.',
    interpretation: 'Low routine use is consistent with their recovery role. Treating the full $210 as a saving would assume the capacity can be replaced.',
    nextStep: 'Send the inventory and recovery references to the recovery owners for a capacity assessment before proposing changes.',
    lesson: 'Match standby resources to recovery plans when reviewing idle capacity. An inventory tag alone cannot establish how much capacity is needed.'
  },
  'cost-recovery': {
    title: 'Identify the recovery condition for standby savings',
    also: ['cost-standby'],
    method: 'Read the failover dependencies for both standby candidates and look for named replacement capacity.',
    observation: 'Both resources serve active recovery plans. The plans name no replacement capacity for them.',
    interpretation: 'The team lacks a basis for counting standby savings while maintaining the current recovery plan.',
    nextStep: 'Ask the recovery owners to specify the minimum capacity and an approved rehearsal. Return the measured result to Cloud operations and FinOps.',
    lesson: 'Require a tested recovery alternative before counting standby capacity reductions as available savings.'
  }
};

function planForProject(priority, workerId) {
  if (typeof priority === 'string') {
    const id = priority;
    priority = EXEC_PRIORITIES.find(item => item.id === id) || ARCHIVED_EXEC_PRIORITIES.find(item => item.id === id);
  }
  const records = priority?.evidence || [];
  const team = priority?.teams?.find(item => item.worker === workerId);
  const primary = records.find(item => item.worker === workerId && item.id === team?.evidence)
    || records.find(item => item.worker === workerId);
  const plan = primary?.plan || ARCHIVED_PROJECT_PLAYBOOKS[primary?.id];
  if (plan && (plan.also || []).every(id => records.some(item => item.id === id))) {
    const { title, method, observation, interpretation, nextStep, lesson } = plan;
    return { title, method, observation, interpretation, limitation: primary.limitation, nextStep, sourceIds: [primary.id, ...(plan.also || [])], lesson };
  }
  return {
    title: primary ? `Review ${primary.title}` : 'Identify the evidence needed for this assignment',
    method: primary ? 'Review the assigned source against the project objective and record what still needs verification.' : 'Check the project brief for a source assigned to this worker.',
    observation: primary?.finding || 'The brief contains no source record assigned to this worker.',
    interpretation: 'The next decision depends on resolving the evidence gap in this review.',
    limitation: primary?.limitation || 'A role-specific finding needs a dated source and an accountable owner.',
    nextStep: primary?.nextStep || 'Ask the project owner for a source, a question to answer and the recipient who needs the result.',
    sourceIds: primary ? [primary.id] : [],
    lesson: 'Keep the source and its limitations with each finding so the next person can check how it applies.'
  };
}
