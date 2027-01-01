// Paged shelves keep their controller selection until the moving page settles.
// Only the pages touching the viewport need to be in the document.
function shelfSlide(grid,layout,step,items,start){
 const shelves=[...grid.querySelectorAll('.'+layout+'-shelf')];
 const sample=grid.querySelector('.game');
 if(!sample||!shelves.length||items.length<=step)return;
 const cols=step/shelves.length,pitch=grid.clientWidth,page=Math.floor(start/step);
 const bounds=shelves.map(s=>({left:s.offsetLeft,top:s.offsetTop,width:s.offsetWidth,height:s.offsetHeight}));
 const pages=new Map([[0,shelves]]);
 function add(n){
  if(pages.has(n))return;
  const offset=(page+n)*step;
  const neighbors=shelves.map((s,r)=>{
   const row=s.cloneNode(false),b=bounds[r];
   row.inert=true;
   Object.assign(row.style,{position:'absolute',left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
   if(layout==='flagstaff')flagstaff.draw(row,items,offset);
   else items.slice(offset+r*cols,offset+(r+1)*cols).forEach((game,i)=>{
    const tile=sample.cloneNode(true);
    tile.classList.remove('presentation-selected','controller-selected');
    tile.dataset.id=game.id;tile.setAttribute('aria-current','false');
    syncGameCard(tile,game);
    if(layout==='bend')tile.querySelector('.bend-label').textContent=String(offset+r*cols+i+1).padStart(3,'0');
    if(layout==='florence')tile.querySelector('.gallery-title').textContent=(showFavoriteStatus(game)?'★ ':'')+game.title;
    if(layout==='rochester'){
     tile.querySelector('.rx-index').textContent=String(offset+r*cols+i+1).padStart(2,'0');
     tile.dataset.lighttableFavorite=String(!!game.favorite);
     tile.querySelector('.lighttable-title').textContent=game.title
    }
    row.append(tile)
   });
   grid.append(row);return row
  });
  pages.set(n,neighbors)
 }
 return {min:-page,max:Math.ceil(items.length/step)-1-page,pitch,reduced:durangoMotion.matches,
  valid:()=>shelves[0].isConnected,
  draw(value){
   add(Math.floor(value));add(Math.ceil(value));
   for(const [n,rows] of pages){
    if(n&&Math.abs(n-value)>1){rows.forEach(r=>r.remove());pages.delete(n);continue}
    for(const row of rows)row.style.translate=(n-value)*pitch+'px 0'
   }
  },
  finish(n){
   for(const [k,rows] of pages)for(const row of rows)if(k)row.remove();else row.style.translate='';
   if(n)librarySelectGame(items[Math.min(items.length-1,start+n*step)])
  }
 }
}
// Fixed-window game lists can't delegate flicks to an overflow scroller.
const stopTouchBrowse=(()=>{
 const grid=$('#grid'),vertical=new Set(['bath','milan','bellevue','brussels','manhattan','paloalto','sedona','ithaca','sendai']);
 let drag,sliding,frame=0,blockClick=false;
 function stop(){
  cancelAnimationFrame(frame);frame=0;drag=null;
  // An unchanged class write still notifies the artwork preview observer.
  if(grid.classList.contains('touch-browsing'))grid.classList.remove('touch-browsing');
  if(!sliding)return false;
  const g=sliding;sliding=null;
  g.slide.finish(valid(g)&&g.slide.valid()?Math.round(g.value||0):0);
  return true
 }
 function valid(g){
  return g.layout===presentation&&g.items===filtered&&!topDialog()&&!document.hidden;
 }
 function draw(g,v){
  const slide=g.slide;
  g.value=Math.max(slide.min,Math.min(slide.max,v));
  slide.draw(g.value)
 }
 function settle(g,stamp){
  const {slide}=g,from=g.value;
  const speed=stamp-g.time<95?g.speed:0;
  const travel=slide.reduced?0:Math.max(-4,Math.min(4,speed*155/slide.pitch));
  let target=Math.round(from+travel);
  if(!target&&Math.abs(from)>.14&&Math.sign(speed||from)===Math.sign(from))target=Math.sign(from);
  target=Math.max(slide.min,Math.min(slide.max,target));
  if(slide.reduced||Math.abs(target-from)<.005){draw(g,target);return stop()}
  const start=performance.now(),duration=Math.min(420,145+Math.abs(target-from)*84);
  function tick(t){
   if(!valid(g)||!slide.valid())return stop();
   const p=Math.min(1,Math.max(0,(t-start)/duration));
   draw(g,target+(from-target)*(1-p)**3);
   if(p===1)return stop();
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 function paint(g){
  if(g.slide)return draw(g,g.distance/g.slide.pitch);
  const offset=Math.round(g.distance/g.pitch);
  const index=Math.max(0,Math.min(g.items.length-1,g.start+offset*g.step));
  if(index===g.index)return;
  noteBrowseMotion(true);
  g.index=index;
  librarySelectGame(g.items[index]);
 }
 function coast(g){
  const begin=performance.now(),from=g.distance;
  const travel=Math.sign(g.speed)*Math.min(Math.abs(g.speed)*165,g.pitch*(g.step>1?4:22));
  function tick(now){
   if(!valid(g))return stop();
   const t=Math.min(1,Math.max(0,(now-begin)/510));
   g.distance=from+travel*(1-(1-t)**3);
   paint(g);
   if(t<1&&g.index!==(travel>0?g.items.length-1:0))frame=requestAnimationFrame(tick);
   else stop();
  }
  frame=requestAnimationFrame(tick);
 }
 document.addEventListener('pointerdown',e=>{
  blockClick=!!frame&&grid.contains(e.target);
  const braking=stop();
  if(braking&&grid.contains(e.target)){
   blockClick=true;
   if(presentation==='seattle')rain.stopDrag(e.pointerId)
  }
  if(!e.isPrimary||e.button!==0||topDialog())return;
  const step=({flagstaff:6,bend:bendColumns*bendRows,florence:florenceColumns*florenceRows,rochester:rochesterColumns*rochesterRows})[presentation];
  const rc=presentation==='seattle'&&e.target.closest('.rc-catalog,.rc-scroll');
  const x=!!step||presentation==='tokyo';
  if(!rc&&!x&&!vertical.has(presentation))return;
  if(!rc&&!e.target.closest(presentation==='sendai'?'#main':'#grid')||e.target.closest('.tk-deck, input,select'))return;
  const items=rc?filtered:libraryShelf();
  if(!rc&&items.length<2)return;
  // A mouse or pen normally focuses the row beneath the pointer before the
  // swipe direction is known. Let clicks select, and keep the original row for pages.
  if(isShowcase()&&e.pointerType!=='touch'&&e.target.closest('.showcase-row'))e.preventDefault();
  const start=Math.max(0,items.findIndex(g=>g.id===librarySelectedId()));
  const pitch=step?Math.min(240,grid.clientWidth*.3):x?Math.max(50,innerWidth*.075):
   Math.max(28,Math.min(80,grid.querySelector('.game')?.offsetHeight||50));
  drag={rc,paged:!!step,sx:e.clientX,sy:e.clientY,id:e.pointerId,layout:presentation,items,start,index:start,x,step:step||1,pitch,
   origin:x?e.clientX:e.clientY,cross:x?e.clientY:e.clientX,time:e.timeStamp,speed:0,distance:0};
 },true);
 function move(e){
  const g=drag;
  if(!g||g.id!==e.pointerId)return;
  if(!valid(g))return stop();
  if((g.rc||(g.layout==='milan'||g.layout==='bellevue'))&&!g.active){
   g.x=Math.abs(e.clientX-g.sx)>Math.abs(e.clientY-g.sy);
   g.origin=g.x?g.sx:g.sy;g.cross=g.x?g.sy:g.sx
  }
  const d=g.origin-(g.x?e.clientX:e.clientY);
  if(!g.active){
   if(Math.abs(d)<10)return;
   if(Math.abs(d)<Math.abs(g.cross-(g.x?e.clientY:e.clientX)))return stop();
   if((g.layout==='milan'||g.layout==='bellevue')&&g.x)g.showcasePage=true;
   if(g.rc||g.paged){
    g.slide=g.rc?rain.gridSlide(g.x):shelfSlide(grid,g.layout,g.step,g.items,g.start);
    if(!g.slide){if(g.rc)rain.stopDrag();blockClick=true;return stop()}
    sliding=g
   }
   g.active=blockClick=true;
   grid.classList.add('touch-browsing');
   if(e.type==='pointermove')grid.setPointerCapture(e.pointerId);
  }
  const dt=e.timeStamp-g.time;
  if(d!==g.distance&&dt>0){
   const velocity=(d-g.distance)/dt;
   g.speed=dt>95||!g.speed?velocity:g.speed*.4+velocity*.6;
   g.time=e.timeStamp;
  }
  g.distance=d;
  if(g.showcasePage)return;
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(valid(g))paint(g);else stop()});
 }
 document.addEventListener('pointermove',move,true);
 document.addEventListener('pointerup',e=>{
  move(e);
  const g=drag;
  if(!g?.active||g.id!==e.pointerId)return stop();
  drag=null;cancelAnimationFrame(frame);
  if(g.showcasePage){if(valid(g)&&Math.abs(g.distance)>Math.min(55,grid.clientWidth*.12))showcasePager.turn(Math.floor(g.start/8)+Math.sign(g.distance));return stop()}
  if(g.slide){paint(g);return settle(g,e.timeStamp)}
  if(Math.abs(g.distance)>=30&&Math.abs(g.distance)<g.pitch/2)g.distance=Math.sign(g.distance)*g.pitch*.51;
  paint(g);
  if(e.timeStamp-g.time>90||Math.abs(g.speed)<.18||durangoMotion.matches)return stop();
  coast(g);
 },true);
 document.addEventListener('click',e=>{
  if(blockClick&&e.detail){blockClick=false;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 for(const name of ['pointercancel','keydown','wheel','visibilitychange'])document.addEventListener(name,stop,true);
 window.addEventListener('resize',stop);
 return stop;
})();
