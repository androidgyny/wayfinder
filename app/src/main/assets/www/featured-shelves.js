// Field Notes remembers the preferred row even when a short page clamps it.
let notebookRow=null,notebookPage=-1,notebookList=null,lastPaperTurn=-Infinity,paperTurn=null;
const historyDate=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
function resetNotebookPage(){paperTurn?.cancel();lastPaperTurn=-Infinity;notebookRow=null;notebookPage=-1;notebookList=null}
function featuredHistory(game){
 return game?.lastPlayed&&Number.isFinite(+new Date(game.lastPlayed))?'Last played '+historyDate.format(new Date(game.lastPlayed)):'Not yet played'
}
function turnNotebook(direction){
 const index=filtered.findIndex(g=>g.id===presentationId);
 if(index<0)return;
 const target=Math.floor(index/8)+direction;
 if(target<0||target*8>=filtered.length)return;
 if(notebookRow===null)notebookRow=index%8;
 bathPane='games';bathSelect(target*8+notebookRow,true,true)
}
function ribbonKey(){return 'wayfinder.notebook.'+JSON.stringify([favoritesOnly,genre||''])}
function ribbonId(){
 try{return localStorage.getItem(ribbonKey())}catch{return null}
}
function paintNotebook(page,game){
 if(notebookList!==filtered){resetNotebookPage();notebookList=filtered}
 const grid=$('#grid'),now=performance.now();
 if(page!==notebookPage&&notebookPage>=0){
  paperTurn?.cancel();
  // During a hold, replace the page immediately without flashing every few rows.
  if(now-lastPaperTurn>160&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   paperTurn=grid.animate([{transform:'translateX('+(page>notebookPage?12:-12)+'px)',opacity:.8},{transform:'none',opacity:1}],{duration:125,easing:'cubic-bezier(.2,.65,.3,1)'})
  }
  lastPaperTurn=now
 }
 notebookPage=page;
 $('#bath-position').textContent=game?'Page '+(page+1)+' of '+Math.ceil(filtered.length/8):'0 / 0';
 const ribbon=$('#note-ribbon'),id=ribbonId(),at=id?filtered.findIndex(g=>g.id===id):-1;
 // Search can hide the saved game. Don't overwrite it from a partial list.
 ribbon.hidden=!game||!!query;
 ribbon.dataset.mark=at<0?'add':game?.id===id?'here':'there';
 ribbon.dataset.large=String(at>=999);
 for(const row of grid.querySelectorAll('.bath-row')){
  const marked=!query&&row.dataset.id===id;
  row.classList.toggle('noted',marked);
  if(marked)row.setAttribute('aria-label',row.getAttribute('aria-label')+' · Bookmarked')
 }
 ribbon.textContent=at<0?'+':game?.id===id?'✓':String(at+1).padStart(2,'0');
 ribbon.title=at<0?'Bookmark this game':game?.id===id?'Remove bookmark':'Return to '+filtered[at].title;
 ribbon.setAttribute('aria-label',ribbon.title);
 $('#bath-title').classList.toggle('long-title',(game?.title.length||0)>27)
}
function initNotebook(art,print){
 const ribbon=el('button','note-ribbon');ribbon.id='note-ribbon';ribbon.type='button';art.append(ribbon);
 ribbon.onclick=()=>{
  const id=ribbonId(),at=filtered.findIndex(g=>g.id===id);
  if(!presentationId||query)return;
  if(at>=0&&presentationId!==id){bathPane='games';bathSelect(at);return}
  try{
   if(id===presentationId)localStorage.removeItem(ribbonKey());
   else localStorage.setItem(ribbonKey(),presentationId);
  }catch{return}
  renderBath();effect('select')
 };
 const img=$('#bath-cover');img.draggable=false;
 let origin=null;
 print.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  origin={x:e.clientX,y:e.clientY,id:e.pointerId};print.setPointerCapture(e.pointerId)
 });
 print.addEventListener('pointercancel',()=>origin=null);
 print.addEventListener('pointerup',e=>{
  if(!origin||origin.id!==e.pointerId)return;
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y;origin=null;
  if(Math.abs(dx)>Math.max(32,innerWidth*.045)&&Math.abs(dx)>Math.abs(dy))turnNotebook(dx<0?1:-1);
  else if(Math.hypot(dx,dy)<8&&presentationId)play(presentationId,$('#grid .presentation-selected'))
 })
}

// Gallery and Index share a single selection, including during touch coasting.
let flowIndex=false,lastFlowId=null,lastFlowMove=-Infinity;
// Fetch beyond the mounted carousel and reuse the actual
// image node when it enters the shelf, even with uncached WebView URLs.
const flowRadius=7,flowLookahead=10,flowAhead=new Map();
function takeFlowImage(game){
 const image=flowAhead.get(game.id);
 flowAhead.delete(game.id);
 return image&&gameImageMatches(image,game)?image:null
}
function prepareFlowImages(index){
 const next=new Set();
 for(let distance=flowRadius+1;distance<=flowRadius+flowLookahead;distance++)for(const side of [-1,1]){
  const game=filtered[index+side*distance];
  if(!game?.image)continue;
  next.add(game.id);
  const ready=flowAhead.get(game.id);
  if(ready&&gameImageMatches(ready,game))continue;
  const image=new Image();
  image.fetchPriority='low';image.decoding='async';loadGameCover(image,game);
  flowAhead.set(game.id,image)
 }
 for(const id of flowAhead.keys())if(!next.has(id))flowAhead.delete(id)
}
function leaveFlowIndex(){
 stopFlowRepeat();flowAhead.clear();
 lastFlowId=null;lastFlowMove=-Infinity;flowIndex=false;document.body.classList.remove('flow-index');
 const list=$('#flow-list');if(list)list.replaceChildren()
}
function toggleFlowIndex(open){
 if(presentation!=='cupertino'||!filtered.length)return;
 stopCarouselMotion();flowIndex=open;document.body.classList.toggle('flow-index',open);
 sizePresentation();renderPresentation();galleryFocus()
}
function flowControl(action){
 if(librarySearchFocused()||document.activeElement?.matches('input,textarea,select')||!filtered.length)return false;
 if(flowIndex&&action==='back'){toggleFlowIndex(false);return true}
 if(document.activeElement!==document.body&&!document.activeElement?.closest('#grid,#flow-list,#flow-toggle'))return false;
 if(action==='down'&&!flowIndex){toggleFlowIndex(true);return true}
 if(flowIndex&&(action==='down'||action==='up')){
  if(action==='up'&&presentationId===filtered[0].id)toggleFlowIndex(false);
  else movePresentation(action==='up'?-1:1,true);
  return true
 }
 return false
}
function flowSize(h){
 const compact=cupertinoSpacing==='compact';
 return Math.max(32,Math.floor(Math.min(innerWidth*.32,h*(flowIndex?.51:compact?.49:.558))))
}
function flowTransform(offset,width,index=flowIndex){
 const compact=cupertinoSpacing==='compact',d=Math.abs(offset),side=Math.sign(offset),t=Math.min(d,1),tail=Math.max(0,d-1);
 const shift=side*width*((index?1.02:compact?.895:.95)*t+tail*(index?.487:compact?.349:.433));
 const rotation=(index?52:compact?57:49)*t*t*(3-2*t);
 const scale=1-(compact?.125:.165)*t-.026*tail;
 return 'translateX('+shift+'px) perspective('+Math.round(width*4.3)+'px) rotateY('+(-rotation*side)+'deg) scale('+scale+')'
}
function flowShade(b,d){
 const dim=document.body.dataset.coverBrightness==='dimmed';
 b.style.setProperty('--flow-light',Math.max(.35,1-Math.min(1,d)*(dim?.26:.08)-Math.max(d-1,0)*.105))
}
function flowCaption(current,index){
 if(!current)return;
 $('#presentation-position').textContent=featuredHistory(current);
 $('#presentation-seek').value=index+1;
 $('#presentation-seek-position').textContent=(index+1)+' / '+filtered.length;
 const list=$('#flow-list');
 if(!flowIndex){if(list.childElementCount)list.replaceChildren();return}
 const first=Math.max(0,Math.min(index-1,filtered.length-4));
 // Update four stable slots instead of rebuilding the panel on every drag frame.
 const count=Math.min(4,filtered.length);
 while(list.childElementCount>count)list.lastElementChild.remove();
 for(let slot=0;slot<count;slot++){
  const i=first+slot,game=filtered[i];
  let row=list.children[slot];
  if(!row){
   row=el('button','flow-row');row.type='button';
   row.append(el('span'),el('span'),el('span'));
   row.onclick=()=>{
    const target=filtered[Number(row.dataset.index)];
    if(!target)return;
    stopCarouselMotion();librarySelectGame(target);galleryFocus();queueCarouselSave()
   };
   list.append(row)
  }
  const pressed=String(index===i);
  const star=String(showFavoriteStatus(game));
  if(row.dataset.star!==star)row.dataset.star=star;
  if(row.getAttribute('aria-pressed')!==pressed)row.setAttribute('aria-pressed',pressed);
  if(row.dataset.index!==String(i))row.dataset.index=i;
  const values=[String(i+1).padStart(2,'0'),game.title,featuredHistory(game)];
  values.forEach((text,k)=>{if(row.children[k].textContent!==text)row.children[k].textContent=text})
 }
}
// On Android, repeated composited transforms can leave the WebView's
// raster tiles blank even when the images are fully decoded. Move the
// entire shelf together on the main thread during held navigation.
const flowWebView=/Android/i.test(navigator.userAgent);
let flowPaintFrame=0,flowIdle=0,flowPosition=null;
function stopFlowRepeat(){
 cancelAnimationFrame(flowPaintFrame);clearTimeout(flowIdle);
 flowPosition=null;
 $('#grid').classList.remove('flow-repeat')
}
function repeatFlow(grid,index,tile,step,duration){
 const from=index-step,start=performance.now(),cards=[...grid.querySelectorAll('.game')];
 const origin=from+Math.max(-.35,Math.min(.35,(flowPosition??from)-from));
 grid.classList.add('flow-repeat');
 for(const b of cards)flowShade(b,Math.abs(Number(b.dataset.carouselIndex)-index));
 clearTimeout(flowIdle);
 function draw(){
  if(grid.classList.contains('fluid-motion')||presentation!=='cupertino'){stopFlowRepeat();return}
  // At the 65 ms repeat rate another full shelf paint would queue behind
  // the next input. Show each destination once, without skipping games.
  const t=duration===65?1:Math.min(1,(performance.now()-start+16)/duration);
  flowPosition=origin+(index-origin)*t;
  for(const b of cards){
   const offset=Number(b.dataset.carouselIndex)-flowPosition;
   b.style.setProperty('--flow-transform',flowTransform(offset,tile));
  }
  if(t<1)flowPaintFrame=requestAnimationFrame(draw);
  else flowIdle=setTimeout(stopFlowRepeat,150)
 }
 draw()
}
function renderFlow(current,index){
 cancelAnimationFrame(flowPaintFrame);
 if(!current)leaveFlowIndex();else prepareFlowImages(index);
 const toggle=$('#flow-toggle');
 toggle.textContent=flowIndex?'Gallery':'Index';
 toggle.title=flowIndex?'Back to Gallery (B)':'Open Index (D-pad Down)';
 toggle.disabled=!current;toggle.setAttribute('aria-expanded',String(flowIndex));
 flowCaption(current,index);
 const grid=$('#grid'),tile=parseFloat(grid.style.getPropertyValue('--tile'))||flowSize(grid.clientHeight);
 if(current&&current.id!==lastFlowId){
  // Keep consecutive steps moving through the 110 ms and 65 ms repeat
  // intervals. Ease a single press, but don't brake between held steps.
  const now=performance.now(),gap=now-lastFlowMove;
  grid.style.setProperty('--flow-time',gap<90?'65ms':gap<155?'110ms':'150ms');
  grid.style.setProperty('--flow-easing',gap<155?'linear':'cubic-bezier(.22,.62,.32,1)');
  const step=filtered[index-1]?.id===lastFlowId?1:filtered[index+1]?.id===lastFlowId?-1:0;
  lastFlowMove=now;lastFlowId=current.id;
  if(flowWebView&&step&&gap<155&&!grid.classList.contains('fluid-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   repeatFlow(grid,index,tile,step,gap<90?65:110);return
  }
 }
 stopFlowRepeat();
 for(const b of grid.querySelectorAll('.game')){
  const offset=Number(b.dataset.carouselIndex)-index;
  b.style.setProperty('--flow-transform',flowTransform(offset,tile));flowShade(b,Math.abs(offset))
 }
}
function initFeaturedShelves(){
 const toggle=el('button','flow-tool','Index');toggle.id='flow-toggle';
 toggle.onclick=()=>toggleFlowIndex(!flowIndex);
 const search=el('button','flow-tool','Search');search.onclick=()=>controller('search');
 const tools=el('div','flow-tools');tools.append(search,toggle);$('.topbar').append(tools);
 const list=el('div','flow-panel');list.id='flow-panel';
 const columns=el('div','flow-columns');columns.append(el('span','','No.'),el('span','','Title'),el('span','','Play history'));
 const tracks=el('div','');tracks.id='flow-list';list.append(columns,tracks);$('#main').append(list);
 toggle.setAttribute('aria-controls','flow-panel')
}
