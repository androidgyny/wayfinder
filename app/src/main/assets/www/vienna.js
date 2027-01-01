// Vienna keeps a window of three shelves. Only the open shelf owns a native strip.
let viennaKey='favorites',viennaPositions={},viennaShelves=[],viennaOverview=null;
let viennaPrimeTimer=0,viennaScrollTimer=0,viennaSize={},viennaFooter,viennaCount,viennaFrame;
const viennaObserver=new ResizeObserver(()=>{
 if(presentation!=='vienna'||!$('.vienna-section'))return;
 if(viennaMeasure()){
  activeStrip?.measure();
  viennaAlign();
  for(const section of document.querySelectorAll('.vienna-section:not(.expanded)'))viennaPreview(section);
  if(viennaOverview)viennaContents();
 }
});
function viennaCurrent(){return viennaShelves.find(s=>s.key===viennaKey)}
function viennaMeasure(){
 const grid=$('#grid'),w=grid.clientWidth,h=grid.clientHeight;
 if(w===viennaSize.w&&h===viennaSize.h)return false;
 const margin=Math.round(Math.min(w*.25,300)),width=w-margin-42;
 const rows=Math.min(viennaShelves.length,3);
 const small=Math.max(0,Math.min(114,Math.round(h*.212),Math.floor((h-160)/2)));
 const high=Math.max(70,h-small*(rows===2?2:Math.max(0,rows-1)));
 const gap=w<820?14:20,limit=Math.max(40,Math.min(225,(high-Math.min(64,high*.28))/1.5));
 const slots=Math.max(1,Math.ceil((width+gap)/(limit+gap)));
 const size=(width-gap*(slots-1))/slots;
 const pad=gap-3;
 const previewWidth=Math.max(22,Math.min(62,Math.floor((small-24)/1.5)));
 const count=Math.max(1,Math.floor((width+12)/(previewWidth+12)));
 viennaSize={w,h,slots,gap,size,pad,small,count,previewWidth};
 for(const [k,v] of Object.entries({margin,high,small,gap,size,pad,previewWidth,pgap:count>1?(width-count*previewWidth)/(count-1):12}))
  grid.style.setProperty('--vn-'+k,v+'px');
 return true
}
function viennaTarget(row,card){
 const {pad,gap,size,slots}=viennaSize;
 return Math.max(0,card.offsetLeft-pad-(slots>=3?size+gap:0))
}
function viennaAlign(){
 const row=$('.vienna-row'),b=row?.querySelector('.presentation-selected');
 if(!b)return;
 $('.vn-track').hidden=viennaCurrent().items.length<=viennaSize.slots;
 stopCategoryTrack(row);row.viennaIgnoreUntil=performance.now()+220;
 row.scrollLeft=viennaTarget(row,b);activeStrip?.paint()
}
function viennaIndex(s){
 const g=rememberedCategoryGame(s.items,viennaPositions[s.key],'vienna:'+s.key);
 return Math.max(0,s.items.indexOf(g))
}
function viennaRemember(s,i){
 const g=s.items[i];presentationId=g.id;s.index=i;
 if(!query){
  viennaPositions[s.key]=g.id;
  categoryPlaces['selection:vienna:'+s.key]={index:i};
 }
 const label=$('.vienna-section.expanded');
 const title=label.querySelector('.vienna-status');
 title.textContent=g.title;title.title=g.title;
 label.querySelector('.vn-position').textContent=(i+1)+' / '+s.items.length;
 const track=label.querySelector('.vn-track');
 track.hidden=s.items.length<=viennaSize.slots;
 track.style.setProperty('--fraction',i/Math.max(1,s.items.length-1));
 track.setAttribute('aria-valuenow',i+1);
}
function viennaThumb(g){
 const src=listArtwork(g.image),img=takeViennaImage(g,src)||el('img');
 img.decoding='async';img.alt='';img.setAttribute('aria-label',g.title);
 if(img.getAttribute('src')!==src)img.src=src;
 return img
}
function viennaPreview(section){
 const s=section.shelf,i=s.index,p=section.querySelector('.vienna-preview');
 const {count}=viennaSize,first=Math.max(0,Math.min(i-Math.floor(count*.3),s.items.length-count));
 p.replaceChildren();
 for(let k=first;k<Math.min(s.items.length,first+count);k++){
  const im=viennaThumb(s.items[k]);im.dataset.index=k;
  if(i===k&&viennaPositions[s.key]&&!query)im.className='vn-place';
  p.append(im)
 }
}
function viennaInit(){
 if(viennaFooter)return;
 viennaCount=el('span','vn-count');
 $('.topbar .brand').after(viennaCount);
 viennaFooter=el('div','vn-footer');
 $('#grid').after(viennaFooter);
 const grid=$('#grid');
 let touch;
 grid.addEventListener('touchstart',e=>{
  if(presentation!=='vienna'||e.touches.length!==1||e.target.closest('.vn-track')){touch=null;return}
  touch=e.touches[0]
 },{passive:true});
 grid.addEventListener('touchcancel',()=>touch=null);
 grid.addEventListener('touchend',e=>{
  if(!touch||presentation!=='vienna')return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  touch=null;
  if(Math.abs(dy)>36&&Math.abs(dy)>Math.abs(dx)*1.4){
   if(e.cancelable)e.preventDefault();
   const jump=-Math.sign(dy)*Math.max(1,Math.round(Math.abs(dy)/120));
   if(viennaOverview)viennaBrowse(jump);else viennaMove(jump)
  }
 },{passive:false});
 grid.addEventListener('wheel',e=>{
  if(presentation!=='vienna'||Math.abs(e.deltaY)<Math.abs(e.deltaX)||e.shiftKey||topDialog())return;
  e.preventDefault();
  if(performance.now()<(grid.vnWheel||0))return;
  grid.vnWheel=performance.now()+145;
  if(viennaOverview)viennaBrowse(Math.sign(e.deltaY));else viennaMove(Math.sign(e.deltaY))
 },{passive:false})
}
function viennaHints(){
 const f=viennaFooter;
 f.replaceChildren();
 function add(k,label,fn){
  const b=el('button');b.append(el('b',k.length===1?'circle':'',k),el('span','',label));
  b.onclick=fn;f.append(b)
 }
 if(viennaOverview){
  if(viennaOverview.held)f.append(el('span','','Release to open shelf'));
  else{add('A','Open shelf',()=>viennaFinish(true));add('B','Back',()=>viennaFinish(false))}
 }else if(query){
  if(filtered.length)add('A','Show on shelf',viennaReveal);
  add('B','Back',()=>viennaClear(false));
 }else if(viennaCurrent()?.items.length===0){
  add('A','Next shelf',()=>viennaMove(1));add('Y','Search',()=>controller('search'));
 }else if(viennaCurrent()){
  add('A','Play',()=>play(presentationId,$('.vienna-row .presentation-selected')));add('X','Edit',()=>openGame(presentationId,$('.vienna-row .presentation-selected')));add('Y','Search',()=>controller('search'));
  f.append(el('span','vn-spacer'));
  add('↑↓','Shelves',()=>viennaShow(false));
  add('←→','Games',()=>controller('right'));add('LT / RT','Jump',()=>controller('pageDown'))
 }
}
function viennaClear(reveal){
 const id=presentationId,key=viennaKey;
 $('#search').blur();native?.hideKeyboard?.();padSearchOrigin=null;
 query='';$('#search').value='';update();
 if(reveal&&id){viennaPositions[key]=id;viennaOpen(key,true)}
 else controllerFocus($('.vienna-row .presentation-selected'),true);
 persist()
}
function viennaReveal(){viennaClear(true)}
function viennaTrack(s){
 const t=el('div','vn-track');t.setAttribute('role','slider');t.setAttribute('aria-label','Game position');
 t.setAttribute('aria-valuemin',1);t.setAttribute('aria-valuemax',s.items.length);
 const tip=el('span');tip.hidden=true;t.append(tip);
 function at(e){
  const r=t.getBoundingClientRect();
  return Math.max(0,Math.min(s.items.length-1,Math.round((e.clientX-r.left)/r.width*(s.items.length-1))))
 }
 function peek(e){
  const i=at(e);tip.textContent=(i+1)+' / '+s.items.length+' · '+s.items[i].title;tip.hidden=false;
  tip.style.left=Math.min(t.clientWidth-tip.offsetWidth,Math.max(0,t.clientWidth*i/(s.items.length-1)-tip.offsetWidth/2))+'px'
 }
 t.onpointerdown=e=>{t.setPointerCapture(e.pointerId);peek(e)};
 t.onpointermove=e=>{if(t.hasPointerCapture(e.pointerId))peek(e)};
 t.onpointerup=e=>{if(!t.hasPointerCapture(e.pointerId))return;tip.hidden=true;viennaSelect(s.items[at(e)].id,false)};
 t.onpointercancel=()=>tip.hidden=true;return t
}
function viennaSection(s,j,active){
 const sec=el('section','vienna-section'+(active?' expanded':''));
 sec.dataset.shelf=s.key;sec.shelf=s;
 const label=el('button','vienna-heading');
 label.setAttribute('aria-expanded',String(active));
 if(active)label.append(el('small','vn-number','Shelf '+(j+1)+' of '+viennaShelves.length));
 const name=el('span','vn-name',s.label);name.title=s.label;
 if(s.label.length>22)name.classList.add('long');
 label.append(name);sec.append(label);
 if(!active){
  const g=s.items[s.index];
  label.append(el('small','vn-count-line',gameCountLabel(s.items.length)+(viennaPositions[s.key]&&!query?' · '+g.title:'')));
  const p=el('button','vienna-preview');p.tabIndex=-1;p.setAttribute('aria-label','Browse '+s.label);
  p.onclick=e=>{
   if(e.target.dataset.index!==undefined){s.index=+e.target.dataset.index;if(!query)viennaPositions[s.key]=s.items[s.index].id;}
   viennaOpen(s.key,true)
  };
  label.onclick=()=>viennaOpen(s.key,true);
  sec.append(p);viennaPreview(sec);return sec
 }
 label.onclick=()=>query?viennaReveal():viennaShow(false);
 label.append(el('span','vienna-status'),el('small','vn-position'));
 const row=el('div','vienna-row');bindCategoryTrack(row);
 row.setAttribute('aria-label',s.label);
 if(!s.items.length){
  label.onclick=()=>viennaMove(1);
  label.querySelector('.vn-position').textContent='0 games';
  row.append(el('p','','No favorites yet. Mark a game as a favorite to see it here.'));
  sec.append(row);
 }else sec.append(row,viennaTrack(s));
 return sec
}
// Reuse the decoded image itself. A new WebView image can briefly paint
// empty even when its source is already in the request cache.
function takeViennaImage(game,src=game.image){
 if(!src)return null;
 for(const batch of [upcomingImages,priorImages]){
  const i=batch.findIndex(im=>!im.isConnected&&im.naturalWidth&&im.getAttribute('src')===src);
  if(i<0)continue;
  const img=batch.splice(i,1)[0];
  img.fetchPriority='auto';img.decoding='auto';
  return img
 }
 return null
}
function renderVienna(changing=false){
 viennaInit();clearTimeout(viennaScrollTimer);clearTimeout(viennaPrimeTimer);
 releaseGameStrip();viennaOverview=null;
 const grid=$('#grid');
 if(!changing){
  const groups=new Map(genres.map(name=>[name,[]])),fav=[];
  for(const g of filtered){
   if(g.favorite&&!query)fav.push(g);
   if(!groups.has(g.genre))groups.set(g.genre,[]);
   groups.get(g.genre).push(g)
  }
  // Keep the last removal on the empty Favorites shelf until the reader moves on.
  const emptied=!query&&filtered.length&&viennaCurrent()?.key==='favorites'&&!fav.length;
  viennaShelves=[];
  if(fav.length||emptied)viennaShelves.push({key:'favorites',label:'Favorites',items:fav});
  for(const [name,items] of groups)if(items.length)viennaShelves.push({key:'genre:'+name,label:name||'Uncategorized',items});
  for(const s of viennaShelves)s.index=viennaIndex(s);
  viennaSize={}
 }
 // Neighboring shelves that stay collapsed keep their decoded thumbnails.
 const previews=new Map();
 if(changing)for(const node of grid.querySelectorAll('.vienna-section:not(.expanded)'))previews.set(node.shelf,node);
 const s=viennaCurrent()||viennaShelves[0];
 viennaCount.textContent=query?gameCountLabel(filtered.length)+' in '+viennaShelves.length+(viennaShelves.length===1?' shelf':' shelves'):gameCountLabel(games.length);
 grid.replaceChildren();grid.classList.remove('search-empty-grid');
 if(!s){
  presentationId=null;viennaHints();
  if(!query){
   const empty=el('section','vienna-empty');empty.append(el('h2','','Start your library'),firstGameButton());grid.append(empty)
  }
  syncSearchFeedback();return
 }
 viennaKey=s.key;
 viennaHints();
 if(!changing||!viennaSize.w)viennaMeasure();
 viennaObserver.observe(grid);
 const index=viennaShelves.indexOf(s),start=Math.max(0,Math.min(index-1,viennaShelves.length-3));
 for(let j=start;j<Math.min(start+3,viennaShelves.length);j++){
  const shelf=viennaShelves[j],reuse=j!==index&&previews.get(shelf);
  grid.append(reuse||viennaSection(shelf,j,j===index));
 }
 const row=$('.vienna-row');
 if(!s.items.length){
  presentationId=controllerGameId=null;
  delete viennaPositions[s.key];
  $('#load').hidden=true;$('#empty').hidden=true;syncSearchFeedback();return
 }
 viennaRemember(s,s.index);
 const thumbs=new Map();
 for(const im of previews.get(s)?.querySelectorAll('.vienna-preview img')||[]){
  if(im.naturalWidth)thumbs.set(s.items[+im.dataset.index]?.id,im.getAttribute('src'))
 }
 const make=g=>{
  const b=card(g),selected=g.id===presentationId;
  const src=thumbs.get(g.id),cover=b.querySelector('.cover'),img=cover.querySelector('img');
  if(src&&src===listArtwork(g.image)&&!img.naturalWidth){
   // Show this game's own small artwork until the full cover arrives.
   cover.style.backgroundImage='url('+JSON.stringify(src)+')';
   cover.style.backgroundPosition='center';cover.style.backgroundRepeat='no-repeat';
   cover.style.backgroundSize=document.body.dataset.artFit==='contain'?'contain':'cover';
   img.addEventListener('load',()=>{cover.style.backgroundImage=''},{once:true})
  }
  b.tabIndex=selected?0:-1;b.classList.toggle('presentation-selected',selected);
  return b
 };
 activeStrip=gameStrip(row,s.items,make,true,{...viennaSize,index:s.index});
 // A new session has no previous bumper direction to prime the first move.
 // Give the visible shelf priority and cancel if navigation already started.
 if(!changing&&!query)viennaPrimeTimer=setTimeout(()=>{
  if(presentation==='vienna'&&!viennaOverview&&row.isConnected&&s===viennaCurrent())
   prepareUpcoming(index+1<viennaShelves.length?1:-1)
 },140);
 viennaAlign();
 row.addEventListener('scroll',()=>{
  if(categoryTrackMotion.has(row)||performance.now()<(row.viennaIgnoreUntil||0))return;
  clearTimeout(viennaScrollTimer);
  viennaScrollTimer=setTimeout(()=>{
   if(row.isConnected&&!categoryTrackMotion.has(row)&&!shelfScroll&&performance.now()>=(row.viennaIgnoreUntil||0))settleViennaRow(row)
  },160)
 },{passive:true});
 $('#load').hidden=true;$('#empty').hidden=true;syncSearchFeedback();queueCoverGlow()
}
function viennaOpen(key,focus=false){
 const prev=viennaShelves.indexOf(viennaCurrent());
 if(viennaCurrent()?.items.length===0&&key!==viennaKey){
  viennaShelves=viennaShelves.filter(s=>s.items.length);
  viennaSize={};
 }
 viennaKey=key;
 const s=viennaCurrent();
 if(s&&!query&&s.items.some(g=>g.id===viennaPositions[key]))s.index=viennaIndex(s);
 renderVienna(true);
 const selected=$('.vienna-row .presentation-selected');
 if(focus&&selected)controllerFocus(selected,true);
 const delta=viennaShelves.indexOf(s)-prev;
 if(delta&&selected&&!topDialog()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  selected.parentElement.animate([{transform:'translateY('+Math.sign(delta)*18+'px)',opacity:.65},{transform:'none',opacity:1}],{duration:170,easing:'cubic-bezier(.2,.78,.25,1)'})
 }
 persist()
}
function settleViennaRow(row){
 if(viennaOverview||!row.isConnected)return;
 const s=viennaCurrent(),{size,gap,slots}=viennaSize;
 if(!s||row.scrollWidth<=row.clientWidth)return;
 const end=row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
 const i=row.scrollLeft<1?0:end?s.items.length-1:Math.round(row.scrollLeft/(size+gap))+(slots>=3?1:0);
 viennaSelect(s.items[Math.min(i,s.items.length-1)].id,false,false)
}
function viennaSelect(id,focus=true,scroll=true){
 clearTimeout(viennaScrollTimer);
 const s=viennaCurrent(),i=activeStrip?.positions.get(id);
 if(!s||i==null)return;
 viennaRemember(s,i);
 const row=$('.vienna-row'),target=activeStrip.paint(i);
 for(const b of row.querySelectorAll('.game.presentation-selected,.game[tabindex="0"]'))if(b!==target){b.classList.remove('presentation-selected');b.tabIndex=-1}
 if(target){
  target.classList.add('presentation-selected');target.tabIndex=0;
  if(focus)controllerFocus(target);
  else if(document.activeElement?.closest('.vienna-row')){target.focus({preventScroll:true});controllerGameId=id}
  if(scroll){row.viennaIgnoreUntil=performance.now()+220;scrollCategoryTrack(row,viennaTarget(row,target),'left')}
 }
 queueCoverGlow();queueCarouselSave()
}
function viennaClick(g,b){
 if(presentationId!==g.id){viennaSelect(g.id,false,false);return}
 if(query)viennaReveal();else play(g.id,b)
}
function viennaMove(delta){
 const i=viennaShelves.indexOf(viennaCurrent()),next=viennaShelves[Math.max(0,Math.min(viennaShelves.length-1,i+delta))];
 if(next&&next!==viennaCurrent()){effect('page');viennaOpen(next.key,true)}
}
function viennaController(action,repeated=false){
 const s=viennaCurrent();if(!s)return false;
 if(!s.items.length&&action==='activate'){viennaMove(1);return true}
 if(query&&action==='activate'&&document.activeElement?.closest('.vienna-section')){viennaReveal();return true}
 if(['up','down','genreNext','genrePrev'].includes(action)){
  const delta=['down','genreNext'].includes(action)?1:-1;
  if(repeated&&!query&&viennaShelves.length>3&&(action==='up'||action==='down')){
   viennaShow(true);viennaBrowse(delta)
  }else viennaMove(delta);
  return true
 }
 if(['left','right','pageUp','pageDown'].includes(action)){
  const step=action.startsWith('page')?viennaSize.slots:1;
  const i=Math.max(0,Math.min(s.items.length-1,s.index+(['left','pageUp'].includes(action)?-step:step)));
  if(i!==s.index)viennaSelect(s.items[i].id);
  return true
 }
 return false
}
function viennaShow(held){
 if(!viennaCurrent()||query||viennaOverview)return;
 viennaOverview={held,index:viennaShelves.indexOf(viennaCurrent()),node:el('div','vn-overview')};
 $('#grid').append(viennaOverview.node);
 viennaHints();viennaContents()
}
function viennaContents(){
 const {node,index}=viennaOverview;
 const count=Math.max(1,Math.min(6,Math.floor(viennaSize.h/70),viennaShelves.length));
 const first=Math.max(0,Math.min(index-Math.floor((count-1)/2),viennaShelves.length-count));
 const slots=Math.max(1,Math.floor((viennaSize.w-Math.min(viennaSize.w*.25,300)-29)/53));
 const reuse=new Map([...node.children].filter(b=>b.slots===slots).map(b=>[b.position,b]));
 node.style.setProperty('--rows',count);
 for(let i=first;i<first+count;i++){
  let b=reuse.get(i);
  if(!b){
   const s=viennaShelves[i];b=el('button','vn-mini');b.position=i;
   b.slots=slots;
   const label=el('span','vn-mini-label');
   label.append(el('span','vn-name',s.label),el('small','',gameCountLabel(s.items.length)+(viennaPositions[s.key]?' · '+s.items[s.index].title:'')));
   const group=el('span','vn-mini-art');
   group.setAttribute('aria-hidden','true');
   const start=Math.max(0,Math.min(s.index-Math.floor(slots*.3),s.items.length-slots));
   for(let k=start;k<Math.min(start+slots,s.items.length);k++){
    const img=viennaThumb(s.items[k]);
    if(k===s.index)img.className='vn-anchor';
    group.append(img)
   }
   b.append(label,group);
   b.onclick=()=>{viennaOverview.index=i;viennaFinish(true)}
  }
  b.tabIndex=i===index?0:-1;b.classList.toggle('vn-picked',i===index);
  if(node.children[i-first]!==b)node.insertBefore(b,node.children[i-first]||null)
 }
 while(node.children.length>count)node.lastElementChild.remove();
 node.querySelector('.vn-picked').focus({preventScroll:true})
}
function viennaBrowse(delta){
 const v=viennaOverview;
 const next=Math.max(0,Math.min(viennaShelves.length-1,v.index+delta));
 if(next!==v.index)noteBrowseMotion();
 v.index=next;viennaContents();
 clearTimeout(viennaFrame);
 if(v.held)viennaFrame=setTimeout(window.viennaReleaseDirection,220)
}
function viennaFinish(accept){
 const v=viennaOverview;if(!v)return;
 clearTimeout(viennaFrame);v.node.remove();viennaOverview=null;
 if(presentation!=='vienna')return;
 viennaHints();
 if(accept){effect('page');viennaOpen(viennaShelves[v.index].key,true)}
 else if(!topDialog())controllerFocus($('.vienna-row .presentation-selected'),true)
}
window.viennaReleaseDirection=()=>{if(viennaOverview?.held)viennaFinish(!topDialog())};
window.addEventListener('keyup',e=>{if(['ArrowDown','ArrowUp'].includes(e.key))window.viennaReleaseDirection()});
function viennaIntercept(action,repeated){
 if(!viennaOverview)return false;
 if(action==='up'||action==='down')viennaBrowse(action==='up'?-1:1);
 else if(action==='pageUp'||action==='pageDown')viennaBrowse(action==='pageUp'?-6:6);
 else if(action==='activate'||action==='back')viennaFinish(action==='activate');
 else if(!repeated){viennaFinish(false);return false}
 return true
}
function viennaLeave(){
 viennaShelves=[];
 viennaObserver.disconnect();clearTimeout(viennaPrimeTimer);clearTimeout(viennaFrame);clearTimeout(viennaScrollTimer);viennaOverview=null;viennaSize={}
}

// Retarget one animation instead of restarting browser smooth-scroll on every repeat.
const categoryTrackMotion=new WeakMap();
function stopCategoryTrack(node){const state=categoryTrackMotion.get(node);if(state)cancelAnimationFrame(state.frame);categoryTrackMotion.delete(node)}
function bindCategoryTrack(node){for(const event of ['pointerdown','wheel'])node.addEventListener(event,()=>{
 stopCategoryTrack(node);node.viennaIgnoreUntil=0;
},{passive:true})}
function scrollCategoryTrack(node,value,axis='top'){
 const property=axis==='left'?'scrollLeft':'scrollTop',max=axis==='left'?node.scrollWidth-node.clientWidth:node.scrollHeight-node.clientHeight;
 const target=Math.max(0,Math.min(max,value));
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){stopCategoryTrack(node);node[property]=target;return}
 // A letter jump can cross thousands of rows. Animate only the approach
 // so the virtual list doesn't paint every intermediate shelf on the way.
 const viewport=axis==='left'?node.clientWidth:node.clientHeight;
 const distance=target-node[property];
 if(viewport>0&&Math.abs(distance)>2*viewport){
  node.ignoreUntil=node.viennaIgnoreUntil=performance.now()+250;
  node[property]=target-Math.sign(distance)*Math.round(viewport*.75);
 }
 let state=categoryTrackMotion.get(node);if(state){state.target=target;return}
 state={target,frame:0,last:performance.now()};categoryTrackMotion.set(node,state);
 const tick=now=>{if(!node.isConnected||topDialog()||!['vienna','prague'].includes(presentation)){stopCategoryTrack(node);return}const dt=Math.min(40,Math.max(1,now-state.last));state.last=now;const current=node[property],delta=state.target-current;node.ignoreUntil=node.viennaIgnoreUntil=now+250;if(Math.abs(delta)<=1){node[property]=state.target;categoryTrackMotion.delete(node);return}const step=Math.max(1,Math.abs(delta)*(1-Math.exp(-dt/(axis==="left"?30:45))));node[property]=current+Math.sign(delta)*Math.min(step,Math.abs(delta));state.frame=requestAnimationFrame(tick)};
 state.frame=requestAnimationFrame(tick);
}
