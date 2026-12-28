'use strict';
// One navigation system across every workspace entry. Existing state and routes stay intact.
const UW_MODE=document.getElementById('main')?'operations':document.getElementById('studio-nav')?'studio':'priorities';
const UW_NAV=[
 ['studio','Studio','home','./'],
 ['priorities','Priorities','target','./executive.html'],
 ['workforce','Workforce','activity','./operations.html#/workforce-operations'],
 ['workers','Workers','people','./operations.html#/workers'],
 ['rooms','Rooms','rooms','./operations.html#/rooms'],
 ['catalog','Catalog','layers','./operations.html#/catalog'],
 ['analytics','Analytics','chart','./operations.html#/analytics'],
 ['inbox','Inbox','inbox','./operations.html#/inbox'],
 ['settings','Settings','settings','./operations.html#/settings']
];
const UW={menu:false,nav:false};
function uwEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function uwIcon(name,size=20){
 const paths={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',target:'M21 12a9 9 0 1 1-9-9M12 7a5 5 0 1 0 5 5M12 12l9-9M16 3h5v5',activity:'M2 12h4l3-7 6 14 3-7h4',people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',rooms:'M8 9h8v6H8zM2 2h5v5H2zM17 2h5v5h-5zM2 17h5v5H2zM17 17h5v5h-5zM7 7l2 2M17 7l-2 2M7 17l2-2M17 17l-2-2',layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',chart:'M3 3v18h18M7 15l4-6 4 3 6-8',inbox:'M4 4h16l2 13v3H2v-3L4 4zM2 14h6l2 3h4l2-3h6',settings:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',clock:'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',compass:'m16 8-3 5-5 3 3-5 5-3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',share:'M12 16V3m-4 4 4-4 4 4M5 11v10h14V11',menu:'M4 6h16M4 12h16M4 18h16',more:'M5 12h.01M12 12h.01M19 12h.01',close:'m6 6 12 12M6 18 18 6',bolt:'m13 2-9 12h7l-1 8 10-13h-7z'};
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.layers}"/></svg>`;
}
function uwHref(target){const [path,hash]=target.split('#'),params=new URLSearchParams(location.search||'');params.delete('panel');params.delete('worker');return path+(params.toString()?'?'+params.toString():'')+(hash?'#'+hash:'');}
function uwPanelHref(panel){const params=new URLSearchParams(location.search||'');params.delete('worker');params.set('panel',panel);return './?'+params.toString();}
function uwSavedOperations(){if(UW_MODE==='operations'&&typeof state!=='undefined')return state;try{return JSON.parse(localStorage.getItem('runeflow-public-preview-v2-workspace'))||{};}catch{return {};}}
function uwInboxCount(){const ops=uwSavedOperations();return (typeof workRecords==='function'?workRecords().filter(r=>r.pending).length:0)+(ops.operations?.tasks||[]).filter(t=>['Needs review','Blocked'].includes(t.status)).length+(ops.approvals||[]).filter(a=>a.status==='Pending').length;}
function uwActive(){if(UW_MODE!=='operations')return UW_MODE;if(['worker','workers','builder','deployment'].includes(route))return 'workers';if(['room','rooms','project-brief'].includes(route))return 'rooms';if(['catalog','agents','integrations'].includes(route))return 'catalog';if(['inbox','approvals','activity'].includes(route))return 'inbox';if(['settings','environments'].includes(route))return 'settings';return route==='analytics'?'analytics':'workforce';}
function uwSidebar(active=uwActive()){
 const count=uwInboxCount();
 return `<div class="uw-rail-heading" aria-hidden="true">WORKSPACE</div><nav class="uw-navigation" aria-label="Enterprise Studio navigation">${UW_NAV.map(([id,label,icon,href])=>`${id==='catalog'?'<span class="uw-nav-group" aria-hidden="true">Manage</span>':''}<a class="uw-nav-item ${id===active?'active':''}" href="${uwEscape(uwHref(href))}" data-unified-nav="${id}" ${id===active?'aria-current="page"':''} title="${label}">${uwIcon(icon,21)}<span>${label}</span>${id==='inbox'&&count?`<b class="uw-nav-count" aria-label="${count} items need attention">${count}</b>`:''}</a>`).join('')}</nav><div class="uw-rail-foot"><span class="uw-workspace-symbol" title="RuneFlow workspace">RF</span><span>RuneFlow workspace</span><span class="uw-sandbox-tag">Public preview</span></div>`;
}
function uwHeader(){
 const n=typeof commandWaitingItems==='function'?commandWaitingItems().length:0,isMap=UW_MODE!=='operations';
 const control=(action,label,icon,cls='')=>isMap?`<button class="uw-control ${cls}" data-act="${action}" title="${label}" aria-label="${label}">${uwIcon(icon,17)}<span>${label}</span></button>`:`<a class="uw-control ${cls}" href="${uwEscape(uwPanelHref(action))}" title="${label}" aria-label="${label}">${uwIcon(icon,17)}<span>${label}</span></a>`;
 return `<button class="uw-mobile-toggle" data-unified="navigation" aria-label="${UW.nav?'Close':'Open'} workspace navigation" aria-expanded="${UW.nav}">${uwIcon(UW.nav?'close':'menu')}</button><a class="uw-brand" href="${uwEscape(uwHref('./'))}" aria-label="RuneFlow Digital Workers Studio"><img class="uw-brandmark" src="assets/runeflow-mark.png" alt="" width="32" height="32"><span><strong>RuneFlow</strong><small class="rf-brand-sub">Digital Workers</small></span></a><div class="uw-product-context"><span>Workforce Studio</span><small>Sample workspace</small></div><nav class="uw-header-controls" aria-label="Workspace controls">${isMap?`<button class="uw-control uw-wait" data-act="waiting" ${!n?'disabled':''} aria-label="${n} waiting on you"><b>${n}</b><span>Waiting on you</span></button>`:`<a class="uw-control uw-wait" href="${uwEscape(uwPanelHref('waiting'))}" aria-label="${n} waiting on you"><b>${n}</b><span>Waiting on you</span></a>`}${control('since','Since you were away','clock','uw-since')}${control('direction','Give direction','compass','uw-direct')}<button class="uw-control uw-icon-control" ${isMap?'data-act="share"':'data-unified="share"'} aria-label="Share workspace" title="Share workspace">${uwIcon('share',18)}</button><button class="uw-control uw-icon-control" data-unified="menu" aria-label="Workspace options" aria-haspopup="true" aria-expanded="${UW.menu}">${uwIcon('more',20)}</button></nav>`;
}
function uwMenu(){return UW.menu?`<nav class="uw-menu" aria-label="Workspace options"><button data-runtime="open">Models & runtime</button><a href="${uwEscape(uwPanelHref('rules'))}">How this team works</a><a href="${uwEscape(uwPanelHref('settings'))}">Autonomy & notifications</a><a href="${uwEscape(uwHref('./operations.html#/catalog/integrations'))}">Connections & tools</a><a href="${uwEscape(uwHref('./operations.html#/settings'))}">Workspace administration</a></nav>`:'';}
function uwMount(){
 const active=uwActive();document.body.classList.add('unified-app','uw-'+UW_MODE);document.body.dataset.uwRoute=UW_MODE==='operations'?route:active;document.body.classList.toggle('uw-nav-open',UW.nav);
 const side=document.getElementById(UW_MODE==='operations'?'sidebar':UW_MODE==='studio'?'studio-nav':'workspace-nav');if(side){side.classList.add('uw-sidebar');const mobile=window.matchMedia('(max-width: 760px)').matches;side.inert=mobile&&!UW.nav;side.setAttribute('aria-hidden',String(mobile&&!UW.nav));const html=uwSidebar(active);if(side.innerHTML!==html)side.innerHTML=html;}
 const bar=document.getElementById(UW_MODE==='operations'?'topbar':'command-bar');if(bar){bar.classList.add('uw-header');const html=uwHeader();if(bar.innerHTML!==html)bar.innerHTML=html;}
 const menu=document.getElementById('uw-menu-host');if(menu)menu.innerHTML=uwMenu();
 const label=UW_NAV.find(x=>x[0]===active)?.[1]||'Studio';document.title=label+' | RuneFlow Digital Workers';
}
if(typeof opsShell==='function')opsShell=uwMount;
if(typeof cwBar==='function')cwBar=uwHeader;
if(typeof cwRenderMain==='function'){const previous=cwRenderMain;cwRenderMain=function(){previous();uwMount();};}
if(typeof studioRefresh==='function'){const previous=studioRefresh;studioRefresh=function(){previous();uwMount();};}
function uwBoot(){
 // app.js booted before the view extensions; rerender once using the retained route/state.
 if(UW_MODE==='operations')render();else uwMount();
 const panel=new URLSearchParams(location.search||'').get('panel');
 if(UW_MODE!=='operations'&&['waiting','since','direction','rules','settings','desktop'].includes(panel)){
  if(panel==='desktop'&&typeof enterpriseAction==='function'){const worker=new URLSearchParams(location.search||'').get('worker')||'';enterpriseAction('desktop',worker);}
  else if(panel==='rules')openSheet('rules','all');
  else if(panel!=='desktop')cwPerform(panel,{dataset:{}});
  const params=new URLSearchParams(location.search||'');params.delete('panel');params.delete('worker');history.replaceState(null,'',(params.toString()?'?'+params.toString():'./')+(location.hash||''));
 }
}
document.addEventListener('DOMContentLoaded',uwBoot);
document.addEventListener('click',async e=>{
 const nav=e.target.closest('[data-unified-nav]');if(nav){UW.nav=false;document.body.classList.remove('uw-nav-open');}
 const control=e.target.closest('[data-unified]');
 if(control){const action=control.dataset.unified;
  if(action==='navigation'){UW.nav=!UW.nav;uwMount();}
  if(action==='menu'){UW.menu=!UW.menu;uwMount();}
  if(action==='close-navigation'){UW.nav=false;uwMount();}
  if(action==='share'){const link=location.href;try{await navigator.clipboard.writeText(link);if(typeof toast==='function')toast('Workspace link copied.');}catch{if(typeof modal==='function')modal('Share workspace',`<p>Share this link with people who already have access.</p><label class="field">Workspace link<input readonly value="${uwEscape(link)}"></label>`);}}
 }else if(UW.menu&&!e.target.closest('.uw-menu')){UW.menu=false;uwMount();}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(UW.nav||UW.menu)){UW.nav=false;UW.menu=false;uwMount();}});
window.addEventListener('storage',e=>{if(e.key==='runeflow-public-preview-v2-workspace'||e.key==='runeflow.public-preview.command.v2')uwMount();});

window.addEventListener('resize',()=>uwMount());
