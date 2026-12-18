// All people, accounts, messages, estimates and files below are demonstration fixtures.
export const sessions = {
 week: {
  label:'The week that won’t fit',line:'Watch a new shift collide with a deadline.',icon:'◷',
  request:'Plan my study time around classes and work. I need six hours, and Thursday dinner stays.',
  apps:[['portal','C','Courses'],['mail','M','Mail'],['calendar','17','Calendar'],['doc','D','Study plan']],
  beats:[
   ['portal','design','Reading four assignment deadlines','Courses → Design 201, Psychology 101, Statistics 210',4500],
   ['brief','deadline','Opening the actual assignment brief','Design first draft: Wednesday, 17:00. Final pass: Friday, 12:00.',5500],
   ['mail','rota','Checking the work rota','Two café shifts are fixed commitments, along with your classes.',5000],
   ['calendar','dinner','Finding the gaps in your calendar','Thursday dinner is protected. Study blocks must finish before their deadlines.',4500],
   ['calendar','polish','Placing six hours of study','Four blocks fit around your existing commitments.',5000],
   ['mail','newshift','A new shift just came in','Wednesday, 13:00–17:00. The plan has to change.',5500],
   ['calendar','polish','Moving the conflicting study block','Same deadline. A new time. Your dinner stays where it was.',6500],
   ['doc','typed','Writing a useful next step','A short session checklist, with links back to the course requirements.',6000],
   ['calendar','polish','Your week is ready to review','Six study hours placed. No overlapping blocks. Your coursework is still yours.',8000]
  ]
 },
 music: {
  label:'The release on your laptop',line:'Messy files → a mastering handoff you can review.',icon:'♫',
  request:'Get AFTERLIGHT ready to send to my mastering engineer. Organize the versions, check the budget, and draft the email.',
  apps:[['files','F','Files'],['notes','N','Notes'],['sheet','S','Budget'],['mail','M','Mail']],
  beats:[
   ['files','latest','Finding the newest mix','Four versions, a reference track, two cover directions, and your release notes.',4500],
   ['notes','brief','Reading your release notes','Keep the mix yours. Ask before spending or sending anything.',5000],
   ['files','latest','Organizing a handoff folder','Keep earlier versions in an archive. Put the newest export in the handoff.',4500],
   ['sheet','total','Checking the release budget','Adding the cost estimates you entered. No services are being purchased.',5000],
   ['mail','engineer','Reading the engineer’s requirements','24-bit WAV, reference track, track title, and a short written brief.',5500],
   ['files','missing','Spotting the missing piece','The WAV and reference are here. The written brief still needs to be created.',4500],
   ['doc','typed','Writing the mastering brief','Track, export details, reference, and your notes—ready to check.',6000],
   ['draft','typed','Drafting the handoff email','Three attachments. A clear request. The send stays with you.',7000],
   ['files','brief-file','Ready for your review','Files organized, costs checked, email drafted. Nothing sent or released.',8000]
  ]
 },
 night: {
  label:'Finally get everyone together',line:'Group chat → a budget and an unsent invitation.',icon:'✳',
  request:'Plan a Friday music night for twenty friends. Check the cost, put together the details, and draft an invite.',
  apps:[['messages','◌','Messages'],['notes','N','Notes'],['sheet','S','Budget'],['draft','M','Invitation']],
  beats:[
   ['messages','friday','Reading the actual conversation','Friday after 19:00 works for the three people who replied. The rest are unconfirmed.',5000],
   ['notes','brief','Pulling the details into one place','Twenty planned guests. Music first. Food, sound, and space need a budget.',4500],
   ['sheet','space','Comparing two venue options','Use the saved estimates: a listening room or a night at home.',4500],
   ['sheet','total','Adding up the whole evening','Space, food and soft drinks, sound. Show the total before committing.',5000],
   ['messages','budget','You change the budget','“Actually, keep the whole thing under $250.”',5000],
   ['sheet','total','Reworking the plan around your limit','Switch the space and food plan. Keep the sound. Check the numbers again.',6000],
   ['doc','typed','Putting the evening into words','Time, place, vibe, and what to bring. No invented RSVPs.',6000],
   ['draft','typed','Preparing the invitation','The guest list is a draft. Review the recipients before any send.',6000],
   ['notes','brief','A plan you can actually use','The budget, running order, and invitation agree. Nobody has been invited yet.',8000]
  ]
 }
};
export const assignments=[
 {id:'design',course:'DESIGN 201',name:'Visual identity · first draft',due:'Wed, Apr 16 · 17:00',effort:'2 hours',status:'Not submitted'},
 {id:'stats',course:'STATISTICS 210',name:'Problem set 04',due:'Thu, Apr 17 · 12:00',effort:'90 minutes',status:'Not submitted'},
 {id:'polish',course:'DESIGN 201',name:'Visual identity · final pass',due:'Fri, Apr 18 · 12:00',effort:'90 minutes',status:'Not submitted'},
 {id:'reading',course:'PSYCHOLOGY 101',name:'Chapter 6 · reading notes',due:'Fri, Apr 18 · 12:00',effort:'1 hour',status:'Not submitted'}
];
export const audioFiles=[
 ['afterlight_v03.wav','Mar 28, 22:14','46.2 MB','WAV audio','archive'],
 ['afterlight_v05.wav','Apr 02, 19:42','47.1 MB','WAV audio','archive'],
 ['afterlight_v06.wav','Apr 09, 23:06','48.4 MB','WAV audio','archive'],
 ['afterlight_v07.wav','Apr 14, 18:32','48.4 MB','WAV audio','latest'],
 ['reference_track.wav','Apr 10, 14:08','52.6 MB','WAV audio','reference'],
 ['cover_quiet.png','Apr 12, 20:14','2.1 MB','PNG image','cover'],
 ['cover_electric.png','Apr 12, 20:18','2.8 MB','PNG image','cover'],
 ['release_notes.txt','Apr 14, 18:40','1.2 KB','Text document','notes']
];
