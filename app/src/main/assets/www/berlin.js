// Keep only visible rows plus a small buffer; native scrolling supplies touch inertia.
let berlinItems=null,berlinColumns=1,berlinPitch=1,berlinInset=12,berlinRowGap=12,berlinFrame=0,berlinTimer=0,berlinFocus=false;
function berlinIndex(){return Math.max(0,filtered.findIndex(g=>g.id===presentationId))}
function berlinHeader(){
 const index=berlinIndex(),current=filtered[index];presentationId=current?.id||null;
 const info=$('#presentation-info'),n=filtered.length;
 info.style.setProperty('--wall-position',(n?(index+1)*100/n:0)+'%');
 $('#presentation-position').dataset.wallOrder=$('#sort').selectedOptions[0]?.textContent||'';
 const options=sections(),i=sectionIndex();setLabelText($('#category-current'),sectionLabel());setLabelText($('#category-before'),options[(i-1+options.length)%options.length].label);setLabelText($('#category-after'),options[(i+1)%options.length].label);
 setLabelText($('#presentation-title'),current?.title||(favoritesOnly?'No favorites yet':'No games found'));
 setLabelText($('#presentation-position'),current?`${(index+1).toLocaleString()} / ${n.toLocaleString()} · ${current.genre}`:(favoritesOnly?'Add a favorite from a game’s menu or with Select.':'Try another category or search.'));
 setFavoriteButton($('#presentation-favorite'),current);$('#presentation-play').disabled=!current;$('#presentation-edit').disabled=!current;
}
let berlinWindow=null;
function paintBerlin(offset,viewport){
 if(presentation!=='berlin')return;
 const grid=$('#grid'),y=offset??grid.scrollTop,h=viewport??grid.clientHeight,rows=Math.ceil(filtered.length/berlinColumns),first=Math.max(0,Math.floor(y/berlinPitch)-2),last=Math.min(rows,Math.ceil((y+h-2*berlinInset+berlinRowGap)/berlinPitch)+2);
 // Scrolling within a row changes neither the window nor the selected tile.
 const state=[filtered,first,last,berlinColumns,berlinPitch,presentationId,grid.firstElementChild];
 if(berlinWindow&&state.every((value,i)=>berlinWindow[i]===value))return;
 const gap=berlinRowGap;
 const existing=new Map([...grid.querySelectorAll('.game')].map(b=>[b.dataset.id,b])),keep=new Set(),ordered=[];
 let top=grid.querySelector('.berlin-top'),bottom=grid.querySelector('.berlin-bottom');
 if(!top){top=el('div','berlin-spacer berlin-top');top.setAttribute('aria-hidden','true');grid.prepend(top)}
 if(!bottom){bottom=el('div','berlin-spacer berlin-bottom');bottom.setAttribute('aria-hidden','true');grid.append(bottom)}
 top.hidden=first===0;top.style.height=Math.max(0,first*berlinPitch-gap)+'px';bottom.hidden=last===rows;bottom.style.height=Math.max(0,(rows-last)*berlinPitch-gap)+'px';
 for(let i=first*berlinColumns;i<Math.min(filtered.length,last*berlinColumns);i++){
  const g=filtered[i],b=existing.get(g.id)||card(g);keep.add(b);ordered.push(b);if(!existing.has(g.id))b.dataset.berlin='true';b.classList.toggle('presentation-selected',g.id===presentationId);const tab=g.id===presentationId?0:-1;if(b.tabIndex!==tab)b.tabIndex=tab;
  if(!existing.has(g.id))grid.insertBefore(b,bottom);
 }
 for(const b of existing.values())if(!keep.has(b)){if(b.contains(document.activeElement))berlinFocus=true;b.remove()}
 // Newly revealed rows may precede reused ones. Reorder only when necessary.
 let cursor=top.nextElementSibling;for(const b of ordered){if(b!==cursor)grid.insertBefore(b,cursor);cursor=b.nextElementSibling;}
 state[6]=top;berlinWindow=state;
 queueCoverGlow();
}
function renderBerlin(){
 const grid=$('#grid'),style=getComputedStyle(grid),gap=parseFloat(style.columnGap)||8,padding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight),width=grid.clientWidth-padding;
 if(width<=0||grid.clientHeight<=0)return;
 // A complete portrait must fit vertically even on shallow phone displays.
 const viewport=grid.clientHeight,availableHeight=Math.max(40,viewport-24);
 let columns=Math.max(2,Math.round((width+gap)/(berlinCoverSize+gap)),Math.ceil((width+gap)/(availableHeight/1.5+gap)));
 const heightFor=n=>((width+gap)/n-gap)*1.5;
 // If the density is close to fitting another row, keep both edges
 // of the selection frame visible. Retain free sizing for larger covers.
 let height=heightFor(columns);
 const rows=Math.ceil((availableHeight+gap)/(height+gap));
 const fit=(availableHeight+gap)/rows-gap;
 if(rows>=2&&fit>=berlinCoverSize*1.18){
  columns=Math.max(2,Math.round((width+gap)/(fit/1.5+gap)));
  height=Math.min(fit,heightFor(columns))
 }
 const full=Math.max(1,Math.floor((availableHeight+gap+.1)/(height+gap)));
 const slack=availableHeight-full*height-(full-1)*gap;
 // Use a small remainder for balanced gutters, rather than a sliver
 // of the next row. Larger remainders advertise continuous scrolling.
 const extra=slack>=0&&slack<=36?Math.ceil((slack+3)/(full+1)):0;
 const rowGap=gap+extra;
 const inset=extra?12+(slack-extra*(full-1))/2:12;
 const changed=Math.abs(berlinInset-inset)>.5||berlinItems!==filtered||berlinColumns!==columns||Math.abs(berlinPitch-height-rowGap)>.5||!grid.querySelector('[data-berlin]');
 berlinInset=inset;grid.style.setProperty('--wall-inset',inset+'px');
 berlinRowGap=rowGap;grid.style.setProperty('--wall-row-gap',rowGap+'px');
 berlinColumns=columns;berlinPitch=height+rowGap;grid.style.setProperty('--berlin-columns',columns);grid.style.setProperty('--berlin-height',height+'px');
 grid.style.setProperty('--wall-width',height/1.5+'px');
 if(berlinItems!==filtered){berlinItems=filtered;grid.replaceChildren();}
 berlinHeader();
 if(changed){
  // Mount the destination rows directly, including the clamped final page.
  const target=Math.floor(berlinIndex()/columns)*berlinPitch;
  const max=Math.max(0,Math.ceil(filtered.length/columns)*berlinPitch-rowGap+2*inset-viewport);
  paintBerlin(Math.min(target,max),viewport);grid.scrollTop=target;
 }
 else{const top=Math.floor(berlinIndex()/berlinColumns)*berlinPitch;if(top<grid.scrollTop)grid.scrollTop=top;else if(top+height+2*inset>grid.scrollTop+grid.clientHeight+.5)grid.scrollTop=top+height-grid.clientHeight+2*inset;}
 paintBerlin();$('#load').hidden=true;$('#empty').hidden=true;syncSearchFeedback();
}
function berlinMove(action){
 if(!filtered.length)return;
 const grid=$('#grid'),page=berlinColumns*Math.max(1,Math.floor((grid.clientHeight-2*berlinInset+berlinRowGap+.5)/berlinPitch));
 let index=berlinIndex();const row=Math.floor(index/berlinColumns),first=Math.floor(grid.scrollTop/berlinPitch),last=Math.ceil((grid.scrollTop+grid.clientHeight)/berlinPitch)-1;
 if(row<first||row>last)index=first*berlinColumns;
 const delta={left:-1,right:1,up:-berlinColumns,down:berlinColumns,pageUp:-page,pageDown:page}[action]||0;
 index=Math.max(0,Math.min(filtered.length-1,index+delta));
 const id=filtered[index].id,target=[...grid.querySelectorAll('.game')].find(b=>b.dataset.id===id),top=Math.floor(index/berlinColumns)*berlinPitch;
 presentationId=id;
 // Within the visible rows, only the old and new selection need updating.
 if(target&&top>=grid.scrollTop&&top+berlinPitch+2*berlinInset-berlinRowGap<=grid.scrollTop+grid.clientHeight+.5){
  const previous=grid.querySelector('.presentation-selected');if(previous!==target){if(previous){previous.classList.remove('presentation-selected');previous.tabIndex=-1}target.classList.add('presentation-selected');target.tabIndex=0;}
  if(berlinWindow)berlinWindow[5]=id;
  berlinHeader();queueCoverGlow();
 }else renderBerlin();
 controllerFocus($('#grid .presentation-selected'));queueCarouselSave();
}
function initBerlin(){
 const grid=$('#grid');let observedWidth=0,observedHeight=0,pinch=null,suppressClickUntil=0;
 const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 grid.addEventListener('touchstart',e=>{
  if(presentation!=='berlin'||e.touches.length!==2)return;
  e.preventDefault();clearTimeout(berlinTimer);pinch={distance:Math.max(1,distance(e.touches)),size:berlinCoverSize};
 },{passive:false});
 grid.addEventListener('touchmove',e=>{
  if(!pinch||presentation!=='berlin')return;e.preventDefault();
  if(e.touches.length===2)setBerlinCoverSize(pinch.size*distance(e.touches)/pinch.distance,false);
 },{passive:false});
 const endPinch=e=>{if(!pinch)return;e.preventDefault();suppressClickUntil=performance.now()+500;if(!e.touches.length){pinch=null;persist()}};
 grid.addEventListener('touchend',endPinch,{passive:false});grid.addEventListener('touchcancel',endPinch,{passive:false});
 grid.addEventListener('click',e=>{if(e.detail!==0&&(pinch||performance.now()<suppressClickUntil)){e.preventDefault();e.stopImmediatePropagation()}},true);
 new ResizeObserver(()=>{if(presentation!=='berlin'||!grid.clientWidth||!grid.clientHeight)return;if(grid.clientWidth!==observedWidth||grid.clientHeight!==observedHeight){observedWidth=grid.clientWidth;observedHeight=grid.clientHeight;renderBerlin();}}).observe(grid);
 grid.addEventListener('scroll',()=>{
  if(presentation!=='berlin')return;if(!berlinFrame)berlinFrame=requestAnimationFrame(()=>{berlinFrame=0;paintBerlin()});
  clearTimeout(berlinTimer);berlinTimer=setTimeout(()=>{if(presentation!=='berlin'||pinch)return;const row=Math.floor(berlinIndex()/berlinColumns),first=Math.floor(grid.scrollTop/berlinPitch),last=Math.ceil((grid.scrollTop+grid.clientHeight)/berlinPitch)-1;
   if(filtered.length&&(row<first||row>last)){presentationId=filtered[Math.min(filtered.length-1,first*berlinColumns)].id;berlinHeader();paintBerlin();}
   if(berlinFocus&&!editingField()&&!document.querySelector('dialog[open]'))$('#grid .presentation-selected')?.focus({preventScroll:true});berlinFocus=false;persist();
  },180);
 },{passive:true});
 window.addEventListener('resize',()=>{if(presentation==='berlin')renderBerlin()});
}
