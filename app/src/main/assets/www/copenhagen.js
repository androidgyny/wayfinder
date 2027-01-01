// Copenhagen keeps a twelve-slot hand. Search and Review borrow the surface,
// while the saved table and its undo stack remain independent of both views.
let copenhagenIds=[],copenhagenKept=[],copenhagenFilter=null;
let cph={history:[],recent:[],home:null,moving:null,column:null,cursor:0};
function copenhagenSnapshot(){
 return {ids:copenhagenIds.slice(),kept:copenhagenKept.slice(),id:presentationId,cursor:cph.cursor};
}
function copenhagenRestore(hand){
 copenhagenIds=hand.ids.slice();copenhagenKept=hand.kept.slice();presentationId=hand.id;cph.cursor=hand.cursor;
}
function copenhagenCheckpoint(){
 cph.history.push(copenhagenSnapshot());
 if(cph.history.length>12)cph.history.shift();
}
function copenhagenReviewing(){return cph.home?.mode==='review'}
function copenhagenTemporary(mode){
 cph.home={...copenhagenSnapshot(),mode,history:cph.history,filter:copenhagenFilter};
 cph.history=[];cph.moving=null;cph.column=null;
}
function copenhagenReturn(){
 const home=cph.home;if(!home)return;
 const id=presentationId;copenhagenRestore(home);
 if(home.mode==='review'&&home.ids.includes(id))presentationId=id;
 cph.history=home.history;copenhagenFilter=home.filter;cph.home=null;cph.moving=null;cph.column=null;
}
function copenhagenReview(){
 if(copenhagenReviewing())copenhagenReturn();
 else{
  if(query||!copenhagenIds.some(id=>copenhagenKept.includes(id)))return;
  copenhagenTemporary('review');copenhagenIds=copenhagenIds.filter(id=>copenhagenKept.includes(id));
 }
 copenhagenCommit('select');
}
function copenhagenBack(){
 if(cph.moving){presentationId=cph.moving;cph.moving=null;copenhagenCommit(null);return true}
 if(copenhagenReviewing()){copenhagenReview();return true}
 return false;
}
// Prefer an unrepresented genre for the first ten, then allow a second
// unseen game from a represented genre before repeating a recent title.
function copenhagenDraw(previous,chosen,count){
 const excluded=new Set([...previous,...chosen]),seen=new Set(cph.recent),counts=new Map(),buckets=new Map();
 const included=new Set(chosen);
 for(const g of filtered){
  if(included.has(g.id))counts.set(g.genre,(counts.get(g.genre)||0)+1);
  if(excluded.has(g.id))continue;
  if(!buckets.has(g.genre))buckets.set(g.genre,[[],[]]);
  buckets.get(g.genre)[+seen.has(g.id)].push(g.id);
 }
 const result=[],pick=n=>Math.floor(Math.random()*n);
 while(result.length<count){
  let best=Infinity,options=[];
  for(const [genre,[fresh,old]] of buckets){
   const row=fresh.length?fresh:old;if(!row.length)continue;
   const score=(counts.get(genre)||0)*2+(fresh.length?0:counts.size<10?1:3);
   if(score<best){best=score;options=[]}
   if(score===best)options.push([genre,row]);
  }
  if(!options.length)break;
  const [genre,row]=options[pick(options.length)];
  counts.set(genre,(counts.get(genre)||0)+1);result.push(row.splice(pick(row.length),1)[0]);
 }
 for(let i=result.length-1;i>0;i--){const j=pick(i+1);[result[i],result[j]]=[result[j],result[i]]}
 return result;
}
function copenhagenRemember(){
 if(cph.home||window.appearanceAudition)return;
 const current=new Set(copenhagenIds);
 cph.recent=cph.recent.filter(id=>!current.has(id)).concat(copenhagenIds).slice(-Math.max(12,games.length-1));
}
function copenhagenFill(){
 const signature=JSON.stringify([query,genre,favoritesOnly]);
 if(cph.home&&(cph.home.mode==='search'&&!query||copenhagenReviewing()&&(query||signature!==copenhagenFilter)))copenhagenReturn();
 if(query&&!cph.home)copenhagenTemporary('search');
 if(signature!==copenhagenFilter){
  cph.history=[];cph.moving=null;cph.column=null;cph.cursor=0;
  copenhagenIds=query?filtered.slice(0,12).map(g=>g.id):[...copenhagenKept];
  copenhagenFilter=signature;
 }
 const valid=new Set(filtered.map(g=>g.id));
 copenhagenKept=copenhagenKept.filter(id=>valid.has(id)||games.some(g=>g.id===id));
 copenhagenIds=[...new Set(copenhagenIds)].filter(id=>valid.has(id)).slice(0,12);
 if(copenhagenReviewing()&&!copenhagenIds.length){copenhagenReturn();return copenhagenFill()}
 if(!copenhagenReviewing()&&copenhagenIds.length<Math.min(12,filtered.length)){
  copenhagenIds.push(...copenhagenDraw([],copenhagenIds,Math.min(12,filtered.length)-copenhagenIds.length));
  copenhagenRemember();
 }
 if(!copenhagenIds.includes(presentationId))presentationId=copenhagenIds[0]||null;
 if(!copenhagenIds.includes(cph.moving))cph.moving=null;
}
function copenhagenColumns(n){
 return innerHeight>innerWidth?Math.min(n,n<=4?2:3):n<=6?n:Math.ceil(n/2);
}
function copenhagenLayout(){
 if(presentation!=='copenhagen')return;
 const n=copenhagenIds.length||1,cols=copenhagenColumns(n),rows=Math.ceil(n/cols);
 const main=$('#main');
 main.style.setProperty('--hand-width',(93/(cols+.155*(cols-1)))+'vw');
 main.style.setProperty('--hand-height',String(rows*1.5+.215*(rows-1)+.36));
 main.style.setProperty('--hand-span',String(cols+.155*(cols-1)));
}
function renderCopenhagen(){
 finishCopenhagenDeal();finishCopenhagenDrag(true);copenhagenFill();copenhagenLayout();
 const grid=$('#grid'),existing=new Map([...grid.querySelectorAll('.game')].map(b=>[b.dataset.id,b]));
 const review=copenhagenReviewing(),moving=!!cph.moving;
 let slot=0,selectedGame,held=0;
 for(const id of copenhagenIds){
  const g=filtered.find(g=>g.id===id),b=existing.get(id)||card(g),selected=id===presentationId,kept=copenhagenKept.includes(id);
  if(selected)selectedGame=g;
  if(kept)held++;
  syncGameCard(b,g);b.classList.toggle('presentation-selected',selected);
  b.classList.toggle('copenhagen-origin',id===cph.moving);
  if(!selected)b.classList.remove('controller-selected');b.tabIndex=selected?0:-1;
  let hash=0;for(const c of String(id))hash=Math.imul(hash,31)+c.charCodeAt(0)|0;
  b.style.setProperty('--card-tilt',((hash>>>0)%21/10-1)+'deg');
  let mark=b.querySelector('.copenhagen-kept');
  if(kept&&!review&&!query){
   if(!mark){mark=el('span','copenhagen-kept','✓');mark.setAttribute('aria-hidden','true');b.append(mark)}
   b.setAttribute('aria-label',b.getAttribute('aria-label')+' · Kept');
  }else mark?.remove();
  if(grid.children[slot]!==b)grid.insertBefore(b,grid.children[slot]||null);
  slot++;existing.delete(id);
 }
 for(const b of existing.values())b.remove();
 const count=copenhagenIds.length,free=count-held,changes=Math.min(query?count:free,filtered.length-count);
 $('#empty').hidden=!!count;$('#load').hidden=true;
 const g=selectedGame,kept=copenhagenKept.includes(presentationId);
 $('#copenhagen-title').textContent=g?.title||'No matching games';
 $('#copenhagen-category').textContent=moving?'Choose a destination':g?.genre||'Try another search';
 $('#copenhagen-category').classList.toggle('has-star',!!showFavoriteStatus(g));
 const source=$('#copenhagen-source'),scope=favoritesOnly?'Favorites':genre||'All games';
 source.firstChild.textContent=scope;
 source.lastChild.textContent=filtered.length.toLocaleString()+' ▾';
 source.title='Deal from '+scope+' · '+gameCountLabel(filtered.length)+' · Hold LB or RB to change';
 source.setAttribute('aria-label',source.title);
 const counter=$('#copenhagen-count');
 counter.textContent=review?'Kept games':query?filtered.length+(filtered.length===1?' match':' matches'):held+' kept'+(held?'  ›':'');
 counter.disabled=!!query||!held||moving;
 const temporary=review||!!query||moving;
 function action(id,key,label,disabled,hidden=false){
  const btn=$('#copenhagen-'+id);btn.firstChild.textContent=key;btn.lastChild.textContent=label;
  btn.disabled=disabled;btn.hidden=hidden;
 }
 const keep=$('#copenhagen-keep');
 keep.setAttribute('aria-pressed',String(!temporary&&kept));
 action('keep',temporary?'B':'LB',moving?'Cancel':temporary?'Return':kept?'Release':'Keep',!temporary&&!g);
 action('replace','LT','Replace',!g||!changes||(!query&&kept),review||moving||!!query&&!changes);
 action('undo','RB','Undo',!cph.history.length,review||moving||!!query&&!cph.history.length);
 const full=!!count&&!free&&!query;
 action('shuffle',moving?'A':'RT',moving?'Place':review?'Pick one':full?'Review kept':changes===1?'Deal 1':changes?'Shuffle '+changes:'Shuffle',
  moving?false:review?count<2:!full&&!changes,!!query&&!changes&&!moving);
 $('#copenhagen-actions').disabled=!g||moving;
 queueCoverGlow();
}
function copenhagenCommit(sound='page'){
 cph.column=null;renderCopenhagen();controllerFocus($('#grid .presentation-selected'),true);
 if(sound)effect(sound);persist();
}
// A single clock keeps the deal in order even if the images decode out of order.
// A new input finishes the deal immediately, so it never delays navigation.
const copenhagenFlights=new Map();
function finishCopenhagenDeal(){
 for(const [card,animation] of copenhagenFlights){
  animation.cancel();card.classList.remove('copenhagen-flight');
 }
 copenhagenFlights.clear();
}
function copenhagenAnimate(ids,mode){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cards=[...$('#grid').querySelectorAll('.game')].filter(card=>ids.includes(card.dataset.id));
 if(mode==='undo'){
  for(const card of cards)card.animate([{opacity:.4,transform:'translateY(-5%)'},{opacity:1}],{duration:180,easing:'ease-out'});
  return;
 }
 // Measure resting slots together before writing any animation styles.
 const table=$('#grid').getBoundingClientRect();
 const slots=cards.map(card=>card.getBoundingClientRect());
 cards.forEach((card,i)=>{
  const rect=slots[i],x=table.left+table.width*.52-(rect.left+rect.width/2);
  const y=table.top-rect.height*.54-(rect.top+rect.height/2);
  const angle=Number.parseFloat(card.style.getPropertyValue('--card-tilt'))||0;
  const pose=(dx,dy,spin,turn,scale)=>'perspective(900px) translate3d('+dx+'px,'+dy+'px,0) rotate('+spin+'deg) rotateY('+turn+'deg) scale('+scale+')';
  card.classList.add('copenhagen-flight');
  const animation=card.animate([
   {offset:0,transform:pose(x,y,-12,180,.8),zIndex:5},
   {offset:.3,transform:pose(x*.56,y*.58,-9+angle*4,155,.98),zIndex:5},
   {offset:.65,transform:pose(x*.14,y*.13,4+angle*2,15,1.045),zIndex:5},
   {offset:.9,transform:pose(-x*.007,0,angle,0,1.008),zIndex:5},
   {offset:1,transform:card.classList.contains('presentation-selected')?'translateY(-6px)':'rotate('+angle+'deg)',zIndex:5}
  ],{duration:mode==='single'?390:450,delay:i*105,fill:'backwards'});
  copenhagenFlights.set(card,animation);
  animation.onfinish=animation.oncancel=()=>{
   if(copenhagenFlights.get(card)!==animation)return;
   copenhagenFlights.delete(card);card.classList.remove('copenhagen-flight');
  };
 });
}
function copenhagenDeal(single){
 if(cph.moving)return copenhagenPlace();
 if(copenhagenReviewing()){
  if(single||copenhagenIds.length<2)return;
  presentationId=copenhagenIds[Math.floor(Math.random()*copenhagenIds.length)];copenhagenCommit('select');
  copenhagenAnimate([presentationId],'undo');return;
 }
 const old=copenhagenIds.slice(),index=old.indexOf(presentationId);
 if(!old.length||index<0)return;
 const open=old.map((_,i)=>(i+cph.cursor)%old.length).filter(i=>(!single||i===index)&&(query||!copenhagenKept.includes(old[i])));
 if(!open.length){if(!single)copenhagenReview();return}
 const slots=open.slice(0,filtered.length-old.length);if(!slots.length)return;
 const next=copenhagenDraw(old,old.filter((_,i)=>!slots.includes(i)),slots.length);
 copenhagenCheckpoint();
 slots.forEach((i,j)=>copenhagenIds[i]=next[j]);
 if(!single)cph.cursor=(slots[slots.length-1]+1)%old.length;
 presentationId=copenhagenIds[index];copenhagenRemember();copenhagenCommit();copenhagenAnimate(next,single?'single':'deal');
}
function copenhagenShuffle(){copenhagenDeal(false)}
function copenhagenReplace(){copenhagenDeal(true)}
function copenhagenUndo(){
 const hand=cph.history.pop();if(!hand)return;
 const changed=hand.ids.filter((id,i)=>copenhagenIds[i]!==id);
 copenhagenRestore(hand);copenhagenCommit('back');copenhagenAnimate(changed,'undo');
}
function copenhagenKeep(){
 if(!presentationId||cph.home)return;
 copenhagenCheckpoint();
 if(copenhagenKept.includes(presentationId))copenhagenKept=copenhagenKept.filter(id=>id!==presentationId);
 else copenhagenKept.push(presentationId);
 copenhagenCommit('select');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#grid .presentation-selected .copenhagen-kept')?.animate([{transform:'translateY(-25%)',opacity:.3},{transform:'none',opacity:1}],{duration:150,easing:'ease-out'});
}
function copenhagenMove(){
 cph.moving=presentationId;copenhagenCommit('select');
}
function copenhagenPlace(){
 const from=copenhagenIds.indexOf(cph.moving),to=copenhagenIds.indexOf(presentationId);
 cph.moving=null;
 if(from!==to&&from>=0&&to>=0){
  copenhagenCheckpoint();cph.history.at(-1).id=copenhagenIds[from];
  [copenhagenIds[from],copenhagenIds[to]]=[copenhagenIds[to],copenhagenIds[from]];
  presentationId=copenhagenIds[to];
 }
 copenhagenCommit('select');copenhagenAnimate([copenhagenIds[from],copenhagenIds[to]],'undo');
}
function copenhagenController(action){
 if(cph.moving&&action==='activate'){copenhagenPlace();return true}
 if(action==='back'&&copenhagenBack())return true;
 if(['pageDown','pageUp','genreNext','genrePrev'].includes(action)){
  if(!cph.moving)({pageDown:copenhagenShuffle,pageUp:copenhagenReplace,genreNext:copenhagenUndo,genrePrev:copenhagenKeep})[action]();
  return true;
 }
 if(!['up','down','left','right'].includes(action))return false;
 const i=copenhagenIds.indexOf(presentationId),n=copenhagenIds.length;if(i<0)return true;
 const cols=copenhagenColumns(n),row=Math.floor(i/cols),width=r=>Math.min(cols,n-r*cols);
 let j;
 if(action==='up'||action==='down'){
  const target=row+(action==='up'?-1:1);
  if(target<0||width(target)<=0)return true;
  cph.column??=i%cols+(cols-width(row))/2;
  j=target*cols+Math.max(0,Math.min(width(target)-1,Math.round(cph.column-(cols-width(target))/2)));
 }else{
  cph.column=null;j=i+(action==='left'?-1:1);
  if(j>=n||Math.floor(j/cols)!==row)return true;
 }
 presentationId=copenhagenIds[j];renderCopenhagen();controllerFocus($('#grid .presentation-selected'));persist();return true;
}
function initCopenhagen(){
 const count=el('button');count.id='copenhagen-count';count.onclick=copenhagenReview;
 const source=el('button');source.id='copenhagen-source';source.onclick=sendaiOverview;
 source.append(el('span'),el('small'));
 $('.topbar .search').before(source,count);
 const footer=el('div','copenhagen-footer');footer.id='copenhagen-footer';
 const meta=el('div'),title=el('div'),category=el('div');
 title.id='copenhagen-title';category.id='copenhagen-category';meta.append(title,category);footer.append(meta);
 const more=el('button','','•••');more.id='copenhagen-actions';more.setAttribute('aria-label','Game actions');
 more.onclick=()=>sendaiOptionsPanel('game');footer.append(more);
 for(const [id,fn] of Object.entries({keep:()=>cph.moving||cph.home?nativeBack():copenhagenKeep(),replace:copenhagenReplace,undo:copenhagenUndo,shuffle:copenhagenShuffle})){
  const b=el('button');b.id='copenhagen-'+id;b.append(el('kbd'),el('span'));b.onclick=fn;footer.append(b);
 }
 $('#grid').after(footer);initCopenhagenDrag();
 window.addEventListener('resize',()=>{finishCopenhagenDeal();copenhagenLayout()});
 $('#grid').addEventListener('click',e=>{
  if(presentation!=='copenhagen'||!cph.moving)return;
  const card=e.target.closest('.game');if(!card)return;
  e.preventDefault();e.stopImmediatePropagation();presentationId=card.dataset.id;copenhagenPlace();
 },true);
}

// Drag a cover to another table slot. Only the two dropped slots change order.
let copenhagenDrag=null,copenhagenDragFrame=0,copenhagenIgnoreClickUntil=0;
function finishCopenhagenDrag(cancel=false){
 const d=copenhagenDrag;if(!d)return;copenhagenDrag=null;cancelAnimationFrame(copenhagenDragFrame);copenhagenDragFrame=0;
 const grid=$('#grid'),before=new Map([...grid.querySelectorAll('.game')].map(b=>[b.dataset.id,b.getBoundingClientRect()]));
 d.card.classList.remove('copenhagen-dragging');d.card.style.removeProperty('--drag-x');d.card.style.removeProperty('--drag-y');grid.classList.remove('copenhagen-drag-active');
 grid.querySelectorAll('.copenhagen-drop-target').forEach(b=>b.classList.remove('copenhagen-drop-target'));
 if(grid.hasPointerCapture(d.pointer))grid.releasePointerCapture(d.pointer);
 if(!d.active)return;copenhagenIgnoreClickUntil=performance.now()+450;
 if(cancel||!d.target)return;
 const from=copenhagenIds.indexOf(d.id),to=copenhagenIds.indexOf(d.target);if(from<0||to<0)return;
 if(from!==to)copenhagenCheckpoint();
 [copenhagenIds[from],copenhagenIds[to]]=[copenhagenIds[to],copenhagenIds[from]];
 presentationId=d.id;renderCopenhagen();controllerGameId=d.id;d.card.focus({preventScroll:true});
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const b of grid.querySelectorAll('.game')){
  const old=before.get(b.dataset.id),now=b.getBoundingClientRect();if(!old)continue;
  const x=old.left-now.left,y=old.top-now.top;if(Math.abs(x)+Math.abs(y)<1)continue;
  const base=b.classList.contains('presentation-selected')?'translateY(-6px) rotate(0deg)':`rotate(${b.style.getPropertyValue('--card-tilt')||'0deg'})`;
  b.animate([{transform:`translate(${x}px,${y}px) ${base}`},{transform:base}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 if(from!==to)effect('select');persist();
}
function initCopenhagenDrag(){
 const grid=$('#grid');
 grid.addEventListener('dragstart',e=>{if(presentation==='copenhagen')e.preventDefault()});
 grid.addEventListener('pointerdown',e=>{
  if(presentation!=='copenhagen'||cph.moving||copenhagenReviewing()||e.button>0||e.isPrimary===false||e.target.closest('.card-edit'))return;
  const card=e.target.closest('.game');if(!card||card.parentElement!==grid)return;
  finishCopenhagenDeal();
  finishCopenhagenDrag(true);for(const b of grid.querySelectorAll('.game'))for(const animation of b.getAnimations())animation.cancel();
  copenhagenDrag={id:card.dataset.id,card,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,active:false,target:null};
 });
 function paint(){
  copenhagenDragFrame=0;const d=copenhagenDrag;if(!d?.active)return;
  const dx=Math.max(d.bounds.left-d.origin.left,Math.min(d.bounds.right-d.origin.right,d.x-d.startX)),dy=Math.max(d.bounds.top-d.origin.top,Math.min(d.bounds.bottom-d.origin.bottom,d.y-d.startY));
  d.card.style.setProperty('--drag-x',dx+'px');d.card.style.setProperty('--drag-y',dy+'px');
  const inside=d.x>=d.bounds.left&&d.x<=d.bounds.right&&d.y>=d.bounds.top&&d.y<=d.bounds.bottom;
  let target=null,distance=Infinity;if(inside)for(const slot of d.slots){const n=Math.hypot(d.x-slot.x,d.y-slot.y);if(n<distance){distance=n;target=slot.id}}
  d.target=target;for(const b of grid.querySelectorAll('.game'))b.classList.toggle('copenhagen-drop-target',b.dataset.id===target&&target!==d.id);
 }
 grid.addEventListener('pointermove',e=>{
  const d=copenhagenDrag;if(!d||d.pointer!==e.pointerId)return;d.x=e.clientX;d.y=e.clientY;
  if(!d.active){if(Math.hypot(d.x-d.startX,d.y-d.startY)<8)return;
   copenhagenDrag=null;presentationId=d.id;renderCopenhagen();updateCoverGlow();copenhagenDrag=d;d.active=true;
   d.bounds=grid.getBoundingClientRect();d.slots=[...grid.querySelectorAll('.game')].map(b=>{const r=b.getBoundingClientRect();return {id:b.dataset.id,x:r.left+r.width/2,y:r.top+r.height/2}});
   grid.setPointerCapture(e.pointerId);grid.classList.add('copenhagen-drag-active');d.card.classList.add('copenhagen-dragging');
   // Clamp the actual enlarged drag footprint, not the tilted/lifted resting card.
   d.origin=d.card.getBoundingClientRect();
  }
  if(!copenhagenDragFrame)copenhagenDragFrame=requestAnimationFrame(paint);e.preventDefault();
 });
 grid.addEventListener('pointerup',e=>{const d=copenhagenDrag;if(!d||d.pointer!==e.pointerId)return;d.x=e.clientX;d.y=e.clientY;if(d.active){cancelAnimationFrame(copenhagenDragFrame);paint()}finishCopenhagenDrag();});
 grid.addEventListener('pointercancel',e=>{if(copenhagenDrag?.pointer===e.pointerId)finishCopenhagenDrag(true)});
 grid.addEventListener('lostpointercapture',e=>{if(e.target===grid)finishCopenhagenDrag(true)});
 grid.addEventListener('click',e=>{if(presentation==='copenhagen'&&e.detail!==0&&(copenhagenDrag?.active||performance.now()<copenhagenIgnoreClickUntil)){e.preventDefault();e.stopImmediatePropagation()}},true);
 grid.addEventListener('contextmenu',e=>{if(presentation==='copenhagen'&&copenhagenDrag?.active){e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&copenhagenDrag?.active){e.preventDefault();finishCopenhagenDrag(true)}});
 window.addEventListener('resize',()=>finishCopenhagenDrag(true));window.addEventListener('blur',()=>finishCopenhagenDrag(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finishCopenhagenDrag(true)});
}
