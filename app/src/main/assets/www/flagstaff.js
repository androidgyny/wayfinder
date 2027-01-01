// Flagstaff · Stargazer. Keep only the current chart and its swipe neighbors mounted.
const flagstaff=(()=>{
 const step=6;
 let sky='dusk',pageKey='',comet=null,captionMotion=null;
 const byId=id=>document.getElementById('fs-'+id);
 const index=()=>Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 function setSky(value){
  sky=['midnight','aurora'].includes(value)?value:'dusk';
  document.body.dataset.fsSky=sky;
  if(byId('sky'))byId('sky').value=sky;
 }
 // Each six-star plate is a small graph. Its two rows always follow reading order.
function chart(count,key){
 const figures=[
  [[37,22,34,62,72,55],'01 12 25 54 43 13'],
  [[25,38,22,57,68,58],'01 14 42 25 03'],
  [[38,23,34,65,56,72],'01 12 03 34 45 24'],
  [[25,38,27,72,57,69],'03 31 12 24 45'],
  [[36,27,40,60,73,64],'01 12 13 34 42 25'],
  [[27,42,25,68,60,72],'01 12 24 43 15'],
  [[39,26,37,69,57,70],'01 12 04 42 43 45']
 ];
 let hash=0;for(const c of key)hash=(Math.imul(31,hash)+c.charCodeAt(0))>>>0;
 const [ys,edges]=figures[hash%figures.length];
 const top=count<=3?count:Math.ceil(count/2);
 const points=ys.slice(0,count).map((y,i)=>{
  const above=i<top,n=above?top:count-top,k=above?i:i-top;
  const x=n===1?50:n===2?25+50*k:[17,50,83][k];
  const level=count<=3?(count===1?50:y+18):above?Math.min(37,Math.max(29,y)):Math.min(i===top?64:73,Math.max(63,ys[3+k]));
  return {x:x+(n===3&&k===1?(hash%7)-3:0),y:level,above}
 });
 const links=['','','01','01 12','01 13 32 20','01 12 24 43 13',edges][count];
 return {points,links:links?links.split(' '):[]}
}
 function draw(host,items,offset){
  const group=items.slice(offset,offset+step);
  const {points,links}=chart(group.length,sectionLabel()+'|'+offset/step);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.classList.add('fs-lines');svg.setAttribute('aria-hidden','true');
  for(const [a,b] of links){
   const line=document.createElementNS(ns,'line');
   for(const k of ['x','y']){
    line.setAttribute(k+'1',points[a][k]+'%');
    line.setAttribute(k+'2',points[b][k]+'%')
   }
   svg.append(line)
  }
  host.append(svg);
  group.forEach((game,i)=>{
   const p=points[i],button=el('button','game fs-star'),sight=el('span','fs-sight');
   button.dataset.id=game.id;button.title=game.title;
   button.classList.toggle('fs-lower',!p.above);
   button.classList.toggle('fs-favorite',showFavoriteStatus(game));
   button.style.left=p.x+'%';button.style.top=p.y+'%';
   sight.append(el('span','fs-dot'));
   button.append(sight,el('span','fs-caption',game.title));
   // Some WebViews omit the compatibility click on the first tap after a flick.
   // Only accept a stationary release, never a settling swipe or context-menu hold.
   let tap;
   button.onpointerdown=e=>{tap=e.isPrimary&&e.pointerType==='touch'?e:null};
   button.onpointercancel=()=>{tap=null};
   button.onpointermove=e=>{if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>9)tap=null};
   button.onpointerup=e=>{
    const start=tap;tap=null;
    if(start&&start.pointerId===e.pointerId&&e.timeStamp-start.timeStamp<460&&!topDialog()&&
     Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<10)select(offset+i)
   };
   button.onclick=()=>{if(!topDialog()&&presentationId!==game.id)select(offset+i)};
   button.oncontextmenu=e=>{e.preventDefault();select(offset+i);openGame(game.id,button)};
   host.append(button)
  })
 }
 function focus(){
  const target=$('#grid .presentation-selected')||$('#grid .show-all-matches')||byId('category');
  controllerFocus(focusableControl(target)?target:$('#search'),true)
 }
 function select(i){
  if(!filtered.length)return;
  presentationId=filtered[Math.max(0,Math.min(i,filtered.length-1))].id;
  controllerGameId=presentationId;
  render();focus();queueCarouselSave()
 }
 function readCategory(){
  captionMotion?.cancel();captionMotion=null;
  const clip=byId('category'),label=clip.firstElementChild;
  if(presentation!=='flagstaff'||durangoMotion.matches||document.hidden||topDialog()||!clip.clientWidth)return;
  const travel=label.offsetWidth-clip.clientWidth+parseFloat(getComputedStyle(clip).paddingLeft)*2;
  if(travel>1){
   const end='translateX(-'+travel+'px)';
   captionMotion=label.animate([{transform:'translateX(0)'},{transform:end,offset:.7},{transform:end,offset:.94},{transform:'translateX(0)'}],{delay:1250,duration:Math.max(3300,travel*40)})
  }
 }
 function render(){
  const grid=$('#grid'),i=index(),g=filtered[i],start=i-i%step;
  cancelWish();
  const label=sectionLabel().replace(/^★ /,''),category=byId('category');
  if(category.title!==label){
   category.setAttribute('aria-label','Choose category · '+label);
   category.title=label;category.firstElementChild.textContent=label;
   requestAnimationFrame(readCategory)
  }
  presentationId=g?.id??null;
  const key=JSON.stringify([label,start,filtered.slice(start,start+step).map(item=>[item.id,item.title,showFavoriteStatus(item)])]);
  if(!g||key!==pageKey||!grid.querySelector('.flagstaff-shelf')){
   pageKey=key;grid.replaceChildren();
   if(g){
    const host=el('div','flagstaff-shelf');draw(host,filtered,start);grid.append(host)
   }else if(!query)grid.append(el('p','fs-empty',!games.length?'Add a game to light up the sky.':favoritesOnly?'No favorites yet.':'No games in this category.'))
  }
  for(const button of grid.querySelectorAll('.fs-star')){
   const on=button.dataset.id===String(presentationId);
   button.classList.toggle('presentation-selected',on);
   if(!on)button.classList.remove('controller-selected');
   button.tabIndex=on?0:-1;button.setAttribute('aria-current',String(on));
   button.setAttribute('aria-label',button.title+(button.classList.contains('fs-favorite')?' · Favorite':''))
  }
  $('#empty').hidden=$('#load').hidden=true;
  byId('art').hidden=byId('chart').hidden=!g;
  byId('activate').disabled=byId('edit').disabled=!g;
  const img=byId('cover');
  if(!g){img.removeAttribute('src');clearIllustrations();return}
  if(!gameImageMatches(img,g))loadGameCover(img,g);
  prepareIllustrations(filtered,i,step);
  img.alt=g.title+' cover';byId('play').setAttribute('aria-label','Play '+g.title);
  setLabelText(byId('title').firstElementChild,g.title);
  setLabelText(byId('position'),(i+1).toLocaleString()+' / '+filtered.length.toLocaleString()+(showFavoriteStatus(g)?'  ★':''));
  setLabelText(byId('page'),'Chart '+(1+start/step)+' / '+Math.ceil(filtered.length/step));
  byId('prev').disabled=!start;byId('next').disabled=start+step>=filtered.length;
  byId('wish').disabled=filtered.length<2
 }
 function cancelWish(){if(comet){comet.getAnimations().forEach(a=>a.cancel());comet.remove();comet=null}}
 function wishArc(){
 if(durangoMotion.matches||document.hidden||topDialog())return;
 const target=$('#grid .presentation-selected .fs-sight');
 if(!target)return;
 const rect=target.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
 const sx=innerWidth*.141,sy=innerHeight*.66;
 const dx=x-sx,dy=y-sy,height=Math.min(innerHeight*.24,Math.min(sy,y)-innerHeight*.1);
 comet=el('span','fs-comet fs-part');
 $('#main').append(comet);
 const frames=[];
 for(let i=0;i<=32;i++){
  const t=i/32,angle=Math.atan2(dy-4*height*(1-2*t),dx);
  frames.push({transform:'translate('+(sx+t*dx)+'px,'+(sy+t*dy-4*height*t*(1-t))+'px) rotate('+angle+'rad) scale('+Math.min(1,t*6,(1-t)*9)+')'})
 }
 const motion=comet.animate(frames,{duration:630,easing:'cubic-bezier(.15,.4,.5,1)'});
 motion.onfinish=()=>{if(motion.effect.target===comet)cancelWish()}
}
 function wish(){
  if(filtered.length<2)return;
  const pick=Math.floor(Math.random()*(filtered.length-1));
  select(pick+(pick>=index()?1:0));wishArc();effect('page')
 }
 function turn(d){
  const i=index(),page=Math.floor(i/step)+d;
  if(page>=0&&page*step<filtered.length)select(i+d*step)
 }
 function change(d){
  const count=sections().length;
  libraryOpenSection((sectionIndex()+d+count)%count)
 }
 function back(){
  if(librarySearchFocused()||query){
   native?.hideKeyboard?.();$('#search').blur();
   if(query){query=$('#search').value='';update();persist()}
   focus();return true
  }
  if(document.activeElement?.closest('#fs-chart,#fs-cats')&&filtered.length){focus();return true}
  sendaiOverview();return true
 }
 function controllerAction(action){
  const active=document.activeElement;
  if(action==='back')return back();
  if(active?.matches('input,textarea,select'))return false;
  if(action==='genreNext'||action==='genrePrev'){
   const category=active===byId('category');
   change(action==='genreNext'?1:-1);
   if(category)controllerFocus(byId('category'),true);return true
  }
  if(action==='pageDown'||action==='pageUp'){turn(action==='pageDown'?1:-1);return true}
  if(active?.matches('button')&&!active.closest('#grid .game')&&action==='activate'){active.click();return true}
  if(active===byId('category')){
   if(action==='left'||action==='right'){change(action==='right'?1:-1);controllerFocus(byId('category'),true);return true}
   if(action==='down'){focus();return true}
   if(action==='up')return openControllerHeader()
  }
  if(active===byId('wish')&&action==='up'){focus();return true}
  const i=index(),g=filtered[i],slot=i%step,count=Math.min(step,filtered.length-i+slot);
  const cols=count<=3?count:Math.ceil(count/2);
  if(action==='up'){
   if(slot>=cols)select(i-cols);
   else controllerFocus(focusableControl(byId('category'))?byId('category'):$('#search'),true);
   return true
  }
  if(action==='down'){
   if(slot<cols&&count>cols)select(Math.min(i+cols,i-slot+count-1));
   else if(filtered.length>1)controllerFocus(byId('wish'),true);
   return true
  }
  if(action==='left'||action==='right'){select(i+(action==='right'?1:-1));return true}
  if(g&&['activate','edit','favorite'].includes(action)){
   if(action==='activate')play(g.id,byId('play'));
   else if(action==='edit')editGame(g);
   else{toggleFavorite(g.id);focus()}
   return true
  }
  return false
 }
 function leave(){cancelWish();captionMotion?.cancel();byId('category').title='';byId('cover').removeAttribute('src');pageKey=''}
 function init(){
  const main=$('#main');
  function part(tag,id,label){
   const node=el(tag,'fs-part');node.id='fs-'+id;
   if(label)node.setAttribute('aria-label',label);
   main.append(node);return node
  }
  function control(parent,id,text,label,click){
   const b=el('button','',text);b.id='fs-'+id;b.setAttribute('aria-label',label);
   b.onclick=click;parent.append(b);return b
  }
  const horizon=part('img','horizon');horizon.src='flagstaff.svg';horizon.alt='';main.prepend(horizon);
  const cats=part('nav','cats','Categories');$('.search').before(cats);
  control(cats,'previous-category','‹','Previous category',()=>change(-1));
  control(cats,'category','','Choose category',()=>sendaiOverview()).append(el('span'));
  control(cats,'next-category','›','Next category',()=>change(1));
  const art=part('section','art','Selected game'),img=el('img');img.id='fs-cover';
  const cover=control(art,'play','','Play',()=>{if(presentationId)play(presentationId,cover)});
  cover.append(img);
  cover.oncontextmenu=e=>{e.preventDefault();if(presentationId)openGame(presentationId,cover)};
  const title=el('div'),position=el('span');title.id='fs-title';title.append(el('span'));position.id='fs-position';art.append(title,position);
  const nav=part('nav','chart','Charts');
  control(nav,'prev','‹','Previous chart',()=>turn(-1));
  const number=el('span');number.id='fs-page';nav.append(number);
  control(nav,'next','›','Next chart',()=>turn(1));
  const random=control(nav,'wish','','Wish · Select a random game in this category',wish);
  random.innerHTML='<svg viewBox="0 0 32 24" aria-hidden="true"><path d="m9 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="m13 9 13-7M17 12l14-4m-14 7 10 1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Wish';
  const footer=part('nav','foot','Game controls');
  for(const [key,label,action] of [['A','Play','activate'],['B','Categories','categories'],['X','Edit','edit'],['Y','Search','search']]){
   const b=control(footer,action,label,label,()=>{if(action==='categories')sendaiOverview();else if(action==='activate')cover.click();else controller(action)});
   b.prepend(el('b','',key))
  }
  footer.append(el('span','','LB / RB　Categories　　 LT / RT　Chart'));
  const row=el('div','settings-row'),label=el('label','','Observatory sky'),input=el('select');
  row.id='fs-options';row.hidden=true;label.htmlFor=input.id='fs-sky';
  for(const value of ['dusk','midnight','aurora'])input.add(new Option(value[0].toUpperCase()+value.slice(1),value));
  input.onchange=()=>{setSky(input.value);updateAppearancePreview();layoutPreview();persist()};
  row.append(label,input);$('#brussels-options').after(row);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelWish()})
 }
 return {init,render,focus,select,controller:controllerAction,draw,leave,back,setSky,get sky(){return sky}}
})();
