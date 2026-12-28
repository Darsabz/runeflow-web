// The source snapshots, worker action records, and interpretations are separate.
// Tests attached to open items become observations only after the test has run.
const C = {
  asOf: '2026-11-30T16:00:00Z',
  levels: ['Draft', 'Suggest', 'Act with approval', 'Act and report'],
  actions: [
    {id:'inspect', label:'Read records', official:false},
    {id:'test', label:'Run a staging test', official:false},
    {id:'recommend', label:'Recommend a decision', official:false},
    {id:'official', label:'Change official records', official:true}
  ],
  workers: {
    beacon: {id:'beacon', name:'Beacon', role:'Cloud reliability engineer', icon:'pulse', about:'Checks whether services meet the promises made to their users.'},
    nova: {id:'nova', name:'Nova', role:'Infrastructure engineer', icon:'server', about:'Tests recovery, capacity, and file delivery in staging.'},
    muse: {id:'muse', name:'Muse', role:'Campaign strategist', icon:'pen', about:'Brings the customer’s experience and expected audience into each decision.'},
    ledger: {id:'ledger', name:'Ledger', role:'Cloud cost analyst', icon:'chart', about:'Checks the cost and terms of capacity and verifies the financial evidence behind release decisions.'}
  },
  priorities: {
    freshness: {
      id:'freshness', title:'Credit updates for lenders', state:'needs', deadline:'2026-11-30', stakes:3,
      stakesLabel:'A lender can make a credit decision using the wrong balance.',
      what:'Some recent payments reach lenders late, so a borrower can appear to owe money they have already paid.',
      decision:'Hold the next lender update, release verified files only, or release every file once it passes?',
      recommendation:'Hold the update until the team can show every file sent to lenders has the latest balance.',
      confidence:'Medium', confidenceWhy:'The team has located the delay. It still needs to prove that older balances stay out of the release.',
      whatLogs:['credit-lender-receipt','credit-delivery'], decisionLogs:['credit-test-register'],
      recommendationWorker:'beacon', recommendationLogs:['credit-delivery','credit-feeds','credit-test-register'],
      workers:['beacon','nova','muse'],
      lens:[
        {title:'Credit risk policy v3', criteria:['A lender must receive the most recent accepted change for each account.', 'An older change arriving late must never replace a newer balance.']},
        {title:'Release safety checklist', criteria:['Hold back every file with an unresolved balance.', 'The release owner must approve publishing any lender file.']}
      ],
      options:[
        {id:'hold', label:'Hold', next:'Keep the lender update on hold and assign Nova to check the order of updates in staging.', followUpCheck:'credit-file-order', state:'working', recommended:true},
        {id:'verified-only', label:'Release verified files only', next:'Prepare a verified-only file list. The release owner must approve that list after the file test passes.', state:'working', official:true},
        {id:'release-all', label:'Release all', next:'Prepare the full release for sign-off. Every balance must pass the file test before the release owner approves publishing.', state:'working', official:true}
      ],
      settled:[
        {id:'credit-lender-view', text:'A lender saw an old balance after the payment had posted.', worker:'muse', logs:['credit-lender-receipt']},
        {id:'credit-concentration', text:'North and East account for most of the late updates.', worker:'beacon', logs:['credit-feeds','credit-delivery']},
        {id:'credit-overlap', text:'The two sources can update the same borrower’s file.', worker:'nova', logs:['credit-test-register']}
      ],
      open:[{
        id:'credit-file-order', text:'Can an older payment change overwrite a newer balance?', worker:'nova', due:'2026-12-01',
        resolve:'Nova can replay overlapping updates out of order and compare every staged balance to the latest source version by Dec 1.', logs:[],
        test:{
          source:'Lender-file staging replay · F-17', read:'Masked fixture F-17 with two overlapping borrower IDs, source sequence numbers, amounts, and a held file.',
          ran:'Replay the older changes last, then compare the proposed export with the latest accepted version and the hold list.',
          result:'Both exported files matched their latest accepted balances. The held file was absent from the staged export.',
          pass:true, settledText:'The staged export kept the latest balance for both test files and excluded the held file.',
          fixture:[
            {label:'Exported file IDs match the verified release list', observed:['A','B'], op:'eq', expected:['A','B']},
            {label:'Final version for each file matches its latest accepted change', observed:[8,4], op:'eq', expected:[8,4]},
            {label:'Final staged balances match the source balances', observed:[620,310], op:'eq', expected:[620,310]},
            {label:'Held files in the staged export', observed:0, op:'eq', expected:0}
          ],
          after:{
            what:'Lenders have seen late balances. The staging replay now shows that verified files can be separated from a held file.',
            decision:'Prepare the verified files for release, keep holding, or prepare the full update for sign-off?',
            recommendation:'Prepare the verified-only list for the release owner to check against the production records.',
            confidence:'Medium', confidenceWhy:'The masked replay passed. The release owner still needs to approve the actual files before publication.',
            options:[
              {id:'hold', label:'Hold', next:'Keep the lender update on hold. The release owner can reopen it after reviewing the evidence.', state:'done'},
              {id:'verified-only', label:'Release verified files only', next:'The release owner will compare the verified-only list with the production records and approve the proposed publication.', state:'done', recommended:true, official:true},
              {id:'release-all', label:'Release all', next:'The release owner must validate every file in the full update and approve publication.', state:'done', official:true}
            ]
          }
        }
      }],
      chart:{kind:'proportion', title:'Where late updates came from', unit:'updates', labels:['North and East','All late updates'], values:[704000,880000], worker:'beacon', logs:['credit-feeds','credit-delivery']}
    },
    payments: {
      id:'payments', title:'Payment continuity', state:'blocked', deadline:'2026-12-02', stakes:2,
      stakesLabel:'Customers could wait for payments if a region fails after the release.',
      what:'The bank must prove payments restart on time and every transfer posts once before it rolls out the new software.',
      decision:'Keep the release on hold for the file test, or move it to a later window?',
      recommendation:'Keep the release on hold until a witnessed recovery test meets the bank’s time limit.',
      confidence:'High', confidenceWhy:'The last exercise missed the limit. The updated software still needs a witnessed file test.',
      whatLogs:['payments-fixture','payments-clock'], decisionLogs:['payments-fixture'],
      recommendationWorker:'beacon', recommendationLogs:['payments-clock','payments-fixture'],
      workers:['beacon','nova','ledger'],
      lens:[
        {title:'Payments recovery standard', criteria:['Start timing at simulated region loss.', 'Stop only after new payments are accepted and the file comparison is complete.', 'Both steps must finish within 15 minutes.']},
        {title:'Ledger integrity gate', criteria:['Every input instruction must match exactly one posted payment for the same amount.', 'Payments Operations must witness the comparison and sign the result.']}
      ],
      options:[
        {id:'wait-test', label:'Wait for file test', next:'Nova and the Payments Operations witness need to return a timed comparison before the release owner can sign off.', state:'blocked', recommended:true},
        {id:'defer', label:'Defer release', next:'The release owner will choose a later rollout window. The witnessed file test is still required before release.', state:'done'}
      ],
      settled:[
        {id:'payments-late', text:'Payments resumed in the last exercise, but the full recovery missed the bank’s limit.', worker:'beacon', logs:['payments-clock']},
        {id:'payments-posted-once', text:'Every test instruction matched one posted payment for the correct amount.', worker:'ledger', logs:['payments-ledger']}
      ],
      open:[{
        id:'payments-file-test', text:'Can the new software restore payments and verify the file within the time limit?', worker:'nova', due:'2026-12-02',
        resolve:'Nova can run the file test with a Payments Operations witness and return the signed recovery time by Dec 2.', logs:[],
        test:{
          source:'Witnessed payments staging exercise · F-17', read:'Staged input manifest, duplicate-ID check, standby posting totals, and signed rehearsal timestamps.',
          ran:'Compare every input with its one matching posting and measure the time until both payment acceptance and reconciliation.',
          result:'All 12,000 test payments matched once. Acceptance resumed at minute 9 and reconciliation finished at minute 14, inside the 15-minute limit.',
          pass:true, settledText:'The witnessed staging run restored payments and verified every posting inside the bank’s time limit.', chartValues:[14,15],
          fixture:[
            {label:'Instructions matched exactly once', observed:12000, op:'eq', expected:12000},
            {label:'Amount mismatches', observed:0, op:'eq', expected:0},
            {label:'Minutes to resume payments', observed:9, op:'lte', expected:15},
            {label:'Minutes to finish the file comparison', observed:14, op:'lte', expected:15},
            {label:'Witness signed the run', observed:true, op:'eq', expected:true}
          ],
          after:{
            what:'The updated payments software has passed the bank’s recovery test in staging. The release owner can now consider rollout.',
            decision:'Prepare the tested software for release, or defer the rollout?',
            recommendation:'Send the witnessed result to the release owner for rollout sign-off.',
            confidence:'High', confidenceWhy:'The candidate passed in staging. The release owner still needs to confirm the production rollout window.',
            options:[
              {id:'prepare-rollout', label:'Prepare release', next:'The release owner will review the signed staging result and approve the rollout window.', state:'done', recommended:true, official:true},
              {id:'defer', label:'Defer release', next:'The release owner will select a later window and retain the witnessed result.', state:'done'}
            ]
          }
        }
      }],
      chart:{kind:'duration', title:'Time to restore and verify payments', unit:'minutes', labels:['Latest recovery test','Allowed time'], values:[47,15], worker:'beacon', logs:['payments-clock']}
    },
    streaming: {
      id:'streaming', title:'Live-event readiness', state:'working', deadline:'2026-12-04', stakes:1,
      stakesLabel:'The next commitment is the event-capacity reservation; the final is on Dec 5.',
      what:'The live final may attract more viewers than the service has handled in rehearsal, putting playback at risk at kickoff.',
      decision:'Prepare the extra event capacity, or keep the existing reservation?',
      recommendation:'Use the full-scale playback results before committing to the extra event capacity.',
      confidence:'Medium', confidenceWhy:'The demand forecast and the full-scale playback result answer different questions; the second is still missing.',
      whatLogs:['stream-playback','stream-forecast'], decisionLogs:['stream-price','stream-capacity'],
      recommendationWorker:'ledger', recommendationLogs:['stream-playback','stream-forecast','stream-price'],
      workers:['beacon','nova','muse','ledger'],
      lens:[
        {title:'Live playback standard', criteria:['Sustain the planned load for 30 minutes.', 'Fewer than 0.5% of playback starts may fail in either region.']},
        {title:'Event capacity terms', criteria:['Count signed capacity separately from supplier options.', 'Review the regional playback result before approving spend.']}
      ],
      options:[
        {id:'prepare-option', label:'Prepare extra capacity', next:'Ledger will prepare the capacity option for approval using the regional rehearsal results.', state:'working', recommended:true},
        {id:'keep-capacity', label:'Keep current reservation', next:'Keep the signed reservation. The event lead will use the rehearsal result to plan for peak demand.', state:'done'}
      ],
      settled:[
        {id:'stream-passing', text:'Both regions passed the last end-to-end playback rehearsal.', worker:'beacon', logs:['stream-playback']},
        {id:'stream-forecast', text:'The higher audience figure is a planning forecast.', worker:'muse', logs:['stream-forecast']},
        {id:'stream-option', text:'Extra event capacity is available under a separate unsigned option.', worker:'ledger', logs:['stream-price','stream-capacity']}
      ],
      open:[{
        id:'stream-full-rehearsal', text:'Will playback hold up at the forecast peak in both regions?', worker:'nova', due:'2026-12-01',
        resolve:'Nova can run the two-region rehearsal at the forecast peak and return both playback scorecards by Dec 1.', logs:[],
        test:{
          source:'Full-scale staging rehearsal · regional scorecards', read:'The staged forecast-peak load and the East and West player-start counters.',
          ran:'Check simultaneous stream load, run length, and failed starts separately in each region.',
          result:'The staging rehearsal sustained 24M simultaneous streams for 30 minutes. East recorded 0.28% failed starts and West 0.34%, below the 0.5% limit in both regions.',
          pass:true, settledText:'Both regions passed the forecast-peak rehearsal under the playback start limit.', chartValues:[24,24],
          fixture:[
            {label:'Millions of simultaneous test streams', observed:24, op:'gte', expected:24},
            {label:'Minutes at peak load', observed:30, op:'gte', expected:30},
            {label:'East failed starts in basis points (under 50)', observed:28, op:'lte', expected:49},
            {label:'West failed starts in basis points (under 50)', observed:34, op:'lte', expected:49}
          ],
          after:{
            deadline:'2026-12-02',
            what:'Both regions passed playback at forecast demand in staging. Event-weekend reservations are still short of that tested capacity.',
            decision:'Prepare the extra event capacity for approval, or keep the existing reservation?',
            recommendation:'Prepare the supplier option for Finance so the signed event reservation can cover the tested peak.',
            confidence:'High', confidenceWhy:'The performance test passed; actual turnout on Dec 5 is still a forecast.'
          }
        }
      }],
      chart:{kind:'range', title:'Rehearsed playback capacity', unit:'million streams', labels:['Passed in rehearsal','Planning target'], values:[18,24], worker:'beacon', logs:['stream-playback','stream-forecast']}
    }
  },
  logs: {
    'credit-delivery': {
      id:'credit-delivery', priority:'freshness', worker:'beacon', at:'2026-11-24T09:20:00Z',
      sourceId:'credit-delivery-ledger', source:'Daily lender delivery ledger · Nov 24',
      sourceText:'Reporting window closed at 08:00 UTC. Accepted updates: 40,000,000. Visible to lenders in 15 minutes: 39,120,000. Service target: 99.5%.',
      read:'Accepted update IDs and the first time each was visible to a lender.',
      ran:'Joined intake IDs to lender-query receipts and counted updates that missed the 15-minute window.',
      result:'880,000 updates arrived late. Delivery inside the window was 97.8%.'
    },
    'credit-feeds': {
      id:'credit-feeds', priority:'freshness', worker:'beacon', at:'2026-11-24T10:05:00Z',
      sourceId:'credit-feed-register', source:'Late update register by source · Nov 24',
      sourceText:'Late IDs from North and East combined: 704,000. All remaining sources: 176,000. Total late IDs: 880,000.',
      read:'The deduplicated set of late updates and the originating feed for each ID.',
      ran:'Grouped the late update IDs by originating feed and reconciled the total to the delivery ledger.',
      result:'North and East accounted for 704,000 of 880,000 late updates, or 80%.'
    },
    'credit-lender-receipt': {
      id:'credit-lender-receipt', priority:'freshness', worker:'muse', at:'2026-11-25T11:40:00Z',
      sourceId:'lender-support-receipt', source:'Lender support case · masked receipt',
      sourceText:'Masked case C-41. Payment accepted at 09:03 UTC. Lender inquiry returned the prior balance at 09:18. The reduced balance first appeared at 09:24.',
      read:'A masked lender inquiry and the matching payment acceptance and publication receipts.',
      ran:'Compared the accepted payment time with the lender’s displayed balance and subsequent corrected balance.',
      result:'The lender saw the prior balance after the payment was accepted; the reduced balance appeared 21 minutes after acceptance.'
    },
    'credit-test-register': {
      id:'credit-test-register', priority:'freshness', worker:'nova', at:'2026-11-30T14:18:00Z',
      sourceId:'credit-stage-register', source:'Lender release test register · Nov 30',
      sourceText:'Fixture F-17 contains overlapping updates and a withheld ID. The same signed file-comparison fixture is required in the payments recovery test. Release controls require latest-version checks and human sign-off. Replay result: pending.',
      read:'Masked input IDs for the North and East feeds, the release controls, and the staging fixture manifest.',
      ran:'Matched the feed IDs to the shared file index and checked the release-test register for a completed replay.',
      result:'Both feeds can change the same credit file. The register contained no completed replay for the proposed release.'
    },
    'payments-clock': {
      id:'payments-clock', priority:'payments', worker:'beacon', at:'2026-11-24T14:15:00Z',
      sourceId:'payments-exercise-register', source:'Witnessed recovery exercise · Nov 24',
      sourceText:'Start: region loss at 10:00 UTC. Standby online: 10:07. First accepted payment: 10:18. File comparison complete: 10:47. Allowed end-to-end recovery: 15 minutes.',
      read:'The independent witness timestamps and the bank’s recovery limit.',
      ran:'Measured elapsed time from region loss to the later of payment acceptance and completed reconciliation.',
      result:'Full recovery took 47 minutes, 32 minutes over the 15-minute limit.'
    },
    'payments-ledger': {
      id:'payments-ledger', priority:'payments', worker:'ledger', at:'2026-11-24T15:10:00Z',
      sourceId:'payments-staging-manifest', source:'Test payment comparison · Nov 24',
      sourceText:'Input: 12,000 unique instructions. Standby posting matches: 12,000. Missing: 0. Duplicate postings: 0. Amount mismatches: 0. Comparison end: 10:47 UTC.',
      read:'The exercise input manifest and the matched postings in the standby ledger extract.',
      ran:'Reconciled the signed comparison totals and checked missing IDs, duplicates, and amount mismatches.',
      result:'All 12,000 test instructions matched once, for the correct amount.'
    },
    'payments-fixture': {
      id:'payments-fixture', priority:'payments', worker:'nova', at:'2026-11-30T15:20:00Z',
      sourceId:'payments-release-gate', source:'Payments release test register · Nov 30',
      sourceText:'Release candidate awaits a witnessed, timed file test. Use signed fixture F-17 shared with the lender release review. Measure payment acceptance and the final comparison. Witnessed result: pending.',
      read:'The candidate’s release gate, accepted file-comparison fixture, and witness register.',
      ran:'Checked the test manifest against the required fixture and searched for a witnessed result on this candidate.',
      result:'The fixture is specified, but the new file test has no witnessed result. Release sign-off is blocked.'
    },
    'stream-playback': {
      id:'stream-playback', priority:'streaming', worker:'beacon', at:'2026-11-24T17:20:00Z',
      sourceId:'stream-playback-r7', source:'Regional playback scorecards · rehearsal R7',
      sourceText:'Run R7. Peak concurrency: 18,000,000 for 30 minutes. Failed playback starts: East 0.31%, West 0.39%. Required: below 0.5% per region.',
      read:'Player starts, failures, concurrency, and run duration for both regions.',
      ran:'Recomputed each region’s failed-start rate at the sustained peak and compared it with the playback standard.',
      result:'Both regions passed at 18 million simultaneous streams for 30 minutes.'
    },
    'stream-forecast': {
      id:'stream-forecast', priority:'streaming', worker:'muse', at:'2026-11-25T09:12:00Z',
      sourceId:'stream-audience-model', source:'Final audience planning workbook · Nov 25',
      sourceText:'Comparable broadcasts: 3. Base case: 21M simultaneous streams. High case used for rehearsal: 24M. Audience split: East 60%, West 40%. Status: forecast.',
      read:'Audience arrival curves from three comparable finals and the current planning workbook.',
      ran:'Compared the base and high-demand planning cases with their source events and recorded the high case separately from tested capacity.',
      result:'24 million simultaneous streams is the high-demand planning case. It is a forecast, not an observed audience.', ruleIds:['forecast-rule']
    },
    'stream-capacity': {
      id:'stream-capacity', priority:'streaming', worker:'nova', at:'2026-11-25T10:40:00Z',
      sourceId:'stream-reservations', source:'Regional capacity reservations · Nov 25',
      sourceText:'Signed event reservations: East 12M, West 8M stream equivalents. Supplier option: East 2.4M, West 1.6M. The optional event capacity is unsigned.',
      read:'Signed reservations and optional allocations by region.',
      ran:'Added the signed capacity across regions and checked optional capacity separately against the 24M planning target.',
      result:'The signed reservations cover 20M stream equivalents. The optional 4M would bring the total to 24M.'
    },
    'stream-price': {
      id:'stream-price', priority:'streaming', worker:'ledger', at:'2026-11-30T13:40:00Z',
      sourceId:'stream-commercial-terms', source:'Supplier terms · rehearsal and event capacity',
      sourceText:'Rehearsal quote: up to $240,000. Separate event-weekend option: $1.8 million for 4M additional stream equivalents. Option expires Dec 2 at 17:00 UTC. Event option signature: pending.',
      read:'The supplier’s rehearsal quote, event-capacity option, expiry, and signature field.',
      ran:'Separated the rehearsal cost from the event commitment and checked the event option for a signature.',
      result:'The $1.8M event option remains unsigned. It expires Dec 2, ahead of the Dec 4 launch review.'
    }
  },
  rules:[{
    id:'forecast-rule', priority:'streaming', text:'Treat audience projections as planning assumptions until a playback test verifies capacity.',
    author:'Dariush', date:'2026-11-23', origin:'Live final · choose the audience rehearsal target', tags:['forecast','capacity'], action:'inspect', worker:'muse'
  }],
  dependencies:[{
    from:'freshness', to:'payments', label:'Shared file test', detail:'Both release reviews use the signed F-17 file-comparison fixture. The credit review checks update order; the bank checks posting accuracy and recovery time.',
    logIds:['credit-test-register','payments-fixture']
  }]
};
