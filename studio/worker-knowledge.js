// Each example belongs to a named worker. Source labels refer to records in the
// industry briefs or to example runbooks for this fictional workspace.
const WORKER_KNOWLEDGE_EXAMPLES = {
  'w-cloud-sre': [
    {
      id: 'beacon-playback-pass',
      title: 'When a playback rehearsal passes',
      text: 'For the live final, score East and West separately over the same 30-minute peak. Each region must stay below 0.5% failed playback starts. Include the sustained stream count and device mix with the result.',
      source: 'Live-event rehearsal register and regional player logs',
    },
    {
      id: 'beacon-last-rehearsal',
      title: 'What the 18M rehearsal established',
      text: 'On November 24, 2026, the platform sustained 18M simultaneous test streams. Failed starts were 0.31% in East and 0.39% in West. Use this as the baseline when the team reviews the 24M rehearsal.',
      source: 'Two-region playback rehearsal · Nov 24, 2026',
    },
    {
      id: 'beacon-recovery-clock',
      title: 'When to stop the payments recovery clock',
      text: 'In a payments recovery exercise, record both the first new payment and the time the ledger is fully reconciled. Use the later time when comparing recovery with the bank’s 15-minute limit.',
      source: 'Payments Operations exercise register and service profile',
    },
  ],
  'w-dba': [
    {
      id: 'orion-payment-replay',
      title: 'How to verify a replayed payment',
      text: 'For each test payment sent again during recovery, match its original instruction ID to the final ledger. Check that it produced exactly one debit. Return a list of missing and duplicate postings with the completion time.',
      source: 'Test instruction manifest and standby ledger extract',
    },
    {
      id: 'orion-restore-proof',
      title: 'What counts as a tested backup',
      text: 'For a backup review, pair the latest backup timestamp with the last successful restore to an isolated database. If a restore record is missing, flag the backup for a restore test and name the database owner.',
      source: 'Example runbook · Database restore reviews',
    },
  ],
  'w-security': [
    {
      id: 'sentinel-release-witness',
      title: 'Evidence needed for a payments release',
      text: 'For the payments release review, collect the independent witness record, elapsed recovery time, and signed ledger comparison. If any item is missing, name the missing evidence and its owner in the committee brief.',
      source: 'Payments release committee checklist',
    },
    {
      id: 'sentinel-alert-handoff',
      title: 'How to hand off related alerts',
      text: 'When several alerts concern the same asset and time window, list their record IDs in one incident handoff. Record what the logs show, which services might be affected, and who will verify the impact.',
      source: 'Example runbook · Security incident handoffs',
    },
  ],
  'w-marketing': [
    {
      id: 'muse-audience-forecast',
      title: 'Which audience forecast to use for rehearsal',
      text: 'For the December 5 final, the base forecast is 21M simultaneous streams. Give the rehearsal owner the 24M high-demand case, with 60% of traffic in East and 40% in West.',
      source: 'Final audience and arrival forecast · Nov 23, 2026',
    },
    {
      id: 'muse-campaign-conversion',
      title: 'Comparing campaign conversion rates',
      text: 'Before comparing campaign results, check that both reports use the same conversion event, denominator, and attribution window. Include those definitions alongside the rates so the campaign owner can reproduce the comparison.',
      source: 'Example runbook · Campaign measurement guide',
    },
  ],
  'w-infra': [
    {
      id: 'nova-regional-capacity',
      title: 'How to report available streaming capacity',
      text: 'For the live final, the confirmed reservations cover 12M stream equivalents in East and 8M in West. List the additional 4M supplier option separately until written confirmation arrives.',
      source: 'Regional delivery reservations · Nov 24, 2026',
    },
    {
      id: 'nova-standby-readiness',
      title: 'Two timestamps for a standby handoff',
      text: 'When a standby is declared ready, also look up the first payment accepted by its application. Capture both timestamps and their log sources so the recovery lead can see the delay after infrastructure became available.',
      source: 'Regional standby and application event logs',
    },
  ],
  'w-sales': [
    {
      id: 'atlas-account-brief',
      title: 'What goes in a technical meeting brief',
      text: 'Before an account review, pull the customer’s stated objective from the latest approved discovery notes. Pair each requested capability with the evidence you can show and list outstanding questions for the account owner.',
      source: 'Example runbook · Technical discovery and account briefs',
    },
    {
      id: 'atlas-followup',
      title: 'How to record a customer commitment',
      text: 'After a technical meeting, copy the agreed deliverable, named owner, and due date into the follow-up draft. If a date was only proposed, mark it as proposed and ask the account owner to confirm it.',
      source: 'Example runbook · Customer meeting follow-ups',
    },
  ],
  'w-support': [
    {
      id: 'sage-status-update',
      title: 'Writing an update while a case is open',
      text: 'If a customer asks when service will return, check the incident owner’s latest update. Share the confirmed impact and next update time. Include an estimated resolution time only when the owner has supplied one.',
      source: 'Example runbook · Customer incident updates',
    },
    {
      id: 'sage-commitments',
      title: 'What to carry into an account handoff',
      text: 'Before handing a case to a new owner, list the customer’s most recent question, the last answer sent, and any promised follow-up date. Link the original conversation so the next owner can check the wording.',
      source: 'Example runbook · Strategic account handoffs',
    },
  ],
  'w-data': [
    {
      id: 'prism-freshness-denominator',
      title: 'Counting updates in the lender freshness metric',
      text: 'Count accepted credit-file updates in the daily window. An update is on time when it becomes queryable within 15 minutes of receipt. Count each update ID once, including when the same file receives several updates.',
      source: 'Credit data freshness · Intake receipts and lender-query availability log',
    },
    {
      id: 'prism-data-quality',
      title: 'What to attach to a duplicate-record finding',
      text: 'When the same business key appears twice, include the source batch, affected row count, and a masked example. Check the feed definition for expected repeats before classifying the records as a data-quality issue.',
      source: 'Example runbook · Data quality exception review',
    },
  ],
  'w-code': [
    {
      id: 'forge-release-evidence',
      title: 'Matching test evidence to a release candidate',
      text: 'Before marking a release ready for review, match the build identifier on the test report to the candidate scheduled for deployment. If they differ, request evidence for the scheduled build and record the owner.',
      source: 'Example runbook · Release readiness checklist',
    },
    {
      id: 'forge-rollback-owner',
      title: 'What a rollback handoff needs',
      text: 'For each planned deployment, capture the signal that would trigger a rollback, the last known good release, and the person authorized to decide. Include those details in the release brief for the on-call engineer.',
      source: 'Example runbook · Deployment handoff checklist',
    },
  ],
  'w-azure-network': [
    {
      id: 'vega-gateway-health',
      title: 'Distinguishing a tunnel outage from a gateway outage',
      text: 'When a VPN connection shows a disconnect, compare the tunnel’s status history with its peer connection and gateway health over the same period. Name the affected tunnel, region, and observation window in the handoff.',
      source: 'Example runbook · Azure VPN health review',
    },
    {
      id: 'vega-route-review',
      title: 'What to include in a routing change request',
      text: 'When a subnet reaches the wrong destination, capture its effective route, expected next hop, and the affected application. Send that comparison to the network owner with a validation test for the proposed change.',
      source: 'Example runbook · Azure routing review',
    },
  ],
  'w-azure-ops': [
    {
      id: 'cirrus-aks-capacity',
      title: 'Telling a busy pod from a busy node pool',
      text: 'When AKS reports CPU pressure, compare the affected pod’s demand with node-pool utilization over the same period. Include the workload, pool, and observation window before recommending a capacity review.',
      source: 'Example runbook · AKS capacity review',
    },
    {
      id: 'cirrus-maintenance',
      title: 'Preparing an Azure maintenance handoff',
      text: 'When a maintenance advisory appears, match its subscription, region, and time window to the service inventory. Send each affected service owner a list of resources to verify and the scheduled start time in UTC.',
      source: 'Example runbook · Azure maintenance notices',
    },
  ],
  'w-endpoint': [
    {
      id: 'pixel-compliance-recency',
      title: 'Reading an Intune compliance result',
      text: 'When a device appears noncompliant, record its last check-in and the policy that failed. If the device has not checked in since the policy changed, ask for a fresh result before assigning remediation.',
      source: 'Example runbook · Device compliance review',
    },
    {
      id: 'pixel-patch-rings',
      title: 'Comparing patch coverage by deployment ring',
      text: 'Group patch results by assigned deployment ring and reporting window. Record installed, pending, and unreported devices separately so the endpoint owner can see which counts need confirmation.',
      source: 'Example runbook · Endpoint patch reporting',
    },
  ],
  'w-identity': [
    {
      id: 'aegis-group-owner',
      title: 'Preparing a group membership review',
      text: 'When reviewing a privileged group, distinguish direct members from people who inherit access through another group. Give the group owner the membership path, business justification, and most recent review date for each exception.',
      source: 'Example runbook · Identity access reviews',
    },
    {
      id: 'aegis-identity-handoff',
      title: 'Matching a directory account to its sign-in',
      text: 'For a sign-in review, match the account’s directory identifier across the available records. Record the tenant, timestamp, and evidence reference so the reviewer can distinguish accounts with similar display names.',
      source: 'Example runbook · Identity evidence handoffs',
    },
  ],
  'w-aws-ops': [
    {
      id: 'nimbus-rds-restore',
      title: 'Evidence for an RDS recovery review',
      text: 'When reviewing an RDS database, record its backup window and latest restorable time. Pair them with the most recent restore-test result and route missing evidence to the application owner.',
      source: 'Example runbook · RDS recovery checks',
    },
    {
      id: 'nimbus-alarm-context',
      title: 'Checking the scope of a CloudWatch alarm',
      text: 'Before escalating a fleet alarm, record its account, region, metric dimensions, and evaluation window. Compare the affected resource with its peers so the on-call engineer can judge the scope.',
      source: 'Example runbook · AWS alarm triage',
    },
  ],
  'w-finops': [
    {
      id: 'ledger-option-timing',
      title: 'Sequencing the two live-event spending decisions',
      text: 'The November 30 rehearsal quote covers up to $240,000 and must be booked by November 27. The $1.8M event-capacity option expires December 2. Present them as separate spending decisions and attach the rehearsal result to the second.',
      source: 'Rehearsal quote and event capacity option · Nov 24, 2026',
    },
    {
      id: 'ledger-savings-validation',
      title: 'When an idle resource becomes a savings estimate',
      text: 'For an idle-resource recommendation, record the observation window, billing basis, and application owner. Label the amount as estimated until a later billing period shows the change and the owner confirms its cause.',
      source: 'Example runbook · FinOps savings review',
    },
  ],
  'w-service-desk': [
    {
      id: 'relay-parent-incident',
      title: 'When several tickets describe the same outage',
      text: 'If tickets describe the same service, location, and time window, compare them with the open incident. Link confirmed matches to the parent incident and keep each requester’s impact visible in the handoff.',
      source: 'Example runbook · ServiceNow incident coordination',
    },
    {
      id: 'relay-shift-handoff',
      title: 'What the next service desk shift needs',
      text: 'For an unresolved request at shift change, record the last action taken, the person responsible for the next step, and when the requester expects another update. Link the relevant ticket and any open dependency.',
      source: 'Example runbook · Service desk shift handoff',
    },
  ],
};
