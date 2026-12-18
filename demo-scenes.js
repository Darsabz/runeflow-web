// Fictional presentation data only. No app integrations, model calls, or desktop engine.
export const scenarios = {
 trip: {
  label: 'The group chat trip', icon: '✳', quote: '“Can someone just plan it?”', subtitle: 'From 47 messages to a weekend that works.',
  prompt: 'Get this trip out of the group chat. Four friends, one weekend, nobody wants to be the planner.',
  context: 'Group chat · saved stays · shared calendar', outcome: 'A weekend everyone can say yes to.',
  apps: [['chat','Messages','◌'],['stays','Stays','⌂'],['budget','Budget','▦'],['calendar','Calendar','▤'],['plan','Weekend plan','✳']],
  steps: [
   ['chat','Finding what everyone actually wants','Reading the sample chat: four people, Friday after work, a coast weekend, and a $400 budget each.'],
   ['stays','Opening the places you saved','Comparing three fictional stays. The cheapest room is not always the cheapest weekend.'],
   ['budget','Doing the boring math','Splitting the stay four ways and including transport, food, and activities.'],
   ['calendar','Making the timing work','Keeping Friday’s workday clear and fitting the weekend around your preferences.'],
   ['plan','The group chat finally has a plan','A budget, an itinerary, and a message ready for your review. Nothing has been booked or sent.']
  ],
  changes: [['budget','Keep it under $280 each'],['late','Nothing before 10'],['adventure','More adventure, less sitting']],
  why: 'The total matters more than the nightly price. Changing the budget updates the stay, activities, itinerary, and group message together.',
  artifacts: [['plan','Weekend plan'],['budget','Split budget'],['calendar','Shared itinerary']],
  defaultApp: 'chat'
 },
 launch: {
  label: 'The midnight idea', icon: '✦', quote: '“I keep saying I’ll start.”', subtitle: 'From a messy note to your first launch.',
  prompt: 'I make posters after class. Turn these designs and my messy notes into a first drop I can actually show people.',
  context: 'Notes · design folder · site preview · social draft', outcome: 'Your idea, out of your head.',
  apps: [['notes','Notes','▧'],['files','Designs','▣'],['site','Your first site','◈'],['social','Launch post','◎'],['launchkit','Launch kit','✦']],
  steps: [
   ['notes','Starting with your idea, not a blank page','Picking out the audience, the three poster designs, and what a small first launch needs.'],
   ['files','Bringing your work together','Organizing the three sample designs into a coherent first collection.'],
   ['site','Giving the idea somewhere to live','Assembling an interactive sample storefront. Change the name or art direction and see the page update.'],
   ['social','Making something you would actually post','Preparing a matching launch post and a simple first-customer plan.'],
   ['launchkit','You have something to show people','A site preview, a social draft, and a short launch checklist. No site or post has been published.']
  ],
  changes: [['bold','Make it louder'],['quiet','Make it more minimal'],['campus','Start with people on campus']],
  why: 'A small first collection is easier to explain and test. The name, visual direction, storefront, and social draft stay consistent when you change your mind.',
  artifacts: [['site','Site preview'],['social','Launch post'],['launchkit','First-customer plan']],
  defaultApp: 'notes'
 },
 week: {
  label: 'The impossible week', icon: '◷', quote: '“How am I doing all of this?”', subtitle: 'Classes. A job. Deadlines. Still a life.',
  prompt: 'My deadlines are in three places. I work two shifts. Build a week I can actually follow, and leave room to be a person.',
  context: 'Course portal · syllabi · work shifts · calendar', outcome: 'A week with room to breathe.',
  apps: [['portal','Course portal','▤'],['shifts','Work & life','◷'],['week','Your week','▦'],['today','Today','☀'],['weekplan','Your plan','✓']],
  steps: [
   ['portal','Finding the things that cannot slip','Pulling four study tasks and their deadlines from fictional course materials.'],
   ['shifts','Remembering you have a life','Keeping your classes, work shifts, and Thursday dinner in place.'],
   ['week','Giving the work a place to happen','Fitting six hours of study around fixed commitments, before each deadline.'],
   ['today','Making the next step obvious','Breaking the design project into a useful first session instead of another vague to-do.'],
   ['weekplan','A plan that bends when life happens','Change a shift, protect your evenings, or miss a session. The sample calendar rebuilds around it.']
  ],
  changes: [['evenings','Keep study before 5'],['shift','I picked up a Wednesday shift'],['missed','I missed Tuesday']],
  why: 'Deadlines are constraints, not a schedule. This demo places specific study blocks around fixed commitments and moves them when your availability changes.',
  artifacts: [['week','Working calendar'],['today','First study session'],['weekplan','Deadline checklist']],
  defaultApp: 'portal'
 }
};
export function initialState(id) {
 return id==='trip'?{budget:400,late:false,adventure:false}:id==='launch'?{name:'NIGHT SCHOOL',style:'electric',campus:false,print:'orbit'}:{evenings:false,shift:false,missed:false};
}
export function tripPlan(s){
 const stay=s.budget<342?'studio':'house';
 const lodging=stay==='studio'?120:180, transport=48, food=stay==='studio'?66:78;
 const available=s.budget-lodging-transport-food;
 const activity=s.adventure?(available>=64?64:0):(available>=36?36:0);
 const activityName=s.adventure?(activity?'Kayak the cove':'Coastal trail & lookout'):(activity?'Beach picnic & bike hire':'Beach picnic & a long walk');
 const total=lodging+transport+food+activity;
 return {stay,name:stay==='studio'?'The little harbor apartment':'The house by the dunes',lodging,transport,food,activity,activityName,total,group:total*4,headroom:s.budget-total,start:s.late?'10:30':'09:00',
  days:[['FRIDAY','18:30','Meet after work. One car, one playlist.'],['FRIDAY','20:00','Check in. Easy dinner together.'],['SATURDAY',s.late?'10:30':'09:00',s.late?'Slow coffee. Nobody sets an alarm.':'Coffee, breakfast, and a fresh start.'],['SATURDAY',s.late?'12:00':'10:30',activityName+'.'],['SATURDAY','18:30','Sunset, snacks, and zero reservations.'],['SUNDAY',s.late?'10:30':'09:30','Breakfast, pack up, head home by 15:00.']]};
}
export function launchPlan(s){
 const name=(s.name.trim()||'NIGHT SCHOOL').slice(0,28);
 const palettes={electric:{accent:'#d6ff60',back:'#27205b',headline:'Your walls called.\nThey want a personality.',tag:'Art for the after hours.'},bold:{accent:'#ff724f',back:'#f3ff54',headline:'Small room.\nBig main-character energy.',tag:'Not another blank wall.'},quiet:{accent:'#c8d3c1',back:'#f3f1eb',headline:'A little space.\nA little more you.',tag:'Make room for good things.'}};
 return {name,...palettes[s.style],audience:s.campus?'For the room you make your own.':'For people who refuse boring walls.',channel:s.campus?'Campus friends & creative societies':'Your creative circle & social feed',caption:`Meet ${name}. Three poster designs. One first drop. ${s.campus?'Made for dorm rooms, shared apartments, and people making a space their own.':'Made after hours, for spaces that deserve some personality.'} Which one would you put on your wall?`,next:s.campus?'Show the collection to a campus creative society. Ask which print they would actually hang.':'Show three people the collection. Ask which print they would actually hang.'};
}
export const days=['Mon','Tue','Wed','Thu','Fri'];
export const tasks=[
 {id:'design',name:'Design project · first draft',course:'Design',duration:120,day:0,start:14*60,dueDay:2,due:17*60},
 {id:'reading',name:'Psychology · reading notes',course:'Psychology',duration:60,day:1,start:11*60,dueDay:4,due:12*60},
 {id:'stats',name:'Statistics · problem set',course:'Statistics',duration:90,day:2,start:18*60,dueDay:3,due:12*60},
 {id:'polish',name:'Design project · final pass',course:'Design',duration:90,day:2,start:14*60,dueDay:4,due:12*60}
];
export function weekPlan(s){
 const fixed=[{day:0,start:600,end:660,name:'Psychology',kind:'class'},{day:2,start:600,end:660,name:'Psychology',kind:'class'},...[1,3].flatMap(day=>[{day,start:540,end:600,name:'Design seminar',kind:'class'},{day,start:780,end:840,name:'Statistics',kind:'class'}]),{day:1,start:960,end:1200,name:'Café shift',kind:'work'},{day:4,start:900,end:1140,name:'Café shift',kind:'work'},{day:3,start:1080,end:1200,name:'Dinner with friends',kind:'life'}];
 if(s.shift)fixed.push({day:2,start:780,end:1020,name:'Extra café shift',kind:'work'});
 const study=[];const unscheduled=[];
 for(const t of tasks){
  const earliest=s.missed?2:0;
  // A missed Tuesday changes only unfinished work: Monday's draft remains in place.
  const minDay=s.missed&&t.id!=='design'?earliest:0;
  const fits=(day,start)=>day>=minDay&&start>=540&&start+t.duration<=(s.evenings?1020:1260)&&(day<t.dueDay||day===t.dueDay&&start+t.duration<=t.due)&&![...fixed,...study].some(b=>b.day===day&&start<b.end&&start+t.duration>b.start);
  const candidates=[[t.day,t.start]];
  const order=[t.day,...[0,1,2,3,4].filter(d=>d!==t.day&&d>=t.day),...[0,1,2,3,4].filter(d=>d<t.day)];
  for(const d of order)for(let start=600;start<=1200;start+=30)candidates.push([d,start]);
  const slot=candidates.find(([d,start])=>fits(d,start));
  if(slot)study.push({...t,day:slot[0],start:slot[1],end:slot[1]+t.duration,kind:'study',moved:slot[0]!==t.day||slot[1]!==t.start});else unscheduled.push(t);
 }
 return {fixed,study,unscheduled,blocks:[...fixed,...study].sort((a,b)=>a.day-b.day||a.start-b.start),minutes:study.reduce((n,b)=>n+b.duration,0),moved:study.filter(b=>b.moved).length};
}
export function clock(n){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
