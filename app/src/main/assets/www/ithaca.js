let ithacaLevel='home',ithacaScope='all',ithacaIndex=0,ithacaGesture=null,ithacaFrame=0,ithacaPending=0,ithacaHold=0;
const ithacaHome=['All games','Categories','Favorites','Recently played','Shuffle'];
function ithacaItems(){return ithacaLevel==='home'?ithacaHome:ithacaLevel==='categories'?genres:filtered;}
function ithacaFilters(){
 if(presentation!=='ithaca')return;
 if(query&&ithacaLevel!=='games'){ithacaLevel='games';ithacaScope='all';ithacaIndex=0;}
 if(ithacaScope.startsWith('genre:')&&!genres.includes(ithacaScope.slice(6)))ithacaScope='all';
 genre=ithacaLevel==='games'&&ithacaScope.startsWith('genre:')?ithacaScope.slice(6):'';
 favoritesOnly=ithacaLevel==='games'&&ithacaScope==='favorites';
}
// Only rebuild the directory when the library changes or a menu opens.
let ithacaDirectory=new Map(),ithacaBag=[],ithacaFromShuffle=false;
const ithacaKey=scope=>JSON.stringify(['ithaca',scope,'']);
let ithacaPreviewKey=null,ithacaLastCover=null;
function ithacaCatalog(){
 const previous=ithacaDirectory;
 ithacaDirectory=new Map();
 function add(key,g){
  let entry=ithacaDirectory.get(key);
  if(!entry){
   entry={key,count:0,choices:[]};
   ithacaDirectory.set(key,entry);
  }
  entry.choices.push(g);
  entry.count++;
  if(previous.get(key)?.game?.id===g.id)entry.game=g;
 }
 const byId=new Map(),categories=new Set(genres);
 for(const g of games){
  byId.set(g.id,g);add('all',g);add('genre:'+g.genre,g);
  if(categories.has(g.genre))add('categories',g);
  if(g.favorite)add('favorites',g);
  if(g.lastPlayed>0)add('recent',g);
 }
 const directory=ithacaDirectory.get('categories');
 if(directory)directory.count=genres.length;
 ithacaBag=ithacaBag.filter(id=>byId.has(id));
 if(!ithacaBag.length){
  ithacaBag=Array.from(byId.keys());
  for(let i=ithacaBag.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [ithacaBag[i],ithacaBag[j]]=[ithacaBag[j],ithacaBag[i]];
  }
 }
 ithacaDirectory.set('shuffle',{game:byId.get(ithacaBag.at(-1))});
}
function ithacaEntry(i){
 return ithacaDirectory.get(ithacaLevel==='categories'?'genre:'+genres[i]:['all','categories','favorites','recent','shuffle'][i]);
}
// Pick on entry, never on a redraw or timer. Shuffle owns its separate draw order.
function ithacaPickCover(){
 const entry=ithacaLevel==='games'?null:ithacaEntry(ithacaIndex);
 if(entry?.choices&&(entry.key!==ithacaPreviewKey||!entry.game)){
  const pool=entry.choices,start=Math.floor(Math.random()*pool.length);
  let choice;
  for(let i=0;i<pool.length;i++){
   const game=pool[(start+i)%pool.length];
   if(game.id===entry.game?.id)continue;
   choice=game;
   if(game.id!==ithacaLastCover)break;
  }
  entry.game=choice||pool[0];
 }
 ithacaPreviewKey=entry?.key;
 ithacaLastCover=ithacaArtwork()?.id;
}
function ithacaArtwork(){return ithacaLevel==='games'?filtered[ithacaIndex]:ithacaEntry(ithacaIndex)?.game;}
function ithacaRemember(){
 if(ithacaLevel==='games'&&!query&&presentationId&&!ithacaFromShuffle)categoryPlaces[ithacaKey(ithacaScope)]={id:presentationId};
}
function ithacaStop(){
 ithacaGesture=null;ithacaPending=0;cancelAnimationFrame(ithacaFrame);ithacaFrame=0;clearTimeout(ithacaHold);
 $('#ithaca-wheel')?.classList.remove('turning');
 const key=$('#ithaca-index');if(key)key.textContent='';
 if(presentation==='ithaca')ithacaHint();
}
function ithacaOpen(scope,pick=null,shuffle=false){
 ithacaStop();ithacaFromShuffle=shuffle;ithacaScope=scope;ithacaLevel='games';ithacaIndex=0;
 presentationId=pick||(!query&&categoryPlaces[ithacaKey(scope)]?.id)||null;
 update();ithacaFocus();refreshApplicableAppearanceControls();persist();
}
function ithacaRoot(index){
 ithacaStop();ithacaPreviewKey=null;ithacaFromShuffle=false;ithacaIndex=index;ithacaLevel='home';
 query='';$('#search').value='';$('#search').blur();native?.hideKeyboard?.();
 update();ithacaFocus();refreshApplicableAppearanceControls();persist();
}
function ithacaFocus(){($('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#ithaca-menu'))?.focus({preventScroll:true});}
function ithacaBack(){
 ithacaStop();
 if(query||document.activeElement===$('#search')){query='';$('#search').value='';$('#search').blur();native?.hideKeyboard?.();update();}
 else if(ithacaLevel==='home')return false;
 else if(ithacaLevel==='games'&&ithacaScope.startsWith('genre:')){ithacaLevel='categories';ithacaIndex=Math.max(0,genres.indexOf(ithacaScope.slice(6)));update();}
 else if(ithacaFromShuffle){ithacaRoot(4);return true;}
 else{ithacaIndex=ithacaLevel==='categories'?1:Math.max(0,{all:0,favorites:2,recent:3}[ithacaScope]||0);ithacaLevel='home';update();}
 ithacaFocus();refreshApplicableAppearanceControls();persist();return true;
}
function ithacaPress(id){
 const button=$('#ithaca-'+id);
 if(button?.getAnimations().some(a=>a.id==='layout-press'))return;
 if(!button||presentation!=='ithaca'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 button.getAnimations().filter(a=>a.id==='ithaca-press').forEach(a=>a.cancel());
 const animation=button.animate([{opacity:.72},{opacity:1}],{duration:140,easing:'ease-out'});
 animation.id='ithaca-press';
}
function ithacaActivate(){
 if(topDialog()||presentation!=='ithaca')return;
 ithacaPress('play');
 if(ithacaLevel==='home'){
  if(ithacaIndex===1){ithacaLevel='categories';ithacaIndex=Math.max(0,genres.indexOf(ithacaScope.slice(6)));update();ithacaFocus();persist();}
  else if(ithacaIndex===4){ithacaOpen('all',ithacaBag.pop(),true);}
  else ithacaOpen(['all','','favorites','recent'][ithacaIndex]);
 }else if(ithacaLevel==='categories'){if(genres[ithacaIndex])ithacaOpen('genre:'+genres[ithacaIndex]);}
 else if(filtered[ithacaIndex]){ithacaStop();play(filtered[ithacaIndex].id,$('#ithaca-play'));}
 else $('#grid .show-all-matches')?.click();
}
function ithacaSelect(index,focus=false){
 const items=ithacaItems();ithacaIndex=Math.max(0,Math.min(Math.max(0,items.length-1),index));
 if(ithacaLevel==='games'){presentationId=items[ithacaIndex]?.id||null;controllerGameId=presentationId;}
 ithacaRemember();ithacaDrawRows();ithacaSyncArt();if(focus)ithacaFocus();queueCarouselSave();
}
function ithacaMove(delta,focus=false){if(topDialog()||presentation!=='ithaca'||!ithacaItems().length)return;const next=Math.max(0,Math.min(ithacaItems().length-1,ithacaIndex+delta));if(next===ithacaIndex){if(focus)ithacaFocus();return;}ithacaSelect(next,focus);effect('move');}
function ithacaPage(){return Math.min(9,Math.max(3,Math.round($('#grid').clientHeight/Math.max(32,innerHeight*.085))));}
function ithacaDrawRows(){
 const items=ithacaItems(),count=ithacaPage(),start=Math.max(0,Math.min(ithacaIndex-Math.floor((count-1)/2),items.length-count));
 const grid=$('#grid'),restoreFocus=grid.contains(document.activeElement),gameList=ithacaLevel==='games';
 const rows=Array.from(grid.querySelectorAll('.ithaca-row'));
 if(!items.length||!rows.length)grid.replaceChildren();
 const shown=Math.min(items.length,count);
 grid.style.setProperty('--rows',gameList?count:Math.min(count,Math.max(5,shown)));
 grid.classList.toggle('ithaca-long',items.length>count);
 if(items.length>count){
  const size=Math.max(7,100*count/items.length);
  grid.style.setProperty('--scroll-size',size+'%');
  grid.style.setProperty('--scroll-top',(100-size)*start/(items.length-count)+'%');
 }
 for(let j=0;j<shown;j++){
  const index=start+j,item=items[index],selected=index===ithacaIndex,name=gameList?item.title:item;
  let row=rows[j];
  if(!row){
   row=el('button','ithaca-row');
   const clip=el('span','ithaca-clip');clip.append(el('span','ithaca-label'));row.append(clip);
   row.onclick=()=>{const i=Number(row.dataset.index);if(i!==ithacaIndex)ithacaSelect(i);else ithacaActivate();};
   row.oncontextmenu=e=>{e.preventDefault();if(ithacaLevel==='games'){ithacaSelect(Number(row.dataset.index));ithacaStop();openGame(presentationId,row);}};
   grid.append(row);
  }
  row.className='ithaca-row'+(gameList?' game':'')+(selected?' presentation-selected':'');
  row.dataset.index=index;row.tabIndex=selected?0:-1;row.setAttribute('aria-current',String(selected));
  const label=row.firstChild.firstChild;
  setLabelText(label,name);
  label.getAnimations().forEach(a=>a.cancel());
  row.title=name;
  if(gameList){
   row.querySelector('.ithaca-arrow')?.remove();row.dataset.id=item.id;syncFavoriteCard(row,item);
   if(!showFavoriteStatus(item))row.querySelector('.favorite-badge')?.remove();
  }else{
   delete row.dataset.id;row.removeAttribute('aria-label');row.querySelector('.favorite-badge')?.remove();
   let arrow=row.querySelector('.ithaca-arrow');if(!arrow){arrow=el('span','ithaca-arrow');row.append(arrow);}
   setLabelText(arrow,(ithacaEntry(index)?.count?.toLocaleString()??(ithacaLevel==='home'&&index===4?'':0))+'   ›');
  }
 }
 for(const row of rows.slice(shown))row.remove();
 if(!items.length&&!query)grid.append(el('p','ithaca-empty',ithacaLevel==='categories'?'Add a game to create your first category.':ithacaScope==='recent'?'Play a game to see it here.':'No games here yet.'));
 if(query&&!items.length)syncSearchFeedback();
 if(restoreFocus)ithacaFocus();
 setLabelText($('#ithaca-count'),ithacaLevel==='home'?'':items.length?(ithacaIndex+1).toLocaleString()+' / '+items.length.toLocaleString():'0 / 0');
 clearTimeout(ithacaMarquee);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ithacaMarquee=setTimeout(ithacaScrollTitle,950);
}
let ithacaMarquee;
function ithacaScrollTitle(){
 if(presentation!=='ithaca'||topDialog()||document.hidden)return;
 const label=$('#grid .presentation-selected .ithaca-label');
 if(!label)return;
 const d=label.scrollWidth-label.parentElement.clientWidth;
 if(d>1){
  const travel=d/37*1000,total=travel*2+1100;
  label.animate([{transform:'none'},{transform:'translateX(-'+d+'px)',offset:travel/total},{transform:'translateX(-'+d+'px)',offset:(travel+1100)/total},{transform:'none'}],{duration:total});
 }
}
function ithacaHint(){
 const hint=$('#ithaca-tip');if(!hint)return;
 hint.textContent=ithacaGesture?.sections?'Lift for single titles':ithacaLevel!=='games'?'Turn the wheel to browse':filtered.length>=80?'Spin fast to jump  ·  Hold X for options':'Hold X for options';
}
function ithacaSyncArt(){
 ithacaPickCover();
 const game=ithacaArtwork(),img=$('#ithaca-cover'),list=ithacaLevel==='games';
 img.hidden=!game;
 if(game){if(!gameImageMatches(img,game))loadGameCover(img,game);}
 else{img.onerror=null;img.removeAttribute('src');}
 $('#ithaca-cover-empty').hidden=!!game;
 setLabelText($('#ithaca-cover-empty'),(!list&&ithacaIndex===2&&ithacaLevel==='home')?'No favorites yet':(!list&&ithacaIndex===3&&ithacaLevel==='home')?'No play history':'No artwork');
 const art=$('.ithaca-art');art.classList.toggle('directory',!list);
 art.disabled=!game;art.setAttribute('aria-label',game?(list?'Options for ':'Open ')+game.title:'No game');
 setLabelText($('#ithaca-caption'),game?.title||'');
 setLabelText($('#ithaca-meta'),game?(list&&game.lastPlayed>0?'Last played '+new Date(game.lastPlayed).toLocaleDateString(undefined,{month:'short',day:'numeric'}):game.genre||''):'');
 setLabelText($('#ithaca-play-label'),list?'Play':'Open');
 setLabelText($('#ithaca-action'),list?'Play':'Open');
 $('#ithaca-edit').hidden=!list||!game;
 $('#ithaca-transport').setAttribute('aria-label',list?'Play selected game':'Locate preview in library');
 ithacaHint();
}
function renderIthaca(){
 if(ithacaLevel!=='games')ithacaCatalog();
 if(ithacaLevel==='games'){const index=filtered.findIndex(g=>g.id===presentationId);if(index>=0)ithacaIndex=index;}
 ithacaIndex=Math.max(0,Math.min(ithacaIndex,Math.max(0,ithacaItems().length-1)));
 if(ithacaLevel==='games'){presentationId=filtered[ithacaIndex]?.id||null;controllerGameId=presentationId;}
 setLabelText($('#ithaca-heading'),ithacaLevel==='home'?'Library':ithacaLevel==='categories'?'Categories':ithacaScope.startsWith('genre:')?ithacaScope.slice(6):{all:'All games',recent:'Recently played',favorites:'Favorites'}[ithacaScope]||'All games');
 ithacaDrawRows();ithacaSyncArt();$('#empty').hidden=true;$('#load').hidden=true;
}
function ithacaController(action){
 if(action==='back'){const handled=ithacaBack();ithacaPress('menu');return handled;}
 if(action==='search'){ithacaStop();if(ithacaLevel!=='games')ithacaOpen('all');return false;}
 if(document.activeElement===$('#search')){if(action==='down'||action==='activate'){$('#search').blur();native?.hideKeyboard?.();ithacaFocus();return true;}return false;}
 const delta=action==='pageUp'?-ithacaPage():action==='pageDown'?ithacaPage():{up:-1,down:1,left:-1,right:1}[action];
 if(delta!==undefined){ithacaStop();ithacaMove(delta,true);ithacaPress(delta<0?'prev':'next');return true;}
 if(action==='genrePrev'||action==='genreNext'){const keys=['all',...genres.map(g=>'genre:'+g)],i=Math.max(0,keys.indexOf(ithacaScope));ithacaOpen(keys[(i+(action==='genreNext'?1:-1)+keys.length)%keys.length]);return true;}
 if(action==='activate'){const active=document.activeElement;if(active?.matches('button')&&!active.closest('#grid'))active.click();else ithacaActivate();return true;}
 if(action==='edit'||action==='favorite'){const g=ithacaLevel==='games'&&filtered[ithacaIndex];if(g){ithacaStop();if(action==='edit')editGame(g);else toggleFavorite(g.id);}return true;}
 return false;
}

// Coalesce pointer samples, but flush the last step synchronously on lift.
function ithacaFlush(){
 cancelAnimationFrame(ithacaFrame);ithacaFrame=0;
 const g=ithacaGesture,n=ithacaPending;ithacaPending=0;
 if(!g||topDialog()||presentation!=='ithaca')return;
 if(!g.sections){if(n)ithacaMove(n);return;}
 g.section=Math.max(0,Math.min(g.sections.length-1,g.section+n));
 const s=g.sections[g.section],mark=$('#ithaca-index');
 mark.textContent=s.label;mark.classList.toggle('wide',s.label.length>1);
 if(n&&s.index!==ithacaIndex){ithacaSelect(s.index);effect('page');}
}
function initIthacaWheel(wheel){
 let suppress=false;
 const point=(e,r)=>{
  const x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
  return {angle:Math.atan2(y,x),radius:Math.hypot(x,y)};
 };
 wheel.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();}},true);
 wheel.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||presentation!=='ithaca'||topDialog()||ithacaGesture)return;
  suppress=false;
  const r=wheel.getBoundingClientRect(),p=point(e,r),b=e.target.closest('button');
  if(b?.id==='ithaca-play'||p.radius<.42||p.radius>1.04)return;
  e.preventDefault();(b||wheel).setPointerCapture(e.pointerId);
  ithacaGesture={r,id:e.pointerId,angle:p.angle,time:e.timeStamp,sum:0,fast:0,speed:0};
  if(b?.id==='ithaca-menu')ithacaHold=setTimeout(()=>{suppress=true;ithacaRoot(0);},650);
  wheel.style.setProperty('--wheel-angle',p.angle+'rad');
 };
 wheel.onpointermove=e=>{
  const g=ithacaGesture;if(!g||g.id!==e.pointerId)return;
  if(presentation!=='ithaca'||topDialog()){ithacaStop();return;}
  const p=point(e,g.r),dt=Math.max(1,e.timeStamp-g.time);
  let d=p.angle-g.angle;d=Math.atan2(Math.sin(d),Math.cos(d));g.angle=p.angle;g.time=e.timeStamp;
  if(p.radius<.37||p.radius>1.28||Math.abs(d)>1){
   suppress=true;clearTimeout(ithacaHold);g.sum=g.fast=g.speed=0;return;
  }
  if(g.speed*d<0||dt>130)g.fast=g.speed=g.sum=0;
  g.speed+=(d*1000/dt-g.speed)*Math.min(1,dt/60);
  const speed=Math.abs(g.speed);
  g.sum+=d*(g.sections||speed<=3.5?1:1.55);
  if(!suppress&&Math.abs(g.sum)<.085)return;
  clearTimeout(ithacaHold);suppress=true;wheel.classList.add('turning');wheel.style.setProperty('--wheel-angle',p.angle+'rad');
  // A quick flick stays on titles. Only a sustained spin enters the sorted index.
  if(!g.checked&&ithacaLevel==='games'&&filtered.length>=80){
   g.fast=speed>6?g.fast+Math.abs(d):0;
   if(g.fast>1.45){
    g.checked=true;
    const sections=libraryJumpSections(filtered,libraryOrder());
    if(sections.length>2){
     ithacaFlush();g.sum=0;g.sections=sections;
     g.section=sections.findIndex(s=>ithacaIndex>=s.index&&ithacaIndex<s.index+s.count);
     ithacaFlush();ithacaHint();return;
    }
   }
  }
  const pitch=g.sections ? .30 : .225,n=Math.trunc(g.sum/pitch);
  if(n){g.sum-=n*pitch;ithacaPending+=n;if(!ithacaFrame)ithacaFrame=requestAnimationFrame(ithacaFlush);}
 };
 wheel.onpointerup=e=>{if(e.pointerId!==ithacaGesture?.id)return;ithacaFlush();ithacaStop();};
 wheel.onpointercancel=wheel.onlostpointercapture=e=>{if(e.pointerId===ithacaGesture?.id)ithacaStop();};
}

function initIthaca(){
 const main=$('#main'),head=el('div','ithaca-part ithaca-head'),title=el('h2'),count=el('span');title.id='ithaca-heading';count.id='ithaca-count';head.append(title,count);
 const art=el('button','ithaca-part ithaca-art'),img=el('img'),empty=el('span'),caption=el('strong'),meta=el('span');
 img.id='ithaca-cover';img.alt='';empty.id='ithaca-cover-empty';caption.id='ithaca-caption';meta.id='ithaca-meta';
 art.append(img,empty,caption,meta);
 const locate=()=>{
  if(ithacaLevel==='games'){ithacaActivate();return;}
  const g=ithacaArtwork();
  if(!g||ithacaLevel==='home'&&ithacaIndex===4){ithacaActivate();return;}
  const scope=ithacaLevel==='categories'||ithacaIndex===1?'genre:'+g.genre:['all','','favorites','recent'][ithacaIndex];
  ithacaOpen(scope,g.id);ithacaRemember();
 };
 art.onclick=()=>{if(ithacaLevel==='games')openGame(presentationId,art);else locate();};
 const wheel=el('div','ithaca-part');wheel.id='ithaca-wheel';wheel.oncontextmenu=e=>e.preventDefault();wheel.setAttribute('aria-label','Touch wheel. Trace clockwise or counterclockwise to browse.');
 const ring=el('div','ithaca-ring'),dot=el('span','ithaca-dot');ring.append(dot);ring.setAttribute('aria-hidden','true');
 const paths={
  prev:'M1 1H5V19H1Z M8 10L22 1V19Z M24 10L38 1V19Z',
  next:'M35 1H39V19H35Z M32 10L18 1V19Z M16 10L2 1V19Z',
  transport:'M3 1v18l14-9zM21 2h5v16h-5zM30 2h5v16h-5z'
 };
 const buttons=[['menu','MENU',()=>ithacaBack()],['prev','Previous',()=>ithacaMove(-1,true)],['next','Next',()=>ithacaMove(1,true)],['transport','Play',locate],['play','Open',ithacaActivate]];
 for(const [id,label,fn] of buttons){
  const b=el('button');b.id='ithaca-'+id;b.onclick=()=>{if(id!=='play')ithacaPress(id);fn();};
  if(id==='menu'){b.textContent=label;b.title='Back · Hold for Library';}
  else if(id==='play'){
   b.append(el('span','','Open'),el('span'));b.firstChild.id='ithaca-play-label';b.lastChild.id='ithaca-index';b.lastChild.setAttribute('aria-hidden','true');
  }else{
   b.setAttribute('aria-label',label);
   b.innerHTML='<svg aria-hidden="true" viewBox="-5 -5 50 30"><path d="'+paths[id]+'"/></svg>';
  }
  wheel.append(b);
 }
 wheel.prepend(ring);const hints=el('div','ithaca-part ithaca-hints');
 for(const [label,action] of [['A Open','activate'],['B Back','back'],['X Edit','edit'],['Y Search','search']]){
  const b=el('button');b.append(el('b','ithaca-key',label[0]),el('span','',label.slice(2)));b.onclick=()=>action==='activate'?ithacaActivate():controller(action);
  if(action==='activate')b.lastChild.id='ithaca-action';if(action==='edit')b.id='ithaca-edit';hints.append(b);
 }
 const tip=el('span');tip.id='ithaca-tip';hints.append(tip);
 main.append(el('div','ithaca-part ithaca-frame'),head,art,wheel,hints);
 initIthacaWheel(wheel);
 let longPress=false;const playButton=$('#ithaca-play');playButton.onpointerdown=e=>{if(e.button!==0)return;longPress=false;ithacaHold=setTimeout(()=>{const g=ithacaLevel==='games'&&filtered[ithacaIndex];if(g){longPress=true;ithacaStop();editGame(g);}},650);};
 for(const event of ['pointerup','pointercancel','pointerleave'])playButton.addEventListener(event,()=>clearTimeout(ithacaHold));
 playButton.onclick=()=>{if(!longPress)ithacaActivate();longPress=false;};
 let touchY=null;$('#grid').addEventListener('touchstart',e=>{if(presentation==='ithaca'&&ithacaLevel!=='games')touchY=e.touches[0]?.clientY;},{passive:true});
 $('#grid').addEventListener('touchmove',e=>{if(presentation!=='ithaca'||touchY===null)return;const y=e.touches[0].clientY,d=touchY-y;if(Math.abs(d)>28){e.preventDefault();touchY=y;ithacaMove(Math.trunc(d/28));}},{passive:false});
 for(const event of ['touchend','touchcancel'])$('#grid').addEventListener(event,()=>touchY=null);
 $('#grid').addEventListener('wheel',e=>{if(presentation==='ithaca'){e.preventDefault();ithacaMove(Math.sign(e.deltaY));}},{passive:false});
 window.addEventListener('blur',ithacaStop);document.addEventListener('visibilitychange',ithacaStop);
 new ResizeObserver(()=>{ithacaStop();if(presentation==='ithaca')ithacaDrawRows();}).observe($('#grid'));
 document.fonts.addEventListener('loadingdone',()=>{if(presentation==='ithaca')ithacaDrawRows();});
}
