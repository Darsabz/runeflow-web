import {scenes} from './demo-scenes.js';
const $=id=>document.getElementById(id);
let sceneId='revenue',step=0,mode='together',coaching='concise',playing=false,timer=null,chosen=null,solved=false,logs=[],hinted=false;
const scene=()=>scenes[sceneId], current=()=>scene().steps[step];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stop(){playing=false;clearTimeout(timer);timer=null;}
function blocked(){return (current().question&&!solved&&mode!=='delegate')||current().approval||current().done;}
function schedule(){clearTimeout(timer);if(playing&&!blocked())timer=setTimeout(()=>advance(),2600);else if(blocked())stop();}
function startScene(id){stop();sceneId=id;step=0;chosen=null;solved=false;hinted=false;logs=[current().log];$('feedback').hidden=true;render();}
function advance(){if(blocked())return;step++;chosen=null;solved=false;hinted=false;$('feedback').hidden=true;logs.push(current().log);render();schedule();renderControls();}
function renderControls(){
 $('play').textContent=playing?'Ⅱ Pause':step===0?'▶ Play walkthrough':current().done?'↺ Replay walkthrough':blocked()?'Continue after your decision':'▶ Resume walkthrough';
 $('play').disabled=blocked()&&!current().done;
 $('next').disabled=blocked();$('next').textContent=mode==='delegate'&&current().question?'Accept sample recommendation →':'Next step →';
 $('progress-label').textContent=`${step+1} / ${scene().steps.length}`;$('progress-fill').style.width=`${(step+1)/scene().steps.length*100}%`;
}
function render(){
 const s=scene(),c=current();
 $('project-name').textContent=s.name;$('project-goal').textContent=s.goal;
 document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===sceneId)));
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('step-number').textContent=c.done?'THE OUTCOME':`STEP ${String(step+1).padStart(2,'0')} / ${String(s.steps.length).padStart(2,'0')}`;
 $('step-title').textContent=c.title;$('step-copy').textContent=c.copy;
 $('agent-state').textContent=c.done?'Sample task complete':c.approval?'Waiting for your approval':c.question&&mode!=='delegate'&&!solved?'Your judgment matters':playing?'Walking through the sample':'You set the pace';
 $('mode-explanation').textContent={together:'Together: RuneFlow prepares the sample evidence, then pauses for your interpretation.',delegate:'Delegate: the demo supplies a recommendation. You still review the final sample output.',practice:'Practice: make a choice before revealing the explanation. Coaching remains your choice.'}[mode];
 const coach=$('coaching-card');coach.hidden=coaching==='off';
 coach.textContent=coaching==='guided'&&!(c.question&&!solved&&mode==='practice')?c.coach:c.question&&!solved?'Take a moment to compare the evidence. Ask for a hint if it helps.':c.done?'What would you carry into the next task?':'You can pause, move one step at a time, or change your involvement.';
 renderDecision();renderApp();
 $('event-list').innerHTML=logs.map((text,i)=>`<li><span>${i===logs.length-1?'●':'✓'}</span>${esc(text)}</li>`).join('');
 $('result-card').hidden=!c.done;
 if(c.done)$('result-card').innerHTML=`<span class="result-check">✓</span><strong>${esc(c.result)}</strong><p>${esc(c.outcome)}</p><div><small>A SKILL TO TAKE WITH YOU</small><span>${esc(c.skill)}</span></div><p class="result-note">Illustrative outcome, not a measured learning gain.</p><button class="secondary" id="another">Try another task →</button>`;
 if(c.done)$('another').onclick=()=>{const ids=Object.keys(scenes);startScene(ids[(ids.indexOf(sceneId)+1)%ids.length]);};
 $('demo-cursor').classList.toggle('active',playing&&!blocked());
 $('demo-cursor').style.left=step%2?'68%':'38%';$('demo-cursor').style.top=step%2?'46%':'65%';
 renderControls();
}
function renderDecision(){
 const c=current(),panel=$('decision');panel.hidden=!(c.question||c.approval);panel.replaceChildren();
 if(c.question){
  if(mode==='delegate'){
   panel.innerHTML=`<span class="small-label">SAMPLE RECOMMENDATION</span><strong>${esc(c.options.find(o=>o[0]===c.answer)[1])}</strong><p>${esc(c.explanation)}</p>`;
   return;
  }
  panel.innerHTML=`<h3>${esc(c.question)}</h3>${c.options.map(o=>`<button class="choice ${chosen===o[0]?'selected':''}" data-choice="${o[0]}" aria-pressed="${chosen===o[0]}"><strong>${esc(o[1])}</strong><span>${esc(o[2])}</span></button>`).join('')}<div class="decision-actions"><button class="primary" id="check" ${!chosen||solved?'disabled':''}>Check my choice</button>${coaching==='off'?'':'<button class="text-button" id="hint">Give me a hint</button>'}<button class="text-button" id="reveal">Show explanation</button></div><p class="hint" id="hint-text" ${hinted&&coaching!=='off'?'':'hidden'}>${esc(c.hint)}</p>`;
  panel.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{chosen=b.dataset.choice;solved=false;$('feedback').hidden=true;renderDecision();renderControls();});
  $('check').onclick=()=>{const correct=chosen===c.answer;solved=correct;stop();$('feedback').hidden=false;$('feedback').className=`feedback ${correct?'good':'retry'}`;$('feedback').textContent=correct?c.explanation:c.wrong;if(correct&&!logs.includes('Checked your interpretation against the sample evidence.'))logs.push('Checked your interpretation against the sample evidence.');render();};
  if($('hint'))$('hint').onclick=()=>{hinted=true;$('hint-text').hidden=false;};
  $('reveal').onclick=()=>{chosen=c.answer;solved=true;stop();$('feedback').hidden=false;$('feedback').className='feedback good';$('feedback').textContent=c.explanation;render();};
 }else if(c.approval){
  panel.innerHTML='<span class="small-label">YOU HAVE THE FINAL SAY</span><h3>Mark this sample draft ready?</h3><p>This only changes the state of this demo.</p><button class="primary" id="approve">Approve sample draft ✓</button><button class="secondary" id="back">← Review the evidence</button>';
  $('approve').onclick=()=>{step++;logs.push(current().log);stop();render();};
  $('back').onclick=()=>{step=2;chosen=null;solved=false;hinted=false;logs=logs.slice(0,3);$('feedback').hidden=true;stop();render();};
 }
}
const sheet=()=>`<div class="sheet-tools"><span>File &nbsp; Edit &nbsp; View &nbsp; Data</span><span class="saved">Sample workbook</span></div><div class="formula"><span>ƒx</span> Revenue = customers × average revenue per customer</div><div class="sheet-scroll"><table class="sheet-table"><thead><tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr></thead><tbody><tr class="table-label"><td>1</td><th>PERIOD</th><th>REVENUE</th><th>CUSTOMERS</th><th>REV / CUSTOMER</th></tr><tr><td>2</td><td>October</td><td>$140,000</td><td>200</td><td>$700</td></tr><tr class="${step>0?'highlight':''}"><td>3</td><td>November</td><td>$120,000</td><td>120</td><td>$1,000</td></tr><tr><td>4</td><td>Change</td><td class="negative">−14.3%</td><td class="negative">−40%</td><td class="positive">+42.9%</td></tr><tr><td>5</td><td colspan="4"></td></tr><tr class="table-label"><td>6</td><th>SEGMENT</th><th>OCTOBER</th><th>NOVEMBER</th><th>CHANGE</th></tr><tr><td>7</td><td>Enterprise</td><td>$80,000</td><td>$96,000</td><td class="positive">+$16,000</td></tr><tr><td>8</td><td>Small business</td><td>$60,000</td><td>$24,000</td><td class="negative">−$36,000</td></tr></tbody></table></div><div class="sheet-foot"><span>Monthly revenue</span><span>Fictional workbook · illustrative totals</span></div>`;
const chart=()=>`<div class="content-heading"><span class="doc-kicker">REVENUE ANALYSIS / SAMPLE</span><h3>One headline. Two competing effects.</h3><p>Higher average spend softened a larger decline in customer count.</p></div><div class="chart-metrics"><div><span>Customer-count effect</span><strong class="negative">−$56,000</strong></div><div><span>Value effect</span><strong class="positive">+$36,000</strong></div><div><span>Net change</span><strong>−$20,000</strong></div></div><div class="waterfall" role="img" aria-label="Revenue started at $140,000. Customer count contributed minus $56,000, average value plus $36,000, ending at $120,000."><div><i style="height:140px;background:#92b4bb"></i><strong>$140k</strong><span>October</span></div><div><i style="height:56px;background:#e4ab95;margin-bottom:84px"></i><strong>−$56k</strong><span>Customers</span></div><div><i style="height:36px;background:#55b39a;margin-bottom:84px"></i><strong>+$36k</strong><span>Value</span></div><div><i style="height:120px;background:#257a69"></i><strong>$120k</strong><span>November</span></div></div><p class="data-note">Volume-first decomposition. Descriptive arithmetic, not proof of causality.</p>`;
const vendors=()=>`<div class="browser-address"><span>▣</span><span>demo.runeflow / fictional-vendors</span><span>☆</span></div><div class="content-heading"><span class="doc-kicker">RESEARCH WORKSPACE / SAMPLE</span><h3>Find the fit. Understand the trade-off.</h3><div class="constraint-tags"><span>EU hosting required</span><span>Budget: $15,000 / year</span></div></div><div class="vendor-grid"><article><span class="vendor-logo">A</span><h4>Aster</h4><p>Fictional collaboration platform</p><strong>$12,000 <small>/ year</small></strong><ul><li>EU data hosting</li><li>Business-hours support</li><li>Team plan</li></ul><span class="source-tag">Fictional vendor A</span></article><article><span class="vendor-logo blue">H</span><h4>Harbor</h4><p>Fictional collaboration platform</p><strong>$9,600 <small>/ year</small></strong><ul><li>US data hosting only</li><li>Business-hours support</li><li>Team plan</li></ul><span class="source-tag">Fictional vendor B</span></article></div>`;
const comparison=()=>`<div class="content-heading"><span class="doc-kicker">COMPARISON / FICTIONAL DATA</span><h3>The requirement changes the answer.</h3><p>Both are within budget. Only one fits the hosting requirement.</p></div><table class="comparison"><thead><tr><th>Requirement</th><th>Aster</th><th>Harbor</th></tr></thead><tbody><tr><td>Annual price</td><td>$12,000</td><td>$9,600</td></tr><tr><td>Under $15,000</td><td class="positive">✓ Yes</td><td class="positive">✓ Yes</td></tr><tr class="highlight"><td>EU hosting required</td><td class="positive">✓ Available</td><td class="negative">× Not available</td></tr><tr><td>Meets both constraints</td><td><span class="fit">Fits</span></td><td>Does not fit</td></tr></tbody></table><div class="document-callout">Before a real purchase: validate quotes, data handling, security, and terms with the vendor.</div>`;
const client=()=>`<div class="crm-nav"><strong>Client workspace</strong><span>Accounts / Northstar</span></div><div class="content-heading"><span class="doc-kicker">FICTIONAL CLIENT RECORD</span><h3>Northstar <span class="fit">Onboarding</span></h3><p>A thoughtful start to a new working relationship.</p></div><div class="client-fields"><div><span>Project owner</span><strong>Jamie Morgan</strong></div><div><span>Client contact</span><strong>Alex Chen</strong></div><div><span>Scope</span><strong>Reporting workflow setup</strong></div><div><span>Target week</span><strong>January 11–15</strong></div><div class="missing"><span>Kickoff time</span><strong>Not confirmed</strong></div><div><span>Next step</span><strong>Ask for availability</strong></div></div><div class="document-callout">${step>0?'RuneFlow flagged one missing detail. A meeting time should not be invented.':'Sample account information. No connection to a real CRM.'}</div>`;
const checklist=()=>`<div class="content-heading"><span class="doc-kicker">HANDOFF CHECKLIST / SAMPLE</span><h3>Ready to draft. One thing still open.</h3><p>Separate confirmed details from the decision that needs a person.</p></div><div class="checklist"><p><span>✓</span> Project scope identified <small>Reporting workflow setup</small></p><p><span>✓</span> Owner identified <small>Jamie Morgan</small></p><p><span>✓</span> Target week identified <small>January 11–15</small></p><p class="open"><span>?</span> Kickoff time unconfirmed <small>Ask the client for availability</small></p></div><div class="document-callout">No calendar event has been created. This is a fictional sample workflow.</div>`;
function reportView(){
 const content={revenue:['Monthly revenue brief','Revenue decreased 14.3%, while average revenue per customer increased.','What the sample evidence shows','Customer-count effect: −$56,000. Value effect: +$36,000. Net revenue change: −$20,000.','What to investigate next','Small-business revenue declined by $36,000. Review churn, account changes, and customer feedback before attributing a cause.'],research:['Vendor decision note','Aster meets both stated sample constraints.','Why this option fits','The fictional $12,000 annual price is below the $15,000 budget. EU hosting meets the stated requirement. Harbor fails that requirement.','What remains to validate','Confirm current pricing, contractual commitments, security controls, and actual hosting availability before any real purchase.'],onboarding:['Northstar kickoff handoff','Hi Alex — we’re looking forward to getting started.','What is settled','Jamie Morgan will lead the reporting workflow setup. We are targeting the week of January 11–15.','What we need from you','Could you share a few available times that week for a kickoff? We will confirm the meeting once a time works for everyone.']}[sceneId];
 return `<div class="document"><div class="doc-top"><span>▤ ${sceneId==='onboarding'?'Client message':'Decision brief'}</span><span class="draft-tag">${current().done?'Sample ready ✓':'Sample draft'}</span></div><span class="doc-kicker">RUNEFLOW / ILLUSTRATIVE OUTPUT</span><h3>${content[0]}</h3><p class="doc-lead">${content[1]}</p><h4>${content[2]}</h4><p>${content[3]}</p><h4>${content[4]}</h4><p>${content[5]}</p><div class="document-callout">${current().done?'Reviewed in this demo. Nothing was sent or saved to a real application.':'Waiting for your review. This sample stays inside the demo.'}</div></div>`;
}
function renderApp(){
 const c=current(),s=scene();$('app-title').textContent=s.apps[c.app==='doc'?1:0];$('window-status').textContent=c.done?'Reviewed sample':'Simulated app';
 $('app-tabs').innerHTML=s.apps.map((name,i)=>`<span class="${(c.app==='doc'?1:0)===i?'active':''}">${esc(name)}</span>`).join('');
 const renderers={sheet,chart,vendors,comparison,client,checklist,report:reportView};$('app-content').innerHTML=renderers[c.view]();
 ['sheet','browser','crm','doc'].forEach(a=>$(`dock-${a}`).classList.toggle('selected',c.app===a));
}
$('play').onclick=()=>{if(current().done){startScene(sceneId);playing=true;}else playing=!playing;render();schedule();};
$('next').onclick=()=>{stop();advance();};$('reset').onclick=()=>startScene(sceneId);
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>startScene(b.dataset.scene));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{stop();mode=b.dataset.mode;chosen=null;solved=false;hinted=false;$('feedback').hidden=true;render();});
$('coaching').onchange=()=>{coaching=$('coaching').value;render();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render();}});
startScene(sceneId);
