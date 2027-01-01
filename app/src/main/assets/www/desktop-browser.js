// Desktop folders share the ordering and search pipeline with the controller sidebar.
const desktopModes=new Set(['paloalto','redmond','atlantis']);
let desktopRecent=false,xpFilm=false,aquaFold=false;
function desktopLabel(){return desktopRecent?'Recently played':sectionLabel().replace('★ ','')}

// Returning to All games is common while paging the sidebar. Only cache
// a full-library ordering, never individual searches or categories. Keep
// the original input order for stable ties and check in-place edits too.
const desktopOrders=new WeakMap();
function orderFullLibrary(items,order,compare){
 const last=desktopOrders.get(games);
 if(last?.order===order&&last.input.length===items.length&&last.input.every((entry,i)=>{
  const game=items[i];
  return game===entry.game&&game.title===entry.title&&
   (order!=='recent'||game.lastPlayed===entry.lastPlayed)&&
   (order!=='favorites'||game.favorite===entry.favorite);
 })){
  // The list renderer uses array identity to notice edits to other fields.
  return last.sorted.slice();
 }
 const input=items.map(game=>({game,title:game.title,lastPlayed:game.lastPlayed,favorite:game.favorite}));
 items.sort(compare);
 desktopOrders.set(games,{order,input,sorted:items.slice()});
 return items;
}

// These three layouts share a fixed-height, single-column list. As in Oxford,
// keep a native scroll range and pin the selection during touch scrolling.
function desktopGameList(layoutId, pitch, createRow, emptyClass=layoutId+'-empty'){
 const responsive=pitch===null;
 function readPitch(){
  return parseFloat(getComputedStyle(grid).getPropertyValue('--text-row-height'))||38
 }
 // Text-only panes need only a small buffer around the visible rows.
 const smallListLimit=responsive?14:48;
 let viewport=null,items=null,index=-1;
 const grid=document.getElementById('grid');
 function paint(){
  if(!viewport||presentation!==layoutId||items!==filtered||items.length<=smallListLimit)return;
  viewport.paint(grid.scrollTop,grid.clientHeight,index);
 }
 function current(){return viewport?.rows.get(index)}
 function reveal(){
  revealCategoryItem(grid,current());
  // A large jump can put the pinned row several screens away from the old
  // window. Fill its neighbors now, before the asynchronous scroll event.
  paint();
 }
 function render(){
  if(items===filtered&&current()?.parentNode===grid)return;
  // Small categories fit in a single batch. Avoid measuring layout or
  // touching the row window again on every focus and scroll event.
  if(responsive)pitch=readPitch();
  const small=filtered.length<=smallListLimit;
  const height=small?filtered.length*pitch:grid.clientHeight;
  // Let the browser clamp the restored offset to the new scroll range.
  // Cambridge includes vertical padding beyond the combined row heights.
  const top=small?0:Math.max(0,Math.min(grid.scrollTop,filtered.length*pitch));
  items=filtered;
  index=-1;
  grid.replaceChildren();
  viewport=windowGameRows(grid,items,pitch,0,createRow);
  if(!items.length){
   const message=query?'No matching titles.':!games.length?'Your library is empty. Choose Add game to begin.':favoritesOnly?'No favorites yet.':'No games in this category.';
   grid.append(el('p',emptyClass,message));
   return;
  }
  viewport.paint(top,height,index);
  if(top)grid.scrollTop=top;
 }
 function select(id){
  const before=current();
  index=filtered.findIndex(g=>g.id===id);
  presentationId=filtered[index]?.id||null;
  controllerGameId=presentationId;
  // Only distant jumps need another layout read before focus.
  if(!current())paint();
  const row=current();
  if(before&&before!==row){
   before.classList.remove('presentation-selected','controller-selected');
   before.tabIndex=-1;
  }
  if(row){
   row.classList.add('presentation-selected');
   row.tabIndex=0;
  }
 }
 function move(action,categories,open,choose,focus){
  const cats=!!categories;
  const count=cats?categories.childElementCount:filtered.length;
  if(!count){focus();return}
  const at=cats?(desktopModes.has(presentation)?librarySections().active:sectionIndex()):index;
  const delta=action==='up'||action==='pageUp'?-1:1;
  let step=1;
  if(action.startsWith('page')){
   const height=cats?categories.firstElementChild.offsetHeight:pitch;
   step=Math.max(1,Math.floor((categories||grid).clientHeight/(height||36))-1);
  }
  const next=Math.max(0,Math.min(count-1,Math.max(0,at)+delta*step));
  if(next===at){
   // Restore focus if it was on a toolbar button, but don't refilter, sort,
   // rebuild the list or save an identical position at either boundary.
   const target=cats?categories.children[at]:current();
   if(document.activeElement!==target)focus();
   else if(cats)revealCategoryItem(categories,target);
   else reveal();
  }else if(cats)open(next);
  else choose(filtered[next].id,true);
 }
 grid.addEventListener('scroll',paint,{passive:true});
 new ResizeObserver(()=>{
  if(!viewport||presentation!==layoutId||items!==filtered)return;
  if(responsive&&pitch!==readPitch()){
   pitch=readPitch();viewport.resize(pitch,0);
   if(items.length>smallListLimit)reveal();
  }
  paint()
 }).observe(grid);
 return {render,select,current,reveal,move};
}

// Reuse locale formatters for long lists; relative dates are still evaluated each time.
const desktopDateFormats=[new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}),new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'})];
function desktopDateLabel(value){const d=new Date(Number(value));if(!Number(value)||!Number.isFinite(d.getTime()))return 'Never';const today=new Date(),yesterday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-1);if(d.toDateString()===today.toDateString())return 'Today';if(d.toDateString()===yesterday.toDateString())return 'Yesterday';return desktopDateFormats[Number(d.getFullYear()!==today.getFullYear())].format(d);}

// Shared three-pane desktop browser. Each instance owns its navigation and row cache;
// DOM prefixes and presentation options keep the two visual designs independent.
function createDesktopBrowser({id:layoutId,folderColor,shelf=false,brand=""}){
 const state={pane:"games"};
 const xp=layoutId==='redmond';
 const node=part=>$('#'+layoutId+'-'+part);
 let zoom=false,history=[],cursor=-1,travelling=false,filmWindow=[],lastFilmList=null;
 function filmActive(){return xp&&xpFilm&&filtered.length&&!document.body.classList.contains('input-compact')}
 function leave(){
  pendingCover=null;zoom=false;filmWindow=[];lastFilmList=null;
  node('film')?.replaceChildren();
  document.body.removeAttribute('data-film');document.body.removeAttribute('data-aqua-zoom');document.body.removeAttribute('data-aqua-fold');
 }
 function syncView(){
  if(presentation!==layoutId)return;
  if(!filtered.length||state.pane==='categories')zoom=false;
  const body=document.body;
  body.toggleAttribute('data-film',!!(xp&&xpFilm&&filtered.length));
  body.toggleAttribute('data-aqua-zoom',!xp&&zoom);
  body.toggleAttribute('data-aqua-fold',!xp&&aquaFold);
  node('sidebar').classList.toggle('active-pane',state.pane==='categories');
  if(xp){
   const view=node('view'),label=xpFilm?'Details':'Filmstrip';
   if(view.textContent!==label){
    view.replaceChildren(viewIcon(xpFilm?'details':'film'),document.createTextNode(label));
    view.title='Switch to '+label;view.setAttribute('aria-label',view.title);
   }
   view.disabled=!xpFilm&&!filtered.length;
   node('undo').disabled=cursor<1;node('redo').disabled=cursor>=history.length-1;
  }else{
   const fold=node('fold');fold.title=aquaFold?'Show toolbar':'Hide toolbar';fold.setAttribute('aria-label',fold.title);
   fold.setAttribute('aria-expanded',String(!aquaFold));
   for(const id of ['folders','games','inspect'])node(id).setAttribute('aria-pressed',String((zoom?'inspect':state.pane==='categories'?'folders':'games')===id));
   node('inspect').disabled=!filtered.length;
   node('art').setAttribute('aria-label',zoom?'Return to columns':'Inspect artwork');
  }
 }
 function rememberFolder(){
  if(!xp||travelling||query||state.pane!=='games'||topDialog())return;
  const {list,active}=librarySections(),key=list[active]?.key;
  if(!key||key===history[cursor])return;
  history=history.slice(0,cursor+1);history.push(key);if(history.length>32)history.shift();cursor=history.length-1;
 }
 function travel(delta){
  const {list}=librarySections();
  for(let j=cursor+delta;j>=0&&j<history.length;j+=delta){
   const i=list.findIndex(s=>s.key===history[j]);
   if(i>=0){
    travelling=true;cursor=j;
    try{openFolder(i,'games')}finally{travelling=false}
    return;
   }
  }
  history=history.filter(k=>list.some(s=>s.key===k));cursor=history.indexOf(list[librarySections().active]?.key);syncView();
 }
 function enterPane(pane,inspect=false){
  state.pane=pane;zoom=inspect&&!!filtered.length;rememberFolder();syncView();focusPane();sizeCover();
 }
 function paintFilm(){
  if(!xp)return;
  const strip=node('film');
  if(!xpFilm||!filtered.length){if(strip.childElementCount)strip.replaceChildren();lastFilmList=null;filmWindow=[];return;}
  const index=filtered.findIndex(g=>g.id===presentationId);
  const start=Math.max(0,Math.min(index-5,filtered.length-11));
  const items=filtered.slice(start,start+11);
  if(filtered!==lastFilmList||filmWindow[0]!==items[0]){
   const old=new Map([...strip.children].map(b=>[b.dataset.id,b]));
   const buttons=items.map(g=>{
    let b=old.get(g.id);
    if(!b){
     b=el('button','redmond-frame');b.dataset.id=g.id;
     const img=el('img');img.alt='';b.append(img);
     b.onclick=()=>{state.pane='games';select(g.id,true)};
     b.oncontextmenu=e=>{e.preventDefault();select(g.id);openGame(g.id,b)};
    }
    b.title=g.title;b.setAttribute('aria-label',g.title);
    const image=listArtwork(g.image);
    b.firstChild.decoding='async';
    if(b.firstChild.getAttribute('src')!==image)loadGameCover(b.firstChild,{...g,image});
    return b;
   });
   // Slide the filmstrip by inserting only the new edge frame. Keep
   // overlapping images attached so Chromium retains the decoded surfaces.
   const keep=new Set(buttons);
   for(const b of old.values())if(!keep.has(b))b.remove();
   let cursor=strip.firstElementChild;
   for(const b of buttons){if(b!==cursor)strip.insertBefore(b,cursor);cursor=b.nextElementSibling}
   filmWindow=items;lastFilmList=filtered;
  }
  [...strip.children].forEach(b=>{
   const active=b.dataset.id===presentationId;
   b.tabIndex=active?0:-1;b.classList.toggle('current',active);b.setAttribute('aria-pressed',String(active));
  });
  const active=strip.querySelector('.current');
  if(active)strip.scrollLeft=active.offsetLeft+(active.offsetWidth-strip.clientWidth)/2;
 }
 function changeView(open){
  if(open&&!filtered.length)return;
  if(xp)xpFilm=open;
  enterPane('games',!xp&&open);
  if(xp)persist();
 }
 function viewIcon(kind){
  const icon=el('span','desktop-view-icon');
  icon.setAttribute('aria-hidden','true');
  // Static, original toolbar artwork at the same scale as the folder icons.
  const holes=Array.from({length:8},(_,i)=>'<path d="M'+(2+i*3)+' 2h2v2h-2z m0 14h2v2h-2z"/>').join('');
  const drawing={
   film:'<rect x=".5" y=".5" width="26" height="19" rx="2" fill="#223553" stroke="#10223b"/><g fill="white">'+holes+'</g><path fill="#86d2ff" d="M2 5h11v10H2z"/><path fill="#ffe3a1" d="M14 5h11v10H14z"/><circle fill="#fff996" cx="10" cy="8" r="2"/><path fill="#399132" d="M2 12l4-4 4 4 3-2v5H2z"/><path fill="#c26132" d="M14 12l3-3 2 2 3-4 3 4v4H14z"/>',
   details:'<rect x="2" y="1" width="23" height="18" rx="1" fill="white" stroke="#405a85"/><path fill="#598ee6" d="M3 2h21v4H3z"/><path stroke="#7a8ba1" d="M4 9h19M4 12h19M4 15h19M9 6v12"/>',
   inspect:'<path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M16 13l6 5"/><circle cx="11" cy="8" r="6.5" fill="#bde7ff" stroke="currentColor" stroke-width="2"/><path stroke="#fff" stroke-width="2" fill="none" d="M7 8q0-4 4-4"/>'
  };
  icon.innerHTML='<svg width="27" height="20" viewBox="0 0 27 20">'+drawing[kind]+'</svg>';
  return icon;
 }
 function initTools(toolbar,title,actions,art,previewPanel){
  function tool(container,id,label,help,fn){
   const b=el('button','',label);b.id=layoutId+'-'+id;b.title=help;b.setAttribute('aria-label',help);b.onclick=fn;container.append(b);return b;
  }
  const summary=el('span');summary.id=layoutId+'-summary';
  const options=tool(actions,'options','Options…','Game options',()=>{if(presentationId)openGame(presentationId,rows.current())});
  options.dataset[layoutId+'Game']='true';
  art.tabIndex=0;art.setAttribute('role','button');
  art.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();art.click()}};
  if(xp){
   tool(toolbar,'undo','➜','Back to previous folder',()=>travel(-1));
   tool(toolbar,'redo','➜','Forward to next folder',()=>travel(1));
   tool(toolbar,'folders','Folders','Categories',()=>enterPane('categories')).prepend(makeIcon('folder','#e7ad24'));
   tool(toolbar,'view','','Switch to Filmstrip',()=>changeView(!xpFilm));
   const film=el('nav','redmond-part');film.id='redmond-film';film.setAttribute('aria-label','Filmstrip');
   $('#main').append(film);
   let start=null;
   film.ontouchstart=e=>{start=e.touches[0]?.clientX};
   film.ontouchend=e=>{
    const dx=start-e.changedTouches[0]?.clientX;start=null;
    if(Math.abs(dx)<26||!filtered.length)return;
    e.preventDefault();const tile=film.firstElementChild,at=filtered.findIndex(g=>g.id===presentationId);
    const n=Math.max(1,Math.round(Math.abs(dx)/Math.max(1,tile.offsetWidth+12)));
    state.pane='games';select(filtered[Math.max(0,Math.min(filtered.length-1,at+Math.sign(dx)*n))].id,true);
   };
   const tasks=el('div','xp-tasks');tasks.append(el('h2','','▶  Game Tasks'),actions);
   node('sidebar').querySelector('h2').textContent='My Categories';node('sidebar').prepend(tasks);
   previewPanel.append(summary);
   art.onclick=options.onclick;art.setAttribute('aria-label','Game options');
   new ResizeObserver(()=>{if(presentation===layoutId&&xpFilm)paintFilm()}).observe(film);
  }else{
   title.prepend(node('brand'));tool(title,'fold','','Hide toolbar',()=>{if(zoom){enterPane('games');aquaFold=false}else aquaFold=!aquaFold;syncView();persist()});
   node('window-title').onclick=sendaiOverview;
   tool(toolbar,'folders','☰','Categories',()=>enterPane('categories'));
   tool(toolbar,'games','▥','Columns',()=>enterPane('games'));
   tool(toolbar,'inspect','','Inspect artwork',()=>changeView(true)).append(viewIcon('inspect'));
   tool(toolbar,'favorites','Favorites','Favorites',()=>openFolder(1,'games')).prepend(makeIcon('star'));
   tool(toolbar,'recent','Recently played','Recently played',()=>openFolder(2,'games')).prepend(makeIcon('recent'));
   const group=el('div','aqua-caption');node('shelf').prepend(group);group.append(node('game-title'),summary);
   art.onclick=()=>enterPane('games',!zoom);
  }
 }

 const rows=desktopGameList(layoutId,layoutId==='atlantis'?39:38,(g,index)=>{
  const b=el('button','game '+layoutId+'-row');
  b.dataset.id=g.id;b.tabIndex=-1;
  if(layoutId==='atlantis'&&index%2===1)b.classList.add('atlantis-even');
  const name=el('span',layoutId+'-name');
  if(!xp){const pad=el('span','aqua-pad');pad.setAttribute('aria-hidden','true');name.append(pad)}
  name.append(el('span','game-title',g.title));
  if(showFavoriteStatus(g))name.append(el('span',layoutId+'-star','★'));
  b.append(name,el('span',layoutId+'-date',desktopDateLabel(g.lastPlayed)));
  b.setAttribute('aria-label','Select '+g.title+(g.favorite?', favorite':''));
  b.onfocus=()=>{state.pane='games';if(presentationId!==g.id)select(g.id);syncHints()};
  b.onclick=()=>{state.pane='games';select(g.id,true)};
  b.ondblclick=()=>play(g.id,b);
  b.oncontextmenu=e=>{e.preventDefault();select(g.id);openGame(g.id,b)};
  return b;
 });
function makeIcon(kind,color){const makeIcon=el('span',`${layoutId}-icon `+kind);makeIcon.setAttribute('aria-hidden','true');if(color)makeIcon.style.setProperty('--folder-color',color);if(kind==='recent'){
  makeIcon.innerHTML='<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#6bbffa" stroke="#235687"/><circle cx="12" cy="12" r="9" fill="#fff" stroke="#4080b5"/><path d="M12 4v1M20 12h-1M12 20v-1M4 12h1" stroke="#4080b5" stroke-width="1.4"/><path d="M12 6.5V12l4 2.5" fill="none" stroke="#102e54" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.45" fill="#ea6127"/></svg>';
 }else if(kind!=='folder')makeIcon.textContent=({all:'▦',star:'★',back:'➜',details:'▤',edit:'✎',play:'▶'})[kind]||'';return makeIcon;}
function syncHints(){syncView();const a=$(`#${layoutId}-hint-activate`),b=$(`#${layoutId}-hint-back`),x=$(`#${layoutId}-hint-edit`);if(!a)return;const cats=state.pane==='categories';setLabelText(a.lastElementChild,cats?'Open':'Play');a.disabled=!cats&&!filtered.length;const film=filmActive()&&!cats;
 setLabelText(b.lastElementChild,film?'Details':zoom?'Columns':query?'Clear search':cats?'Games':'Categories');
 x.disabled=!filtered.length;
 const hint=node('hint-view');
 hint.hidden=!!(film||zoom||(cats?xp:!filtered.length));
 if(!xp){
  const label=cats?'Toolbar':'Inspect artwork';
  if(hint.lastElementChild.textContent!==label)hint.lastElementChild.textContent=label;
  hint.classList.toggle('to-toolbar',cats);
 }
}
function focusPane(){
 const cats=$('#'+layoutId+'-categories'),game=rows.current();
 syncView();
 if(filmActive()&&state.pane==='games'){paintFilm();node('film').querySelector('.current')?.focus({preventScroll:true});syncHints();return}
 const target=state.pane==='categories'?cats.querySelector('.current'):game||$('#grid .show-all-matches')||cats.querySelector('.current');
 target?.focus({preventScroll:true});
 if(target&&target===game)rows.reveal();
 else revealCategoryItem(cats.contains(target)?cats:$('#grid'),target);
 syncHints();
}
function openSection(i,pane){openFolder(i>1?i+1:i,pane)}
function openFolder(i,pane=state.pane){
 const s=librarySections().list[i];if(!s)return;
 state.pane=pane;zoom=false;desktopRecent=!!s.recent;favoritesOnly=s.favorite;
 setGenre(s.genre,true);state.pane=pane;rememberFolder();focusPane();persist();
}
function sizeCover(){if(presentation!==layoutId)return;const space=$(`#${layoutId}-art`),w=Math.max(0,Math.min(space.clientWidth-4,(space.clientHeight-4)/1.5));Object.assign($(`#${layoutId}-cover`).style,{width:w+'px',height:w*1.5+'px'});if($('#settings-dialog').open)updateAppearancePreview();}
function edit(){const g=filtered.find(g=>g.id===presentationId);if(g){lastTrigger=rows.current();editGame(g)}}
function targetLabel(g){if(!g)return '—';const shortcut=g.kind==='shortcut'||!!g.intentUri,target=shortcut?(g.intentUri||g.component||g.package||g.action):(g.package||g.component);return (shortcut?'Shortcut':'Android app')+(target?' · '+target:'');}
// Keep a painted preview during a folder change. An old request must never
// replace the latest selection, even when the user immediately reverses.
let pendingCover=null;
function desktopCover(img,g){
 if(!g||gameImageMatches(img,g)){pendingCover=null;return}
 if(pendingCover&&pendingCover.id===g.id&&pendingCover.source===g.image)return;
 pendingCover=null;
 if(!img.naturalWidth||!g.image){
  img.decoding='async';loadGameCover(img,g);return
 }
 const next=new Image(),request=pendingCover={id:g.id,source:g.image};
 next.decoding='async';next.alt='';
 next.onload=next.onerror=()=>{
  next.onload=next.onerror=null;
  if(pendingCover!==request)return;
  pendingCover=null;
  if(presentation!==layoutId||presentationId!==g.id||!img.isConnected)return;
  if(!next.naturalWidth){loadGameCover(img,g);return}
  next.id=img.id;next.style.cssText=img.style.cssText;next.style.visibility='';
  next.setAttribute('aria-label',img.getAttribute('aria-label'));
  img.replaceWith(next)
 };
 next.src=g.image
}
function refreshPreview(){const g=filtered.find(g=>g.id===presentationId),img=$(`#${layoutId}-cover`);img.hidden=!g;desktopCover(img,g);if(g){img.alt='';img.setAttribute('aria-label',g.title+' cover');}else{img.removeAttribute('src');img.removeAttribute('aria-label');img.alt='';}setLabelText($(`#${layoutId}-game-title`),g?.title||'No game selected');const fv=$(`#${layoutId}-favorite-value`);fv.hidden=fv.previousElementSibling.hidden=favoritesOnly;const status=g?.favorite?'yes':g?'no':'none';if(fv.dataset.status!==status)fv.replaceChildren(...(g?.favorite?[makeIcon('star'),document.createTextNode('Yes')]:[document.createTextNode(g?'No':'—')]));const type=$(`#${layoutId}-type-value`);type.textContent=targetLabel(g);type.title=type.textContent;for(const b of document.querySelectorAll(`[data-${layoutId}-game]`))b.disabled=!g;const favorite=$(`#${layoutId}-favorite`);if(fv.dataset.status!==status){fv.dataset.status=status;setFavoriteButton(favorite,g);const star=makeIcon('star');star.classList.toggle('unfilled',!g?.favorite);if(!g?.favorite)star.textContent='☆';favorite.replaceChildren(star,el('span','',g?.favorite?'Favorited':'Favorite'));}const date=rows.current()?.querySelector(`.${layoutId}-date`);if(date)date.textContent=desktopDateLabel(g.lastPlayed);setLabelText($(`#${layoutId}-position`),(g?filtered.findIndex(x=>x.id===g.id)+1:0)+' of '+gameCountLabel(filtered.length)+' · '+desktopLabel());
 setLabelText(node('summary'),g?(xp?desktopLabel():filtered.indexOf(g)+1+' of '+filtered.length)+' · '+desktopDateLabel(g.lastPlayed):'');
 rememberFolder();syncHints();paintFilm();}
function select(id,focus=false){
 rows.select(id);
 refreshPreview();
 if(focus)focusPane();
 queueCarouselSave();
}
function render(){
 const cats=$(`#${layoutId}-categories`),{list,active}=librarySections(),signature=JSON.stringify(list.map(s=>[s.label,searchSummary?searchSectionCount(s.key,0):null]));
 if(cats.dataset.signature!==signature){cats.dataset.signature=signature;cats.replaceChildren(...list.map((s,i)=>{const b=el('button',`${layoutId}-category`);b.append(makeIcon(s.recent?'recent':s.favorite?'star':s.genre?'folder':'all',s.genre?folderColor:null),el('span','',s.label.replace('★ ','')));b.title=s.label;if(searchSummary){const count=searchSectionCount(s.key,0);b.append(el('small','',String(count)));b.classList.toggle('search-no-match',!count);}b.onfocus=()=>{state.pane='categories';syncHints()};b.onclick=()=>openFolder(i,'games');return b;}));}
 [...cats.children].forEach((b,i)=>{const on=i===active;b.classList.toggle('current',on);b.tabIndex=on?0:-1;b.setAttribute('aria-pressed',String(on));});
 setLabelText(node('window-title'),desktopLabel()+(xp?' — Wayfinder':''));
 const order=desktopRecent?'recent':sort;
 [...node('columns').children].forEach((b,i)=>{b.disabled=desktopRecent;b.dataset.arrow=i?(order==='recent'?'▼':''):order==='az'?'▲':order==='za'?'▼':''});
 syncView();
 rows.render();sizeCover();
 select(filtered.some(g=>g.id===presentationId)?presentationId:filtered[0]?.id);
 rows.reveal();
 revealCategoryItem(cats,cats.querySelector('.current'));
 $('#empty').hidden=true;$('#load').hidden=true;
}
function back(){if(!xp&&atlantisBarFocused()){focusPane();return true}if(zoom||(filmActive()&&state.pane==='games')){changeView(false);return true}if(query){query='';$('#search').value='';$('#search').blur();update();focusPane();persist();return true;}enterPane(state.pane==='games'?'categories':'games');return true;}
function handleController(action){
 if(action==='search'&&!xp){zoom=false;aquaFold=false;syncView()}
 if(['search','menu','apps'].includes(action))return false;
 if(document.activeElement?.matches('input,textarea,select')){if(['down','activate','back'].includes(action)){document.activeElement.blur();native?.hideKeyboard?.();state.pane='games';focusPane();return true;}return false;}
 document.body.dataset.input='controller';
 const active=document.activeElement;if(action==='activate'&&active?.matches('button')&&!active.closest(`#grid,#redmond-film,#${layoutId}-categories`)){active.click();return true;}
 if(action==='back'){back();return true;}
 if(filmActive()&&state.pane==='games'&&['left','right'].includes(action)){
  rows.move(action==='left'?'up':'down',null,openFolder,select,focusPane);return true;
 }
 if(action==='left'){enterPane(zoom?'games':'categories');return true;}
 if(action==='right'&&state.pane==='games'){if(!zoom)changeView(true);return true;}
 if((action==='right'||action==='activate')&&state.pane==='categories'){enterPane('games');return true;}
 if(action==='genrePrev'||action==='genreNext'){const {list,active}=librarySections(),n=list.length;openFolder((active+(action==='genreNext'?1:-1)+n)%n);return true;}
 if(['up','down','pageUp','pageDown'].includes(action)){
  rows.move(action,state.pane==='categories'?$('#'+layoutId+'-categories'):null,openFolder,select,focusPane);
  return true;
 }
 const g=filtered.find(g=>g.id===presentationId);if(['activate','edit','favorite'].includes(action)){if(g&&(state.pane==='games'||action==='edit')){if(action==='activate')play(g.id,rows.current());else if(action==='edit')edit();else{toggleFavorite(g.id);focusPane();}}return true;}return false;
}
function init(){
 const title=el('div',`${layoutId}-part`);title.id=`${layoutId}-titlebar`;title.append(makeIcon('folder','#e7ad24'));const label=el('span');label.id=`${layoutId}-window-title`;title.append(label);document.body.prepend(title);
 const toolbar=el('div',`${layoutId}-part`);toolbar.id=`${layoutId}-toolbar`;$('.topbar').prepend(toolbar);
 const cats=el('nav',`${layoutId}-part`);cats.id=`${layoutId}-sidebar`;cats.setAttribute('aria-label','Game categories');cats.append(el('h2','','Categories'));const list=el('div');list.id=`${layoutId}-categories`;cats.append(list);
 const header=el('div',`${layoutId}-part`);header.id=`${layoutId}-columns`;for(const [text,order] of [['Name','az'],['Last played','recent']]){const b=el('button','',text);b.onclick=()=>{sort=order==='az'&&sort==='az'?'za':order;$('#sort').value=sort;update();refreshLayoutControls();persist()};header.append(b);}
 const previewPanel=el('section',`${layoutId}-part`);previewPanel.id=`${layoutId}-preview`;const art=el('div');art.id=`${layoutId}-art`;const img=el('img');img.id=`${layoutId}-cover`;art.append(img);const name=el('h1');name.id=`${layoutId}-game-title`;previewPanel.append(art,name);const dl=el('dl');for(const [key,text] of [['favorite','Favorite'],['type','Type']]){dl.append(el('dt','',text));const dd=el('dd');dd.id=`${layoutId}-`+key+'-value';dl.append(dd);}previewPanel.append(dl);
 const actions=el('div');actions.id=`${layoutId}-actions`;for(const [actionId,text,iconKind,fn] of [['play','Play','play',()=>{if(presentationId)play(presentationId,rows.current())}],['edit','Edit','edit',edit],['favorite','Favorite','star',()=>{if(presentationId)toggleFavorite(presentationId)}]]){const b=el('button');b.id=`${layoutId}-`+actionId;b.setAttribute(`data-${layoutId}-game`,'true');b.append(makeIcon(iconKind),el('span','',text));b.onclick=fn;actions.append(b);}previewPanel.append(actions);
 const footer=el('div',`${layoutId}-part`);footer.id=`${layoutId}-footer`;const pos=el('span');pos.id=`${layoutId}-position`;footer.append(pos);for(const [key,text,action] of [['A','Play','activate'],['B','Categories','back'],['X','Edit','edit'],['Y','Search','search']]){const b=el('button','desktop-hint');b.id=`${layoutId}-hint-`+action;b.append(el('span',`${layoutId}-key `+key.toLowerCase(),key),el('span','',text));b.onclick=()=>{if(action==='edit'){edit();}else if(action==='activate'){if(state.pane==='categories'){enterPane('games');}else if(presentationId)play(presentationId,rows.current());}else if(action==='back')back();else controller(action)};footer.append(b);}if(shelf){const dock=el('div',layoutId+'-part');dock.id=layoutId+'-shelf';dock.append(name,actions);$('#main').append(cats,header,previewPanel,dock,footer);}else $('#main').append(cats,header,previewPanel,footer);
 if(brand){const label=el('div',layoutId+'-part',brand);label.id=layoutId+'-brand';$('.topbar').prepend(label);}
 initTools(toolbar,title,actions,art,previewPanel);
 const hint=el('button','desktop-view-hint');hint.id=layoutId+'-hint-view';
 hint.append(el('span','',xp?'→':''),el('span','',xp?'Filmstrip':'Inspect artwork'));
 hint.onclick=()=>{if(!xp&&state.pane==='categories')atlantisBarControl('left');else changeView(true)};pos.after(hint);
 new ResizeObserver(sizeCover).observe(art);
}

 return {state,leave,openFolder,focus:focusPane,open:openSection,sizeCover,edit,targetLabel,select,render,back,controller:handleController,init};
}
