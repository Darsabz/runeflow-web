'use strict';
// Only communicate route labels; no workspace contents leave this frame.
function rfPreviewRoute(){let view='studio';if(location.pathname.endsWith('executive.html'))view='priorities';else if(location.pathname.endsWith('operations.html')){const route=(location.hash||'').split('/')[1];view=['worker','workers','builder','deployment'].includes(route)?'workers':['room','rooms','project-brief'].includes(route)?'rooms':route==='analytics'?'analytics':'operations';}return view;}
function rfPreviewNotify(){if(window.parent!==window)window.parent.postMessage({type:'runeflow-preview-route',view:rfPreviewRoute()},location.origin);}
window.addEventListener('hashchange',rfPreviewNotify);window.addEventListener('DOMContentLoaded',rfPreviewNotify);
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.parent)return;if(e.data?.type==='runeflow-preview-visibility'&&typeof ES!=='undefined'&&ES.state){if(e.data.visible===false){window.rfPreviewWasPaused=ES.state.paused;ES.state.paused=true;}else if(window.rfPreviewWasPaused!==undefined){ES.state.paused=window.rfPreviewWasPaused;delete window.rfPreviewWasPaused;}}});

window.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.parent!==window&&!document.querySelector('[role="dialog"], .cw-scrim, .modal-backdrop, #rf-runtime'))window.parent.postMessage({type:'runeflow-preview-escape'},location.origin);},true);
