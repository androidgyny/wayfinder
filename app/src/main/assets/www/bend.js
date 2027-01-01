// A bounded, two-shelf collection. Artwork geometry never depends on its source size.
let bendPane='games',bendColumns=5,bendRows=2,bendShelfCount=2;
function setBendShelves(value,save=true){bendShelfCount=Number(value)===1?1:2;$('#bend-shelves').value=String(bendShelfCount);if(presentation==='bend'){sizeBend();renderBend();resetPresentationScroll();requestAnimationFrame(()=>{if(presentation==='bend')resetPresentationScroll();});}if(save)persist();}
let bendSwitching=false;
function bendFocus(){
 const header=query?$('#search'):$('#bend-tabs .current');
 const target=bendPane==='tabs'?header:$('#grid .presentation-selected')||$('#grid .show-all-matches')||header;
 // Rebinding the focused slot preserves browser focus. Avoid forcing layout
 // to test visibility and scroll the same slot back into place.
 if(target&&target===document.activeElement&&document.body.dataset.input==='controller'&&target.classList.contains('controller-selected'))return;
 controllerFocus(target,true)
}
let bendLight='night',bendMoveTime=-Infinity;
function setBendLight(value,save=true){
 bendLight=value==='day'?'day':'night';
 document.body.dataset.bendLight=bendLight;
 $('#bend-light').value=bendLight;
 if(save){updateAppearancePreview();syncSystemBarColor();persist()}
}
function bendOpen(i){
 const {list}=librarySections(),s=list[(i+list.length)%list.length];
 desktopRecent=!!s.recent;favoritesOnly=s.favorite;
 // A mounted shelf keeps its geometry. Every bendOpen caller focuses the
 // remembered case or aisle sign after the shared filter has run.
 bendSwitching=!query&&!document.body.classList.contains('search-active')&&!!$('#grid .bend-shelf');
 try{setGenre(s.genre,true)}finally{bendSwitching=false}
 persist()
}
function bendClub(){
 const all=games.length,stars=games.filter(g=>g.favorite).length,recent=games.filter(g=>g.lastPlayed>0).length;
 const visit=i=>{query=$('#search').value='';libraryOpenSection(i)};
 libraryChoices('Video club card',[
  ['All games · '+all.toLocaleString(),()=>visit(0)],
  ['Staff picks · Favorites · '+stars,()=>visit(1)],
  ['Recently returned · Recently played · '+recent,()=>visit(2)],
  ['Aisle directory · '+genres.length,()=>sendaiOverview()],
  ...(filtered.length?[['Surprise me in this shelf',()=>{bendPane='games';bendSelect(Math.floor(Math.random()*filtered.length))}]]:[])
 ])
}
let bendList=null,bendStart=-1;
function bendMark(b,on){
 b.classList.toggle('presentation-selected',on);
 if(!on||b!==document.activeElement)b.classList.remove('controller-selected');
 const tab=on?0:-1;
 if(b.tabIndex!==tab)b.tabIndex=tab;
 if(b.getAttribute('aria-current')!==String(on))b.setAttribute('aria-current',String(on))
}
function bendCounter(current,index){
 const pad=n=>String(n).padStart(2,'0');
 setLabelText($('#bend-position'),pad(current?index+1:0)+' / '+pad(filtered.length));
 setLabelText($('#bend-title'),current?.title||'No games');
 $('#bend-title').title=current?.title||'';
 $('#bend-title').classList.toggle('bend-long',(current?.title.length||0)>42);
}
function bendSelect(i,focus=true){
 const g=filtered[Math.max(0,Math.min(filtered.length-1,i))];
 const now=performance.now();
 $('#grid').classList.toggle('bend-quick',now-bendMoveTime<115);bendMoveTime=now;
 presentationId=controllerGameId=g?.id||null;
 const index=Math.max(0,Math.min(filtered.length-1,i)),slot=index-bendStart;
 // On the same page only the old and new cases and the counter change.
 const next=g&&filtered===bendList&&slot>=0&&$('#grid').children[Math.floor(slot/bendColumns)]?.children[slot%bendColumns];
 if(next&&next.dataset.id===g.id){
  const prev=$('#grid .presentation-selected');
  if(prev!==next){
   if(prev)bendMark(prev,false);
   bendMark(next,true);
   bendCounter(g,index)
  }
 }else renderBend(true);
 if(focus)bendFocus();
 queueCarouselSave()
}
// Choose a whole number of slots per shelf. Budget space for the pulled case,
// its rim and the numbered strip, including while the keyboard is up.
function sizeBend(){
 if(presentation!=='bend')return;
 const grid=$('#grid'),w=grid.clientWidth,h=grid.clientHeight;
 if(w<1||h<1)return;
 const compact=w<810||innerHeight<=465,rows=h<218?1:bendShelfCount;
 const cols=Math.max(2,Math.min(rows===1?6:9,Math.round(w/(rows===1?(compact?227:260):(compact?136:151)))));
 const padding=rows===1?(compact?44:66):(compact?30:42);
 const width=Math.max(12,Math.floor(Math.min((h/rows-padding)/1.5,(w-(compact?26:46))/cols-(rows===1?32:20))));
 grid.style.setProperty('--bend-cover',width+'px');
 grid.style.setProperty('--bend-cols',cols);
 grid.style.setProperty('--bend-rows',rows);
 grid.dataset.bendRows=rows;
 if(rows!==bendRows||cols!==bendColumns){bendRows=rows;bendColumns=cols;renderBend()}
}
function bendSign(){
 const name=desktopRecent?'Recently played':favoritesOnly?'Favorites':genre||'All games',index=genres.indexOf(genre)+1;
 const label=$('#bend-sign-name');
 setLabelText(label,name);
 label.classList.toggle('bend-long',name.length>23);
 setLabelText($('#bend-number small'),index?'AISLE':'CLUB');
 setLabelText($('#bend-number b'),index?String(index).padStart(2,'0'):desktopRecent?'↺':favoritesOnly?'★':'ALL');
 const current=$('#bend-tabs .current');
 current.title=name+' · Aisle directory';
 current.setAttribute('aria-label',current.title)
}
function renderBend(moving=bendSwitching){
 window.queueRecentPolish?.();
 bendSign();
 const grid=$('#grid'),index=Math.max(0,filtered.findIndex(g=>g.id===presentationId)),current=filtered[index],count=bendColumns*bendRows,start=Math.floor(index/count)*count;
 presentationId=current?.id||null;controllerGameId=presentationId;
 const items=filtered.slice(start,start+count),existing=[...grid.querySelectorAll('.bend-case')];
 bendList=filtered;bendStart=start;
 if(!grid.querySelector('.bend-shelf')){grid.replaceChildren();for(let r=0;r<bendRows;r++)grid.append(el('div','bend-shelf'));}
 while(grid.querySelectorAll('.bend-shelf').length>bendRows)grid.lastElementChild.remove();
 while(grid.querySelectorAll('.bend-shelf').length<bendRows)grid.append(el('div','bend-shelf'));
 const shelves=[...grid.querySelectorAll('.bend-shelf')],keep=new Set();
 items.forEach((g,i)=>{let b=existing[i];if(!b){b=card(g);b.querySelector('img').loading='eager';b.classList.add('bend-case');const reflection=el('span','bend-sleeve-reflection');reflection.setAttribute('aria-hidden','true');b.querySelector('.cover').append(reflection);const label=el('span','bend-label');b.append(label);b.onfocus=()=>{bendPane='games';if(presentationId!==b.dataset.id)bendSelect(filtered.findIndex(item=>item.id===b.dataset.id),false)};}else gridBindings.get(b)(g);
 if(b.title!==g.title)b.title=g.title;
 const on=g.id===presentationId;bendMark(b,on);setLabelText(b.querySelector('.bend-label'),String(start+i+1).padStart(3,'0'));
 const shelf=shelves[Math.floor(i/bendColumns)];if(b.parentElement!==shelf||shelf.children[i%bendColumns]!==b)shelf.append(b);keep.add(b);});
 for(const b of existing.values())if(!keep.has(b))b.remove();
 grid.querySelector('.bend-empty')?.remove();if(!current)grid.append(el('p','bend-empty',query?'No matching titles.':favoritesOnly?'No favorites yet.':'Add a game to begin your collection.'));
 const pad=n=>String(n).padStart(2,'0');
 bendCounter(current,index);
 setLabelText($('#bend-page'),pad(current?Math.floor(start/count)+1:0));
 setLabelText($('#bend-total'),pad(Math.ceil(filtered.length/count)));
 $('#bend-prev').disabled=!current||start===0;$('#bend-next').disabled=!current||start+count>=filtered.length;
 for(const b of document.querySelectorAll('[data-bend-game]'))b.disabled=!current;
 $('#load').hidden=true;$('#empty').hidden=true;if(!moving){sizeBend();syncSearchFeedback();resetPresentationScroll()}
}
function bendBack(){if(document.activeElement===$('#search')){native?.hideKeyboard?.();$('#search').blur();}if(query){query='';$('#search').value='';update();bendFocus();persist();return true;}if(bendPane==='games'){bendPane='tabs';bendFocus();return true;}return false;}
function bendController(action){
 if(['search','menu','apps'].includes(action))return false;
 if(action==='back')return bendBack();
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')){if(['down','activate'].includes(action)){active.blur();native?.hideKeyboard?.();bendPane='games';bendFocus();return true;}return false;}
 if(action==='activate'&&active?.matches('button')&&!active.closest('.bend-shelf,#bend-tabs')){active.click();return true;}
 if(action==='genrePrev'||action==='genreNext'){bendOpen(librarySections().active+(action==='genreNext'?1:-1));bendFocus();return true;}
 if(bendPane==='tabs'){if(action==='left'||action==='right'){bendOpen(librarySections().active+(action==='right'?1:-1));bendFocus();return true;}if(action==='activate'){sendaiOverview();return true;}if(action==='down'){bendPane='games';bendFocus();return true;}if(action==='up'){openControllerHeader();return true;}}
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 if(action==='up'&&index<bendColumns){bendPane='tabs';bendFocus();return true;}
 const delta={left:-1,right:1,up:-bendColumns,down:bendColumns,pageUp:-bendColumns*bendRows,pageDown:bendColumns*bendRows}[action];
 if(delta!==undefined){bendPane='games';bendSelect(index+delta);return true;}
 const game=filtered.find(g=>g.id===presentationId);
 if(['activate','edit','favorite'].includes(action)){if(game){if(action==='activate')play(game.id,$('#grid .presentation-selected'));else if(action==='edit')editGame(game);else{toggleFavorite(game.id);bendFocus();}}return true;}return false;
}
function initBend(){
 $('#bend-shelves').onchange=e=>setBendShelves(e.target.value);
 $('#bend-light').onchange=e=>setBendLight(e.target.value);
 // Static graphics only. Category names and titles always use text nodes.
 $('.topbar .brand').insertAdjacentHTML('beforeend',`<svg class="bend-logo" width="243" height="68" viewBox="0 0 243 68" aria-hidden="true">
<defs><linearGradient id="bend-chrome" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".49" stop-color="#fffbed"/><stop offset=".53" stop-color="#ffde9a"/><stop offset="1" stop-color="#ffe4ac"/></linearGradient>
<path id="bend-video" d="M146 39Q149 46 149 59Q162 34 173 27M167 44L161 55Q160 60 175 48M171 38L172 36M188 45C186 40 179 45 175 51S178 58 185 50L201 31L186 53Q183 61 201 47M199 51C212 48 214 38 205 43S192 61 211 52L219 45M227 43C221 39 206 57 218 55Q226 53 227 43Q230 49 238 44M156 65Q191 58 230 61"/>
</defs>
<g transform="translate(16 1) skewX(-12)">
<path fill="#ff465d" d="M0 12H35L22 20H0Z"/><path fill="#ff9632" d="M0 23H20L8 31H0Z"/><path fill="#ffda4b" d="M0 34H9L22 42H0Z"/>
<path fill="#ffda4b" d="M32 17 14 28 32 39V31L46 39V17L32 25Z"/>
<text x="49" y="43" style="font:36px BendSign;letter-spacing:1px" fill="url(#bend-chrome)" textLength="179" lengthAdjust="spacingAndGlyphs">WAYFINDER</text></g>
<g class="bend-tube" fill="none" stroke-linejoin="round" stroke-linecap="round"><use href="#bend-video" stroke="#230d29" stroke-width="6"/><use href="#bend-video" stroke="var(--bend-neon)" stroke-width="3.2"/><use href="#bend-video" stroke="#fff6ef" stroke-width="1.1"/></g>
<path d="M11 54H132" stroke="var(--bend-aqua)" stroke-width="2"/>
</svg>`);
 const tabs=el('nav','bend-part');tabs.id='bend-tabs';tabs.setAttribute('aria-label','Categories');
 const button=(parent,cls,caption,label,run)=>{
  const b=el('button',cls,caption);
  b.setAttribute('aria-label',label);b.onclick=run;parent.append(b);return b
 };
 const change=d=>{bendPane='tabs';bendOpen(librarySections().active+d);bendFocus()};
 button(tabs,'bend-chevron','‹ LB','Previous category',()=>change(-1));
 const sign=button(tabs,'bend-tab current','','Aisle directory',()=>sendaiOverview());
 sign.innerHTML='<span id="bend-number"><small>AISLE</small><b></b></span><span id="bend-sign-name"></span><span class="bend-arrow"></span>';
 sign.onfocus=()=>bendPane='tabs';
 button(tabs,'bend-chevron','RB ›','Next category',()=>change(1));
 $('.topbar .search').before(tabs);
 const find=button($('.app-actions'),'bend-part','Search','Search',()=>controller('search'));
 find.id='bend-find';$('.app-actions').prepend(find);
 const desk=el('div','bend-part');desk.id='bend-desk';
 const card=button(desk,'bend-card','','Video club card',bendClub);
 card.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="1.5"/><rect x="4" y="7" width="16" height="7" rx="3.5"/><path d="M7 20l1-3h8l1 3M8 10h.2M16 10h.2"/></svg><span id="bend-position"></span>';
 const options=()=>{bendPane='games';bendFocus();sendaiOptionsPanel('game')};
 const title=button(desk,'','','Game options',options);title.id='bend-title';title.dataset.bendGame='true';
 const pages=el('span','bend-pages');
 button(pages,'','‹','Previous shelf page',()=>bendController('pageUp')).id='bend-prev';
 const page=el('span');page.innerHTML='Page <b id="bend-page"></b> / <span id="bend-total"></span>';pages.append(page);
 button(pages,'','›','Next shelf page',()=>bendController('pageDown')).id='bend-next';desk.append(pages);
 const footer=el('nav','bend-part');footer.id='bend-footer';footer.setAttribute('aria-label','Game controls');
 const hint=(keys,label,run)=>{
  const b=button(footer,keys.length?'bend-hint':'bend-more','',label,run);
  for(const key of keys)b.append(el('b',key.length>1?'bend-shoulder':'',key));
  b.append(el('span','',label));return b
 };
 for(const [key,label,action] of [['A','Play','activate'],['B','Back','back'],['X','Edit','edit']]){
  const b=hint([key],label,()=>{if(action==='back')controller('back');else{bendPane='games';bendFocus();bendController(action)}});
  if(action!=='back')b.dataset.bendGame='true'
 }
 hint([],'Hold for options',options).dataset.bendGame='true';
 hint(['Y'],'Search',()=>controller('search'));
 hint(['LB','RB'],'Aisles',()=>sendaiOverview()).classList.add('bend-push');
 hint([],'Hold for directory',()=>sendaiOverview());
 hint(['LT','RT'],'Page',()=>bendController('pageDown'));
 $('#main').append(desk,footer);
 const grid=$('#grid');let lastWheel=0;
 grid.addEventListener('wheel',e=>{if(presentation!=='bend'||e.ctrlKey||Math.abs(e.deltaY)+Math.abs(e.deltaX)<10)return;e.preventDefault();if(performance.now()-lastWheel<200)return;lastWheel=performance.now();bendController((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)>0?'pageDown':'pageUp');},{passive:false});
}
