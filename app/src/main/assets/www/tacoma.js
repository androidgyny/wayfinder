const tacomaPages=['favorites','recently played','library'];
let tacomaPage=0,tacomaCategory='',tacomaInside=false;
const tacomaCategories=()=>['',...genres];
const tacomaDirectory=()=>tacomaPage===2&&!tacomaInside;
let tacomaPreviews=new Map();
function tacomaBuildPreviews(){
 const ranked=[...filtered].sort((a,b)=>
  Number(!!b.favorite)-Number(!!a.favorite)||
  (a.favorite?0:(b.lastPlayed||0)-(a.lastPlayed||0))||
  compareTitles(a.title,b.title)||String(a.id).localeCompare(String(b.id)));
 tacomaPreviews=new Map([['',ranked.slice(0,3)]]);
 for(const game of ranked){
  if(!game.genre)continue;
  if(!tacomaPreviews.has(game.genre))tacomaPreviews.set(game.genre,[]);
  const covers=tacomaPreviews.get(game.genre);
  if(covers.length<3)covers.push(game);
 }
}
// Each shelf owns a logical position. The anchor is recomputed for the current viewport.
let tcPlaces=new Map(),tcView=null,tcSearch=null,tcLibraryInside=false;
let tcLastStep=-Infinity,tcArtTimer,tcArtVersion=0,tcPreload=[],tcMotionFrame;
const tcMotion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const tcScope=()=>JSON.stringify([tacomaPage,tacomaInside?tacomaCategory:null]);
const tcClamp=(n,max)=>Math.max(0,Math.min(max,n));
function tcSave(){return {places:[...tcPlaces],inside:tcLibraryInside,search:tcSearch}}
function tcRestore(saved){
 tcPlaces=new Map(Array.isArray(saved?.places)?saved.places.filter(p=>Array.isArray(p)&&p[1]&&Number.isInteger(p[1].index)):[]);
 tcLibraryInside=!!saved?.inside;tcSearch=saved?.search||null;
}
function tcLeave(){
 tcStopGlide();
 tcView=null;tcSearch=null;clearTimeout(tcArtTimer);tcArtTimer=0;tcPreload=[];
 $('#grid').style.translate='';$('#grid').classList.remove('tc-window');tacomaHeader(false);tcClearFlight()
}
function tcEndSearch(){
 if(tcSearch){
  tacomaPage=tcSearch.page;tacomaInside=tcSearch.inside;tacomaCategory=tcSearch.category;
  tcSearch=null;presentationId=null
 }
 query='';$('#search').value='';$('#search').blur();native?.hideKeyboard?.();tacomaHeader(false);
 update();tacomaFocus();persist();return true
}
function tacomaFilters(){
 if(presentation!=='tacoma')return;
 if(!genres.includes(tacomaCategory))tacomaCategory='';
 if(query&&!tcSearch)tcSearch={page:tacomaPage,inside:tacomaInside,category:tacomaCategory};
 if(!query&&tcSearch){
  tacomaPage=tcSearch.page;tacomaInside=tcSearch.inside;tacomaCategory=tcSearch.category;
  tcSearch=null;presentationId=null
 }
 if(query&&tacomaDirectory()){tacomaCategory='';tacomaInside=true}
 genre=tacomaInside?tacomaCategory:'';
 favoritesOnly=tacomaPage===0;
}
function tacomaPageTo(page,pivot=false){
 const direction=page>tacomaPage?1:-1;
 const from=tcCapture();
 if(tacomaPage===2&&!query)tcLibraryInside=tacomaInside;
 tacomaPage=(page+3)%3;tacomaInside=pivot&&tacomaPage===2&&tcLibraryInside;presentationId=null;
 if(query)tcSearch={page:tacomaPage,inside:tacomaInside,category:tacomaCategory};
 update();refreshApplicableAppearanceControls();tacomaFocus();persist();
 tcTransition(from,0,direction);
}
function tacomaEmptyTarget(){
 return $('#grid .tc-start-action')||$('#grid .show-all-matches')||$('#tacoma-next:not([hidden])')||$('#tc-header-toggle');
}
function tacomaFocus(){
 const row=$('#grid .presentation-selected')||tacomaEmptyTarget();
 row?.focus({preventScroll:true});tacomaReveal(row);
}
function tacomaOpenCategory(category){
 const from=tacomaDirectory()?tcCapture():null;
 tacomaCategory=category;tacomaInside=true;presentationId=null;
 if(query)tcSearch={page:tacomaPage,inside:true,category};
 update();tacomaFocus();persist();tcTransition(from,1)
}
function tacomaBack(){
 if(query||document.activeElement===$('#search'))return tcEndSearch();
 if(document.body.classList.contains('tc-header-open'))tacomaHeader(false);
 else if(tacomaInside){
  const from=tcCapture();tacomaInside=false;presentationId=null;update();tacomaFocus();persist();tcTransition(from,-1);return true
 }else if(tacomaPage!==0){tacomaPageTo(0);return true}
 else return false;
 tacomaFocus();persist();return true;
}

function tcRow(v,i){
 const {directory,shelf,items}=v,item=items[i],label=directory?(item||'All games'):item.title;
 const row=el('button','tc-row'+(directory?'':' game'));
 row.dataset.index=i;row.tabIndex=-1;row.setAttribute('aria-label',label);
 row.setAttribute('aria-posinset',i+1);row.setAttribute('aria-setsize',items.length);
 if(directory)row.dataset.category=item;
 else{
  row.dataset.id=item.id;
  if(showFavoriteStatus(item)){row.classList.add('tc-favorite');row.setAttribute('aria-label',label+' · Favorite')}
 }
 if(shelf){const img=el('img');img.alt='';img.loading='lazy';loadGameCover(img,item);row.append(img)}
 else{const clip=el('span','tc-clip');clip.append(el('span','tc-label',label));row.append(clip);row.title=label}
 row.onfocus=()=>{if(tcView===v&&!row.classList.contains('presentation-selected'))tacomaSelect(i)};
 row.onclick=()=>{
  if(v!==tcView)return;
  if(v.index!==i)tacomaSelect(i);
  if(directory){effect('select');tacomaOpenCategory(item)}else play(item.id,row)
 };
 if(!directory)row.oncontextmenu=e=>{e.preventDefault();tacomaSelect(i);openGame(item.id,row)};
 return row
}
function tcMeasure(v){
 const grid=$('#grid'),css=getComputedStyle(grid);
 v.count=v.shelf?0:Number(css.getPropertyValue('--tc-visible-rows'))||8;
 const gap=parseFloat(css.columnGap)||0;
 v.width=Math.min((grid.clientHeight-8)*2/3,innerWidth*.32);
 v.pitch=v.shelf?v.width+gap:grid.clientHeight/v.count;
 if(v.shelf)v.count=Math.max(1,Math.floor((grid.clientWidth-8+gap)/v.pitch));
 if(!v.virtual)return;
 const extent=v.items.length*v.pitch-(v.shelf?gap:0);
 v.spacer.style.flex='0 0 '+extent+'px';
 for(const [i,row] of v.nodes)tcPlace(v,i,row)
}
function tcPlace(v,i,row){
 if(!v.virtual)return;
 if(v.shelf){row.style.left=(4+i*v.pitch)+'px';row.style.width=v.width+'px';row.style.top='4px'}
 else{row.style.top=i*v.pitch+'px';row.style.height=v.pitch+'px'}
}
function tcWindow(at){
 const v=tcView;if(!v||!v.items.length)return;
 const first=v.virtual?tcClamp(Math.floor(at)-10,v.items.length-1):0;
 const end=v.virtual?Math.min(v.items.length,Math.ceil(at)+v.count+12):v.items.length;
 const grid=$('#grid');
 for(const [i,row] of v.nodes){
  if((i<first||i>=end)&&i!==v.index&&row!==document.activeElement){row.remove();v.nodes.delete(i)}
 }
 const frag=document.createDocumentFragment();
 for(let i=first;i<end;i++)if(!v.nodes.has(i)){
  const row=tcRow(v,i);tcPlace(v,i,row);v.nodes.set(i,row);frag.append(row)
 }
 if(frag.childElementCount)grid.append(frag)
}
function tcAnchor(v,i){
 return tcClamp(i-(v.shelf?1:Math.min(2,Math.floor((v.count-1)/2))),v.items.length-v.count)
}
// One scroll position drives all rows. Keep the reading line steady and
// interpolate from the last painted frame when key repeats arrive mid-step.
let tcGlide;
function tcStopGlide(){
 if(!tcGlide)return;
 cancelAnimationFrame(tcGlide.frame);
 tcGlide.nearest?.classList.remove('tc-nearest');
 tcGlide.marker.remove();tcGlide.grid.classList.remove('tc-rolling');
 tcGlide=null
}
function tacomaReveal(row,animate=false){
 const v=tcView;if(!v||!row?.classList.contains('tc-row')||!v.pitch)return;
 const grid=$('#grid'),axis=v.shelf?'scrollLeft':'scrollTop',was=grid[axis];
 const offset=tcAnchor(v,+row.dataset.index);
 if(v.virtual)tcWindow(offset);
 const target=Math.min(Math.round(offset*v.pitch),v.shelf?grid.scrollWidth-grid.clientWidth:grid.scrollHeight-grid.clientHeight);
 const distance=target-was;
 if(!animate||!distance||Math.abs(distance)>2.25*v.pitch||!tcMotion()){
  tcStopGlide();grid[axis]=target;return
 }
 const dir=Math.sign(distance);
 let g=tcGlide;
 if(!g||g.v!==v){
  tcStopGlide();
  const marker=el('span','tc-part');marker.id='tc-marker';marker.setAttribute('aria-hidden','true');
  $('#main').append(marker);
  grid.classList.add('tc-rolling');
  g=tcGlide={v,grid,marker,axis,frame:0,last:0}
 }
 // Coordinates are relative to the fixed main pane. The marker never rides
 // along with a moving title, even when it crosses a virtual window boundary.
 const box=grid.getBoundingClientRect(),base=$('#main').getBoundingClientRect(),slot=v.index-target/v.pitch;
 const x=box.left-base.left+4,y=box.top-base.top;
 Object.assign(g.marker.style,v.shelf?{
  left:x+slot*v.pitch+'px',top:y+4+'px',width:v.width+'px',height:v.width*1.5+'px'
 }:{
  left:x+'px',top:y+(slot+.12)*v.pitch+'px',width:'3px',height:v.pitch*.76+'px'
 });
 const now=performance.now();
 g.to=target;g.slot=slot;
 g.repeat=v.interval<170&&(!g.dir||dir===g.dir);
 g.period=g.repeat?(v.interval<88?65:110):112;
 g.dir=dir;
 if(g.frame)return;
 g.last=now;
 function tick(t){
  if(tcGlide!==g)return;
  if(v!==tcView||presentation!=='tacoma'||topDialog()){if(v===tcView)grid[axis]=g.to;tcStopGlide();return}
  const dt=tcClamp(t-g.last,36);g.last=Math.max(t,g.last);
  const here=grid[axis],delta=g.to-here,remaining=Math.abs(delta);
  // Keep speed nearly constant through a hold. Correct timing drift over
  // the next row instead of restarting an ease-out on each native repeat.
  const speed=v.pitch/g.period;
  const gain=g.repeat?1+tcClamp(remaining/v.pitch-1,1)*.65:Math.max(.36,1.8*remaining/v.pitch);
  const step=Math.min(remaining,speed*dt*gain);
  if(remaining<=Math.max(1,step)){
   grid[axis]=g.to;tcStopGlide();return
  }
  grid[axis]=here+Math.sign(delta)*step;
  const nearest=v.nodes.get(Math.round(grid[axis]/v.pitch)+g.slot);
  if(g.nearest!==nearest){
   g.nearest?.classList.remove('tc-nearest');nearest?.classList.add('tc-nearest');g.nearest=nearest
  }
  g.frame=requestAnimationFrame(tick)
 }
 g.frame=requestAnimationFrame(tick)
}
function tcScroll(){
 const v=tcView;if(!v?.virtual||!v.pitch)return;
 cancelAnimationFrame(tcMotionFrame);
 tcMotionFrame=requestAnimationFrame(()=>{
  if(v===tcView)tcWindow($('#grid')[v.shelf?'scrollLeft':'scrollTop']/v.pitch)
 })
}
function tcSettle(){
 const v=tcView;if(!v?.pitch||!v.items.length)return;
 const grid=$('#grid'),pos=grid[v.shelf?'scrollLeft':'scrollTop']/v.pitch;
 const i=pos<.15?0:pos+v.count>=v.items.length-.15?v.items.length-1:Math.round(pos)+(v.shelf?1:Math.min(2,Math.floor((v.count-1)/2)));
 tacomaSelect(tcClamp(i,v.items.length-1));tacomaFocus();queueCarouselSave()
}


// Throttle from the last request, never from the last key repeat. A queued
// sample reads the current index when it fires, even during a long hold.
function tcArtwork(v,flush=false){
 const host=$('#tacoma-art');
 const skim=v.fast&&!v.shelf&&!v.directory&&v.items.length&&tcMotion();
 if(skim&&!flush){
  const wait=150-(performance.now()-(v.artTime??-Infinity));
  if(wait>0){
   if(!tcArtTimer)tcArtTimer=setTimeout(()=>tcArtwork(v,true),Math.ceil(wait));
   return
  }
 }
 clearTimeout(tcArtTimer);tcArtTimer=0;
 const version=++tcArtVersion;
 v.artTime=performance.now();
 if(v.shelf||!v.items.length){host.replaceChildren();return}
 const index=v.index;
 const games=v.directory?(tacomaPreviews.get(tacomaCategory)||[]):[v.items[index]];
 const old=[...host.children].filter(n=>!n.classList.contains('tc-outgoing'));
 const images=games.map((g,i)=>{
  if(old[i]&&gameImageMatches(old[i],g)&&old[i].alt===g.title)return old[i];
  const img=new Image();img.alt=g.title;
  loadGameCover(img,g);return img
 });
 // Slow decodes may finish between samples. Allow them to advance the
 // preview, but never to overwrite a newer frame or a released selection.
 if(!skim)v.artFloor=version;
 const commit=()=>{
  if(v!==tcView||version<v.artFloor)return;
  v.artFloor=version;
  const dissolve=!skim&&tcMotion()&&old.length===1&&images.length===1&&images[0]!==old[0]&&!v.directory;
  host.replaceChildren(...images);
  if(dissolve){
   const ghost=old[0];ghost.alt='';ghost.className='tc-outgoing';host.append(ghost);
   ghost.animate([{opacity:1},{opacity:0}],{duration:100}).onfinish=()=>ghost.remove()
  }
  if(!v.directory)tcPreload=[v.items[index-1],v.items[index+1]].filter(g=>g?.image).map(g=>{
   const img=new Image();img.src=g.image;return img
  })
 };
 if(!old.length||!tcMotion()||v.directory||images[0]===old[0])commit();
 else Promise.all(images.map(img=>img.decode().catch(()=>{}))).then(commit)
}
function tcReleaseDirection(){
 if(!tcView||presentation!=='tacoma')return;
 tcLastStep=-Infinity;
 if(tcArtTimer)tcArtwork(tcView,true);
 tcView.artFloor=tcArtVersion;
}
window.addEventListener('keyup',e=>{if(e.key.startsWith('Arrow'))tcReleaseDirection()});
function tacomaSelect(index,step=false){
 const v=tcView;if(!v||!Number.isInteger(index)||index<0||index>=v.items.length)return;
 if(step&&document.querySelector('.tc-flight'))tcClearFlight();
 const now=performance.now();v.interval=step?now-tcLastStep:Infinity;v.fast=v.interval<100;
 tcLastStep=step?now:-Infinity;
 const old=v.nodes.get(v.index);
 if(old){
  old.querySelector('.tc-label')?.getAnimations().forEach(a=>a.cancel());
  old.classList.remove('presentation-selected','controller-selected');old.tabIndex=-1;old.removeAttribute('aria-current')
 }
 v.index=index;
 if(!v.nodes.has(index))tcWindow(tcAnchor(v,index));
 const row=v.nodes.get(index);
 row.classList.add('presentation-selected');row.tabIndex=0;row.setAttribute('aria-current','true');
 if(v.directory)tacomaCategory=row.dataset.category;
 else{
  presentationId=controllerGameId=row.dataset.id;
  if(!query)tcPlaces.set(tcScope(),{id:presentationId,index})
 }
 const item=v.items[index],caption=$('#tacoma-caption');
 caption.classList.toggle('tc-favorite',v.shelf&&showFavoriteStatus(item));
 caption.textContent=v.shelf?item.title:v.directory?'':(index+1)+' / '+v.items.length;
 tacomaMarquee();tcArtwork(v)
}
function tcEmptyShelf(){
 const fresh=!games.length;
 const panel=el('div','tc-start');
 const title=fresh?'Add your first game':tacomaPage===1?'Nothing played yet':'No favorites yet';
 const hint=fresh?'Choose an installed game to start your library.':tacomaPage===1?'Games you launch from Wayfinder will appear here.':'Mark a game with a star to keep it here.';
 const action=el('button','tc-start-action',fresh?'Add game':'Browse all games');
 action.type='button';
 action.onclick=()=>{
  if(fresh){appPicker();return}
  tacomaPage=2;tacomaOpenCategory('')
 };
 panel.append(el('strong','',title),el('p','',hint),action);
 return panel
}
function renderTacoma(){
 tcStopGlide();
 const directory=tacomaDirectory(),shelf=tacomaPage<2,fresh=!games.length&&!query;
 document.body.dataset.tacomaMode=directory?'directory':shelf?'shelf':'titles';
 setLabelText($('#tacoma-heading'),fresh?'library':tacomaInside?(tacomaCategory||'all games').toLowerCase():tacomaPages[tacomaPage]);
 setLabelText($('#tacoma-next'),tacomaPages[(tacomaPage+1)%3]);$('#tacoma-next').hidden=fresh||!shelf;
 const hints=$('#tacoma-hints');
 hints.classList.toggle('tc-first-run',fresh);
 hints.querySelector('span').textContent=fresh?'Add game':'Open';
 const grid=$('#grid'),items=directory&&games.length?tacomaCategories():filtered;
 const scope=tcScope(),place=!query&&tcPlaces.get(scope);
 const id=place?.id||presentationId;
 const selected=directory?items.indexOf(tacomaCategory):items.findIndex(g=>g.id===id);
 const index=selected>=0?selected:tcClamp(place?.index||0,items.length-1);
 if(directory){
  tacomaBuildPreviews();
  const byId=new Map(),first=new Map([['',filtered[0]]]);
  for(const g of filtered){
   byId.set(g.id,g);if(!first.has(g.genre))first.set(g.genre,g)
  }
  for(const [name,group] of tacomaPreviews){
   const saved=byId.get(tcPlaces.get(JSON.stringify([2,name]))?.id);
   const lead=saved&&(!name||saved.genre===name)?saved:first.get(name);
   if(lead)tacomaPreviews.set(name,[lead,...group.filter(g=>g!==lead)].slice(0,3))
  }
 }
 const v=tcView={directory,shelf,items,index,virtual:items.length>48,nodes:new Map()};
 grid.replaceChildren();grid.classList.toggle('tc-window',v.virtual);
 if(v.virtual){v.spacer=el('div','tc-space');grid.append(v.spacer)}
 $('#tacoma-art').replaceChildren();
 // Reserve the caption line before measuring the grid, even between equal-sized pages.
 const caption=$('#tacoma-caption');caption.textContent=items.length&&!directory?'\u00a0':'';caption.classList.remove('tc-favorite');
 caption.toggleAttribute('hidden',directory);
 caption.disabled=directory||!items.length;caption.title=directory?'':'Jump to';
 if(items.length){
  tcMeasure(v);tcWindow(tcAnchor(v,index));tacomaSelect(index);tacomaReveal(v.nodes.get(index))
 }else{
  presentationId=null;tcArtwork(v);
  if(!query)grid.append(shelf||!games.length?tcEmptyShelf():el('p','tc-empty','No games in this category.'))
 }
 $('#empty').hidden=true;$('#load').hidden=true;tcReadHeading();
}


// Capture geometry only. Rebuilding an entire outgoing list makes large libraries stall.
function tcClearFlight(){
 document.querySelectorAll('.tc-flight').forEach(n=>n.remove());
 for(const n of document.querySelectorAll('#main .tc-flying'))n.classList.remove('tc-flying');
 for(const n of document.querySelectorAll('#grid,#tacoma-heading,#tacoma-art,#tacoma-next')){
  for(const a of n.getAnimations())if(a.id==='tc-page')a.cancel()
 }
}
function tcCapture(){
 tcClearFlight();
 if(!tcMotion()||!tcView||topDialog())return;
 const text=tcView.directory?$('#grid .presentation-selected .tc-clip'):$('#tacoma-heading');
 const img=$('#tacoma-art img');
 if(!text)return;
 return {box:text.getBoundingClientRect(),font:parseFloat(getComputedStyle(text).fontSize),
  image:img?.src,rect:img?.getBoundingClientRect(),peek:$('#tacoma-next').getBoundingClientRect().left}
}
function tcTransition(from,depth,direction=1){
 if(!from||!tcMotion())return;
 function slide(n,frames,duration){
  const a=n.animate(frames,{duration,easing:'cubic-bezier(.16,.76,.19,1)'});
  a.id='tc-page';return a
 }
 const heading=$('#tacoma-heading'),grid=$('#grid');
 if(!depth){
  const dist=direction>0&&from.peek?from.peek-heading.getBoundingClientRect().left:direction*innerWidth*.42;
  slide(heading,[{translate:dist+'px 0',opacity:.45},{translate:'0 0',opacity:1}],224);
  for(const el of [grid,$('#tacoma-art'),$('#tacoma-next')])
   slide(el,[{translate:direction*innerWidth*.16+'px 0',opacity:.08},{translate:'0 0',opacity:1}],198);
  return
 }
 const target=depth===1?heading:$('#grid .presentation-selected .tc-clip');
 if(!target)return;
 const box=target.getBoundingClientRect(),style=getComputedStyle(target);
 const ghost=el('span','tc-flight',target.textContent);
 ghost.setAttribute('aria-hidden','true');
 Object.assign(ghost.style,{font:style.font,color:style.color,letterSpacing:style.letterSpacing,
  top:box.top+'px',left:box.left+'px',width:box.width+1+'px'});
 document.body.append(ghost);target.classList.add('tc-flying');
 const duration=depth===1?232:185;
 const scale=from.font/parseFloat(style.fontSize);
 slide(ghost,[{transform:'translate('+(from.box.left-box.left)+'px,'+(from.box.top-box.top)+'px) scale('+scale+')'},{transform:'none'}],duration).onfinish=()=>{
  target.classList.remove('tc-flying');ghost.remove()
 };
 slide(grid,[{opacity:0,translate:'0 '+depth*14+'px'},{opacity:1,translate:'0 0'}],duration-20);
 const img=$('#tacoma-art img');
 if(img&&from.image===img.src&&from.rect?.width){
  const end=img.getBoundingClientRect(),r=from.rect;
  if(end.width){
   const copy=img.cloneNode();copy.className='tc-flight';copy.alt='';
   Object.assign(copy.style,{top:end.top+'px',left:end.left+'px',width:end.width+'px',height:end.height+'px'});
   img.classList.add('tc-flying');document.body.append(copy);
   slide(copy,[{transform:'translate('+(r.left-end.left)+'px,'+(r.top-end.top)+'px) scale('+r.width/end.width+')'},{transform:'none'}],duration).onfinish=()=>{copy.remove();img.classList.remove('tc-flying')}
  }
 }else slide($('#tacoma-art'),[{opacity:.12},{opacity:1}],duration)
}
function tcJump(){
 if(tacomaDirectory()||!filtered.length)return;
 const order=libraryOrder(),entries=libraryJumpSections(filtered,order);
 const active=entries.find(s=>tcView.index>=s.index&&tcView.index<s.index+s.count);
 let cells=entries;
 // Preserve other scripts as well as the user's actual date and favorite groups.
 if((order==='az'||order==='za')&&entries.some(s=>/^[A-Z]$/.test(s.label))){
  const letters=[...'#ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  if(order==='za')letters.reverse();
  const groups=new Map(entries.map(s=>[s.label,s]));
  if(groups.size===entries.length)cells=[...letters.map(label=>groups.get(label)||{label,count:0}),...entries.filter(s=>!letters.includes(s.label))]
 }
 libraryChoices('jump to',cells.map(s=>[s.label,()=>{librarySelectGame(filtered[s.index]);queueCarouselSave()},s]),order==='recent'?1:9);
 const dialog=$('#kyoto-index');dialog.dataset.tacoma='true';
 dialog.addEventListener('close',()=>{if(presentation==='tacoma'&&!topDialog())tacomaFocus()},{once:true});
 const buttons=[...dialog.querySelectorAll('.kyoto-jump')];
 buttons.forEach((button,i)=>{if(!cells[i].count){button.disabled=true;button.querySelector('small').hidden=true}});
 const button=buttons[cells.indexOf(active)];if(button)controllerFocus(button,true)
}
function tcGestures(head){
 document.addEventListener('pointerdown',tcStopGlide,true);
 $('#grid').addEventListener('wheel',tcStopGlide,{passive:true});
 let drag,ignore=0;
 head.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,t:e.timeStamp,id:e.pointerId};ignore=0
 });
 const faces=()=>[$('#tacoma-heading'),$('#tacoma-next'),$('#grid'),$('#tacoma-art')];
 head.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x;
  if(!drag.active&&Math.abs(dx)<8)return;
  if(!drag.active){tcClearFlight();drag.active=true;head.setPointerCapture(drag.id)}
  if(tcMotion())faces().forEach((n,i)=>n.style.translate=dx*(i<2?.62:.22)+'px 0')
 });
 function end(e,cancel=false){
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;if(!d.active)return;
  const dx=e.clientX-d.x,speed=Math.abs(dx)/Math.max(40,e.timeStamp-d.t);
  const commit=!cancel&&(Math.abs(dx)>innerWidth*.15||Math.abs(dx)>24&&speed>.48);
  ignore=performance.now()+350;
  for(const n of faces()){
   const translate=n.style.translate;n.style.translate='';
   if(!commit&&translate&&tcMotion())n.animate([{translate},{translate:'0 0'}],{duration:130,easing:'ease-out'})
  }
  if(commit&&presentation==='tacoma'&&!topDialog()){effect('page');tacomaPageTo(tacomaPage-Math.sign(dx),true)}
 }
 head.addEventListener('pointerup',e=>end(e));head.addEventListener('pointercancel',e=>end(e,true));
 head.addEventListener('click',e=>{if(e.detail&&performance.now()<ignore)e.stopImmediatePropagation()},true);
 $('#grid').addEventListener('scroll',()=>{if(presentation==='tacoma')tcScroll()},{passive:true})
}

function tacomaPress(button){
 if(!button||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const face=button.querySelector('img,b,.tc-clip')||button;
 face.getAnimations().filter(a=>a.id==='tacoma-press').forEach(a=>a.cancel());
 const animation=face.animate([{transform:'scale(.97)',opacity:.82},{transform:'scale(1)',opacity:1}],{duration:140,easing:'ease-out'});
 animation.id='tacoma-press';
}
function tacomaController(action){
 if(!games.length&&!query&&['genrePrev','genreNext'].includes(action))return true;
 if(action==='genrePrev'||action==='genreNext'){tacomaPageTo(tacomaPage+(action==='genreNext'?1:-1),true);return true;}
 if(action==='back'){effect('back');return tacomaBack()}
 if(action==='search'){tacomaHeader(true);}
 const active=document.activeElement;
 if(active===$('#search')){if(action==='down'||action==='activate'){active.blur();native?.hideKeyboard?.();tacomaFocus();return true;}return false;}
 if(action==='activate'&&active?.matches('button')&&!active.closest('#grid')){active.click();return true;}
 const row=$('#grid .presentation-selected');
 const delta={down:1,up:-1,left:-1,right:1,pageDown:6,pageUp:-6}[action];
 if(delta!==undefined){
  if(row){
   const next=tcClamp(Number(row.dataset.index)+delta,tcView.items.length-1);
   if(next!==tcView.index){
    tacomaSelect(next,true);
    const node=tcView.nodes.get(next);node.focus({preventScroll:true});
    tacomaReveal(node,true);queueCarouselSave()
   }
  }else tacomaFocus();
  return true
 }
 if(action==='activate'){if(!window.interactionFeedback?.enabled())tacomaPress(row);(row||$('#grid .tc-start-action')||$('#grid .show-all-matches'))?.click();return true;}
 if(['edit','favorite'].includes(action)){const game=!tacomaDirectory()&&filtered.find(g=>g.id===presentationId);if(game){if(action==='edit')editGame(game);else toggleFavorite(game.id);}return true;}
 return false;
}
function tacomaHeader(open){
 document.body.classList.toggle('tc-header-open',open);
 const button=$('#tc-header-toggle');
 button.setAttribute('aria-expanded',String(open));
 button.setAttribute('aria-label',open?'Hide library controls':'Show library controls');
}
function initTacoma(){
 const bar=$('.topbar'),toggle=el('button','','···');
 toggle.id='tc-header-toggle';toggle.title='Library controls';bar.append(toggle);
 toggle.onclick=()=>tacomaHeader(toggle.getAttribute('aria-expanded')!=='true');
 tacomaHeader(false);
 for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
  if(document.body.classList.contains('tc-header-open')&&!bar.contains(e.target))tacomaHeader(false);
 });
 const main=$('#main'),head=el('div','tc-part tc-heading'),heading=el('h1'),next=el('button');heading.id='tacoma-heading';next.id='tacoma-next';next.onclick=()=>tacomaPageTo(tacomaPage+1,true);head.append(heading,next);
 const art=el('div','tc-part'),caption=el('button','tc-part'),hints=el('nav','tc-part');art.id='tacoma-art';caption.id='tacoma-caption';hints.id='tacoma-hints';
 for(const [key,label,act] of [['A','Open','activate'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search'],['LB','Previous page','genrePrev'],['RB','Next page','genreNext']]){
  const b=el('button','tc-hint');b.append(el('b','',key),el('span','',label));b.onclick=()=>{if(act==='activate')($('#grid .presentation-selected')||$('#grid .tc-start-action')||$('#grid .show-all-matches'))?.click();else controller(act);};hints.append(b);
 }
 main.append(head,art,caption,hints);caption.onclick=tcJump;tcGestures(head);
 new ResizeObserver(()=>{if(presentation==='tacoma'&&tcView){
  tcMeasure(tcView);tacomaReveal(tcView.nodes.get(tcView.index));tacomaMarquee();tcReadHeading()
 }}).observe($('#grid'));
 document.fonts.addEventListener('loadingdone',()=>{if(presentation==='tacoma'){tacomaMarquee();tcReadHeading()}});
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(presentation==='tacoma')tcReadHeading()});
}
function tcReadHeading(){
 const head=$('#tacoma-heading');
 if(!tacomaInside)return;
 if(!head.firstElementChild&&(!tcMotion()||head.scrollWidth<=head.clientWidth+1))return;
 const label=head.firstElementChild||el('span','tc-label',head.textContent);
 if(!label.parentElement)head.replaceChildren(label);
 tcPan(label,head,8000)
}
function tacomaMarquee(){
 const label=$('#grid .presentation-selected .tc-label');
 if(!label)return;
 tcPan(label,label.parentElement)
}
function tcPan(label,clip,rest=0){
 const overflow=label.offsetWidth-clip.clientWidth;
 label.getAnimations().forEach(animation=>animation.cancel());
 if(overflow<=1||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const travel=Math.min(8000,overflow/42*1000),roundTrip=travel*2+1200,total=roundTrip+rest;
 const start='translateX(0)',end='translateX(-'+overflow+'px)';
 const frames=[{transform:start,offset:0},{transform:end,offset:travel/total},
  {transform:end,offset:(travel+1200)/total},{transform:start,offset:roundTrip/total}];
 if(rest)frames.push({transform:start,offset:1});
 label.animate(frames,{delay:1600,duration:total,iterations:rest?Infinity:1});
}


