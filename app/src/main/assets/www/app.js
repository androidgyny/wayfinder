'use strict';
const $=s=>document.querySelector(s);let games=window.GAMES;let genres=[...new Set(games.map(g=>g.genre))].sort();let favoritesOnly=false;let genre='',query='',sort='az',size='comfortable',visible=72,filtered=[],lastTrigger=null;
let searchSummary=null,countedGenres=null,hadSearchCounts=false;
let counts=Object.fromEntries(genres.map(g=>[g,0]));for(const game of games)counts[game.genre]++;
// Keep plain labels stable. Replacing their children invalidates unrelated
// style rules on Android WebView, particularly during held navigation.
function setLabelText(node,value){
 const text=value==null?'':String(value),first=node.firstChild;
 if(first?.nodeType===3&&!first.nextSibling){
  if(first.data!==text)first.data=text
 }else if(first||text)node.replaceChildren(document.createTextNode(text));
}
function el(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e}
for(const g of genres){const b=el('button','genre');b.dataset.genre=g;b.append(el('span','',g),el('span','',counts[g]));$('#genres').append(b)}
function closeMenu(){$('body').classList.remove('menu-open');$('#scrim').hidden=true;$('#menu').setAttribute('aria-expanded','false')}
function setGenre(g,keepFavorites=false){if(!keepFavorites||g||favoritesOnly)desktopRecent=false;if(presentation==='library')alexandria.clear();if(!keepFavorites){tokyoRecent=false;sendaiRecent=false;kyotoRecent=false;}if(presentation==='seattle')seattleBrowse=true;if(!keepFavorites)favoritesOnly=false;const focused=document.activeElement;if(focused?.matches('.genre')&&focused.dataset.genre!==g)focused.blur();genre=g;visible=72;closeMenu();update()}
for(const b of document.querySelectorAll('[data-genre]'))b.addEventListener('click',()=>setGenre(b.dataset.genre));
// Reuse locale rules and search text across updates without retaining removed games.
const compareTitles=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'}).compare;
const searchTitles=new WeakMap();
function searchableTitle(g){const cached=searchTitles.get(g);if(cached?.title===g.title)return cached.text;const text=normalize(g.title);searchTitles.set(g,{title:g.title,text});return text;}
function normalize(s){return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
// These layouts mount only a small deck or a window of nearby cards.
// Deferring them again can leave visible covers blank in Android WebView
// until another scroll. Full lists still need lazy loading.
const immediateCoverLayouts=new Set(['vienna','prague','berlin','cannes','copenhagen','dashboard','portland','taipei']);
// A missing local cover should not leave a blank tile. Preserve the saved
// URL so a restored file or an edit can take effect on the next render.
// Only use the native list cache for small, fixed-size artwork. A preview
// that can grow into the selected cover must keep the full source.
function userArtworkPath(src){return /^user\/[a-zA-Z0-9-]+\.(?:jpg|png)$/i.test(src)}
function listArtwork(src){
 return location.hostname==='appassets.androidplatform.net'&&userArtworkPath(src)?src+'?size=list':src
}
function gameImageMatches(img,g){
 return img.getAttribute('src')===g.image||
  (img.dataset.failedCover===g.image&&img.getAttribute('src')==='icon/'+g.package)
}
function loadGameCover(img,g){
 const source=g.image,icon=g.package?'icon/'+g.package:'';
 delete img.dataset.failedCover;
 img.style.visibility='';
 img.onerror=()=>{
  img.onerror=null;
  if(icon&&source!==icon&&img.getAttribute('src')===source){
   img.dataset.failedCover=source;
   img.src=icon
  }else img.style.visibility='hidden'
 };
 img.src=source||icon
}
// A category switch can keep the grid slots, including keyboard focus.
// All click, edit and context handlers must follow the record in the slot.
const gridBindings=new WeakMap();
function card(g){const b=el('button','game');b.dataset.id=g.id;b.setAttribute('aria-label','Play '+g.title);const cover=el('div','cover'),im=(presentation==='cupertino'&&takeFlowImage(g))||(presentation==='vienna'&&takeViennaImage(g))||el('img');
 im.alt='';im.width=480;im.height=720;
 if(presentation==='cupertino'){im.loading='eager';im.decoding='auto';im.fetchPriority='auto'}
 else if(immediateCoverLayouts.has(presentation)){im.loading='eager';if(presentation==='prague')im.decoding='async'}
 else{im.loading='lazy';im.decoding='async';}
 if(!gameImageMatches(im,g))loadGameCover(im,g);cover.append(im);b.append(cover,el('span','game-title',g.title),el('span','game-genre',g.genre));b.addEventListener('click',()=>{if(document.body.dataset.menuButtons==='selected'&&document.body.dataset.input==='touch'&&['dashboard','library','seattle'].includes(presentation)&&menuTouchId!==g.id){menuTouchId=g.id;controllerFocus(b,true);return}if(presentation==='prague'){pragueClick(g,b);return}if(presentation==='vienna'){viennaClick(g,b);return}if(presentation!=='dashboard'&&presentation!=='library'&&presentation!=='seattle'&&presentationId!==g.id){selectPresentation(g.id);return}play(g.id,b)});b.addEventListener('contextmenu',e=>{e.preventDefault();if(presentation==='kyoto')kyotoContext(g.id);else openGame(g.id,b)});const edit=el('span','card-edit','•••');edit.setAttribute('role','button');edit.setAttribute('aria-label','Options for '+g.title);edit.tabIndex=0;edit.addEventListener('click',e=>{e.stopPropagation();openGame(g.id,b)});edit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openGame(g.id,b)}});b.append(edit);syncFavoriteCard(b,g);
 if(presentation==='library'||presentation==='dashboard'||presentation==='bend'||presentation==='rochester'||presentation==='portland'){
  const title=b.querySelector('.game-title'),genreLabel=b.querySelector('.game-genre');
  gridBindings.set(b,next=>{
   if(g.id!==next.id){
    if(menuTouchId===b.dataset.id)menuTouchId=null;
    if(!b.classList.contains('bend-case'))b.classList.remove('controller-selected','presentation-selected');
    b.style.removeProperty('--cover-glow-rgb');
    b.dataset.id=next.id;
   }
   g=next;
   setLabelText(title,g.title);setLabelText(genreLabel,g.genre);
   edit.setAttribute('aria-label','Options for '+g.title);
   // Never show the previous game's bitmap while the new URL is loading.
   if(im.getAttribute('src')!==g.image||im.dataset.failedCover||im.style.visibility==='hidden'){
    im.removeAttribute('src');loadGameCover(im,g)
   }
   syncFavoriteCard(b,g)
  })
 }
 return b
}
// Keep the focused card and decoded covers mounted across Launchbiz refreshes.
// Snapshot values because editing and favoriting can mutate the same record.
const libraryCards=new WeakMap();
function libraryCard(g,slot){
 const button=slot||card(g);
 if(slot)gridBindings.get(button)(g);
 libraryCards.set(button,{id:g.id,title:g.title,genre:g.genre,image:g.image,package:g.package,favorite:g.favorite,img:button.querySelector('img')});
 return button
}
function currentLibraryCard(button,g){
 const old=libraryCards.get(button);
 return old&&old.id===g.id&&old.title===g.title&&old.genre===g.genre&&old.image===g.image&&
  old.package===g.package&&old.favorite===g.favorite&&!old.img.dataset.failedCover&&old.img.style.visibility!=='hidden'
}
// Move directly between cards before removing surplus rows. Blurring first
// makes WebView restyle every tile twice as focus leaves and re-enters.
function handOffGridFocus(grid,slots,count){
 const active=document.activeElement,card=active?.closest('#grid .game');
 if(!card||!grid.contains(card))return;
 if(document.body.dataset.input==='controller'&&(presentation!=='dashboard'||dashboard.pane==='games')){
  for(let i=0;i<count;i++){
   if(slots[i].dataset.id===presentationId){
    if(active!==slots[i])slots[i].focus({preventScroll:true});
    return
   }
  }
 }
 if(card.dataset.id!==presentationId)active.blur()
}
function renderGrid(){
 if(presentation!=='library'){renderPresentation();return}
 const grid=$('#grid'),count=Math.min(visible,filtered.length);
 if(grid.firstChild&&!libraryCards.has(grid.firstChild))grid.replaceChildren();

 const existing=Math.min(count,grid.childElementCount);
 let button=grid.firstElementChild;
 for(let i=0;i<existing;i++){
  const next=button.nextElementSibling;
  if(!currentLibraryCard(button,filtered[i]))libraryCard(filtered[i],button);
  button=next
 }
 if(count>existing){
  const fragment=document.createDocumentFragment();
  for(let i=existing;i<count;i++)fragment.append(libraryCard(filtered[i]));
  grid.append(fragment)
 }
 handOffGridFocus(grid,grid.children,count);
 while(grid.childElementCount>count)grid.lastElementChild.remove();
 $('#load').hidden=visible>=filtered.length;
 $('#shown').textContent=filtered.length?'Showing '+count.toLocaleString()+' of '+filtered.length.toLocaleString()+' games':'';
 $('#empty').hidden=filtered.length!==0
}
let urlTimer;
function stateURL(){
 // Android restores the library from the saved view. Coalesce the secondary
 // URL mirror during rapid navigation, keeping browser links synchronous.
 if(!native)return writeStateURL();
 clearTimeout(urlTimer);urlTimer=setTimeout(writeStateURL,150)
}
function writeStateURL(){const p=new URLSearchParams();if(genre)p.set('genre',genre);if(favoritesOnly)p.set('favorites','1');if(query)p.set('q',query);if(sort!=='az')p.set('sort',sort);if(size!=='comfortable')p.set('size',size);try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:''))}catch{}}
function orderGames(items,gameOrder){
 let compare,order=gameOrder;
 if(presentation==='oxford'){order='az';compare=(a,b)=>compareTitles(a.title,b.title)}
 else if(gameOrder==='recent'||presentation==='ithaca'&&ithacaLevel==='games'&&ithacaScope==='recent'||
         presentation==='tacoma'&&tacomaPage===1||(presentation==='hongkong'&&hongkongRecent||dawnRecent())||
         presentation==='cambridge'&&cambridgeSection==='recent'||presentation==='ulm'&&ulmLevel==='games'&&ulmSection==='recent'){
  order='recent';compare=(a,b)=>(b.lastPlayed||0)-(a.lastPlayed||0)||a.title.localeCompare(b.title);
 }else{
  const direction=gameOrder==='za'?-1:1;
  compare=(a,b)=>(gameOrder==='favorites'?Number(b.favorite===true)-Number(a.favorite===true):0)||direction*compareTitles(a.title,b.title);
 }
 if(items.length>=256&&items.length===games.length){
  return orderFullLibrary(items,order,compare);
 }
 return items.sort(compare);
}
function update(){if(presentation==="library")alexandria.prepare();taipeiFilters();portlandFilters();refreshSearchSummary();stopCarouselMotion();rememberCategoryPlace();preserveListSearchPosition();ithacaFilters();tacomaFilters();ulmApplyFilter();cambridgeApplyFilter();const terms=normalize(query).trim().split(/\s+/).filter(Boolean);const mtRecent=monterey.history();const inHistory=dawnRecent()||presentation==="tokyo"&&tokyoRecent||presentation==="sendai"&&sendaiRecent||presentation==="kyoto"&&kyotoRecent;filtered=(inHistory?sendaiHistory():games).filter(g=>(!(desktopRecent||mtRecent)||g.lastPlayed>0)&&(presentation!=="library"||alexandria.matches(g))&&(presentation!=='ithaca'||ithacaLevel!=='games'||ithacaScope!=='recent'||g.lastPlayed>0)&&(presentation!=='tacoma'||tacomaPage!==1||g.lastPlayed>0)&&(presentation!=='hongkong'||!hongkongRecent||g.lastPlayed>0)&&(presentation!=='cambridge'||cambridgeSection!=='recent'||g.lastPlayed>0)&&(presentation!=='ulm'||ulmLevel!=='games'||ulmSection!=='recent'||g.lastPlayed>0)&&((presentation==='osaka'||presentation==='monterey')&&query||(!favoritesOnly||g.favorite===true)&&(!genre||g.genre===genre))&&terms.every(t=>searchableTitle(g).includes(t)));const gameOrder=desktopRecent||mtRecent?"recent":presentation==="sendai"?sendaiOrder():sort;if(!inHistory)filtered=orderGames(filtered,gameOrder);const restoredPlace=prepareCategoryPlace();const title=$('#title'),label=sectionLabel();
 if(title.firstChild?.nodeType===3&&title.lastElementChild?.classList.contains('heading-dot')){
  if(title.firstChild.data!==label)title.firstChild.data=label
 }else title.replaceChildren(document.createTextNode(label),el('span','heading-dot','.'));setLabelText($('#subline'),genre?'Explore this category.':'Choose a game to play.');setLabelText($('#total'),filtered.length.toLocaleString());setLabelText($('#result'),filtered.length.toLocaleString()+' '+(filtered.length===1?'game':'games')+(query?' found':''));for(const b of document.querySelectorAll('[data-genre]')){const active=!favoritesOnly&&b.dataset.genre===genre;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}$('#active-filter').hidden=!query&&!genre&&!favoritesOnly;setLabelText($('#filter-text'),[favoritesOnly?'Favorites':genre,query?'“'+query+'”':''].filter(Boolean).join(' / '));renderGrid();restoreCategoryPlace(restoredPlace);syncFavoritesUI();syncSearchFeedback();if(presentation==="library")alexandria.sync();revealActiveCategory();stateURL();keyboardShelf.sync()}
function librarySearchFocused(){return document.activeElement?.matches('#search,#ulm-search');}
function emptySearchTarget(){
 // The message may be rebuilt when the IME closes. Focus a stable container.
 const target=[$('#grid .show-all-matches'),!query&&$('#bath-tabs .current'),$('#empty'),$('#grid'),$('#main')].find(n=>focusableControl(n)&&n.clientHeight);
 if(target&&!target.matches('button'))target.tabIndex=-1;
 return target;
}
// Search can replace a whole screen (Home, stack desk, directory). Keep the
// originating control for the duration of a controller search only.
let padSearchOrigin=null;
function rememberPadSearch(){
 const node=document.activeElement;
 if(query||librarySearchFocused()||presentation==='tacoma')return;
 const origin=padSearchOrigin={mode:presentation,node,game:node.closest('.game')?.dataset.id,
  left:node.parentElement?.scrollLeft,top:node.parentElement?.scrollTop};
 switch(presentation){
  case 'dashboard':
   if(boxer.home)origin.home={pane:dashboard.pane,id:boxer.id,group:boxer.group,tool:boxer.tool};
   break;
  case 'ithaca':if(ithacaLevel!=='games')origin.wheel=[ithacaLevel,ithacaScope,ithacaIndex];break;
  case 'paloalto':if(stackDesk)origin.stack=stackDesk[stackCursor]?.key;break;
  case 'ulm':if(ulmLevel==='categories')origin.category=ulmCategoryKey;break;
  case 'taipei':if(!taipeiShelf)origin.category=taipeiCategory;break;
  case 'portland':if(!portlandShelf)origin.category=portlandCategory;break;
  case 'redmond':origin.pane=redmondBrowser.state.pane;break;
  case 'atlantis':origin.pane=atlantisBrowser.state.pane;break;
  case 'hongkong':origin.pane=hongkongPane;break;
 }
}
function restorePadSearch(){
 const from=padSearchOrigin;padSearchOrigin=null;
 if(!from||from.mode!==presentation)return;
 const {node,home,wheel,stack,category,pane}=from;
 if(home){
  boxerSetHome(true);boxer.id=home.id;boxer.group=home.group;boxer.tool=home.tool;
  dashboard.pane=home.pane;renderDashboard();dashboardFocus();persist();return;
 }
 if(wheel){
  [ithacaLevel,ithacaScope,ithacaIndex]=wheel;
  update();ithacaFocus();refreshApplicableAppearanceControls();persist();return;
 }
 if(stack){
  stackShowDesk();const index=stackDesk.findIndex(s=>s.key===stack);
  if(index>=0){stackCursor=index;stackPaintDesk()}return;
 }
 if(category!==undefined){
  if(presentation==='ulm'){ulmLevel='categories';ulmCategoryKey=category}
  if(presentation==='taipei'){taipeiShelf=false;taipeiCategory=category}
  if(presentation==='portland'){portlandShelf=false;portlandCategory=category}
  update();focusStartupGame();persist();
  if(presentation==='taipei'&&node.matches('.dawn-open')){
   controllerFocus($('#grid .dawn-open'),true);return;
  }
 }
 if(presentation==='redmond'){redmondBrowser.state.pane=pane;redmondFocus()}
 if(presentation==='atlantis'){atlantisBrowser.state.pane=pane;atlantisFocus()}
 if(presentation==='hongkong'){hongkongPane=pane;hongkongFocus()}
 if(node===document.body||!focusableControl(node)||node.closest('dialog')||
    (from.game&&node.closest('.game')?.dataset.id!==from.game))return;
 const box=node.getBoundingClientRect();
 if(!box.width||!box.height)return;
 node.parentElement.scrollLeft=from.left;node.parentElement.scrollTop=from.top;
 controllerFocus(node,true);
}
function dismissLibrarySearch(){
 if(presentation==='tacoma')return tcEndSearch();
 const field=document.activeElement;
 field.blur();
 native?.hideKeyboard?.();
 if(presentation==='ulm')ulmSearchOpen=false;
 if(presentation==='tacoma')tacomaHeader(false);
 const changed=!!query;
 query='';field.value='';$('#search').value='';
 if(changed||presentation==='ulm'){update();persist();}
 if(presentation==='redmond')redmondFocus();
 else if(presentation==='atlantis')atlantisFocus();
 const target=['redmond','atlantis'].includes(presentation)?document.activeElement:libraryFocusTarget(controllerGameId||presentationId);
 if(target&&target!==field)controllerFocus(target,true);
 else controllerFocus(emptySearchTarget(),true);
 restorePadSearch();
 return true;
}
function focusSearchResult(target){
 document.activeElement.blur();
 native?.hideKeyboard?.();
 controllerFocus(target,true);
}
$('#search').addEventListener('input',e=>{query=e.target.value;visible=72;update()});$('#sort').addEventListener('change',e=>{sort=e.target.value;visible=72;update();persist()});
function reset(){desktopRecent=false;alexandria.clear();tokyoRecent=false;hongkongRecent=false;favoritesOnly=false;genre='';query='';$('#search').value='';visible=72;update()};$('#clear').addEventListener('click',reset);$('#reset').addEventListener('click',reset);
function appendLibraryPage(focus){const start=visible;visible+=72;const fragment=document.createDocumentFragment();for(const g of filtered.slice(start,visible))fragment.append(libraryCard(g));$('#grid').append(fragment);$('#load').hidden=visible>=filtered.length;$('#shown').textContent='Showing '+Math.min(visible,filtered.length).toLocaleString()+' of '+filtered.length.toLocaleString()+' games';const first=$('#grid').children[start];if(focus&&first)first.focus({preventScroll:true})}
$('#load').addEventListener('click',()=>appendLibraryPage(true));
new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting&&presentation==='library'&&visible<filtered.length&&!topDialog())appendLibraryPage(false);
},{rootMargin:'0px 0px 75% 0px'}).observe($('#load'));
function setSize(s){size=s;const mobile=window.innerWidth<760;const w={compact:mobile?115:140,comfortable:mobile?145:180,large:mobile?190:235}[s];$('#grid').style.setProperty('--cover',w+'px');for(const b of document.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',String(b.dataset.size===s));if(presentation==='taipei')syncDawnDensity();if(presentation==='dashboard')renderDashboard();stateURL()};for(const b of document.querySelectorAll('[data-size]'))b.addEventListener('click',()=>setSize(b.dataset.size));window.addEventListener('resize',()=>setSize(size));
// Touch menus pass the tapped game explicitly, even when it was not focused.
function openGame(id,trigger){
 if(topDialog())return;
 const game=libraryShelf().find(g=>g.id===id)||filtered.find(g=>g.id===id);
 if(!game)return;
 if(presentation==='prague'&&trigger?.closest('.prague-column')){
  pragueActivate(trigger.closest('.prague-column').dataset.category);pragueSelect(id,false,true)
 }else if(librarySelectedId()!==id)librarySelectGame(game);
 sendaiOptionsPanel('game',game,trigger)
}
$('#menu').addEventListener('click',()=>{const open=!document.body.classList.contains('menu-open');document.body.classList.toggle('menu-open',open);$('#scrim').hidden=!open;$('#menu').setAttribute('aria-expanded',String(open))});$('#scrim').addEventListener('click',closeMenu);
$('#about').addEventListener('click',()=>{showDialog('#about-dialog')});$('#close-about').addEventListener('click',()=>hideDialog('#about-dialog'));$('#about-dialog').addEventListener('close',()=>{document.body.style.overflow=''});
document.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;
 if(!topDialog()&&librarySearchFocused()&&!e.defaultPrevented){
  const action={ArrowDown:'down',ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',Enter:'activate',Escape:'back'}[e.key];
  if(action&&keyboardShelf.navigate(action)){e.preventDefault();return}
 }
 if(!topDialog()&&librarySearchFocused()&&['Enter','ArrowDown','Escape'].includes(e.key)){
  e.preventDefault();controller(e.key==='Escape'?'back':e.key==='Enter'?'activate':'down');return;
 }
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!topDialog()&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('#about-dialog').open){e.preventDefault();controller('search')}if(e.key==='Escape')closeMenu()});

let presentation="library",presentationId=null,seattleBrowse=false;
let palette="portal",soundEnabled=true,soundScheme="standard",quietTerminal=false,effectsVolume=100,artFit="cover",lastSoundAt=0;
let draft=null,draftIsNew=false,installedApps=[],toastTimer,restoring=false;
const native=window.Portal;
let categoryOrder=[];
function loadCategoryOrder(){try{const value=native?.categoryOrder?JSON.parse(native.categoryOrder()):categoryOrder;categoryOrder=Array.isArray(value)?value.filter(n=>typeof n==='string'):[]}catch{categoryOrder=[]}}
loadCategoryOrder();
function orderedCategories(names){const ranks=new Map(categoryOrder.map((name,i)=>[name,i]));return [...names].sort((a,b)=>(ranks.get(a)??Infinity)-(ranks.get(b)??Infinity)||compareTitles(a,b));}

$('#app-version').textContent='WAYFINDER'+(native?.appVersion?' · '+native.appVersion():'');
let navigationFeedback=null,lastFeedbackList=null,lastFeedbackLayout='';
function legacySoundScheme(view){
 if(view.presentation==='dashboard'&&view.dashboardOptions?.sounds==='durango')return 'pulse';
 if(view.presentation==='sendai'&&view.sendaiOptions?.sounds==='soft')return 'soft';
 return 'standard';
}
function setEffectsVolume(value){
 effectsVolume=Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value/10)*10)):100;
 $('#effects-volume').value=String(effectsVolume);
 native?.setEffectsVolume?.(effectsVolume)
}
function setSoundScheme(value,quiet=false){
 // Legacy Soft uses Soft Terminal's samples with a quieter playback profile.
 quietTerminal=value==='soft'||(value==='standard'&&quiet===true);
 if(value==='soft')value='standard';
 const selector=$('#sound-scheme');
 selector.value=value;
 soundScheme=selector.value||'standard';
 selector.value=soundScheme;
 $('#terminal-level-row').hidden=soundScheme!=='standard';
 $('#terminal-level').value=quietTerminal?'quiet':'normal';
 const ticks=$('#hongkong-feedback');
 if(ticks)ticks.parentElement.hidden=soundScheme!=='standard'||quietTerminal;
}
// Pulse keeps its original asset names so existing views and builds agree.
function schemeCue(name){
 if(soundScheme==='standard')return null;
 const prefix=soundScheme==='pulse'?'durango':soundScheme;
 return prefix+'-'+name;
}
function effect(name){
 if(navigationFeedback&&(name==='move'||name==='page')){
  if(name==='page'||!navigationFeedback.sound)navigationFeedback.sound=name;
  return;
 }
 const now=performance.now(),feedback=window.interactionFeedback;
 const gap=['press','glide'].includes(soundScheme)&&name==='move'?120:name==='move'&&(soundScheme==='signal'||feedback?.enabled())?95:65;
 if(!soundEnabled||!effectsVolume||restoring||!native?.sound||(now-lastSoundAt<gap&&name!=='launch'))return;
 lastSoundAt=now;
 const cue=schemeCue(name);
 if(cue){native.sound(cue);return;}
 if(quietTerminal&&native.sendaiSound){native.sendaiSound(name);return;}
 if(presentation==='hongkong'&&cognateOptions.feedback==='on'&&native.sendaiSound&&['page','move','select'].includes(name)){native.sendaiSound(name);return;}
 if(feedback&&(name==='move'||name==='page'))feedback.navigationSound(name);
 else native.sound(name);
}
const palettes=['ivory','nightpaper','newsprint','lcd','ampere','commander','alloy','print','printnight','enamel','notebook','slateblue','pearl','starship','luna','platinum','daylight','felt','claret','ink','portal','hacker','pink','amber','cyan','violet','parchment','midnight','seaglass','terracotta','graphite'];
function syncSystemBarColor(){
 if(!native?.setThemeColor)return;
 const drawer=$('#apps-drawer');
 if(presentation==='sendai'&&!drawer.open){
  const style=getComputedStyle(document.body);
  const art=style.getPropertyValue('--sd-art');
  const base=art?'#'+art.split(',').map(v=>Math.round(Number(v)*.22).toString(16).padStart(2,'0')).join(''):style.getPropertyValue('--sd-deep').trim()||'#051d56';
  native.setThemeColor(base);return;
 }
 if(presentation==='taipei'&&!drawer.open){native.setThemeColor(taipeiShelf?taipeiSurfaces[taipeiOptions.surface]:taipeiPalettes[taipeiOptions.palette][0]);return;}
 if(presentation==='portland'&&!drawer.open){
  const style=getComputedStyle(document.body);
  const ground=(style.getPropertyValue('--chicago-ground').trim()||style.getPropertyValue('--pl-paper').trim());
  if(/^#[0-9a-f]{6}$/i.test(ground)){native.setThemeColor(ground);return;}
 }
 const surface=presentation==='redmond'?$('#redmond-titlebar'):['hongkong','paloalto','portland'].includes(presentation)?$('.topbar'):document.body;
 const rgb=(drawer.open?getComputedStyle(drawer,'::backdrop'):getComputedStyle(surface)).backgroundColor.match(/[\d.]+/g);
 if(rgb?.length>=3)native.setThemeColor('#'+rgb.slice(0,3).map(v=>Math.round(Number(v)).toString(16).padStart(2,'0')).join(''));
}
function setPalette(value){if(value==='porcelain'||value==='ricepaper')value='parchment';palette=palettes.includes(value)?value:'portal';syncAppearanceStyles();$('#palette').value=palette;updateInterfaceContrast();updateBackgroundPalette();syncSystemBarColor();if(isShowcase())drawBladeSurfaces();persist()}
function setArtFit(value){artFit=value==='contain'?'contain':'cover';syncAppearanceStyles();$('#art-fit').value=artFit;persist()}
function toast(message,duration=5000){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,duration)}
let navigationSaveDeferred=false;
function persist(){if(navigationSaveDeferred){queueCarouselSave();return;}rememberCategoryPlace();trimCategoryHistory();clearTimeout(carouselSaveTimer);if(native&&!restoring&&!window.appearanceAudition)native.saveView(JSON.stringify({...alexandria.state(),taipei:taipeiState(),taipeiOptions,portland:portlandState(),chicagoOptions,blades:blades.state(),dashboardOptions,montereyState:monterey.state(),montereyOptions:monterey.prefs(),osakaState:osaka.state(),osakaOptions:osaka.prefs(),flagstaffSky:flagstaff.sky,brusselsOptions,cannesOptions,sendaiOptions,tokyoOptions,tokyoRecent,afterglowOptions,kyotoOptions,kyotoRecent,smitchishDark,smitchishSoftFocus:true,sendaiIcons:[...sendaiAssignments],sendaiColors:[...sendaiColors],sendaiHidden:[...sendaiHidden],sendaiOrders:[...sendaiOrders],sendaiRecent,desktopRecent,xpFilm,aquaFold,galleryWall,rochesterOptions,sedonaOptions,bendShelfCount,bendLight,ithacaLevel,ithacaScope,ithacaIndex,tacomaPage,tacomaCategory,tacomaInside,tacomaState:tcSave(),hongkongView,hongkongTone,cognateOptions,hongkongRecent,terminalPalette,appIconPack,lastIconPack,categoryPlaces,cambridgeArtwork,cambridgeSection,cambridgePane,cambridgePositions,ulmArtwork,ulmLarge,ulmLevel,ulmSection,ulmPositions,ulmSlots,ulmCategoryKey,coverShadow,coverBorder,interfaceContrast,titleWeight,favoritesOnly,genre,query,sort,size,palette,presentation,presentationId,seattleBrowse,rainOptions,rainState:rain.save(),copenhagenIds:cph.home?.ids??copenhagenIds,copenhagenKept,pragueKey,praguePositions,pragueBoard,pragueOptions,viennaKey,viennaPositions,soundEnabled,soundScheme,quietTerminal,effectsVolume,batteryPercentage,interactionEnabled:$('#interaction-enabled').checked,artFit,typography,coverGlow,backdrop,backgroundDim,backgroundColor,selectionStyle,cupertinoReflections,cupertinoSpacing,berlinCoverSize,kyotoTitlePlacement,cupertinoTitlePlacement,viennaSeparators,coverCorners,coverBrightness,menuButtons,appearancePresets,visible,scroll:window.scrollY,focus:presentation!=='library'?presentationId:document.activeElement?.closest('.game')?.dataset.id||lastTrigger?.dataset.id||null}))}
window.saveView=persist;
function rebuildGenres(){genres=orderedCategories(new Set(games.map(g=>g.genre)));counts=Object.fromEntries(genres.map(g=>[g,games.filter(x=>x.genre===g).length]));$('#genres').replaceChildren();for(const g of genres){const b=el('button','genre');b.dataset.genre=g;b.append(el('span','',g),el('span','',counts[g]));b.addEventListener('click',()=>setGenre(g));$('#genres').append(b)}$('.all>span:last-child').textContent=games.length.toLocaleString();$('.genre-label>span').textContent=genres.length;$('#category-options').replaceChildren(...['',...genres].map(g=>{const o=el('option');o.value=g;o.textContent=g||'All categories…';return o}));if(genre&&!genres.includes(genre))genre=''}
function reloadLibrary(wasEmpty=!games.length){
 // Raincheck owns its home selection when it rebuilds its shelves.
 const firstGame=wasEmpty&&!query&&presentation!=='seattle';
 const focusId=document.activeElement?.closest('#grid .game')?.dataset.id;if(native)games=JSON.parse(native.library());
 if(firstGame&&games.length){if(presentation==='library')alexandria.clear();
  genre='';favoritesOnly=false;presentationId=games[0].id;
  if(presentation==='tacoma'){tacomaPage=2;tacomaCategory='';tacomaInside=true}
  // An empty category, directory or Recent page can't contain the first save.
  if(presentation==='cambridge')cambridgeSection='all';
  if(presentation==='ulm'){ulmSection=ulmCategoryKey='all';ulmLevel='games'}
  if(presentation==='ithaca'){ithacaScope='all';ithacaLevel='games';ithacaIndex=0}
  if(presentation==='portland'){portlandCategory=null;portlandShelf=true}
  if(presentation==='hongkong')hongkongRecent=false;
  if(presentation==='sendai')sendaiRecent=false;
  if(presentation==='prague')pragueKey='genre:'+games[0].genre;
  if(presentation==='vienna')viennaKey='genre:'+games[0].genre;
  if(presentation==='kyoto')kyotoRecent=false;
  if(presentation==='tokyo')tokyoRecent=false;
  if(presentation==='taipei'){taipeiCategory='all';taipeiShelf=true}
 }
 rebuildGenres();update();
 if(firstGame&&games.length&&!topDialog())librarySelectGame(games[0]);
 else if(focusId)controllerFocus(libraryFocusTarget(focusId),true);persist();window.dispatchEvent(new Event('librarychange'))}
let brusselsDispatch=null;
function play(id,trigger){
 padSearchOrigin=null;
 if(presentation==='seattle')presentationId=id;
 if(!native){toast('Launching is available in the Android app');return}
 const key=String(id),brussels=presentation==='brussels';
 if(brussels){
  const now=performance.now();
  if(brusselsDispatch?.id===key&&now-brusselsDispatch.at<250)return;
  brusselsDispatch={id:key,at:now};
 }
 lastTrigger=trigger||lastTrigger;effect('launch');persist();
 // An accepted launch must survive selection changes and animation cleanup.
 native.launch(key);
 if(brussels)window.animateBrusselsLaunch?.();
}
function topDialog(){return [...document.querySelectorAll('dialog[open]')].sort((a,b)=>(a._openedOrder||0)-(b._openedOrder||0)).pop()}
function focusableControl(node){return !!node&&node.isConnected&&!node.disabled&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden'&&!node.closest('[inert]')&&!node.closest('details:not([open]) > :not(summary)')}
function libraryFocusTarget(preferredId){
 if(presentation==='monterey'&&$('#mt-stage'))return monterey.target();
 if(presentation==='osaka'&&$('#os-stage'))return $('#os-stage.detail #os-start')||$('#os-screen .sel')||$('#grid .show-all-matches')||$('#os-brand');
 if(presentation==='redmond'&&xpFilm&&redmondBrowser.state.pane==='games'&&document.body.hasAttribute('data-film')&&!document.body.classList.contains('input-compact'))return $('#redmond-film .current')||$('#search');
 if(presentation==='paloalto'&&stackDesk)return $('#paloalto-tabs .current');
 if(presentation==='paloalto'&&!filtered.length&&games.length&&!query)return $('#paloalto-hints button:nth-child(2)');
 if(presentation==='seattle')return $('#grid .rc .on')||$('#search');
 if(!filtered.length&&presentation==='taipei'&&taipeiShelf)return $('#taipei-back');
 if(!filtered.length&&presentation==='tacoma'&&(!tacomaDirectory()||!games.length))return tacomaEmptyTarget();
 if(presentation==='dashboard'&&dashboard.pane!=='games')return dashboardTarget()||$('#dashboard-categories .current');
 const preferred=preferredId?[...document.querySelectorAll('#grid .game')].find(n=>n.dataset.id===preferredId):null;
 return [presentation==='rochester'&&rochesterPane==='tabs'?$('#rochester-tabs .current'):null,presentation==='brussels'&&brusselsPane==='tabs'?$('#brussels-tabs .current'):null,presentation==='florence'&&florencePane==='tabs'?$('#florence-tabs .current'):null,presentation==='bend'&&bendPane==='tabs'?$('#bend-tabs .current'):null,presentation==='manhattan'&&manhattanPane==='tabs'?$('#manhattan-tabs .current'):null,presentation==='hongkong'&&hongkongPane==='tabs'?$('#hongkong-tabs .current'):null,presentation==='sedona'&&sedonaPane==='tabs'?$('#sedona-tabs .current'):null,isShowcase()&&showcasePane==='tabs'?$(presentation==='milan'?'#showcase-heading':'#showcase-tabs .current'):null,presentation==='bath'&&bathPane==='tabs'?$('#bath-tabs .current'):null,presentation==='atlantis'&&atlantisBrowser.state.pane==='categories'?$('#atlantis-categories .current'):null,presentation==='sanfrancisco'&&sanfranciscoPane==='categories'?$('#sanfrancisco-categories .current'):null,presentation==='redmond'&&redmondBrowser.state.pane==='categories'?$('#redmond-categories .current'):null,presentation==='abbotsford'&&abbotsfordPane==='categories'?$('#abbotsford-categories .current'):null,presentation==='abbotsford'&&!filtered.length?$('#abbotsford-categories .current'):null,presentation==='cambridge'&&cambridgePane==='categories'?$('#cambridge-categories .current'):null,preferred,$('#grid .presentation-selected'),$('#grid .controller-selected'),$('#grid .ulm-selected'),$('#grid .expanded .vienna-heading'),$('#grid .expanded .prague-heading'),$('#grid .game'),$('#ulm-back'),$('#category-current'),$('#search')].find(focusableControl);
}
function dialogControls(dialog){return [...dialog.querySelectorAll('button,input,textarea,select,summary,a[href],#artwork-preview-image,[data-wayfinder-menu]')].filter(focusableControl)}
function showDialog(id){
 cancelPageTrigger();cancelSendaiBumper();cancelSendaiEdit();
 ithacaStop();
 window.interactionFeedback?.cancel();window.cancelButtonPresses?.();
 finishCopenhagenDrag(true);stopCarouselMotion();effect('select');const dialog=$(id);if(dialog.open)return;
 dialog._returnFocus=document.activeElement;dialog._returnGame=document.activeElement?.closest('.game')?.dataset.id;
 dialog._returnApp=document.activeElement?.closest('.drawer-item')?.querySelector('.drawer-app')?.dataset.package;dialog._returnPinned=document.activeElement?.closest('.pinned-app')?.dataset.package;
 dialog._openedOrder=window.dialogOrder=(window.dialogOrder||0)+1;
 dialog.showModal();document.body.style.overflow='hidden';if(id==='#settings-dialog')window.settingsOpened?.();if(id==='#apps-drawer')syncSystemBarColor();
}
function hideDialog(id){
 const dialog=$(id);if(!dialog.open)return;dialog.close();if(id==='#apps-drawer')syncSystemBarColor();native?.hideKeyboard?.();const parent=topDialog();if(!parent)document.body.style.overflow='';
 if(id==='#sendai-side'&&!parent&&dialog._game&&dialog._game.id!==dialog._source){
  librarySelectGame(dialog._game);
  return
 }
 let target=dialog._returnFocus;
 if(!focusableControl(target)&&!parent&&dialog._returnPinned)target=[...document.querySelectorAll('#seattle-apps .pinned-app')].find(n=>n.dataset.package===dialog._returnPinned);
 if(!focusableControl(target)&&parent?.id==='apps-drawer'&&dialog._returnApp){const app=[...parent.querySelectorAll('.drawer-app')].find(n=>n.dataset.package===dialog._returnApp);target=app;}
 // A preset can rebuild the original card while a dialog is open. Body has a
 // bounding box but is not a usable controller focus destination.
 if(target===document.body||target===document.documentElement||!focusableControl(target)||(parent&&!parent.contains(target))){
  // Restoring the search input after an empty result reopens the keyboard
  // and turns the category shoulder buttons into typing controls.
  target=parent?dialogControls(parent)[0]:query&&!filtered.length?emptySearchTarget():libraryFocusTarget(dialog._returnGame);
 }
 if(focusableControl(target))target.focus({preventScroll:true});
 if(id==='#sendai-gallery')finishLibraryGallery();
 if(!parent&&presentation==='bend'){resetPresentationScroll();requestAnimationFrame(()=>{if(presentation==='bend')resetPresentationScroll();});}
}
function editGame(g,isNew=false){padSearchOrigin=null;draft=JSON.parse(JSON.stringify(g));draftIsNew=isNew;$('#editor-heading').textContent=isNew?'Add game':'Edit game';$('#edit-title').value=g.title;$('#edit-genre').value=g.genre;$('#category-options').value=genres.includes(g.genre)?g.genre:'';$('#edit-image').src=g.image;$('#edit-error').textContent='';$('#edit-target').textContent='Launches '+g.package;$('#remove-game').hidden=isNew;$('#uninstall-control').hidden=isNew||g.kind!=='app'||!!g.intentUri||!native?.canUninstall||!native.canUninstall(String(g.id));$('#reset-cover').hidden=isNew;showDialog('#editor');$('#edit-title').focus()}
function cancelEditor(){if(draft&&native?.cancelShortcut)native.cancelShortcut(String(draft.id));hideDialog('#editor');draft=null}
$('#close-editor').onclick=cancelEditor;$('#cancel-editor').onclick=cancelEditor;$('#editor').addEventListener('cancel',e=>{e.preventDefault();cancelEditor()});
$('#choose-cover').onclick=()=>{if(native)native.chooseCover(String(draft.id));else toast('Image selection is available in the Android app')};
$('#reset-cover').onclick=()=>{draft.image='icon/'+draft.package;draft.fallback=true;$('#edit-image').src=draft.image};
$('#edit-form').onsubmit=e=>{e.preventDefault();draft.title=$('#edit-title').value.trim();draft.genre=$('#edit-genre').value.trim();if(!draft.title||!draft.genre){$('#edit-error').textContent='Enter a title and category.';return}let response={ok:true};if(native)response=JSON.parse(native.save(JSON.stringify(draft)));if(!response.ok){$('#edit-error').textContent=response.message;return}const wasEmpty=!games.length;if(!native){const i=games.findIndex(g=>g.id===draft.id);if(i<0)games.push(draft);else games[i]=draft}const saved=draft.title;hideDialog('#editor');draft=null;reloadLibrary(wasEmpty);toast(saved+' saved',2000)};
$('#uninstall-game').onclick=()=>{if(draft&&!draftIsNew&&draft.kind==='app'&&!draft.intentUri&&native?.canUninstall?.(String(draft.id)))native.uninstallGame(String(draft.id));};
$('#remove-game').onclick=()=>{$('#remove-message').textContent=draft.title;showDialog('#remove-dialog')};$('#cancel-remove').onclick=()=>hideDialog('#remove-dialog');$('#confirm-remove').onclick=()=>{if(native){const response=JSON.parse(native.remove(String(draft.id)));if(!response.ok){toast(response.message);return}}else games=games.filter(g=>g.id!==draft.id);hideDialog('#remove-dialog');cancelEditor();reloadLibrary();toast('Removed from library')};
let replacingLaunchTarget=false;
let pickerApps=[],pickerGames=new Map();
function appPicker(replace=false){pickerApps=[];replacingLaunchTarget=replace===true;closeMenu();$('#app-search').value='';$('#app-list').replaceChildren();$('#app-results').textContent='Loading installed apps…';showDialog('#app-picker');if(native)native.installed();else nativeEvent('installed',{apps:[{title:'Sample installed game',package:'sample.game',component:'sample.game/.MainActivity',isGame:true}]})}
$('#add-game').onclick=()=>appPicker();$('#change-target').onclick=()=>appPicker(true);$('#close-picker').onclick=()=>hideDialog('#app-picker');$('#app-search').oninput=renderApps;
function renderApps(){const q=normalize($('#app-search').value);const found=installedApps.filter(g=>normalize(g.title+' '+g.package).includes(q));$('#app-results').textContent=found.length+' installed apps';pickerApps=found;pickerGames.clear();
 for(const g of games)if(g.kind!=='shortcut'&&!pickerGames.has(g.package))pickerGames.set(g.package,g);
 $('#app-list').replaceChildren();$('#app-picker').scrollTop=0;
 appendPickerPage();
}
function appendPickerPage(until=0){
 const list=$('#app-list'),start=list.childElementCount;
 if(start>=pickerApps.length)return;
 list.append(...pickerApps.slice(start,Math.max(start+150,until)).map((g,offset)=>{const b=el('button','installed-app');const im=el('img');im.src='icon/'+g.package;im.alt='';im.loading='lazy';const t=el('span','',g.title);t.append(el('small','',g.package));b.append(im,t);b.dataset.index=start+offset;const existing=pickerGames.get(g.package);if(existing)b.append(el('span','already','In library'));b.onclick=()=>{hideDialog('#app-picker');if(replacingLaunchTarget&&draft){if(draft.image==='icon/'+draft.package){draft.image='icon/'+g.package;draft.fallback=true;$('#edit-image').src=draft.image;}draft.package=g.package;draft.component=g.component;draft.kind='app';draft.action='android.intent.action.MAIN';delete draft.intentUri;delete draft.shortcutId;delete draft.extras;$('#edit-target').textContent='Launches '+g.package;$('#uninstall-control').hidden=true;replacingLaunchTarget=false;return}if(existing){editGame(existing);return}editGame({id:'new_'+Date.now()+'_'+Math.floor(Math.random()*100000),title:g.title,genre:'Uncategorized',kind:'app',package:g.package,component:g.component,action:'android.intent.action.MAIN',image:'icon/'+g.package,lastPlayed:0},true)};return b}))}
function pickerFocus(index){
 const list=$('#app-list');
 if(index<0){controllerFocus($('#app-search'));return}
 if(!pickerApps.length)return;
 index=Math.min(index,pickerApps.length-1);
 if(index+8>=list.childElementCount)appendPickerPage(index+9);
 native?.hideKeyboard?.();controllerFocus(list.children[index]);
}
$('#app-picker').addEventListener('scroll',e=>{
 const box=e.currentTarget;
 if(box.scrollTop+box.clientHeight>=box.scrollHeight-160)appendPickerPage();
});
function pickerController(action){
 const active=document.activeElement;
 if(action==='search'){controllerFocus($('#app-search'));native?.showKeyboard?.();return true}
 if(active===$('#app-search')&&action==='down'){pickerFocus(0);return true}
 if(active.closest('#app-list')&&(action==='down'||action==='up')){
  pickerFocus(Number(active.dataset.index)+(action==='down'?1:-1));return true;
 }
 if(action==='pageDown'||action==='pageUp'){
  const list=$('#app-list'),row=list.firstElementChild;
  if(!row)return true;
  const height=(row.nextElementSibling?.offsetTop-row.offsetTop)||row.offsetHeight||1;
  const page=Math.max(1,Math.floor($('#app-picker').clientHeight/height)-1);
  const index=Number(active.dataset.index);
  pickerFocus(isNaN(index)?0:Math.max(0,index+(action==='pageDown'?page:-page)));return true;
 }
 return false;
}
function pickerJumpStep(direction,hold){
 const entries=hold.entries??=libraryJumpSections(pickerApps,'az');
 const index=Number(document.activeElement.dataset.index)||0;
 const current=entries.findIndex(s=>index>=s.index&&index<s.index+s.count);
 const target=entries[current+direction]||entries[current];
 if(!target)return;
 pickerFocus(target.index);$('#picker-jump').textContent=target.label;
}
$('#open-help').onclick=()=>{showDialog('#help-dialog');$('#help-dialog').scrollTop=0;};$('#close-help').onclick=()=>hideDialog('#help-dialog');
$('#settings-button').onclick=()=>showDialog('#settings-dialog');$('#close-settings').onclick=()=>hideDialog('#settings-dialog');$('#export').onclick=()=>{hideDialog('#settings-dialog');if(native)native.backup()};$('#import').onclick=()=>{hideDialog('#settings-dialog');if(native)native.restore()};$('#add-shortcut').onclick=()=>{hideDialog('#settings-dialog');if(native)native.createShortcut()};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.style.overflow=''})
window.nativeEvent=(event,data)=>{if(event==='cover'&&String(data.id).startsWith('portland:')){portlandAssignments.set(data.id.slice(9),data.image);if($('#portland-picker').open)hideDialog('#portland-picker');if(presentation==='portland')renderPortland();persist();return;}if(event==='launchMissing'){brusselsDispatch=null;showMissingTarget(data.id);return;}if(event==='customFontCandidate'){loadCustomFont(data,true);return;}if(event==='appUninstalled'){if(appearanceDraft?.package===data.package)closeAppAppearance();if(draft&&draft.package===data.package&&draft.kind==='app'&&!draft.intentUri)cancelEditor();reloadLibrary();if(native?.drawerApps)native.drawerApps();toast('App uninstalled');return;}if(event==='backgroundChanged'){
 refreshCustomBackground();
 if(presentation!=='taipei'||taipeiOptions.gridBackdrop!=='custom'||backdrop==='custom')setAtmosphere('custom',selectionStyle);
 return;
}if(event==='backgroundRemoved'){
 refreshCustomBackground();
 if(taipeiOptions.gridBackdrop==='custom')setTaipeiOptions({...taipeiOptions,gridBackdrop:'flat'});
 if(backdrop==='custom')setAtmosphere('flat',selectionStyle);
 return;
}if(event==='ambientChanged'){refreshAmbient();return;}if(event==='homeStatus'){refreshHome();return;}if(event==='startupChanged'){refreshStartup();return;}if(appsEvent(event,data))return;if(event==='notice')toast(data.message);if(event==='installed'){installedApps=data.apps.sort((a,b)=>a.title.localeCompare(b.title));renderApps()}if(event==='cover'&&draft&&String(draft.id)===data.id){draft.image=data.image;draft.fallback=false;$('#edit-image').src=data.image}if(event==='newShortcut'){editGame(data.game,!games.some(g=>g.id===data.game.id));}if(event==='restored'){portlandAssignments.clear();portlandPlaces.clear();portlandCategory=null;portlandShelf=false;try{taipeiRestore(JSON.parse(native?.view?.()||'{}').taipei);portlandRestore(JSON.parse(native?.view?.()||'{}').portland)}catch{}reloadLibrary();toast('Library restored')}if(event==='launched'){const g=games.find(g=>String(g.id)===data.id);if(g)g.lastPlayed=Date.now();if(presentation==='taipei'&&taipeiShelf&&g&&g.id===presentationId)taipeiFooter(g);if(['ithaca','tacoma','hongkong','dashboard','redmond','sanfrancisco','atlantis','cannes','sendai','tokyo','kyoto'].includes(presentation))update();if(presentation==='seattle'){const focused=document.activeElement?.closest('#grid .game')?.dataset.id;update();if(focused)controllerFocus(libraryFocusTarget(focused),true)}}};
// Android may keep separate Home and LAUNCHER tasks, each with its own WebView.
// An older task must restore the last saved layout before resuming navigation.
window.onNativeResume=()=>{syncManhattanDate();if(native&&!restoring&&!window.appearanceAudition){let latest;try{latest=JSON.parse(native.view())}catch{}if(latest?.presentation&&latest.presentation!==presentation){restoring=true;document.documentElement.classList.add('restoring-appearance');location.reload();return;}}resumeCustomBackground();if(native?.drawerApps)native.drawerApps();if(!topDialog()&&!editingField()&&(document.activeElement===document.body||!focusableControl(document.activeElement)))libraryFocusTarget(controllerGameId||presentationId||lastTrigger?.dataset.id)?.focus({preventScroll:true})};
window.nativeBack=()=>{effect('back');if(presentation==='vienna'&&viennaOverview&&!topDialog()){viennaFinish(false);return true}if(controllerControlsScope){leaveControllerControls(true);return true;}if(copenhagenDrag?.active){finishCopenhagenDrag(true);return true;}if(window.controllerChoice){closeControllerChoice();return true;}if(window.appearanceAudition){finishAppearanceAudition(false);return true;}const d=topDialog();if(d){if(d.id==='kyoto-index'&&d.querySelector('.os-letters')){libraryChoiceControl('back');return true}if(d.id==='bx-editor'){durangoEditorBack();return true}if(d.id==='sendai-side'&&d.dataset.submenu){sendaiOptionsPanel('category');return true;}if(d.id==='settings-dialog'&&window.settingsBack?.())return true;if(d.id==='apps-drawer'&&(dismissDrawerSearch()||closeAppSection()))return true;if(d.id==='editor')cancelEditor();else hideDialog('#'+d.id);return true}if(librarySearchFocused())return dismissLibrarySearch();if(presentation==='copenhagen'&&copenhagenBack())return true;if(presentation==='taipei')return taipeiBack();if(presentation==='portland')return portlandBack();if(presentation==='ithaca')return ithacaBack();if(presentation==='tacoma')return tacomaBack();if(isShowcase())return showcaseBack();if(presentation==='hongkong')return hongkongBack();if(presentation==='sedona')return sedonaBack();if(presentation==='rochester')return rochesterBack();if(presentation==='tokyo')return tokyoBack();if(presentation==='cannes'||presentation==='sendai')return galleryBack();if(presentation==='florence')return florenceBack();if(presentation==='bend')return bendBack();if(presentation==='manhattan')return manhattanBack();if(presentation==='monterey')return monterey.back();if(presentation==='osaka')return osaka.back();if(presentation==='flagstaff')return flagstaff.back();if(presentation==='brussels')return brusselsBack();if(presentation==='cupertino'&&flowIndex){toggleFlowIndex(false);return true;}if(presentation==='bath')return bathBack();if(presentation==='dashboard')return dashboardBack();if(presentation==='atlantis')return atlantisBack();if(presentation==='sanfrancisco')return sanfranciscoBack();if(presentation==='redmond')return redmondBack();if(presentation==='paloalto')return paloaltoBack();if(presentation==='abbotsford')return abbotsfordBack();if(presentation==='cambridge')return cambridgeBack();if(presentation==='ulm')return ulmBack();if(document.body.classList.contains('menu-open')){closeMenu();return true}if(presentation==='library'&&alexandria.back())return true;if(presentation==='prague'&&!query&&pragueReturn())return true;if(query){query='';$('#search').value='';update();controllerFocus(libraryFocusTarget(),true);persist();return true}if(presentation==='seattle')return rain.back();if(query||genre||favoritesOnly){reset();return true}return false};
let controllerGameId=null;
function controllerFocus(node,silent=false){
 if(!focusableControl(node))return;
 if(node.closest('dialog')){document.body.dataset.input='controller';node.focus({preventScroll:true});
  // Keep a wrapped label in view with its field, unless the row itself is taller than the pane.
  const row=node.closest('#settings-content .settings-row');
  const target=row&&row.offsetHeight<=$('#settings-content').clientHeight?row:node;
  // Only the grid scrolls in Apps. Keep same-row focus changes stationary.
  if(node.closest('#apps-drawer #drawer-grid')){
   const grid=$('#drawer-grid'),item=node.closest('.drawer-item'),g=grid.getBoundingClientRect();
   // Keep the icon and its label visible together whenever a row fits.
   const wholeRow=item&&item.offsetHeight+16<=grid.clientHeight;
   const r=(wholeRow?item:node).getBoundingClientRect();
   const pad=Math.max(0,Math.min(8,Math.floor((grid.clientHeight-r.height)/2)));
   const top=g.top+grid.clientTop+pad,bottom=g.top+grid.clientTop+grid.clientHeight-pad;
   if(r.height>grid.clientHeight)grid.scrollTop+=Math.round(r.top-top);
   else if(r.bottom>bottom+.5){
    // Align the first complete row at the top instead of leaving fragments
    // of the preceding labels above it. Touch scrolling stays continuous.
    let delta=Math.ceil(r.bottom-bottom);
    if(wholeRow&&!grid.closest('.section-expanded')){
     const stride=r.height+parseFloat(getComputedStyle(grid).rowGap);
     const above=Math.floor((bottom-top-r.height)/stride);
     delta=Math.round(r.top-top-above*stride);
     // A short final row needs enough trailing space for the same alignment.
     const spare=Math.max(0,Math.floor(bottom-top-r.height-above*stride));
     grid.style.paddingBottom=(8+spare)+'px';
    }
    grid.scrollTop+=delta;
   }
   else if(r.top<top-.5)grid.scrollTop-=Math.ceil(top-r.top);
  }else target.scrollIntoView({block:'nearest',inline:'nearest'});
  return;}
 const previousCard=document.activeElement?.closest('.game');
 if(!silent&&document.activeElement!==node)effect('move');
 if(document.body.dataset.input!=='controller')document.body.dataset.input='controller';
 hoverGlowCard=null;
 const nextCard=node.closest('.game');
 if(presentation==='seattle'){
  document.querySelectorAll('#grid .presentation-selected').forEach(e=>{if(e!==nextCard)e.classList.remove('presentation-selected')});
  if(nextCard)nextCard.classList.add('presentation-selected');
 }
 if(glowCard!==nextCard){glowCard?.classList.remove('glow-selected');glowCard=nextCard;if(nextCard){const img=nextCard.querySelector('.cover img'),color=document.body.dataset.coverGlow==='true'&&img?coverColor(img):null;if(color)nextCard.style.setProperty('--cover-glow-rgb',color);nextCard.classList.add('glow-selected');}}
 node.focus({preventScroll:true});

 document.querySelectorAll('.controller-selected').forEach(e=>e.classList.remove('controller-selected'));
 const card=node.closest('.game');
 if(card){controllerGameId=card.dataset.id;card.classList.add('controller-selected')}
 if(presentation==='seattle'&&card)presentationId=card.dataset.id;
 if(presentation==='seattle'&&card&&!node.closest('dialog'))scrollSeattleSelection(card,previousCard);
 else if(card&&['sedona','manhattan','brussels','bath','milan','bellevue','paloalto','copenhagen'].includes(presentation)){const grid=$('#grid'),r=card.getBoundingClientRect(),g=grid.getBoundingClientRect(),top=g.top+grid.clientTop,bottom=top+grid.clientHeight;if(r.top<top)grid.scrollTop+=r.top-top;else if(r.bottom>bottom)grid.scrollTop+=r.bottom-bottom;}
 else if(presentation==='library'||node.closest('dialog'))node.scrollIntoView({block:'nearest',inline:'nearest'});
 else if(presentation==='vienna'){const r=node.getBoundingClientRect();if(r.top<$('.topbar').offsetHeight||r.bottom>innerHeight)node.closest('.vienna-section')?.scrollIntoView({block:'center',behavior:'instant'});}
 else if(presentation==='prague'){/* The column and list move together in pragueSelect. */}
 else resetPresentationScroll();
 queueCarouselSave();
}
document.addEventListener('pointerdown',e=>{
 document.body.dataset.input=e.pointerType==='touch'?'touch':'pointer';
 if(!e.target.closest('dialog'))document.getElementById('grid').classList.toggle('touch-cards',e.pointerType==='touch'&&!!e.target.closest('#grid .game'));
 if($('#settings-dialog').open)return;
 document.querySelectorAll('.controller-selected').forEach(n=>n.classList.remove('controller-selected'));
 const card=e.target.closest('.game');if(card&&!card.classList.contains('showcase-row')){controllerGameId=card.dataset.id;card.focus({preventScroll:true})}
});
// Alexandria's remembered card, menu button and artwork sample must follow actual focus.
$('#grid').addEventListener('focusin',event=>{
 const card=event.target.closest('.game');
 if(!card)return;
 if(menuTouchId!==card.dataset.id)menuTouchId=null;
 if(presentation!=='library')return;
 const previous=$('#grid .presentation-selected');
 if(previous!==card){
  previous?.classList.remove('presentation-selected');
  card.classList.add('presentation-selected');
 }
 presentationId=controllerGameId=card.dataset.id;alexandria.syncSelection();
});
function currentGame(){if(presentation==='prague'&&praguePending)return pragueCurrent()?.items[pragueCurrent().index];const b=document.activeElement?.closest('.game');return games.find(g=>String(g.id)===(b?.dataset.id||controllerGameId))}
function gridMove(startCard,action){
 if(presentation==='berlin'){berlinMove(action);return;}
 if(presentation==='seattle'){seattleMove(startCard,action);return;}
 if(presentation==='oxford'){
  if(action==='left'||action==='right'){controller(action==='left'?'genrePrev':'genreNext');return}
  movePresentation(({up:-1,down:1,pageUp:-presentationPageSize(),pageDown:presentationPageSize()}[action]||0),true);return;
 }

 if(presentation!=="library"){if(action==="up"){controllerFocus($("#category-current"));return}movePresentation(({left:-1,right:1,pageUp:-presentationPageSize(),pageDown:presentationPageSize()}[action]||0),true);return;}
 // Launchbiz appends pages in place. The live collection includes new cards immediately.
 const cards=$('#grid').getElementsByClassName('game');
 let index=Array.prototype.indexOf.call(cards,startCard);if(index<0)return;
 if(action==='left'&&index%alexandria.cols()===0&&innerWidth>760&&alexandria.enabled()){controllerFocus($('#sidebar .genre.active')||$('.genre.all'));return}
 let delta=action==='left'?-1:action==='right'?1:0;
 if(!delta){
  const firstTop=cards[0].offsetTop;let columns=alexandria.enabled()?alexandria.cols():1;
  if(!alexandria.enabled())while(columns<cards.length&&Math.abs(cards[columns].offsetTop-firstTop)<2)columns++;
  const nextRow=cards[columns],rowHeight=nextRow?nextRow.offsetTop-firstTop:cards[0].offsetHeight+24;
  const pageRows=Math.max(1,Math.floor((innerHeight-$('.topbar').offsetHeight-$('#lb-bar').offsetHeight)/rowHeight));
  delta=({up:-columns,down:columns,pageUp:-columns*pageRows,pageDown:columns*pageRows}[action]||0);
 }
 let target=index+delta;
 if(target>=cards.length&&cards.length<filtered.length){
  const start=cards.length;visible=Math.min(filtered.length,Math.max(visible+72,target+1));
  const fragment=document.createDocumentFragment();
  for(const g of filtered.slice(start,visible))fragment.append(libraryCard(g));
  $('#grid').append(fragment);$('#load').hidden=visible>=filtered.length;
  $('#shown').textContent='Showing '+Math.min(visible,filtered.length).toLocaleString()+' of '+filtered.length.toLocaleString()+' games';

 }
 target=Math.max(0,Math.min(cards.length-1,target));controllerFocus(cards[target]);
}
window.controller=(action,repeated=false)=>{document.querySelector('.skip')?.classList.remove('keyboard-access');if(pinDrag)finishPinDrag(true);if(copenhagenDrag?.active&&action==='back'){finishCopenhagenDrag(true);return;}finishCopenhagenDrag(true);stopCarouselMotion();
 const modal=topDialog();
 if(window.controllerChoice){controllerChoiceAction(action);return;}
 if (modal?.id==='bx-editor')return durangoEditControl(action);
 if (modal?.id==='kyoto-index')return libraryChoiceControl(action);
 if (modal && sendaiMenuController(modal,action)) return;
 if(!modal&&!controllerControlsScope&&action==='activate'&&!games.length&&document.activeElement?.matches('.first-game-action,#add-game')){appPicker();return}
 if(!modal&&!repeated&&['up','down','left','right'].includes(action))scheduleStickTip();
 if(!modal&&action==='search')rememberPadSearch();
 if(!modal&&['activate','edit','favorite'].includes(action)&&!librarySearchFocused())padSearchOrigin=null;
 if(!modal&&!controllerControlsScope&&librarySearchFocused()){
  if(keyboardShelf.navigate(action))return;
  if(action==='back'){nativeBack();return;}
  if(action==='down'||action==='activate'){
   const empty=$('#grid .search-empty');
   if(!filtered.length&&(empty||!$('#grid .presentation-selected'))){
    focusSearchResult(emptySearchTarget());return;
   }
  }
 }
 if(!modal&&document.activeElement?.matches('#grid,#empty,#main')&&!filtered.length&&['up','activate'].includes(action)){controller('search');return;}
 if(controllerNavigation(action,modal))return;
 if(!modal&&!controllerControlsScope&&presentation==='cupertino'&&flowControl(action))return;
 if(modal?.id==='preset-audition'&&presetTourControl(action,repeated))return;
 if(modal?.id==='settings-index-dialog'&&(action==='pageUp'||action==='pageDown')){settingsIndexPage(action);return}
 if(modal?.id==='settings-dialog'&&window.settingsController?.(action))return;
 if(action==='apps'){if(modal?.id==='apps-drawer')hideDialog('#apps-drawer');else if(!modal)openApps();return;}
 if(modal?.id==='artwork-dialog'&&window.artworkController?.(action))return;
 if(modal?.id==='app-picker'&&!controllerControlsScope&&pickerController(action))return;
 if(modal?.id==='apps-drawer'){
  const before=document.activeElement;
  if(appsController(action)){
   if(action==='back')effect('back');
   else if(before!==document.activeElement&&['up','down','left','right','genrePrev','genreNext','pageUp','pageDown'].includes(action))
    effect(action.startsWith('genre')||action.startsWith('page')?'page':'move');
   return;
  }
 }
 if(modal?.id==='pack-icon-picker'&&packPickerController(action))return;
 if(modal?.id==='help-dialog'&&['up','down','pageUp','pageDown'].includes(action)){modal.scrollBy({top:(action==='up'||action==='pageUp'?-1:1)*(action.startsWith('page')?modal.clientHeight*.8:120),behavior:'instant'});return;}
 if(modal?.id==='library-info'&&typeof libraryInfoController==='function'&&libraryInfoController(action))return;
 if(modal?.id==='category-members'&&typeof categoryManagerController==='function'&&categoryManagerController(action))return;
 if(!modal&&$('#grid .show-all-matches')&&!['cambridge','ulm'].includes(presentation)&&((action==='down'&&(document.activeElement===$('#search')||document.activeElement?.closest('#category-strip,#seattle-categories')))||(action==='right'&&document.activeElement?.matches('aside .genre')))){controllerFocus($('#grid .show-all-matches'),true);return;}
 if(!modal&&$('#grid .show-all-matches')&&((presentation==='vienna'&&action==='right'&&document.activeElement?.matches('.vienna-heading'))||(presentation==='prague'&&action==='down'&&document.activeElement?.matches('.prague-heading')))){controllerFocus($('#grid .show-all-matches'),true);return;}
 if(!modal&&document.activeElement?.matches('.show-all-matches')){
  if(action==='activate'){document.activeElement.click();return;}
  if((presentation==='vienna'&&action==='left')||(presentation==='prague'&&action==='up')){controllerFocus($('#grid .expanded .vienna-heading')||$('#grid .expanded .prague-heading'),true);return;}
  if(action==='up'&&!['rochester','cannes','sendai','florence','bend','hongkong','sedona','milan','bellevue','manhattan','brussels','flagstaff','osaka','monterey','bath','cambridge','ulm','vienna','prague','abbotsford','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation)){controllerFocus(presentation==='seattle'?$('#seattle-categories .active'):presentation==='library'?$('#search'):$('#category-current'),true);return;}
 }
 if(!modal&&presentation==='tokyo'&&tokyoControl(action))return;
 if(!modal&&presentation==='kyoto'&&kyotoControl(action))return;
 if(!modal&&presentation==='seattle'&&seattleCategoryController(action))return;
 if(!modal&&isShowcase()&&showcaseController(action))return;
 if(!modal&&presentation==='taipei'&&taipeiController(action))return;
 if(!modal&&presentation==='portland'&&portlandController(action))return;
 if(!modal&&presentation==='ithaca'&&ithacaController(action))return;
 if(!modal&&presentation==='tacoma'&&tacomaController(action))return;
 if(!modal&&presentation==='hongkong'&&hongkongController(action))return;
 if(!modal&&presentation==='sedona'&&sedonaController(action))return;
 if(!modal&&presentation==='rochester'&&rochesterController(action))return;if(!modal&&presentation==='sendai'&&sendaiController(action))return;if(!modal&&presentation==='cannes'&&cannesController(action))return;if(!modal&&presentation==='florence'&&florenceController(action))return;
 if(!modal&&presentation==='bend'&&bendController(action))return;
 if(!modal&&presentation==='manhattan'&&manhattanController(action))return;
 if(!modal&&presentation==='monterey'&&monterey.control(action))return;
 if(!modal&&presentation==='osaka'&&osaka.control(action))return;
 if(!modal&&presentation==='flagstaff'&&flagstaff.controller(action))return;
 if(!modal&&presentation==='brussels'&&brusselsController(action))return;if(!modal&&presentation==='bath'&&bathController(action))return;
 if(!modal&&presentation==='dashboard'&&dashboardController(action))return;
 if(!modal&&presentation==='atlantis'&&atlantisController(action))return;
 if(!modal&&presentation==='sanfrancisco'&&sanfranciscoController(action))return;
 if(!modal&&presentation==='redmond'&&redmondController(action))return;
 if(!modal&&presentation==='paloalto'&&paloaltoController(action))return;
 if(!modal&&presentation==='abbotsford'&&abbotsfordController(action))return;
 if(!modal&&presentation==='cambridge'&&cambridgeController(action))return;
 if(!modal&&presentation==='ulm'&&ulmController(action,repeated))return;
 if(!modal&&presentation==='copenhagen'&&!document.activeElement?.matches('input,textarea,select')&&copenhagenController(action))return;
 if(!modal&&presentation==='prague'&&!document.activeElement?.matches('input,textarea,select')&&pragueController(action,repeated))return;
 if(!modal&&presentation==='vienna'&&!document.activeElement?.matches('input,textarea,select')&&viennaController(action,repeated))return;
 if(!modal&&presentation==='berlin'&&(document.activeElement===document.body||document.activeElement?.closest('#grid'))&&['up','down','left','right','pageUp','pageDown'].includes(action)){berlinMove(action);return;}
 // Layouts with dedicated pane navigation have already handled the field.
 if(!modal&&librarySearchFocused()&&(action==='down'||action==='activate')){
  const target=$('#grid .presentation-selected')||$('#grid .game')||$('#grid .show-all-matches')||libraryFocusTarget();
  if(target&&target!==document.activeElement)focusSearchResult(target);
  return;
 }
 const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
 // Android delivers these commands through JavaScript, so :focus-visible alone
 // cannot identify controller input. Keep its selection explicit.
 const hovered=presentation==='library'&&!document.activeElement?.closest('#sidebar,.topbar,#lb-bar,#lb-peek')&&!modal&&document.body.dataset.input!=='controller'&&!document.activeElement?.closest('#grid .game')?document.querySelector('.game:hover'):null;
 if(hovered&&(directions[action]||action==='activate'||action==='edit'))controllerFocus(hovered);
 document.body.dataset.input='controller';
 if(!modal&&presentation==='library'&&['edit','favorite','activate'].includes(action)&&document.activeElement?.closest('#grid .game')&&alexandria.recover())return;
 if(action==='pageUp'||action==='pageDown'){
  effect('page');
  if(modal){const previousY=document.activeElement?.getBoundingClientRect().top||modal.getBoundingClientRect().top;modal.scrollBy({top:(action==='pageDown'?1:-1)*modal.clientHeight*.85,behavior:'instant'});const bounds=modal.getBoundingClientRect();const candidates=dialogControls(modal).filter(n=>{const r=n.getBoundingClientRect();return r.top>=bounds.top+8&&r.bottom<=bounds.bottom-8});candidates.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-previousY)-Math.abs(b.getBoundingClientRect().top-previousY));controllerFocus(candidates[0],true);return}
  const current=document.activeElement?.closest('.game');
  const cards=current?null:[...document.querySelectorAll('#grid .game')];
  const start=current||cards.find(c=>{const r=c.getBoundingClientRect();return r.bottom>$('.topbar').offsetHeight&&r.top<innerHeight})||cards[0];
  if(start)gridMove(start,action);return;
 }
 if(action==='back'){nativeBack();return}
 if(action==='search'){
  if(!modal){
   // Reveal compact search headers before Android establishes the input connection.
   document.body.classList.add('search-focused');
   controllerFocus($('#search'));
   native?.showKeyboard?.();
  }
  return;
 }
 if(action==='menu'){if(!modal)showDialog('#settings-dialog');return}
 const current=currentGame();
 if(action==='favorite'){if(!modal)toggleFavorite(presentation!=='library'&&presentation!=='seattle'?presentationId:current?.id);return;}
 if(action==='edit'&&!modal){if(presentation==='library'){alexandria.action('edit');return}const target=presentation!=='library'&&presentation!=='seattle'?filtered.find(g=>g.id===presentationId):current;if(target)editGame(target);return}
 if(action==='genreNext'||action==='genrePrev'){
  if(modal)return;effect('page');stepSection(action==='genreNext'?1:-1);if(presentation==='library')return;controllerFocus($('#grid .presentation-selected')||$('#grid .game')||(presentation==='seattle'?$('#seattle-home'):presentation!=='library'?$('#category-current'):document.querySelector('.genre.active')),true);return;
 }
 if(!modal&&presentation!=='library'&&document.activeElement?.closest('#category-strip')){if(action==='left'||action==='right'){controller(action==='left'?'genrePrev':'genreNext');controllerFocus($('#category-current'),true);return}if(action==='down'){controllerFocus($('#grid .presentation-selected'));return}}
 if(action==='activate'){
  if(!modal&&presentation==='library'&&document.activeElement?.matches('aside .genre')){document.activeElement.click();const card=$('#grid .presentation-selected');if(card)controllerFocus(card,true);return}
  if(document.activeElement?.tagName==='SELECT'){openControllerChoice(document.activeElement);return;}
  if(document.activeElement===document.body||(modal&&!modal.contains(document.activeElement))){controllerFocus(modal?dialogControls(modal)[0]:$('#grid .presentation-selected')||$('#grid .game'));return}
  document.activeElement?.click();return;
 }
 if(!directions[action])return;
 const field=document.activeElement;
 if(field?.id==='appearance-order'&&(action==='left'||action==='right')){
  field.value=Math.max(1,Math.min(+field.max,(+field.value||1)+(action==='right'?1:-1)));
  return;
 }
 if(field?.type==='range'&&(action==='left'||action==='right')){if(!field.disabled){const step=Number(field.step)||1;field.value=Number(field.value)+(action==='right'?step:-step);field.dispatchEvent(new Event('input',{bubbles:true}))}return;}
 if(field?.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])')&&(action==='left'||action==='right')){
  const p=Math.max(0,Math.min(field.value.length,(field.selectionStart||0)+(action==='right'?1:-1)));
  try{field.setSelectionRange(p,p)}catch{}return;
 }
 if(field?.tagName==='SELECT'&&(action==='left'||action==='right')){
  const options=[...field.options].filter(o=>!o.disabled&&!o.hidden&&!o.parentElement.disabled),index=options.indexOf(field.selectedOptions[0]),next=options[Math.max(0,Math.min(options.length-1,index+(action==='right'?1:-1)))];
  if(next&&next.index!==field.selectedIndex){field.selectedIndex=next.index;field.dispatchEvent(new Event('change',{bubbles:true}));}return;
 }
 const activeCard=!modal&&field?.closest('.game');
 if(activeCard){gridMove(activeCard,action);return}
 if(!modal&&presentation==='library'&&field?.matches('aside .genre')){
  const categories=[...document.querySelectorAll('aside .genre')].filter(focusableControl),index=categories.indexOf(field);
  if(action==='up'||action==='down'){controllerFocus(categories[Math.max(0,Math.min(categories.length-1,index+(action==='down'?1:-1)))]);return;}
  if(action==='left')return;
  if(action==='right'){if(!field.classList.contains('active'))field.click();controllerFocus(libraryFocusTarget(controllerGameId),true);return;}
 }
 const root=modal||document;
 const all=dialogControls(root);
 if(!all.includes(field)){controllerFocus(modal?all[0]:($('#grid .presentation-selected')||$('#grid .game')));return}
 const r=field.getBoundingClientRect(),[dx,dy]=directions[action];const ax=r.left+r.width/2,ay=r.top+r.height/2;
 if(modal){
  // Move to the adjacent row first, then the nearest control within it.
  // A strong horizontal penalty alone can skip wide sliders or left buttons.
  const candidates=all.filter(n=>n!==field).map(node=>{const box=node.getBoundingClientRect(),x=box.left+box.width/2-ax,y=box.top+box.height/2-ay;return {node,box,forward:dx*x+dy*y,cross:Math.abs(dx?y:x)}}).filter(n=>n.forward>Math.max(5,Math.min(r.height,n.box.height)*.25));
  let options=candidates;
  if(dx)options=candidates.filter(n=>Math.min(r.bottom,n.box.bottom)-Math.max(r.top,n.box.top)>4);
  else if(candidates.length){const nearest=Math.min(...candidates.map(n=>n.forward));options=candidates.filter(n=>n.forward<=nearest+Math.max(8,r.height*.4));}
  options.sort((a,b)=>dx?a.forward-b.forward:a.cross-b.cross||a.forward-b.forward);controllerFocus(options[0]?.node);return;
 }

 let best=null,score=Infinity;
 for(const candidate of all){
  if(candidate===field)continue;const b=candidate.getBoundingClientRect(),x=b.left+b.width/2-ax,y=b.top+b.height/2-ay,forward=dx*x+dy*y,cross=Math.abs(dx?y:x);
  if(forward<5||dx&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)<=4)continue;const value=forward+cross*3;if(value<score){score=value;best=candidate}
 }
 controllerFocus(best);
};
window.addEventListener('scroll',()=>{clearTimeout(window.scrollTimer);window.scrollTimer=setTimeout(persist,180)},{passive:true});
window.addEventListener('beforeunload',persist);
$('#effects-volume').onchange=e=>{setEffectsVolume(+e.target.value);persist();lastSoundAt=-Infinity;effect('select')};
$('#terminal-level').onchange=e=>{setSoundScheme('standard',e.target.value==='quiet');persist();lastSoundAt=-Infinity;effect('select')};
$('#sound-scheme').onchange=e=>{setSoundScheme(e.target.value);persist();lastSoundAt=-Infinity;effect('select')};
$('#sound-enabled').onchange=e=>{soundEnabled=e.target.checked;persist();if(soundEnabled)effect('select')};
$('#palette').onchange=e=>{setPalette(e.target.value);effect('select')};
$('#art-fit').onchange=e=>{setArtFit(e.target.value);effect('select')};
document.addEventListener('click',e=>{const b=e.target.closest('button,.card-edit');if(!b||b.disabled||b.matches('.game'))return;if((soundScheme==='press'||soundScheme==='glide')&&isShowcase()&&b.matches('.showcase-category-arrow,.showcase-page,.showcase-tab'))return;if(b.dataset.optionPlay||b.closest('#category-strip')||window.interactionFeedback?.enabled()&&(/-favorite$/.test(b.id)||['sedona-play'].includes(b.id)))return;effect(/close|cancel|clear|reset/.test(b.id)?'back':b.dataset.genre!==undefined?'page':'select')},true);

let saved={};try{saved=native?JSON.parse(native.view()):{}}catch{}if(!saved||typeof saved!=='object'||!Object.keys(saved).length)saved={...builtinAppearancePresets.find(p=>p.name==='Mixtape').values};saved=migrateRetiredAppearance(saved);monterey.restore(saved.montereyState);osaka.restore(saved.osakaState);taipeiRestore(saved.taipei);portlandRestore(saved.portland);restoreSendaiIcons(saved);desktopRecent=(saved.presentation==='bend'||desktopModes.has(saved.presentation))&&saved.desktopRecent===true;xpFilm=saved.xpFilm===true;aquaFold=saved.aquaFold===true;tokyoRecent=saved.presentation==="tokyo"&&saved.tokyoRecent===true;kyotoRecent=saved.presentation==="kyoto"&&saved.kyotoRecent===true;categoryPlaces=saved.categoryPlaces&&typeof saved.categoryPlaces==='object'?saved.categoryPlaces:{};restoring=true;cambridgeSection=typeof saved.cambridgeSection==='string'?saved.cambridgeSection:'all';cambridgePane=saved.cambridgePane==='categories'?'categories':'games';cambridgePositions=saved.cambridgePositions&&typeof saved.cambridgePositions==='object'?saved.cambridgePositions:{};copenhagenIds=Array.isArray(saved.copenhagenIds)?saved.copenhagenIds.filter(id=>typeof id==='string').slice(0,12):[];copenhagenKept=Array.isArray(saved.copenhagenKept)?saved.copenhagenKept.filter(id=>typeof id==='string'):[];copenhagenFilter=JSON.stringify(['',saved.genre||'',saved.favoritesOnly===true]);restorePrague(saved);pragueKey=typeof saved.pragueKey==='string'?saved.pragueKey:'favorites';praguePositions=saved.praguePositions&&typeof saved.praguePositions==='object'?saved.praguePositions:{};ulmLevel=saved.ulmLevel==='games'?'games':'categories';ulmSection=typeof saved.ulmSection==='string'?saved.ulmSection:'all';ulmCategoryKey=typeof saved.ulmCategoryKey==='string'?saved.ulmCategoryKey:'all';ulmSlots=saved.ulmSlots&&typeof saved.ulmSlots==='object'? saved.ulmSlots:{};ulmPositions=saved.ulmPositions&&typeof saved.ulmPositions==='object'?saved.ulmPositions:{};viennaKey=typeof saved.viennaKey==='string'?saved.viennaKey:'favorites';viennaPositions=saved.viennaPositions&&typeof saved.viennaPositions==='object'?saved.viennaPositions:{};initApps();initFavorites();initPresentation();ithacaLevel=['home','categories','games'].includes(saved.ithacaLevel)?saved.ithacaLevel:'home';ithacaScope=typeof saved.ithacaScope==='string'?saved.ithacaScope:'all';ithacaIndex=Math.max(0,Number(saved.ithacaIndex)||0);tacomaPage=[0,1,2].includes(saved.tacomaPage)?saved.tacomaPage:0;tacomaCategory=saved.tacomaCategory||'';tacomaInside=tacomaPage===2&&saved.tacomaInside===true;tcRestore(saved.tacomaState);presentation=['tokyo','taipei','portland','rochester','cannes','sendai','florence','bend','ithaca','tacoma','hongkong','sedona','milan','bellevue','manhattan','brussels','flagstaff','osaka','monterey','bath','dashboard','kyoto','cupertino','seattle','vienna','prague','copenhagen','oxford','berlin','ulm','venice','cambridge','abbotsford','paloalto','redmond','sanfrancisco','atlantis'].includes(saved.presentation)?saved.presentation:'library';showcaseStartupFocusPending=isShowcase();hongkongStartupFocusPending=presentation==='hongkong';sedonaStartupFocusPending=presentation==='sedona';bathStartupFocusPending=presentation==='bath';presentationId=saved.presentationId||saved.focus||null;seattleBrowse=saved.seattleBrowse===true;rain.restore(saved.rainState);document.body.dataset.presentation=presentation;$('#presentation').value=presentation;setPalette(saved.palette);$('#interaction-enabled').checked=(saved.interactionEnabled??saved.pilotEnabled)!==false;const oldSounds=saved.presentation==='dashboard'?saved.dashboardOptions?.sounds:saved.presentation==='sendai'?saved.sendaiOptions?.sounds:null;
batteryPercentage=saved.batteryPercentage!==false;
soundEnabled=saved.soundEnabled!==false&&(saved.soundScheme!=null||oldSounds!=='off');
alexandria.setup(saved);$('#sound-enabled').checked=soundEnabled;setEffectsVolume(saved.effectsVolume);setSoundScheme(saved.soundScheme??legacySoundScheme(saved),saved.quietTerminal);setArtFit(saved.artFit);blades.restore(saved.blades);initAppearance(saved);refreshOxfordControls();rebuildGenres();favoritesOnly=saved.favoritesOnly===true;genre=favoritesOnly?'':genres.includes(saved.genre)?saved.genre:'';if(presentation==='vienna'||presentation==='prague'){genre='';favoritesOnly=false;}query=saved.query||'';sort=['az','za','recent','favorites'].includes(saved.sort)?saved.sort:'az';size=['compact','comfortable','large'].includes(saved.size)?saved.size:'comfortable';visible=Math.max(72,Math.min(saved.visible||72,games.length));$('#search').value=query;$('#sort').value=sort;setSize(size);
// Appearance initializers can render an empty shelf before the filters exist.
// Apply the saved selection once the first real set of games is ready to render.
presentationId=saved.presentationId||saved.focus||null;
update();setTimeout(()=>{window.scrollTo(0,saved.scroll||0);if(saved.focus&&!editingField()){const selectedCard=document.querySelector('.game[data-id="'+saved.focus+'"]');if(selectedCard){controllerGameId=saved.focus;document.body.dataset.input='controller';selectedCard.classList.add('controller-selected');selectedCard.focus({preventScroll:true})}}document.documentElement.classList.remove('restoring-appearance');restoring=false;syncSystemBarColor();focusStartupGame()},200);

function refreshStartup(){let v={enabled:true,sound:true,custom:false};try{if(native?.startupSettings)v=JSON.parse(native.startupSettings())}catch{}$('#startup-enabled').checked=v.enabled;$('#startup-sound').checked=v.sound;$('#startup-name').textContent=v.custom?'Custom video':'Wayfinder animation · 6 seconds';$('#startup-reset').disabled=!v.custom;}
$('#startup-enabled').onchange=$('#startup-sound').onchange=()=>native?.configureStartup?.($('#startup-enabled').checked,$('#startup-sound').checked);
$('#startup-choose').onclick=()=>native?.chooseStartup?.();$('#startup-preview').onclick=()=>native?.previewStartup?.();$('#startup-reset').onclick=()=>native?.resetStartup?.();refreshStartup();

function refreshHome(){const isHome=native?.isDefaultLauncher?.()===true;$('#home-status').textContent=isHome?'Wayfinder is your default home app.':'Use Wayfinder when you press Home.';$('#set-default-launcher').textContent=isHome?'Change default launcher':'Set as default launcher';}
$('#set-default-launcher').onclick=()=>native?.chooseDefaultLauncher?.();refreshHome();

window.addEventListener('keydown',e=>{if(e.key==='Tab')document.querySelector('.skip')?.classList.add('keyboard-access')},true);
window.addEventListener('pointerdown',()=>document.querySelector('.skip')?.classList.remove('keyboard-access'),true);

function editingField(){return document.activeElement?.matches('input,textarea,select,[contenteditable=true]')}
function focusStartupGame(nativeStartup=false){
 // The Android startup overlay also hands focus back after a Settings preview.
 const dialog=topDialog();
 if(dialog){
  if(dialog.id==='settings-startup-dialog')controllerFocus($('#startup-preview'),true);
  return;
 }
 // Revealing the Android WebView in D-pad mode can auto-focus Search
 // after the initial selection was restored behind the startup animation.
 if(!games.length&&!query&&(nativeStartup||!editingField())){
  const add=$('.first-game-action,.dawn-open')||$('#add-game');
  if(focusableControl(add)){controllerFocus(add,true);return}
 }
 if(presentation==='tacoma'&&!query&&$('#grid .tc-start-action')&&(nativeStartup||!editingField())){tacomaFocus();return}
 if(presentation==='seattle'&&!query){if(nativeStartup&&librarySearchFocused())document.activeElement.blur();rain.focus();return}
 if(nativeStartup&&!query&&document.activeElement===$('#search'))$('#search').blur();
 if(presentation==="taipei"){taipeiFocus();return;}if(presentation==='portland'){portlandFocus();return;}
 if(presentation==='hongkong'&&hongkongStartupFocusPending&&!topDialog()){hongkongStartupFocusPending=false;if(!query){hongkongPane='games';hongkongFocus();return;}}
 if(isShowcase()&&showcaseStartupFocusPending&&!topDialog()){showcaseStartupFocusPending=false;if(!query){showcasePane='games';showcaseFocus();return;}}
 if(presentation==='sedona'&&sedonaStartupFocusPending&&!topDialog()){sedonaStartupFocusPending=false;if(!query){sedonaPane='games';sedonaFocus();return;}}
 if(presentation==='bath'&&bathStartupFocusPending&&!topDialog()){bathStartupFocusPending=false;if(!query){bathPane='games';bathFocus();return;}}
 if(presentation==='dashboard'&&!topDialog()&&!editingField()){dashboardFocus();return;}
 if(document.querySelector('dialog[open]')||editingField())return;
 if(presentation==='hongkong'){hongkongFocus();return;}if(isShowcase()){showcaseFocus();return;}if(presentation==='sedona'){sedonaFocus();return;}if(presentation==='rochester'){rochesterFocus();return;}if(['tokyo','cannes','sendai'].includes(presentation)){galleryFocus();return;}if(presentation==='florence'){florenceFocus();return;}if(presentation==='bend'){bendFocus();return;}if(presentation==='manhattan'){manhattanFocus();return;}if(presentation==='monterey'){monterey.focus();return;}if(presentation==='osaka'){osaka.focus();return;}if(presentation==='flagstaff'){flagstaff.focus();return;}if(presentation==='brussels'){brusselsFocus();return;}if(presentation==='bath'){bathFocus();return;}if(presentation==='atlantis'){atlantisFocus();return;}if(presentation==='sanfrancisco'){sanfranciscoFocus();return;}if(presentation==='redmond'){redmondFocus();return;}if(presentation==='paloalto'){paloaltoFocus();return;}if(presentation==='abbotsford'){abbotsfordFocus();return;}if(presentation==='cambridge'){cambridgeFocus();return;}if(presentation==='ulm'){ulmFocus();return;}
 const target=$('#grid .presentation-selected')||$('#grid .controller-selected')||document.activeElement?.closest('#grid .game')||$('#grid .game');
 if(!target&&presentation==='prague'){$('.prague-heading')?.focus({preventScroll:true});return;}
 if(!target&&presentation==='vienna'){$('#grid .presentation-selected,#grid .first-game-action,#grid .search-empty button,.vienna-heading')?.focus({preventScroll:true});return;}
 if(!target){$('#search').focus({preventScroll:true});return;}
 document.querySelectorAll('.controller-selected').forEach(e=>e.classList.remove('controller-selected'));
 controllerGameId=target.dataset.id;document.body.dataset.input='controller';target.classList.add('controller-selected');target.focus({preventScroll:true});
 if(presentation==='library'||presentation==='seattle'){
  const box=target.getBoundingClientRect();
  if(box.bottom>innerHeight-8-$('#lb-bar').offsetHeight||box.top<$('.topbar').getBoundingClientRect().bottom+8||box.left<0||box.right>innerWidth)
   target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 }
}
window.focusStartupGame=focusStartupGame;

$('#category-options').onchange=e=>{if(e.target.value)$('#edit-genre').value=e.target.value;};
$('#edit-genre').oninput=e=>{$('#category-options').value=genres.includes(e.target.value)?e.target.value:'';};

function updateAmbientSourceUI(source){const credit=$('#ambient-credit');credit.hidden=source==='custom';credit.textContent=source==='leaflight'?'Leaflight · Original music for Wayfinder, created with OpenAI Sound. 2:48 loop.':source==='exploration'?'Chiptune: Exploration by Luis Zuno (ansimuz) · CC0. Original looping track from OpenGameArt.org.':'Another August by The Cynic Project (cynicmusic.com / pixelsphere.org) · CC0. Adapted for Wayfinder with a 20-second crossfade; 3:07 loop.';$('#ambient-custom').hidden=source!=='custom';$('#ambient-clear-row').hidden=source!=='custom';}
function refreshAmbient(){let v={enabled:false,volume:20,custom:false,name:'',source:'august',available:true};try{if(native?.ambientSettings)v={...v,...JSON.parse(native.ambientSettings())}}catch{}$('#ambient-enabled').checked=v.enabled;$('#ambient-enabled').disabled=!v.available;$('#ambient-source').value=v.source;updateAmbientSourceUI(v.source);$('#ambient-custom').hidden=v.source!=='custom';$('#ambient-name').textContent=v.custom?v.name:'No audio selected';$('#ambient-volume').value=v.volume;$('#ambient-volume-value').textContent=v.volume+'%';$('#ambient-clear').disabled=!v.custom;$('#ambient-clear-row').hidden=v.source!=='custom';}
$('#ambient-source').onchange=()=>{native?.selectAmbient?.($('#ambient-source').value);if(!native)updateAmbientSourceUI($('#ambient-source').value);};
function configureAmbient(){const volume=Number($('#ambient-volume').value);$('#ambient-volume-value').textContent=volume+'%';native?.configureAmbient?.($('#ambient-enabled').checked,volume)}
$('#ambient-enabled').onchange=configureAmbient;$('#ambient-volume').oninput=configureAmbient;$('#ambient-volume').onchange=configureAmbient;
$('#ambient-choose').onclick=()=>native?.chooseAmbient?.();$('#ambient-clear').onclick=()=>native?.clearAmbient?.();refreshAmbient();

// Android controller events cannot operate the browser's native select popup.
// Use an in-page chooser for controller activation; touch keeps native selects.
function openControllerChoice(select){
 if(select.disabled)return;
 let dialog=$('#controller-choice');
 if(!dialog){dialog=el('dialog');dialog.id='controller-choice';dialog.setAttribute('aria-labelledby','controller-choice-title');dialog.innerHTML='<h2 id="controller-choice-title"></h2><div id="controller-choice-options" role="listbox"></div><p class="muted">↑ ↓ Choose · A Confirm · B Cancel</p>';document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();closeControllerChoice()});}
 const options=[...select.options].filter(o=>!o.disabled&&!o.hidden&&!o.parentElement.disabled);if(!options.length)return;
 dialog.classList.toggle('apps-ui',!!select.closest('#apps-drawer,#app-appearance,#pack-icon-picker,#artwork-dialog.apps-ui'));
 window.controllerChoice={select,options,index:Math.max(0,options.indexOf(select.selectedOptions[0]))};
 // A wrapping label's textContent also includes every option in the list.
 const label=select.labels?.[0]?.cloneNode(true);
 label?.querySelectorAll('select,[aria-hidden=true]').forEach(node=>node.remove());
 $('#controller-choice-title').textContent=select.getAttribute('aria-label')||label?.textContent.trim()||select.closest('.settings-row')?.querySelector('h3')?.textContent||'Choose an option';
 const list=$('#controller-choice-options');list.replaceChildren();
 let previousGroup,container=list;
 options.forEach((option,index)=>{
  const group=option.closest('optgroup');
  if(group!==previousGroup){
   previousGroup=group;container=list;
   if(group){
    container=el('div','choice-group');
    container.setAttribute('role','group');container.setAttribute('aria-label',group.label);
    container.append(el('div','choice-heading',group.label));list.append(container)
   }
  }
  const button=el('button','choice-option',select.id==='category-options'&&!option.value?'New category…':option.textContent);
  button.setAttribute('role','option');button.setAttribute('aria-selected',String(option.selected));
  button.onclick=()=>{window.controllerChoice.index=index;closeControllerChoice(true)};
  container.append(button)
 });
 showDialog('#controller-choice');focusControllerChoice();
}
function focusControllerChoice(){const state=window.controllerChoice;if(!state)return;const buttons=[...$('#controller-choice-options').querySelectorAll('.choice-option')];buttons.forEach((button,i)=>button.classList.toggle('choice-focused',i===state.index));buttons[state.index]?.focus({preventScroll:true});buttons[state.index]?.scrollIntoView({block:'nearest'});}
function closeControllerChoice(commit=false){
 const state=window.controllerChoice;if(!state)return;window.controllerChoice=null;hideDialog('#controller-choice');
 if(commit&&state.select.id==='category-options'&&state.select.isConnected&&!state.options[state.index]?.value){
  const field=$('#edit-genre');controllerFocus(field,true);field.select();native?.showKeyboard?.();return;
 }
 if(commit&&state.select.isConnected&&!state.select.disabled){const option=state.options[state.index];if(option&&option.index!==state.select.selectedIndex){state.select.selectedIndex=option.index;state.select.dispatchEvent(new Event('change',{bubbles:true}));}}
 if(state.select.isConnected&&state.select.getClientRects().length)state.select.focus({preventScroll:true});
}
function controllerChoiceAction(action){
 const state=window.controllerChoice;if(!state)return;
 if(action==='back'){closeControllerChoice();return;}if(action==='activate'){closeControllerChoice(true);return;}
 // Keep the first preset in each group one trigger press away as the groups grow.
 if(state.select.id==='appearance-presets'&&(action==='pageUp'||action==='pageDown')){
  const split=state.options.findIndex(option=>option.parentElement!==state.options[0].parentElement);
  if(split>0&&((action==='pageDown'&&state.index<split)||(action==='pageUp'&&state.index===split))){
   state.index=action==='pageDown'?split:0;focusControllerChoice();return
  }
 }
 const delta={up:-1,down:1,left:-1,right:1,pageUp:-8,pageDown:8}[action];if(delta){state.index=Math.max(0,Math.min(state.options.length-1,state.index+delta));focusControllerChoice();}
}

let missingTargetId=null;
function showMissingTarget(id){
 const game=games.find(g=>String(g.id)===String(id));if(!game)return;
 missingTargetId=String(id);$('#missing-message').textContent='Wayfinder could not find the app or shortcut target for “'+game.title+'”.';
 showDialog('#missing-target');$('#missing-cancel').focus();
}
$('#missing-cancel').onclick=()=>hideDialog('#missing-target');
$('#missing-target').addEventListener('cancel',e=>{e.preventDefault();hideDialog('#missing-target')});
$('#missing-edit').onclick=()=>{const game=games.find(g=>String(g.id)===missingTargetId);hideDialog('#missing-target');if(game)editGame(game)};
$('#missing-remove').onclick=()=>{
 const id=missingTargetId;const response=native?JSON.parse(native.remove(id)):{ok:true};
 if(!response.ok){toast(response.message);return}
 hideDialog('#missing-target');
 if(!native)games=games.filter(g=>String(g.id)!==id);
 reloadLibrary();libraryFocusTarget()?.focus({preventScroll:true});toast('Removed from library');
};

// Search counts describe the entire library, independently of the selected section.
function refreshSearchSummary(){
 const terms=normalize(query).trim().split(/\s+/).filter(Boolean);searchSummary=null;if(!terms.length)return;
 const summary={all:0,favorites:0,recent:0,genres:new Map()};
 for(const g of games){if(!terms.every(t=>searchableTitle(g).includes(t)))continue;summary.all++;if(g.favorite===true)summary.favorites++;if(g.lastPlayed>0)summary.recent++;summary.genres.set(g.genre,(summary.genres.get(g.genre)||0)+1)}searchSummary=summary;
}
function searchSectionCount(key,total){if(!searchSummary)return total;return key.startsWith('genre:')?searchSummary.genres.get(key.slice(6))||0:searchSummary[key]||0;}
function allMatchesLabel(count){
 return count===1?'Show 1 match':'Show all '+count.toLocaleString()+' matches';
}
function showAllSearchMatches(){desktopRecent=false;if(presentation==="library")alexandria.clear();tokyoRecent=false;sendaiRecent=false;kyotoRecent=false;if(presentation==="taipei"){taipeiOpen("all");return;}if(presentation==='portland'){portlandOpen(null);return;}
 if(presentation==='ithaca'){ithacaOpen('all');return;}
 if(presentation==='tacoma'){tacomaPage=2;tacomaOpenCategory('');return;}
 if(presentation==='vienna'||presentation==='prague'){const list=presentation==='vienna'?viennaShelves:pragueColumns,target=list.find(s=>s.items.length);if(target){if(presentation==='vienna')viennaOpen(target.key,true);else pragueOpen(target.key,true);}return;}
 genre='';favoritesOnly=false;hongkongRecent=false;visible=72;
 if(presentation==='cambridge'){cambridgeOpen('all','games');return;}
 if(presentation==='ulm'){ulmSection='all';ulmCategoryKey='all';ulmLevel='games';presentationId=ulmPositions.all||null;update();ulmFocus();persist();return;}
 if(presentation==='seattle')seattleBrowse=true;
 update();closeMenu();const target=$('#grid .game');if(target)controllerFocus(target,true);persist();
}
function gameCountLabel(count){return count.toLocaleString()+(count===1?' game':' games')}

// These shelves normally start on a selected cover. With no library there
// is nothing to select, and focusing Search would open the keyboard.
function firstGameButton(){
 const button=el('button','primary first-game-action','Add game');
 button.onclick=()=>appPicker();
 return button
}
function syncFirstGame(){
 const main=$('#main'),show=!games.length&&!query&&['library','copenhagen','cupertino','kyoto','oxford','berlin','venice'].includes(presentation);
 main.classList.toggle('show-first-game',show);
 let panel=$('#first-game');
 if(!show){
  panel?.remove();
  if(!games.length&&!query){
   const host=$('#grid :is(.bath-empty,.showcase-empty,.tk-empty)');
   if(host&&!host.querySelector('.first-game-action')){
    host.replaceChildren(firstGameButton())
   }
  }
  return
 }
 if(panel)return;
 panel=el('section');panel.id='first-game';
 const add=firstGameButton();
 panel.append(el('h2','','Start your library'),el('p','','Choose an installed game to add it to Wayfinder.'),add);
 main.append(panel)
}

function syncSearchFeedback(){
 // A new filter always produces a fresh array. Moving through the same
 // populated shelf changes no counts, placeholders or empty-state actions.
 if(navigationFeedback&&!query&&filtered.length&&lastFeedbackList===filtered&&lastFeedbackLayout===presentation)return;
 lastFeedbackList=filtered;lastFeedbackLayout=presentation;
 syncFirstGame();
 if(presentation==='seattle'){
  const field=$('#search');
  field.placeholder=genre?'Search category':favoritesOnly?'Search favorites':'Search all games';
  field.setAttribute('aria-label',genre?'Search '+genre:field.placeholder);
  document.body.classList.remove('search-no-results','search-active');
  return
 }
 document.body.classList.toggle("search-active",!!query);
 function countButton(b,key,total){if(!b)return;const count=searchSectionCount(key,total),span=b.lastElementChild;const label=count.toLocaleString();if(span&&span.textContent!==label)span.textContent=label;b.classList.toggle('search-no-match',!!searchSummary&&!count);b.setAttribute('aria-label',(key==='all'?'All games':key==='favorites'?'Favorites':key.slice(6))+', '+count+(searchSummary?' matches':' games'));}
 // The category totals only change on a library rebuild or during search.
 if(searchSummary||hadSearchCounts||countedGenres!==counts){
  for(const b of document.querySelectorAll('#genres [data-genre]'))countButton(b,'genre:'+b.dataset.genre,counts[b.dataset.genre]||0);
  countedGenres=counts;
 }
 countButton($('.all'),'all',games.length);countButton($('#favorites-section'),'favorites',games.filter(g=>g.favorite===true).length);
 if(searchSummary||hadSearchCounts)for(const b of document.querySelectorAll('.cambridge-category,.ulm-category')){const count=Number(b.lastElementChild?.textContent.replaceAll(',',''));b.classList.toggle('search-no-match',!!searchSummary&&!count);}
 hadSearchCounts=!!searchSummary;
 const options=sections(),index=sectionIndex();
 function sectionSearchLabel(b,section){if(!b||!section||section.home)return;const count=searchSectionCount(section.favorite?'favorites':section.genre?'genre:'+section.genre:'all',0);const label=section.label+(searchSummary?' · '+count:'');setLabelText(b,label);b.classList.toggle('search-no-match',!!searchSummary&&!count);}
 if(presentation!=='kyoto')for(const [id,offset] of [['category-current',0],['category-before',-1],['category-after',1]])sectionSearchLabel(document.getElementById(id),options[(index+offset+options.length)%options.length]);
 const scopeLabel=(presentation==='kyoto'&&kyotoRecent||presentation==='tokyo'&&tokyoRecent)?'Recently played':['vienna','prague','copenhagen'].includes(presentation)?'all categories':genre|| (favoritesOnly?'Favorites':desktopRecent||presentation==='sendai'&&sendaiRecent||presentation==='ithaca'&&ithacaLevel==='games'&&ithacaScope==='recent'||presentation==='tacoma'&&tacomaPage===1||(presentation==='hongkong'&&hongkongRecent||dawnRecent())||presentation==='cambridge'&&cambridgeSection==='recent'||presentation==='ulm'&&ulmSection==='recent'?'Recently played':'All games');
 for(const field of [$('#search'),$('#ulm-search')]){field.placeholder=innerWidth<=540||presentation==='copenhagen'||presentation==='vienna'?'Search':presentation==='dashboard'?'Search games…':'Search '+scopeLabel;field.setAttribute('aria-label','Search '+scopeLabel);}
 const restoreSearchFocus=document.activeElement?.matches('.show-all-matches');
 const grid=$('#grid');grid.querySelectorAll('.search-empty').forEach(n=>n.remove());grid.classList.remove('search-empty-grid');document.body.classList.remove('search-no-results');
 const overview=presentation==='vienna'||presentation==='prague',active=overview?(presentation==='vienna'?viennaCurrent():pragueCurrent()):null;
 const activeEmpty=overview&&active&&!active.items.length;
 if(!searchSummary||filtered.length&&!activeEmpty||presentation==='ulm'&&ulmLevel==='categories')return;
 const elsewhere=searchSummary.all,scope=alexandria.extraKey()?(alexandria.extraKey()==='recent'?'Recently played':'Never played'):(presentation==='kyoto'&&kyotoRecent||presentation==='tokyo'&&tokyoRecent)?'Recently played':activeEmpty?(active.key==='favorites'?'Favorites':'this category'):genre?'this category':favoritesOnly?'Favorites':desktopRecent||presentation==='sendai'&&sendaiRecent||presentation==='ithaca'&&ithacaLevel==='games'&&ithacaScope==='recent'||presentation==='tacoma'&&tacomaPage===1||(presentation==='hongkong'&&hongkongRecent||dawnRecent())||presentation==='cambridge'&&cambridgeSection==='recent'||presentation==='ulm'&&ulmSection==='recent'?'Recently played':null;
 const panel=el('div','search-empty');panel.setAttribute('role','status');
 panel.append(el('p','',elsewhere&&scope?'No matches in '+scope+'.':'No matching titles in your library.'));
 if(elsewhere){panel.append(el('p','',elsewhere.toLocaleString()+' '+(elsewhere===1?'match':'matches')+' elsewhere.'));const button=el('button','secondary show-all-matches',overview?'Go to matching category':'Show all matches');button.dataset.count=elsewhere.toLocaleString();button.onclick=showAllSearchMatches;panel.append(button);}
 grid.querySelectorAll('.fs-empty,.brussels-empty,.rochester-empty,.cannes-empty,.sendai-empty,.florence-empty,.bend-empty,.manhattan-empty,.hongkong-empty,.sedona-empty,.showcase-empty,.bath-empty,.dashboard-empty,.atlantis-empty,.sanfrancisco-empty,.redmond-empty,.paloalto-empty,.bbs-empty,.cambridge-empty,.ulm-empty,.seattle-empty,.expanded .vienna-empty,.expanded .prague-empty').forEach(n=>n.remove());grid.classList.add('search-empty-grid');if(!filtered.length)document.body.classList.add('search-no-results');
 const host=presentation==='seattle'?grid.querySelector('.seattle-shelf'):presentation==='vienna'?grid.querySelector('.expanded .vienna-row'):presentation==='prague'?grid.querySelector('.expanded .prague-list'):grid;
 if(presentation==='library'||presentation==='prague'||presentation==='vienna'){const clear=el('button','secondary','Clear search');if(presentation==='vienna'){
  const key=categoryPlaces['search-return:vienna']?.viennaKey;
  if(key)clear.textContent='Return to '+(key==='favorites'?'Favorites':key.slice(6));
 }clear.onclick=()=>{query=$('#search').value='';update();controllerFocus(libraryFocusTarget(),true);persist()};panel.append(clear)}
 (host||grid).append(panel);$('#empty').hidden=true;if(restoreSearchFocus)panel.querySelector('button')?.focus({preventScroll:true});
}

// Navigation in every layout shares one deferred state save, including older
// layout handlers that still call persist directly for category/page changes.
const dispatchControllerNavigation=window.controller;
window.controller=(action,repeated=false)=>{
 if(presentation==='prague'&&praguePending&&!['up','down','left','right','pageUp','pageDown','genrePrev','genreNext'].includes(action))pragueFlushFocus();
 document.getElementById('grid').classList.remove('touch-cards');
 if(stopTouchBrowse()&&['activate','edit','favorite'].includes(action))return;
 if(stopShelfScroll(action))return;
 if(presentation==='vienna'&&!topDialog()&&viennaIntercept(action,repeated))return;
 if(presentation==='sendai' && action==='controls' && !topDialog())sendaiWake();
 window.interactionFeedback?.cancel();
 if(navigationSaveDeferred||topDialog()||!['up','down','left','right','pageUp','pageDown','genrePrev','genreNext'].includes(action)){
  return dispatchControllerNavigation(action,repeated);
 }
 const before=document.activeElement;
 const beforeGame=before?.closest('[data-id]')?.dataset.id;
 const previousSelection=presentationId,previousGenre=genre,previousFavorites=favoritesOnly,previousColumn=presentation==='prague'?pragueKey:null;
 const previousPage=isShowcase()?showcasePager.page:null;
 const feedback={sound:null};
 navigationSaveDeferred=true;
 navigationFeedback=feedback;
 try{
  const result=dispatchControllerNavigation(action,repeated);
  if(action==='genreNext'||action==='genrePrev'||presentation==='vienna'&&(action==='down'||action==='up'))
   prepareUpcoming(action==='genreNext'||action==='down'?1:-1);
  const after=document.activeElement;
  const afterGame=after?.closest('[data-id]')?.dataset.id;
  // Rerendering a card can replace the focused element without changing games.
  const focusChanged=beforeGame!==undefined||afterGame!==undefined ? beforeGame!==afterGame : before!==after;
  const columnChanged=previousColumn!==null&&previousColumn!==pragueKey;
  if(columnChanged||focusChanged||presentationId!==previousSelection||genre!==previousGenre||favoritesOnly!==previousFavorites){
   navigationFeedback=null;
   noteBrowseMotion(repeated);
   const page=action.startsWith('page')||action.startsWith('genre')||feedback.sound==='page';
   if(['press','glide'].includes(soundScheme)&&(columnChanged||genre!==previousGenre||favoritesOnly!==previousFavorites))effect('category');
   else if(['press','glide'].includes(soundScheme)&&previousPage!==null&&previousPage!==showcasePager.page)effect('page');
   else if(!repeated||soundScheme!=='vellum')effect(page?'page':'move');
  }
  return result;
 }finally{
  navigationFeedback=null;
  navigationSaveDeferred=false;
 }
};
