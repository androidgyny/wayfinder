// The carousel moves covers with transforms; browser scrolling must not move its stage.
function resetPresentationScroll(){
 if(presentation==='tokyo'||presentation==='flagstaff'||presentation==='osaka'||presentation==='monterey')return;
 if(presentation==='taipei'||presentation==='portland'||presentation==='sendai')return;
 if(presentation==='rochester'||presentation==='florence'||presentation==='bend'||presentation==='cannes'){for(const node of [$('#grid'),$('#main'),$('.shell'),document.body,document.scrollingElement])if(node){node.scrollLeft=0;node.scrollTop=0;}window.scrollTo(0,0);return;}
 if(presentation==='rochester'||presentation==='florence'||presentation==='bend'||presentation==='manhattan'||isShowcase()||presentation==='ithaca'||presentation==='tacoma'||presentation==='hongkong'||presentation==='sedona'||presentation==='brussels'||presentation==='bath'||presentation==='dashboard'||presentation==='library'||presentation==='seattle'||presentation==='vienna'||presentation==='prague'||presentation==='copenhagen'||presentation==='oxford'||presentation==='berlin'||presentation==='ulm'||presentation==='cambridge'||presentation==='abbotsford'||presentation==='paloalto'||presentation==='redmond'||presentation==='sanfrancisco'||presentation==='atlantis')return;
 for(const node of [$('#grid'),$('#main'),$('.shell'),document.scrollingElement]){if(node){node.scrollLeft=0;node.scrollTop=0}}
}
function presentationPageSize(){if(presentation==='cupertino'&&filtered.length<=50)return 5;if(presentation==='kyoto')return Math.max(1,Math.floor(kyotoSpan+.01)+1);return Math.max(12,Math.ceil(filtered.length/10))}
// The Kyoto cursor can cross visible tiles before the shelf has to move.
let kyotoFirst=0,kyotoSpan=3;
function kyotoClampFirst(first){
 return Math.max(0,Math.min(first,filtered.length-1-kyotoSpan));
}
function revealKyoto(index){
 kyotoFirst=kyotoClampFirst(Math.max(index-kyotoSpan,Math.min(index,kyotoFirst)));
 $('#grid').style.setProperty('--kyoto-slot',index-kyotoFirst);
}
function sizePresentation(){if(presentation==='tokyo'){tokyoSize();return;}if(presentation==='sendai'||presentation==='portland'||presentation==='taipei')return;
 if(presentation==='rochester')sizeRochester();if(presentation==='florence')sizeFlorence();
 if(presentation==='bend')sizeBend();
 if(presentation==='cannes'){sizeCannes();return;}
 if(presentation==='manhattan')sizeManhattanCover();
 if(isShowcase())sizeShowcaseCover();
 if(presentation==='hongkong')sizeHongKong();if(presentation==='sedona')sizeSedonaCover();if(presentation==='brussels')sizeBrusselsCover();if(presentation==='bath')sizeBathCover();
 if(presentation==='atlantis')sizeAtlantisCover();if(presentation==='sanfrancisco')sizeSanfranciscoCover();if(presentation==='redmond')sizeRedmondCover();if(presentation==='paloalto')sizePaloaltoCover();
 if(presentation==='monterey'||presentation==='osaka'||presentation==='flagstaff')return;
 if(['oxford'].includes(presentation))sizeOxfordCover();
 if(presentation==='rochester'||presentation==='florence'||presentation==='bend'||presentation==='manhattan'||isShowcase()||presentation==='ithaca'||presentation==='tacoma'||presentation==='hongkong'||presentation==='sedona'||presentation==='brussels'||presentation==='bath'||presentation==='dashboard'||presentation==='library'||presentation==='seattle'||presentation==='vienna'||presentation==='prague'||presentation==='copenhagen'||presentation==='oxford'||presentation==='berlin'||presentation==='ulm'||presentation==='cambridge'||presentation==='abbotsford'||presentation==='paloalto'||presentation==='redmond'||presentation==='sanfrancisco'||presentation==='atlantis')return;
 const height=$('#grid').clientHeight;
 const clearance=presentation==='venice'?(innerHeight<=430?46:60):presentation==='cupertino'?84:34;
 let width=Math.max(32,Math.floor(Math.min(innerWidth*(presentation==='venice'?.23:.38),(height-clearance)/1.5)));
 if(presentation==='cupertino'&&!document.body.classList.contains('input-compact'))width=flowSize(height);
 if(presentation==='kyoto'){
  const grid=$('#grid');
  const slots={large:4,classic:5,compact:7}[kyotoOptions.density];
  const available=Math.floor((grid.clientWidth*.92-22*(slots-1))/slots);
  width=Math.max(32,Math.min(available,Math.floor((height-24)/1.5)));
  kyotoSpan=Math.max(0,(grid.clientWidth*.92-width)/(width+22));
  revealKyoto(Math.max(0,filtered.findIndex(g=>g.id===presentationId)));
 }
 if($('#grid').style.getPropertyValue('--tile')!==width+'px')$('#grid').style.setProperty('--tile',width+'px');
 if(presentation==='cupertino')for(const b of $('#grid').querySelectorAll('.game'))b.style.setProperty('--flow-transform',flowTransform(Number(b.style.getPropertyValue('--offset')),width));
}
// Keep the native scroll range while mounting only nearby rows. A controller
// jump can target a distant row before the scroller catches up, so retain it
// independently of the visible range. Never move a focused DOM node.
// A fling produces several scroll events within each row. Absolute grids
// only need to reconcile when the row range, geometry or selection changes.
const gridWindows=new WeakMap();
function gridWindowChanged(track,...bounds){
 const old=gridWindows.get(track);
 if(old&&old.list===filtered&&old.id===presentationId&&bounds.every((v,i)=>v===old.bounds[i]))return false;
 gridWindows.set(track,{list:filtered,id:presentationId,bounds});
 return true
}
function windowGameRows(list,items,pitch,gap,create,horizontal=false){
 const rows=new Map(),spacers=[];
 let first=-1,last=-1,pinned=-1;
 function paint(top,height,selection,visible=true){
  const start=visible?Math.max(0,Math.floor(top/pitch)-4):0;
  const end=visible?Math.min(items.length,Math.ceil((top+height)/pitch)+4):0;
  const extra=selection>=start&&selection<end?-1:selection;
  if(first===start&&last===end&&pinned===extra)return;
  first=start;last=end;pinned=extra;
  const indexes=[];
  if(extra>=0&&extra<start)indexes.push(extra);
  for(let i=start;i<end;i++)indexes.push(i);
  if(extra>=end)indexes.push(extra);
  for(const [i,row] of rows)if((i<start||i>=end)&&i!==extra){row.remove();rows.delete(i);}
  // Balance missing rows against the flex gaps in Prague.
  for(const spacer of spacers)spacer.remove();
  let cursor=list.firstElementChild,previous=-1,used=0;
  function place(node){
   if(node===cursor)cursor=cursor.nextElementSibling;
   else list.insertBefore(node,cursor);
  }
  for(const i of [...indexes,items.length]){
   const skipped=i-previous-1;
   if(skipped){
    let spacer=spacers[used++];
    if(!spacer){
     spacer=el('div','row-spacer');spacer.setAttribute('aria-hidden','true');
     spacer.style.flex='none';spacers.push(spacer);
    }
    spacer.style[horizontal?'width':'height']=(skipped*pitch-gap)+'px';
    place(spacer);
   }
   if(i===items.length)break;
   let row=rows.get(i);
   if(!row){
    row=create(items[i],i);rows.set(i,row);
    row.setAttribute('aria-posinset',String(i+1));row.setAttribute('aria-setsize',String(items.length));
   }
   place(row);previous=i;
  }
  while(used<spacers.length)spacers.pop().remove();
  // Removing the focused row can force layout before the replacement spacers
  // are in place. Preserve the requested viewport if the browser clamped it.
  const axis=horizontal?'scrollLeft':'scrollTop';
  if(visible&&end===items.length&&top>0&&list[axis]<top-1)list[axis]=top;
 }
 function resize(step,spacing){
  if(pitch===step&&gap===spacing)return;
  pitch=step;gap=spacing;first=-1;
 }
 return {paint,rows,resize};
}

// Single, uniform lists can use the same pinned selection as Oxford. Measure
// real CSS sizes so compact spacing and fractional row heights stay accurate.
function gameStrip(list,items,create,horizontal=false,initial=null){
 const positions=new Map(items.map((g,i)=>[g.id,i]));
 const viewport=windowGameRows(list,items,1,0,create,horizontal);
 const axis=horizontal?'scrollLeft':'scrollTop';
 let step=0,extent=0;
 function paint(index=positions.get(presentationId)??-1){
  const offset=horizontal?list.scrollLeft:list.scrollTop;
  const length=horizontal?list.clientWidth:list.clientHeight;
  viewport.paint(offset,length,index);
  return viewport.rows.get(index);
 }
 function measure(){
  const sample=list.querySelector('.game');
  if(!sample)return;
  const gap=horizontal?parseFloat(getComputedStyle(list).columnGap)||0:0;
  const size=parseFloat(getComputedStyle(sample)[horizontal?'width':'height']);
  if(!size)return;
  const length=horizontal?list.clientWidth:list.clientHeight;
  if(step===size+gap&&length===extent)return;
  const anchor=step?list[axis]/step:0;
  const resizing=step>0;
  step=size+gap;extent=length;
  viewport.resize(step,gap);
  if(!viewport.rows.size)sample.remove();
  const pinned=paint();
  if(resizing){
   list[axis]=anchor*step;
   if(pinned?.contains(document.activeElement))
    pinned.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
   paint();
  }
 }
 const onScroll=()=>paint();
 list.addEventListener('scroll',onScroll,{passive:true});
 const observer=new ResizeObserver(measure);
 observer.observe(list);
 function disconnect(){
  list.removeEventListener('scroll',onScroll);
  observer.disconnect();
 }
 // A shelf that already knows its geometry can mount the actual destination
 // without inserting a throwaway first card or forcing a layout to size it.
 if(initial){
  const {size,gap,slots,pad,index}=initial;
  step=size+gap;extent=Math.round(step*slots-gap+pad*2);
  const first=Math.max(0,Math.min(index-(slots>=3?1:0),items.length-slots));
  viewport.resize(step,gap);
  viewport.paint(first*step,extent,index)
 }else measure();
 return {paint,positions,disconnect,measure};
}
let activeStrip=null;
function releaseGameStrip(){
 activeStrip?.disconnect();
 activeStrip=null;
}

// Bound speculative work to a few nearby choices. Never change the
// visible image from a decode callback after selection has moved on.
let illustrationCache=new Map(),illustrationTimer=0,illustrationList=null;
// A held bumper can outpace local image reads. Prime just the likely
// next viewport after the visible row has requested its own artwork.
// Cap speculative art independently of library size. The second batch keeps
// the just-used images alive through rebinds and quick direction changes.
const upcomingLimits={bend:28,berlin:28,library:28,dashboard:24,kyoto:9,taipei:21,redmond:4,sanfrancisco:4,cambridge:4,tokyo:11,venice:4,vienna:32,seattle:16};
let upcomingFrame=0,upcomingImages=[],priorImages=[];
function clearUpcoming(){
 cancelAnimationFrame(upcomingFrame);upcomingImages=[];priorImages=[]
}
function prepareUpcoming(delta){
 const mode=presentation,limit=upcomingLimits[mode];
 if(!limit&&mode!=='florence')return;
 cancelAnimationFrame(upcomingFrame);
 const prepare=()=>{
  if(presentation!==mode||query||document.hidden||topDialog())return;
  const urls=new Set();
  let expandedArt=0;
  const add=(items,start,count,small=false)=>{
   for(const g of items.slice(Math.max(0,start),Math.max(0,start)+count)){
    if(g.image)urls.add(small?listArtwork(g.image):g.image)
   }
  };
  if(mode==='seattle'){
   for(const src of rain.adjacentTabArt(delta))urls.add(src)
  }else if(mode==='vienna'){
   const i=viennaShelves.indexOf(viennaCurrent()),s=viennaShelves[i+delta];
   if(!s)return;
   const slots=viennaSize.slots||5;
   add(s.items,Math.min(s.index-(slots>=3?1:0),s.items.length-slots),slots);
   // Request the expanded row first, then decode the small edge thumbnails.
   expandedArt=urls.size;
   // The outgoing row becomes thumbnails. One more enters at the far edge.
   for(const row of [viennaShelves[i],viennaShelves[i+2*delta]]){
    const n=viennaSize.count;
    if(row&&n)add(row.items,Math.min(row.index-Math.floor(n*.3),row.items.length-n),n,true)
   }
  }else{
   const {list,active}=librarySections(),s=list[(active+delta+list.length)%list.length];
   if(!s||s.home||mode==='taipei'&&!taipeiShelf)return;
   const name=s.genre,recent=s.recent||s.key==='recent',never=s.key==='never';
   const shelf=recent||never?(mode==='library'?{history:s.key}:{recent:true}):s.favorite?'favorites':['all','favorites'].includes(name)?{genre:name}:name||'all';
   const position=categoryPlaces[JSON.stringify([mode,shelf,''])];
   const id=mode==='taipei'?taipeiPlaces.get(s.key):position?.id;
   const order=mode==='library'?alexandria.sectionSort(s.key):recent?'recent':sort;
   const items=orderGames(games.filter(g=>recent?g.lastPlayed>0:never?!(g.lastPlayed>0):s.favorite?g.favorite:!name||g.genre===name),order);
   const index=id?Math.max(0,items.findIndex(g=>g.id===id)):0;
   // Fixed shelves start on a page boundary. A grid with continuous
   // scrolling can also show rows above the remembered selection.
   let count=limit,start=index-3;
   if(mode==='florence'||mode==='bend'){
    count=mode==='bend'?bendColumns*bendRows:florenceColumns*florenceRows;
    start=Math.floor(index/count)*count
   }
   if(mode==='berlin'){
    start=Math.max(0,Math.floor(index/berlinColumns)-1)*berlinColumns;
    count=berlinColumns*4
   }
   if(mode==='kyoto')start=Math.floor(Math.max(0,Math.min(index,Math.max(index-kyotoSpan,kyotoFirst))))-1;
   if(mode==='tokyo')start=index-2;
   if(mode==='taipei'){
    const {columns}=taipeiGridMetrics();
    start=Math.max(0,Math.floor(index/columns)-1)*columns;
    count=columns*3
   }
   if(mode==='library'||mode==='dashboard'){
    const columns=mode==='library'?alexandria.cols():dashboard.columns||7;
    count=Math.min(28,columns*4);
    start=Math.max(0,Math.floor(index/columns)-2)*columns
   }
   if(limit&&mode!=='bend'&&mode!=='berlin')start=Math.max(0,Math.min(start,items.length-count));
   add(items,start,Math.min(count,28))
  }
  const sources=[...urls].slice(0,32);
  const held=new Map([...upcomingImages,...priorImages].map(im=>[im.getAttribute('src'),im]));
  priorImages=limit?upcomingImages:[];
  upcomingImages=sources.map((src,index)=>{
   if(held.has(src))return held.get(src);
   const img=new Image();img.fetchPriority=index<expandedArt?'auto':'low';img.decoding='async';img.src=src;
   if(mode==='dashboard'||mode==='cambridge'||mode==='vienna')img.decode?.().catch(()=>{});
   return img
  })
 };
 // On multi-row grids that already take most of a frame to bind, yield
 // to the current paint. Other layouts can request the next shelf now.
 if(!limit||['kyoto','library','taipei','tokyo','berlin','bend'].includes(mode))upcomingFrame=requestAnimationFrame(prepare);else prepare()
}
let adjacentArt=[],illustrationSection='';
function nextIllustrations(){
 const {list,active:at}=librarySections(),n=list.length;
 return [-1,1].flatMap(dir=>{
  const {genre:name,favorite,key:section}=list[(at+dir+n)%n];
  if(section==='recent')return [];
  const key=favorite?'favorites':['all','favorites'].includes(name)?{genre:name}:name||'all';
  const place=presentation==='ulm'?{id:ulmPositions[section]}:categoryPlaces[JSON.stringify([presentation,key,''])];
  const items=games.filter(g=>favorite?g.favorite:!name||g.genre===name);
  const g=(place&&items.find(g=>g.id===place.id))||orderGames(items,sort)[0];
  if(!g?.image)return [];
  const im=new Image();im.fetchPriority='low';im.src=g.image;im.decode?.().catch(()=>{});return [im]
 })
}
function clearIllustrations(){
 adjacentArt=[];illustrationSection='';
 clearTimeout(illustrationTimer);illustrationList=null;illustrationCache.clear()
}
function prepareIllustrations(items,index,pageSize){
 if(!items.length||query){clearIllustrations();return}
 const section=presentation+':'+(presentation==='ulm'?ulmSection:sectionIndex());
 if(illustrationSection!==section&&!document.hidden&&!topDialog()){
  illustrationSection=section;adjacentArt=nextIllustrations()
 }
 clearTimeout(illustrationTimer);
 const prime=()=>{
  if(document.hidden||topDialog())return;
  const offsets=pageSize?[1,-1,2,-2,pageSize,-pageSize]:[1,-1,2,-2];
  const next=new Map();
  for(const offset of offsets){
   const src=items[index+offset]?.image;
   if(!src||next.has(src))continue;
   let image=illustrationCache.get(src);
   if(!image){image=new Image();image.decoding='async';image.fetchPriority='low';image.src=src;image.decode?.().catch(()=>{})}
   next.set(src,image)
  }
  illustrationCache=next
 };
 if(illustrationList===items)prime();
 else{illustrationList=items;illustrationTimer=setTimeout(prime,100)}
}
// Hold just the two adjoining pages. Delay speculative decoding on a
// category change so a held bumper prioritizes the pictures on screen.
let pageNeighbors=[],pageNeighborTimer,neighborList=null,neighborStart=-1,neighborCount=0;
function clearPageNeighbors(){
 clearTimeout(pageNeighborTimer);
 pageNeighbors=[];neighborList=null;neighborStart=-1;neighborCount=0;
}
function preparePageNeighbors(items,start,count){
 if(items.length<=count){clearPageNeighbors();return}
 const same=items===neighborList;
 if(same&&start===neighborStart&&count===neighborCount)return;
 clearTimeout(pageNeighborTimer);
 neighborList=items;neighborStart=start;neighborCount=count;
 const nearby=items.slice(Math.max(0,start-count),start).concat(items.slice(start+count,start+2*count));
 const stage=()=>{
  pageNeighbors=nearby.filter(g=>g.image).map(g=>{
   const im=new Image();im.decoding='async';im.fetchPriority='low';im.src=g.image;
   im.decode?.().catch(()=>{});return im
  })
 };
 if(same)stage();else{pageNeighbors=[];pageNeighborTimer=setTimeout(stage,85)}
}
function setPresentation(value){
 clearPageNeighbors();clearCinemaPrep();clearIllustrations();clearPrintRun();clearUpcoming();
 if(value!=='ulm'&&presentation==='ulm')ulmLeave();
 if(value!=='library'&&presentation==='library')alexandria.leave();
 window.cancelButtonPresses?.();
 rememberCategoryPlace();renderedCategoryKey=null;
 finishCopenhagenDrag(true);stopCarouselMotion();
 // Page-local filters must be cleared before the destination chooses its
 // opening shelf. Otherwise Mixtape's Favorites page forces Raincheck into Browse.
 if(value!==presentation&&['portland','taipei','ithaca','tacoma'].includes(presentation)){genre='';favoritesOnly=false;}
 const previousSection=presentation==='hongkong'&&hongkongRecent?'recent':presentation==='cambridge'?cambridgeSection:presentation==='ulm'&&ulmLevel==='games'?ulmSection:favoritesOnly?'favorites':genre?'genre:'+genre:'all';
 if(value==='hongkong'&&presentation!=='hongkong')hongkongRecent=previousSection==='recent';
 if(value==='cambridge'&&presentation!=='cambridge')cambridgeSection=previousSection;
 if(value==='ulm'&&presentation!=='ulm'){ulmSection=previousSection;ulmCategoryKey=previousSection;ulmLevel=query||previousSection!=='all'?'games':'categories';ulmSearchOpen=!!query;}
 if(value==='vienna'||value==='prague'||value==='copenhagen'){genre='';favoritesOnly=false;}
 if(value==='seattle'&&presentation!=='seattle')seattleBrowse=!!(query||genre||favoritesOnly);
 const next=['tokyo','taipei','portland','rochester','florence','bend','cannes','sendai','ithaca','tacoma','hongkong','sedona','milan','bellevue','manhattan','brussels','flagstaff','osaka','monterey','bath','dashboard','kyoto','cupertino','seattle','vienna','prague','copenhagen','oxford','berlin','ulm','venice','cambridge','abbotsford','paloalto','redmond','sanfrancisco','atlantis'].includes(value)?value:'library';
 // Reuse cards only within a layout; shelf containers belong to Seattle.
 if(next!==presentation){
  if(presentation==='monterey')monterey.leave();if(presentation==='osaka')osaka.leave();if(presentation==='flagstaff')flagstaff.leave();
  desktopRecent=false;stackLeave();redmondBrowser.leave();atlantisBrowser.leave();
  leaveFlowIndex();resetNotebookPage();
  releaseGameStrip();
  cancelPageTrigger();cancelSendaiEdit();cancelSendaiBumper();
  if(presentation==='seattle')rain.leave();if(presentation==='tokyo')tokyoLeave();
  if(presentation==='copenhagen'){finishCopenhagenDeal();copenhagenReturn();cph.moving=null;}
  if(presentation==='sendai')sendaiRecent=false;
  if(presentation==='kyoto')kyotoRecent=false;
  if(presentation==='oxford'){oxfordWindow=null;oxfordItems=null;$('#grid').removeEventListener('scroll',paintOxfordRows);window.removeEventListener('resize',paintOxfordRows);}
  if(presentation==='vienna')viennaLeave();
  if(presentation==='prague')pragueLeave();
  ithacaStop();if(presentation==='tacoma')tcLeave();if(presentation==='hongkong'){hongkongRows.clear();hongkongKey='';}$('#grid').replaceChildren();}
 if(next!=='rochester')rochesterProject=false;
 presentation=next;
 document.body.dataset.presentation=presentation;$('#presentation').value=presentation;
 refreshLayoutControls();updateInterfaceContrast();updateBackgroundPalette();syncCustomBackground();syncSystemBarColor();if(presentation!=='hongkong')$('#hongkong-cover').removeAttribute('src');if(presentation!=='sedona')$('#sedona-cover').removeAttribute('src');if(presentation!=='bath')$('#bath-cover').removeAttribute('src');if(presentation!=='ulm'){$('#ulm-cover').removeAttribute('src');}if(presentation!=='cambridge')$('#cambridge-cover').removeAttribute('src');if(presentation!=='paloalto')$('#paloalto-cover').removeAttribute('src');if(presentation!=='redmond')$('#redmond-cover').removeAttribute('src');if(presentation!=='sanfrancisco')$('#sanfrancisco-cover').removeAttribute('src');if(presentation!=='atlantis')$('#atlantis-cover').removeAttribute('src');
 if(!isShowcase())$('#showcase-cover').removeAttribute('src');closeMenu();window.scrollTo(0,0);sizePresentation();update();refreshCupertinoControls();refreshOxfordControls();persist();
}
function galleryFocus(){controllerFocus($('#grid .presentation-selected')||$('#grid .show-all-matches'),true);}
function galleryBack(){
 if(document.activeElement===$('#search')){native?.hideKeyboard?.();$('#search').blur();}
 if(query){query='';$('#search').value='';update();galleryFocus();persist();return true;}
 return false;
}
function selectPresentation(id){stopCarouselMotion();presentationId=id;renderPresentation();controllerFocus($('#grid .presentation-selected'));persist()}
function movePresentation(delta,focus=false){
 stopCarouselMotion();
 if(!filtered.length)return;
 let index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 index=Math.max(0,Math.min(filtered.length-1,index+delta));
 presentationId=filtered[index].id;
 const flowStep=focus&&presentation==='cupertino';
 // Move focus while the shelf still has clean geometry. Focusing after
 // repositioning every cover forces a synchronous WebView layout.
 const target=flowStep&&$('#grid .game[data-carousel-index="'+index+'"]');
 const mounted=target&&target.dataset.id===presentationId;
 if(mounted){
  controllerFocus(target);
  const previous=$('#grid .presentation-selected');
  if(previous&&previous!==target)previous.tabIndex=-1;
  if(target.tabIndex!==0)target.tabIndex=0;
 }
 renderPresentation(flowStep);
 if(focus&&(!mounted||document.activeElement!==target))controllerFocus($('#grid .presentation-selected'));
 queueCarouselSave();
}
function renderPresentation(flowStep=false){if(presentation==='tokyo'){renderTokyo();return;}if(presentation==='sendai'){renderSendai();return;}if(presentation==="taipei"){renderTaipei();return;}if(presentation==='portland'){renderPortland();return;}if(presentation==='cannes'){renderCannes();return;}if(presentation==='rochester'){renderRochester();return;}if(presentation==='florence'){renderFlorence();return;}if(presentation==='bend'){renderBend();return;}if(presentation==='manhattan'){renderManhattan();return;}if(presentation==='ithaca'){renderIthaca();return;}if(presentation==='tacoma'){renderTacoma();return;}if(presentation==='hongkong'){renderHongKong();return;}if(presentation==='sedona'){renderSedona();return;}if(isShowcase()){renderShowcase();return;}if(presentation==='monterey'){monterey.paint();return;}if(presentation==='osaka'){osaka.render();return;}if(presentation==='flagstaff'){flagstaff.render();return;}if(presentation==='brussels'){renderBrussels();return;}if(presentation==='bath'){renderBath();return;}if(presentation==='dashboard'){renderDashboard();return;}if(presentation==='atlantis'){renderAtlantis();return;}if(presentation==='sanfrancisco'){renderSanfrancisco();return;}if(presentation==='redmond'){renderRedmond();return;}if(presentation==='paloalto'){renderPaloalto();return;}if(presentation==='abbotsford'){renderAbbotsford();return;}if(presentation==='cambridge'){renderCambridge();return;}if(presentation==='copenhagen'){renderCopenhagen();return;}if(presentation==='prague'){renderPrague();return;}if(presentation==='ulm'){renderUlm();return;}if(presentation==='berlin'){renderBerlin();return;}if(presentation==='oxford'){renderOxford();return;}if(presentation==='vienna'){renderVienna();return;}if(presentation==='seattle'){renderSeattle();return;}
 let index=filtered.findIndex(g=>g.id===presentationId);if(index<0)index=0;
 const current=filtered[index];presentationId=current?.id||null;
 // A controller step changes the selected game, not the category or filter.
 // Avoid rewriting search counts and forcing layout before controllerFocus.
 if(!flowStep){
 const options=presentation==='kyoto'?kyotoSections():sections(),gi=presentation==='kyoto'?kyotoIndex():sectionIndex();
 const categoryLabel=presentation==='kyoto'&&kyotoRecent?'Recent games':sectionLabel(),changed=$('#category-current').dataset.sectionLabel!==categoryLabel;
 $('#category-current').dataset.sectionLabel=categoryLabel;$('#category-current').textContent=categoryLabel;
 if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#category-current').animate([{opacity:.2,transform:'translateX(25px)'},{opacity:1,transform:'translateX(0)'}],{duration:200});
 $('#category-before').textContent=options[(gi-1+options.length)%options.length].label;
 $('#category-after').textContent=options[(gi+1)%options.length].label;
 }
 $('#presentation-title').textContent=current?.title||(favoritesOnly&&!query?'No favorites yet':'No games found');setFavoriteButton($('#presentation-favorite'),current);
 const preview=$('#catalogue-art');preview.hidden=!current;
 preview.alt=current?current.title+' cover':'';
 $('#presentation-prev').textContent='‹';$('#presentation-next').textContent='›';

 if(!flowStep)$('#presentation-position').textContent=current?(presentation==='venice'?`${current.genre} · ${featuredHistory(current)}`:`${index+1} / ${filtered.length.toLocaleString()} · ${current.genre}`):(favoritesOnly&&!query?'Choose a game and press its star or press Select.':'Try another search or category');
 $('#presentation-seek').max=Math.max(1,filtered.length);$('#presentation-seek').value=index+1;$('#presentation-seek').disabled=!current;$('#presentation-seek-position').textContent=current?`${index+1} / ${filtered.length}`:'0 / 0';$('#presentation-first').disabled=!current||index===0;$('#presentation-last').disabled=!current||index===filtered.length-1;
 $('#presentation-play').disabled=!current;$('#presentation-edit').disabled=!current;for(const b of document.querySelectorAll('#kyoto-dock [data-game-action]'))b.disabled=!current;
 const existing=new Map([...document.querySelectorAll('#grid .game')].map(b=>[b.dataset.id,b]));
 const keep=new Set();
 if(presentation==='kyoto')revealKyoto(index);
 const radius=presentation==='kyoto'?Math.ceil(kyotoSpan)+2:presentation==='venice'?3:presentation==='cupertino'?flowRadius:5;
 for(let i=Math.max(0,index-radius);i<=Math.min(filtered.length-1,index+radius);i++){
  const b=existing.get(filtered[i].id)||card(filtered[i]),offset=i-index;syncGameCard(b,filtered[i]);
  b.classList.toggle('presentation-selected',offset===0);if(!flowStep||offset!==0||b!==document.activeElement)b.classList.remove('controller-selected');
  b.style.setProperty('--offset',offset);
  b.style.setProperty('--distance',Math.abs(offset));b.style.setProperty('--side',Math.sign(offset));
  b.style.zIndex=String(10-Math.abs(offset));if(b.tabIndex!==(offset===0?0:-1))b.tabIndex=offset===0?0:-1;
  b.querySelector('img').loading='eager';keep.add(b);b.dataset.carouselIndex=i;if(b.parentElement!==$('#grid'))$('#grid').append(b);
 }
 for(const b of existing.values())if(!keep.has(b))b.remove();if(presentation!=='cupertino')resetPresentationScroll();$('#load').hidden=true;$('#empty').hidden=true;
 $('#presentation-prev').disabled=!current||index===0;$('#presentation-next').disabled=!current||index===filtered.length-1;if(!flowStep)syncSearchFeedback();
 if(presentation==='kyoto')kyotoCaption(current,index);
 if(presentation==='cupertino'){renderFlow(current,index);if(!flowStep)resetPresentationScroll()}
}
function initPresentation(){initFeaturedShelves();initShelfScroll();initTaipei();initPortland();
 initRochester();initCannes();initSendai();initTokyo();rain.init();initFlorence();initBend();initIthaca();initTacoma();initHongKong();initSedona();initShowcase();initBrussels();flagstaff.init();osaka.init();monterey.init();initBath();initManhattan();initDashboard();initAtlantis();initSanfrancisco();initRedmond();initPaloalto();initAbbotsford();initBerlin();initUlm();initCopenhagen();initCambridge();initKyotoDock();
 groupBackdropChoices();
 $('#presentation').onchange=e=>{setPresentation(e.target.value);effect('select')};
 $('#category-before').onclick=()=>controller('genrePrev');$('#category-after').onclick=()=>controller('genreNext');$('#category-current').onclick=()=>presentation==='kyoto'?sendaiOverview():controller('genreNext');
 $('#presentation-prev').onclick=()=>movePresentation(-1,true);$('#presentation-next').onclick=()=>movePresentation(1,true);
 $('#presentation-play').onclick=()=>{if(presentationId)play(presentationId,$('#grid .presentation-selected'))};
 $('#presentation-edit').onclick=()=>{const g=filtered.find(g=>g.id===presentationId);if(g)editGame(g)};
 $('#presentation-seek').oninput=e=>{const index=Number(e.target.value)-1;if(filtered[index]){presentationId=filtered[index].id;renderPresentation();persist()}};
 $('#presentation-first').onclick=()=>movePresentation(-filtered.length,true);
 $('#presentation-last').onclick=()=>movePresentation(filtered.length,true);
 function swipeCategories(surface){
  let start=null,ignoreUntil=0;
  surface.addEventListener('pointerdown',e=>{if(presentation!=='library'&&presentation!=='seattle'&&(e.pointerType==='touch'||!e.pointerType))start={x:e.clientX,y:e.clientY};});
  surface.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){ignoreUntil=performance.now()+450;controller(dx<0?'genreNext':'genrePrev');}});
  surface.addEventListener('pointercancel',()=>start=null);
  surface.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<ignoreUntil){e.stopImmediatePropagation();e.preventDefault();}},true);
 }
 initCarouselMotion();swipeCategories($('#category-strip'));
 new ResizeObserver(sizeOxfordCover).observe($('#catalogue-preview'));
 new ResizeObserver(sizePresentation).observe($('#grid'));
 window.addEventListener('resize',sizePresentation);
}

let carouselMotion=null,carouselFrame=0,carouselSaveTimer=0;
function queueCarouselSave(){clearTimeout(carouselSaveTimer);carouselSaveTimer=setTimeout(persist,180)}
function stopCarouselMotion(){cancelAnimationFrame(carouselFrame);carouselFrame=0;if(!carouselMotion)return;carouselMotion=null;for(const b of $('#grid').querySelectorAll('.game')){b.style.removeProperty('transform');b.style.removeProperty('opacity');b.style.removeProperty('visibility')}$('#grid').classList.remove('fluid-motion');if(['kyoto','cupertino','venice'].includes(presentation)){renderPresentation();if(!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea,select'))$('#grid .presentation-selected')?.focus({preventScroll:true});}}
function initCarouselMotion(){
 const grid=$('#grid');let drag=null,ignoreUntil=0;
 // Native image dragging cancels the captured pointer mid-swipe.
 const carouselActive=()=>['kyoto','cupertino','venice'].includes(presentation);
 grid.addEventListener('dragstart',e=>{if(carouselActive())e.preventDefault()});
 const clamp=n=>Math.max(0,Math.min(filtered.length-1,n));
 function paint(position){
  if(!carouselMotion)return;position=clamp(position);
  if(position!==carouselMotion.position)noteBrowseMotion(true);
  carouselMotion.position=position;
  const index=Math.round(position);presentationId=filtered[index].id;
  // Recycle only the small visible window. No header rebuilding, layout reads,
  // focus changes, or hidden full-size preview requests while the row is moving.
  if(carouselMotion.windowIndex!==index){
   const existing=new Map([...grid.querySelectorAll('.game')].map(b=>[Number(b.dataset.carouselIndex),b]));
   const radius=presentation==='kyoto'?Math.ceil(kyotoSpan)+3:presentation==='venice'?4:flowRadius;
   for(let i=Math.max(0,index-radius);i<=Math.min(filtered.length-1,index+radius);i++){
    if(!existing.has(i)){const b=card(filtered[i]);b.dataset.carouselIndex=i;b.tabIndex=-1;b.querySelector('img').loading='eager';grid.append(b);}
   }
   for(const [i,b] of existing)if(Math.abs(i-index)>radius)b.remove();carouselMotion.windowIndex=index;
   $('#presentation-title').textContent=filtered[index].title;
   if(presentation==='cupertino')flowCaption(filtered[index],index);
  }
  const tile=carouselMotion.tile;
  if(presentation==='kyoto')kyotoFirst=kyotoClampFirst(carouselMotion.first+position-carouselMotion.start);
  for(const b of grid.querySelectorAll('.game')){const offset=Number(b.dataset.carouselIndex)-position,distance=Math.abs(offset),side=Math.max(-1,Math.min(1,offset));
   b.style.transform=presentation==='venice'?veniceTransform(offset,tile):presentation==='cupertino'?flowTransform(offset,tile):`translate3d(${(Number(b.dataset.carouselIndex)-kyotoFirst)*(tile+22)}px,0,0)`;
   if(presentation==='kyoto'||presentation==='cupertino')b.classList.toggle('presentation-selected',Number(b.dataset.carouselIndex)===index);
   if(presentation==='venice'){b.style.visibility=distance>3.5?'hidden':'visible';b.classList.toggle('presentation-selected',Math.round(Number(b.dataset.carouselIndex))===index);}
   if(presentation==='cupertino')flowShade(b,distance);else b.style.opacity=String(document.body.dataset.coverBrightness==='even'?1:1-.35*Math.min(1,distance));b.style.zIndex=String(100-Math.round(distance*10));
  }
 }
 function settle(){if(!carouselMotion)return;const from=carouselMotion.position,to=Math.round(from),start=performance.now();
  const flow=presentation==='cupertino',duration=flow?70+Math.abs(to-from)*100:140;
  if(flow&&(Math.abs(to-from)<.005||matchMedia('(prefers-reduced-motion: reduce)').matches)){
   paint(to);stopCarouselMotion();queueCarouselSave();return
  }
  function step(now){if(!carouselMotion)return;const t=Math.min(1,Math.max(0,now-start)/duration);paint(from+(to-from)*(1-Math.pow(1-t,3)));if(t<1)carouselFrame=requestAnimationFrame(step);else{stopCarouselMotion();queueCarouselSave();}}carouselFrame=requestAnimationFrame(step);}
 function coast(velocity){let last=performance.now();function step(now){if(!carouselMotion)return;const dt=Math.min(40,now-last);last=now;const before=carouselMotion.position;paint(before+velocity*dt);velocity*=Math.exp(-dt/(presentation==='cupertino'?175:260));if(Math.abs(velocity)<.0003||carouselMotion.position===0||carouselMotion.position===filtered.length-1){settle();return}carouselFrame=requestAnimationFrame(step);}carouselFrame=requestAnimationFrame(step);}
 grid.addEventListener('pointerdown',e=>{if(!carouselActive()||!filtered.length||e.button>0)return;if(carouselMotion)ignoreUntil=performance.now()+500;const position=carouselMotion?.position??Math.max(0,filtered.findIndex(g=>g.id===presentationId));stopCarouselMotion();const tile=parseFloat(getComputedStyle(grid).getPropertyValue('--tile'));drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastTime:performance.now(),velocity:0,position,tile,pitch:presentation==='venice'?tile*.64:presentation==='cupertino'?tile*(cupertinoSpacing==='compact'?.46:.56):tile+22,moved:false};});
 grid.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved){if(Math.abs(dx)<7)return;if(Math.abs(dy)>Math.abs(dx)){drag=null;return;}drag.moved=true;carouselMotion={position:drag.position,tile:drag.tile,start:drag.position,first:kyotoFirst};grid.classList.add('fluid-motion');grid.setPointerCapture(e.pointerId);document.body.dataset.input='touch';}
  const now=performance.now(),dt=now-drag.lastTime;if(dt>0)drag.velocity=.55*drag.velocity+.45*(drag.lastX-e.clientX)/drag.pitch/dt;drag.lastX=e.clientX;drag.lastTime=now;drag.pending=drag.position-dx/drag.pitch;if(!carouselFrame)carouselFrame=requestAnimationFrame(()=>{carouselFrame=0;if(drag&&carouselMotion)paint(drag.pending)});e.preventDefault();
 });
 function end(e,cancel=false){if(!drag||drag.id!==e.pointerId)return;const d=drag;cancelAnimationFrame(carouselFrame);carouselFrame=0;if(d.moved&&d.pending!==undefined)paint(d.pending);drag=null;if(grid.hasPointerCapture(e.pointerId))grid.releasePointerCapture(e.pointerId);if(!d.moved)return;ignoreUntil=performance.now()+500;if(cancel||performance.now()-d.lastTime>110||matchMedia('(prefers-reduced-motion: reduce)').matches)settle();else coast(Math.max(-.05,Math.min(.05,d.velocity)));}
 grid.addEventListener('pointerup',e=>end(e));grid.addEventListener('pointercancel',e=>end(e,true));
 grid.addEventListener('click',e=>{if(e.detail!==0&&(performance.now()<ignoreUntil||carouselMotion)){e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('blur',()=>{drag=null;stopCarouselMotion();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){drag=null;stopCarouselMotion();}});
}

function syncGameCard(b,g){
 const image=b.querySelector('.cover img');if(!gameImageMatches(image,g))loadGameCover(image,g);
 const title=b.querySelector('.game-title'),category=b.querySelector('.game-genre');
 if(title.textContent!==g.title)title.textContent=g.title;if(category.textContent!==g.genre)category.textContent=g.genre;
 const edit=b.querySelector('.card-edit');if(edit.getAttribute('aria-label')!=='Options for '+g.title)edit.setAttribute('aria-label','Options for '+g.title);
 syncFavoriteCard(b,g);
}

// Flat fan: translation and a small in-plane tilt, shared by touch motion.
function veniceTransform(offset,tile){const d=Math.abs(offset);return `translate3d(${offset*tile*.64}px,${d*d*2}px,0) rotate(${offset*5}deg) scale(${1-Math.min(d,4)*.045})`;}

function sizeOxfordCover(){
 if(!['oxford'].includes(presentation))return;
 const panel=$('#catalogue-preview'),caption=panel.querySelector('p');
 const captionSpace=0;
 const width=Math.max(0,Math.floor(Math.min(panel.clientWidth,(panel.clientHeight-captionSpace)/1.5)));
 panel.style.setProperty('--catalogue-cover-width',width+'px');
}

// Touch actions mirror the controller hints without depending on the focused card.
function initKyotoDock(){
 const dock=el('nav','');dock.id='kyoto-dock';dock.setAttribute('aria-label','Game controls');
 for(const [letter,label,action] of [['A','Play','play'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search']]){
  const b=el('button','kyoto-command');b.type='button';b.setAttribute('aria-label',label);
  const badge=el('span','kyoto-button '+letter.toLowerCase(),letter);badge.setAttribute('aria-hidden','true');b.append(badge,el('span','',label));
  if(action==='play'||action==='edit')b.dataset.gameAction=action;
  b.onclick=()=>{if(action==='play')$('#presentation-play').click();else if(action==='edit')$('#presentation-edit').click();else controller(action);};dock.append(b);
 }
 $('#main').append(dock);
 initKyotoShelf();
}
