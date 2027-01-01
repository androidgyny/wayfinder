// Text-only catalogue rows keep large collections light; artwork loads once.
let oxfordItems=null,oxfordWindow=null,oxfordIndex=-1,oxfordLetters=new Map();
function oxfordLetter(title){const c=normalize(title).trim().charAt(0).toUpperCase();return /^[A-Z]$/.test(c)?c:'#'}
function refreshOxfordControls(){
 const control=$('#presentation-sort');control.disabled=presentation==='oxford';
 control.closest('.settings-row').querySelector('p').textContent=presentation==='oxford'?'Oxford uses Title A–Z for its alphabetical index.':'Applies to all games, categories, and Favorites.';
}
function oxfordJump(letter){const id=oxfordLetters.get(letter);if(id){effect('page');selectPresentation(id)}}
function initOxfordScrub(){
 const bar=$('#oxford-index');
 // The letter bar survives layout switches. Only the row window is rebuilt.
 if(bar.dataset.scrubReady)return;
 bar.dataset.scrubReady='true';
 let pointer=null,start=0,last='',moved=false,frame=0,x=0;
 const pick=()=>{
  frame=0;
  if(presentation!=='oxford'||topDialog())return;
  let gap=Infinity,nearest='';
  for(const b of bar.children){
   if(b.disabled)continue;
   const r=b.getBoundingClientRect(),d=Math.abs(x-r.left-r.width/2);
   if(d<gap){nearest=b.textContent;gap=d}
  }
  if(nearest&&nearest!==last){last=nearest;oxfordJump(nearest)}
 };
 bar.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointer=e.pointerId;start=e.clientX;last='';moved=false
 });
 bar.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return;
  if(!moved&&Math.abs(e.clientX-start)<6)return;
  if(!moved){moved=true;bar.setPointerCapture(pointer)}
  x=e.clientX;if(!frame)frame=requestAnimationFrame(pick)
 });
 const end=e=>{
  if(e.pointerId!==pointer||e.type==='lostpointercapture'&&e.target!==bar)return;
  pointer=null;cancelAnimationFrame(frame);frame=0;
  if(moved&&e.type==='pointerup'){x=e.clientX;pick()}
 };
 for(const t of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(t,end);
 bar.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true)
}
function paintOxfordRows(){
 if(presentation!=='oxford'||!oxfordWindow)return;
 const grid=$('#grid');
 // Small catalogues need no window management.
 if(filtered.length<=72)oxfordWindow.paint(0,filtered.length*47,oxfordIndex);
 else oxfordWindow.paint(grid.scrollTop,grid.clientHeight,oxfordIndex);
}
function renderOxford(){
 if(!oxfordWindow)initOxfordScrub();
 const grid=$('#grid');
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 const current=filtered[index];presentationId=current?.id||null;oxfordIndex=current?index:-1;
 if(oxfordItems!==filtered||!grid.querySelector('[data-oxford]')){
  oxfordItems=filtered;oxfordLetters=new Map();
  for(const g of filtered){
   const letter=oxfordLetter(g.title);if(!oxfordLetters.has(letter))oxfordLetters.set(letter,g.id);
  }
  grid.replaceChildren();
  // Oxford uses a 44px title and a 3px bottom margin.
  oxfordWindow=windowGameRows(grid,filtered,47,0,g=>{
   const b=el('button','game');b.dataset.id=g.id;b.dataset.oxford='true';b.tabIndex=-1;b.append(el('span','game-title',g.title));syncFavoriteCard(b,g);
   b.onclick=()=>{if(presentationId!==g.id)selectPresentation(g.id);else play(g.id,b)};
   b.oncontextmenu=e=>{e.preventDefault();openGame(g.id,b)};
   const edit=el('span','card-edit','•••');edit.setAttribute('role','button');edit.setAttribute('aria-label','Options for '+g.title);edit.tabIndex=-1;edit.onclick=e=>{e.stopPropagation();openGame(g.id,b)};b.append(edit);
   return b;
  });
  grid.addEventListener('scroll',paintOxfordRows,{passive:true});
  window.addEventListener('resize',paintOxfordRows);
  $('#oxford-index').replaceChildren(...['#',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=>{const b=el('button','',letter);b.disabled=!oxfordLetters.has(letter);b.setAttribute('aria-label',letter==='#'?'Jump to numbers and symbols':'Jump to '+letter);b.onclick=()=>oxfordJump(letter);return b}));
 }
 paintOxfordRows();
 const previous=grid.querySelector('.presentation-selected'),target=oxfordWindow.rows.get(index);
 if(previous!==target){
  if(previous){previous.classList.remove('presentation-selected');previous.tabIndex=-1}
  if(target){
   target.classList.add('presentation-selected');target.tabIndex=0;
   target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
   paintOxfordRows();
  }
 }
 const options=sections(),gi=sectionIndex();$('#category-current').textContent=sectionLabel();$('#category-before').textContent=options[(gi-1+options.length)%options.length].label;$('#category-after').textContent=options[(gi+1)%options.length].label;
 $('#presentation-title').textContent=current?.title||(favoritesOnly?'No favorites yet':'No games found');
 $('#presentation-position').textContent=current?`${index+1} / ${filtered.length.toLocaleString()} · ${current.genre}`:'Try another category or search.';
 setFavoriteButton($('#presentation-favorite'),current);$('#presentation-play').disabled=!current;$('#presentation-edit').disabled=!current;
 const preview=$('#catalogue-art');preview.hidden=!current;if(current&&!gameImageMatches(preview,current))loadGameCover(preview,current);
 if(current)prepareIllustrations(filtered,index,presentationPageSize());else clearIllustrations();
 preview.alt=current?current.title+' cover':'';
 const letter=current?oxfordLetter(current.title):null;$('#presentation-info').dataset.letter=letter||'';for(const b of $('#oxford-index').children)b.setAttribute('aria-current',String(b.textContent===letter));
 $('#load').hidden=true;$('#empty').hidden=true;queueCoverGlow();syncSearchFeedback();
}
