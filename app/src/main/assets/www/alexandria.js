// Launchbiz uses the shared library cards, selection history and native actions.
const alexandria=(()=>{
 const densities=['Standard','Large','Wall'];
 let extra='',density='Standard',pinned=false,returnTo=null,orders=new Map(),activeOrder='',activeSort='az';
 let pins=[],frame,scrollFrame,initialized=false,dragging=false;
 const here=()=>presentation==='library';
 const enabled=()=>here()&&!document.body.classList.contains('input-compact');
 const extraKey=()=>here()&&!genre&&!favoritesOnly?extra:'';
 const section=()=>extraKey()||(favoritesOnly?'favorites':genre?'genre:'+genre:'all');
 const pane=()=>pinned&&innerWidth>=1000&&innerHeight>=485;
 function railPins(on=true){
  const nav=$('#genres');
  if(!pins.length&&!nav.querySelector('.lb-pin'))return;
  const nodes=new Map([...nav.children].map(n=>[n.dataset.genre,n]));
  const first=on?pins.filter(name=>nodes.has(name)):[];
  const ordered=[...first,...genres.filter(name=>!first.includes(name))];
  for(let i=0;i<ordered.length;i++){
   const n=nodes.get(ordered[i]);if(!n)continue;
   n.classList.toggle('lb-pin',i<first.length);
   if(nav.children[i]!==n)nav.insertBefore(n,nav.children[i]||null)
  }
 }
 function pinAction(add,name){
  if(!name)return;
  const pinned=pins.includes(name);
  add(pinned?'Unpin category':'Pin category',()=>{
   if(!pinned&&pins.length>=3){toast('Unpin a category first · 3 pinned');return}
   pins=pinned?pins.filter(n=>n!==name):[...pins,name];
   const target=document.activeElement;
   railPins();
   if(target?.dataset.genre===name&&target.isConnected){controllerFocus(target,true);target.scrollIntoView({block:'nearest'})}
   else revealActiveCategory();
   persist()
  },pins.length+' / 3')
 }
 function settings(){return {density,pinned}}
 function state(){return {alexandriaPins:[...pins],alexandriaOptions:settings(),alexandriaShelf:extraKey(),alexandriaOrders:[...orders]}}
 function snapshot(){return {extra,returnTo,orders:new Map(orders),activeOrder,activeSort}}
 function restore(state){({extra,returnTo,orders,activeOrder,activeSort}=state)}
 function setup(saved){
  initialized=true;
  pins=[...new Set(Array.isArray(saved.alexandriaPins)?saved.alexandriaPins.filter(p=>typeof p==='string'):[])].slice(0,3);
  orders=new Map((Array.isArray(saved.alexandriaOrders)?saved.alexandriaOrders:[]).filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&['az','za','favorites','recent'].includes(x[1])));
  if(saved.presentation==='library'&&['recent','never'].includes(saved.alexandriaShelf))extra=saved.alexandriaShelf;
  const on=(id,fn)=>$('#lb-'+id).onclick=fn;
  on('recent',()=>open({key:'recent'}));on('never',()=>open({key:'never'}));
  on('density',cycle);on('pin',toggle);on('browse',()=>browse(chosen()));
  on('play',()=>action('activate'));on('edit',()=>action('edit'));on('options',()=>action('options'));on('fav',()=>action('favorite'));
  $('#lb-density-setting').onchange=e=>configure({density:e.target.value,pinned},true);
  $('#lb-pin-setting').onchange=toggle;
  const track=$('#lb-track');
  track.onpointerdown=e=>{
   if(!filtered.length)return;
   dragging=true;track.setPointerCapture(e.pointerId);scrub(e)
  };
  track.onpointermove=e=>{if(dragging)scrub(e)};
  track.onpointerup=e=>{
   if(!dragging)return;
   scrub(e);
   const g=filtered[Math.round(scrubAt*(filtered.length-1))];
   if(g)librarySelectGame(g);
   queueCarouselSave()
  };
  track.onlostpointercapture=()=>{dragging=false;scrubGroups=null;thumb()};
  window.addEventListener('resize',()=>{if(here())layout()});
  window.addEventListener('scroll',()=>{
   if(!here()||scrollFrame)return;
   scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(here())thumb()})
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&here())syncSelection()});
 }
 function configure(v,save=false){
  density=densities.includes(v?.density)?v.density:'Standard';pinned=v?.pinned===true;
  if(!initialized)return;
  $('#lb-density-setting').value=density;$('#lb-pin-setting').checked=pinned;
  if(here())layout();
  if(save){if($('#settings-dialog').open)layoutPreview();persist()}
 }
 function toggle(){configure({density,pinned:!pinned},true)}
 function cycle(){configure({density:densities[(densities.indexOf(density)+1)%3],pinned},true);toast(density+' covers')}
 function cols(){
  const width=innerWidth-(innerWidth<=760?0:Math.min(226,innerWidth*.22))-(pane()?258:0);
  return Math.max(2,Math.round(width/({Standard:124,Large:148,Wall:96}[density])))
 }
 // A modal preview cannot rely on focus scrolling or WebView lazy loading.
 // Measure two rows so a deep selection never promotes the entire library.
 function preview(doc){
  const win=doc.defaultView,grid=doc.getElementById('grid'),first=grid?.firstElementChild;
  if(!first||!win||!first.offsetHeight)return;
  const top=doc.querySelector('.topbar').getBoundingClientRect().bottom;
  const bottom=doc.getElementById('lb-bar').getBoundingClientRect().top;
  const selected=grid.querySelector('.presentation-selected')||first;
  const r=selected.getBoundingClientRect();
  if(r.top<top||r.bottom>bottom){
   win.scrollTo({top:Math.max(0,win.scrollY+r.top-top-17),behavior:'instant'})
  }
  const columns=cols(),cells=grid.children;
  const stride=cells[columns]?.offsetTop-first.offsetTop;
  const y=first.getBoundingClientRect().top;
  const start=stride>0?Math.max(0,Math.floor((top-y)/stride))*columns:0;
  const end=stride>0?Math.ceil((bottom-y)/stride)*columns:columns;
  for(let i=start;i<Math.min(cells.length,end);i++){
   const image=cells[i].querySelector('img');
   if(image){image.fetchPriority='high';image.decoding='auto';image.loading='eager'}
  }
 }
 function layout(){
  const b=document.body;
  b.dataset.lbDensity=density;b.classList.toggle('lb-pinned',pane());
  b.style.setProperty('--lb-cols',cols());
  $('#lb-pin').setAttribute('aria-pressed',String(pinned));
  $('#lb-density').title=density+' · Change cover size';
  $('#lb-density').setAttribute('aria-label',$('#lb-density').title);
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
   if(!enabled())return;
   const card=$('#grid .presentation-selected');
   if(window.appearanceAudition&&$('#preset-audition').open)preview(document);
   else if(card&&!topDialog()&&!librarySearchFocused()){
    const r=card.getBoundingClientRect(),top=$('.topbar').offsetHeight+12,bottom=innerHeight-$('#lb-bar').offsetHeight-12;
    if(r.top<top||r.bottom>bottom)card.scrollIntoView({block:'nearest',behavior:'instant'})
   }
   syncSelection();thumb()
  })
 }
 function leave(){
  railPins(false);
  extra='';returnTo=null;activeOrder='';
  document.body.classList.remove('lb-pinned');$('#lb-quick').hidden=true;$('#lb-settings').hidden=true;
  $('#lb-art').removeAttribute('src')
 }
 function prepare(){
  if(!here())return;
  const key=section();
  if(activeOrder!==key){
   if(activeOrder)orders.set(activeOrder,activeSort);
   sort=orders.get(key)??(key==='recent'?'recent':activeOrder?'az':sort);
   activeOrder=key;
  }
  activeSort=sort;orders.set(key,sort);
  if(orders.size>genres.length+4)for(const key of orders.keys())if(key.startsWith('genre:')&&!genres.includes(key.slice(6)))orders.delete(key);
  $('#sort').value=sort
 }
 function clear(){extra='';returnTo=null}
 function open(s){
  clear();extra=['recent','never'].includes(s.key)?s.key:'';
  favoritesOnly=s.favorite===true;genre=s.genre||'';visible=72;
  closeMenu();update();
  const target=$('#grid .presentation-selected')||$('#grid .game')||$('#grid .show-all-matches')||$('#sidebar .genre.active');
  if(target&&target!==document.activeElement)controllerFocus(target,true);
  persist()
 }
 function label(g){return genre===g?.genre&&!extraKey()&&!favoritesOnly?'Show in All games':'Browse '+g?.genre}
 function browse(g){
  if(!g)return;
  const before={genre,favoritesOnly,extra,query,sort,id:g.id,y:scrollY};
  const dest=genre===g.genre&&!favoritesOnly?'':g.genre;
  query=$('#search').value='';open({genre:dest});librarySelectGame(g);returnTo=before;persist()
 }
 function back(){
  if(document.activeElement?.matches('#sidebar .genre')&&filtered.length){controllerFocus(libraryFocusTarget(presentationId),true);return true}
  if(returnTo){
   const p=returnTo;returnTo=null;
   genre=genres.includes(p.genre)?p.genre:'';favoritesOnly=p.favoritesOnly;extra=p.extra;
   query=$('#search').value=p.query;orders.set(section(),p.sort);sort=p.sort;update();
   const g=filtered.find(x=>x.id===p.id);if(g){librarySelectGame(g);window.scrollTo({top:p.y,behavior:'instant'})}
   persist();return true
  }
  if(extraKey()&&!query){open({key:'all'});return true}
  return false
 }
 function matches(g){return !extraKey()||(extra==='recent'?g.lastPlayed>0:!(g.lastPlayed>0))}
 function scope(){return extraKey()==='recent'?'Recently played':extraKey()==='never'?'Never played':sectionLabel().replace(/^★ /,'')}
 function chosen(){return filtered.find(g=>g.id===presentationId)||filtered[0]}

 function sync(){
  if(!initialized||!here())return;
  $('#lb-settings').hidden=false;railPins();
  if(document.body.dataset.lbDensity!==density||document.body.classList.contains('lb-pinned')!==pane())layout();
  $('#lb-title').textContent=scope();$('#lb-title').title=scope();
  $('#lb-count').textContent=filtered.length.toLocaleString();
  $('#lb-quick').hidden=false;
  const total=searchSummary?.all??games.length,recent=searchSummary?.recent??games.filter(g=>g.lastPlayed>0).length;
  $('.genre.all>span:last-child').textContent=total.toLocaleString();
  if(searchSummary)$('#favorites-count').textContent=searchSummary.favorites.toLocaleString();
  for(const key of ['recent','never']){
   const n=$('#lb-'+key),count=key==='recent'?recent:total-recent;
   n.lastElementChild.textContent=count.toLocaleString();n.classList.toggle('active',key===extraKey());
   n.classList.toggle('search-no-match',!!query&&!count);n.setAttribute('aria-pressed',String(key===extraKey()))
  }
  if(extraKey()){$('.genre.all').classList.remove('active');$('.genre.all').setAttribute('aria-pressed','false')}
  $('#search').placeholder=genre||extraKey()||favoritesOnly?'Search here':'Search all games';
  if(!filtered.length&&!query&&extraKey()){
   $('#empty h2').textContent=extra==='recent'?'No recently played games':'No unplayed games';
   $('#empty p').textContent=extra==='recent'?'Games you launch with Wayfinder will appear here.':'Every game has a recorded launch.'
  }
  const current=$('#grid .presentation-selected')||$('#grid .game');
  if(current){current.classList.add('presentation-selected');presentationId=controllerGameId=current.dataset.id}
  syncSelection();thumb()
 }
 // Keep the label nodes stable. Replacing children here invalidates relational
 // selectors across the library on older Android WebViews.
 function setLabel(id,value){
  const target=$('#lb-'+id),node=target.firstChild;
  if(!node)target.append(document.createTextNode(value));
  else if(node.data!==value)node.data=value
 }
 let dateFormat;
 function syncSelection(){
  if(!here()||!initialized)return;
  const g=chosen(),pos=g?filtered.indexOf(g)+1:0;
  const info=g?[g.genre,g.lastPlayed>0&&Number.isFinite(new Date(g.lastPlayed).getTime())?'Last played '+(dateFormat??=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'})).format(new Date(g.lastPlayed)):'Never played'].join(' · '):'';
  const count=pos+' / '+filtered.length.toLocaleString();
  setLabel('game',!g?'No games':pane()?'Game '+pos+' of '+filtered.length.toLocaleString():g.title);
  setLabel('meta',pane()?scope()+' · '+$('#sort').selectedOptions[0].textContent:info);
  setLabel('position',g?count:'');
  for(const id of ['play','edit','options','fav']){
   const button=$('#lb-'+id);if(button.disabled!==!g)button.disabled=!g
  }
  setLabel('fav',g?.favorite?'★ Favorited':'☆ Favorite');
  $('#lb-fav').setAttribute('aria-pressed',String(!!g?.favorite));

  const peek=$('#lb-peek'),hide=!pane()||!g;
  if(peek.hidden!==hide)peek.hidden=hide;
  if(!g||!pane())return;
  setLabel('name',g.title);setLabel('about',info);
  setLabel('browse',genre===g.genre?'Show in All games':'Browse this category');
  const art=$('#lb-art');
  // The selected tile already requested this URL. Reuse that request,
  // including on a hold. A trailing debounce leaves the whole panel blank.
  art.hidden=false;
  if(gameImageMatches(art,g))return;
  art.onload=()=>{if(here()&&pane()&&$('#settings-dialog').open)layoutPreview()};
  loadGameCover(art,g)
 }
 function recover(){
  const card=$('#grid .presentation-selected');if(!card||!enabled())return false;
  const rect=card.getBoundingClientRect(),bottom=$('#lb-bar').getBoundingClientRect().top;
  if(rect.bottom>$('.topbar').offsetHeight&&rect.top<bottom)return false;
  const next=[...document.querySelectorAll('#grid .game')].find(n=>{
   const r=n.getBoundingClientRect();return r.top>=64&&r.top<bottom
  })||card;
  controllerFocus(next,true);return true
 }
 function action(key){
  if(recover())return;
  const g=chosen();if(!g)return;
  const card=$('#grid .presentation-selected');
  if(key==='activate')play(g.id,card);
  if(key==='edit')editGame(g);
  if(key==='options')openGame(g.id,card);
  if(key==='favorite')toggleFavorite(g.id)
 }
 function thumb(){
  const track=$('#lb-track');track.hidden=filtered.length<=cols()*3;
  if(!track.hidden&&!dragging)track.style.setProperty('--lb-pos',Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))*visibleFraction()*100+'%')
 }
 function visibleFraction(){return Math.min(1,visible/Math.max(1,filtered.length))}
 function jump(section,index){
  const badge=$('#library-jump-badge');
  badge.textContent=[section.group,section.label,(index+1)+' / '+filtered.length].filter(Boolean).join(' · ')
 }
 let scrubFrame=0,scrubAt=0,scrubGroups=null;
 function scrub(e){
  const r=e.currentTarget.getBoundingClientRect();
  scrubAt=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
  if(scrubFrame)return;
  scrubFrame=requestAnimationFrame(()=>{
   scrubFrame=0;if(!here()||!filtered.length)return;
   const i=Math.round(scrubAt*(filtered.length-1));
   if(dragging)$('#lb-track').style.setProperty('--lb-pos',scrubAt*100+'%');
   const groups=scrubGroups??libraryJumpSections(filtered,libraryOrder());
   if(dragging)scrubGroups=groups;
   const group=groups.find(s=>i>=s.index&&i<s.index+s.count);
   if(group)toast([group.group,group.label,(i+1)+' / '+filtered.length].filter(Boolean).join(' · '));
   queueCarouselSave()
  })
 }
 function sectionSort(key){return orders.get(key)??(key==='recent'?'recent':'az')}
 return {sectionSort,snapshot,restore,pinAction,setup,settings,state,configure,toggle,cycle,extraKey,prepare,matches,open,leave,clear,back,sync,syncSelection,browse,label,action,recover,jump,enabled,cols,layout,preview}
})();
