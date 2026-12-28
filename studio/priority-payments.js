// Illustrative transaction-banking exercise. Payment value is operating volume.
const PAYMENTS_PRIORITY = {
  id: 'payments',
  shortName: 'Payment continuity',
  sector: 'Transaction banking',
  icon: 'shield',
  title: 'Recover outbound payments within 15 minutes',
  metric: 'Time to resume and reconcile payments',
  value: 47,
  target: 15,
  unit: 'minutes',
  unitSingular: 'minute',
  unitFormat: 'count',
  targetDirection: 'lower',
  baseline: 64,
  series: [64, 53, 47],
  labels: ['Sep 15', 'Oct 20', 'Nov 24'],
  period: 'Sep–Nov 2026 · regional failover exercises',
  asOf: '2026-11-24',
  goalDate: '2026-12-04',
  goalLabel: 'Bank recovery tolerance',
  outcomeLabel: 'Latest witnessed exercise',
  sourceHint: 'Witnessed exercise record with recovery time and ledger reconciliation',
  status: '32 minutes over tolerance',
  headline: 'Payment recovery took 47 minutes against a 15-minute limit',
  summary: 'The bank processes about $2.4 billion in outbound payments on a typical business day. In the latest regional exercise, the standby site accepted its first new payment at minute 18. The team accounted for the final payment at minute 47.',
  decision: "Should the bank delay its payments software release?",
  decisionBy: '2026-12-04',
  projectAction: "Request a release assessment",
  decisionFinding: 'In the recovery test, it took 18 minutes to resume payments and 47 minutes to verify every payment had posted exactly once.',
  decisionRationale: 'The bank handles $2.4B in outbound payments on a typical business day.',
  recommendation: 'Hold the software release until a witnessed retest shows the bank can resume payments and verify every instruction posted exactly once within 15 minutes.',
  projectMandate: "Prepare a release assessment for the committee. Show when payments restarted in the last test, whether any payments were missing or duplicated, and what a witnessed retest must prove before the new software can go live.",
  deliverable: {
    title: "Payments software release assessment",
    purpose: "Tell the release committee whether the new software meets the bank’s recovery rules and what the next test needs to prove.",
    finding: "In the November 24 test, payments resumed at minute 18. All 12,000 test payments were verified at minute 47, well beyond the bank’s 15-minute limit.",
    recommendation: "Hold the software release pending a witnessed retest. The bank must restart payments and verify every test payment posted exactly once within the same 15-minute window.",
    owner: "Payments release committee",
    nextStep: "Have Payments Operations witness the next test of the release candidate and return a signed timeline and payment-by-payment check to the committee.",
    decisionLabel: "Choose a release response",
    options: [
      {id: "require-retest", label: "Require a retest before the release decision", nextStep: "Payments Operations schedules a witnessed retest. The committee reviews the signed results before deciding whether the software can go live."},
      {id: "defer-release", label: "Defer the December software release", nextStep: "The release owner prepares a revised date and recovery test plan for the committee. Sign-off still requires a passing witnessed test."},
    ],
    requiredSources: ["payments-clock", "payments-ledger", "payments-standby", "payments-gate"],
  },
  prospect: 'A passing rehearsal would give the release committee evidence that this version meets the bank’s recovery tolerance under the tested conditions.',
  question: 'What would give us confidence to release?',
  story: {
    headline: 'Should the bank delay its payments software release?',
    summary: 'The outbound payments platform handles $2.4 billion on a typical business day. In the latest regional exercise, payments resumed at minute 18. It took until minute 47 to confirm that every instruction had posted exactly once.',
    implication: 'The bank allows 15 minutes for both steps. The December 4 release decision turns on whether the teams can demonstrate faster recovery while keeping the ledger complete.',
    sources: 'See the recovery clock and ledger results'
  },
  teams: [
    {name: 'Site reliability', worker: 'w-cloud-sre', contribution: 'Three exercises took 64, 53, and 47 minutes against the same 15-minute tolerance.', evidence: 'payments-clock'},
    {name: 'Data platform', worker: 'w-dba', contribution: 'All 12,000 test instructions posted exactly once. The comparison finished at minute 47.', evidence: 'payments-ledger'},
    {name: 'Infrastructure', worker: 'w-infra', contribution: 'The standby was ready at minute 7. The first new payment was accepted 11 minutes later.', evidence: 'payments-standby'},
    {name: 'Security & controls', worker: 'w-security', contribution: 'The release checklist requires an independent witness and a signed reconciliation record.', evidence: 'payments-gate'}
  ],
  evidence: [
    {
      id: 'payments-clock', title: 'Regional recovery exercise clock', worker: 'w-cloud-sre', kind: 'Witnessed exercise', date: '2026-11-24',
      source: 'Beacon · Payments Operations exercise register and service profile',
      finding: 'The bank starts the clock at the loss of the primary region and stops it when the standby accepts payments and the ledger is reconciled. End-to-end times were 64 minutes on September 15, 53 on October 20, and 47 on November 24. The bank sets a 15-minute tolerance. The service profile records $2.4 billion in typical daily outbound value.',
      limitation: 'The exercises used test instructions. Daily processing value gives the scale of the service. Customer losses and delayed settlement value would require live transaction records.',
      nextStep: 'Use the same start and finish conditions for the release candidate and have Payments Operations witness the timestamps.',
      plan: {
        title: 'Reconstruct the regional recovery clock',
        method: 'Compare the witnessed exercise milestones and the bank’s recovery definition across the three runs.',
        observation: 'Recovery improved from 64 to 47 minutes across three exercises. The latest result still exceeds the 15-minute limit by 32 minutes.',
        interpretation: 'The team has improved its time. The release committee still needs one witnessed result within tolerance for the release candidate.',
        nextStep: 'Give the ledger and infrastructure owners the same exercise timestamps so they can account for the 47 minutes.',
        lesson: 'Use the same start event and the same business completion check every time a recovery target is measured.'
      }
    },
    {
      id: 'payments-ledger', title: 'Payment-by-payment reconciliation', worker: 'w-dba', kind: 'Ledger reconciliation', date: '2026-11-24',
      source: 'Orion · Test instruction manifest and standby ledger extract',
      finding: 'The exercise manifest contained 12,000 distinct instructions. The harness resubmitted 300 of those IDs during recovery. By minute 47, each original ID had exactly one debit for the expected amount. The witness recorded zero missing IDs and zero duplicate debits.',
      limitation: 'This check covers the exercise ledger and its test manifest. Settlement confirmation from an external payment network was outside the exercise.',
      nextStep: 'Preserve the input manifest, replayed IDs, posting counts and amounts for the next exercise, together with the time reconciliation finishes.',
      plan: {
        title: 'Verify that every payment posted once',
        method: 'Match the 12,000 instruction IDs and amounts to the ledger. Check the 300 replayed IDs for duplicate or missing postings.',
        observation: 'All 12,000 instructions reconciled with one debit each, including the 300 replayed IDs. The final comparison finished at minute 47.',
        interpretation: 'The reconciliation establishes payment integrity in this exercise. Its completion time still falls outside the service tolerance.',
        nextStep: 'Send the signed comparison and its completion time to the exercise lead for use in the next rehearsal.',
        lesson: 'Carry a fixed instruction manifest through recovery, and record when the last missing or duplicate posting check finishes.'
      }
    },
    {
      id: 'payments-standby', title: 'Standby readiness and payment acceptance', worker: 'w-infra', kind: 'Platform timeline', date: '2026-11-24',
      source: 'Nova · Regional standby and application event logs',
      finding: 'At minute 7 the standby infrastructure was ready. The first new test payment was accepted at minute 18. The handoff log places traffic routing and application release checks in the intervening 11 minutes.',
      limitation: 'The timestamps locate an 11-minute interval. A more detailed trace is needed to identify which steps could safely run faster.',
      nextStep: 'Have the platform and application owners timestamp each readiness check in the next rehearsal and compare time to first payment.',
      plan: {
        title: 'Locate the delay before payments resumed',
        method: 'Align standby readiness, routing handoff and first payment acceptance against the exercise timeline.',
        observation: 'The platform was ready at minute 7. The first new payment reached the standby application at minute 18.',
        interpretation: 'Even before ledger verification, the service had exceeded its 15-minute tolerance. The 11-minute handoff is one place to test a faster procedure.',
        nextStep: 'Ask the platform and application owners to time the individual handoff steps before proposing a change to the release committee.',
        lesson: 'Record first successful business use alongside infrastructure readiness when timing a regional recovery.',
        also: ['payments-clock']
      }
    },
    {
      id: 'payments-gate', title: 'December payments release criteria', worker: 'w-security', kind: 'Release control record', date: '2026-11-24',
      source: 'Sentinel · Payments release committee checklist',
      finding: 'The December 4 checklist requires a Payments Operations witness, a timestamped end-to-end exercise of the release candidate, and a signed comparison showing zero missing or duplicate postings. The release committee owns approval. The packet currently contains the 47-minute result.',
      limitation: 'The checklist records the bank’s internal decision criteria. Only the release committee can sign off on the release.',
      nextStep: 'Return the completed evidence packet to the release committee once the witnessed rerun meets the 15-minute limit and payment checks pass.',
      plan: {
        title: 'Prepare the release committee’s decision packet',
        method: 'Compare the witnessed recovery time and the ledger findings with the December 4 release criteria.',
        observation: 'The test manifest balances. The 47-minute result misses the 15-minute tolerance, leaving a passing timed run outstanding.',
        interpretation: 'Achieving the time target and proving that money posted correctly are joint conditions for the committee’s decision.',
        nextStep: 'Name the witness and evidence owners for the rerun. Put the signed timeline and ledger exceptions in front of the committee before December 4.',
        lesson: 'Write the time limit, payment-integrity checks, evidence owners and decision authority into the release criteria.',
        also: ['payments-clock', 'payments-ledger']
      }
    }
  ],
  syntheses: [
    {sources: ['payments-clock', 'payments-ledger', 'payments-standby', 'payments-gate'], text: 'All 12,000 test payments reconciled, including 300 replayed instructions. The first new payment was accepted at minute 18 and the reconciliation closed at minute 47. Before the December 4 release, the committee needs a witnessed rerun that completes both steps within 15 minutes.'},
    {sources: ['payments-clock', 'payments-ledger'], text: 'The ledger check found zero missing or duplicate payments in the exercise. Recovery time remains the open release condition. The bank took 47 minutes to resume and reconcile against a 15-minute tolerance.'},
    {sources: ['payments-clock', 'payments-standby'], text: 'Standby infrastructure was ready at minute 7, while the first new payment was accepted at minute 18. Shortening that handoff is one testable opportunity. The team must also fit ledger verification inside the same 15-minute window.'}
  ],
  answers: {
    risk: {text: 'A regional interruption could leave Payments Operations unable to confirm which instructions have posted before its recovery deadline. The last exercise exceeded the limit by 32 minutes. The $2.4 billion figure describes typical daily throughput.', evidence: ['payments-clock', 'payments-ledger']},
    opportunity: {text: 'Time the 11 minutes between standby readiness and the first accepted payment, then identify which ledger comparisons can start as postings arrive. A witnessed rerun must measure any improvement and still account for every instruction.', evidence: ['payments-standby', 'payments-ledger']},
    next: {text: 'Gate the December 4 release on one witnessed regional rehearsal of the release candidate. Require resumption and full reconciliation within 15 minutes, zero missing or duplicate postings, and a decision from the release committee.', evidence: ['payments-gate', 'payments-clock', 'payments-ledger']}
  }
};
