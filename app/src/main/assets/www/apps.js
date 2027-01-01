let appIconPack="",lastIconPack="",availableIconPacks=[];
let drawerCatalog=[],drawerPreferences=[],drawerView='home',drawerFiltered=[],appearanceDraft=null,drawerLoading=false;
let drawerCards=[],drawerIconObserver;
function sizeDrawerGrid(){
 const grid=$('#drawer-grid'),drawer=$('#apps-drawer');
 if(!drawer.open||grid.hidden||!drawerCards.length)return;
 const expanded=drawer.classList.contains('section-expanded');
 if(expanded){
  const compact=matchMedia('(max-height:550px)').matches;
  const columns=Math.max(1,Math.floor((grid.clientWidth-16+8)/(compact?168:98)));
  const single=drawerCards.length<=columns;
  grid.classList.toggle('one-row',single);
  grid.style.setProperty('--group-size',Math.min(columns,drawerCards.length));
  // Fit complete rows between the category strip and the pinned dock.
  const room=grid.clientHeight-16;
  const rows=single?1:Math.max(1,Math.floor((room+8)/(compact?56:78)));
  const height=Math.floor((room+8)/rows)-8;
  grid.style.setProperty('--group-row',Math.max(48,height)+'px');
  grid.style.setProperty('--group-icon',Math.min(single?68:50,Math.max(34,height-32))+'px');
 }
 if(!expanded){
  // Divide leftover space between rows, accounting for system bar insets.
  const room=grid.clientHeight-16,height=grid.firstElementChild.offsetHeight;
  const rows=Math.floor((room+6)/(height+6));
  const gap=rows>1?Math.floor((room-rows*height)/(rows-1)):6;
  const oldStride=grid._rowStride,offset=grid.scrollTop;
  grid.style.setProperty('--app-row-gap',Math.min(24,gap)+'px');
  const stride=height+parseFloat(getComputedStyle(grid).rowGap);
  // Android can reveal system bars just after a trigger has moved focus.
  if(oldStride&&oldStride!==stride&&offset>0)grid.scrollTop=Math.round(offset/oldStride)*stride;
  grid._rowStride=stride;
 }
 drawer.classList.toggle('has-pages',grid.scrollHeight>grid.clientHeight+1);
}
function renderDrawerGrid(grid){
 drawerIconObserver?.disconnect();
 const lazy=drawerFiltered.length>150&&typeof IntersectionObserver==='function';
 if(lazy&&!drawerIconObserver){
  drawerIconObserver=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(!target.isConnected)continue;
    if(isIntersecting)target.src=target.dataset.icon;
    else target.removeAttribute('src');
   }
  },{root:grid,rootMargin:'600px 0px'});
 }
 const items=drawerFiltered.map((a,i)=>{
  const node=drawerTile(a,lazy);
  node.dataset.index=i;
  if(lazy)drawerIconObserver.observe(node.querySelector('img'));
  return node;
 });
 drawerCards=items.map(node=>node.firstElementChild);
 grid.replaceChildren(...items);
}
let drawerRenderPreferences=null,drawerRenderGames=null;
function appPreference(pkg){return (drawerRenderPreferences?drawerRenderPreferences.get(pkg):drawerPreferences.find(a=>a.package===pkg))||{package:pkg}}
function drawerName(a){return appPreference(a.package).title||a.title}
function drawerImage(a){return appImagePreference(appPreference(a.package),a.package)}
function appImagePreference(p,pkg){return p.image||(p.packIcon?.pack&&p.packIcon?.name?'app-icon/'+pkg+'?pack='+encodeURIComponent(p.packIcon.pack)+'&drawable='+encodeURIComponent(p.packIcon.name):(appIconPack?'app-icon/'+pkg+'?pack='+encodeURIComponent(appIconPack):'icon/'+pkg))}
function drawerIsGame(a){return !!drawerGameEntry(a.package)}
function storeDrawerPreference(value){
 try{if(native?.saveApp){const r=JSON.parse(native.saveApp(JSON.stringify(value)));if(!r.ok)throw Error(r.message)}const i=drawerPreferences.findIndex(a=>a.package===value.package);if(i<0)drawerPreferences.push(value);else drawerPreferences[i]=value;return true}catch(e){$('#appearance-error').textContent=e.message;toast('Could not save app changes');return false}
}
function loadDrawerPreferences(){try{drawerPreferences=native?.appsPreferences?JSON.parse(native.appsPreferences()):drawerPreferences}catch{}}
// Per-open bookmarks never leak search results or stale package references into a new session.
const drawerPlaces=new Map();
let dockPackage='';
function switchDrawerTab(view,enter){
 const grid=$('#drawer-grid'),active=document.activeElement;
 if(!$('#drawer-search').value&&!$('#drawer-letter').value){
  const index=drawerCards.indexOf(active);
  const saved=drawerPlaces.get(drawerView);
  if(index>=0)drawerPlaces.set(drawerView,{pkg:active.dataset.package,index,column:drawerColumnAnchor?.target===active?drawerColumnAnchor.column:index%drawerColumns(drawerCards),top:grid.scrollTop,section:drawerSection});
  else if(saved)saved.top=grid.scrollTop;
 }
 drawerSearchOrigin=null;drawerView=view;$('#drawer-search').value='';$('#drawer-letter').value='';
 renderDrawer();
 const place=drawerPlaces.get(view),restore=place&&(view!=='home'||place.section===drawerSection);
 const tab=$('#drawer-tabs [aria-pressed=true]');
 if(restore)grid.scrollTop=place.top;
 if(!enter)return;
 const card=restore&&(drawerCards.find(n=>n.dataset.package===place.pkg)||drawerCards[Math.min(place.index,drawerCards.length-1)]);
 const target=card||drawerCards[0]||$('#app-sections [aria-expanded=true]')||$('#app-sections button')||tab;
 controllerFocus(target);
 if(card)drawerColumnAnchor={target,column:place.column};
}
function openApps(){drawerPlaces.clear();dockPackage='';drawerSearchOrigin=null;loadAppSections();refreshAppSectionOptions();drawerView='home';drawerSection='';$('#drawer-search').value='';$('#drawer-letter').value='';loadDrawerPreferences();showDialog('#apps-drawer');renderDrawer();if(native?.drawerApps){drawerLoading=true;native.drawerApps()}($('#app-sections button')||$('#drawer-search')).focus({preventScroll:true})}
function openDrawerApp(a){effect('launch');native?.launchApp?.(a.package)}
function drawerTile(a,deferIcon=false){const item=el('div','drawer-item'),b=el('button','drawer-app');b.dataset.package=a.package;b.setAttribute('aria-label','Open '+drawerName(a));const im=el('img');im.alt='';im.decoding='async';if(deferIcon)im.dataset.icon=drawerImage(a);else{im.loading='lazy';im.src=drawerImage(a)}b.append(im,el('span','',drawerName(a)));b.onclick=e=>{if(e.detail!==0&&b._held){b._held=false;return;}if(e.detail===0||performance.now()>pinIgnoreClickUntil)openDrawerApp(a)};b.onpointerdown=e=>{b._held=false;startPinDrag(e,a.package);startAppHold(e,b,a.package)};b.oncontextmenu=e=>{e.preventDefault();if(!pinDrag?.active&&performance.now()>pinIgnoreClickUntil){cancelAppHold();editDrawerApp(a.package)}};b.setAttribute('aria-description','Press X or long-press to edit');item.append(b);return item}
// Lookup tables live only for this synchronous render; edits never see stale entries.
function renderDrawer(){
 const previousPreferences=drawerRenderPreferences,previousGames=drawerRenderGames;
 drawerRenderPreferences=new Map();drawerRenderGames=new Map();
 for(const a of drawerPreferences)if(!drawerRenderPreferences.has(a.package))drawerRenderPreferences.set(a.package,a);
 for(const g of games)if(g.kind!=='shortcut'&&!g.intentUri&&!drawerRenderGames.has(g.package))drawerRenderGames.set(g.package,g);
 try{renderDrawerContents()}finally{drawerRenderPreferences=previousPreferences;drawerRenderGames=previousGames;}
}
function renderDrawerContents(){
 drawerColumnAnchor=null;
 if(drawerSection&&!appSections.some(s=>s.id===drawerSection))drawerSection='';
 const home=drawerView==='home'&&!$('#drawer-search').value.trim()&&!$('#drawer-letter').value;renderAppSections(home);
 const focusedItem=document.activeElement?.closest('#drawer-grid .drawer-item'),focusedPackage=focusedItem?.querySelector('.drawer-app')?.dataset.package,focusedIndex=Number(focusedItem?.dataset.index||0),focusedTab=document.activeElement?.closest('#drawer-tabs button')?.dataset.drawerView;
 $('#drawer-search').placeholder=drawerView==='other'?'Search non-game apps…':'Search every installed app…';$('#drawer-search').setAttribute('aria-label',drawerView==='other'?'Search non-game apps':'Search installed apps');
 const q=normalize($('#drawer-search').value).trim(),letter=$('#drawer-letter').value;
 const available=drawerCatalog.filter(a=>!q?(drawerView==='home'&&drawerSection&&appSection(a)===drawerSection&&!appPreference(a.package).hideFromSections||drawerView==='all'||drawerView==='other'&&!drawerIsGame(a)||drawerView==='pinned'&&appPreference(a.package).pinned||drawerView==='recent'&&appPreference(a.package).lastUsed>0):(drawerView!=='other'||!drawerIsGame(a))&&normalize(drawerName(a)+' '+a.title+' '+a.package+' '+(drawerGameEntry(a.package)?.title||'')).includes(q));
 drawerFiltered=available.filter(a=>!letter||(letter==='#'?!/^[A-Z]/.test(normalize(drawerName(a)).toUpperCase()):normalize(drawerName(a)).toUpperCase().startsWith(letter)));
 drawerFiltered.sort((a,b)=>(!q&&drawerView==='pinned'?(appPreference(a.package).order||0)-(appPreference(b.package).order||0):!q&&drawerView==='recent'?(appPreference(b.package).lastUsed||0)-(appPreference(a.package).lastUsed||0):0)||compareTitles(drawerName(a),drawerName(b)));
 $('#drawer-tabs').replaceChildren(...[['home','Categories'],['pinned','Pinned'],['recent','Recent'],['other','Non-game apps'],['all','All apps']].map(([key,label])=>{const b=el('button','secondary',label);b.dataset.drawerView=key;b.setAttribute('aria-pressed',String(key===drawerView));b.onclick=()=>switchDrawerTab(key,document.body.dataset.input==='controller');return b}));
 const grid=$('#drawer-grid');
 const scope=JSON.stringify([drawerView,drawerSection,q,letter]);
 if(grid.dataset.scope!==scope){grid.scrollTop=0;grid.style.paddingBottom='';grid.dataset.scope=scope}
 renderDrawerGrid(grid);
 $('#drawer-status').textContent=drawerFiltered.length?`${drawerFiltered.length.toLocaleString()} apps${q?(drawerView==='other'?' · Searching non-game apps':' · Searching all installed apps'):canDragPins()?' · Drag sideways to reorder':''}`:drawerLoading?'Loading apps…':drawerView==='pinned'&&!q&&!letter?'In Non-game apps, press X or long-press an app, then choose Pin this app.':drawerView==='recent'&&!q&&!letter?'Apps you open through Wayfinder will appear here.':'No matching apps.';
 if(home)$('#drawer-status').textContent=drawerSection?(appSections.find(s=>s.id===drawerSection).name+' · '+drawerFiltered.length+' apps'+(!drawerFiltered.length?' · In All apps, press X or long-press an app to assign it here.':'')):'';
 $('#drawer-status').hidden=home&&(!drawerSection||drawerFiltered.length>0);
 $('#drawer-grid').hidden=home&&!drawerSection;$('#drawer-letter').parentElement.hidden=home;
 $('#apps-drawer').classList.toggle('letter-jumps',drawerHoldsEnabled());
 if(!grid.hidden&&drawerCards.length)sizeDrawerGrid();else $('#apps-drawer').classList.remove('has-pages');
 if(focusedPackage){const cards=drawerCards,b=cards.find(b=>b.dataset.package===focusedPackage)||cards[Math.min(focusedIndex,cards.length-1)];b?.focus({preventScroll:true});if(!b)(home?(document.querySelector('#app-sections [data-section="'+lastAppSection+'"]')||$('#app-sections button')||$('#manage-app-sections')):$('#drawer-search')).focus({preventScroll:true});}
 if(focusedTab)[...$('#drawer-tabs').children].find(b=>b.dataset.drawerView===focusedTab)?.focus({preventScroll:true});
}
function closeAppAppearance(){
 const editor=$('#app-appearance');if(!editor.open)return;
 const children=[...document.querySelectorAll('dialog[open]')].filter(d=>d._openedOrder>editor._openedOrder).sort((a,b)=>b._openedOrder-a._openedOrder);
 for(const child of children)hideDialog('#'+child.id);
 hideDialog('#app-appearance');
}
function editDrawerApp(pkg){const a=drawerCatalog.find(a=>a.package===pkg);if(!a)return;appearanceDraft={...appPreference(pkg)};$('#appearance-name').value=drawerName(a);refreshAppSectionOptions(appearanceDraft.section||'auto');$('#appearance-section-hidden').checked=!!appearanceDraft.hideFromSections;$('#appearance-pinned').checked=!!appearanceDraft.pinned;const pins=drawerPreferences.filter(a=>a.pinned).sort((a,b)=>(a.order||0)-(b.order||0));$('#appearance-order').value=appearanceDraft.pinned?pins.findIndex(a=>a.package===pkg)+1:pins.length+1;$('#appearance-order').max=String(pins.length+(appearanceDraft.pinned?0:1));
 $('#appearance-order').disabled=!appearanceDraft.pinned;
 $('#appearance-image').src=drawerImage(a);$('#appearance-error').textContent='';refreshAppGameAction();$('#appearance-uninstall').hidden=!native?.canUninstallApp?.(pkg);showDialog('#app-appearance')}
// Shortcuts can share a host package without representing the app itself.
function drawerGameEntry(pkg){return drawerRenderGames?drawerRenderGames.get(pkg):games.find(g=>g.package===pkg&&g.kind!=='shortcut'&&!g.intentUri)}
function refreshAppGameAction(){
 $('#appearance-game').textContent=drawerGameEntry(appearanceDraft?.package)?'Edit game entry':'Add to game library';
}
function editDrawerGame(){
 const a=drawerCatalog.find(a=>a.package===appearanceDraft?.package);if(!a){$('#appearance-error').textContent='This app is no longer available. Close this editor to refresh the app list.';return;}
 const existing=drawerGameEntry(a.package);
 if(existing){editGame(existing);return}
 editGame({id:'new_'+Date.now()+'_'+Math.floor(Math.random()*100000),
  title:$('#appearance-name').value.trim()||drawerName(a),genre:'Uncategorized',kind:'app',
  package:a.package,action:'android.intent.action.MAIN',image:appearanceDraft.image||'icon/'+a.package,lastPlayed:0},true);
}
function renderPinnedApps(){const root=$('#seattle-apps');if(!root)return;const focusedPackage=document.activeElement?.closest('.pinned-app')?.dataset.package;const preferences=new Map();
 for(const pref of drawerPreferences)if(!preferences.has(pref.package))preferences.set(pref.package,pref);
 const apps=drawerCatalog.filter(a=>preferences.get(a.package)?.pinned)
  .sort((a,b)=>(preferences.get(a.package).order||0)-(preferences.get(b.package).order||0));
 root.replaceChildren();if(!apps.length)return;root.append(el('p','eyebrow','PINNED APPS'));const row=el('div','pinned-apps-row');for(const a of apps){const b=el('button','pinned-app');b.dataset.package=a.package;const im=el('img');im.src=drawerImage(a);im.alt='';b.append(im,el('span','',drawerName(a)));b.onclick=e=>{if(e.detail===0||performance.now()>pinIgnoreClickUntil)openDrawerApp(a)};b.oncontextmenu=e=>{e.preventDefault();if(!pinDrag?.active&&performance.now()>pinIgnoreClickUntil)editDrawerApp(a.package)};row.append(b)}root.append(row);if(focusedPackage)[...root.querySelectorAll('.pinned-app')].find(b=>b.dataset.package===focusedPackage)?.focus({preventScroll:true});}
function appsEvent(event,data){
 if(event==='iconPackCatalog'){receivePackCatalog(data);return true;}
 if(event==='iconPacks'){availableIconPacks=data.packs||[];renderIconPackPicker();return true;}
 if(event==='drawerInstalled'){drawerLoading=false;drawerCatalog=[...new Map(data.apps.map(a=>[a.package,a])).values()];loadDrawerPreferences();if($('#apps-drawer').open)renderDrawer();renderPinnedApps();return true}
 if(event==='appLaunched'){
  loadDrawerPreferences();
  // Leave the current grid intact unless recency actually controls its order.
  if($('#apps-drawer').open&&drawerView==='recent'&&!$('#drawer-search').value){
   renderDrawer();
   if(document.activeElement?.closest('#drawer-grid'))controllerFocus(document.activeElement,true);
  }
  return true;
 }
 if(event==='cover'&&appearanceDraft&&data.id==='app_'+appearanceDraft.package){appearanceDraft.image=data.image;$('#appearance-image').src=data.image;return true}
 if(event==='restored'){loadAppSections();loadDrawerPreferences();refreshAppSectionOptions();renderPinnedApps();if($('#apps-drawer').open)renderDrawer()}
 return false;
}
// A swipe can leave DOM focus on a tile well outside the scroller. The first
// controller press must show a selection before an app can open or be edited.
function recoverDrawerFocus(){
 const b=document.activeElement;
 if(!b?.matches('#drawer-grid .drawer-app'))return false;
 const grid=$('#drawer-grid'),view=grid.getBoundingClientRect(),box=b.getBoundingClientRect();
 const middle=box.top+box.height/2;
 if(middle>=view.top&&middle<view.bottom)return false;
 const {first,cols}=drawerMetrics();
 const col=Number(b.parentElement.dataset.index)%cols;
 focusDrawerRow(drawerCards,first*cols,col);
 return true;
}
function resizeDrawerGrid(){
 sizeDrawerGrid();
 const active=document.activeElement;
 if(document.body.dataset.input==='controller'&&active?.matches('#drawer-grid .drawer-app')&&topDialog()===$('#apps-drawer'))
  controllerFocus(active,true);
}
function appsController(action){
 if((action==='activate'||action==='edit')&&recoverDrawerFocus())return true;
 if(action==='back'&&dismissDrawerSearch())return true;
 if(['up','down','left','right','pageUp','pageDown'].includes(action)&&navigateDrawerGrid(action))return true;
 if(sectionController(action))return true;
 if(action==='back')return false;
 if(action==='search'){rememberDrawerSearch();controllerFocus($('#drawer-search'));native?.showKeyboard?.();return true}
 if(action==='edit'){const pkg=document.activeElement?.closest('.drawer-item')?.querySelector('.drawer-app')?.dataset.package;if(pkg)editDrawerApp(pkg);return true}
 if(action==='genreNext'||action==='genrePrev'){
  const list=['home','pinned','recent','other','all'];
  switchDrawerTab(list[(list.indexOf(drawerView)+(action==='genreNext'?1:list.length-1))%list.length],true);
  return true;
 }
 return false;
}
let drawerColumnAnchor=null;
function drawerColumns(cards){
 const top=cards[0].parentElement.offsetTop;
 let n=1;
 while(n<cards.length&&cards[n].parentElement.offsetTop===top)n++;
 return n;
}
function focusDrawerRow(cards,start,column){
 const target=cards[Math.min(start+column,cards.length-1)];
 controllerFocus(target);
 // Remember the preferred column when the last row is short.
 drawerColumnAnchor={target,column};
}
function navigateDrawerGrid(action){
 const active=document.activeElement;
 const expanded=$('#apps-drawer').classList.contains('section-expanded');
 const selectedTab=$('#drawer-tabs [aria-pressed=true]');
 if(active.closest('#drawer-tabs')&&action==='down'){
  if(active!==selectedTab){switchDrawerTab(active.dataset.drawerView,true);return true;}
  if($('#app-sections').offsetHeight)controllerFocus($('#app-sections [aria-expanded=true]')||$('#app-sections button'));
  else{
   const cards=drawerCards;
   if(cards.length)focusDrawerRow(cards,0,drawerColumnAnchor?.target===active?drawerColumnAnchor.column:0);
  }
  return true;
 }
 if(active.matches('#drawer-search')&&action==='down'&&selectedTab){
  controllerFocus(selectedTab);return true;
 }
 const item=active.closest('#drawer-grid .drawer-item');
 if(action==='pageUp'||action==='pageDown'){
  if(item||!$('#drawer-grid').hidden)pageDrawerGrid(action==='pageUp'?-1:1);
  return true;
 }
 if(!item)return false;
 const cards=drawerCards;
 const metrics=drawerMetrics();
 const i=visibleDrawerIndex(metrics);
 // After touch scrolling, resume navigation in the visible rows.
 if(active!==cards[i]){controllerFocus(cards[i]);return true;}
 if(action==='left'||action==='right'){
  const next=cards[i+(action==='right'?1:-1)];
  if(next)controllerFocus(next);
  return true;
 }
 const cols=metrics.cols,row=i-i%cols;
 const col=drawerColumnAnchor?.target===active?drawerColumnAnchor.column:i%cols;
 const up=action==='up',start=row+(up?-cols:cols);
 if(start<0){
  const target=expanded&&$('#app-sections').offsetHeight?$('#app-sections [aria-expanded=true]'):selectedTab;
  controllerFocus(target);
  drawerColumnAnchor={target,column:col};
 }else if(start<cards.length)focusDrawerRow(cards,start,col);
 else if(expanded){
  const pins=$('#app-dock').querySelectorAll('.drawer-app');
  if(pins.length)controllerFocus(pins[Math.min(i%cols,pins.length-1)]);
 }
 return true;
}

// Use the actual viewport, including compact categories and rotated devices.
function drawerMetrics(){
 const grid=$('#drawer-grid'),style=getComputedStyle(grid);
 const gap=parseFloat(style.rowGap)||0;
 const stride=grid.firstElementChild.offsetHeight+gap;
 const rows=Math.max(1,Math.floor((grid.clientHeight-16+gap)/stride));
 const cols=drawerColumns(drawerCards);
 const first=Math.round(grid.scrollTop/stride);
 return {grid,stride,rows,cols,first};
}
function visibleDrawerIndex({first,rows,cols}){
 const item=document.activeElement.closest('#drawer-grid .drawer-item');
 const index=item?Number(item.dataset.index):-1;
 if(index>=first*cols&&index<(first+rows)*cols)return index;
 return Math.min(first*cols,drawerCards.length-1);
}
function pageDrawerGrid(direction){
 if(!drawerCards.length)return;
 const metrics=drawerMetrics(),{grid,stride,rows,cols,first}=metrics;
 const i=visibleDrawerIndex(metrics),last=Math.ceil(drawerCards.length/cols)-1;
 const col=drawerColumnAnchor?.target===drawerCards[i]?drawerColumnAnchor.column:i%cols;
 const row=Math.max(0,Math.min(last,Math.floor(i/cols)+direction*rows));
 const top=Math.max(0,Math.min(last-rows+1,first+direction*rows));
 grid.scrollTop=top*stride;
 focusDrawerRow(drawerCards,row*cols,col);
}
function initApps(){
 new ResizeObserver(resizeDrawerGrid).observe($('#drawer-grid'));
 const badge=el('div','');badge.id='drawer-jump-badge';badge.setAttribute('aria-live','polite');
 $('#apps-drawer').append(badge);
 $('#apps-drawer').addEventListener('close',()=>{if(triggerHold?.apps)cancelPageTrigger()});
 lastIconPack=typeof saved.lastIconPack==='string'?saved.lastIconPack:'';
 appIconPack=typeof saved.appIconPack==='string'?saved.appIconPack:'';
 $('#app-icon-pack').onchange=()=>{appIconPack=$('#app-icon-pack').value;persist();renderDrawer();renderPinnedApps();};
 $('#refresh-icon-packs').onclick=()=>{native?.iconPacks?.();};renderIconPackPicker();native?.iconPacks?.();
 window.addEventListener('librarychange',()=>{if($('#apps-drawer').open)renderDrawer();});
 $('#apps-drawer').addEventListener('focusin',trackDrawerFocus);
 $('#drawer-search').addEventListener('pointerdown',()=>rememberDrawerSearch());
 initPinDrag();initAppHold();initManualPackPicker();
 $('#apps-drawer').addEventListener('close',()=>{
  syncSystemBarColor();
  if(document.hidden||topDialog()||!matchMedia('(prefers-reduced-motion:no-preference)').matches)return;
  const shade=el('div','apps-return-shade');
  shade.style.backgroundColor=getComputedStyle($('#apps-drawer')).getPropertyValue('--bg');
  shade.setAttribute('aria-hidden','true');document.body.append(shade);
  shade.onanimationend=shade.onanimationcancel=()=>shade.remove();setTimeout(()=>shade.remove(),250);
 });
 $('#apps-drawer').addEventListener('cancel',e=>{e.preventDefault();if(!dismissDrawerSearch()&&!closeAppSection())hideDialog('#apps-drawer')});
 $('#open-apps').onclick=openApps;$('#close-apps').onclick=()=>hideDialog('#apps-drawer');$('#android-settings').onclick=()=>native?.androidSettings?.();
 $('#drawer-search').oninput=()=>{$('#drawer-letter').value='';renderDrawer()};$('#drawer-letter').replaceChildren(...['','#',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l=>{const o=el('option','',l||'All');o.value=l;return o}));$('#drawer-letter').onchange=()=>{renderDrawer()};
 $('#close-appearance').onclick=()=>hideDialog('#app-appearance');$('#app-appearance').addEventListener('close',()=>{if(!$('#app-appearance').open)appearanceDraft=null});
 $('#appearance-reset-name').onclick=()=>{const a=drawerCatalog.find(a=>a.package===appearanceDraft?.package);if(a){delete appearanceDraft.title;$('#appearance-name').value=a.title;}};
 $('#appearance-reset').onclick=()=>{const a=drawerCatalog.find(a=>a.package===appearanceDraft?.package);if(!a){$('#appearance-error').textContent='This app is no longer available. Close this editor to refresh the app list.';return}delete appearanceDraft.image;delete appearanceDraft.packIcon;$('#appearance-image').src=appImagePreference(appearanceDraft,a.package)};
 $('#appearance-game').onclick=editDrawerGame;
 $('#appearance-pinned').onchange=e=>{$('#appearance-order').disabled=!e.target.checked};
 $('#editor').addEventListener('close',()=>{if($('#app-appearance').open){refreshAppGameAction();if($('#apps-drawer').open)renderDrawer()}});
 $('#appearance-uninstall').onclick=()=>{const pkg=appearanceDraft?.package;if(pkg&&native?.canUninstallApp?.(pkg))native.uninstallApp(pkg);};
 $('#appearance-info').onclick=()=>native?.appInfo?.(appearanceDraft.package);
 $('#app-appearance-form').onsubmit=e=>{e.preventDefault();const a=drawerCatalog.find(a=>a.package===appearanceDraft?.package);if(!a){$('#appearance-error').textContent='This app is no longer available. Close this editor to refresh the app list.';return}const title=$('#appearance-name').value.trim();if(!title){$('#appearance-error').textContent='Enter a name.';return}const value={...appearanceDraft,title:title===a.title?'':title,pinned:$('#appearance-pinned').checked,section:$('#appearance-section').value,hideFromSections:$('#appearance-section-hidden').checked};
 delete value.classification;
 const pinned=drawerPreferences.filter(x=>x.pinned&&x.package!==a.package).sort((a,b)=>(a.order||0)-(b.order||0));const position=Math.max(0,Math.min(pinned.length,Number($('#appearance-order').value)-1||0));value.order=pinned.length===0?0:position===0?(pinned[0].order||0)-1:position>=pinned.length?(pinned[pinned.length-1].order||0)+1:((pinned[position-1].order||0)+(pinned[position].order||0))/2;
 if(storeDrawerPreference(value)){
  hideDialog('#app-appearance');renderDrawer();renderPinnedApps();
  // The edited name can move an app to the other end of the sorted grid.
  if(document.activeElement.matches('#drawer-grid .drawer-app'))controllerFocus(document.activeElement,true);
  toast('App appearance saved');
 }};
 loadDrawerPreferences();if(native?.drawerApps)native.drawerApps();
}

function renderIconPackPicker(){const options=[{package:"",title:"System icons"},...availableIconPacks];if(appIconPack&&!options.some(p=>p.package===appIconPack))options.push({package:appIconPack,title:"Unavailable pack (using system icons)"});$("#app-icon-pack").replaceChildren(...options.map(p=>{const o=el("option","",p.title);o.value=p.package;return o}));$("#app-icon-pack").value=appIconPack;$("#icon-pack-status").textContent=availableIconPacks.length?availableIconPacks.length+" installed icon packs found.":"Install an Android icon pack, then choose Refresh packs.";}

let appHold=null;
function cancelAppHold(){if(appHold)clearTimeout(appHold.timer);appHold=null;}
function startAppHold(e,button,pkg){
 cancelAppHold();if(e.button>0||e.isPrimary===false)return;
 const hold={id:e.pointerId,x:e.clientX,y:e.clientY,button,pkg};appHold=hold;
 hold.timer=setTimeout(()=>{if(appHold!==hold||!button.isConnected||pinDrag?.active)return;appHold=null;button._held=true;finishPinDrag(true);pinIgnoreClickUntil=performance.now()+700;editDrawerApp(pkg);},550);
}
function initAppHold(){
 document.addEventListener('pointermove',e=>{if(appHold&&e.pointerId===appHold.id&&Math.hypot(e.clientX-appHold.x,e.clientY-appHold.y)>8)cancelAppHold();},true);
 for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{if(appHold&&e.pointerId===appHold.id)cancelAppHold();},true);
 document.addEventListener('scroll',cancelAppHold,true);window.addEventListener('blur',cancelAppHold);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAppHold()});$('#apps-drawer').addEventListener('close',cancelAppHold);
}

let drawerSearchOrigin=null,drawerMoveAt=0,drawerSettle;
function rememberDrawerSearch(b=document.activeElement){
 if(drawerSearchOrigin||$('#drawer-search').value)return;
 const grid=$('#drawer-grid');
 drawerSearchOrigin={pkg:b.dataset.package,dock:!!b.closest('#app-dock'),section:b.dataset.section,
  letter:$('#drawer-letter').value,scroll:grid.scrollTop,left:$('#app-sections').scrollLeft,top:$('#apps-drawer').scrollTop};
}
function dismissDrawerSearch(){
 const input=$('#drawer-search');
 if(!input.value&&document.activeElement!==input)return false;
 const origin=drawerSearchOrigin;
 drawerSearchOrigin=null;input.value='';native?.hideKeyboard?.();
 $('#drawer-letter').value=origin?.letter||'';renderDrawer();
 const grid=$('#drawer-grid'),strip=$('#app-sections');
 const buttons=(origin?.dock?$('#app-dock'):grid).querySelectorAll('.drawer-app');
 const target=[...buttons].find(b=>b.dataset.package===origin?.pkg)||
  [...strip.children].find(b=>b.dataset.section===origin?.section)||grid.querySelector('.drawer-app')||strip.firstElementChild||$('#manage-app-sections');
 target.focus({preventScroll:true});
 grid.scrollTop=origin?.scroll||0;strip.scrollLeft=origin?.left||0;$('#apps-drawer').scrollTop=origin?.top||0;
 return true;
}
function trackDrawerFocus(e){
 drawerColumnAnchor=null;
 const drawer=$('#apps-drawer');
 drawer.classList.toggle('can-edit',!!e.target.closest('.drawer-item'));
 if(e.target.matches('#drawer-search')&&!drawerSearchOrigin&&e.relatedTarget?.closest('#apps-drawer'))rememberDrawerSearch(e.relatedTarget);
 if(e.target.closest('#app-dock .drawer-app'))dockPackage=e.target.dataset.package;
 if(!e.target.closest('.drawer-app,.app-section'))return;
 if(!$('#drawer-search').value)drawerSearchOrigin=null;
 const now=performance.now();
 if(now-drawerMoveAt<110){
  drawer.classList.add('rapid-apps');clearTimeout(drawerSettle);
  drawerSettle=setTimeout(()=>drawer.classList.remove('rapid-apps'),125);
 }
 drawerMoveAt=now;
}
function toggleDrawerSection(id){
 drawerSearchOrigin=null;
 const strip=$('#app-sections'),opening=!!id;
 const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(opening)effect('select');
 const old=motion?[...strip.querySelectorAll('.section-art,strong')].map(n=>n.getBoundingClientRect()):[];
 lastAppSection=id||drawerSection;drawerSection=id;renderDrawer();
 const card=[...strip.children].find(b=>b.dataset.section===lastAppSection);
 controllerFocus((opening&&$('#drawer-grid .drawer-app'))||card);
 if(!motion)return;
 const labels=[...strip.querySelectorAll('.section-art,strong')];
 const rects=labels.map(n=>n.getBoundingClientRect());
 labels.forEach((node,i)=>{
  const start=old[i],end=rects[i];
  if(!start||end.right<0||end.left>innerWidth)return;
  node.animate([{transform:'translate('+(start.left-end.left)+'px,'+(start.top-end.top)+'px)',opacity:.55},{transform:'none',opacity:1}],{duration:180,easing:'ease-out'});
 });
 if(opening)$('#drawer-grid').animate([{opacity:.15},{opacity:1}],{duration:145,easing:'ease-out'});
}

function drawerHoldsEnabled(){
 if($('#drawer-grid').hidden||!drawerFiltered.length||$('#drawer-letter').value)return false;
 // Search results are alphabetical even when the originating tab isn't.
 return !!$('#drawer-search').value.trim()||!['pinned','recent'].includes(drawerView);
}
function drawerJumpStep(direction,hold){
 if(!hold.entries){
  const prefs=new Map(drawerPreferences.map(p=>[p.package,p]));
  hold.entries=libraryJumpSections(drawerFiltered.map(a=>({
   id:a.package,title:prefs.get(a.package)?.title||a.title
  })),'title');
 }
 const index=visibleDrawerIndex(drawerMetrics());
 const current=hold.entries.findIndex(s=>index>=s.index&&index<s.index+s.count);
 if(current<0)return cancelPageTrigger();
 const next=hold.entries[current+direction];
 if(next){
  const card=drawerCards[next.index];
  if(!card||card.dataset.package!==next.id)return cancelPageTrigger();
  controllerFocus(card);effect('page');
 }
 $('#drawer-jump-badge').textContent=(next||hold.entries[current]).label;
}
