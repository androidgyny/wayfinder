// Monterey / Indigo
const monterey=(()=>{
 const icons={
  categories:'<path d="M3 8h18v13H3zM6 5h12M9 2h6M7 12h10M7 16h5"/>',
  recent:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  favorites:'<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5L6 21.5l1-7-5-5 7-1z"/>',
  all:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  cube:'<path d="m12 2 10 5.5v10L12 23 2 17.5v-10zM2 7.5 12 13l10-5.5M12 13v10"/>',
  back:'<path d="m10 4-8 8 8 8M3 12h19"/>',
  arrow:'<path d="m8 4 8 8-8 8"/>'
 };
 const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">'+icons[name]+'</svg>';
 const directions={left:'categories',up:'recent',right:'favorites',down:'all'};
 const labels={categories:'Categories',recent:'Recently played',favorites:'Favorites',all:'All games'};
 const part=name=>document.getElementById('mt-'+name);
 const node=(...a)=>el(...a);
 const reduced=durangoMotion;
 let stage,deck,level='home',face='categories',channel='',finish='indigo',drift=true;
 let groups=[],recent=false,rotation=0;
 const isHome=()=>level==='home'&&!query;
 const isMenu=()=>level==='categories'&&!query;
 const browsing=()=>!isHome()&&!isMenu();
 const count=n=>n.toLocaleString()+(n===1?' game':' games');
 function mount(){
  stage=node('section');stage.id='mt-stage';
  stage.innerHTML=`
   <div class="mt-field"><div class="mt-horizon"></div><div class="mt-floor"></div></div>
   <div id="mt-head">
    <button id="mt-menu" data-wayfinder-menu aria-label="Wayfinder menu"><b>W</b></button>
    <button id="mt-up"></button>
    <button id="mt-find" aria-label="Search">${svg('search')}</button>
   </div>
   <div id="mt-object">
    <div class="mt-shadow"></div>
    <div class="mt-tilt"><div id="mt-cube">
     ${Object.keys(labels).map((side,i)=>`<div class="mt-face" data-side="${side}" style="--side:${i}"><i></i><div class="mt-insignia">${svg(side)}</div><div class="mt-glass"></div></div>`).join('')}
     <div class="mt-face mt-lid"><div class="mt-rings"></div></div>
     <div class="mt-face mt-base"></div>
     ${Object.keys(labels).map((_,i)=>`<div class="mt-liner" style="--side:${i}"></div>`).join('')}
     <div class="mt-liner mt-liner-top"></div>
     <div class="mt-liner mt-liner-base"></div>
    </div></div>
    <button id="mt-center" aria-label="Open"></button>
   </div>
   <div id="mt-compass">${Object.entries(directions).map(([dir,key])=>`<button data-way="${dir}" data-face="${key}">${svg(key)}<span>${labels[key]}<small></small></span></button>`).join('')}</div>
   <div id="mt-tune"><button id="mt-lb" aria-label="Previous game">LB</button><div><strong></strong><small></small></div><button id="mt-rb" aria-label="Next game">RB</button></div>
   <div id="mt-caption"><strong></strong><span></span></div>
   <div id="mt-tray"><div id="mt-deck"></div>
    <div id="mt-pages"><button id="mt-prev" aria-label="Previous page">${svg('arrow')}</button><div></div><button id="mt-next" aria-label="Next page">${svg('arrow')}</button></div>
   </div>
   <div id="mt-foot"><span></span><span></span></div>`;
  $('#grid').replaceChildren(stage);deck=part('deck');bind();
 }
 function picture(g,large=false){
  const im=node('img');im.alt='';im.draggable=false;im.decoding=large?'async':'sync';
  loadGameCover(im,large?g:{...g,image:listArtwork(g.image||'')});return im
 }
 function collect(){
  const data=new Map();
  for(const {genre:g} of sections())if(g)data.set(g,{title:g,n:0});
  let favorites=0,played=0;
  for(const g of games){
   const group=data.get(g.genre);
   if(group){group.n++;if(!group.sample||g.lastPlayed>(group.sample.lastPlayed||0))group.sample=g}
   if(g.favorite)favorites++;
   if(g.lastPlayed>0)played++;
  }
  groups=[...data.values()];
  if(!data.has(channel))channel=data.has(genre)?genre:groups[0]?.title||'';
  const sizes={categories:groups.length.toLocaleString()+(groups.length===1?' category':' categories'),all:count(games.length),favorites:count(favorites),recent:count(played)};
  for(const b of part('compass').children)b.querySelector('small').textContent=sizes[b.dataset.face];
  if(!isHome())return;
  const previous=homeGame()?.id,oldFirst=quick[0]?.id;
  const recentGames=games.filter(g=>g.lastPlayed>0).sort((a,b)=>b.lastPlayed-a.lastPlayed);
  quick=(recentGames.length?recentGames:favorites?games.filter(g=>g.favorite):games).slice(0,4);
  quickLabel=recentGames.length?'Recent':favorites?'Favorites':games.length?'All games':'';
  const wanted=previewGame??(quick[0]?.id===oldFirst?previous:null);
  previewGame=null;quickPos=Math.max(0,quick.findIndex(g=>g.id===wanted))
 }
 let quick=[],quickPos=0,quickLabel='',frontIndex=0,lastMotion=-Infinity,loadTimer;
 const homeGame=()=>quick[quickPos];
 const glass=()=>part('cube').children[(rotation%4+4)%4].querySelector('.mt-glass');
 function faceArt(surface,game,front){
  if(!game){
   surface.replaceChildren();delete surface.dataset.key;
   if(front)stage.style.removeProperty('--tone');
   return
  }
  const key=game.id+'|'+game.image;
  if(surface.dataset.key!==key){
   surface.dataset.key=key;surface.replaceChildren(picture(game))
  }
  if(!front)return;
  const image=surface.firstChild;
  const tint=()=>{
   if(!stage||image.parentNode!==surface||surface!==glass())return;
   const c=coverColor(image);if(c)stage.style.setProperty('--tone',c)
  };
  if(image.complete)tint();else image.onload=tint;
  if(image.getAttribute('src')!==game.image&&game.image){
   loadTimer=setTimeout(()=>{
    if(!stage||surface!==glass()||surface.firstChild!==image)return;
    const sharp=picture(game,true);
    // Loading alone doesn't guarantee that WebView can paint the texture.
    sharp.decode().then(()=>{
     if(stage&&surface===glass()&&surface.firstChild===image)surface.replaceChildren(sharp)
    }).catch(()=>{}) // Keep the thumbnail on decode failure.
   },420)
  }
 }
 function spin(step=0){
  clearTimeout(loadTimer);
  const list=isHome()?quick:items(),pos=isHome()?quickPos:index();
  const value=offset=>{
   const i=pos+offset,n=list.length;
   if(!n||offset&&n===1)return;
   const item=list[isHome()?(i+n)%n:i];
   return isMenu()?item?.sample:item
  };
  const now=performance.now(),cube=part('cube');
  if(step){
   rotation+=Math.sign(step);
   cube.classList.toggle('mt-fast',now-lastMotion<250);
   cube.classList.toggle('mt-snap',Math.abs(step)>1||now-lastMotion<75);
   lastMotion=now
  }
  frontIndex=(rotation%4+4)%4;
  for(const k of [0,1,-1]){
   const side=cube.children[(frontIndex+k+4)%4];
   faceArt(side.querySelector('.mt-glass'),value(k),k===0)
  }
  cube.style.setProperty('--turn',rotation);
  if(isHome()){
   const tune=part('tune'),title=tune.querySelector('strong');
   const game=homeGame();part('center').dataset.id=game?.id||'';
   part('center').setAttribute('aria-label',game?'Play '+game.title:'Add game');
   title.textContent=game?.title||'Add your first game';
   title.classList.toggle('mt-long',title.textContent.length>25);
   const dots=tune.querySelector('small');dots.textContent=quickLabel;
   if(list.length>1)list.forEach((g,i)=>dots.append(node('i',pos===i?'current':'')));
   for(const b of tune.querySelectorAll('button'))b.disabled=list.length<2
  }
 }
 function stepQuick(d){
  if(quick.length<2)return;
  quickPos=(quickPos+d+quick.length)%quick.length;spin(d)
 }

 function paint(){
  if(!stage?.isConnected)mount();
  $('#empty').hidden=$('#load').hidden=true;
  if(!filtered.some(g=>g.id===presentationId))presentationId=filtered[0]?.id??null;
  const previousLevel=stage.dataset.level;
  slot=null;
  stage.classList.toggle('mt-still',!drift);
  collect();stage.dataset.finish=finish;stage.dataset.level=isHome()?'home':isMenu()?'categories':'games';
  if(previousLevel&&drift&&!reduced.matches&&(previousLevel==='home')!==isHome()){
   // Only the object travels. Its hit target must never pass over a card.
   const tilt=stage.querySelector('.mt-tilt');
   tilt.animate([{translate:(isHome()?-31:31)+'vw '+(isHome()?-1:1)+'vh'},{translate:'0px 0px'}],
     {duration:345,easing:'cubic-bezier(.17,.78,.19,1)'})
  }
  const head=part('up');
  head.innerHTML=svg(isHome()?'cube':'back');
  head.append(node('span','',isHome()?'Wayfinder':isMenu()?labels.categories:query?'Search results':recent?labels.recent:genre||labels[face]));

  if(isHome()){
   deck.replaceChildren();spin();hints();return
  }
  delete part('center').dataset.id;
  fill();mark();hints()
 }
 let columns=5,rows=2,warmTimer;
 const warm=new Map();
 function warmPages(from){
  clearTimeout(warmTimer);
  warmTimer=setTimeout(()=>{
   if(!stage?.isConnected||isHome())return;
   const list=items(),n=size(),keep=new Set();
   for(const first of [from+n,from-n]){
    if(first<0)continue;
    for(const item of list.slice(first,first+n)){
     const game=isMenu()?item.sample:item;
     if(!game?.image)continue;
     keep.add(game.image);
     if(warm.has(game.image))continue;
     const img=picture(game);
     warm.set(game.image,img);
     img.decode().catch(()=>{})
    }
   }
   for(const key of warm.keys())if(!keep.has(key))warm.delete(key)
  },80)
 }
 const index=()=>Math.max(0,isMenu()?groups.findIndex(g=>g.title===channel):filtered.findIndex(g=>g.id===presentationId));
 const items=()=>isMenu()?groups:filtered;
 const size=()=>columns*rows;
 const page=()=>Math.floor(index()/size());
 function fill(){
  columns=isMenu()?2:innerWidth/innerHeight<1.72?4:5;rows=isMenu()?4:2;
  deck.style.setProperty('--cols',columns);deck.style.setProperty('--rows',rows);
  const from=page()*size();deck.replaceChildren();
  items().slice(from,from+size()).forEach((g,i)=>{
   const b=node('button',isMenu()?'mt-bank':'mt-slot game');
   b.dataset.pos=from+i;b.setAttribute('aria-label',g.title);
   if(isMenu()){
    if(g.title.length>22)b.dataset.long='';const shell=node('div','mt-chip');
    if(g.sample)shell.append(picture(g.sample));
    const info=node('span');info.append(node('strong','',g.title),node('small','',count(g.n)));
    b.append(shell,info)
   }else{
    b.dataset.id=g.id;b.append(picture(g));
    if(showFavoriteStatus(g))b.append(node('span','mt-star','★'))
   }
   deck.append(b)
  });
  if(!items().length&&!query){
   const empty=node('div','mt-empty',isMenu()?'No categories yet':recent?'Games you play will appear here.':favoritesOnly?'No favorites yet.':'No games here yet.');
   deck.append(empty)
  }
  warmPages(from);
  const total=Math.ceil(items().length/size());
  const track=part('pages').querySelector('div');track.replaceChildren();
  part('pages').hidden=total<=1;
  if(total>9)track.textContent=(page()+1)+' / '+total;
  else for(let i=0;i<total;i++)track.append(node('i',i===page()?'current':''));
  part('prev').disabled=page()===0;part('next').disabled=page()+1>=total;
 }
 function mark(step=0){
  const g=items()[index()],selected=deck.children[index()%size()];
  for(const b of deck.querySelectorAll('button')){
   b.classList.toggle('presentation-selected',b===selected);b.tabIndex=b===selected?0:-1
  }
  part('caption').querySelector('strong').textContent=g?.title||'';
  part('caption').querySelector('strong').classList.toggle('mt-long',g?.title.length>25);
  part('caption').querySelector('span').textContent=g?(isMenu()?count(g.n):g.genre):'';
  part('center').setAttribute('aria-label',g?(isMenu()?'Open ':'Play ')+g.title:'Back');
  spin(step)
 }
 function hints(){
  const [a,b]=part('foot').children;
  if(isHome()&&!homeGame()||!isHome()&&!items().length){
   a.innerHTML=(isHome()?'<kbd>A</kbd> Add game　 ':'')+'<kbd>B</kbd> '+(isHome()?'Menu':'Back')+'　 <kbd>Y</kbd> Search';
   b.textContent='';return
  }
  a.innerHTML='<kbd>A</kbd> '+(browsing()||isHome()&&homeGame()?'Play':'Open')+'　 <kbd>B</kbd> '+(isHome()?'Menu':'Back')+(browsing()||isHome()&&homeGame()?'　 <kbd>X</kbd> Edit':'')+'　 <kbd>Y</kbd> Search';
  b.textContent=isHome()?'Choose a direction':'LB / RB　Categories'+(items().length>size()?'　　　 LT / RT　Page':'')
 }
 function chosen(){return isHome()?homeGame():isMenu()?null:filtered[index()]}
 function target(){
  return (isHome()?part('center'):deck?.querySelector('.presentation-selected'))||$('#grid .show-all-matches')||part('up')
 }
 function focus(){
  const n=target();
  if(!n||topDialog()||editingField())return;
  if(n.parentNode===deck||n===part('center'))n.focus({preventScroll:true});
  else controllerFocus(n,true)
 }
 function home(){
  level='home';recent=false;quickPos=0;quick=[];
  update();focus();persist()
 }
 function directory(){
  level='categories';recent=false;query=$('#search').value='';
  update();focus();persist()
 }
 function open(section){
  if(!section)return;
  const g=section.genre||'';
  level='games';face=section.key;recent=!!section.recent;
  if(g){channel=g;face='categories'}
  query=$('#search').value='';favoritesOnly=!!section.favorite;desktopRecent=false;
  setGenre(g,true);focus();persist()
 }
 function enter(key){
  const expand=isHome()||isMenu();
  if(key==='categories')directory();
  else open(librarySections().list.find(s=>s.key===key));
  if(expand&&drift&&!reduced.matches){
   deck.style.transformOrigin='left center';
   deck.animate([{transform:'perspective(50em) rotateY(-66deg) scale(.72)',opacity:0},{transform:'none',opacity:1}],
    {duration:340,easing:'cubic-bezier(.17,.74,.2,1)'})
  }
  effect('select')
 }
 function back(){
  if(query||librarySearchFocused()){
   native?.hideKeyboard?.();$('#search').blur();query=$('#search').value='';update();focus();persist()
  }else if(isHome())openWayfinderMenu();
  else if(isMenu()||!genre)home();
  else directory();
  return true
 }
 function launch(){
  const g=chosen();
  if(g&&!topDialog())play(g.id,target())
 }
 function accept(){
  if(topDialog())return;
  if(isMenu()){
   if(!channel)return openWayfinderMenu();
   enter('genre:'+channel)
  }else if(chosen())launch();
  else if(isHome()&&!games.length)appPicker();
  else back()
 }
 let slot=null;
 function select(i,paging=false){
  if(isHome()||!items().length)return;
  if(!paging)slot=null;
  const old=index(),before=page(),next=Math.max(0,Math.min(items().length-1,i));
  if(isMenu())channel=groups[next].title;
  else presentationId=controllerGameId=filtered[next].id;
  if(before!==page()){
   fill();animateDeck(Math.sign(page()-before))
  }
  mark(next-old);focus();queueCarouselSave()
 }
 function chooseGame(g){
  if(isHome()){
   const i=quick.findIndex(x=>x.id===g.id);
   if(i>=0){const d=i-quickPos;quickPos=i;spin(d);focus();return}
   enter('all')
  }
  if(isMenu())return;
  const i=filtered.findIndex(x=>x.id===g.id);
  if(i>=0)select(i)
 }
 function turn(d){
  if(isHome())return stepQuick(d);
  const p=page()+d;
  if(p<0||p*size()>=items().length)return;
  slot??=index()%size();select(p*size()+slot,true)
 }
 function bump(d){
  if(isHome())return stepQuick(d);
  if(isMenu())return select(index()+d);
  const {list,active}=librarySections();
  open(list[(active+d+list.length)%list.length])
 }
 function search(){
  $('#search').focus({preventScroll:true});native?.showKeyboard?.()
 }
 function control(action){
  if(librarySearchFocused())return false;
  if(action==='activate'){
   const n=document.activeElement;
   if(n?.matches('#mt-up,.show-all-matches'))n.click();else accept();
   return true
  }
  if(action==='back')return back();
  if(action==='search'){search();return true}
  if(action==='favorite'||action==='edit'){
   const g=chosen();if(g)action==='edit'?editGame(g):toggleFavorite(g.id);
   return true
  }
  if(action==='genreNext'||action==='genrePrev'){bump(action==='genreNext'?1:-1);return true}
  if(action==='pageDown'||action==='pageUp'){turn(action==='pageDown'?1:-1);return true}
  if(!directions[action])return false;
  if(isHome()){enter(directions[action]);return true}
  const i=index(),step={up:-columns,down:columns,left:-1,right:1}[action];
  if(action==='up'&&i<columns){controllerFocus(part('menu'),true);return true}
  select(i+step);return true
 }
 let lastPage=-Infinity;
 function animateDeck(d){
  if(reduced.matches||!drift)return;
  const now=performance.now(),rapid=now-lastPage<245;
  lastPage=now;
  deck.getAnimations().forEach(a=>a.cancel());
  deck.animate([{transform:'translateX('+d*(rapid?2:7)+'%)'},{transform:'none'}],
    {duration:rapid?100:210,easing:'cubic-bezier(.18,.7,.25,1)'})
 }
 let drag=null,blocked=false;
 function gestures(n){
  n.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||topDialog())return;
   blocked=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  };
  n.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!blocked&&Math.hypot(x,y)>10){
    blocked=true;n.setPointerCapture(e.pointerId);
    if(n!==deck)part('cube').classList.add('mt-snap')
   }
   if(!blocked||!drift||reduced.matches)return;
   if(n===deck)deck.style.transform='translateX('+x*.36+'px)';
   else part('cube').style.setProperty('--pull',Math.max(-42,Math.min(42,x*.36))+'deg')
  };
  n.onpointercancel=n.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;drag=null;
   deck.style.transform='';part('cube').style.removeProperty('--pull');
   part('cube').classList.remove('mt-snap');
   if(!blocked||e.type==='pointercancel'||Math.abs(x)<Math.max(30,Math.abs(y)))return;
   const d=x<0?1:-1;
   if(n===deck||isHome())turn(d);else select(index()+d);
   effect('page')
  }
 }
 function bind(){
  part('menu').onclick=openWayfinderMenu;
  part('find').onclick=search;
  part('up').onclick=()=>back();
  for(const b of part('compass').children)b.onclick=()=>enter(b.dataset.face);
  part('lb').onclick=()=>stepQuick(-1);part('rb').onclick=()=>stepQuick(1);
  part('prev').onclick=()=>turn(-1);part('next').onclick=()=>turn(1);
  const center=part('center');
  center.onclick=e=>{
   if(blocked)return;
   if(e.detail){
    // During a turn there is no stable front face to launch. A tap on
    // the exposed right face brings that game forward without launching.
    if(part('cube').getAnimations().length)return;
    const front=glass().parentNode.getBoundingClientRect();
    if(e.clientX>front.right){
     if(isHome())stepQuick(1);else if(index()+1<items().length)select(index()+1);
     return
    }
    if(e.clientX<front.left||e.clientY<front.top||e.clientY>front.bottom)return
   }
   accept()
  };
  center.oncontextmenu=e=>{e.preventDefault();drag=null;if(!blocked&&chosen())openGame(chosen().id,center)};
  gestures(center);gestures(deck);
  deck.onclick=e=>{
   if(blocked||topDialog())return;
   const tile=e.target.closest('[data-pos]');if(!tile)return;
   select(+tile.dataset.pos);accept()
  };
  deck.oncontextmenu=e=>{
   e.preventDefault();drag=null;
   const tile=e.target.closest('[data-pos]');if(blocked||!tile||isMenu())return;
   select(+tile.dataset.pos);openGame(chosen().id,tile)
  }
 }
 function prefs(){return {finish,drift}}
 function configure(v){
  finish=['jet','platinum','spice'].includes(v?.finish)?v.finish:'indigo';drift=v?.drift!==false;
  document.body.dataset.mtFinish=finish;
  if(part('finish')){part('finish').value=finish;part('motion').value=drift?'on':'off'}
 }
 function state(){return {level,face,channel,recent}}
 // A canceled appearance tour restores the face under the user's thumb.
 // Normal startup instead gives the most recently launched game priority.
 let previewGame;
 function snapshot(){return {...state(),quickId:isHome()?homeGame()?.id:null}}
 function restore(v){
  previewGame=v?.quickId;
  level=['games','categories'].includes(v?.level)?v.level:'home';
  face=Object.hasOwn(labels,v?.face)?v.face:'categories';
  channel=typeof v?.channel==='string'?v.channel:'';
  recent=level==='games'&&v?.recent===true
 }
 function rename(from,to){
  if('genre:'+channel===from)channel=to.slice(6)
 }
 function history(){return presentation==='monterey'&&recent&&!query}
 function init(){
  let resizeFrame;
  window.addEventListener('resize',()=>{
   if(presentation!=='monterey'||!browsing()||!stage?.isConnected)return;
   cancelAnimationFrame(resizeFrame);
   resizeFrame=requestAnimationFrame(()=>{
    if(presentation!=='monterey'||!browsing()||!stage?.isConnected||columns===(innerWidth/innerHeight<1.72?4:5))return;
    const wasFocused=deck.contains(document.activeElement);
    slot=null;fill();mark();if(wasFocused)focus()
   })
  });
  const panel=node('div');panel.id='mt-options';panel.hidden=true;
  for(const [key,label,opts] of [
   ['finish','Console finish',[['indigo','Indigo'],['jet','Jet Black'],['platinum','Platinum'],['spice','Spice Orange']]],
   ['motion','Cube motion',[['on','Floating'],['off','Still']]]
  ]){
   const row=node('div','settings-row'),title=node('label','',label),box=node('select');
   title.htmlFor=box.id='mt-'+key;
   for(const [value,name] of opts)box.add(new Option(name,value));
   box.onchange=()=>{
    configure({finish:part('finish').value,drift:part('motion').value==='on'});
    syncAppearanceStyles();paint();syncSystemBarColor();updateAppearancePreview();layoutPreview();persist()
   };
   row.append(title,box);panel.append(row)
  }
  $('#os-options').after(panel);
 }
 function leave(){
  clearTimeout(loadTimer);clearTimeout(warmTimer);warm.clear();lastMotion=-Infinity;stage=deck=null;quick=[];groups=[];rotation=0
 }
 return {paint,focus,init,leave,configure,prefs,state,snapshot,restore,rename,back,control,open,history,
  chosen,chooseGame,target,isMenu,isHome,browsing,
  artwork:()=>stage?.isConnected?glass().firstElementChild:null,
  shelf:()=>isHome()?quick:isMenu()?[]:filtered}
})();