'use strict';

// An explicitly synthetic enterprise workload. This engine never executes a tool,
// connects to a model, or changes the existing Executive / Operations work records.
const ES_STORAGE_KEY = 'runeflow-public-preview-enterprise-sim-v1';
const ES_SCALES = Object.freeze([384,1248,12480]);
const ES_PHASES = Object.freeze(['Reading source records','Evaluating the evidence','Running verification','Preparing the work packet']);
const ES = {
  teams:[
    {id:'cloud',name:'Cloud reliability',shortName:'Reliability',color:'#79b9ff',icon:'cloud',weight:10,
      lead:{id:'beacon',name:'Beacon',role:'Cloud reliability engineer'},region:'Americas · EMEA',model:'compatible',
      tools:['azure','aws','servicenow','agentsdk'],holds:1,
      mission:'Keep critical customer services available',outcome:'Service risks isolated before the next release window.',
      tasks:['Verify regional service health','Isolate a rising latency pattern','Prepare a recovery evidence pack','Validate service failover readiness'],
      roles:['Reliability specialist','Incident analyst','Recovery engineer','Service assurance analyst'],
      agents:['Service health analyst','Incident triage specialist','Recovery validator']},
    {id:'infrastructure',name:'Infrastructure delivery',shortName:'Infrastructure',color:'#70e0ca',icon:'server',weight:9,
      lead:{id:'nova',name:'Nova',role:'Infrastructure engineer'},region:'Global delivery',model:'compatible',
      tools:['kubernetes','opentofu','secretsmanager','azure'],holds:0,
      mission:'Prepare safe infrastructure changes at scale',outcome:'Change plans tested and ready for authorized deployment.',
      tasks:['Validate the capacity expansion plan','Test the payment recovery workflow','Review infrastructure drift','Prepare the next deployment package'],
      roles:['Infrastructure planner','Platform engineer','Capacity specialist','Deployment validator'],
      agents:['Infrastructure planner','Configuration reviewer','Capacity analyst']},
    {id:'customer',name:'Customer experience',shortName:'Customer experience',color:'#c2a0ff',icon:'people',weight:8,
      lead:{id:'muse',name:'Muse',role:'Customer experience strategist'},region:'Americas · APAC',model:'openai',
      tools:['slack','servicenow','data','computeruse'],holds:0,
      mission:'Turn customer signals into focused action',outcome:'Customer teams receive evidence-backed response plans.',
      tasks:['Synthesize high-priority customer signals','Prepare a regional campaign brief','Review the support journey','Draft the next customer update'],
      roles:['Customer insights analyst','Campaign specialist','Journey researcher','Communications editor'],
      agents:['Customer signal analyst','Campaign copywriter','Communication reviewer']},
    {id:'finance',name:'Financial operations',shortName:'Financial operations',color:'#ebc886',icon:'bank',weight:11,
      lead:{id:'ledger',name:'Ledger',role:'Financial assurance analyst'},region:'Global assurance',model:'compatible',
      tools:['data','governance','agentsdk','secretsmanager'],holds:1,
      mission:'Keep financial evidence ready for review',outcome:'Exceptions reconciled and official changes held for approval.',
      tasks:['Reconcile the payment control sample','Review a cost allocation variance','Prepare the month-end evidence pack','Validate the lender release manifest'],
      roles:['Reconciliation analyst','Cost analyst','Controls specialist','Evidence reviewer'],
      agents:['Financial evidence analyst','Reconciliation specialist','Policy checker']},
    {id:'security',name:'Security operations',shortName:'Security',color:'#f19cae',icon:'shield',weight:7,
      lead:{id:'cipher',name:'Cipher',role:'Security response coordinator'},region:'Follow-the-sun',model:'openai',
      tools:['entra','secretsmanager','governance','servicenow'],holds:1,
      mission:'Contain exposure without interrupting the business',outcome:'Prioritized exposures have a reviewed response and owner.',
      tasks:['Correlate privileged-access anomalies','Prepare a credential rotation plan','Review an emerging exposure','Validate a policy exception'],
      roles:['Identity analyst','Exposure specialist','Security investigator','Policy analyst'],
      agents:['Identity anomaly detector','Exposure analyst','Response planner']},
    {id:'data',name:'Data operations',shortName:'Data operations',color:'#78cfe9',icon:'database',weight:7,
      lead:{id:'atlas',name:'Atlas',role:'Data operations engineer'},region:'Americas · EMEA · APAC',model:'llama',
      tools:['data','azure','aws','agentsdk'],holds:0,
      mission:'Make trusted enterprise data available on time',outcome:'Validated datasets and lineage are ready for downstream teams.',
      tasks:['Validate the latest balance pipeline','Trace a delayed source feed','Test a data quality contract','Publish a verified lineage report'],
      roles:['Pipeline engineer','Data quality analyst','Lineage specialist','Database analyst'],
      agents:['Pipeline monitor','Data quality validator','Lineage investigator']}
  ],
  models:[
    {id:'compatible',name:'Compatible reasoning',provider:'Customer-selected endpoint',endpoints:16,baseLatency:128,baseTokens:72},
    {id:'openai',name:'OpenAI reasoning',provider:'OpenAI',endpoints:12,baseLatency:184,baseTokens:91},
    {id:'llama',name:'Llama private serving',provider:'Private model service',endpoints:8,baseLatency:143,baseTokens:84},
    {id:'vision',name:'Vision & embeddings',provider:'Shared inference service',endpoints:12,baseLatency:82,baseTokens:124}
  ],
  tools:[
    {id:'agentsdk',name:'OpenAI Agents SDK',category:'Agent orchestration',baseLatency:86},
    {id:'governance',name:'RuneFlow policy controls',category:'Governance',baseLatency:112},
    {id:'data',name:'PostgreSQL + pgvector',category:'Enterprise data',baseLatency:68},
    {id:'azure',name:'Microsoft Azure',category:'Cloud',baseLatency:105},
    {id:'aws',name:'Amazon Web Services',category:'Cloud',baseLatency:99},
    {id:'entra',name:'Microsoft Entra',category:'Identity',baseLatency:91},
    {id:'servicenow',name:'ServiceNow',category:'Work management',baseLatency:132},
    {id:'slack',name:'Slack',category:'Communication',baseLatency:74},
    {id:'kubernetes',name:'Managed Kubernetes',category:'Application platform',baseLatency:63},
    {id:'opentofu',name:'OpenTofu',category:'Infrastructure',baseLatency:119},
    {id:'secretsmanager',name:'AWS Secrets Manager',category:'Secrets',baseLatency:42},
    {id:'computeruse',name:'Computer use',category:'Computer use',baseLatency:148}
  ],
  state:null
};

function esAllocate(total,weights) {
  const denominator=weights.reduce((sum,n)=>sum+n,0);
  const exact=weights.map(weight=>total*weight/denominator);
  const values=exact.map(Math.floor);
  const order=exact.map((n,index)=>({index,remainder:n-values[index]})).sort((a,b)=>b.remainder-a.remainder || a.index-b.index);
  const remaining=total-values.reduce((sum,n)=>sum+n,0);
  for(let index=0;index<remaining;index++)values[order[index].index]++;
  return values;
}

function esSettings() {
  try {
    const settings=JSON.parse(localStorage.getItem(ES_STORAGE_KEY));
    return {scale:ES_SCALES.includes(settings?.scale)?settings.scale:1248,
      speed:[1,4].includes(settings?.speed)?settings.speed:1,paused:settings?.paused===true};
  } catch {return {scale:1248,speed:1,paused:false};}
}

function esRemember() {
  try {localStorage.setItem(ES_STORAGE_KEY,JSON.stringify({version:1,scale:ES.state.scale,speed:ES.state.speed,paused:ES.state.paused}));} catch {}
}

function esInitialize(scale=1248,settings={}) {
  const counts=esAllocate(scale,ES.teams.map(team=>team.weight));
  ES.state={version:1,provenance:'synthetic',scale,paused:settings.paused===true,speed:settings.speed===4?4:1,
    tick:0,elapsed:0,sequence:0,events:[],departments:{}};
  ES.teams.forEach((team,index)=>{
    const total=counts[index];
    ES.state.departments[team.id]={total,completed:Math.round(total*8.2),queue:Math.round(total*.42),
      progress:18+index*11,missionIndex:0,holds:team.holds*Math.max(1,Math.round(Math.sqrt(scale/1248))),
      released:0,releasedAt:-100,completedBatches:0,lastCompletedAt:-10-index*2};
  });
  esEvent('output','data','Source quality checks complete','Validated data contract and lineage evidence prepared for review.',{quantity:6,elapsed:-21,artifact:'Verified lineage report'});
  esEvent('output','cloud','Regional recovery evidence ready','Both recovery paths have a synthetic test receipt.',{quantity:5,elapsed:-13,artifact:'Recovery evidence pack'});
  esEvent('hold','security','Identity change held for review','Cipher prepared a credential rotation plan. The simulated policy requires a human decision.',{elapsed:-4});
  esAggregate();
}

function esEvent(type,teamId,title,detail,extra={}) {
  const team=ES.teams.find(item=>item.id===teamId);
  const elapsed=Number.isFinite(extra.elapsed)?extra.elapsed:ES.state.elapsed;
  const event={id:'sim-event-'+(++ES.state.sequence),type,team:teamId,worker:team?.lead.id||'',
    title,detail,elapsed,time:esTime(elapsed),quantity:0,provenance:'synthetic',synthetic:true,...extra};
  ES.state.events.push(event);
  if(ES.state.events.length>60)ES.state.events.splice(0,ES.state.events.length-60);
  return event;
}

function esTime(seconds) {
  const elapsed=Math.max(0,9*3600+Number(seconds||0));
  return [Math.floor(elapsed/3600)%24,Math.floor(elapsed/60)%60,elapsed%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':');
}

function esAggregate() {
  ES.state.completed=Object.values(ES.state.departments).reduce((sum,team)=>sum+team.completed,0);
  ES.state.queue=Object.values(ES.state.departments).reduce((sum,team)=>sum+team.queue,0);
}

function esAdvance() {
  ES.state.tick++;
  ES.state.elapsed++;
  ES.teams.forEach((team,index)=>{
    const current=ES.state.departments[team.id];
    current.progress+=2+(index%3);
    if(ES.state.tick%15===0)current.queue+=Math.max(1,Math.round(current.total/96));
    if(current.progress>=100){
      const quantity=Math.min(current.queue,Math.max(1,Math.round(current.total/48)));
      current.progress%=100;
      current.completed+=quantity;
      current.queue-=quantity;
      current.completedBatches++;
      current.lastCompletedAt=ES.state.elapsed;
      const task=team.tasks[current.missionIndex%team.tasks.length];
      esEvent('output',team.id,task+' · ready',team.outcome,{quantity,artifact:esArtifact(team,index,current.completedBatches).title});
      current.missionIndex++;
    }
  });
  // A policy checkpoint is a synthetic scenario event, never an external action.
  if(ES.state.tick%90===0){
    const team=ES.teams[Math.floor(ES.state.tick/90)%ES.teams.length];
    const current=ES.state.departments[team.id];
    if(current.holds===0){
      current.holds=1;
      esEvent('hold',team.id,'New policy checkpoint',team.lead.name+' prepared an action that needs your authorization in this simulation.');
    }
  }
  esAggregate();
}

function esTick() {
  if(!ES.state.paused)for(let step=0;step<ES.state.speed;step++)esAdvance();
  return esSnapshot();
}

function esControl(action,value) {
  if(action==='pause')ES.state.paused=true;
  else if(action==='resume')ES.state.paused=false;
  else if(action==='toggle')ES.state.paused=!ES.state.paused;
  else if(action==='speed' && [1,4].includes(Number(value)))ES.state.speed=Number(value);
  else if(action==='scale' && ES_SCALES.includes(Number(value)))esInitialize(Number(value),ES.state);
  else if(action==='step')esAdvance();
  else if(action==='reset')esInitialize(ES.state.scale,{speed:1,paused:false});
  else if(action==='resolve'){
    const team=ES.teams.find(item=>item.id===value),current=team && ES.state.departments[value];
    if(current?.holds){
      const count=current.holds;
      current.holds=0;
      current.released=count;
      current.releasedAt=ES.state.elapsed;
      current.queue=Math.max(0,current.queue-count);
      current.progress=Math.min(96,current.progress+8);
      esEvent('decision',value,'Policy hold released',count+' simulated '+(count===1?'assignment is':'assignments are')+' authorized to continue. Official records remain unchanged.',{released:count,author:'You'});
      esAggregate();
    }
  }
  esRemember();
  return esSnapshot();
}

function esDepartment(id) {
  const team=ES.teams.find(item=>item.id===id);
  if(!team)return null;
  const current=ES.state.departments[id],index=ES.teams.indexOf(team);
  const needs=Math.min(current.total,current.holds);
  const blocked=Math.min(current.total-needs,Math.max(0,Math.round(current.total*(.012+(index%3)*.006))));
  const utilization=.76+((ES.state.tick+index*9)%36)/360;
  const released=ES.state.elapsed-current.releasedAt<12?current.released:0;
  const working=Math.min(current.total-needs-blocked,Math.round(current.total*utilization)+released);
  const available=current.total-needs-blocked-working;
  const throughput=ES.state.events.filter(event=>event.team===id && event.type==='output' && event.elapsed>ES.state.elapsed-60).reduce((sum,event)=>sum+event.quantity,0);
  const task=team.tasks[current.missionIndex%team.tasks.length];
  return {...team,leadId:team.lead.id,leadName:team.lead.name,total:current.total,working,available,blocked,needs,
    completed:current.completed,queue:current.queue,progress:current.progress,throughput,current:task,task,
    workersVisible:Math.min(24,current.total),status:needs?'needs':blocked?'blocked':'working',
    policy:{requiresHumanApproval:true,holds:needs},provenance:'synthetic',synthetic:true};
}

function esArtifact(team,index,sequence=0) {
  const titles=['Recovery evidence pack','Deployment readiness report','Customer signal brief','Reconciliation evidence pack','Exposure response plan','Verified lineage report'];
  return {id:'sim-artifact-'+team.id+'-'+sequence,title:titles[index],type:index===2?'Brief':'Evidence pack',
    status:'ready',description:team.outcome,team:team.id,worker:team.lead.id,
    source:'Synthetic scenario records',recordedAt:esTime(ES.state.departments[team.id].lastCompletedAt),provenance:'synthetic',synthetic:true};
}

function esWorkers(teamId) {
  const team=esDepartment(teamId);
  if(!team)return [];
  const count=team.workersVisible,representatives=esAllocate(team.total,Array(count).fill(1));
  const index=ES.teams.findIndex(item=>item.id===team.id),current=ES.state.departments[team.id];
  return Array.from({length:count},(_,workerIndex)=>{
    const phase=(current.progress+workerIndex*13)%100;
    const status=workerIndex<team.needs?'needs':workerIndex===count-1 && team.blocked?'blocked':workerIndex%7===6?'available':'working';
    const task=team.tasks[(current.missionIndex+workerIndex)%team.tasks.length];
    const model=ES.models.find(item=>item.id===team.model);
    const tool=team.tools[workerIndex%team.tools.length];
    const artifact=esArtifact(team,index,current.completedBatches);
    const id=workerIndex===0?team.lead.id:team.id+'-'+String(workerIndex+1).padStart(3,'0');
    const role=workerIndex===0?team.lead.role:team.roles[(workerIndex-1)%team.roles.length];
    const stage=status==='needs'?'Awaiting policy review':status==='blocked'?'Waiting for a source check':status==='available'?'Ready for assignment':ES_PHASES[Math.min(3,Math.floor(phase/25))];
    const actions=ES_PHASES.map((label,actionIndex)=>({id:id+'-action-'+actionIndex,label,
      status:actionIndex<Math.floor(phase/25)?'done':actionIndex===Math.floor(phase/25)?'working':'queued',
      at:esTime(Math.max(0,ES.state.elapsed-(3-actionIndex)*4)),tool,
      result:actionIndex<Math.floor(phase/25)?'Synthetic check recorded.':'Awaiting this simulation stage.',provenance:'synthetic',synthetic:true}));
    return {id,name:workerIndex===0?team.lead.name:team.shortName+' '+String(workerIndex+1).padStart(2,'0'),
      role,team:team.id,status,progress:status==='available'?0:phase,task,stage,
      agent:team.agents[workerIndex%team.agents.length],agents:team.agents.slice(),
      model:model?.name||team.model,modelId:team.model,tool,tools:team.tools.slice(),represents:representatives[workerIndex],
      actions,artifact,artifacts:[artifact],provenance:'synthetic',synthetic:true};
  });
}

function esSnapshot() {
  const teams=ES.teams.map(team=>esDepartment(team.id));
  const factor=ES.state.scale/1248;
  const models=ES.models.map((model,index)=>({...model,status:'healthy',connected:true,
    endpoints:Math.max(1,Math.round(model.endpoints*factor)),latencyMs:model.baseLatency+((ES.state.tick*7+index*11)%29),
    utilization:52+((ES.state.tick+index*8)%34),tokensPerSecond:model.baseTokens+((ES.state.tick+index*4)%19),
    provenance:'synthetic',synthetic:true}));
  const tools=ES.tools.map((tool,index)=>({...tool,status:tool.id==='servicenow' && ES.state.tick%80>=60?'degraded':'healthy',connected:true,
    latencyMs:tool.baseLatency+((ES.state.tick*3+index*7)%31),utilization:42+((ES.state.tick+index*5)%39),
    requests:Math.round((350+index*49+ES.state.tick*(index%4+2))*factor),provenance:'synthetic',synthetic:true}));
  const sum=key=>teams.reduce((total,team)=>total+team[key],0);
  return {provenance:'synthetic',synthetic:true,scale:ES.state.scale,total:sum('total'),
    working:sum('working'),available:sum('available'),blocked:sum('blocked'),needs:sum('needs'),
    completed:sum('completed'),queue:sum('queue'),throughput:sum('throughput'),
    progress:Math.round(teams.reduce((sum,team)=>sum+team.progress*team.total,0)/ES.state.scale),
    teams,models,tools,events:ES.state.events.map(event=>({...event})).reverse(),
    paused:ES.state.paused,speed:ES.state.speed,tick:ES.state.tick,elapsed:ES.state.elapsed,time:esTime(ES.state.elapsed)};
}

esInitialize(esSettings().scale,esSettings());
