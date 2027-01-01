// Player-style library: paged title list and a single portrait cover.
let sedonaPane='games',sedonaStartupFocusPending=false;
function sedonaFocus(useController=true){
 const target=sedonaPane==='tabs'?$('#sedona-tabs .current'):$('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#sedona-tabs .current');
 if(useController)controllerFocus(target,true);else target?.focus({preventScroll:true});
 if(sedonaPane==='tabs'&&target)revealCategoryItem(target.parentElement,target,true);
 document.body.dataset.sedonaPane=sedonaPane;
}
function sedonaOpen(index){const s=sections()[index];if(!s)return;favoritesOnly=s.favorite;setGenre(s.genre,true);persist();}
function sedonaSelect(index,focus=true){sedonaReturn=null;const g=filtered[Math.max(0,Math.min(filtered.length-1,index))];presentationId=g?.id||null;controllerGameId=presentationId;renderSedona(true);if(!g)syncSearchFeedback();if(focus)sedonaFocus();queueCarouselSave();}
function sizeSedonaCover(){
 if(presentation!=='sedona')return;const panel=$('#sedona-art'),width=Math.max(0,Math.min(panel.clientWidth-24,(panel.clientHeight-38)/1.5));

 Object.assign($('#sedona-cover').style,{width:width+'px',height:width*1.5+'px'});
}
function syncSedonaCover(){if(presentation!=='sedona')return;const img=$('#sedona-cover');if(backdrop==='gradient')$('#soft-gradient').style.setProperty('--backdrop-rgb',coverColor(img)||'145,113,72');}
function renderSedona(selectionOnly=false){
 if(!selectionOnly){
 const tabs=$('#sedona-tabs'),list=sections(),signature=JSON.stringify(list.map(s=>[s.label,searchSummary?searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0):null]));
 if(tabs.dataset.signature!==signature){tabs.dataset.signature=signature;tabs.replaceChildren(...list.map((s,i)=>{
  const b=el('button','sedona-tab',s.label.replace('★ ',''));b.title=s.label;
  if(searchSummary){const n=searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0);b.append(el('small','',String(n)));b.classList.toggle('search-no-match',!n);}
  b.onclick=()=>sendaiOverview();b.onfocus=()=>{sedonaPane='tabs';document.body.dataset.sedonaPane=sedonaPane};return b;
 }));}
 [...tabs.children].forEach((b,i)=>{const on=i===sectionIndex();b.classList.toggle('current',on);b.setAttribute('aria-pressed',String(on));b.tabIndex=on?0:-1});revealCategoryItem(tabs,tabs.querySelector('.current'),true);
 setLabelText($('#sedona-category'),sectionLabel().replace('★ ',''));setLabelText($('#sedona-count'),filtered.length.toLocaleString()+' '+(filtered.length===1?'game':'games')+(query?' found':''));
 }
 let index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));const game=filtered[index];presentationId=game?.id||null;controllerGameId=presentationId;
 const rows=sedonaHeight();
 $('#main').style.setProperty('--sedona-count-rows',rows);
 // Favoriting rebuilds filtered even when every visible row is unchanged.
 const sameWindow=sedonaSource?.length===filtered.length&&game&&sedonaSource[index]?.id===game.id&&
  sedonaSource[sedonaStart]?.id===filtered[sedonaStart]?.id;
 if((sedonaSource!==filtered&&!sameWindow)||Math.abs(index-sedonaStart)>rows)
  sedonaStart=Math.max(0,index-Math.floor((rows-1)/2));
 sedonaSource=filtered;
 if(index<sedonaStart)sedonaStart=index;
 if(index>=sedonaStart+rows)sedonaStart=index-rows+1;
 sedonaStart=Math.max(0,Math.min(sedonaStart,filtered.length-rows));
 const offset=sedonaStart,grid=$('#grid'),count=Math.min(rows,filtered.length-offset);
 // Keep the playlist bounded. Each live button owns one visible slot and
 // resolves its current game at event time, including after a long scrub.
 if(!grid.firstElementChild?.classList.contains('sedona-row'))grid.replaceChildren();
 while(grid.childElementCount>count)grid.lastElementChild.remove();
 for(let i=0;i<count;i++){
  const g=filtered[offset+i],on=g.id===presentationId;
  let row=grid.children[i];
  if(!row){
   row=el('button','game sedona-row');
   row.append(el('span','sedona-number'),el('span','game-title'));
   row.onclick=()=>{sedonaPane='games';sedonaSelect(sedonaStart+i)};
   row.onfocus=()=>{
    sedonaPane='games';document.body.dataset.sedonaPane=sedonaPane;
    if(presentationId!==row.dataset.id)sedonaSelect(sedonaStart+i,false)
   };
   row.ondblclick=()=>play(row.dataset.id,row);
   row.oncontextmenu=e=>{e.preventDefault();sedonaSelect(sedonaStart+i,false);openGame(row.dataset.id,row)};
   grid.append(row)
  }
  if(!selectionOnly||row.dataset.id!==g.id){
   row.dataset.id=g.id;row.title=g.title;
   setLabelText(row.firstElementChild,String(offset+i+1).padStart(2,'0')+'.');
   setLabelText(row.children[1],g.title);syncFavoriteCard(row,g)
  }
  row.classList.toggle('presentation-selected',on);
  if(!on)row.classList.remove('controller-selected');
  if(row.tabIndex!==(on?0:-1))row.tabIndex=on?0:-1;
  const label='Select '+g.title+(on?' · Selected':'');
  if(row.getAttribute('aria-label')!==label)row.setAttribute('aria-label',label)
 }
 if(!game)grid.append(el('p','sedona-empty',query?'No matching titles.':!games.length?'Your library is empty. Choose Add game to begin.':favoritesOnly?'No favorites yet.':'No games in this category.'));

 const img=$('#sedona-cover');img.hidden=!game;$('#sedona-print').hidden=!game;
 if(game){if(!gameImageMatches(img,game))loadGameCover(img,game);img.alt=game.title+' cover';}else{img.removeAttribute('src');img.alt='';}
 sedonaConsole(game,index);setSedonaTitle(game?game.title:'No game selected');$('#sedona-favorite').setAttribute('aria-pressed',String(!!game?.favorite));setLabelText($('#sedona-type'),game?(game.intentUri?'Shortcut':game.kind==='app'?'Android game':'Game'):'');
 setLabelText($('#sedona-position'),game?`${index+1} / ${filtered.length}`:'0 / 0');
 $('#sedona-prev').disabled=!game||index===0;$('#sedona-next').disabled=!game||index===filtered.length-1;
 for(const b of document.querySelectorAll('[data-sedona-game]'))b.disabled=!game;$('#sedona-track-prev').disabled=!game||index===0;$('#sedona-track-next').disabled=!game||index===filtered.length-1;$('#sedona-shuffle').disabled=filtered.length<2;
 const rail=$('#sedona-scroll');rail.hidden=filtered.length<=rows;rail.setAttribute('aria-valuemax',String(Math.max(0,filtered.length-1)));rail.setAttribute('aria-valuenow',String(index));rail.setAttribute('aria-valuetext',game?`${index+1} of ${filtered.length}`:'Empty');rail.style.setProperty('--thumb-size',Math.max(12,Math.min(100,rows*100/Math.max(1,filtered.length)))+'%');rail.style.setProperty('--thumb-position',((filtered.length>1?index/(filtered.length-1):0)*(100-Math.max(12,Math.min(100,rows*100/Math.max(1,filtered.length)))))+'%');
 $('#empty').hidden=true;$('#load').hidden=true;if(!selectionOnly)sizeSedonaCover();document.body.dataset.sedonaPane=sedonaPane;
}
function sedonaBack(){if(document.activeElement===$('#search'))native?.hideKeyboard?.();if(document.activeElement===$('#search')&&!query){$('#search').blur();sedonaFocus();return true;}if(query){query='';$('#search').value='';$('#search').blur();update();sedonaFocus();persist();return true;}if(sedonaPane==='games'){sedonaPane='tabs';sedonaFocus();return true;}return false;}
function sedonaController(action){
 if(['search','menu','apps'].includes(action))return false;
 if(action==='back'){if(sedonaReturn&&sedonaReturn.id===presentationId&&sedonaReturn.list===filtered){const i=filtered.findIndex(g=>g.id===sedonaReturn.prior);sedonaReturn=null;if(i>=0){sedonaSelect(i);return true}}sedonaBack();return true;}
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')){if(['down','activate'].includes(action)){active.blur();native?.hideKeyboard?.();sedonaPane='games';sedonaFocus();return true;}return false;}
 if(action==='activate'&&active?.matches('.show-all-matches')){active.click();return true;}
 if(action==='activate'&&active?.matches('button')&&!active.closest('#grid,#sedona-tabs')){document.body.dataset.input='controller';active.click();return true;}

 if(action==='genrePrev'||action==='genreNext'){sedonaOpen((sectionIndex()+(action==='genreNext'?1:-1)+sections().length)%sections().length);sedonaFocus();return true;}
 if(sedonaPane==='tabs'){
  if(action==='left'||action==='right'){sedonaOpen((sectionIndex()+(action==='right'?1:-1)+sections().length)%sections().length);sedonaFocus();return true;}
  if(action==='activate'){sendaiOverview();return true;}if(action==='down'){sedonaPane='games';sedonaFocus();return true;}
  if(action==='up'){controllerFocus($('#search'));return true;}
 }
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 if(action==='up'&&index===0){sedonaPane='tabs';sedonaFocus();return true;}
 const delta={up:-1,down:1,left:-sedonaHeight(),right:sedonaHeight(),pageUp:-sedonaHeight(),pageDown:sedonaHeight()}[action];
 if(delta!==undefined){sedonaPane='games';sedonaSelect(index+delta);return true;}
 const g=filtered.find(g=>g.id===presentationId);
 if(['activate','edit','favorite'].includes(action)){if(g){if(action==='activate')play(g.id,$('#grid .presentation-selected'));else if(action==='edit')editGame(g);else{toggleFavorite(g.id);sedonaFocus();}}return true;}return false;
}
function initSedona(){
 const main=$('#main');
 const rail=el('div','sedona-part');rail.id='sedona-scroll';rail.setAttribute('role','scrollbar');rail.setAttribute('aria-label','Library position');rail.setAttribute('aria-controls','grid');rail.setAttribute('aria-orientation','vertical');rail.setAttribute('aria-valuemin','0');rail.tabIndex=0;rail.append(el('span','sedona-scroll-thumb'));
 const scrub=e=>{const r=rail.getBoundingClientRect(),h=rail.firstElementChild.getBoundingClientRect().height;sedonaPane='games';sedonaSelect(Math.round(Math.max(0,Math.min(1,(e.clientY-r.top-h/2)/Math.max(1,r.height-h)))*(filtered.length-1)),false)};
 rail.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();rail.setPointerCapture(e.pointerId);scrub(e)};rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId))scrub(e)};rail.onpointerup=e=>{if(rail.hasPointerCapture(e.pointerId)){rail.releasePointerCapture(e.pointerId);sedonaFocus()}};
 rail.onkeydown=e=>{const i=filtered.findIndex(g=>g.id===presentationId),next={ArrowUp:i-1,ArrowDown:i+1,PageUp:i-sedonaHeight(),PageDown:i+sedonaHeight(),Home:0,End:filtered.length-1}[e.key];if(next!==undefined){e.preventDefault();e.stopPropagation();sedonaSelect(next,false)}};
 main.append(rail);const tabs=el('nav','sedona-part');tabs.id='sedona-tabs';tabs.setAttribute('aria-label','Categories');
 const heading=el('header','sedona-part');heading.id='sedona-heading';const category=el('h1');category.id='sedona-category';const count=el('p');count.id='sedona-count';heading.append(category,count);
 const art=el('div','sedona-part');art.id='sedona-art';const print=el('div');print.id='sedona-print';const img=el('img');img.id='sedona-cover';img.decoding='async';print.append(img);art.append(print);img.onload=syncSedonaCover;
 const caption=el('div','sedona-part');caption.id='sedona-caption';const title=el('h2');title.id='sedona-title';const type=el('p');type.id='sedona-type';caption.append(title,type);
 const footer=el('nav','sedona-part');footer.id='sedona-footer';footer.setAttribute('aria-label','Game controls');
 for(const [key,label,action] of [['A','Open','activate'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search']]){const b=el('button','sedona-hint');b.setAttribute('aria-label',label);b.append(el('b','sedona-key '+key.toLowerCase(),key),el('span','',label));b.onclick=()=>{sedonaFocus();sedonaController(action)||controller(action)};if(['activate','edit'].includes(action))b.dataset.sedonaGame='true';footer.append(b);}
 footer.append(el('small','sedona-page-help','LB/RB Categories · LT/RT Pages'));
 for(const [id,label,delta] of [['prev','Previous page',-8],['next','Next page',8]]){const b=el('button','sedona-page',delta<0?'‹':'›');b.id='sedona-'+id;b.setAttribute('aria-label',label);b.onclick=()=>{sedonaPane='games';sedonaSelect(Math.max(0,filtered.findIndex(g=>g.id===presentationId))+Math.sign(delta)*sedonaHeight())};footer.append(b);}
 const pos=el('span');pos.id='sedona-position';footer.append(pos);const controls=el('nav','sedona-part');controls.id='sedona-transport';controls.setAttribute('aria-label','Game actions');for(const [id,icon,label,action] of [['prev','◀◀','Prev',()=>sedonaSelect(filtered.findIndex(g=>g.id===presentationId)-1)],['play','▶','Play',()=>{const g=filtered.find(g=>g.id===presentationId);if(g)play(g.id,$('#sedona-play'))}],['next','▶▶','Next',()=>sedonaSelect(filtered.findIndex(g=>g.id===presentationId)+1)],['shuffle','⤨','Shuffle',sedonaShuffle],['favorite','★','Favorite',()=>{if(presentationId)toggleFavorite(presentationId)}]]){const b=el('button');b.id='sedona-'+(id==='prev'||id==='next'?'track-':'')+id;b.dataset.sedonaGame='true';b.setAttribute('aria-label',label);b.append(el('b','',icon),el('span','',label));b.onclick=action;controls.append(b)}
 const icons={before:'M3 4h4v16H3zm18 0v16L8 12Z',next:'M17 4h4v16h-4zM3 4v16l13-8Z',play:'M5 2v20l17-10Z',fav:'M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z',search:'M10 2a8 8 0 1 0 4.4 14.7L21 23l2-2-6.4-6.5A8 8 0 0 0 10 2ZM10 5a5 5 0 1 1 0 10 5 5 0 1 1 0-10Z',shuffle:'M1 5h4c5 0 8 12 13 12v-3l5 4.5-5 4V20C10 20 8 8 5 8H1zm0 12h4l3-4 2 3-4 4H1zM12 8l3-3h3V2l5 4-5 5V8h-2l-2 3Z'}
 const bar=(label)=>el('div','sedona-bar',label);
 const deck=el('div','sedona-part');deck.id='sedona-deck';
 const top=bar('AMPED UP');
 const tool=(id,name,label,fn)=>{const b=el('button','',label);b.id='sedona-'+id;b.title=name;b.setAttribute('aria-label',name);b.onclick=fn;return b};
 top.prepend(tool('mix','Session mix','MIX',sedonaMixMenu));
 top.append(tool('fold','Fold or expand player','FOLD',()=>setSedonaOptions({...sedonaOptions,fold:!sedonaOptions.fold})));
 const panel=el('div','sedona-lcd'),counter=el('div');counter.id='sedona-counter';
 const digits=el('div');digits.id='sedona-digits';digits.setAttribute('aria-hidden','true');
 const scope=el('canvas');scope.width=282;scope.height=58;scope.id='sedona-scope';scope.setAttribute('aria-hidden','true');
 counter.append(digits,scope);
 const order=el('span');order.id='sedona-order';
 const info=el('div','sedona-info');category.hidden=true;const meta=el('span');meta.id='sedona-meta';info.append(meta,order);
 heading.append(title,info);panel.append(counter,heading);
 const seek=el('input');seek.id='sedona-seek';seek.type='range';seek.min=0;seek.setAttribute('aria-label','Playlist position');
 seek.oninput=()=>{sedonaPane='games';sedonaSelect(Number(seek.value),false)};
 seek.onchange=()=>sedonaFocus();
 controls.append(tool('find','Find','',()=>controller('search')));
 const find=controls.lastElementChild;find.append(el('b'),el('span','','Find'));
 const shapes=[icons.before,icons.play,icons.next,icons.shuffle,icons.fav,icons.search];
 [...controls.children].forEach((b,i)=>{b.querySelector('b').innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+shapes[i]+'"/></svg>'});

 deck.append(top,panel,seek,controls);
 const list=el('div','sedona-part');list.id='sedona-list';list.append(bar('PLAYLIST'));
 const selector=el('div','sedona-part');selector.id='sedona-selector';
 const step=dir=>{sedonaPane='tabs';const n=sections().length;sedonaOpen((sectionIndex()+(dir==='genreNext'?1:-1)+n)%n);sedonaFocus(document.body.dataset.input==='controller')};
 selector.append(tool('lb','Previous category','‹ LB',()=>step('genrePrev')),tabs,count,tool('rb','Next category','RB ›',()=>step('genreNext')));
 art.prepend(bar('COVER ART'));
 print.onclick=()=>{if(presentationId)sendaiShowGallery()};
 main.append(deck,list,selector,art,caption,footer);
 for(const id of ['skin','density','meter'])$('#sedona-'+id).onchange=()=>setSedonaOptions({skin:$('#sedona-skin').value,fold:$('#sedona-density').value==='fold',meter:$('#sedona-meter').value});

 new ResizeObserver(sizeSedonaCover).observe(art);
 new ResizeObserver(()=>{
  if(presentation!=='sedona'||!filtered.length||Number($('#main').style.getPropertyValue('--sedona-count-rows'))===sedonaHeight())return;
  const focused=document.activeElement?.matches('.sedona-row');
  renderSedona(true);
  if(focused)sedonaFocus()
 }).observe($('#grid'));
 new ResizeObserver(queueSedonaMarquee).observe(title);document.fonts.addEventListener('loadingdone',queueSedonaMarquee);matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',queueSedonaMarquee);
}

// A single clipped display with a second, silent copy for a seamless radio-style loop.
let sedonaMarqueeFrame=0,sedonaMarqueeAnimation=null,sedonaMarqueeKey='';
window.pauseSedonaMarquee=paused=>{if(paused)sedonaMarqueeAnimation?.pause();else if(presentation==='sedona')sedonaMarqueeAnimation?.play();};
function setSedonaTitle(text){
 const title=$('#sedona-title');
 if(title.dataset.text!==text){title.dataset.text=text;title.title=text;title.setAttribute('aria-label',text);const track=el('span','sedona-title-track'),first=el('span','sedona-title-copy',text),repeat=el('span','sedona-title-repeat',text);track.setAttribute('aria-hidden','true');track.append(first,repeat);title.replaceChildren(track);sedonaMarqueeKey='';sedonaMarqueeAnimation?.cancel();}
 queueSedonaMarquee();
}
function queueSedonaMarquee(){cancelAnimationFrame(sedonaMarqueeFrame);sedonaMarqueeFrame=requestAnimationFrame(syncSedonaMarquee)}
function syncSedonaMarquee(){
 const title=$('#sedona-title'),track=title?.firstElementChild;if(!track)return;
 const width=track.firstElementChild.getBoundingClientRect().width,available=title.clientWidth;
 const moving=presentation==='sedona'&&available>0&&width>available+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const key=[title.dataset.text,width,available,moving].join('|');if(key===sedonaMarqueeKey)return;sedonaMarqueeKey=key;
 sedonaMarqueeAnimation?.cancel();sedonaMarqueeAnimation=null;title.classList.toggle('marquee',moving);
 if(!moving)return;
 const distance=width+64,duration=distance/35*1000+1200;
 sedonaMarqueeAnimation=track.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:1200/duration},{transform:'translateX(-'+distance+'px)',offset:1}],{duration,iterations:Infinity,easing:'linear'});
 if(document.hidden||document.body.classList.contains('flourishes-paused')||document.querySelector('dialog[open]'))sedonaMarqueeAnimation.pause();
}

// Amped Up. Keep the meter local to the panel and stop drawing once it settles.
let sedonaOptions={skin:'classic',fold:false,meter:'peak'};
function sedonaHeight(){
 const rows=sedonaOptions.fold?12:8;
 // The soft keyboard can reduce the entire viewport to 220px high.
 if(!document.body.classList.contains('input-compact'))return rows;
 return Math.max(1,Math.min(rows,Math.floor(($('#grid').clientHeight-6)/20)))
}
let sedonaStart=0,sedonaSource=null,sedonaPulse=0,sedonaLastId=null;
const sedonaMix=new Set(),sedonaBag=new Set();
let sedonaReturn=null,sedonaBagSource=null;
function setSedonaOptions(v={},save=true){
 const skin=['blue','silver'].includes(v.skin)?v.skin:'classic',meter=['mono','off'].includes(v.meter)?v.meter:'peak';
 sedonaOptions={skin,fold:v.fold===true,meter};
 document.body.dataset.sedonaSkin=skin;
 document.body.dataset.sedonaFold=String(sedonaOptions.fold);
 if($('#sedona-fold'))setLabelText($('#sedona-fold'),sedonaOptions.fold?'FULL':'FOLD');
 $('#sedona-skin').value=skin;$('#sedona-meter').value=meter;
 $('#sedona-meter').closest('.settings-row').hidden=sedonaOptions.fold;
 $('#sedona-density').value=sedonaOptions.fold?'fold':'full';
 if(presentation==='sedona'&&$('#sedona-deck')){
  sedonaLastId=null;renderSedona();queueSedonaMarquee();
  if(save){updateAppearancePreview();syncSystemBarColor()}
 }
 if(save)persist()
}
function sedonaMeter(index,preview=null){
 const canvas=preview||$('#sedona-scope'),ctx=canvas.getContext('2d');
 if(!preview)cancelAnimationFrame(sedonaPulse);
 ctx.clearRect(0,0,282,58);
 if(sedonaOptions.fold||sedonaOptions.meter==='off'||!filtered.length)return;
 const mono=sedonaOptions.meter==='mono',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const start=performance.now();
 const draw=now=>{
  if(presentation!=='sedona')return;
  const paused=document.hidden||!!topDialog();
  const k=preview?1:(paused||reduce) ? .45 : Math.max(.22,1-(now-start)/430);
  const col=sedonaOptions.skin==='blue'?'#63faff':sedonaOptions.skin==='silver'?'#ffad55':'#89ff38';
  ctx.clearRect(0,0,282,58);
  for(let j=0;j<28;j++){
   const peak=Math.max(0,Math.min(10,Math.floor((5+3.5*Math.sin(index+j*.54)+1.9*Math.sin(j*3.7+index)+Math.sin(j*5))*k)));
   for(let y=0;y<=peak;y++){ctx.fillStyle=mono?col:y>8?'#ff4e25':y>6?'#ffb536':col;ctx.fillRect(10*j,53-5*y,8,4)}
  }
  if(k>.22&&!reduce&&!preview&&!paused)sedonaPulse=requestAnimationFrame(draw)
 };
 if(preview||topDialog())draw(start);else sedonaPulse=requestAnimationFrame(draw)
}
function sedonaShuffle(){
 if(filtered.length<2)return;
 if(sedonaBagSource!==filtered){sedonaBagSource=filtered;sedonaBag.clear()}
 sedonaBag.add(presentationId);
 if(sedonaBag.size>=filtered.length){sedonaBag.clear();sedonaBag.add(presentationId)}
 const pool=filtered.filter(g=>!sedonaBag.has(g.id));
 const choice=pool[Math.floor(Math.random()*pool.length)];
 const prior=presentationId;
 sedonaPane='games';sedonaSelect(filtered.indexOf(choice));
 sedonaReturn={prior,id:presentationId,list:filtered};
 setLabelText($('#sedona-meta'),'Shuffle · B to undo')
}
function sedonaMixMenu(){
 const g=filtered.find(g=>g.id===presentationId),inMix=g&&sedonaMix.has(g.id);
 const byId=new Map(games.map(x=>[x.id,x]));
 for(const id of sedonaMix)if(!byId.has(id))sedonaMix.delete(id);
 const toggle=()=>{if(inMix)sedonaMix.delete(g.id);else sedonaMix.add(g.id);sedonaMixMenu()};
 const choose=x=>{
  if(!filtered.includes(x)){query=$('#search').value='';desktopRecent=false;setGenre(x.genre||'')}
  librarySelectGame(x)
 };
 libraryChoices('Session mix · '+sedonaMix.size,[
  ...(g?[[inMix?'Remove current game':'Add current game',toggle]]:[]),
  ...[...sedonaMix].map(id=>{const x=byId.get(id);return [x.title,()=>choose(x)]}),
  ...(sedonaMix.size?[['Clear mix…',()=>libraryChoices('Clear this session mix?',[['Keep games',sedonaMixMenu],['Clear mix',()=>sedonaMix.clear()]])]]:[])
 ])
}
function sedonaPlayer(){
 libraryChoices('Player controls',[
  ...(filtered.length>1?[['Shuffle playlist',sedonaShuffle]]:[]),
  ['Session mix · '+sedonaMix.size,sedonaMixMenu],
  [sedonaOptions.fold?'Expand player':'Fold player',()=>{setSedonaOptions({...sedonaOptions,fold:!sedonaOptions.fold});sedonaFocus()}],
  ['Categories',()=>sendaiOverview()]
 ])
}
function sedonaConsole(game,index){
 const pos=game?index+1:0;
 sedonaDigits(pos);
 const seek=$('#sedona-seek');
 seek.max=Math.max(1,filtered.length-1);seek.value=index;seek.disabled=filtered.length<2;
 seek.setAttribute('aria-valuetext',pos+' of '+filtered.length);
 setLabelText($('#sedona-meta'),game?(!genre?game.genre||'All games':game.favorite?'Favorite':'Ready to play'):'No game selected');
 setLabelText($('#sedona-order'),({az:'A–Z',za:'Z–A',recent:'Recent',favorites:'★ First'})[sort]||'Playlist');
 if(sedonaLastId!==game?.id){sedonaLastId=game?.id;sedonaMeter(index)}
}

function sedonaDigits(x){
 const seg=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
 const bits=['2,0 18,0 15,3 5,3','19,1 19,15 16,14 16,4','19,17 19,31 16,28 16,18','2,32 18,32 15,29 5,29','1,17 1,31 4,28 4,18','1,1 1,15 4,14 4,4','2,16 5,14.5 15,14.5 18,16 15,17.5 5,17.5']
 const display=$('#sedona-digits'),key=x+'-'+filtered.length;if(display.dataset.key===key)return;display.dataset.key=key;display.innerHTML='<svg viewBox="0 0 18 32"><path fill="currentColor" d="M2 7v18l13-9Z"/></svg>'+String(x).padStart(filtered.length>999?4:3,'0').split('').map(s=>'<svg viewBox="0 0 20 32">'+bits.map((d,i)=>'<polygon fill="currentColor" opacity="'+(seg[s].includes('abcdefg'[i])?1:.09)+'" points="'+d+'"/>').join('')+'</svg>').join('')
}
