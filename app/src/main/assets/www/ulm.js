// Ulm uses text rows; only the optional selected cover is loaded.
let ulmArtwork=false,ulmLevel='categories',ulmSection='all',ulmPositions={},ulmCategoryKey='all',ulmSearchOpen=false;
let ulmRendered=null,ulmRows=new Map();
function ulmSections(){return [{key:'favorites',label:'Favorites',count:games.filter(g=>g.favorite).length},{key:'recent',label:'Recently played',count:games.filter(g=>g.lastPlayed>0).length},{key:'all',label:'All games',count:games.length},...genres.map(g=>({key:'genre:'+g,label:g,count:counts[g]||0}))].map(s=>({...s,count:searchSectionCount(s.key,s.count)}))}
function ulmApplyFilter(){
 if(presentation!=='ulm')return;
 if(!ulmSections().some(s=>s.key===ulmSection))ulmSection='all';
 genre=ulmLevel==='games'&&ulmSection.startsWith('genre:')?ulmSection.slice(6):'';favoritesOnly=ulmLevel==='games'&&ulmSection==='favorites';
}
function setUlmArtwork(value,save=true){ulmPeek=false;ulmArtwork=value===true;document.body.dataset.ulmArtwork=String(ulmArtwork);$('#ulm-artwork').value=ulmArtwork?'on':'off';refreshApplicableAppearanceControls();if(presentation==='ulm')ulmPreview();if(save)persist();}
let ulmLarge=false,ulmPeek=false,ulmSlots={},ulmPitch=54,ulmPage=8;
let ulmArtTimer,ulmArtTime=-Infinity,ulmArtId,ulmMotionTimer,ulmMotion;
function ulmLeave(){
 clearTimeout(ulmArtTimer);
 ulmPeek=false;ulmArtId=null;ulmCancelTitle();
 $('#ulm-cover').onerror=null;
}
function setUlmLarge(v){
 ulmLarge=v===true;
 $('#ulm-type').value=ulmLarge?'large':'standard';
 if(presentation==='ulm')ulmMeasure();
}
function ulmMeasure(){
 if(presentation!=='ulm')return;
 const grid=$('#grid'),h=grid.clientHeight;
 if(!h)return;
 const min=innerWidth>800?(ulmLarge?60:55):(ulmLarge?52:45);
 ulmPage=Math.max(1,Math.min(9,Math.floor(h/min)));
 ulmPitch=Math.floor(h/ulmPage);
 grid.style.setProperty('--ulm-pitch',ulmPitch+'px');
 grid.style.setProperty('--ulm-size',Math.max(17,Math.min(52,ulmPitch*.555,innerWidth*(ulmLarge?.046:.038)))+'px');
 activeStrip?.measure();
 ulmRestoreSlot();
}
function ulmKey(){return ulmLevel==='categories'?'root':ulmSection}
function ulmRememberSlot(){
 if(query||ulmSearchOpen)return;
 const row=$('#grid .ulm-selected');
 if(row)ulmSlots[ulmKey()]=Math.round((row.offsetTop-$('#grid').scrollTop)/ulmPitch);
}
function ulmRestoreSlot(){
 const grid=$('#grid'),row=grid.querySelector('.ulm-selected');
 if(!row)return;
 const slot=ulmSlots[ulmKey()];
 const n=!query&&Number.isInteger(slot)?Math.max(0,Math.min(ulmPage-1,slot)):Math.floor(ulmPage/2);
 grid.scrollTop=Math.max(0,row.offsetTop-n*ulmPitch);
 activeStrip?.paint();
 ulmRevealTitle()
}
function ulmCancelTitle(){
 clearTimeout(ulmMotionTimer);
 ulmMotion?.cancel();ulmMotion=null;
 $('#grid .ulm-running')?.classList.remove('ulm-running')
}
function ulmRevealTitle(){
 ulmCancelTitle();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 ulmMotionTimer=setTimeout(()=>{
  if(presentation!=='ulm'||document.hidden||topDialog())return;
  const label=$('#grid .ulm-selected .ulm-text');
  if(!label)return;
  const distance=label.scrollWidth-label.clientWidth;
  if(distance<=1)return;
  label.classList.add('ulm-running');
  const anim=label.firstElementChild.animate([{transform:'translateX(0)'},{transform:'translateX(-'+distance+'px)'}],
    {duration:Math.min(7000,Math.max(1200,distance*1000/48)),endDelay:900,fill:'forwards'});
  ulmMotion=anim;
  anim.onfinish=()=>{if(ulmMotion===anim)ulmCancelTitle()}
 },850)
}
function ulmLabel(title,game){
 const label=el('span','ulm-label'),text=el('span','ulm-text '+(game?'game-title':'ulm-title'));
 text.append(el('span','',title));label.append(text);return label
}
// Share the native fling and brake lifecycle with the other layouts.
function ulmSettle(){
 const grid=$('#grid');
 grid.scrollTop=Math.round(grid.scrollTop/ulmPitch)*ulmPitch;
 activeStrip?.paint();
 const y=grid.querySelector('.ulm-selected')?.offsetTop-grid.scrollTop;
 if(y>=0&&y+ulmPitch<=grid.clientHeight+1){ulmRememberSlot();ulmFocus();return}
 const n=Math.round(grid.scrollTop/ulmPitch)+Math.floor(ulmPage/2);
 const item=(ulmLevel==='games'?filtered:ulmSections())[n];
 if(item)ulmSelect(item.id??item.key,true)
}
function ulmTransition(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const grid=$('#grid');
 grid.getAnimations().filter(a=>a.id==='ulm-change').forEach(a=>a.cancel());
 grid.animate([{opacity:.68},{opacity:1}],{duration:90,id:'ulm-change',easing:'ease-out'})
}
function ulmFocus(){
 const grid=$('#grid'),row=grid.querySelector('.ulm-selected');
 if(!row){($('#grid .first-game-action')||$('#grid .show-all-matches')||$('#ulm-back')).focus({preventScroll:true});return;}
 row.focus({preventScroll:true});
 const top=row.offsetTop,bottom=top+ulmPitch,extent=ulmPage*ulmPitch;
 if(top<grid.scrollTop)grid.scrollTop=top;
 else if(bottom>grid.scrollTop+extent)grid.scrollTop=bottom-extent;
 activeStrip?.paint();ulmRememberSlot()
}
function ulmPreview(force=false){
 clearTimeout(ulmArtTimer);
 const show=presentation==='ulm'&&(ulmArtwork||ulmPeek)&&ulmLevel==='games'&&!!presentationId;
 const panel=$('#ulm-preview'),img=$('#ulm-cover');
 panel.hidden=!show;document.body.dataset.ulmPreview=String(show);
 if(!show){
  clearIllustrations();
  if(ulmArtId!==null){ulmArtId=null;img.onerror=null;img.removeAttribute('src');img.alt='';syncUlmCoverAppearance()}
  return
 }
 const g=filtered[activeStrip?.positions.get(presentationId)]||filtered.find(x=>x.id===presentationId);
 if(!g)return;
 if(ulmArtId===g.id&&gameImageMatches(img,g))return
 const ready=illustrationCache.get(g.image)?.naturalWidth;
 prepareIllustrations(filtered,activeStrip?.positions.get(g.id)??filtered.indexOf(g),Math.max(1,ulmPage-1));
 const delay=ready?0:100-(performance.now()-ulmArtTime);
 if(!force&&delay>0&&ulmArtId!=null){
  ulmArtTimer=setTimeout(()=>ulmPreview(true),delay);return
 }
 ulmArtTime=performance.now();ulmArtId=g.id;
 img.alt='';img.setAttribute('aria-label',g.title+' cover');
 if(g.image||g.package)loadGameCover(img,g);else{img.removeAttribute('src');img.style.visibility='hidden'}
 sizeUlmCover();syncUlmCoverAppearance()
}
window.ulmReleaseDirection=()=>{if(presentation==='ulm'&&ulmLevel==='games'&&(ulmPeek||ulmArtwork))ulmPreview(true)};
function ulmToggleArt(){
 if(ulmLevel!=='games'||!presentationId)return;
 if(ulmArtwork)setUlmArtwork(false);
 else{ulmPeek=!ulmPeek;refreshApplicableAppearanceControls();ulmPreview(true)}
 ulmRevealTitle()
}
function ulmMenu(){
 const b=$('#ulm-menu-art');
 b.hidden=ulmLevel!=='games'||!presentationId;
 b.textContent=ulmPeek||ulmArtwork?'Hide cover':'Show cover';
 showDialog('#ulm-menu')
}
function ulmSelect(id,focus=false){
 const gamesList=ulmLevel==='games',old=$('#grid .ulm-selected');
 const index=gamesList?(activeStrip?.positions.get(id)??filtered.findIndex(g=>g.id===id)):ulmSections().findIndex(s=>s.key===id);
 const row=activeStrip?activeStrip.paint(index):ulmRows.get(id);
 if(old!==row){
  if(old){old.classList.remove('ulm-selected','presentation-selected');old.tabIndex=-1}
  if(row){row.classList.add('ulm-selected');row.tabIndex=0}
 }
 if(gamesList){
  presentationId=controllerGameId=id;
  if(!query&&!ulmSearchOpen&&index>=0){
   ulmPositions[ulmSection]=id;
   categoryPlaces['selection:ulm:'+ulmSection]={index}
  }
  row?.classList.add('presentation-selected')
 }else ulmCategoryKey=id;
 const length=gamesList?filtered.length:ulmRows.size;
 setLabelText($('#ulm-position'),(index+1).toLocaleString()+' / '+length.toLocaleString());
 ulmPreview();if(focus)ulmFocus();ulmRevealTitle();queueCarouselSave()
}
function ulmOpen(key,focus=true){
 ulmRememberSlot();if(ulmPeek){ulmPeek=false;refreshApplicableAppearanceControls()}ulmSection=ulmCategoryKey=key;ulmLevel='games';
 ulmSearchOpen=!!query;presentationId=ulmPositions[key]||null;update();
 if(focus){ulmFocus();ulmTransition()}persist()
}
function ulmBack(){
 if(ulmPeek){ulmToggleArt();return true}
 if(query||ulmSearchOpen){
  query='';$('#search').value='';$('#ulm-search').value='';ulmSearchOpen=false;
  $('#ulm-search').blur();native?.hideKeyboard?.();presentationId=ulmPositions[ulmSection]||null;
  update();ulmFocus();persist();return true
 }
 if(ulmLevel==='games'){
  ulmRememberSlot();ulmLevel='categories';update();ulmFocus();ulmTransition();persist();return true
 }
 return false
}
function ulmSearch(){
 if(ulmLevel==='categories')ulmOpen('all',false);
 ulmRememberSlot();ulmSearchOpen=true;$('#ulm-back').hidden=false;$('#ulm-search').hidden=false;
 $('#ulm-search').focus({preventScroll:true});native?.showKeyboard?.()
}
function ulmMove(delta,repeated=false,page=false){
 const category=ulmLevel==='categories',list=category?ulmSections():filtered;
 if(!list.length)return;
 const i=category?list.findIndex(s=>s.key===ulmCategoryKey):activeStrip?.positions.get(presentationId)??list.findIndex(g=>g.id===presentationId);
 let n=Math.max(0,Math.min(list.length-1,Math.max(0,i)+delta));
 if(n===i&&!page&&!repeated)n=delta>0?0:list.length-1;
 if(n===i)return;
 if(page)$('#grid').scrollTop+=delta*ulmPitch;
 effect(page?'page':'move');
 ulmSelect(category?list[n].key:list[n].id,true)
}
function renderUlm(){
 const grid=$('#grid'),category=ulmLevel==='categories',list=ulmSections();
 setLabelText($('#ulm-heading'),category?'Categories':list.find(s=>s.key===ulmSection)?.label||'All games');
 $('#ulm-back').hidden=category&&!query&&!ulmSearchOpen;$('#ulm-search').hidden=!ulmSearchOpen&&!query;if(document.activeElement!==$('#ulm-search'))$('#ulm-search').value=query;
 const empty=!games.length&&!query&&!ulmSearchOpen;
 renderUlmHints(category,empty);
 ulmMeasure();
 if(empty){
  setLabelText($('#ulm-heading'),'Library');
  setLabelText($('#ulm-position'),'');ulmPreview();
  releaseGameStrip();ulmRows.clear();ulmRendered=null;presentationId=null;
  if(!grid.querySelector('.first-game-action'))grid.replaceChildren(firstGameButton());
  $('#load').hidden=$('#empty').hidden=true;
  return
 }
 const signature=category?JSON.stringify(list):JSON.stringify(filtered.map(g=>[g.id,g.title,!!g.favorite]));
 if(ulmRendered!==signature||grid.querySelector('.ulm-row')?.dataset.ulmLevel!==ulmLevel){
  releaseGameStrip();
  ulmRendered=signature;ulmRows=new Map();const frag=document.createDocumentFragment();
  if(category){for(const section of list){const b=el('button','ulm-row ulm-category');b.dataset.ulmLevel=ulmLevel;const label=ulmLabel(section.label,false);label.append(el('span','ulm-count',section.count.toLocaleString()));b.append(label);b.onclick=()=>ulmOpen(section.key);b.tabIndex=-1;ulmRows.set(section.key,b);frag.append(b);}}
  const create=g=>{const b=el('button','game ulm-row');b.dataset.id=g.id;b.dataset.ulmLevel=ulmLevel;b.append(ulmLabel(g.title,true));syncFavoriteCard(b,g);b.tabIndex=-1;
   b.onclick=()=>{ulmSelect(g.id);play(g.id,b)};
   b.oncontextmenu=e=>{e.preventDefault();ulmSelect(g.id);openGame(g.id,b)};
   b.onfocus=()=>{if(presentationId!==g.id)ulmSelect(g.id)};
   return b;
  }
  const windowed=!category&&filtered.length>72;
  if(windowed)frag.append(create(filtered[0]));
  else if(!category)for(const g of filtered){const b=create(g);ulmRows.set(g.id,b);frag.append(b)}
  grid.replaceChildren(frag);
  if(windowed)activeStrip=gameStrip(grid,filtered,create);
  if(!category&&!filtered.length){const msg=el('p','ulm-empty',query?'No matching titles.':ulmSection==='favorites'?'No favorites yet.':ulmSection==='recent'?'No recently played games.':'No games in this category.');grid.append(msg);}
 }
 const id=category?(list.some(s=>s.key===ulmCategoryKey)?ulmCategoryKey:'all'):(filtered.some(g=>g.id===presentationId)?presentationId:filtered.some(g=>g.id===ulmPositions[ulmSection])?ulmPositions[ulmSection]:rememberedCategoryGame(filtered,ulmPositions[ulmSection],'ulm:'+ulmSection)?.id||null);
 ulmSelect(id);ulmRestoreSlot();$('#load').hidden=true;$('#empty').hidden=true;
}
function ulmController(action,repeated=false){
 document.body.dataset.input='controller';
 if(action==='back'){ulmBack();return true;}
 if(action==='search'){ulmSearch();return true;}
 if(action==='menu'){ulmMenu();return true;}
 if(document.activeElement===$('#ulm-search')){if(action==='down'||action==='activate'){$('#ulm-search').blur();native?.hideKeyboard?.();ulmFocus();return true;}return false;}
 if(!games.length&&!query&&!ulmSearchOpen&&$('#grid .first-game-action')){
  if(action==='activate')appPicker();
  else controllerFocus($('#grid .first-game-action'),true);
  return true
 }
 if(action==='up'||action==='down'){ulmMove(action==='down'?1:-1,repeated);return true;}
 if(action==='pageUp'||action==='pageDown'){ulmMove((action==='pageDown'?1:-1)*Math.max(1,ulmPage-1),repeated,true);return true;}
 if(repeated&&(action==='left'||action==='right'))return true;
 if(action==='left'){ulmBack();return true;}
 if(action==='genreNext'||action==='genrePrev'){const list=ulmSections(),i=Math.max(0,list.findIndex(s=>s.key===(ulmLevel==='games'?ulmSection:ulmCategoryKey)));const next=list[(i+(action==='genreNext'?1:-1)+list.length)%list.length];if(ulmLevel==='games')ulmOpen(next.key);else ulmSelect(next.key,true);effect('page');return true;}
 if(action==='activate'||action==='right'){if(ulmLevel==='categories')ulmOpen(ulmCategoryKey);else if(action==='right')ulmToggleArt();else if(action==='activate'&&presentationId)play(presentationId,$('#grid .ulm-selected'));return true;}
 if(action==='edit'){if(ulmLevel==='games'){const g=filtered.find(g=>g.id===presentationId);if(g)editGame(g);}return true;}
 if(action==='favorite'){if(ulmLevel==='games'&&presentationId){toggleFavorite(presentationId);ulmFocus();}return true;}
 return false;
}
function initUlm(){
 new ResizeObserver(sizeUlmCover).observe($('#ulm-preview'));

 $('#ulm-cover').addEventListener('load',e=>{
  if(presentation!=='ulm'||ulmArtId!==presentationId)return;
  syncUlmCoverAppearance();
  if(!document.hidden&&!topDialog()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   e.target.getAnimations().filter(a=>a.id==='ulm-art').forEach(a=>a.cancel());
   e.target.animate([{opacity:.55},{opacity:1}],{duration:120,id:'ulm-art',easing:'ease-out'})
  }
 });

 $('#ulm-back').onclick=()=>ulmBack();$('#ulm-search-button').onclick=ulmSearch;$('#ulm-menu-button').onclick=ulmMenu;
 $('#ulm-menu-art').onclick=()=>{hideDialog('#ulm-menu');ulmToggleArt()};
 $('#ulm-type').onchange=e=>{setUlmLarge(e.target.value==='large');updateAppearancePreview();persist()};
 $('#ulm-cover').onclick=ulmToggleArt;
 $('#ulm-heading').onclick=()=>{if(ulmLevel==='games')ulmBack()};
 const grid=$('#grid');
 new ResizeObserver(ulmMeasure).observe(grid);

 $('#ulm-search').oninput=e=>{query=e.target.value;$('#search').value=query;update();persist();};
 $('#ulm-artwork').onchange=e=>setUlmArtwork(e.target.value==='on');
 $('#ulm-menu-add-game').onclick=()=>{hideDialog('#ulm-menu');appPicker()};
 $('#ulm-menu-close').onclick=()=>hideDialog('#ulm-menu');$('#ulm-menu-settings').onclick=()=>{hideDialog('#ulm-menu');showDialog('#settings-dialog')};$('#ulm-menu-apps').onclick=()=>{hideDialog('#ulm-menu');openApps()};
}

function renderUlmHints(category,empty=false){
 const vacant=!category&&!empty&&!filtered.length;
 const hints=$('#ulm-hints'),level=empty?'empty':category?'categories':vacant?'vacant':'games';
 if(hints.dataset.level===level)return;
 hints.dataset.level=level;hints.setAttribute('aria-label','Controller shortcuts');
 const items=vacant?[['B','Back','back'],['Y','Search','search']]:empty?[['A','Add game','activate'],['START','Menu','menu']]:category?[['Y','Search','search'],['A','Open','activate']]:[['X','Options','options'],['B','Back','back'],['A','Play','activate']];
 hints.replaceChildren(...items.map(([key,label,action])=>{
  const hint=el('button','ulm-hint');
  if(action==='options')hint.append('Hold');
  hint.append(el('span','ulm-key'+(key.length===1?' ulm-key-round':''),key),el('span','ulm-hint-label',label));
  hint.onclick=()=>action==='options'?sendaiOptionsPanel('game'):controller(action);
  return hint
 }));
}

function syncUlmCoverAppearance(){
 const img=$('#ulm-cover');
 const color=(ulmArtwork||ulmPeek)&&img.hasAttribute('src')&&img.complete&&img.naturalWidth?coverColor(img):null;
 if(color)img.style.setProperty('--cover-glow-rgb',color);else img.style.removeProperty('--cover-glow-rgb');
 if(backdrop==='gradient'){const layer=$('#soft-gradient'),rgb=color||'128,128,128';if(layer.style.getPropertyValue('--backdrop-rgb')!==rgb)layer.style.setProperty('--backdrop-rgb',rgb);if($('#settings-dialog').open)$('#appearance-preview').style.setProperty('--backdrop-rgb',rgb);}

}

function sizeUlmCover(){
 if(presentation!=='ulm'||!(ulmArtwork||ulmPeek)||$('#ulm-preview').hidden)return;
 const panel=$('#ulm-preview'),width=Math.max(0,Math.floor(Math.min(panel.clientWidth,panel.clientHeight*.53)));
 $('#ulm-cover').style.width=width+'px';$('#ulm-cover').style.height=width*1.5+'px';
}
