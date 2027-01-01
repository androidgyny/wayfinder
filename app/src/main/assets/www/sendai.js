// Original 32-unit line icons, keyed by the shared category artwork IDs.
const sendaiIcons = {
  "action-adventure": "M16 2 28 7v9q-1 8-12 14Q5 24 4 16V7Z M16 8v15M11 13h10",
  "action-rpg": "M5 27 25 7l3-3-1 7-16 16M5 17l10 10 M4 23l5 5 M3 29l4-4",
  "arcade": "M4 20h24v8H4zM10 20l4-10M18 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M22 16h3M8 24h3",
  "arena": "M27 16a11 11 0 1 1-22 0 11 11 0 1 1 22 0M2 16h8m12 0h8M16 2v8m0 12v8M16 15v2",
  "collections": "M4 4h6v24H4zM13 4h5v24h-5zM21 6l5-1 4 22-5 1zM5 21h5",
  "cards": "M8 8h18v21H8z M5 24 2 4l18-2 M17 13l5 5-5 6-5-6z",
  "fighting": "M3 15h9l4 5 4-4 2-8q0-6-9-6-7 0-9 5zM4 18l-1 7 12 4 2-8M22 9q9 0 7 7l-4 9-8-4",
  "shooters": "M4 16h7m10 0h7M16 4v7m0 10v7 M28 16a12 12 0 1 1-24 0 12 12 0 1 1 24 0M16 16h.1",
  "flight": "M16 2 19 13l11 7v3l-11-3 1 6 4 3H8l4-3 1-6-11 3v-3l11-7z",
  "metroidvania": "M4 7q5 7 12 4 7 3 12-4l-3 16-9 6-9-6zM9 15l4 3M23 15l-4 3M16 11V5",
  "pinball": "M22 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 20q0-4 4-2l8 7-2 3-9-5zM30 20q0-4-4-2l-8 7 2 3 9-5z",
  "platformers": "M2 24h10v5H2zM20 16h10v5H20zM6 19Q7 4 22 6M17 2l6 4-5 5",
  "puzzle-platformers": "M2 17h5a3 3 0 1 1 5 0h5v4a3 3 0 1 0 0 5v4H2Z M21 14h9v5h-9Z M5 10Q11 1 25 6 M21 2l5 4-5 4",
  "puzzles": "M4 6h8a4 4 0 1 1 8 0h6v7a4 4 0 1 1 0 8v6h-7a4 4 0 1 0-8 0H4v-7a4 4 0 1 0 0-8Z",
  "racing": "M4 29V5q6-4 12-1t12 0v15q-6 3-12 0T4 20M4 12q6-4 12-1t12 0M12 3v15M20 6v14",
  "rhythm": "M11 23V7l16-4v17M11 12l16-4M11 23a4.5 3.5 0 1 1-9 0 4.5 3.5 0 1 1 9 0M27 20a4.5 3.5 0 1 1-9 0 4.5 3.5 0 1 1 9 0",
  "roguelikes": "M16 2 29 11 25 25 16 30 5 24 3 11Z M3 11l13 11 13-11M16 2 9 16h14L16 2M16 22v8",
  "rpg": "M3 5q8-2 13 2 5-4 13-2v22q-8-2-13 2-5-4-13-2zM16 7v22M7 11l5 1M7 16l5 1M21 12l4-1",
  "run-gun": "M4 9h17l8 6-8 6H4l8-6zM3 4h10M3 26h10",
  "shmups": "M16 2 20 14l8 5 1 9-13-5-13 5 1-9 8-5zM16 14v5M6 7v4M26 7v4",
  "sandbox": "M16 2 29 9v15l-13 6-13-6V9zM3 9l13 7 13-7M16 16v14M9 6l13 7",
  "sports": "M29 16a13 13 0 1 1-26 0 13 13 0 1 1 26 0 M16 9l7 5-3 8h-8l-3-8zM16 9V3M9 14l-6-1M23 14l6-1M12 22l-4 4M20 22l4 4",
  "story": "M3 6h26v16H14l-8 6v-6H3zM9 12h14M9 17h9",
  "strategy": "M4 4h24v24H4zM12 4v24M20 4v24M4 12h24M4 20h24M5 5l6 6m2 2 6 6m2 2 6 6",
  "tower": "M5 3h5v5h4V3h4v5h4V3h5v10l-4 3 2 12H7l2-12-4-3zM9 16h14M16 28v-6",
  "visual-novels": "M3 4h25v17h-8l-8 7v-7H3zM16 17q-9-5-5-9 2-1 5 2 3-3 5-2 4 4-5 9z",
  "stealth": "M3 3l26 26M9 9Q5 11 2 16q10 14 21 7M14 6q9-1 16 10l-3 4M12 12a5.66 5.66 0 0 0 8 8",
  "horror": "M5 29V14a11 11 0 0 1 22 0v15l-5.5-4-5.5 4-5.5-4zM12 13v4M20 13v4",
  "point-click": "M10 10l7 20 3-9 9-3zM3 3l3 3M12 2v3M2 12h3M18 7l3-3M7 18l-3 3",
  "translations": "M2 5h17v15h-9l-5 4v-4H2zM7 16l3.5-8 3.5 8M8 14h5M23 11h7v14h-3v4l-6-4h-7",
  "homebrew": "M11 3h10M13 3v9L4 26q-2 3 2 3h20q4 0 2-3l-9-14V3M9 19q4-2 7 0t7 0M13 24h.3M19 23h.3",
  "multiplayer": "M15 10a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 27v-2a8 7 0 0 1 16 0v2zM20 5a5 5 0 1 1 0 10M22 18q8 0 8 8v1h-7",
  "backlog": "M11 5H5v24h22V5h-6M11 3h10v5H11zM9 15l2 2 4-5M18 15h5M10 23h2M18 23h5",
  "board": "M8 4h16q4 0 4 4v16q0 4-4 4H8q-4 0-4-4V8q0-4 4-4zM10 10h.7M21.3 10h.7M15.65 16h.7M10 22h.7M21.3 22h.7",
  "survival": "M14 2q9 5 7 12l4-3q4 11-9 11Q5 21 8 11l4 3q4-4 2-12Z M5 24l22 6M5 30l22-6",
  "farming": "M4 28q12-5 24 0M16 26v-6Q4 21 3 9q12 0 13 11M16 17Q15 4 29 3q-1 13-13 14Z",
  "fishing": "M8 16Q20 0 30 16 20 32 8 16ZM8 16l-6-6v12zM24 15h.2M20 9q-5 7 0 14",
  "open-world": "M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0M23 9l-4 10-10 4 4-10zM13 13l6 6M16 3v2M16 27v2M3 16h2M27 16h2",
  "word": "M4 4h24v24H4zM10 22l6-13 6 13M12 18h8"
};

const sendaiDefaults = {rail:'auto', ribbon:'on', color:'blue', view:'list', hints:'filled',source:'fixed',visibility:'always',clock:'off',immersive:'on',recent:'on',info:'both',counts:'on',motion:'on',intensity:'normal',galleryBg:'blur',interval:'5',galleryHints:'auto'};
let sendaiOptions = {...sendaiDefaults};
const sendaiStack = 'M2 10l14-7 14 7-14 7zM2 16l14 7 14-7M2 22l14 7 14-7';
const sendaiStar = 'M16 2l4 9 10 1-7.5 7 2 10L16 24 7.5 29l2-10L2 12l10-1z';
const sendaiHandheld = 'M6 6H26Q31 6 31 11V21Q31 26 26 26H6Q1 26 1 21V11Q1 6 6 6Z M10 10H22V22H10Z M4 16H8 M6 14V18 M25 18h.15 M27 14h.15';

function sendaiEffect(effect) {
 // Keep old saved presets usable, including the user's preference for no motion.
 if (effect==='static') return 'off';
 if (effect==='simple-snow') return 'snow';
 return [...$('#sendai-ribbon').options].some(o=>o.value===effect) ? effect : 'on';
}

function setSendaiOptions(value, save=true) {
 const rail = ['icons','names'].includes(value?.rail) ? value.rail : 'auto';
 // Retain the original ribbon key and 'on' value for existing saves.
 const ribbon = sendaiEffect(value?.ribbon);
 const color = Array.from($('#sendai-color').options).find(o=>o.value===value?.color)?.value || 'blue';
 const view = value?.view==='carousel' ? 'carousel' : 'list';
 const hints = value?.hints==='outline' ? 'outline' : 'filled';
 sendaiOptions = {...sendaiDefaults,rail,ribbon,color,view,hints};
 const wasRecent = sendaiRecent;
 for (const key of ['source','visibility','clock','immersive','recent','info','counts','motion','intensity','galleryBg','interval','galleryHints']) {
  if ([...$('#sendai-'+key).options].some(o=>o.value===value?.[key])) sendaiOptions[key]=value[key];
 }
 if (sendaiOptions.recent==='off') sendaiRecent=false;
 $('#sendai-footer').dataset.hints = hints;
 $('#sendai-side').dataset.hints = hints;
 for (const [key,option] of Object.entries(sendaiOptions)) $('#sendai-'+key).value = option;
 $('#sendai-intensity').closest('label').hidden=ribbon!=='on';
 $('#sendai-clock').closest('label').hidden=sendaiOptions.immersive!=='off';
 $('#sendai-color').previousElementSibling.textContent=sendaiOptions.source==='fixed'?'Background color':'Fallback color';
 document.body.dataset.sendaiView = view;
 if (presentation==='sendai') sendaiWake();
 if (presentation==='sendai' && !restoring) {
  syncCustomBackground();
  if (wasRecent!==sendaiRecent) update(); else renderSendai();
  updateAppearancePreview();
  syncSystemBarColor();
 }
 if (save) persist();
}

function sendaiSymbol(path) {
 const ns = 'http://www.w3.org/2000/svg';
 const svg = document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 32 32');
 svg.setAttribute('aria-hidden','true');
 const line = document.createElementNS(ns,'path');
 line.setAttribute('d',path);
 svg.append(line);
 return svg;
}

// Two thin sheets bend at different rates. Interpolating their edges lets each
// sheet narrow, turn over and fan out without translating a repeating texture.
const sendaiBackground = (() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let canvas, context, request, previousTime, paintedEffect, phase = 0;

 function paint(contextTarget=context,time=phase) {
  contextTarget.clearRect(0,0,960,540);
  const mode=sendaiOptions.ribbon;
  if(Object.hasOwn(skyEffects,mode))paintSky(contextTarget,mode,time/.46,[125,208,255],null);
  else paintWaves(contextTarget,mode,time,sendaiOptions.intensity);
 }

 function tick(now) {
  if(backdropHeld(sendaiOptions.ribbon)){
   previousTime=now;request=requestAnimationFrame(tick);return
  }
  const elapsed = now-previousTime;
  if (elapsed>=32) {
   phase += Math.min(elapsed,80)*.00046;
   previousTime = now;
   paint();
  }
  request = requestAnimationFrame(tick);
 }

 function sync() {
  const visible = document.body.dataset.presentation==='sendai' && sendaiOptions.ribbon!=='off' && !wallpaperKey(sendaiOptions.ribbon);
  if (visible && !canvas) {
   canvas = el('canvas','sendai-wave');
   canvas.setAttribute('aria-hidden','true');
   canvas.width = 960;
   canvas.height = 540;
   context = canvas.getContext('2d');
   $('#main').prepend(canvas);
  }
  const effectKey=sendaiOptions.ribbon+sendaiOptions.intensity;
  if (visible && paintedEffect!==effectKey) {
   paintedEffect=effectKey;
   paint();
  }
  if (canvas) canvas.hidden = !visible;
  const running = visible && backgroundActive && !reduced.matches &&
   !document.hidden && !document.querySelector('dialog[open]');
  if (running && !request) {
   previousTime = performance.now();
   request = requestAnimationFrame(tick);
  } else if (!running && request) {
   cancelAnimationFrame(request);
   request = null;
  }
 }

 function init() {
  document.addEventListener('visibilitychange',sync);
  reduced.addListener(sync);
  const observer = new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:['data-presentation']});
  observer.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
 }
 return {init,sync,preview:(target,elapsed)=>paint(target.getContext("2d"),phase+elapsed*.46)};
})();


// Category assignments belong to the library view, independently of presets.
const sendaiAssignments = new Map(), sendaiColors = new Map();
const sendaiHidden=new Set(), sendaiOrders=new Map();
function sendaiOrder() {
 return sendaiOrders.get(sendaiCategoryKey({recent:sendaiRecent,genre,favorite:favoritesOnly})) || sort;
}
let sendaiRecent = false;
function sendaiSections() {
 const list=sections().filter(s=>!s.genre || s.genre===genre || !sendaiHidden.has(s.genre));
 if (sendaiOptions.recent==='on') list.splice(2,0,{label:'Recently played',recent:true,genre:'',favorite:false});
 return list;
}
function sendaiIndex() {
 if (sendaiRecent) return 2;
 if (!genre) return favoritesOnly?1:0;
 return Math.max(0,sendaiSections().findIndex(section=>section.genre===genre));
}
function sendaiHistory() {
 return games.filter(g=>g.lastPlayed>0).sort((a,b)=>b.lastPlayed-a.lastPlayed).slice(0,20);
}
const sendaiSymbols = {...sendaiIcons, stack:sendaiStack, star:sendaiStar, handheld:sendaiHandheld};

function restoreSendaiIcons(saved) {
 if (Array.isArray(saved.sendaiHidden)) for (const name of saved.sendaiHidden) {
  if (typeof name==='string') sendaiHidden.add(name);
 }
 if (Array.isArray(saved.sendaiOrders)) for (const pair of saved.sendaiOrders) {
  if (Array.isArray(pair) && typeof pair[0]==='string' && ['az','za','recent','favorites'].includes(pair[1])) sendaiOrders.set(pair[0],pair[1]);
 }
 sendaiRecent=saved.presentation==='sendai' && saved.sendaiRecent===true;
 const colors=new Set([...$('#sendai-color').options].map(o=>o.value));
 if (Array.isArray(saved.sendaiColors)) for (const pair of saved.sendaiColors) {
  if (Array.isArray(pair) && typeof pair[0]==='string' && colors.has(pair[1])) sendaiColors.set(...pair.slice(0,2));
 }
 // Older versions displayed Chicago's assignments. Import supported icons once.
 const legacy = !Array.isArray(saved.sendaiIcons);
 const pairs = legacy ? saved.portland?.art : saved.sendaiIcons;
 if (!Array.isArray(pairs)) return;
 for (const pair of pairs) {
  if (!Array.isArray(pair) || typeof pair[0]!=='string' || typeof pair[1]!=='string') continue;
  const [key,icon] = pair;
  if (legacy && portlandNormalize(key) && portlandMatch(key)===icon) continue;
  if (Object.hasOwn(sendaiSymbols,icon)) sendaiAssignments.set(legacy ? 'genre:'+key : key,icon);
 }
}

function sendaiCategoryKey(section) {
 if (section.recent) return 'history';
 if (section.favorite) return 'favorites';
 return section.genre ? 'genre:'+section.genre : 'all';
}

function sendaiAutoIcon(section) {
 if (section.recent) return 'M3 15a13 13 0 1 1 3 10M3 7v8h8M16 8v9l6 3';
 if (section.favorite) return sendaiStar;
 if (!section.genre) return sendaiStack;
 const name = portlandNormalize(section.genre);
 if (!name) return null;
 const aliases = {
  'co op':'multiplayer', coop:'multiplayer', multiplayer:'multiplayer',
  'party games':'multiplayer', tabletop:'board',
  cozy:'farming', 'fan translated':'translations',
  'play later':'backlog', 'horror games':'horror', 'open world rpgs':'open-world'
 };
 const id = Object.hasOwn(aliases,name) ? aliases[name] : portlandMatch(section.genre);
 return sendaiIcons[id];
}

function sendaiPickIcon(index,focusColor=false) {
 const list = sendaiSections();
 const category = $('#sendai-icon-category');
 const options = $('#sendai-icon-options');
 category.replaceChildren(...list.map(section=>new Option(section.label,sendaiCategoryKey(section))));
 category.selectedIndex = index;
 function fill() {
  const section = list[category.selectedIndex];
  const key = sendaiCategoryKey(section);
  const tint=$('#sendai-tint');
  tint.replaceChildren(new Option('Use fallback',''),...[...$('#sendai-color').options].map(o=>new Option(o.text,o.value)));
  tint.value=sendaiColors.get(key)||'';
  tint.onchange=()=>{
   if (tint.value) sendaiColors.set(key,tint.value); else sendaiColors.delete(key);
   setSendaiOptions({...sendaiOptions,source:'category'});
  };
  const active = sendaiAssignments.get(key) || '';
  options.replaceChildren();
  function add(id,label,path) {
   const button = el('button','secondary');
   button.setAttribute('aria-pressed',String(id===active));
   button.append(sendaiSymbol(path),el('span','',label));
   button.onclick = () => {
    if (id) sendaiAssignments.set(key,id);
    else sendaiAssignments.delete(key);
    hideDialog('#sendai-picker');
    sendaiRail($('#sendai-rail-view'));
    if (!topDialog()) galleryFocus();
    persist();
   };
   options.append(button);
  }
  add('','Automatic',sendaiAutoIcon(section) || sendaiStack);
  add('stack','Stack',sendaiStack);
  add('star','Star',sendaiStar);
  add('handheld','Handheld',sendaiHandheld);
  for (const [id,label] of portlandScenes) {
   if (Object.hasOwn(sendaiIcons,id)) add(id,label,sendaiIcons[id]);
  }
 }
 category.onchange = fill;
 fill();
 showDialog('#sendai-picker');
 controllerFocus(focusColor?$('#sendai-tint'):category,true);
}


function sendaiOpen(index) {
 const list = sendaiSections();
 const target=(index+list.length)%list.length;
 const next=list[target];
 const distance=(target-sendaiIndex()+list.length)%list.length;
 const transition=sendaiBeginTransition(distance,list.length);
 sendaiRecent = !!next.recent;
 favoritesOnly = next.favorite;
 setGenre(next.genre,true);
 transition?.();
 galleryFocus();
 queueCarouselSave();
}

function sendaiRail(rail) {
 const list = sendaiSections();
 const current = sendaiIndex();
 // Keep the crossbar anchored at 23%, with icon centers between 5% and 95%.
 const count = Math.min(11,list.length);
 const first = count>=7 ? -2 : count>=3 ? -1 : 0;
 const leftStep = first ? 18/-first : 0;
 const rightStep = 72/(count+first-1);
 rail.style.setProperty('--sd-slot',Math.min(leftStep||rightStep,rightStep)-.2+'%');
 const previous = Number(rail.dataset.index);
 rail.dataset.index = current;
 const fragment = document.createDocumentFragment();
 for (let offset=first; offset<first+count; offset++) {
  const index = (current+offset+list.length)%list.length;
  const section = list[index];
  const name = section.label.replace(/^★ /,'');
  const button = el('button','sendai-category');
  button.style.left = (23+offset*(offset<0?leftStep:rightStep))+'%';
  button.setAttribute('aria-label',name);
  button.setAttribute('aria-current',String(offset===0));
  button.title = name;
  button.onclick = () => offset===0 ? sendaiOverview() : sendaiOpen(index);
  button.oncontextmenu = event => {
   event.preventDefault();
   if (topDialog()) return;
   if (index!==sendaiIndex()) sendaiOpen(index);
   sendaiOptionsPanel('category');
  };
  const assignment = sendaiAssignments.get(sendaiCategoryKey(section));
  const icon = sendaiSymbols[assignment] || sendaiAutoIcon(section);
  if (offset && (sendaiOptions.rail==='names' || (!icon && sendaiOptions.rail==='auto'))) {
   button.append(el('span','sendai-name',name));
  } else button.append(sendaiSymbol(sendaiOptions.rail==='names' ? sendaiStack : icon || sendaiStack));
  fragment.append(button);
 }
 rail.replaceChildren(fragment);
 const label=$('#sendai-label');
 label.textContent=list[current].label.replace(/^★ /,'');
 if (sendaiOptions.counts==='on') label.append(el('small','',filtered.length.toLocaleString()));
 if (sendaiOptions.motion==='on' && Number.isFinite(previous) && previous!==current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const distance = (current-previous+list.length)%list.length;
  const start = (distance<=list.length/2 ? Math.min(12,rightStep) : -Math.min(12,leftStep||rightStep))+'%';
  for (const animation of rail.getAnimations()) animation.cancel();
  rail.animate([{transform:'translateX('+start+')'},{transform:'none'}],{duration:180,easing:'ease-out'});
 }
}

function sendaiArtwork(game) {
 const frame = $('#sendai-art');
 frame.hidden = !game;
 if (game && frame.pendingGame===game.id && frame.requestedCover===game.image && frame.requestedTitle===game.title) return;
 clearTimeout(frame.fallbackTimer);
 frame.pendingGame=game?.id;
 frame.requestedCover=game?.image;
 frame.requestedTitle=game?.title;
 if (!game) {
  frame.replaceChildren();
  frame.onclick=null;
  return;
 }
 frame.setAttribute('aria-label','Play '+game.title);
 frame.onclick = () => play(game.id,$('#grid .presentation-selected'));

 // A second navigation can arrive before the first request resolves. Keep
 // the last painted layer in place, discarding only the unfinished request.
 const request=frame.querySelector('#sendai-cover');
 if(request?.hidden){
  request.onload=request.onerror=null;
  request.remove();
 }
 else request?.removeAttribute('id');
 frame.querySelector('.sendai-placeholder')?.remove();
 const old=frame.querySelector('img:last-child');
 if(old && old.getAttribute('src')===game.image){
  old.id='sendai-cover';
  old.alt=game.title+' cover';
  return;
 }
 const fallback=()=>{
  // Don't flash text for a missing cover passed during a held scroll.
  frame.fallbackTimer=setTimeout(()=>{
   if(frame.isConnected)frame.replaceChildren(el('span','sendai-placeholder',game.title));
  },180);
 };
 if(!game.image)return fallback();
 const image=el('img');
 image.id='sendai-cover';
 image.alt='';
 image.hidden=true;
 image.onload=()=>{
  // Release the closure over the previous cover after each handoff.
  image.onload=image.onerror=null;
  if(!image.isConnected || frame.lastChild!==image)return;
  image.alt=game.title+' cover';
  image.hidden=false;
  if(!old)return;
  // Finish an interrupted fade before reusing its top layer as the base.
  for(const layer of frame.querySelectorAll('img'))if(layer!==image&&layer!==old)layer.remove();
  old.getAnimations().filter(a=>a.id==='sendai-cover-fade').forEach(a=>a.cancel());
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)old.remove();
  else{
   const fade=image.animate([{opacity:0},{opacity:1}],{duration:200,id:'sendai-cover-fade'});
   fade.onfinish=()=>old.remove();
  }
 };
 image.onerror=()=>{
  image.onload=image.onerror=null;
  if(!image.isConnected || frame.lastChild!==image)return;
  image.remove();
  fallback();
 };
 frame.append(image);
 image.src=game.image;
}

function sendaiThumbnail(row,game) {
 const frame = row.querySelector('.sendai-thumbnail');
 if (frame.dataset.image===game.image) return;
 frame.dataset.image = game.image;
 const fallback = () => frame.replaceChildren(el('span','',Array.from(game.title)[0] || '–'));
 if (!game.image) return fallback();
 const image = el('img');
 image.alt = '';
 image.onerror = () => {if(image.parentNode===frame)fallback()};
 frame.replaceChildren(image);
 image.src = game.image;
}

// Animate the entire step on the same timeline, including the incoming edge.
// A page jump, sort, or search replaces the window without crossing unrelated rows.
function sendaiScrollStep(grid,rows,index,positions,center){
 const previous=grid.querySelector('.sendai-row.presentation-selected');
 const step=Number(rows.get(filtered[index]?.id)?.dataset.slot)-center;
 if(previous!==rows.get(filtered[index-step]?.id))return null;
 if(!previous||Math.abs(step)!==1||document.hidden||topDialog()||sendaiOptions.motion==='off'||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 const now=performance.now(),rapid=now-grid._lastStep<150;
 grid._lastStep=now;
 const edge=positions[1]-positions[0];
 return {step,edge,duration:rapid?55:110};
}
function sendaiMoveRow(row,slot,positions,center,motion){
 row._slide?.cancel();
 row.classList.remove('sd-scrolling');
 const old=slot+motion.step;
 const start=positions[old]??positions[slot]+motion.edge*motion.step;
 const height=i=>center===1?(i===center?'32%':'9.5%'):(i===center?'13.4%':'6.4%');
 if(slot===center)row.classList.add('sd-scrolling');
 // Wait until an entering row clears the category heading or footer before fading it in.
 const frames=[{top:start+'%',height:height(old)},{top:positions[slot]+'%',height:height(slot)}];
 if(positions[old]===undefined){
  frames[0].opacity=0;
  frames[1].opacity=1;
  frames.splice(1,0,{offset:.84,opacity:0});
 }
 const slide=row.animate(frames,{duration:motion.duration,easing:'ease-out'});
 row._slide=slide;
 slide.onfinish=()=>{
  if(row._slide!==slide)return;
  row._slide=null;
  row.classList.remove('sd-scrolling');
 };
}

function sendaiRows() {
 $('#grid .sd-outgoing')?.remove();
 const grid = $('#grid');
 const index = Math.max(0,filtered.findIndex(game=>game.id===presentationId));
 const current = filtered[index];
 presentationId = current?.id || null;
 controllerGameId = presentationId;
 const rows = new Map([...grid.querySelectorAll('.sendai-row')].map(row=>[row.dataset.id,row]));
 const carousel = sendaiOptions.view==='carousel';
 const positions = carousel ? [39.5,61.5,83.5] : [37,43.8,54.5,65.2,72,78.8,85.6];
 const center = carousel ? 1 : 2;
 const motion=sendaiScrollStep(grid,rows,index,positions,center);
 for (let slot=0; slot<positions.length; slot++) {
  const game = filtered[index+slot-center];
  if (!game) continue;
  let row = rows.get(game.id);
  if (!row) {
   row = el('button','game sendai-row');
   row.dataset.id = game.id;
   const symbol = carousel ? el('span','sendai-thumbnail cover') : sendaiSymbol(sendaiHandheld);
   const copy=el('span','sd-copy');
   copy.append(el('span','sendai-title'),el('small','sd-detail'));
   row.append(symbol,copy);
   row.onclick = () => {
    if (presentationId===game.id) play(game.id,row);
    else {
     presentationId = game.id;
     sendaiRows();
     galleryFocus();
     queueCarouselSave();
    }
   };
   row.oncontextmenu = event => {
    event.preventDefault();
    if (topDialog()) return;
    presentationId=game.id;
    sendaiRows();
    queueCarouselSave();
    sendaiOptionsPanel('game');
   };
   grid.append(row);
  }
  rows.delete(game.id);
  if (carousel) sendaiThumbnail(row,game);
  if(motion)sendaiMoveRow(row,slot,positions,center,motion);
  else if(row.dataset.slot!==String(slot)){
   row._slide?.cancel();row._slide=null;row.classList.remove('sd-scrolling');
  }
  row.dataset.slot=slot;
  row.style.top = positions[slot]+'%';
  row.tabIndex = slot===center ? 0 : -1;
  row.classList.toggle('presentation-selected',slot===center);
  row.classList.toggle('sendai-long',game.title.length>30);
  row.classList.toggle('sendai-far',slot===0 || slot>=5);
  row.setAttribute('aria-current',String(slot===center));
  const title = row.querySelector('.sendai-title');
  if (title.textContent!==game.title) title.textContent = game.title;
  const detail=row.querySelector('.sd-detail');
  detail.textContent=slot===center ? sendaiDetail(game) : '';
  row.title = game.title;
  syncFavoriteCard(row,game);
 }
 for (const row of rows.values()) row.remove();
 sendaiArtwork(carousel ? null : current);
 sendaiAtmosphere(current);
 $('#sendai-origin').textContent=sendaiRecent && current && sendaiOptions.info!=='both' ? current.genre : '';
 $('#sendai-count').textContent = current ? (index+1)+' / '+filtered.length : '';
 for (const button of document.querySelectorAll('[data-sendai-game]')) button.disabled = !current;
}

function renderSendai() {
 const grid = $('#grid');
 if (!$('#sendai-art') || grid.dataset.sendaiView!==sendaiOptions.view) {
  grid.dataset.sendaiView = sendaiOptions.view;
  const art = el('button','cover');
  art.id = 'sendai-art';
  art.oncontextmenu=event=>{event.preventDefault();if (!topDialog()) sendaiOptionsPanel('game');};
  art.tabIndex = -1;
  grid.replaceChildren(art);
 }
 sendaiBackground.sync();
 sendaiClock(true);
 sendaiRail($('#sendai-rail-view'));
 sendaiRows();
 grid.querySelector('.sendai-empty')?.remove();
 if (!filtered.length && !query) {
  grid.append(el('p','sendai-empty',sendaiRecent ? 'Games you play will appear here.' : favoritesOnly ? 'Press Select on a game to add it to Favorites.' : 'Add a game to start your library.'));
 }
 $('#load').hidden = true;
 $('#empty').hidden = true;
 syncSearchFeedback();
}

function sendaiController(action) {
 if (action==='back') return galleryBack();
 const active = document.activeElement;
 if (active?.matches('input,textarea,select')) {
  if (action!=='down' && action!=='activate') return false;
  active.blur();
  native?.hideKeyboard?.();
  galleryFocus();
  return true;
 }
 if (action==='activate' && active?.matches('button') && !active.closest('#grid')) {
  active.click();
  return true;
 }
 if (['left','right','genrePrev','genreNext'].includes(action)) {
  sendaiOpen(sendaiIndex()+(['left','genrePrev'].includes(action) ? -1 : 1));
  return true;
 }
 const page = sendaiOptions.view==='carousel' ? 3 : 7;
 const delta = {up:-1,down:1,pageUp:-page,pageDown:page}[action];
 if (delta!==undefined) {
  const index = filtered.findIndex(game=>game.id===presentationId);
  const next = filtered[Math.max(0,Math.min(filtered.length-1,index+delta))];
  if (next && next.id!==presentationId) {
   presentationId = next.id;
   sendaiRows();
   queueCarouselSave();
  }
  galleryFocus();
  return true;
 }
 const game = filtered.find(item=>item.id===presentationId);
 if (!game) return false;
 if (action==='activate') play(game.id,$('#grid .presentation-selected'));
 else if (action==='edit') editGame(game);
 else if (action==='favorite') toggleFavorite(game.id);
 else return false;
 return true;
}

function initSendai() {
 sendaiBackground.init();
 initSendaiExtras();
 initSendaiMenus();
 $('#sendai-assign').onclick = () => sendaiPickIcon(sendaiIndex());
 $('#sendai-picker-close').onclick = () => hideDialog('#sendai-picker');
 for (const key of Object.keys(sendaiDefaults)) {
  $('#sendai-'+key).onchange = event => setSendaiOptions({...sendaiOptions,[key]:event.target.value});
 }
 const main = $('#main');
 const rail = el('nav','sendai-part');
 rail.id = 'sendai-rail-view';
 rail.setAttribute('aria-label','Categories');
 const label = el('h1','sendai-part');
 label.id = 'sendai-label';
 const footer = el('nav','sendai-part');
 footer.id = 'sendai-footer';
 footer.setAttribute('aria-label','Game controls');
 for (const [key,title,action] of [['A','Play','activate'],['X','Edit','edit'],['Y','Search','search'],['LB','Previous category','genrePrev'],['RB','Next category','genreNext'],['LT','Previous page','pageUp'],['RT','Next page','pageDown']]) {
  const button = el('button');
  button.setAttribute('aria-label',title);
  button.append(el('b',key.length===1 ? 'sendai-face' : 'sendai-shoulder',key));
  if (key.length===1) button.append(key==='X'?'Edit / Hold for options':title);
  if (['activate','edit','pageUp','pageDown'].includes(action)) button.dataset.sendaiGame = '';
  if (action==='pageUp'||action==='pageDown') {
   const direction=action==='pageUp'?-1:1;
   button.title=title+' · Hold to jump by letter when sorted by title';
   button.oncontextmenu=e=>e.preventDefault();
   button.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    e.stopPropagation();
    button.setPointerCapture(e.pointerId);
    pageTrigger(direction,true);
   };
   button.onpointerup=e=>{if (e.isPrimary && e.button===0) pageTrigger(direction,false);};
   button.onpointercancel=cancelPageTrigger;
  }
  button.onclick = event => {
   if (event.detail && (action==='pageUp'||action==='pageDown')) return;
   if (action==='search') controller('search');
   else {galleryFocus();sendaiController(action);}
  };
  footer.append(button);
  if (key==='RB' || key==='RT') footer.append(el('span','',key==='RB'?'Hold for categories':'Page'));
 }
 const count = el('span');
 count.id = 'sendai-count';
 footer.append(count);
 main.append(rail,label,footer);
 let start, suppressUntil=0;
 main.addEventListener('pointerdown',event=>{
  if (presentation==='sendai' && event.isPrimary) start = {x:event.clientX,y:event.clientY};
 });
 main.addEventListener('pointercancel',()=>{start=null;});
 main.addEventListener('pointerup',event=>{
  if (!start || presentation!=='sendai') return;
  if (topDialog()) {start=null;suppressUntil=performance.now()+350;return;}
  const dx = event.clientX-start.x, dy = event.clientY-start.y;
  start = null;
  if (Math.max(Math.abs(dx),Math.abs(dy))<30) return;
  suppressUntil = performance.now()+350;
  if (Math.abs(dx)>Math.abs(dy)) controller(dx<0?'right':'left');

 });
 main.addEventListener('click',event=>{
  if (presentation==='sendai' && event.detail && performance.now()<suppressUntil) {
   event.preventDefault();
   event.stopImmediatePropagation();
  }
 },true);
}


let sendaiFullscreenActive=false;
let sendaiIdleTimer,sendaiTimeTimer,sendaiTintTimer,sendaiFade;
function sendaiWake() {
 const footer=$('#sendai-footer');
 if (!footer) return;
 clearTimeout(sendaiIdleTimer);
 footer.classList.remove('idle');
 document.body.classList.remove('sendai-idle');
 if (sendaiOptions.visibility==='auto' || sendaiOptions.immersive!=='off') {
  sendaiIdleTimer=setTimeout(()=>{
   if (controllerControlsScope===document) return;
   footer.classList.toggle('idle',sendaiOptions.visibility==='auto');
   document.body.classList.add('sendai-idle');
  },3600);
 }
}

let batteryPercentage=true;
function syncBatterySetting(status){
 const row=$('#battery-percentage').closest('label');
 const anchor=$(({seattle:'#rain-immersive',taipei:'#taipei-immersive',tokyo:'#tokyo-immersive',dashboard:'#bx-option-immersive',kyoto:'#kyoto-ambient',sendai:'#sendai-immersive'})[presentation]||'#sendai-immersive')?.closest('.settings-row');
 if(anchor && anchor.nextElementSibling!==row)anchor.after(row);
 row.hidden=!status;
 $('#battery-percentage').value=batteryPercentage?'on':'off';
}
window.refreshImmersiveBattery=()=>{
 if(sendaiFullscreenActive&&!document.hidden)sendaiClock();
};
let lastSendaiStatus;
function sendaiClock(fromRender=false) {
 const state=[presentation,rainOptions.immersive,taipeiOptions.immersive,sendaiOptions.immersive,sendaiOptions.clock,$('#apps-drawer').open,$('#sendai-gallery').open,document.hidden].join();
 if(fromRender===true && state===lastSendaiStatus)return;
 lastSendaiStatus=state;
 clearTimeout(sendaiTimeTimer);
 const clock=$('#sendai-time');
 if (!clock) return;
 const immersive=(presentation==='seattle'&&rainOptions.immersive==='on'||presentation==='taipei'&&taipeiOptions.immersive==='on'||presentation==='tokyo'&&tokyoOptions.immersive==='on'||presentation==='dashboard'&&dashboardOptions.immersive==='on'||presentation==='kyoto'||presentation==='sendai' && (sendaiOptions.immersive!=='off' || $('#sendai-gallery').open)) && !$('#apps-drawer').open;
 document.body.classList.toggle('sendai-immersive',immersive&&presentation==='sendai');
 if (immersive!==sendaiFullscreenActive) {
  sendaiFullscreenActive=immersive;
  native?.sendaiFullscreen?.(immersive);
 }
 const status=immersive && (presentation==='seattle'||presentation==='taipei'||presentation==='tokyo'||presentation==='dashboard'||presentation==='kyoto'||sendaiOptions.immersive==='on');
 syncBatterySetting(status);
 const meter=$('#sendai-battery');
 const battery=status && !document.hidden ? native?.batteryPercent?.() : -1;
 meter.hidden=!(battery>=0 && battery<=100);
 if (!meter.hidden) {
  meter.style.setProperty('--charge',battery+'%');
  const charging=!!native?.batteryCharging?.();
  meter.classList.toggle('charging',charging);
  $('#battery-level').textContent=batteryPercentage?battery+'%':'';
  meter.title=battery+'%'+(charging?' · Charging':'');
  meter.setAttribute('aria-label','Battery '+meter.title);
 }
 const visible=(['dashboard','tokyo','taipei','seattle'].includes(presentation)?immersive:['kyoto','sendai'].includes(presentation)) && !$('#apps-drawer').open && (immersive?status:sendaiOptions.clock==='on') && !document.hidden;
 clock.hidden=!visible;
 if (!visible) return;
 clock.textContent=new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
 sendaiTimeTimer=setTimeout(sendaiClock,60020-Date.now()%60000);
}

function sendaiPaint(color,rgb) {
 const body=document.body;
 if (body.dataset.sendaiColor===color && body.style.getPropertyValue('--sd-art')===(rgb||'')) return;
 const layer=$('#sendai-fade');
 sendaiFade?.cancel();
 const animate=!restoring && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
 if (animate) layer.style.background=getComputedStyle(body).background;
 body.dataset.sendaiColor=color;
 body.style.setProperty('--sd-art',rgb||'');
 if (animate) sendaiFade=layer.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-out'});
 syncSystemBarColor();
}
function sendaiAtmosphere(game) {
 clearTimeout(sendaiTintTimer);
 const {color,source}=sendaiOptions;
 if (source==='category') {
  const key=sendaiCategoryKey({recent:sendaiRecent,genre,favorite:favoritesOnly});
  return sendaiPaint(sendaiColors.get(key)||color);
 }
 if (source!=='art' || !game?.image) return sendaiPaint(color);
 if (!document.body.dataset.sendaiColor) sendaiPaint(color);
 sendaiTintTimer=setTimeout(()=>{
  const img=$('#sendai-cover')||$('#grid .presentation-selected .sendai-thumbnail img');
  const apply=()=>{
   if (presentation!=='sendai'||game.id!==presentationId||sendaiOptions.source!=='art'||(img && !img.isConnected)) return;
   const rgb=img && coverColor(img);
   sendaiPaint(rgb?'adaptive':color,rgb||'');
  };
  if (!img || img.complete) apply();
  else {
   img.addEventListener('load',apply,{once:true});
   img.addEventListener('error',apply,{once:true});
  }
 },400);
}

function sendaiLetter(game) {
 const first=Array.from(game.title.trim().normalize('NFD'))[0]||'#';
 return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : '#';
}
function sendaiRandom() {
 const dialog=$('#sendai-random-dialog');
 dialog.querySelectorAll('.sendai-pool').forEach(b=>b.remove());
 const pools=[['Current list',filtered],['All games',games],['Never played',games.filter(g=>!g.lastPlayed)]];
 for (const [label,pool] of pools) {
  const button=el('button','secondary sendai-pool',label+' · '+pool.length);
  button.disabled=!pool.length;
  button.onclick=()=>{
   const candidates=pool.length>1 ? pool.filter(g=>g.id!==presentationId) : pool;
   const pick=candidates[Math.floor(Math.random()*candidates.length)];
   hideDialog('#sendai-random-dialog');
   if (pool!==filtered) {
    query=''; $('#search').value='';
    if(presentation==='kyoto')kyotoOpen(0);else sendaiOpen(0);
   }
   presentationId=pick.id;
   if(presentation==='kyoto')renderPresentation();else sendaiRows();
   galleryFocus();
   queueCarouselSave();
   effect('page');
   if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const row of document.querySelectorAll('.sendai-row')) {
     row.animate([{translate:'0 -6vh',opacity:.15},{translate:'0 0',opacity:1}],{duration:380,easing:'cubic-bezier(.1,.7,.2,1)'});
    }
   }
  };
  dialog.append(button);
 }
 showDialog('#sendai-random-dialog');
 controllerFocus(dialog.querySelector('.sendai-pool:enabled')||dialog.querySelector('.close'),true);
}
function initSendaiExtras() {
 const random=el('button','secondary','Random');
 random.id='sendai-random';
 random.onclick=sendaiRandom;
 const clock=el('time');
 clock.id='sendai-time';
 clock.hidden=true;
 $('.app-actions').prepend(random);
 const status=el('div');
 status.id='sendai-status';
 const battery=el('span');
 battery.id='sendai-battery';
 battery.hidden=true;
 battery.setAttribute('role','img');
 const level=el('span');
 level.id='battery-level';
 level.setAttribute('aria-hidden','true');
 battery.append(level);
 status.append(clock,battery);
 const option=el('select'),row=el('label','settings-row');
 option.id='battery-percentage';
 option.append(new Option('On','on'),new Option('Off','off'));
 option.onchange=()=>{batteryPercentage=option.value==='on';sendaiClock();persist();};
 row.append(el('span','','Battery percentage'),option);
 $('#sendai-immersive').closest('label').after(row);
 $('.topbar').append(status);
 new MutationObserver(sendaiClock).observe($('#apps-drawer'),{attributes:true,attributeFilter:['open']});
 $('#sendai-random-dialog .close').onclick=()=>{hideDialog('#sendai-random-dialog');galleryFocus();};
 for (const id of ['fade','origin','letter']) {
  const node=el('div','sendai-part');
  node.id='sendai-'+id;
  $('#main').prepend(node);
 }
 let browsing=false;
 const sync=()=>{
  if (presentation==='sendai' && !browsing) sendaiWake();
  browsing=presentation==='sendai';
  sendaiClock();
  if (presentation!=='sendai') {
   clearTimeout(sendaiTintTimer);
   clearTimeout(sendaiIdleTimer);
  }
 };
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-presentation']});
 document.addEventListener('visibilitychange',sync);
 // Only deliberate controls access can reveal hidden chrome. A tap on the
 // otherwise blank header (including the clock) works even in clean mode.
 $('.topbar').addEventListener('click',event=>{
  if (presentation==='sendai' && !event.target.closest('input,button,.search')) sendaiWake();
 });
 document.addEventListener('focusin',event=>{
  if (presentation==='sendai' && event.target.closest('#sendai-footer,.app-actions')) sendaiWake();
 });
 new MutationObserver(()=>{
  if (presentation==='sendai' && !controllerControlsScope) sendaiWake();
 }).observe(document.body,{attributes:true,attributeFilter:['data-controller-navigation']});
}

function sendaiDetail(game,info=sendaiOptions.info) {
 if (info==='off') return '';
 let played='Not yet played';
 if (game.lastPlayed>0) {
  const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
  const days=Math.max(0,(day(new Date())-day(new Date(game.lastPlayed)))/86400000);
  played=days===0?'Played today':days===1?'Played yesterday':days<31?'Played '+days+' days ago':
   'Played '+new Date(game.lastPlayed).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
 }
 return info==='both' && !genre && game.genre ? game.genre+' · '+played : played;
}

function sendaiBeginTransition(distance,total) {
 if (!distance || sendaiOptions.motion==='off' || document.hidden || topDialog() ||
     matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 const grid=$('#grid');
 const out=el('div','sd-outgoing');
 out.setAttribute('aria-hidden','true');
 out.inert=true;
 for (const row of grid.querySelectorAll(':scope > .sendai-row')) {
  const copy=row.cloneNode(true);
  copy.classList.remove('game','presentation-selected','sendai-row');
  copy.classList.add('sd-ghost');
  copy.classList.toggle('sd-was-selected',row.classList.contains('presentation-selected'));
  copy.removeAttribute('data-id');
  copy.disabled=true;
  out.append(copy);
 }
 const direction=distance<=total/2?1:-1;
 return ()=>{
  grid.append(out);
  const fade=out.animate([{opacity:.85},{opacity:0,transform:'translateX('+(-direction*2)+'vw)'}],{duration:125,easing:'ease-out'});
  fade.onfinish=()=>out.remove();
  for (const row of grid.querySelectorAll(':scope > .sendai-row')) {
   row.animate([{opacity:0,transform:'translate('+direction*2+'vw,-50%)'},{opacity:1,transform:'translate(0,-50%)'}],
    {duration:175,delay:42,fill:'backwards',easing:'ease-out'});
  }
 };
}
