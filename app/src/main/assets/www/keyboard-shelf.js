// Keep the original Android input connection while showing a keyboard-sized shelf.
const keyboardShelf=(()=>{
 let header,field,source,term,layout,rows=[],frame=0,start=-1,end=0,scope='';
 const panel=document.createElement('section');
 panel.id='keyboard-shelf';panel.setAttribute('aria-label','Game search');
 panel.innerHTML='<div class="ks-summary" role="status"><strong></strong><span></span></div><button type="button" class="ks-done">Done</button><div class="ks-strip"><div class="ks-track"></div></div><div class="ks-empty"><span></span><button type="button">Show all matches</button></div>';
 const strip=panel.querySelector('.ks-strip'),track=strip.firstChild,empty=panel.querySelector('.ks-empty');
 const expand=empty.querySelector('button'),done=panel.querySelector('.ks-done');
 const summary=panel.firstChild;
 const count=summary.lastChild;
 const all=document.createElement('button');
 all.type='button';all.id='search-all-games';all.hidden=true;
 all.className=expand.className='ks-expand';
 all.onmousedown=e=>e.preventDefault();
 all.onclick=()=>{
  if(all.hidden)return;
  if(header)finish();
  else if(librarySearchFocused()){document.activeElement.blur();native?.hideKeyboard?.()}
  showAllSearchMatches()
 };
 function syncAll(input){
  const total=searchSummary?.all||0;
  const show=filtered.length>0&&total>filtered.length;
  all.hidden=!show;
  if(!show)return;
  const parent=input?summary:document.getElementById(presentation==='ulm'?'ulm-search':'search').parentElement;
  if(all.parentElement!==parent)parent.append(all);
  const full='Search all games ('+total.toLocaleString()+' matches)';
  const label=input?full:'All games';
  all.setAttribute('aria-label',full);
  all.title=full;
  if(all.textContent!==label)all.textContent=label
 }
 // Keep DOM focus on the input so Android does not dismiss the keyboard.
 const ALL_MATCHES=-2;
 let cursor=-1;
 function highlight(i){
  all.classList.toggle('ks-picked',i===ALL_MATCHES);
  track.querySelector('.ks-picked')?.classList.remove('ks-picked');
  field?.removeAttribute('aria-activedescendant');
  cursor=i;
  if(i===ALL_MATCHES)field.setAttribute('aria-activedescendant',all.id);
  if(i<0)return;
  const pitch=parseFloat(track.style.getPropertyValue('--ks-width'))+14;
  if(!pitch)return;
  const width=strip.clientWidth-2*parseFloat(getComputedStyle(strip).paddingLeft);
  strip.scrollLeft=Math.max(i*pitch,0)<strip.scrollLeft?i*pitch:
   Math.max(strip.scrollLeft,(i+1)*pitch-14-width);
  paint();
  const button=track.querySelector('[data-pos="'+i+'"]');
  if(button){
   button.classList.add('ks-picked');
   field.setAttribute('aria-activedescendant',button.id)
  }
 }
 function picked(){
  return header&&field===document.activeElement&&layout===presentation?rows[cursor]:undefined
 }
 function navigate(action){
  if(!header||field!==document.activeElement)return false;
  // The input and the global search button have no game target. Never fall
  // through to the layout's selection underneath the keyboard.
  if(action==='edit'||action==='favorite'||action==='options'){
   const game=picked();
   if(game)choose(game,action);
   return true
  }
  if(!rows.length)return false;
  if(cursor===ALL_MATCHES){
   if(action==='activate')all.click();
   else if(action==='back'||action==='down')highlight(-1);
   else if(action!=='up')return false;
   return true
  }
  if(action==='up'&&cursor===-1&&!all.hidden){highlight(ALL_MATCHES);return true}
  if(action==='down'){
   if(cursor<0)highlight(0);
   return true
  }
  if(cursor<0)return false;
  if(action==='left'||action==='right')highlight(Math.max(0,Math.min(rows.length-1,cursor+(action==='left'?-1:1))));
  else if(action==='up'||action==='back')highlight(-1);
  else if(action==='activate')choose(rows[cursor]);
  else return false;
  return true
 }
 function close(){
  if(!header)return;
  highlight(-1);header.classList.remove('ks-open');document.body.classList.remove('ks-active');
  panel.remove();track.replaceChildren();source=field=header=null;rows=[];start=-1;
  cancelAnimationFrame(frame);frame=0
 }
 function finish(){
  const input=field;close();input?.blur();native?.hideKeyboard?.()
 }
 done.onclick=()=>{
  finish();
  const target=$('#grid .presentation-selected')||libraryFocusTarget(controllerGameId||presentationId);
  if(target&&target!==$('#search')&&target!==$('#ulm-search'))target.focus({preventScroll:true})
 };
 expand.onclick=()=>{finish();showAllSearchMatches()};
 // A tap chooses the result. Launch remains an explicit action in the full view.
 function choose(game,action='activate'){
  if(!header||layout!==presentation||!filtered.some(g=>g.id===game.id))return;
  finish();
  if(presentation==='dashboard'&&boxer.home)boxerView(false);
  if(presentation==='tacoma'&&tacomaDirectory())tacomaOpenCategory('');
  if(presentation==='taipei'&&!taipeiShelf)taipeiOpen('all');
  if(presentation==='portland'&&!portlandShelf)portlandOpen(null);
  if(presentation==='ithaca'&&ithacaLevel!=='games')ithacaOpen('all');
  if(presentation==='ulm'&&ulmLevel==='categories')ulmOpen('all');
  if(presentation==='seattle'&&!rain.shelf().some(g=>g.id===game.id))rain.library(0);
  if(presentation==='vienna'||presentation==='prague'){
   const vertical=presentation==='prague',current=vertical?pragueCurrent():viennaCurrent();
   if(!current?.items.some(g=>g.id===game.id)){
    const target=(vertical?pragueColumns:viennaShelves).find(s=>s.items.some(g=>g.id===game.id));
    if(target)(vertical?pragueOpen:viennaOpen)(target.key,true)
   }
  }
  librarySelectGame(game);queueCarouselSave();
  // The keyboard shelf may be ordered by recency, unlike the underlying layout.
  if(action==='edit')editGame(game);
  else if(action==='options')sendaiOptionsPanel('game',game);
  else if(action==='favorite')toggleFavorite(game.id)
 }
 function tile(g,i){
  const button=el('button','ks-tile'),image=new Image();
  button.type='button';button.setAttribute('aria-label',g.title);button.title=g.title;
  button.setAttribute('aria-setsize',rows.length);button.setAttribute('aria-posinset',i+1);
  const cover=el('span','ks-cover');image.alt='';image.draggable=false;
  if(g.image){image.onerror=()=>cover.replaceChildren(el('span','ks-fallback',g.title));image.src=g.image;cover.append(image)}
  else cover.append(el('span','ks-fallback',g.title));
  button.append(cover,el('span','ks-name',g.title));button.onclick=()=>choose(g);
  return button
 }
 function paint(){
  frame=0;
  if(!header||!rows.length)return;
  const height=strip.clientHeight;
  const width=Math.floor((height-30)*2/3);
  if(width<=0)return;
  const pitch=width+14;
  const from=Math.max(0,Math.floor(strip.scrollLeft/pitch)-5);
  const to=Math.min(rows.length,Math.ceil((strip.scrollLeft+strip.clientWidth)/pitch)+5);
  if(from===start&&to===end&&track.style.getPropertyValue('--ks-width')===width+'px')return;
  track.style.setProperty('--ks-width',width+'px');
  track.style.width=(pitch*rows.length-14)+'px';
  const existing=new Map([...track.children].map(b=>[Number(b.dataset.pos),b]));
  for(const [i,b] of existing)if(i<from||i>=to)b.remove();
  for(let i=from;i<to;i++){
   const b=existing.get(i)||tile(rows[i],i);
   b.id='ks-result-'+i;b.classList.toggle('ks-picked',i===cursor);
   b.dataset.pos=i;b.style.left=i*pitch+'px';
   if(!b.parentElement)track.append(b)
  }
  start=from;end=to
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 strip.addEventListener('scroll',schedule,{passive:true});
 new ResizeObserver(schedule).observe(strip);
 panel.addEventListener('mousedown',e=>e.preventDefault());
 function sync(){
  const input=document.activeElement;
  if(!document.body.classList.contains('input-compact')||!input?.matches('#search,#ulm-search')||topDialog()){
   close();syncAll(null);return
  }
  if(field!==input||layout!==presentation){
   close();field=input;layout=presentation;header=input.closest('header');
   header.append(panel);header.classList.add('ks-open');document.body.classList.add('ks-active')
  }
  syncAll(input);
  const label=input.getAttribute('aria-label')||input.placeholder;
  if(source===filtered&&term===query&&scope===label)return paint();
  highlight(-1);scope=label;term=query;source=filtered;
  const typed=!!term.trim();
  const pool=presentation==='copenhagen'?libraryShelf():filtered;
  const recent=typed?[]:pool.filter(g=>g.lastPlayed>0).sort((a,b)=>b.lastPlayed-a.lastPlayed).slice(0,12);
  rows=typed?pool:recent.length?recent:pool.slice(0,12);
  summary.firstChild.textContent=typed?'Search results':recent.length?'Recently played':'Games';
  count.textContent=typed?rows.length.toLocaleString()+(rows.length===1?' match':' matches'):'';
  empty.hidden=!!rows.length;strip.hidden=!rows.length;
  if(!rows.length){
   const elsewhere=typed&&searchSummary?.all>0;
   empty.firstChild.textContent=elsewhere?'No matches here':typed?'No matching games':'No games in this view';
   expand.hidden=!elsewhere;
   if(elsewhere)expand.textContent=allMatchesLabel(searchSummary.all)
  }
  start=-1;strip.scrollLeft=0;track.replaceChildren();paint()
 }
 panel.addEventListener('pointerdown',()=>highlight(-1));
 document.addEventListener('pointerdown',e=>{if(field&&e.target===field)highlight(-1)},true);
 return {sync,close,navigate,picked};
})();
