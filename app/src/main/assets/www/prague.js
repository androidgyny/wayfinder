// Cross Reference. Columns share a width and a row pitch, never a selection.
let pragueKey='favorites',praguePositions={},pragueColumns=[],pragueScrollTimer=0;
const pragueDefaults={density:'index',paper:'off',accents:'off'};
let pragueOptions={...pragueDefaults},pragueBoard={pin:'',left:0,rows:{},link:null};
let pragueSize={width:1,slots:1,lines:1,pitch:72},pragueTouch=false,pragueHorizontal=false;

// Keep logical selection synchronous. Native focus forces a layout pass on
// WebView, so coalesce it during repeats and flush before an action.
let pragueTrackTimer=0;
function pragueReleaseTrack(){
 clearTimeout(pragueTrackTimer);
 $('#grid').classList.remove('pg-tracking');
}
function pragueTrack(){
 clearTimeout(pragueWarmTimer);
 $('#grid').classList.add('pg-tracking');
 clearTimeout(pragueTrackTimer);
 pragueTrackTimer=setTimeout(()=>{pragueReleaseTrack();pragueWarm()},260);
}
let praguePending=null,pragueFocusTimer=0,pragueLastMove=-Infinity,pragueFast=false;
function pragueFlushFocus(cancel=false){
 clearTimeout(pragueFocusTimer);
 const row=praguePending;praguePending=null;
 if(!cancel&&row?.isConnected&&presentation==='prague'&&!topDialog()&&row.classList.contains('presentation-selected'))controllerFocus(row,true);
}
function pragueCurrent(){return pragueColumns.find(s=>s.key===pragueKey)}
function praguePinned(){return pragueColumns[0]?.key===pragueBoard.pin}
function pragueBound(n,limit){return Math.max(0,Math.min(n,Math.max(0,limit)))}
function setPragueOptions(value={}){
 for(const [key,fallback] of Object.entries(pragueDefaults)){
  const control=$('#prague-'+key);
  const v=value?.[key];
  pragueOptions[key]=control.value=[...control.options].some(o=>o.value===v)?v:fallback;
  control.onchange=()=>{
   pragueOptions[key]=control.value;
   setPragueOptions(pragueOptions);
   if(presentation==='prague'){renderPrague();updateAppearancePreview();persist()}
  };
 }
 document.body.dataset.praguePaper=pragueOptions.paper;
 document.body.dataset.pragueDensity=pragueOptions.density;
 document.body.dataset.pragueAccents=pragueOptions.accents;
}
function restorePrague(saved){
 const board=saved?.pragueBoard;
 if(board&&typeof board==='object'){
  pragueBoard.pin=typeof board.pin==='string'?board.pin:'';
  pragueBoard.left=Number.isFinite(board.left)?board.left:0;
  if(board.rows&&typeof board.rows==='object')pragueBoard.rows={...board.rows};
  const link=board.link;
  if(link?.origin?.rows&&link.origin.positions&&typeof link.id==='string')pragueBoard.link=link;
 }
}
function praguePlace(){
 return {key:pragueKey,positions:{...praguePositions},rows:{...pragueBoard.rows},left:pragueBoard.left,pin:pragueBoard.pin};
}
function pragueRestorePlace(place){
 pragueKey=place.key;praguePositions={...place.positions};
 Object.assign(pragueBoard,{rows:{...place.rows},left:place.left,pin:place.pin});
}
function pragueCancel(node){
 const motion=categoryTrackMotion.get(node);
 if(motion)cancelAnimationFrame(motion.frame);
 categoryTrackMotion.delete(node);
}
const pragueReduced=matchMedia('(prefers-reduced-motion: reduce)');
function pragueMove(node,target,horizontal=false,animate=true){
 const prop=horizontal?'scrollLeft':'scrollTop',size=horizontal?pragueSize.width*pragueSize.slots:pragueSize.height;
 const old=categoryTrackMotion.get(node);
 if(old&&old.target===target&&animate)return;
 let current=node.pgOffset??node[prop];
 if(!animate||Math.abs(target-current)<2||pragueReduced.matches){
  pragueCancel(node);node[prop]=node.pgOffset=target;return
 }
 // Retarget without cancelling an outstanding frame. Repeats can reach the
 // renderer in batches, so restarting the clock here can starve the track.
 const duration=pragueFast?(horizontal?100:74):(horizontal?175:125);
 if(!pragueFast&&Math.abs(target-current)>size){
  current=target-Math.sign(target-current)*size*.75;
  node[prop]=node.pgOffset=current
 }
 if(old){
  old.target=target;old.duration=duration;old.from=current;
  old.start=old.last;
  return
 }
 const start=performance.now();
 const state={target,start,last:start,from:current,duration};
 categoryTrackMotion.set(node,state);
 const tick=()=>{
  if(!node.isConnected||presentation!=='prague'){pragueCancel(node);return}
  const now=performance.now(),{target,start,duration,from}=state;
  const t=topDialog()?1:pragueBound((now-start)/duration,1);
  const delta=target-from;
  const span=Math.abs(delta)>size?Math.sign(delta)*size*.75:delta;
  // Keep a steady pace between 65 ms repeats, then ease into the final slot.
  const remaining=horizontal&&duration===100?(t<.7?1-t/.85:(1-t)**2/.51):(1-t)**3;
  node[prop]=node.pgOffset=target-span*remaining;
  state.last=now;
  if(t<1)state.frame=requestAnimationFrame(tick);else categoryTrackMotion.delete(node);
 };
 state.frame=requestAnimationFrame(tick);
}
function pragueLayout(){
 const grid=$('#grid'),count=pragueColumns.length;
 if(!count||!grid.clientWidth)return;
 const folio=pragueOptions.density==='folio';
 const slots=Math.min(count,Math.max(count>1?2:1,Math.min(folio?3:5,Math.floor(grid.clientWidth/(folio?325:251)))));
 const height=pragueColumns[0].list.clientHeight;
 const lines=Math.max(1,Math.min(9,Math.floor(height/(folio?79:innerHeight<446?54:69))));
 const pitch=Math.max(46,Math.floor(height/lines));
 pragueSize={slots,width:grid.clientWidth/slots,lines,pitch,height};
 grid.style.setProperty('--pg-width',100/slots+'%');
 grid.style.setProperty('--pg-pitch',pitch+'px');
 grid.style.setProperty('--pg-art',Math.min(folio?56:44,2*Math.floor((pitch-9)/3))+'px');
 for(const c of pragueColumns){
  c.window?.resize(pitch,0);
  const saved=pragueBoard.rows[c.key];
  c.top=pragueBound(Math.max(c.index-lines+1,Math.min(c.index,Number.isFinite(saved)?saved:c.index-Math.floor((lines-1)/2))),c.items.length-lines);
 }
 pragueBoard.left=pragueBound(pragueBoard.left,count-slots);
 const i=pragueColumns.indexOf(pragueCurrent());
 if(i>=Number(praguePinned()))pragueBoard.left=pragueBound(Math.max(i-slots+1,Math.min(pragueBoard.left,i-Number(praguePinned()))),count-slots);
 pragueCancel(grid);grid.scrollLeft=grid.pgOffset=Math.round(pragueBoard.left*pragueSize.width);
 paintPragueColumns(true);pragueWarm();
}
function pragueAccent(c){
 if(pragueOptions.accents!=='on'||c.accent||!c.window)return;
 const img=c.list.querySelector('.game img');
 if(!img||c.sample===img)return;
 c.sample=img;
 const read=()=>{
  if(!img.isConnected||c.accent||pragueOptions.accents!=='on')return;
  const rgb=coverColor(img)?.split(',').map(Number);if(!rgb)return;
  const min=Math.min(...rgb),range=Math.max(...rgb)-min;
  if(range<20)return;
  const paper=pragueOptions.paper==='on';
  c.accent='rgb('+rgb.map(x=>Math.round((paper?28:152)+(x-min)/range*(paper?76:94))).join(',')+')';
  c.section.style.setProperty('--pg-hue',c.accent);
  if($('#settings-dialog').open)layoutPreview();
 };
 if(img.complete)read();else img.addEventListener('load',read,{once:true});
}
function paintPragueColumns(restore=false){
 if(presentation!=='prague'||!pragueColumns.length)return;
 const grid=$('#grid'),{width,pitch,slots}=pragueSize;
 const left=grid.pgOffset/width,start=Math.floor(left)-1,end=Math.ceil(left)+slots;
 const height=pragueSize.height;
 for(const [i,c] of pragueColumns.entries()){
  if(!c.window)continue;
  const active=c.key===pragueKey,visible=active||c.key===pragueBoard.pin||i>=start&&i<=end;
  if(!restore&&visible===c.visible)continue;
  c.visible=visible;
  c.window.paint(restore?c.top*pitch:c.list.pgOffset,height,active?c.index:-1,visible);
  if(visible)pragueAccent(c);
 }
 if(restore)for(const c of pragueColumns){pragueCancel(c.list);c.list.scrollTop=c.list.pgOffset=c.top*pitch}
}
function pragueRevealColumn(column,animate=true){
 const i=pragueColumns.indexOf(column),frozen=Number(praguePinned());
 if(i<frozen)return;
 const {width,slots}=pragueSize;
 const distant=i<pragueBoard.left+frozen-1||i>pragueBoard.left+slots;
 const left=pragueBound(distant?i-Math.floor((slots-1)/2):Math.max(i-slots+1,Math.min(pragueBoard.left,i-frozen)),pragueColumns.length-slots);
 if(left===pragueBoard.left&&!pragueHorizontal)return;
 pragueBoard.left=left;
 pragueMove($('#grid'),Math.round(left*width),true,animate);
}
function updatePragueViewport(event){
 if(presentation!=='prague')return;
 if(event.type==='resize'){pragueLayout();pragueStatus();return}
 const grid=$('#grid');
 if(!categoryTrackMotion.has(grid))grid.pgOffset=grid.scrollLeft;
 paintPragueColumns();
 if(!pragueHorizontal)return;
 clearTimeout(pragueScrollTimer);
 if(!pragueTouch)pragueScrollTimer=setTimeout(settlePragueBoard,95);
}
function settlePragueBoard(){
 if(!pragueHorizontal||pragueTouch||presentation!=='prague')return;
 pragueHorizontal=false;
 const {width,slots}=pragueSize,grid=$('#grid');
 const dest=pragueBound(Math.round(grid.scrollLeft/width),pragueColumns.length-slots);
 const i=pragueColumns.indexOf(pragueCurrent()),delta=dest-pragueBoard.left;
 pragueBoard.left=dest;
 pragueMove(grid,Math.round(dest*width),true);
 if(delta&&i>=Number(praguePinned()))pragueOpen(pragueColumns[pragueBound(i+delta,pragueColumns.length-1)]?.key,false);
 else{pragueStatus();queueCarouselSave()}
 pragueWarm();
}
function pragueLeave(){
 clearTimeout(pragueWarmTimer);pragueParked.clear();
 pragueReleaseTrack();pragueFlushFocus(true);pragueLastMove=-Infinity;
 const grid=$('#grid');
 clearTimeout(pragueScrollTimer);pragueCancel(grid);
 for(const c of pragueColumns){clearTimeout(c.timer);pragueCancel(c.list)}
 grid.removeEventListener('scroll',updatePragueViewport);
 window.removeEventListener('resize',updatePragueViewport);
 pragueColumns=[];pragueHorizontal=pragueTouch=false;
}
function pragueControls(){
 if($('#pg-index'))return;
 const grid=$('#grid');
 document.addEventListener('pointerdown',()=>{if(presentation==='prague')pragueReleaseTrack();if(praguePending)pragueFlushFocus(true)},{capture:true,passive:true});
 const matches=el('span');matches.id='pg-matches';$('.topbar .search').append(matches);
 const index=el('button','','Index');index.id='pg-index';index.onclick=()=>sendaiOverview();
 $('.topbar .search').before(index);
 const foot=el('nav');foot.id='pg-foot';foot.setAttribute('aria-label','Game controls');
 grid.after(foot);
 for(const [id,key,label,fn] of [
  ['play','A','Play',()=>{const c=pragueCurrent(),g=c?.items[c.index];if(g)play(g.id,c.window.rows.get(c.index))}],
  ['options','X','Options',()=>sendaiOptionsPanel('game')],
  ['find','Y','Find',()=>controller('search')],
  ['browse','LB / RB','Hold for index',()=>sendaiOverview()],
  ['return','B','Return',pragueReturn],
  ['prev','','‹',()=>pragueController('genrePrev')],
  ['meter','','',()=>sendaiOverview()],
  ['next','','›',()=>pragueController('genreNext')]
 ]){
  const b=el('button');b.id='pg-'+id;
  if(key)b.append(el('kbd','',key));
  b.append(el('span','',label));b.onclick=fn;foot.append(b)
 }
 $('#pg-prev').setAttribute('aria-label','Previous category');
 $('#pg-next').setAttribute('aria-label','Next category');
 $('#pg-meter').append(el('i'));
 const start=e=>{
  if(presentation!=='prague')return;
  clearTimeout(pragueWarmTimer);pragueReleaseTrack();pragueCancel(grid);pragueHorizontal=true;pragueTouch=e.type==='touchstart';
  const list=e.target.closest('.prague-list');
  if(list){pragueCancel(list);list.userScroll=true}
 };
 grid.addEventListener('touchstart',start,{passive:true});
 grid.addEventListener('wheel',start,{passive:true});
 for(const event of ['touchend','touchcancel'])grid.addEventListener(event,()=>{
  if(!pragueTouch)return;
  pragueTouch=false;clearTimeout(pragueScrollTimer);pragueScrollTimer=setTimeout(settlePragueBoard,115);
 },{passive:true});
}


function pragueStatus(){
 if(!$('#pg-foot')||presentation!=='prague')return;
 const current=pragueCurrent(),n=pragueColumns.length;
 $('#pg-play').disabled=$('#pg-options').disabled=!current?.items.length;
 $('#pg-browse').hidden=!!pragueBoard.link;$('#pg-return').hidden=!pragueBoard.link;
 const meter=$('#pg-meter'),dots=meter.lastElementChild;
 const label=(n?pragueColumns.indexOf(current)+1:0)+' / '+n;
 if(meter.firstElementChild.textContent!==label)meter.firstElementChild.textContent=label;
 const steps=Math.min(32,n);
 if(dots.childElementCount!==steps)dots.replaceChildren(...Array.from({length:steps},()=>el('em')));
 const scale=steps/Math.max(n,1);
 for(const [i,d] of Array.from(dots.children).entries()){
  d.classList.toggle('sel',i===Math.floor(pragueColumns.indexOf(current)*scale));
  d.classList.toggle('vis',i===0&&praguePinned()||i>=Math.floor(pragueBoard.left*scale)&&i<(pragueBoard.left+pragueSize.slots)*scale)
 }
 for(const c of pragueColumns){
  const active=c===current,len=c.items.length;
  const count=active&&len?(c.index+1)+' of '+len:gameCountLabel(len);
  if(c.count.textContent!==count)c.count.textContent=count;
  if(c.markedIndex!==c.index){
   c.markedIndex=c.index;
   c.count.style.setProperty('--pg-place',len?Math.max(3,100*(c.index+1)/len)+'%':'0%')
  }
  // Touch only mounted rows, including a matching title in a pinned column.
  if(!c.window)continue;
  for(const [i,row] of c.window.rows){
   row.classList.toggle('pg-bookmark',!active&&i===c.index);
   row.classList.toggle('pg-twin',!active&&c.items[i].id===presentationId)
  }
 }
}
// Keep a bounded set of detached list rows for reversals and repeated visits.
// Only local thumbnail URLs are warmed. Editors and the gallery use originals.
const pragueParked=new Map();
let pragueWarmTimer=0;
function pragueSmall(g){
 return listArtwork(g.image)!==g.image
}
function praguePark(c,i,row){
 if(!pragueSmall(c.items[i]))return;
 if(pragueParked.size>=192)pragueParked.delete(pragueParked.keys().next().value);
 pragueParked.set(c.order+':'+i,row)
}
function pragueWarm(){
 clearTimeout(pragueWarmTimer);
 if(location.hostname!=='appassets.androidplatform.net'||!pragueColumns.length||document.hidden)return;
 // Work outwards from the current viewport, skipping already mounted rows.
 const {left}=pragueBoard,{lines,slots}=pragueSize;
 const todo=[];
 for(let step=0;step<pragueColumns.length&&todo.length<192;step++){
  for(const pos of [left+slots+step,left-step-1]){
   const c=pragueColumns[pos];
   if(!c?.window||c.visible)continue;
   for(let i=Math.max(0,c.top-2);i<Math.min(c.items.length,c.top+lines+3)&&todo.length<192;i++)
    if(pragueSmall(c.items[i]))todo.push([c,i])
  }
 }
 let k=0;
 function batch(){
  if(document.hidden||topDialog()||presentation!=='prague'||pragueTouch)return;
  for(let n=0;k<todo.length&&n<4;k++){
   const [c,i]=todo[k];
   if(c.window.rows.has(i)||pragueParked.has(c.order+':'+i))continue;
   const row=pragueRow(c,c.items[i],i);
   praguePark(c,i,row);
   row.querySelector('img').decode().catch(()=>{});
   n++
  }
  if(k<todo.length)pragueWarmTimer=setTimeout(batch,32)
 }
 pragueWarmTimer=setTimeout(batch,350)
}
// The spacer stays mounted even when a whole column is parked. Rows have
// fixed coordinates so moving the window never reflows the remaining rows.
function pragueWindow(c){
 const rows=new Map(),spacer=el('div','row-spacer');
 spacer.setAttribute('aria-hidden','true');spacer.style.flex='none';c.list.append(spacer);
 let first=-1,last=-1,extra=-1,pitch=0;
 function position(row,i){row.style.top=i*pitch+'px'}
 function resize(value){
  if(value===pitch)return;
  pitch=value;spacer.style.height=c.items.length*pitch+'px';
  for(const [i,row] of rows)position(row,i)
 }
 function paint(top,height,index,visible=true){
  const start=visible?Math.max(0,Math.floor(top/pitch)-2):0;
  const end=visible?Math.min(c.items.length,Math.ceil((top+height)/pitch)+2):0;
  const keep=index>=start&&index<end?-1:index;
  if(start===first&&end===last&&keep===extra)return;
  first=start;last=end;extra=keep;
  for(const [i,row] of rows)if(i!==keep&&(i<start||i>=end)){rows.delete(i);row.remove();if(!visible)praguePark(c,i,row)}
  // Keep document order for accessibility, including a selected jump target.
  let before=null;
  function add(i){
   let row=rows.get(i);
   if(!row){
    row=pragueRow(c,c.items[i],i);rows.set(i,row);position(row,i);
    row.setAttribute('aria-posinset',String(i+1));row.setAttribute('aria-setsize',String(c.items.length));
    c.list.insertBefore(row,before)
   }
   before=row
  }
  if(keep>=end)add(keep);
  for(let i=end-1;i>=start;i--)add(i);
  if(keep>=0&&keep<start)add(keep)
 }
 return {paint,resize,rows}
}
function pragueRow(c,g,i){
 const key=c.order+':'+i,on=c.key===pragueKey&&i===c.index;
 let row=pragueParked.get(key);
 if(row){
  pragueParked.delete(key);
  row.classList.remove('controller-selected','glow-selected');
  syncFavoriteCard(row,g);
 }else row=card(pragueSmall(g)?{...g,image:g.image+'?size=list'}:g);
 row.tabIndex=on?0:-1;
 row.classList.toggle('presentation-selected',on);
 row.classList.toggle('pg-match',pragueBoard.link?.id===g.id);
 row.classList.toggle('pg-bookmark',c.key!==pragueKey&&i===c.index);
 row.classList.toggle('pg-twin',c.key!==pragueKey&&g.id===presentationId);
 if(c.key==='favorites')row.classList.add('pg-favorite');
 row.classList.toggle('pg-long',g.title.length>22);
 return row;
}
function renderPrague(){
 pragueLeave();pragueControls();
 const groups=new Map(genres.map(name=>[name,[]])),favorites=[];
 for(const g of filtered){if(g.favorite)favorites.push(g);groups.get(g.genre)?.push(g)}
 const board=pragueBoard;
 const columns=[{key:'favorites',label:'★ Favorites',items:favorites},...genres.map(name=>({key:'genre:'+name,label:name,items:groups.get(name)}))];
 const link=board.link,linked=link&&games.find(g=>g.id===link.id&&g.favorite);
 if(link&&!linked){pragueRestorePlace(link.origin);board.link=null}
 if(linked&&link.home!=='genre:'+linked.genre){
  const next='genre:'+linked.genre;
  if(pragueKey===link.home)pragueKey=next;
  if(board.pin===link.home)board.pin=next;
  praguePositions[next]=linked.id;link.home=next;
 }
 if(!restoring&&board.pin&&!columns.some(c=>c.key===board.pin))board.pin='';
 pragueColumns=columns.filter(c=>c.items.length||(!query&&c.key==='favorites'));
 const pinned=pragueColumns.findIndex(c=>c.key===board.pin);
 if(pinned>0)pragueColumns.unshift(...pragueColumns.splice(pinned,1));
 if(!pragueCurrent()&&pragueColumns.length)pragueKey=pragueColumns[0].key;
 const grid=$('#grid'),fragment=document.createDocumentFragment();presentationId=null;
 for(const [order,c] of pragueColumns.entries()){
  c.order=order;
  const active=c.key===pragueKey,fixed=c.key===board.pin;
  const section=c.section=el('section','prague-column');section.dataset.category=c.key;
  section.classList.toggle('expanded',active);section.classList.toggle('pg-pinned',fixed);
  const header=el('div','pg-header'),heading=c.heading=el('button','prague-heading');
  c.count=el('small');heading.append(el('span','',c.label),c.count);heading.title=c.label;
  heading.setAttribute('aria-current',String(active));heading.onclick=()=>pragueOpen(c.key,true);
  const pin=el('button','pg-pin');pin.title=(fixed?'Unpin ':'Pin ')+c.label;
  pin.setAttribute('aria-label',pin.title);pin.setAttribute('aria-pressed',String(fixed));
  pin.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 3 7 7-3 1-4 4-.5 4-8.5-8.5 4-.5 4-4zM10 14l-7 7"/></svg>';
  pin.onclick=()=>praguePin(c.key);header.append(heading,pin);
  const list=c.list=el('div','prague-list');bindCategoryTrack(list);list.setAttribute('aria-label',c.label);
  const chosen=rememberedCategoryGame(c.items,praguePositions[c.key],'prague:'+c.key);
  c.index=c.items.indexOf(chosen);
  if(chosen){
   c.window=pragueWindow(c);
   praguePositions[c.key]=chosen.id;
  }else if(!games.length)list.append(firstGameButton());
  else list.append(el('p','prague-empty','Mark a game as a favorite to see it here.'));
  if(active)presentationId=chosen?.id||null;
  list.addEventListener('scroll',()=>{
   if(!list.isConnected||!c.window||presentation!=='prague')return;
   if(!categoryTrackMotion.has(list))list.pgOffset=list.scrollTop;
   c.window.paint(list.pgOffset,pragueSize.height,c.key===pragueKey?c.index:-1,c.visible);
   if(!list.userScroll||pragueTouch||categoryTrackMotion.has(list))return;
   clearTimeout(c.timer);c.timer=setTimeout(()=>{if(list.isConnected&&list.userScroll)settlePragueList(list)},135);
  },{passive:true});
  section.append(header,list);fragment.append(section)
 }
 grid.replaceChildren(fragment);
 $('#load').hidden=true;$('#empty').hidden=true;
 grid.addEventListener('scroll',updatePragueViewport,{passive:true});
 window.addEventListener('resize',updatePragueViewport);
 pragueLayout();pragueStatus();queueCoverGlow();syncSearchFeedback();
 $('#pg-matches').textContent=query?filtered.length.toLocaleString()+(filtered.length===1?' match':' matches'):'';
}
function pragueActivate(key){
 if(pragueKey===key)return;
 const old=pragueCurrent();
 if(old){
  old.section.classList.remove('expanded');old.heading.setAttribute('aria-current','false');
  const row=old.window?.rows.get(old.index);
  if(row){row.classList.remove('presentation-selected','controller-selected','glow-selected');row.tabIndex=-1}
 }
 pragueKey=key;presentationId=null;
 const c=pragueCurrent();
 c.section.classList.add('expanded');c.heading.setAttribute('aria-current','true');
}
function pragueOpen(key,focus=false){
 const c=pragueColumns.find(col=>col.key===key);if(!c)return;
 clearTimeout(pragueScrollTimer);pragueHorizontal=false;
 pragueActivate(key);
 const g=c.items[c.index];
 if(g)pragueSelect(g.id,focus,true);
 else{pragueFlushFocus(true);pragueRevealColumn(c);if(focus)controllerFocus(c.heading,true);pragueStatus()}
 queueCarouselSave()
}
function settlePragueList(list){
 const c=pragueColumns.find(col=>col.list===list);
 if(!c?.items.length||pragueTouch||!list.userScroll)return;
 clearTimeout(c.timer);list.userScroll=false;
 const {pitch,lines}=pragueSize;
 const first=pragueBound(Math.round(list.scrollTop/pitch),c.items.length-lines);
 const i=c.index>=first&&c.index<first+lines?c.index:first+Math.floor((lines-1)/2);
 pragueActivate(c.key);c.top=pragueBoard.rows[c.key]=first;
 pragueSelect(c.items[i].id,false,false);
 pragueMove(list,first*pitch);
}
function pragueSelect(id,focus=true,scroll=true){
 const c=pragueCurrent(),i=c?.items.findIndex(g=>g.id===id);if(!(i>=0))return;
 const {list}=c,old=c.window.rows.get(c.index),hadFocus=!!document.activeElement?.closest('.prague-list');
 const {lines,pitch}=pragueSize;
 clearTimeout(c.timer);list.userScroll=false;
 if(old&&c.index!==i){old.classList.remove('presentation-selected','controller-selected','glow-selected');old.tabIndex=-1}
 c.index=i;presentationId=praguePositions[c.key]=id;
 if(!query)rememberCategoryIndex(c.items,id,'prague:'+c.key);
 c.visible=true;
 if(!c.window.rows.has(i))c.window.paint(list.pgOffset,pragueSize.height,i);
 const row=c.window.rows.get(i);
 row.classList.add('presentation-selected');row.tabIndex=0;
 if(scroll){
  pragueRevealColumn(c);
  const top=i<c.top-lines||i>=c.top+2*lines?i-Math.floor((lines-1)/2):Math.max(i-lines+1,Math.min(c.top,i));
  const dest=pragueBound(top,c.items.length-lines);
  if(dest!==c.top||!categoryTrackMotion.has(list)&&list.pgOffset!==dest*pitch)pragueMove(list,dest*pitch,false,focus);
  c.top=pragueBoard.rows[c.key]=dest;
 }
 if(praguePending)pragueFlushFocus(true);
 if(focus&&pragueFast){
  controllerGameId=id;praguePending=row;
  pragueFocusTimer=setTimeout(pragueFlushFocus,165);
 }else if(focus)controllerFocus(row);else if(hadFocus){row.focus({preventScroll:true});controllerGameId=id}
 pragueStatus();queueCoverGlow();queueCarouselSave()
}
function pragueClick(g,b){
 const c=b.closest('.prague-column');
 if(c.dataset.category===pragueKey&&presentationId===g.id){play(g.id,b);return}
 pragueActivate(c.dataset.category);pragueSelect(g.id,false,true)
}
function praguePin(key){
 const c=pragueColumns.find(s=>s.key===key);if(!c)return;
 const board=pragueBoard;board.link=null;
 board.pin=board.pin===key?'':key;
 renderPrague();pragueFocus();persist();toast(board.pin?'Pinned '+c.label:'Column unpinned')
}
function pragueFocus(){
 const c=pragueCurrent();if(!c)return;
 controllerFocus(c.window?.rows.get(c.index)||c.heading,true)
}
function pragueLink(g,fromFavorites){
 if(!g.favorite)return;
 const board=pragueBoard,home='genre:'+g.genre;
 const origin=board.link?.origin||praguePlace();
 board.link={id:g.id,home,origin};
 board.pin=fromFavorites?'favorites':home;
 pragueKey=fromFavorites?home:'favorites';
 praguePositions.favorites=praguePositions[home]=g.id;
 delete board.rows.favorites;delete board.rows[home];
 board.left=Math.max(0,pragueColumns.filter(c=>c.key!==board.pin).findIndex(c=>c.key===pragueKey));
 renderPrague();pragueFocus();persist()
}
function pragueReturn(){
 if(!pragueBoard.link)return false;
 pragueRestorePlace(pragueBoard.link.origin);pragueBoard.link=null;
 renderPrague();pragueFocus();persist();return true
}
function pragueController(action,repeated=false){
 if(!['left','right','up','down','genrePrev','genreNext','pageUp','pageDown'].includes(action))return pragueStep(action);
 const now=performance.now();
 pragueFast=repeated||now-pragueLastMove<165;
 pragueLastMove=now;
 try{return pragueStep(action)}finally{pragueFast=false}
}
function pragueStep(action){
 const c=pragueCurrent();if(!c)return false;
 if(action==='back'&&pragueBoard.link)return pragueReturn();
 if(['left','right','genrePrev','genreNext'].includes(action)){
  pragueTrack();
  const delta=['right','genreNext'].includes(action)?1:-1;
  let index=pragueColumns.indexOf(c)+delta;
  if(praguePinned()){
   if(c.key===pragueBoard.pin)index=delta>0?pragueBoard.left+1:pragueBoard.left;
   else if(action==='left'&&index===pragueBoard.left)index=0;
  }
  const next=pragueColumns[index];
  if(next&&next!==c){effect('page');pragueOpen(next.key,true)}
  return true
 }
 if(['up','down','pageUp','pageDown'].includes(action)){
  clearTimeout(pragueWarmTimer);
  const step=action.startsWith('page')?pragueSize.lines:1;
  const g=c.items[pragueBound(c.index+(['up','pageUp'].includes(action)?-step:step),c.items.length-1)];
  if(g)pragueSelect(g.id);return true
 }
 return false
}
