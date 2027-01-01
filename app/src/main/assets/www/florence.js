// A paged gallery: only the visible frames are mounted, with fixed 2:3 artwork.
let florencePane='games',florenceColumns=4,florenceRows=1;
function florenceFocus(){controllerFocus(florencePane==='tabs'?$('#florence-tabs .current'):$('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#florence-tabs .current'),true);}
function florenceOpen(i){const list=sections(),s=list[(i+list.length)%list.length];if(!s)return;favoritesOnly=s.favorite;setGenre(s.genre,true);persist();}
let galleryWall='green';
function setGalleryWall(value,save=true){
 galleryWall=['green','ivory','claret','midnight'].includes(value)?value:'green';
 $('#gallery-wall').value=document.body.dataset.wall=galleryWall;
 if(save){updateAppearancePreview();persist()}
}
function florenceSelect(i,focus=true){
 const index=Math.max(0,Math.min(filtered.length-1,i)),g=filtered[index],count=florenceColumns*florenceRows;
 const grid=$('#grid'),target=grid.querySelectorAll('.florence-case')[index%count];
 presentationId=controllerGameId=g?.id||null;
 if(g&&target?.dataset.id===g.id){
  const old=grid.querySelector('.presentation-selected');
  if(old!==target){
   if(old){old.classList.remove('presentation-selected','controller-selected');old.tabIndex=-1;old.setAttribute('aria-current','false')}
   target.classList.add('presentation-selected');target.tabIndex=0;target.setAttribute('aria-current','true');
   setLabelText($('#florence-position'),(index+1)+' / '+filtered.length.toLocaleString())
  }
 }else renderFlorence();
 syncSearchFeedback();if(focus)florenceFocus();queueCarouselSave()
}
function sizeFlorence(){
 if(presentation!=='florence')return;
 const grid=$('#grid'),w=grid.clientWidth,h=grid.clientHeight,compact=innerHeight<=460;
 const gap=Math.min(50,Math.max(14,innerWidth*.022)),frame=compact?22:40;
 const cols=Math.max(1,Math.min(7,Math.floor((w-48+gap)/(compact?155:218))));
 const width=Math.max(14,Math.min((h-(compact?72:93)-frame)/1.5,(w-50+gap)/cols-gap-frame));
 grid.style.setProperty('--gallery-art',width+'px');grid.style.setProperty('--gallery-cols',cols);
 if(cols!==florenceColumns){
  const focused=grid.contains(document.activeElement)&&document.body.dataset.input==='controller';
  florenceColumns=cols;renderFlorence();
  // Moving the focused frame into its new row can detach keyboard focus.
  if(focused&&document.activeElement===document.body&&!topDialog())florenceFocus()
 }
}
function renderFlorence(){
 window.queueRecentPolish?.();
 const tabs=$('#florence-tabs'),list=sections(),key=JSON.stringify(list.map(s=>[s.label,searchSummary?searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0):null]));
 if(tabs.dataset.key!==key){tabs.dataset.key=key;tabs.replaceChildren(...list.map((s,i)=>{const b=el('button','florence-tab'),label=el('span','',s.label.replace('★ ',''));b.append(label);b.title=label.textContent;if(searchSummary){const n=searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0);b.append(el('small','',String(n)));b.classList.toggle('search-no-match',!n);}b.onfocus=()=>florencePane='tabs';b.onclick=()=>{florencePane='tabs';florenceOpen(i);florenceFocus()};return b}));}
 const room=sectionIndex();
 setLabelText($('#florence-room'),'Room '+String(room+1).padStart(2,'0'));
 [...tabs.children].forEach((b,i)=>{const on=i===room;b.classList.toggle('current',on);b.tabIndex=on?0:-1;b.setAttribute('aria-pressed',String(on));});revealCategoryItem(tabs,tabs.querySelector('.current'),true);
 const grid=$('#grid'),index=Math.max(0,filtered.findIndex(g=>g.id===presentationId)),current=filtered[index],count=florenceColumns*florenceRows,start=Math.floor(index/count)*count;
 presentationId=current?.id||null;controllerGameId=presentationId;
 const items=filtered.slice(start,start+count),existing=new Map([...grid.querySelectorAll('.game')].map(b=>[b.dataset.id,b]));
 if(!grid.querySelector('.florence-shelf')){grid.replaceChildren();for(let r=0;r<florenceRows;r++)grid.append(el('div','florence-shelf'));}
 while(grid.querySelectorAll('.florence-shelf').length>florenceRows)grid.lastElementChild.remove();
 while(grid.querySelectorAll('.florence-shelf').length<florenceRows)grid.append(el('div','florence-shelf'));
 const shelves=[...grid.querySelectorAll('.florence-shelf')],keep=new Set();
 items.forEach((g,i)=>{let b=existing.get(g.id);if(!b){b=card(g);b.classList.add('florence-case');const label=el('span','florence-label');label.append(el('span','gallery-title'));b.append(label);b.onfocus=()=>{florencePane='games';if(presentationId!==g.id)florenceSelect(filtered.findIndex(item=>item.id===g.id),false)};}syncGameCard(b,g);b.title=g.title;
 const on=g.id===presentationId;b.classList.toggle('presentation-selected',on);b.classList.remove('controller-selected');b.tabIndex=on?0:-1;b.setAttribute('aria-current',String(on));b.querySelector('img').loading='eager';b.querySelector('.gallery-title').textContent=(showFavoriteStatus(g)?'★ ':'')+g.title;
 const shelf=shelves[Math.floor(i/florenceColumns)];if(b.parentElement!==shelf||shelf.children[i%florenceColumns]!==b)shelf.insertBefore(b,shelf.children[i%florenceColumns]||null);keep.add(b);});
 for(const b of existing.values())if(!keep.has(b))b.remove();
 grid.querySelector('.florence-empty')?.remove();if(!current)grid.append(el('p','florence-empty',query?'No matching titles.':favoritesOnly?'No favorites yet.':'Add a game to begin your collection.'));
 setLabelText($('#florence-position'),current?`${index+1} / ${filtered.length.toLocaleString()}`:'0 / 0');
 preparePageNeighbors(filtered,start,count);
 $('#florence-prev').disabled=!current||start===0;$('#florence-next').disabled=!current||start+count>=filtered.length;
 for(const b of document.querySelectorAll('[data-florence-game]'))b.disabled=!current;
 setLabelText($('#florence-heading'),sectionLabel().replace('★ ',''));setLabelText($('#florence-count'),gameCountLabel(filtered.length));$('#load').hidden=true;$('#empty').hidden=true;sizeFlorence();syncSearchFeedback();resetPresentationScroll();
}
function florenceBack(){if(document.activeElement===$('#search')){native?.hideKeyboard?.();$('#search').blur();}if(query){query='';$('#search').value='';update();florenceFocus();persist();return true;}if(florencePane==='games'){florencePane='tabs';florenceFocus();return true;}return false;}
function florenceController(action){
 if(['search','menu','apps'].includes(action))return false;
 if(action==='back')return florenceBack();
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')){if(['down','activate'].includes(action)){active.blur();native?.hideKeyboard?.();florencePane='games';florenceFocus();return true;}return false;}
 if(action==='activate'&&active?.matches('button')&&!active.closest('.florence-shelf,#florence-tabs')){active.click();return true;}
 if(action==='genrePrev'||action==='genreNext'){florenceOpen(sectionIndex()+(action==='genreNext'?1:-1));florenceFocus();return true;}
 if(florencePane==='tabs'){if(action==='left'||action==='right'){florenceOpen(sectionIndex()+(action==='right'?1:-1));florenceFocus();return true;}if(action==='down'||action==='activate'){florencePane='games';florenceFocus();return true;}if(action==='up'){openControllerHeader();return true;}}
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 if(action==='up'){florencePane='tabs';florenceFocus();return true;}
 const delta={left:-1,right:1,pageUp:-florenceColumns*florenceRows,pageDown:florenceColumns*florenceRows}[action];
 if(delta!==undefined){florencePane='games';florenceSelect(index+delta);return true;}
 if(action==='down'){if(filtered.length)sendaiShowGallery();return true;}
 const game=filtered.find(g=>g.id===presentationId);
 if(['activate','edit','favorite'].includes(action)){if(game){if(action==='activate')play(game.id,$('#grid .presentation-selected'));else if(action==='edit')editGame(game);else{toggleFavorite(game.id);florenceFocus();}}return true;}return false;
}
function initFlorence(){
 const heading=el('header','florence-part');heading.id='florence-intro';const title=el('h1');title.id='florence-heading';const count=el('span');count.id='florence-count';const room=el('span');room.id='florence-room';
 const inspect=el('button','','↓  View artwork');inspect.id='florence-inspect';inspect.dataset.florenceGame='true';
 inspect.onclick=()=>sendaiShowGallery();
 $('#gallery-wall').onchange=e=>setGalleryWall(e.target.value);
 heading.append(room,title,count,inspect);$('#main').append(heading);
 const tabs=el('nav','florence-part');tabs.id='florence-tabs';tabs.setAttribute('aria-label','Categories');
 const footer=el('nav','florence-part');footer.id='florence-footer';footer.setAttribute('aria-label','Game controls');
 for(const [key,label,action] of [['A','Open','activate'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search']]){const b=el('button','florence-hint');b.append(el('b',key.toLowerCase(),key),el('span','',label));b.onclick=()=>{if(action==='search')controller(action);else{florencePane='games';florenceFocus();florenceController(action)}};if(['activate','edit'].includes(action))b.dataset.florenceGame='true';footer.append(b);}
 const categories=el('span','florence-categories');for(const [key,action] of [['LB','genrePrev'],['RB','genreNext']]){const b=el('button','',key);b.onclick=()=>florenceController(action);categories.append(b);}categories.append(el('span','','Categories'));
 const pages=el('span','florence-pages');for(const [id,label,action] of [['prev','‹','pageUp'],['next','›','pageDown']]){const b=el('button','',label);b.id='florence-'+id;b.setAttribute('aria-label',id==='prev'?'Previous gallery page':'Next gallery page');b.onclick=()=>florenceController(action);pages.append(b);}
 const pos=el('span');pos.id='florence-position';footer.append(categories,pages,pos);$('#main').append(tabs,footer);
 const grid=$('#grid');let lastWheel=0;
 grid.addEventListener('wheel',e=>{if(presentation!=='florence'||e.ctrlKey||Math.abs(e.deltaY)+Math.abs(e.deltaX)<10)return;e.preventDefault();if(performance.now()-lastWheel<200)return;lastWheel=performance.now();florenceController((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)>0?'pageDown':'pageUp');},{passive:false});
}
