import { stories, newState, planFor, days, clock } from './worker-data.js?v=personal1';

const $ = s => document.querySelector(s);
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let id='music', state=newState(id), phase=0, device='desktop', panel='activity', app='project', playing=false, timer=null, revision='', memory=[...stories[id].memory], copied=false;
let deviceChosen=false;
let motionPaused=motionQuery.matches;
const times=['MONDAY · A THOUGHT ON YOUR PHONE','LATER · BACK AT YOUR DESK','NEXT DAY · PROGRESS SINCE YOU LEFT','A MOMENT FOR YOUR JUDGMENT','YOUR NEXT CHAPTER'];
const icons={project:'◈',sources:'▤',memory:'◎'};
const iconLabel={music:'Release workspace',week:'Your week',night:'The gathering'};

function snapshotFocus(){
  const el=document.activeElement;
  if(!el || !el.closest('.demo-shell'))return null;
  if(el.id)return {id:el.id};
  for(const key of ['change','choice','removeMemory','app','panel','device','action'])if(el.dataset[key]!==undefined)return {key,value:el.dataset[key]};
  return null;
}
function restoreFocus(f){
  if(!f)return;
  const el=f.id?document.getElementById(f.id):[...document.querySelectorAll('.demo-shell button')].find(e=>e.dataset[f.key]===f.value);
  el?.focus({preventScroll:true});
}
function stop(){clearTimeout(timer);timer=null;playing=false;}
function completedTasks(){return phase===0?0:phase===1?1:phase===2?3:4;}
function cover(){return `<div class="cover-art ${state.choice==='electric'?'electric':''}" aria-label="${state.choice==='electric'?'Electric sky':'Quiet hours'} sample cover"><strong>${esc(state.name)}</strong><span>YOUR FIRST RELEASE · COVER DRAFT</span></div>`;}
function invitation(p){return `<div class="invite-art ${state.choice==='dancing'?'dancing':''}"><small>AN EVENING WITH YOUR PEOPLE</small><h4>${esc(state.name)}</h4><span>FRIDAY · 19:00—${p.end}<br>INVITATION DRAFT</span></div>`;}
function budget(p){return `<div class="budget-box"><div class="budget-title"><span>Sample budget</span><strong>$${p.total}<small style="font-size:8px;font-weight:400;color:#9fb38f"> / $${p.budget}</small></strong></div><div class="budget-track"><i style="width:${p.total/p.budget*100}%"></i></div><div class="budget-details">${p.costs.map(([k,v])=>`<span>${k} $${v}</span>`).join('')}</div></div>`;}
function taskList(p){return `<div class="task-tray">${p.tasks.map((t,i)=>`<div class="task-item ${i<completedTasks()?'done':''}"><span>${i<completedTasks()?'✓':'·'}</span>${esc(t)}</div>`).join('')}</div>`;}
function session(title,detail){return `<div class="next-session"><span aria-hidden="true">✦</span><div><strong>${title}</strong>${detail}</div></div>`;}
function memoryHtml(){return `${memory.length?memory.map((m,i)=>`<div class="memory-tile"><span aria-hidden="true">◇</span><span>${esc(m)}</span><button data-remove-memory="${i}" aria-label="Forget ${esc(m)}">Forget</button></div>`).join(''):'<p class="empty-memory">A clean slate. No saved preferences.</p>'}<p class="memory-note">Example memory in this page only. Forgetting a note removes it from the demo memory; your current plan stays as it is.</p>${memory.length<stories[id].memory.length?'<button class="restore-memory" data-action="restore-memory">Restore example memory</button>':''}`;}
function sourcesHtml(){return `<div class="canvas-label"><span>CONTEXT, IN ONE PLACE</span><span>FICTIONAL SOURCES</span></div><h4 class="project-title">The pieces behind the plan.</h4>${stories[id].sources.map(([a,b,c],i)=>`<div class="source-card"><span class="source-icon" aria-hidden="true">${['▤','◈','◷'][i]}</span><div><small>${esc(a)}</small><h4>${esc(b)}</h4><p>${esc(c)}</p></div></div>`).join('')}<p class="source-note">These are sample materials. No files or connected accounts are being read.</p>`;}
function musicHtml(p){
  const bars=Array.from({length:34},(_,i)=>`<i style="--h:${7+((i*17+11)%29)}px;--delay:-${i%7/5}s"></i>`).join('');
  return `<div class="canvas-label"><span>YOUR FIRST RELEASE</span><span>${phase>=3?'DRAFTS READY':'WORKSPACE PREVIEW'}</span></div><h4 class="project-title">${esc(state.name)}</h4><p class="project-subtitle">${p.summary}</p><div class="music-project">${cover()}<div class="track-details"><div class="audio-track"><div class="audio-file"><span>afterlight_v07.wav</span><span>ROUGH MIX</span></div><div class="waveform" aria-hidden="true">${bars}</div><div class="track-caption"><span>00:00</span><span>Visual preview · no audio</span></div></div>${budget(p)}</div></div>${session(state.coach?'Your next session. Your own ears.':'A mix review, ready when you are.',state.coach?'Compare the kick and bass at the same level. Make your call, then check the guide.':'Listen back. Pick three changes. Keep the choices yours.')}<p class="source-note">Illustrative costs only. No services purchased or music released.</p>`;
}
function weekHtml(p){return `<div class="canvas-label"><span>A WEEK THAT WORKS FOR YOU</span><span>${state.missed?'UPDATED WEDNESDAY':'SAMPLE WEEK'}</span></div><h4 class="project-title">${esc(state.name)}</h4><div class="calendar-top"><b>${p.minutes/60} hours of study · ${p.study.length} blocks</b><span>${p.moved?`${p.moved} ${p.moved===1?'block':'blocks'} moved`:'Dinner stays protected'}</span></div><div class="calendar-grid">${days.map((d,i)=>`<div class="calendar-day"><span>${d}</span>${p.blocks.filter(b=>b.day===i).map(b=>`<div class="calendar-block ${b.kind} ${b.moved?'moved':''}" title="${esc(b.name)} · ${clock(b.start)}–${clock(b.end)}"><b>${clock(b.start)}–${clock(b.end)}</b>${esc(b.name.replace('Design project · ','Design · ').replace('Psychology · ','Psych · ').replace('Statistics · ','Stats · '))}${state.missed&&b.id==='design'?' ✓':''}</div>`).join('')}</div>`).join('')}</div><div class="calendar-legend"><span>Study</span><span>Work</span><span>Life</span></div>${session(state.choice==='together'?'Think it through. Make it yours.':'Your next block, cleared for focus.',state.choice==='together'?'Start with your own rough design. Use prompts to explore why it works.':'Open the brief. Sketch three directions. Choose one to develop.')}`;}
function nightHtml(p){return `<div class="canvas-label"><span>THE NIGHT YOU MADE HAPPEN</span><span>INVITE DRAFT</span></div><h4 class="project-title">${esc(state.name)}</h4><p class="project-subtitle">Twenty friends. One good reason to put the phones down.</p><div class="night-project">${invitation(p)}<div class="event-details"><div class="event-line"><span>◷</span>Friday · 19:00–${p.end}</div><div class="event-line"><span>⌂</span>${p.venue}</div>${budget(p)}<p class="event-caption">${p.invite}</p></div></div>${session('The people part stays with you.','Invite draft ready. You choose the guest list and decide when to send.')}<p class="source-note">Fictional costs and availability. No invites sent or space booked.</p>`;}
function projectHtml(p){return id==='music'?musicHtml(p):id==='week'?weekHtml(p):nightHtml(p);}
function openingHtml(p){
  if(phase===0)return `<div class="opening-scene"><div class="canvas-label"><span>A GOAL, NOT ANOTHER TO-DO</span><span>DEMO INPUT</span></div><span class="opening-orb"><i></i><i></i><i></i></span><h4>That thing on your mind.</h4><blockquote>“${esc(stories[id].request)}”</blockquote><div class="context-chips">${stories[id].sources.map(([name])=>`<span>${esc(name)}</span>`).join('')}</div><p>One thought. A few scattered pieces.<br>A worker to help you keep going.</p><button class="opening-start" data-action="start">See what happens next <span>↗</span></button></div>`;
  return `<div class="assembly-scene"><div class="canvas-label"><span>YOUR WORKER IS GETTING ORIENTED</span><span>SCRIPTED SEQUENCE</span></div><h4 class="project-title">Making room for ${esc(state.name)}.</h4><p class="project-subtitle">The context, constraints, and next step come together.</p><div class="assembly-orbit" aria-hidden="true"><span class="assembly-center">✦</span><i>▤</i><i>◷</i><i>◇</i><b></b></div><div class="assembly-sources">${stories[id].sources.map(([a,b],i)=>`<div style="--order:${i}"><span>✓</span><strong>${esc(a)}</strong><small>${esc(b)}</small></div>`).join('')}</div><p class="source-note">${p.summary}</p></div>`;
}
function stageProject(p){return phase<2?openingHtml(p):projectHtml(p);}
function desktopHtml(p){return `<div class="desktop-device"><div class="desktop-chrome"><span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${iconLabel[id]}</span><span>SIMULATED DESKTOP</span></div><div class="desktop-content"><aside class="desktop-sidebar"><div class="workspace-name">${esc(state.name)}</div><div class="app-nav" role="group" aria-label="Sample desktop views">${['project','sources','memory'].map(a=>`<button data-app="${a}" aria-pressed="${app===a}"><span aria-hidden="true">${icons[a]}</span>${a==='project'?'The project':a==='sources'?'Source material':'Memory'}</button>`).join('')}</div><div class="sidebar-foot"><span>ONE CONTINUING GOAL</span><br>From a thought to<br>something in the world.</div></aside><div class="canvas">${app==='sources'?sourcesHtml():app==='memory'?'<div class="canvas-label"><span>MEMORY YOU CAN SEE</span><span>DEMO ONLY</span></div><h4 class="project-title">The little things it knows.</h4>'+memoryHtml():stageProject(p)}</div></div></div>`;}
function brief(p){
  if(phase===0)return {title:'A thought worth keeping.',text:stories[id].request};
  if(phase===1)return {title:'The pieces are coming together.',text:p.summary};
  if(phase===2)return {title:'Here’s what moved forward.',text:`${p.tasks[0]}. ${p.tasks[1]}. You’ll have one decision to make.`};
  if(phase===3)return {title:stories[id].decision,text:stories[id].decisionDetail};
  return {title:'Your next step is ready.',text:`${stories[id].next}. ${stories[id].followup}. This is a simulated check-in.`};
}
function phoneHtml(p){const b=brief(p);return `<div class="phone-stage"><div class="phone-device"><span class="phone-island" aria-hidden="true"></span><div class="phone-top"><span>9:41</span><span aria-hidden="true">▰</span></div><p class="phone-greeting">A little room for your life.</p><h4>${phase<2?'An idea.<br>A way forward.':phase===3?'One thing<br>for you.':'Good things<br>are moving.'}</h4><div class="phone-worker"><span class="small-orb"></span>Your personal worker</div><div class="phone-notification"><span class="mini-label">${esc(state.name)}</span><strong>${b.title}</strong><p>${b.text}</p>${id==='week'?`<div class="phone-visual"><div class="next-session"><span>◷</span><div><strong>${p.minutes/60} study hours placed</strong>${p.moved} ${p.moved===1?'block':'blocks'} moved · dinner protected</div></div></div>`:`<div class="phone-visual">${id==='music'?cover():invitation(p)}</div>`}</div><button class="phone-open" data-action="${phase===3?'review':'desktop'}">${phase===3?'Review the decision':'Continue on desktop'} <span aria-hidden="true">↗</span></button></div><div class="phone-context"><span class="mini-label">THE SAME GOAL. WITH YOU.</span><h4>Pick up where<br>life left off.</h4><p>${id==='week'?`${p.minutes/60} study hours, the same commitments, the same plan.`:`The same project. The same $${p.budget} limit. The same decisions.`} Nothing starts over when you switch screens.</p><div class="handoff-indicator"><i></i>Shared demo state</div></div></div>`;}
function wearableHtml(p){const b=brief(p);return `<div class="wearable-stage"><span class="wearable-label">A POSSIBLE FUTURE · GLASSES CONCEPT</span><div class="hud"><span class="mini-label"><span class="small-orb"></span> RUNEFLOW · ${esc(state.name)}</span><h4>${b.title}</h4><p>${phase===0?'Capture a thought in the moment. The same goal waits at your desk.':b.text}</p><button data-action="phone">Pick up on my phone ↗</button></div><span class="wearable-foot">Illustrative view only. No wearable product or live environment sensing.</span></div>`;}
function activityHtml(p){
  if(phase===3)return `<div class="decision-panel"><h4 class="decision-heading">${stories[id].decision}</h4><p class="decision-detail">${stories[id].decisionDetail}</p><div class="decision-options">${stories[id].options.map(([v,t,d])=>`<button class="decision-option" data-choice="${v}" aria-pressed="${state.choice===v}"><span class="radio" aria-hidden="true"></span><span><strong>${t}</strong><small>${d}</small></span></button>`).join('')}</div><button id="approve" class="approve">Use this direction in the demo ↗</button><p class="approval-note">Updates this sample plan only. Nothing is sent.</p></div>`;
  if(phase===4)return `<div class="finish-card"><span aria-hidden="true">✓</span><h4>It’s moving. You’re steering.</h4><p>${id==='music'?`Cover direction set. ${state.coach?'Your mixing session is yours to lead.':'Your mix review checklist is prepared.'}`:id==='week'?`Your next session has ${state.choice==='together'?'prompts to help you think':'a clear checklist and room to focus'}.`:`The ${state.choice==='listening'?'listening-night':'dance-floor'} invitation is drafted.`}</p><span class="mini-label">NEXT SIMULATED CHECK-IN</span><strong>${stories[id].followup}</strong><p>${stories[id].next}</p><button class="copy-plan" data-action="copy">Copy sample plan</button><span class="copy-status" role="status">${copied?'Copied':''}</span></div>`;
  return taskList(p)+`<p class="activity-note">${phase===0?'A goal can last longer than a conversation. Play the story to see what follows.':phase===1?'The setup is taking shape. You decide what to handle and what to keep for yourself.':'Imagine coming back to progress, with the important choice still waiting for you.'}</p>`;
}
function controlHtml(){return `<div class="control-rule"><span>✓</span><div>Prepare & organize<small>Plan, compare, sort and draft.</small></div></div><div class="control-rule"><span>◇</span><div>Ask before committing<small>Spending, sending, publishing and sharing.</small></div></div><div class="control-rule"><span>◎</span><div>Your work stays yours<small>Creative judgment, coursework and personal choices.</small></div></div><p class="memory-note">These illustrate the boundaries we’re designing for. This preview cannot take real actions.</p>`;}
function render(keepFocus=true){
  const f=keepFocus?snapshotFocus():null,p=planFor(id,state),s=stories[id];
  $('#story-picker').innerHTML=Object.entries(stories).map(([k,v])=>`<button class="story-option" data-story="${k}" aria-pressed="${id===k}"><span class="story-icon" aria-hidden="true">${v.icon}</span><span><strong>${v.label}</strong><small>${v.line}</small></span><span class="story-arrow" aria-hidden="true">↗</span></button>`).join('');
  document.querySelectorAll('[data-device]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.device===device));
  $('#scene-time').textContent=id==='week'?['MONDAY · YOUR WEEK, ALL AT ONCE','MONDAY · BACK AT YOUR DESK','MIDWEEK · A PLAN THAT CAN CHANGE',times[3],times[4]][phase]:times[phase];
  $('#scene-title').textContent=s.steps[phase];
  $('#scene-status').textContent=phase===3?'Needs you':phase===4?'Moving forward':phase===0?'Ready to begin':playing?'Working':'Preview paused';
  $('#device-stage').innerHTML=device==='desktop'?desktopHtml(p):device==='phone'?phoneHtml(p):wearableHtml(p);
  $('#goal-quote').textContent=`“${s.request}”`;
  $('#worker-status').textContent=phase===3?'One decision for you':phase===4?'The next step, remembered':playing?'Taking care of the setup':'Ready when you are';
  document.querySelectorAll('[data-panel]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.panel===panel));
  $('#worker-content').innerHTML=panel==='memory'?memoryHtml():panel==='control'?controlHtml():activityHtml(p);
  $('#change-controls').innerHTML=s.changes.map(([key,label])=>`<button class="change-button" data-change="${key}" aria-pressed="${!!state[key]}"><span class="toggle-track" aria-hidden="true"></span>${label}</button>`).join('');
  $('#change-status').textContent=revision;
  if(document.activeElement!==$('#goal-name'))$('#goal-name').value=state.name;
  $('#play').innerHTML=phase===4?'Play again <span aria-hidden="true">↺</span>':phase===3?'Review decision <span aria-hidden="true">↗</span>':playing?'Pause story <span aria-hidden="true">Ⅱ</span>':phase===0?'Play the story <span aria-hidden="true">▶</span>':'Continue story <span aria-hidden="true">▶</span>';
  $('#next').disabled=phase>=3;
  $('#scene-count').innerHTML=`<strong>0${phase+1}</strong> / 05`;
  $('#story-track').innerHTML=s.steps.map((t,i)=>`<div class="${i===phase?'current':i<phase?'done':''}" aria-label="${esc(t)}${i===phase?' · current scene':i<phase?' · complete':''}"></div>`).join('');
  document.body.classList.toggle('is-playing',playing);
  restoreFocus(f);
}
function advance(){
  if(phase>=3)return;
  phase++;
  app='project';
  if(!deviceChosen)device=phase===3?'phone':'desktop';
  if(phase===3){stop();panel='activity';}
  render(false);
}
function queue(){
  clearTimeout(timer);
  if(!playing || phase>=3)return;
  timer=setTimeout(()=>{advance();if(playing)queue();},4800);
}
function switchDevice(next){deviceChosen=true;device=next;render();}
function review(){stop();panel='activity';render(false);$('#approve')?.focus({preventScroll:true});$('#worker-content').scrollIntoView({behavior:motionPaused?'instant':'smooth',block:'nearest'});}
function changed(message){
  stop();copied=false;revision=message;
  if(phase<2){phase=2;app='project';}
  if(phase===4){phase=3;panel='activity';revision+=' Review the new plan before continuing.';}
  render();
}
function reset(){stop();phase=0;deviceChosen=false;state=newState(id);memory=[...stories[id].memory];revision='';copied=false;panel='activity';app='project';render();}
function motion(){document.body.classList.toggle('motion-paused',motionPaused);$('#motion-toggle').setAttribute('aria-pressed',motionPaused);$('#motion-toggle').title=motionPaused?'Resume decorative motion':'Pause decorative motion';$('#motion-toggle').innerHTML=`<span aria-hidden="true">${motionPaused?'▶':'Ⅱ'}</span><span class="motion-text">${motionPaused?'Motion paused':'Motion on'}</span>`;}

document.addEventListener('click',event=>{
  const el=event.target.closest('button');if(!el)return;
  if(el.dataset.story){id=el.dataset.story;reset();$('#story-picker').querySelector(`[data-story="${id}"]`).focus({preventScroll:true});return;}
  if(el.dataset.device){switchDevice(el.dataset.device);return;}
  if(el.dataset.panel){panel=el.dataset.panel;render();return;}
  if(el.dataset.app){app=el.dataset.app;render();return;}
  if(el.dataset.change){const key=el.dataset.change;state[key]=!state[key];const p=planFor(id,state);const message=key==='budget'?`Budget updated: $${p.total} planned against a $${p.budget} limit.`:key==='coach'?state.coach?'Guidance added. You still make the mixing decisions.':'Guidance removed. A mix review checklist is ready.':key==='early'?`The invitation now ends at ${p.end}.`:`Calendar rebuilt: ${p.minutes/60} study hours placed, ${p.moved} ${p.moved===1?'block':'blocks'} moved. Thursday dinner stays.`;changed(message);return;}
  if(el.dataset.choice){state.choice=el.dataset.choice;copied=false;revision='Direction updated across the sample plan.';render();return;}
  if(el.dataset.removeMemory!==undefined){memory.splice(Number(el.dataset.removeMemory),1);render(false);const container=app==='memory'&&device==='desktop'?$('.canvas'):$('#worker-content');(container.querySelector('[data-remove-memory]')||container.querySelector('[data-action="restore-memory"]'))?.focus({preventScroll:true});return;}
  if(el.dataset.action==='restore-memory'){memory=[...stories[id].memory];render(false);return;}
  if(el.dataset.action==='desktop'){deviceChosen=true;device='desktop';app='project';render(false);return;}
  if(el.dataset.action==='phone'){switchDevice('phone');return;}
  if(el.dataset.action==='review'){review();return;}
  if(el.dataset.action==='start'){if(phase===0)advance();playing=true;render();queue();return;}
  if(el.dataset.action==='copy'){
    const copyId=id,text=planFor(id,state).output;
    if(!navigator.clipboard){const status=$('.copy-status');if(status)status.textContent='Clipboard unavailable in this browser.';return;}
    navigator.clipboard.writeText(text).then(()=>{if(id===copyId&&text===planFor(id,state).output&&phase===4){copied=true;render();}}).catch(()=>{const s=$('.copy-status');if(s)s.textContent='Clipboard unavailable in this browser.';});
    return;
  }
  if(el.id==='play'){
    if(phase===3){review();return;}
    if(phase===4)reset();
    if(playing){stop();render();}else{playing=true;render();queue();}
  }else if(el.id==='next'){stop();advance();}
  else if(el.id==='reset')reset();
  else if(el.id==='approve'){stop();phase=4;revision='Direction saved in this demo. Nothing published, booked or sent.';render(false);$('.copy-plan')?.focus({preventScroll:true});}
  else if(el.id==='motion-toggle'){motionPaused=!motionPaused;motion();if(motionPaused&&playing){stop();render();}}
});
$('#name-form').addEventListener('submit',event=>{event.preventDefault();state.name=$('#goal-name').value.trim().slice(0,36)||stories[id].name;changed('Project name updated on every demo screen.');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();render(false);}});
motionQuery.addEventListener('change',()=>{motionPaused=motionQuery.matches;motion();if(motionPaused&&playing){stop();render();}});
motion();render(false);
