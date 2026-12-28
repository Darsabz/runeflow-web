// Fictional credit-data provider. The denominator counts accepted updates.
// A single credit file can receive multiple updates during the same day.
const FRESHNESS_PRIORITY = {
  id: 'freshness',
  shortName: "Credit updates for lenders",
  sector: 'Credit data services',
  icon: 'database',
  title: "Give lenders current credit files",
  metric: 'Updates available to lenders within 15 minutes',
  value: 97.8,
  target: 99.5,
  unit: '%',
  unitFormat: 'percentage',
  targetDirection: 'higher',
  baseline: 99.6,
  series: [99.6, 99.5, 99.4, 99.1, 98.7, 98.3, 97.8],
  labels: ['Nov 18', 'Nov 19', 'Nov 20', 'Nov 21', 'Nov 22', 'Nov 23', 'Nov 24'],
  period: 'Daily windows ending at 08:00 UTC · Nov 18–24, 2026',
  asOf: '2026-11-24',
  goalDate: '2026-11-27',
  goalLabel: 'Daily service target',
  outcomeLabel: 'Latest 24-hour window',
  sourceHint: 'Daily delivery ledger with accepted volume and 15-minute cut-off',
  status: '1.7 points below target',
  headline: "Some credit updates reached lenders late",
  summary: "On November 24, lenders could see 97.8% of the day’s 40 million credit updates within 15 minutes. The service promise is 99.5%.",
  decision: "Should we hold the next credit update for lenders?",
  decisionBy: '2026-11-27',
  projectAction: "Request a release recommendation",
  decisionFinding: "A lender checking a credit file could see an old balance while a recent payment is waiting to appear. On November 24, 880,000 of 40 million updates took longer than the promised 15 minutes.",
  decisionRationale: "Two data sources accounted for 80% of those delays.",
  recommendation: "Hold the November 27 update until the team checks the files against the original records. Send a partial update only if the team can keep every unverified file out.",
  projectMandate: "Prepare a release recommendation for the data release owner. Identify where the late updates came from, which checks are still needed, and when verified files could be sent to lenders.",
  deliverable: {
    title: "Lender update release recommendation",
    purpose: "Tell the data release owner whether lenders should receive the November 27 update, and what evidence would make a partial release safe.",
    finding: "Two sources accounted for 704,000 of 880,000 late updates. They can change the same credit file, and the team has no test result showing it can reliably keep an older balance from replacing a newer one.",
    recommendation: "Hold the full update for now. Consider sending verified files separately only after a test shows every published file contains its latest accepted change and all unverified files stay out.",
    owner: "Data release owner",
    nextStep: "Ask Data Platform to test both sources together, match the file totals, and show which files lenders would receive. Review those results before releasing any files.",
    decisionLabel: "Choose a release plan",
    options: [
      {id: "hold-update", label: "Hold the full update", nextStep: "The data release owner keeps the release on hold until Data Platform checks every affected file against its source."},
      {id: "prepare-partial", label: "Prepare a release of verified files only", nextStep: "Data Platform must show that every file in the proposed release is current and every unverified file is excluded. The release owner then decides whether to publish."},
    ],
    requiredSources: ["freshness-delivery", "freshness-feeds", "freshness-replay", "freshness-controls"],
  },
  prospect: "Lenders could receive verified files while the team fixes the rest, if the files can be safely separated. The next day’s delivery log will show whether more updates arrived within 15 minutes.",
  question: "Could a lender see an older balance in the next update?",
  story: {
    headline: 'A lender could see an older balance while an update is delayed',
    summary: 'On November 24, lenders could see 97.8% of 40 million updates within 15 minutes. At the 99.5% service target, up to 200,000 could be late. The day ended with 880,000 late updates.',
    implication: 'Two sources account for 80% of the late updates. Before the November 27 release, the owner needs to know whether verified credit files can be sent while the team holds back the others.',
    sources: 'See which updates were late and what the release requires'
  },
  teams: [
    { name: 'Service reliability', worker: 'w-cloud-sre', contribution: 'Lenders could see 39.12 million of the 40 million updates within 15 minutes.', evidence: 'freshness-delivery' },
    { name: 'Data platform', worker: 'w-dba', contribution: 'The North and East sources accounted for 704,000 of the 880,000 late updates.', evidence: 'freshness-feeds' },
    { name: 'Infrastructure', worker: 'w-infra', contribution: 'Both sources can change the same credit file. The team still needs to test which change a lender would see last.', evidence: 'freshness-replay' },
    { name: 'Data controls', worker: 'w-security', contribution: 'The owner needs evidence that every file sent to lenders includes its latest accepted change.', evidence: 'freshness-controls' }
  ],
  evidence: [
    {
      id: 'freshness-delivery', title: 'Time from receipt to lender access', worker: 'w-cloud-sre', kind: 'Delivery reconciliation', date: '2026-11-24',
      source: 'Beacon · Intake receipts and lender-query availability log',
      finding: 'In the 24 hours ending 08:00 UTC, the platform accepted 40,000,000 distinct update IDs. Of those, 39,120,000 became queryable within 15 minutes of acceptance. The daily target permits 200,000 misses at this volume. The ledger was reconciled after the last update had its full 15-minute window.',
      limitation: 'These are updates. One file can receive several. The ledger cannot establish how many consumers, lender queries or credit decisions encountered stale data.',
      nextStep: 'Give Data Platform the reconciled list of late update IDs and use the same receipt-to-query clock for the next daily reading.',
      plan: {
        title: 'Count the updates lenders received late',
        method: 'For each update, compare when it was received with when a lender could first see it. Count how many took more than 15 minutes.',
        observation: 'Of 40 million updates, 880,000 arrived late. That is 680,000 more late updates than the daily target allows.',
        interpretation: 'The delivery log shows how often updates were late. To find out whether a lender actually saw an old balance, the team would need its query records.',
        nextStep: 'Give Data Platform the list of late updates so it can identify the sources.',
        lesson: 'Preserve the intake denominator and allow every update its full delivery window before publishing a freshness rate.'
      }
    },
    {
      id: 'freshness-feeds', title: 'Sources of the late updates', worker: 'w-dba', kind: 'Feed attribution', date: '2026-11-24',
      source: 'Orion · Update ID reconciliation by feed and processing partition',
      finding: 'Matching the same daily cohort by update ID attributes 420,000 late arrivals to North and 284,000 to East. These feeds account for 704,000 misses. The other feeds account for the remaining 176,000.',
      limitation: 'The totals locate the concentration. They do not establish where each delay began or whether a file also received updates from another feed.',
      nextStep: 'Identify files touched by North or East and another feed so the rehearsal includes updates that can arrive out of order.',
      plan: {
        title: 'Identify which sources sent the late updates',
        also: ['freshness-delivery'],
        method: 'Group late updates by source and identify credit files that received changes from more than one source.',
        observation: 'North and East supplied 704,000 of the 880,000 late updates, or 80%.',
        interpretation: 'These two feeds are the first place to test a correction. Improving their timing will benefit the next window only if the delay is repeatable and the correction works.',
        nextStep: 'Give Infrastructure the North and East records and identify files that other sources also changed.',
        lesson: 'Use update IDs to locate a delivery delay and file keys to determine which records a replay could affect.'
      }
    },
    {
      id: 'freshness-replay', title: 'Plan for testing changes from both sources', worker: 'w-infra', kind: 'Staging runbook', date: '2026-11-24',
      source: 'Nova · Replay environment inventory and publication map',
      finding: 'Staging has masked North and East partitions with source sequence numbers. Both publish into a shared file index. The rehearsal runbook includes an older correction arriving after a newer one. The rehearsal result is still pending.',
      limitation: 'An isolated feed partition does not guarantee an isolated lender-facing file. The runbook contains neither elapsed catch-up time nor proof that the latest version is preserved.',
      nextStep: 'Time the masked replay and reconcile the final file versions across the two feed partitions and the shared index.',
      plan: {
        title: 'Plan a test for updates arriving out of order',
        also: ['freshness-feeds'],
        method: 'Trace the two delayed partitions to the shared index and inspect how the runbook handles an older correction arriving last.',
        observation: 'Both sources update the same credit files. The test plan covers what happens if an old correction arrives after a newer one.',
        interpretation: 'The release owner needs a combined test that shows which balance a lender would see after both changes arrive.',
        nextStep: 'Give the release reviewer the test case and ask for a timed result showing that each file contains the latest change.',
        lesson: 'Test the final shared record as well as each feed whenever several feeds can update the same file.'
      }
    },
    {
      id: 'freshness-controls', title: 'Checks required before the November 27 lender update', worker: 'w-security', kind: 'Release control record', date: '2026-11-24',
      source: 'Sentinel · Release checklist and accountable owner register',
      finding: 'The data release owner requires matched intake and output totals, an explanation for any rejected update, and proof that each affected file exposes its latest accepted version. A split release also requires evidence that held files cannot enter the published portion.',
      limitation: 'The record documents the acceptance criteria. It contains no approval to replay live data or publish the next release.',
      nextStep: 'Ask the release owner to review the reconciliation, file isolation and replay timing before authorizing publication.',
      plan: {
        title: 'List the checks required before files go to lenders',
        also: ['freshness-replay'],
        method: 'Compare the rehearsal scope with the release owner’s checks for completeness, version ordering and isolation of the published portion.',
        observation: 'The release owner needs matching totals, each file’s latest accepted change, and evidence that unverified files stay out of the update.',
        interpretation: 'The release owner can keep the update on hold while those checks are outstanding.',
        nextStep: 'Give the data release owner the outstanding checks before the November 27 publication decision.',
        lesson: 'Record who can authorize publication and which evidence would justify releasing one part while another is held.'
      }
    }
  ],
  syntheses: [
    { sources: ['freshness-delivery', 'freshness-feeds', 'freshness-replay', 'freshness-controls'], text: 'Two sources supplied 704,000 of the 880,000 late updates, and both can change the same credit files. Hold the November 27 update until a combined test shows which files are current and whether unverified files can be kept out.' },
    { sources: ['freshness-delivery', 'freshness-feeds'], text: 'There were 680,000 more late updates than the daily target allows. North and East accounted for 704,000 late arrivals, making them the first sources to investigate.' },
    { sources: ['freshness-replay', 'freshness-controls'], text: 'Both sources can change the same credit file. The owner needs a test showing that each published file is current and that all unverified files can be held back.' }
  ],
  answers: {
    risk: { text: 'A lender checking a file while a payment update was delayed could have seen an older balance. To tell whether that happened, the team would need to match lender lookups to the delayed updates.', evidence: ['freshness-delivery', 'freshness-replay'] },
    opportunity: { text: 'Start with North and East, which supplied 704,000 late updates. A trial run can show how quickly they can catch up and whether the final credit files reflect the newest changes.', evidence: ['freshness-feeds', 'freshness-delivery', 'freshness-replay'] },
    next: { text: 'Give the release owner a trial run showing how long the backlog takes to clear, whether all updates are accounted for, and which files are current. Only offer a partial release if unverified files can be reliably excluded.', evidence: ['freshness-replay', 'freshness-controls', 'freshness-delivery'] }
  }
};
