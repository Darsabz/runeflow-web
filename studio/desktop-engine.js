'use strict';

// Deterministic, local-only session playback. This state never writes canonical work,
// requests a network resource, or invokes an integration.
function desktopNewSession(id) {
  return {scenario:id,status:'idle',paused:false,elapsed:0,stepIndex:0,stepElapsed:0,speed:1,approved:false,receipt:null,trace:[],viewStep:null,viewApp:null};
}
const DS = desktopNewSession('nova');
const desktopSessionCache = Object.create(null);
function desktopScenario() {return DESKTOP_SCENARIOS[DS.scenario];}
function desktopLiveStep() {return desktopScenario().steps[DS.stepIndex];}
function desktopStep() {
  const steps=desktopScenario().steps;
  if(Number.isInteger(DS.viewStep))return steps[DS.viewStep] || desktopLiveStep();
  if(DS.viewApp) {
    if(desktopLiveStep().app===DS.viewApp)return desktopLiveStep();
    const row=[...DS.trace].reverse().find(item=>item.type==='step' && item.app===DS.viewApp);
    if(row)return steps[row.stepIndex];
  }
  return desktopLiveStep();
}
function desktopSimTime(seconds=DS.elapsed) {
  const whole=Math.max(0,Math.floor(seconds));
  return String(Math.floor(whole/60)).padStart(2,'0')+':'+String(whole%60).padStart(2,'0');
}
function desktopSimProgress() {
  if(DS.status==='idle')return 0;
  if(DS.status==='done')return 100;
  const steps=desktopScenario().steps,total=steps.reduce((n,s)=>n+s.seconds,0);
  const elapsed=steps.slice(0,DS.stepIndex).reduce((n,s)=>n+s.seconds,0)+DS.stepElapsed;
  return Math.min(99,Math.round(elapsed/total*100));
}
function desktopRecord(text,type='step',index=DS.stepIndex) {
  const step=desktopScenario().steps[index];
  DS.trace.push({at:desktopSimTime(),text,stepIndex:index,app:step?.app || '',type});
}
function desktopCompleteStep() {
  const step=desktopLiveStep();
  const descriptions={
    'azure-overview':'Read the service monitor, environment scope, and target.',
    'azure-logs':'Inspected the recorded events and source timestamps.',
    'terminal-test':'Completed the read-only validation and captured its results.',
    'files-report':'Checked the evidence packet and its source references.',
    'servicenow-draft':'Prepared the request, assignment group, and evidence attachment.',
    'servicenow-saved':'Verified the synthetic request receipt and attached evidence.',
    'slack-brief':'Read the request, audience, deadline, and constraints.',
    'spreadsheet-source':'Inspected the source rows and identified the records needing review.',
    'docs-draft':'Prepared the evidence-backed brief and documented what remains open.',
    'docs-published':'Verified the approved internal document and its version.',
    'slack-sent':'Recorded the approved team handoff and linked evidence.'
  };
  desktopRecord(descriptions[step.scene] || step.title);
}
function desktopFinish() {
  if(!DS.approved)return false;
  const scenario=desktopScenario();
  DS.status='done';DS.paused=false;DS.stepElapsed=desktopLiveStep().seconds;
  DS.receipt={id:scenario.receiptId,worker:scenario.worker,scenario:scenario.id,environment:scenario.facts.environment,synthetic:true,externalAction:false,approved:true,evidence:scenario.output.filename,durationSeconds:Math.round(DS.elapsed),destination:scenario.decision.destination,outcome:scenario.output.summary};
  desktopRecord('Completed the session and generated the reviewable result packet.','result');
  return true;
}
function desktopSimTick(deltaSeconds=1) {
  if(DS.paused || DS.status!=='running' || !Number.isFinite(deltaSeconds) || deltaSeconds<=0)return false;
  let remaining=deltaSeconds*DS.speed, changed=false;
  // A single long tick may finish several read-only steps, but must stop at the gate.
  while(remaining>0 && DS.status==='running') {
    const step=desktopLiveStep();
    if(step.gate && !DS.approved){DS.status='approval';DS.stepElapsed=0;break;}
    const consumed=Math.min(remaining,Math.max(0,step.seconds-DS.stepElapsed));
    DS.elapsed+=consumed;DS.stepElapsed+=consumed;remaining-=consumed;changed=true;
    if(DS.stepElapsed<step.seconds)break;
    desktopCompleteStep();
    if(DS.stepIndex===desktopScenario().steps.length-1){desktopFinish();break;}
    DS.stepIndex++;DS.stepElapsed=0;
    if(desktopLiveStep().gate && !DS.approved){DS.status='approval';desktopRecord('Paused for human approval. No submission has been made.','checkpoint');break;}
  }
  return changed;
}
function desktopVisitedApp(app) {
  return desktopLiveStep()?.app===app || DS.trace.some(row=>row.type==='step' && row.app===app);
}
function desktopClearInspection(){DS.viewStep=null;DS.viewApp=null;}
function desktopEngineAction(action,value) {
  if(action==='select') {
    if(typeof value!=='string' || !Object.prototype.hasOwnProperty.call(DESKTOP_SCENARIOS,value))return false;
    if(value===DS.scenario){desktopClearInspection();return true;}
    if(DS.status==='running')DS.paused=true;
    desktopSessionCache[DS.scenario]=structuredClone(DS);
    Object.assign(DS,desktopSessionCache[value]?structuredClone(desktopSessionCache[value]):desktopNewSession(value));
    desktopClearInspection();return true;
  }
  if(action==='start' && DS.status==='idle') {
    DS.status='running';DS.paused=false;desktopClearInspection();
    desktopRecord('Started the isolated '+desktopScenario().worker+' workspace.','session');return true;
  }
  if(action==='pause' && DS.status==='running') {
    DS.paused=!DS.paused;
    if(!DS.paused)desktopClearInspection();
    return true;
  }
  if(action==='approve' && DS.status==='approval' && desktopLiveStep().gate) {
    DS.approved=true;DS.paused=false;desktopClearInspection();
    desktopRecord('Human approved: '+desktopScenario().decision.summary,'approval');
    desktopRecord('Approval checkpoint completed.','step');
    DS.stepIndex++;DS.stepElapsed=0;DS.status='running';return true;
  }
  if(action==='return' && DS.status==='approval') {
    desktopRecord('Human requested a revision. The request was not submitted.','revision');
    const steps=desktopScenario().steps;
    let index=DS.stepIndex-1;
    while(index>0 && steps[index].phase!=='prepare')index--;
    DS.stepIndex=index;DS.stepElapsed=0;DS.status='running';DS.paused=false;DS.approved=false;DS.receipt=null;desktopClearInspection();return true;
  }
  if(action==='reset') {
    const scenario=DS.scenario,speed=DS.speed;
    Object.assign(DS,desktopNewSession(scenario),{speed});
    delete desktopSessionCache[scenario];return true;
  }
  if(action==='speed') {
    const speed=Number(value);
    if(![1,2,4].includes(speed))return false;
    DS.speed=speed;return true;
  }
  if(action==='inspect') {
    const index=typeof value==='number'?value:(typeof value==='string' && /^\d+$/.test(value)?Number(value):NaN);
    if(!Number.isInteger(index) || !DS.trace.some(row=>row.type==='step' && row.stepIndex===index))return false;
    DS.viewStep=index;DS.viewApp=null;if(DS.status==='running')DS.paused=true;return true;
  }
  if(action==='app') {
    if(typeof value!=='string' || !desktopScenario().apps.includes(value) || !desktopVisitedApp(value))return false;
    DS.viewApp=value;DS.viewStep=null;if(DS.status==='running')DS.paused=true;return true;
  }
  if(action==='follow') {desktopClearInspection();return true;}
  return false;
}
function desktopArtifactText() {
  if(DS.status!=='done' || !DS.receipt || !DS.approved)return '';
  const scenario=desktopScenario();
  return ['# '+scenario.output.title,'','SIMULATION — synthetic records; no external system was accessed or changed.','',
    'Receipt: '+DS.receipt.id,'Worker: '+scenario.worker,'Recorded: '+scenario.facts.date,'Human approval: recorded',
    'Destination: '+scenario.decision.destination,'Scope: '+scenario.scope,'',scenario.output.summary,'',
    ...scenario.output.sections.flatMap(section=>['## '+section.heading,'',section.body,'']),
    '## Recorded actions','',...DS.trace.map(row=>'- '+row.at+' — '+row.text),'',
    '## Execution boundary','','All application windows, source rows, messages, and receipts in this session are reconstructed locally. This packet documents the simulated workflow; it is not proof of a real submission, integration call, or production change.',''].join('\n');
}
