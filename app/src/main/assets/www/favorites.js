function sections(){return [{label:'All games',genre:'',favorite:false},{label:'★ Favorites',genre:'',favorite:true},...genres.map(g=>({label:g,genre:g,favorite:false}))]}
function sectionIndex(){return favoritesOnly?1:genre?Math.max(0,genres.indexOf(genre)+2):0}
function sectionLabel(){return favoritesOnly?'★ Favorites':genre||'All games'}
function stepSection(delta){if(presentation==='library'){const {list,active}=librarySections();libraryOpenSection((active+delta+list.length)%list.length);return}if(presentation==='seattle'){seattleStepSection(delta);return;}const list=sections(),next=list[(sectionIndex()+delta+list.length)%list.length];favoritesOnly=next.favorite;setGenre(next.genre,true)}
function setFavoriteButton(button,g){button.disabled=!g;const on=g?.favorite===true;button.textContent=on?'★':'☆';button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Remove from favorites':'Add to favorites');button.title=on?'Remove from favorites · Select':'Add to favorites · Select'}
function syncFavoriteCard(b,g){let badge=b.querySelector('.favorite-badge');if(g.favorite===true){if(!badge){badge=el('span','favorite-badge','★');badge.setAttribute('aria-hidden','true');(b.querySelector('.ulm-label')||b).append(badge)}}else badge?.remove();b.setAttribute('aria-label','Play '+g.title+(g.favorite?' · Favorite':''))}
// Status belongs on mixed lists. The toggle remains available inside Favorites.
function showFavoriteStatus(game){return !favoritesOnly && game?.favorite===true}
function syncFavoritesUI(){
 $('#grid').toggleAttribute('data-favorites-only',favoritesOnly);
 const b=$('#favorites-section');b.classList.toggle('active',favoritesOnly);b.setAttribute('aria-pressed',String(favoritesOnly));setLabelText($('#favorites-count'),games.filter(g=>g.favorite===true).length);$('#presentation-sort').value=presentation==='oxford'?'az':sort;setLabelText($('#empty h2'),favoritesOnly&&!query?'No favorites yet':'No games found');$('#empty p').textContent=favoritesOnly&&!query?'Open a game’s details and press the star, or select a game and press Select.':'Try another title or browse all genres.'}
function toggleFavorite(id){
 const g=games.find(g=>g.id===id);if(!g)return;
 const inputMode=document.body.dataset.input;
 const value=g.favorite!==true;
 try{if(native){const response=JSON.parse(native.favorite?native.favorite(id,value):native.save(JSON.stringify({...g,favorite:value})));if(!response.ok){toast(response.message||'Could not save favorite');return}}}catch{toast('Could not save favorite');return}
 const oldIndex=(presentation==='copenhagen'?libraryShelf():filtered).findIndex(g=>g.id===id),focusId=document.activeElement?.id;
 g.favorite=value;update();
 if(presentation==='seattle')rain.focus();
 else if(presentation==='dashboard'&&(boxer.home||!filtered.length)){
  if(!boxer.home)dashboard.pane='categories';
  dashboardFocus();
 }else if((presentation==='vienna'||presentation==='prague')){
  // A removed favorite still exists in filtered and may be mounted in a
  // neighboring column. The freshly rendered active shelf owns selection.
  const active=$('#grid .expanded');
  controllerFocus(active?.querySelector('.presentation-selected')||active?.querySelector('.prague-heading,.vienna-heading'),true);
 }else{
  // The hand can have a different order and size from the full category.
  const shelf=presentation==='copenhagen'?libraryShelf():filtered;
  const next=shelf.find(g=>g.id===id)||shelf[Math.min(Math.max(0,oldIndex),shelf.length-1)];
  if(presentation!=='library'&&next){presentationId=next.id;renderPresentation()}
  const matches=next?[...document.querySelectorAll('#grid .game')].filter(b=>b.dataset.id===next.id):[];
  const nextCard=matches.find(b=>b.classList.contains('presentation-selected'))||matches[0];
  const target=(focusId&&document.getElementById(focusId)&&!document.getElementById(focusId).disabled&&document.getElementById(focusId).getClientRects().length)?document.getElementById(focusId):next?nextCard:presentation==='library'?$('#favorites-section'):presentation==='seattle'?$('#seattle-home'):$('#category-current');
  const focus=focusableControl(target)?target:libraryFocusTarget();
  // Removing the last favorite shouldn't open the keyboard.
  controllerFocus(!next&&focus?.matches('#search,#ulm-search')?emptySearchTarget():focus,true);
 }
 // Restoring focus after rebuilding rows must not turn a touch into controller input.
 if(inputMode==='touch'||inputMode==='pointer')document.body.dataset.input=inputMode;
 persist();window.interactionFeedback?.favorite(id,value);toast(value?'Added to Favorites':'Removed from Favorites');
}
function initFavorites(){
 $('#favorites-section').onclick=()=>{favoritesOnly=true;setGenre('',true)};
 $('#presentation-favorite').onclick=()=>toggleFavorite(presentationId);
 $('#presentation-sort').onchange=e=>{sort=e.target.value;$('#sort').value=sort;visible=72;update();persist()};
}

function clearRecent(id){
 const g=games.find(g=>g.id===id);if(!g)return;
 try{if(native){const response=JSON.parse(native.clearRecent?native.clearRecent(id):native.save(JSON.stringify({...g,lastPlayed:0})));if(!response.ok){toast(response.message||'Could not clear play history');return}}}catch{toast('Could not clear play history');return}
 g.lastPlayed=0;update();
 lastTrigger=[...document.querySelectorAll('#grid .game')].find(b=>b.dataset.id===id)||null;
 persist();toast('Removed from Recently Played');
}

// Reveal only inside the category scroller: never move the game area or steal focus.
function revealCategoryItem(container,item,horizontal=false){
 if(!container||!item||!container.getClientRects().length||!item.getClientRects().length)return;
 const bounds=container.getBoundingClientRect(),rect=item.getBoundingClientRect();
 // Terminal panes already reserve a gutter outside their whole-row scrollports.
 const terminal=!horizontal&&(presentation==='abbotsford'||presentation==='cambridge')&&
  ['grid','cambridge-categories','abbotsford-categories'].includes(container.id);
 const pad=terminal?0:8;
 const start=horizontal?bounds.left+container.clientLeft:bounds.top+container.clientTop;
 const size=horizontal?container.clientWidth:container.clientHeight;
 const before=horizontal?rect.left:rect.top,after=horizontal?rect.right:rect.bottom;
 let delta=0;
 if(after-before>size-pad*2)delta=before-start-pad;
 else if(before<start+pad)delta=before-start-pad;
 else if(after>start+size-pad)delta=after-(start+size-pad);
 if(delta)container.scrollTo({left:container.scrollLeft+(horizontal?delta:0),top:container.scrollTop+(horizontal?0:delta),behavior:'instant'});
}
function revealActiveCategory(){
 if(presentation==='library')revealCategoryItem($('#genres'),$('#genres .genre.active'));
 else if(presentation==='seattle')revealCategoryItem($('#seattle-categories'),$('#seattle-categories .active'),true);
}

// Each layout owns its reading position; search results never replace the unfiltered one.
let categoryPlaces={},renderedCategoryKey=null;
const categoryPlaceLayouts=new Set(['bend','brussels','flagstaff','osaka','monterey','cannes','florence','milan','rochester','sedona','bellevue','tokyo','sendai','hongkong','manhattan','bath','dashboard','library','seattle','kyoto','cupertino','oxford','berlin','venice','copenhagen','abbotsford','paloalto','redmond','sanfrancisco','atlantis']);
function categoryPlaceKey(){
 if(presentation==='monterey'&&!monterey.browsing())return null;
 if(alexandria.extraKey())return JSON.stringify(['library',{history:alexandria.extraKey()},query]);
 if(presentation==='seattle')return JSON.stringify(['seattle',[seattleBrowse,favoritesOnly,genre,rain.recent()],query]);
 if(!categoryPlaceLayouts.has(presentation))return null;
 // Preserve saved positions for existing shelves. Only escape custom names
 // that collide with a built-in key for this layout.
 const reserved=genre==='all'||genre==='favorites'||(presentation==='hongkong'&&genre==='recent')||(presentation==='seattle'&&genre==='dashboard');
 let shelf=favoritesOnly?'favorites':reserved?{genre}:genre||'all';
 if(monterey.history()||desktopRecent||(presentation==='sendai'&&sendaiRecent)||((presentation==='kyoto'&&kyotoRecent||presentation==='tokyo'&&tokyoRecent)))shelf={recent:true};
 else if(presentation==='hongkong'&&hongkongRecent)shelf='recent';
 else if(presentation==='copenhagen')shelf='table';
 else if(presentation==='seattle'&&!seattleBrowse&&!genre&&!favoritesOnly&&!query)shelf='dashboard';
 return JSON.stringify([presentation,shelf,query]);
}
function rememberCategoryPlace(){
 if(!renderedCategoryKey)return;
 const mode=JSON.parse(renderedCategoryKey)[0];
 if(mode!==presentation)return;
 const card=document.activeElement?.closest('#grid .game')||$('#grid .controller-selected')||$('#grid .presentation-selected');
 const id=['library','seattle'].includes(mode)?card?.dataset.id||(mode==='library'?controllerGameId:presentationId):presentationId;
 const index=filtered.findIndex(g=>g.id===id);if(index<0)return;
 delete categoryPlaces[renderedCategoryKey];
 // Bend pages have fixed slots and never restore scroll offsets.
 if(mode==='bend'){categoryPlaces[renderedCategoryKey]={id,index,visible};return}
 categoryPlaces[renderedCategoryKey]={id,index,visible,top:scrollY,gridTop:$('#grid').scrollTop,rows:[...document.querySelectorAll('.seattle-shelf')].filter(row=>row.scrollLeft>0).map(row=>({name:row.getAttribute('aria-label'),left:row.scrollLeft})),row:card?.closest('.seattle-shelf')?.getAttribute('aria-label')};
}
function prepareCategoryPlace(){
 // Snapshot the table before search chooses its own initial selection.
 if(presentation==='copenhagen'&&query&&!cph.home)copenhagenTemporary('search');
 if(presentation==='seattle'){renderedCategoryKey=null;return null}
 const key=categoryPlaceKey(),changed=key!==renderedCategoryKey;
 renderedCategoryKey=key;if(!key)return null;
 const place=categoryPlaces[key];
 if(!changed&&(!place||filtered.some(g=>g.id===place.id)))return null;
 const id=filtered.find(g=>g.id===(place?.id||(!place&&restoring?presentationId:null)))?.id||filtered[Math.min(place?.index||0,Math.max(0,filtered.length-1))]?.id||null;
 presentationId=id;controllerGameId=id;
 // Launchbiz can grow on demand. Start with the viewport plus overscan,
 // keeping enough rows for a remembered scroll offset and selection.
 const initial=presentation==='library'?alexandria.cols()*(Math.ceil(innerHeight/150)+1):72;
 // Previously loaded pages below the viewport can be appended again.
 const limit=presentation==='library'?initial+alexandria.cols()*Math.ceil((place?.top||0)/100):Infinity;
 visible=Math.max(initial,Math.min(limit,place?.visible||0),filtered.findIndex(g=>g.id===id)+1);
 return {place,id};
}
function restoreCategoryPlace(state){
 if(!state||(presentation==='bend'&&bendSwitching))return;
 const {place,id}=state,grid=$('#grid');
 if(presentation==='dashboard'&&place&&!boxer.home){
  const previous=grid.scrollTop;
  if(Math.abs(previous-place.gridTop)>1)grid.scrollTop=place.gridTop;
  const index=filtered.findIndex(g=>g.id===id);
  if(index>=0)dashboardRevealRow(Math.floor(index/dashboard.columns));
  if(grid.scrollTop!==previous)paintDashboard();
 }
 else if(presentation==='berlin'&&place){grid.scrollTop=place.gridTop;renderBerlin();}
 else if(['oxford','abbotsford','redmond','sanfrancisco','atlantis'].includes(presentation)&&place){grid.scrollTop=place.gridTop;revealCategoryItem(grid,grid.querySelector('.presentation-selected'));}
 for(const row of document.querySelectorAll('.seattle-shelf')){const saved=place?.rows?.find(s=>s.name===row.getAttribute('aria-label'));if(saved){row.scrollLeft=saved.left;row.seattleWindow?.paint();}}
 const matches=[...grid.querySelectorAll('.game')].filter(n=>n.dataset.id===id);
 const card=matches.find(n=>n.closest('.seattle-shelf')?.getAttribute('aria-label')===place?.row)||matches[0];
 if(presentation==='library'||presentation==='seattle'){
  grid.querySelectorAll('.presentation-selected,.controller-selected').forEach(n=>n.classList.remove('presentation-selected','controller-selected'));
  card?.classList.add('presentation-selected');
 }
 window.scrollTo({top:place?.top||0,behavior:'instant'});
 // Restore selection visually for touch too, without pulling focus out of search/settings.
 const browsingTabs=(presentation==='florence'&&florencePane==='tabs')||
  (presentation==='sedona'&&sedonaPane==='tabs')||(presentation==='bend'&&bendPane==='tabs')||
  (presentation==='brussels'&&brusselsPane==='tabs')||(presentation==='rochester'&&rochesterPane==='tabs');
 if(card&&!browsingTabs&&document.body.dataset.input!=='touch'&&!(presentation==='hongkong'&&hongkongPane==='tabs')&&!(isShowcase()&&showcasePane==='tabs')&&!topDialog()&&!editingField()&&!(presentation==='manhattan'&&manhattanPane==='tabs')&&!(presentation==='bath'&&bathPane==='tabs')&&!(presentation==='dashboard'&&dashboard.pane!=='games')&&!(presentation==='abbotsford'&&abbotsfordPane==='categories')&&!(presentation==='redmond'&&redmondBrowser.state.pane==='categories')&&!(presentation==='sanfrancisco'&&sanfranciscoPane==='categories')&&!(presentation==='atlantis'&&atlantisBrowser.state.pane==='categories'))controllerFocus(card,true);
}

function rememberedCategoryGame(items,id,key){
 const record=categoryPlaces['selection:'+key];
 return items.find(g=>g.id===id)||items[Math.min(record?.index||0,Math.max(0,items.length-1))];
}
function rememberCategoryIndex(items,id,key){
 const index=items.findIndex(g=>g.id===id);if(index>=0)categoryPlaces['selection:'+key]={index};
}

// A temporary search must not replace a shelf/list's normal reading position.
let ownSearchMode=null,ownSearchQuery='';
function preserveListSearchPosition(){
 // Standard category shelves have a separate place per query. Layouts that
 // manage their own game lists instead need the selection from before search.
 if(categoryPlaceLayouts.has(presentation)){ownSearchMode=null;return;}
 if(ownSearchMode!==presentation){ownSearchMode=presentation;ownSearchQuery=query;return;}
 if(!!ownSearchQuery===!!query){ownSearchQuery=query;return}
 const key='search-return:'+presentation;
 const scope=JSON.stringify([genre,favoritesOnly,presentation==='taipei'?taipeiCategory:
  presentation==='ithaca'?ithacaScope:presentation==='tacoma'?tacomaPage:null]);
 if(!ownSearchQuery&&query){
  const saved=categoryPlaces[key]={scope,id:presentationId};
  if(presentation==='ulm')saved.ulm={...ulmPositions};
  if(presentation==='cambridge')saved.cambridge={...cambridgePositions};
  if(presentation==='vienna'){saved.viennaKey=viennaKey;saved.vienna={...viennaPositions}}
  if(presentation==='prague'){saved.praguePlace=praguePlace();saved.pragueLink=pragueBoard.link;pragueBoard.link=null;pragueBoard.rows={}}
 }else if(ownSearchQuery&&!query&&categoryPlaces[key]){
  const saved=categoryPlaces[key];
  delete categoryPlaces[key];
  if(saved.scope===scope||['ulm','cambridge','vienna','prague'].includes(presentation))presentationId=saved.id;
  if(presentation==='ulm')ulmPositions={...saved.ulm};
  if(presentation==='cambridge')cambridgePositions={...saved.cambridge};
  if(presentation==='vienna'){viennaPositions={...saved.vienna};viennaKey=saved.viennaKey;}
  if(presentation==='prague'){if(saved.praguePlace){pragueRestorePlace({...saved.praguePlace,pin:pragueBoard.pin});pragueBoard.link=saved.pragueLink||null}else{praguePositions={...saved.prague};pragueKey=saved.pragueKey;}}
 }
 ownSearchQuery=query;
}

// Bound transient search history without discarding normal category positions.
function trimCategoryHistory(){
 const keys=Object.keys(categoryPlaces),searches=keys.filter(key=>{try{const value=JSON.parse(key);return Array.isArray(value)&&!!value[2]}catch{return false}});
 for(const key of searches.slice(0,-24))if(key!==renderedCategoryKey)delete categoryPlaces[key];
 const remaining=Object.keys(categoryPlaces);
 for(const key of remaining.slice(0,-512))if(key!==renderedCategoryKey)delete categoryPlaces[key];
}
