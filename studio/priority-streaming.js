// Illustrative operating records for a media enterprise preparing a live final.
const STREAMING_PRIORITY = {
  id: 'streaming',
  shortName: 'Live-event readiness',
  sector: 'Media & streaming',
  icon: 'layers',
  title: 'Keep the live final on air at peak demand',
  metric: 'Peak load sustained in rehearsal',
  value: 18000000,
  target: 24000000,
  unit: 'concurrent streams',
  unitSingular: 'concurrent stream',
  unitFormat: 'count',
  targetDirection: 'higher',
  baseline: 10000000,
  series: [10000000, 12000000, 15000000, 18000000],
  labels: ['Nov 3', 'Nov 10', 'Nov 17', 'Nov 24'],
  period: 'Nov 3–24, 2026',
  asOf: '2026-11-24',
  goalDate: '2026-12-02',
  goalLabel: 'Launch sign-off target',
  outcomeLabel: 'Passing rehearsal',
  sourceHint: 'Rehearsal run ID and regional playback scorecards',
  status: '6M still to test',
  headline: 'Can the final handle 24 million simultaneous streams?',
  summary: 'The largest passing rehearsal sustained 18 million streams. Leadership needs a full-scale result before signing off on the December 5 live final.',
  decision: "Should we fund a rehearsal for 24 million simultaneous streams?",
  decisionBy: '2026-11-27',
  projectAction: 'Request rehearsal plan',
  decisionFinding: 'The final could draw 24 million simultaneous streams, compared with 18 million in the largest passing rehearsal.',
  decisionRationale: "The separate $1.8M option for extra event capacity expires December 2.",
  recommendation: 'Fund the November 30 rehearsal up to $240,000. Review playback in both regions before committing to extra capacity.',
  projectMandate: "Prepare the rehearsal plan for Finance. Compare tested playback with expected demand, identify the extra capacity needed in each region, and specify what Finance should request before buying event capacity.",
  deliverable: {
    title: "Live final rehearsal plan",
    purpose: "Give Finance the test plan and price for a 24-million-stream rehearsal ahead of the December 5 final.",
    finding: "Playback passed at 18M simultaneous streams. The high-demand forecast is 24M, while the event reservations on file cover 20M.",
    recommendation: "Back the November 30 full-scale rehearsal, quoted at up to $240,000. Use its regional playback results to decide separately on the $1.8M capacity option.",
    owner: "Finance approver and live-event lead",
    nextStep: "Finance reviews the quote and confirms availability with the supplier. Site Reliability needs to test 24M streams for 30 minutes, with fewer than 0.5% failed starts in each region.",
    decisionLabel: "Choose a rehearsal plan",
    options: [
      {id: "back-rehearsal", label: "Back the full-scale rehearsal", nextStep: "Send the quote to Finance to confirm the supplier slot. Ask Site Reliability for the two regional playback scorecards before the December 2 capacity decision."},
      {id: "defer-rehearsal", label: "Defer rehearsal funding", nextStep: "Ask the live-event lead for an alternative launch plan that accounts for the 6M streams above the largest passing test."},
    ],
    requiredSources: ["streaming-rehearsal", "streaming-capacity", "streaming-forecast", "streaming-option"],
  },
  prospect: 'A passing full-scale rehearsal would give leadership evidence for its event-capacity decision. A failed or incomplete run would leave time to revise the launch plan.',
  question: 'How much of the forecast audience has the service actually handled?',
  story: {
    headline: 'Can the live final handle 24 million simultaneous streams?',
    summary: 'The December 5 final could draw 24 million simultaneous streams. The last rehearsal sustained 18 million, or 75% of the planning target, with playback starts inside the agreed limit in both regions.',
    implication: 'Leadership has until November 27 to book a $240,000 full-scale rehearsal. Its results inform a separate $1.8 million event-capacity decision on December 2.',
    sources: 'Why the next 6M streams need a rehearsal'
  },
  syntheses: [
    {sources:['streaming-rehearsal','streaming-capacity','streaming-forecast','streaming-option'], text:'The team reconciled the 24M planning case with an 18M passing test and 20M in confirmed reservations. The supplier can offer the remaining 4M. Leadership can fund the $240,000 full-scale rehearsal by November 27 and use its playback scorecards to decide on the $1.8M event option by December 2.'},
    {sources:['streaming-rehearsal','streaming-capacity'], text:'The rehearsal demonstrated 18M concurrent streams. The two regional reservations cover 20M on paper. Reaching the 24M planning target requires written confirmation of another 4M and an end-to-end rehearsal across both regions.'},
    {sources:['streaming-rehearsal','streaming-forecast'], text:'The high-demand planning case is 24M concurrent streams. The service has demonstrated 18M under the playback start limit, leaving another 6M streams to test.'}
  ],
  teams: [
    {name:'Site reliability', worker:'w-cloud-sre', contribution:'Both regions passed at 18M concurrent streams. The 24M test is outstanding.', evidence:'streaming-rehearsal'},
    {name:'Platform engineering', worker:'w-infra', contribution:'Confirmed regional reservations cover 20M streams. The supplier offered another 4M.', evidence:'streaming-capacity'},
    {name:'Audience analytics', worker:'w-marketing', contribution:'The forecast puts the central estimate at 21M and the high-demand planning case at 24M.', evidence:'streaming-forecast'},
    {name:'FinOps', worker:'w-finops', contribution:'A $240,000 rehearsal quote expires November 27. A separate $1.8M event option expires December 2.', evidence:'streaming-option'}
  ],
  evidence: [
    {
      id:'streaming-rehearsal', title:'Two-region playback rehearsal', worker:'w-cloud-sre', kind:'Playback scorecard', date:'2026-11-24',
      source:'Beacon · Live-event rehearsal register and regional player logs',
      finding:'The November 24 run sustained 18M concurrent synthetic streams for 30 minutes across East and West. Failed starts were 0.31% of playback attempts in East and 0.39% in West. Each region must stay below 0.5% during the 30-minute peak window.',
      limitation:'The run covers the tested device mix and load. At 24M, failure rates in both regions remain unknown.',
      nextStep:'Record sustained concurrency and regional start failures throughout the full-scale run before signing the launch recommendation.',
      plan:{
        title:'Confirm the audience level that passed rehearsal',
        method:'Match the concurrency trace to the start-attempt counts in each region for the same 30-minute window.',
        observation:'At 18M concurrent streams, 0.31% of starts failed in East and 0.39% in West. Both regions met the limit for that rehearsal.',
        interpretation:'The November 24 run establishes the current readiness measure. A 24M run with the event device mix would test the remaining margin.',
        nextStep:'Give the platform team the tested load profile and the regional acceptance criteria for the November 30 slot.',
        lesson:'Pair each passing concurrency figure with its duration, player mix and regional playback results.'
      }
    },
    {
      id:'streaming-capacity', title:'Regional delivery reservations', worker:'w-infra', kind:'Capacity ledger', date:'2026-11-24',
      source:'Nova · Delivery partner reservation ledger and test-environment allocation',
      finding:'The event ledger confirms 12M stream equivalents in East and 8M in West. A delivery partner offered another 2.4M in East and 1.6M in West. Together these allocations would cover the 24M planning case at its 60/40 regional split.',
      limitation:'The extra 4M is an option. Contracted allocations alone cannot demonstrate the playback experience when viewers join together.',
      nextStep:'Obtain written confirmation of rehearsal capacity in each region and confirm the event-weekend option can be exercised after the rehearsal.',
      plan:{
        title:'Reconcile regional capacity against the event forecast',
        also:['streaming-rehearsal'],
        method:'Add the confirmed and optional regional allocations separately and match them to the target split.',
        observation:'East and West hold 20M confirmed stream equivalents in total. The proposed 4M extension would bring them to 14.4M and 9.6M respectively.',
        interpretation:'The offer can close the regional reservation gap. Player measurements from the full-scale rehearsal are still needed.',
        nextStep:'Give the rehearsal owner the regional allocation sheet and obtain the partner’s written test-slot confirmation.',
        lesson:'Record each region’s confirmed reservation, optional capacity and tested load before combining fleet totals.'
      }
    },
    {
      id:'streaming-forecast', title:'Final audience and arrival forecast', worker:'w-marketing', kind:'Audience forecast', date:'2026-11-23',
      source:'Muse · Audience planning workbook and comparable live-event arrival curves',
      finding:'The forecast uses three comparable broadcasts. It projects 21M concurrent streams in the base case and 24M in the high-demand case adopted for launch planning. The model allocates 60% to East and 40% to West.',
      limitation:'The comparison events have different audiences and start times. A forecast cannot establish either actual turnout or service capacity.',
      nextStep:'Hand the regional arrival curves and device mix to the rehearsal owner and refresh the outlook at launch sign-off.',
      plan:{
        title:'Translate the demand forecast into a rehearsal audience',
        also:['streaming-capacity'],
        method:'Check that the regional load split and join pattern in the proposed rehearsal match the planning workbook.',
        observation:'The 24M planning case calls for 14.4M streams in East and 9.6M in West. Its base case is 21M across both regions.',
        interpretation:'The two scenarios let leadership distinguish expected demand from the level it has chosen to cover.',
        nextStep:'Provide the regional arrival curves to Site reliability so the test reproduces the surge around the start of the final.',
        lesson:'Keep the audience forecast, approved planning target and measured playback capacity as three distinct figures.'
      }
    },
    {
      id:'streaming-option', title:'Rehearsal quote and event capacity option', worker:'w-finops', kind:'Commercial options', date:'2026-11-24',
      source:'Ledger · Vendor rehearsal quote and event-weekend pricing schedule',
      finding:'The supplier quoted up to $240,000 for the November 30 two-region rehearsal, bookable through November 27. Its separate $1.8M offer for 4M additional event-weekend stream equivalents expires on December 2. Neither offer has been accepted.',
      limitation:'These figures are quoted commitments. Actual expenditure depends on authorization and the signed terms.',
      nextStep:'Route the rehearsal quote for approval and schedule the event reservation decision after the playback scorecard is available.',
      plan:{
        title:'Stage the two spending decisions around the rehearsal',
        also:['streaming-capacity','streaming-forecast'],
        method:'Match the two quote deadlines to the test date, launch decision and scope of optional capacity.',
        observation:'The $240,000 rehearsal can be booked by November 27. Leadership has until December 2 to decide on the separate $1.8M event option.',
        interpretation:'The sequence leaves a decision window after the rehearsal. The test quote and event quote buy different services.',
        nextStep:'Send the finance approver the rehearsal quote, the supplier deadlines and the scorecard required for the second decision.',
        lesson:'When both test and event capacity have deadlines, preserve a decision window between the rehearsal and the commercial commitment.'
      }
    }
  ],
  answers: {
    risk:{text:'The 24M planning case exceeds the largest passing rehearsal by 6M streams. A surge at the start of the final could prevent viewers from joining. The available evidence does not establish how many viewers would experience a failure.',evidence:['streaming-rehearsal','streaming-forecast']},
    opportunity:{text:'The two vendor deadlines allow a full-scale rehearsal before the $1.8M event decision. A regional scorecard at 24M would show whether the extra capacity supports the intended playback experience.',evidence:['streaming-option','streaming-capacity','streaming-rehearsal']},
    next:{text:'Decide on the $240,000 rehearsal quote by November 27. For the November 30 run, use the 60/40 regional split and sustain 24M streams for 30 minutes. Return each region’s start-failure rate to leadership before the December 2 reservation deadline.',evidence:['streaming-option','streaming-forecast','streaming-rehearsal']}
  }
};
