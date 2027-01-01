// A paged lighttable: only the visible frames are mounted, with fixed 2:3 artwork.
let rochesterPane='games',rochesterColumns=4,rochesterRows=1;
function rochesterFocus(){controllerFocus(rochesterPane==='tabs'?$('#rochester-tabs .current'):$('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#rochester-tabs .current'),true);}
function rochesterOpen(i){const list=sections(),s=list[(i+list.length)%list.length];if(!s)return;favoritesOnly=s.favorite;setGenre(s.genre,true);persist();}
let rochesterOptions={view:'table',light:'white'},rochesterProject=false,rochesterStart=-1;
function setRochesterOptions(v={},save=true){
 const view=v?.view==='contact'?'contact':'table',light=v?.light==='red'?'red':'white';
 if(view!==rochesterOptions.view||!save)rochesterProject=false;
 rochesterOptions={view,light};
 $('#rochester-view').value=view;$('#rochester-light').value=light;
 document.body.dataset.rxLight=light;
 if(save){
  if(presentation==='rochester')renderRochester();
  updateAppearancePreview();persist();
 }
}
function rochesterViewAction(){
 const sheet=rochesterOptions.view==='table';
 return [sheet?'Contact sheet':'Light table',()=>rochesterSwitch(sheet?'contact':'table')];
}
function rochesterSwitch(view){
 rochesterPane='games';
 if(view){rochesterProject=false;setRochesterOptions({...rochesterOptions,view})}
 else{rochesterProject=!rochesterProject;renderRochester()}
 rochesterFocus()
}
function rochesterGeometry(){
 if(!filtered.length||document.body.classList.contains('input-compact'))rochesterProject=false;
 const style=rochesterProject?'project':rochesterOptions.view;
 document.body.dataset.rxMode=style;
 document.body.dataset.rxLight=rochesterOptions.light;
 const grid=$('#grid'),width=grid.clientWidth,height=grid.clientHeight,compact=innerHeight<=470||innerWidth<=760;
 const sheet=style==='contact',minGap=compact?28:43;
 const maxCols=rochesterProject?1:sheet?Math.max(3,Math.min(10,Math.round(width/(compact?106:148)))):Math.max(2,Math.min(7,Math.round(width/(compact?194:267))));
 const full=(width-44)/Math.max(filtered.length,1)-minGap;
 const rows=sheet&&(filtered.length>maxCols||filtered.length>=4&&full<(height/2-(compact?34:49))/1.5)?2:1;
 const cols=Math.max(1,Math.min(maxCols,Math.ceil(filtered.length/rows)));
 const gap=sheet?(compact?30:43):(compact?33:45);
 const trim=rochesterProject?43:sheet?(compact?33:49):(compact?72:103);
 const frame=Math.max(16,Math.floor(Math.min(rochesterProject?innerWidth*.46-64:(width-44)/cols-gap,(height/rows-trim)/1.5)));
 // Share the remaining width equally on both sides and between the image and tray.
 if(rochesterProject)$('#main').style.setProperty('--rx-projection',frame+'px');
 grid.style.setProperty('--lighttable-cols',cols);grid.style.setProperty('--lighttable-art',frame+'px');
 grid.style.setProperty('--rx-rows',rows);grid.style.setProperty('--film-height',Math.floor(1.5*frame+(compact?25:37))+'px');
 document.body.dataset.rxRows=rows;
 rochesterColumns=cols;rochesterRows=rows;
}
function sizeRochester(){
 if(presentation!=='rochester')return;
 const cols=rochesterColumns,rows=rochesterRows,project=rochesterProject;
 rochesterGeometry();
 if(cols!==rochesterColumns||rows!==rochesterRows||project!==rochesterProject)renderRochester();
 else if(!project){sizeRochesterTabs();syncRochesterMarquee()}
}
function rochesterMark(b,on){
 b.classList.toggle('presentation-selected',on);b.classList.remove('controller-selected');
 b.tabIndex=on?0:-1;b.setAttribute('aria-current',String(on))
}
function rochesterSelect(i,focus=true){
 if(!filtered.length)return;
 const index=Math.max(0,Math.min(filtered.length-1,i)),g=filtered[index];
 presentationId=controllerGameId=g.id;
 const grid=$('#grid'),b=grid.querySelectorAll('.rochester-case')[index-rochesterStart];
 if(b?.dataset.id===g.id){
  const old=grid.querySelector('.presentation-selected');
  if(old!==b){if(old)rochesterMark(old,false);rochesterMark(b,true)}
  rochesterReadout(index)
 }else rochesterFrames(index,true);
 syncSearchFeedback();if(focus)rochesterFocus();queueCarouselSave()
}
function rochesterTray(index){
 const tray=$('.rx-proofstrip');
 if(!rochesterProject){if(tray.childElementCount)tray.replaceChildren();return}
 const start=Math.min(Math.max(0,index-2),Math.max(0,filtered.length-5)),items=filtered.slice(start,start+5);
 const old=new Map([...tray.children].map(b=>[b.dataset.id,b]));
 const buttons=items.map((g,i)=>{
  const b=old.get(g.id)||el('button','rx-proofthumb'),im=b.firstChild||el('img');
  im.alt='';if(!im.parentNode)b.append(im);
  if(!gameImageMatches(im,g))loadGameCover(im,g);
  b.dataset.id=g.id;b.classList.toggle('now',i+start===index);
  b.setAttribute('aria-label','Project '+g.title);b.setAttribute('aria-current',String(i+start===index));
  b.onclick=()=>rochesterSelect(start+i);return b
 });
 tray.replaceChildren(...buttons)
}
function rochesterReadout(index){
 const g=filtered[index],title=g?.title||'No selection',star=$('#rx-star');
 setLabelText($('.rx-frame'),g?String(index+1).padStart(3,'0'):'—');
 const t=$('.rx-title');setLabelText(t,title);t.title=title;
 t.classList.toggle('longer',title.length>28);t.classList.toggle('longest',title.length>46);
 setLabelText(star,g?.favorite?'★':'☆');star.setAttribute('aria-label',g?.favorite?'Remove from favorites':'Add to favorites');
 star.hidden=favoritesOnly;
 const upper=rochesterRows>1&&index-rochesterStart<rochesterColumns&&filtered.length>rochesterStart+rochesterColumns;
 setLabelText($('#rx-view'),rochesterProject?'↑  Return':upper?'Project':'↓  Project');
 rochesterTray(index)
}
function rochesterCard(g){
 const b=card(g);b.classList.add('rochester-case');
 const light=el('span','rochester-selection-light');light.setAttribute('aria-hidden','true');
 b.querySelector('.cover').append(light);b.querySelector('img').loading='eager';
 const label=el('span','rochester-label');label.append(el('span','lighttable-title'));
 b.append(label,el('span','rx-index'),el('span','rx-stripe'));
 b.onfocus=()=>{
  rochesterPane='games';
  if(presentationId!==b.dataset.id)rochesterSelect(filtered.findIndex(item=>item.id===b.dataset.id),false)
 };
 return b
}
let rochesterAdvance=0;
function rochesterFrames(index,advance=false){
 const grid=$('#grid'),count=rochesterColumns*rochesterRows,current=filtered[index];
 const start=rochesterStart=Math.floor(index/count)*count;
 presentationId=controllerGameId=current?.id||null;
 if(!grid.firstElementChild?.matches('.rochester-shelf'))grid.replaceChildren();
 grid.querySelector('.rochester-empty')?.remove();
 while(grid.childElementCount>rochesterRows)grid.lastElementChild.remove();
 for(let r=0;r<rochesterRows;r++){
  const shelf=grid.children[r]||el('div','rochester-shelf');
  if(!shelf.parentNode)grid.append(shelf);
  const offset=start+r*rochesterColumns,items=filtered.slice(offset,offset+rochesterColumns);
  while(shelf.childElementCount>items.length)shelf.lastElementChild.remove();
  items.forEach((g,i)=>{
   let b=shelf.children[i];
   if(!b){b=rochesterCard(g);shelf.append(b)}else gridBindings.get(b)(g);
   b.title=g.title;b.setAttribute('aria-label','Play '+g.title);b.dataset.lighttableFavorite=String(!!g.favorite);
   setLabelText(b.querySelector('.lighttable-title'),g.title);
   setLabelText(b.querySelector('.rx-index'),String(offset+i+1).padStart(2,'0'));
   rochesterMark(b,index===offset+i)
  })
 }
 if(!current)grid.append(el('p','rochester-empty',query?'No matching titles.':favoritesOnly?'No favorites yet.':'Add a game to begin your collection.'));
 $('#rochester-prev').disabled=!current||start===0;$('#rochester-next').disabled=!current||start+count>=filtered.length;
 if(!rochesterProject&&count<=7)preparePageNeighbors(filtered,start,count);
 else clearPageNeighbors();
 rochesterReadout(index);
 if(rochesterProject&&advance){
  const now=performance.now();
  if(now-rochesterAdvance>180&&!durangoMotion.matches)grid.querySelector('.cover').animate([{opacity:.56},{opacity:1}],{duration:115});
  rochesterAdvance=now
 }
}
function renderRochester(){
 window.queueRecentPolish?.();
 rochesterGeometry();

 const tabs=$('#rochester-tabs'),list=sections(),key=JSON.stringify(list.map(s=>[s.label,searchSummary?searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0):null]));
 if(tabs.dataset.key!==key){tabs.dataset.key=key;tabs.replaceChildren(...list.map((s,i)=>{const b=el('button','rochester-tab'),label=el('span','rochester-tab-clip'),text=el('span','rochester-tab-text',s.label.replace('★ ',''));label.append(text);b.append(label);b.title=text.textContent;if(searchSummary){const n=searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0);b.append(el('small','',String(n)));b.classList.toggle('search-no-match',!n);}b.onfocus=()=>rochesterPane='tabs';b.onclick=()=>{rochesterPane='tabs';rochesterOpen(i);rochesterFocus()};return b}));}
 const active=sectionIndex();
 [...tabs.querySelectorAll('.rochester-tab')].forEach((b,i)=>{const on=i===active;b.classList.toggle('current',on);b.tabIndex=on?0:-1;b.setAttribute('aria-pressed',String(on));});if(!rochesterProject){sizeRochesterTabs();syncRochesterMarquee()}
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 rochesterFrames(index);
 for(const b of document.querySelectorAll('[data-rochester-game]'))b.disabled=!filtered.length;
 $('#rx-mode').setAttribute('aria-pressed',String(rochesterOptions.view==='table'));
 $('#rx-sheet').setAttribute('aria-pressed',String(rochesterOptions.view==='contact'));
 setLabelText($('#rochester-heading'),sectionLabel().replace('★ ',''));
 setLabelText($('#rochester-count'),gameCountLabel(filtered.length));
 $('#load').hidden=true;$('#empty').hidden=true;
 syncSearchFeedback();resetPresentationScroll()
}
function rochesterBack(){if(rochesterProject){rochesterSwitch();return true;}if(document.activeElement===$('#search')){native?.hideKeyboard?.();$('#search').blur();}if(query){query='';$('#search').value='';update();rochesterFocus();persist();return true;}if(rochesterPane==='games'){rochesterPane='tabs';rochesterFocus();return true;}return false;}
function rochesterController(action){
 if(['search','menu','apps'].includes(action))return false;
 if(action==='back')return rochesterBack();
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')){if(['down','activate'].includes(action)){active.blur();native?.hideKeyboard?.();rochesterPane='games';rochesterFocus();return true;}return false;}
 if(action==='activate'&&active?.matches('button')&&!active.closest('.rochester-shelf,#rochester-tabs')){active.click();return true;}
 if(action==='genrePrev'||action==='genreNext'){rochesterOpen(sectionIndex()+(action==='genreNext'?1:-1));rochesterFocus();return true;}
 if(rochesterPane==='tabs'){if(action==='left'||action==='right'){rochesterOpen(sectionIndex()+(action==='right'?1:-1));rochesterFocus();return true;}if(action==='down'||action==='activate'){rochesterPane='games';rochesterFocus();return true;}if(action==='up'){openControllerHeader();return true;}}
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 if(action==='up'){
  if(rochesterProject)rochesterSwitch();
  else if(index-rochesterStart>=rochesterColumns)rochesterSelect(index-rochesterColumns);
  else{rochesterPane='tabs';rochesterFocus()}
  return true
 }
 if(action==='down'){
  if(!rochesterProject&&filtered.length){
   if(rochesterRows===2&&index-rochesterStart<rochesterColumns&&rochesterStart+rochesterColumns<filtered.length)rochesterSelect(index+rochesterColumns);
   else rochesterSwitch()
  }
  return true
 }
 const delta={left:-1,right:1,pageUp:-rochesterColumns*rochesterRows,pageDown:rochesterColumns*rochesterRows}[action];
 if(delta!==undefined){rochesterPane='games';rochesterSelect(index+delta);return true;}

 const game=filtered.find(g=>g.id===presentationId);
 if(['activate','edit','favorite'].includes(action)){if(game){if(action==='activate')play(game.id,$('#grid .presentation-selected'));else if(action==='edit')editGame(game);else{toggleFavorite(game.id);rochesterFocus();}}return true;}return false;
}
function initRochester(){
 const heading=el('header','rochester-part');heading.id='rochester-intro';const title=el('span');title.id='rochester-heading';const count=el('span');count.id='rochester-count';$('#main').append(heading);
const iris='<svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40" fill="currentColor">'+[0,60,120,180,240,300].map(n=>'<path transform="rotate('+n+' 20 20)" stroke="#262424" stroke-width="1.5" d="M5 10.05A18 18 0 0 1 21.8 2.09L28.4 13.8H16Z"/>').join('')+'</svg>';
function rxButton(id,label){
 const button=el('button','rx-button',label);button.id='rx-'+id;return button
}
const mark=el('span','rx-logo');mark.innerHTML=iris+'<span>WAYFINDER</span><em>35</em>';$('.topbar .brand').append(mark);
const info=heading;
const readout=el('div','rx-display');
const code=el('span','rx-code');
code.append(el('span','','FRAME'),el('b','rx-frame','—'));
const mode=rxButton('mode','Table'),view=rxButton('view','Project'),star=rxButton('star','☆');
const actions=el('div','rx-actions'),sheet=rxButton('sheet','Sheet'),split=el('div','rx-split');
split.append(mode,sheet);actions.append(star,split,view)
info.append(code,readout,actions);
readout.append(el('div','rx-status'),el('h1','rx-title'))
 info.querySelector('.rx-status').append(title,count);
const proof=el('div','rx-proof');
const proofstrip=el('div','rx-proofstrip');
const pip=el('button','rx-pip','▶  PLAY');
proof.append(el('span','rx-proof-label','SLIDE TRAY'),proofstrip);
info.append(proof,pip);
 for(const b of [star,pip,view])b.dataset.rochesterGame='true';
 mode.onclick=()=>rochesterSwitch('table');sheet.onclick=()=>rochesterSwitch('contact');
 view.onclick=()=>rochesterSwitch();
 star.onclick=()=>{if(presentationId)toggleFavorite(presentationId);rochesterFocus()};
 pip.onclick=()=>{rochesterFocus();rochesterController('activate')};
 for(const name of ['view','light'])$('#rochester-'+name).onchange=e=>setRochesterOptions({...rochesterOptions,[name]:e.target.value});
 const tabs=el('nav','rochester-part');tabs.id='rochester-tabs';tabs.setAttribute('aria-label','Categories');
 const footer=el('nav','rochester-part');footer.id='rochester-footer';footer.setAttribute('aria-label','Game controls');
 for(const [key,label,action] of [['A','Open','activate'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search']]){const b=el('button','rochester-hint');b.append(el('b',key.toLowerCase(),key),el('span','',label));b.onclick=()=>{if(action==='search')controller(action);else{rochesterPane='games';rochesterFocus();rochesterController(action)}};if(['activate','edit'].includes(action))b.dataset.rochesterGame='true';footer.append(b);}
 const categories=el('span','rochester-categories');for(const [key,action] of [['LB','genrePrev'],['RB','genreNext']]){const b=el('button','',key);b.onclick=()=>rochesterController(action);categories.append(b);}categories.insertBefore(el('span','','Categories'),categories.lastElementChild);
 const pages=el('span','rochester-pages');for(const [id,label,action] of [['prev','‹','pageUp'],['next','›','pageDown']]){const b=el('button','',label);b.id='rochester-'+id;b.setAttribute('aria-label',id==='prev'?'Previous lighttable page':'Next lighttable page');b.onclick=()=>rochesterController(action);pages.append(b);}
 const pos=el('span','','LT / RT  Page');pos.id='rochester-position';footer.append(categories,pages,pos);$('#main').append(tabs,footer);
 new ResizeObserver(()=>{sizeRochesterTabs();syncRochesterMarquee()}).observe(tabs);document.fonts.ready.then(syncRochesterMarquee);const grid=$('#grid');let lastWheel=0;
 grid.addEventListener('wheel',e=>{if(presentation!=='rochester'||e.ctrlKey||Math.abs(e.deltaY)+Math.abs(e.deltaX)<10)return;e.preventDefault();if(performance.now()-lastWheel<200)return;lastWheel=performance.now();rochesterController((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)>0?'pageDown':'pageUp');},{passive:false});
}

function syncRochesterMarquee(){
 if(presentation!=='rochester'||rochesterProject)return;
 for(const b of document.querySelectorAll('#rochester-tabs .marquee:not(.current)'))b.classList.remove('marquee');
 for(const b of document.querySelectorAll('#rochester-tabs .current')){
 const clip=b.querySelector('.rochester-tab-clip'),text=b.querySelector('.rochester-tab-text');if(!clip||!text)continue;
 const distance=Math.max(0,text.scrollWidth-clip.clientWidth);b.classList.toggle('marquee',presentation==='rochester'&&b.classList.contains('current')&&distance>1);
 b.style.setProperty('--tab-travel',-distance+'px');b.style.setProperty('--tab-duration',Math.max(6,distance/24+3)+'s');
 }
}

function sizeRochesterTabs(){
 if(presentation!=='rochester')return;
 const tabs=$('#rochester-tabs');if(!tabs)return;
 const items=[...tabs.querySelectorAll('.rochester-tab')],count=Math.max(1,Math.min(5,Math.floor((tabs.clientWidth-70)/175))),index=Math.max(0,sectionIndex());
 const start=Math.floor(index/count)*count;
 items.forEach((b,i)=>b.hidden=i<start||i>=start+count);
 for(const [direction,label] of [[-1,'Previous categories'],[1,'Next categories']]){
 let b=tabs.querySelector('[data-tab-page="'+direction+'"]');
 if(!b){b=el('button','rochester-tab-page',direction<0?'‹':'›');b.dataset.tabPage=direction;b.setAttribute('aria-label',label);if(direction<0)tabs.prepend(b);else tabs.append(b);}
 b.disabled=direction<0?start===0:start+count>=items.length;
 b.onclick=()=>{rochesterPane='tabs';rochesterOpen(direction<0?Math.max(0,start-count):start+count);rochesterFocus()};
 }
 tabs.scrollLeft=0;
}
