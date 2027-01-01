// Controls shared by the two handheld layouts. Values live in the usual preset snapshot.
const shelfFields={
 taipei:{
  immersive:['Immersive header',{on:'On',off:'Off'}],
  motion:['Scene motion',{on:'Subtle',off:'Off'}],
  continuity:['Grid header art',{on:'Category silhouette',off:'Off'}],
  rows:['Grid layout',{auto:'Use cover size',two:'Two full rows'}],
  captions:['Game titles',{all:'Under covers',selected:'Selected title in footer'}]
 },
 hongkong:{
  mono:['Neighbor artwork',{color:'Color',mono:'Monochrome'}],
  details:['List information',{on:'Show',off:'Hide'}],
  feedback:['Navigation feedback',{on:'Soft ticks',off:'Standard'}]
 }
};
let cognateOptions={};
function readShelfOptions(layout,value){
 const result={};
 for(const [key,[,options]] of Object.entries(shelfFields[layout])){
  const id=layout+'-'+key;
  result[key]=Object.hasOwn(options,value?.[key])?value[key]:Object.keys(options)[0];
  $('#'+id).value=result[key];
 }
 return result;
}
function setCognateOptions(value){
 cognateOptions=readShelfOptions('hongkong',value);
 document.body.dataset.cognateMono=cognateOptions.mono;
 document.body.dataset.cognateDetails=cognateOptions.details;
}
function initShelfUpgrades(){
 for(const [layout,fields] of Object.entries(shelfFields)){
  for(const [key,[title,options]] of Object.entries(fields)){
   const row=el('label','settings-row'),select=el('select');
   select.id=layout+'-'+key;
   if(select.id==='hongkong-feedback')row.hidden=soundScheme!=='standard'||quietTerminal;
   for(const [v,label] of Object.entries(options))select.add(new Option(label,v));
   row.append(el('span','',title),select);
   $('#'+layout+'-options').append(row);
   if(layout==='hongkong')select.onchange=()=>{
    setCognateOptions({...cognateOptions,[key]:select.value});renderHongKong();persist();updateAppearancePreview();
   };
  }
 }
 for(const [key,name] of [['daybreak','Daybreak'],['nightfall','Nightfall']])$('#taipei-palette').add(new Option(name,key));
 $('#taipei-surface').add(new Option('Umber','umber'));$('#taipei-surface').add(new Option('Midnight','navy'));
 const pick=el('button','dawn-pick','Surprise me');
 pick.onclick=dawnSurprise;$('#taipei-bar').insertBefore(pick,$('.taipei-density'));
 const position=el('button');position.id='dawn-position';$('#taipei-hints').prepend(position);shelfIndex(position);
 $('#dawn-two').onclick=()=>setTaipeiOptions({...taipeiOptions,rows:'two'});

}
function dawnRecent(){return presentation==='taipei'&&taipeiShelf&&taipeiCategory==='recent'}
function dawnGames(){
 if(taipeiShelf)return filtered;
 if(taipeiCategory==='recent')return sendaiHistory();
 const label=taipeiLabel();
 return orderGames(games.filter(g=>taipeiCategory==='all'||(taipeiCategory==='favorites'?g.favorite:g.genre===label)),sort);
}
function dawnPosition(i,game){
 const position=$('#dawn-position');
 position.disabled=!game;
 position.textContent=game?(i+1)+' / '+filtered.length.toLocaleString()+(taipeiOptions.captions==='selected'?'   ·   '+game.title:''):'0 / 0';
}
function dawnSceneSource(key){
  const file=taipeiArtFor(key);
  return file==='Recently played'?'taipei/recent.svg':'taipei/scenes/'+encodeURIComponent(file)+'.png';
 }
function dawnHeader(){
 const bar=$('#taipei-bar');
 let drawing=$('#dawn-illustration');
 if(!drawing){drawing=el('img');drawing.id='dawn-illustration';drawing.alt='';bar.prepend(drawing)}
 drawing.src=dawnSceneSource(taipeiCategory);
 $('.dawn-pick').disabled=!filtered.length;
 $('#dawn-position').hidden=!filtered.length;
 syncDawnDensity();
}
function syncDawnDensity(){
 const two=taipeiOptions.rows==='two';
 $('#dawn-two').setAttribute('aria-pressed',String(two));
 for(const b of document.querySelectorAll('.taipei-density [data-size]'))b.setAttribute('aria-pressed',String(!two&&b.dataset.size===size));
}
function dawnSuggest(name){
 for(const [pattern,scene] of [
  [/puzz.*plat|plat.*puzz/,'Puzzle platformers'],[/platform|jump/,'Platformers'],[/racer|racing|driv|kart/,'Racing'],
  [/rhythm|music|dance/,'Rhythm & music'],[/puzz|logic|sudoku/,'Puzzles'],[/deck|card|solitaire/,'Deckbuilders & card games'],
  [/strategy|tactic|chess/,'Strategy & tactics'],[/horror|scary/,'Survival horror'],[/dungeon|rogue/,'Roguelikes & dungeon crawlers'],
  [/rpg|role play/,'RPGs'],[/metroid/,'Metroidvanias'],[/action|adventure/,'Action & adventure'],
  [/sport|football|soccer/,'Sports'],[/arcade/,'Arcade & reflex'],[/shooter|fps/,'First & third person shooters']
 ])if(pattern.test(name))return scene;
 return 'Collections & game libraries';
}
let dawnLastStep=0;
function dawnMotion(){return taipeiOptions.motion==='on'&&!durangoMotion.matches}
function dawnSlide(direction){
 const now=performance.now(),fast=now-dawnLastStep<110;dawnLastStep=now;
 if(!dawnMotion()||fast)return;
 $('.taipei-stage').animate([{translate:direction*3+'vw 0',opacity:.4},{translate:'0 0',opacity:1}],{duration:150,easing:'ease-out'});
}
function dawnEnter(){
 if(dawnMotion()&&taipeiTrack)taipeiTrack.animate([{translate:'0 12px',opacity:.5},{translate:'0 0',opacity:1}],{duration:145,easing:'ease-out'});
}
function dawnStage(stage,art){
 const items=dawnGames(),g=items.find(g=>g.id===taipeiPlaces.get(taipeiKey()))||items[0];
 const names=taipeiNames(),at=names.indexOf(taipeiKey());
 stage.prepend(el('div','dawn-count',items.length.toLocaleString()+(items.length===1?' game':' games')));
 const open=el('button','dawn-open');
 if(g){
  const icon=el('img');icon.src=g.image;icon.alt='';icon.onerror=()=>icon.hidden=true;
  open.append(icon,el('span','','Open at '+g.title),el('b','','→'));
 }else open.textContent=games.length?'Browse empty category':'Add game';
 open.onclick=()=>games.length?taipeiOpen(taipeiCategory):appPicker();
 const actions=el('div','dawn-actions'),pick=el('button','dawn-deal','Surprise me');
 pick.onclick=dawnSurprise;pick.hidden=!g;actions.append(open,pick);
 const rail=el('div','dawn-neighbors');
 for(const d of [-1,1]){
  const key=names[(at+d+names.length)%names.length],label=taipeiLabel(key);
  const b=el('button','',d<0?'LB   '+label:label+'   RB');b.onclick=()=>taipeiStep(d);rail.append(b);
  const img=new Image();img.src=dawnSceneSource(key);
 }
 rail.insertBefore(el('span','',(at+1)+' / '+names.length),rail.lastChild);
 stage.append(actions,rail);
 let drag,blocked=false;
 stage.onpointerdown=e=>{if(e.isPrimary&&e.button===0){drag={x:e.clientX,y:e.clientY,t:e.timeStamp};blocked=false}};
 stage.onpointermove=e=>{
  if(!drag||topDialog())return;
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)<10&&!blocked)return;
  if(!blocked&&Math.abs(e.clientY-drag.y)>Math.abs(dx)){drag=null;return}
  blocked=true;stage.setPointerCapture(e.pointerId);
  if(dawnMotion())stage.style.translate=dx*.34+'px 0';
 };
 stage.onpointercancel=()=>{drag=null;stage.style.translate=''};
 stage.onpointerup=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dt=e.timeStamp-drag.t;
  drag=null;stage.style.translate='';
  if(!blocked||topDialog())return;
  if(Math.abs(dx)>stage.clientWidth*.23||Math.abs(dx)>35&&Math.abs(dx)>dt*.45){effect('page');taipeiStep(dx>0?-1:1)}
  else if(dawnMotion())stage.animate([{translate:dx*.34+'px 0'},{translate:'0 0'}],{duration:140,easing:'ease-out'});
 };
 stage.addEventListener('click',e=>{if(blocked&&e.detail){e.stopImmediatePropagation();e.preventDefault()}},true);
 stage.addEventListener('contextmenu',e=>{if(blocked){e.preventDefault();e.stopImmediatePropagation()}},true);
}
function dawnSurprise(){
 const pool=dawnGames();if(!pool.length)return toast('No games in this category');
 let previous=presentationId;
 function deal(){
  const candidates=pool.filter(g=>g.id!==previous);
  const game=candidates[Math.floor(Math.random()*candidates.length)]||pool[0];previous=game.id;
  const choices=[['Show in category',()=>{
   if(!taipeiShelf)taipeiOpen(taipeiCategory);
   const i=filtered.findIndex(g=>g.id===game.id);if(i>=0)taipeiSelect(i,true);
  }]];
  if(pool.length>1)choices.push(['Pick again',deal]);
  libraryChoices(game.title,choices);
  const cover=el('img','dawn-draw');cover.src=game.image;cover.alt='';
  $('#kyoto-index').dataset.dawnDraw='';$('#kyoto-index div').prepend(cover);
 }
 deal();
}


// Keep the selected tile mounted for controller focus, even during a long
// fling. Explicit grid coordinates reserve the other rows without images.
function cognateGrid(grid,items,create){
 const mounted=new Map(),end=el('div','cognate-end');
 end.setAttribute('aria-hidden','true');grid.replaceChildren(end);
 let cols=0,pitch=0,selection=0;
 function paint(index=selection){
  selection=index;
  if(!cols||!pitch)return;
  const first=Math.max(0,Math.floor(grid.scrollTop/pitch)-2)*cols;
  const last=Math.min(items.length,(Math.ceil((grid.scrollTop+grid.clientHeight)/pitch)+2)*cols);
  for(const [i,node] of mounted)if(i!==index&&(i<first||i>=last)){node.remove();mounted.delete(i)}
  function add(i){
   if(mounted.has(i)||!items[i])return;
   const node=create(items[i],i);
   node.style.gridArea=(Math.floor(i/cols)+1)+' / '+(i%cols+1);
   node.setAttribute('aria-posinset',i+1);node.setAttribute('aria-setsize',items.length);
   grid.append(node);mounted.set(i,node);
  }
  for(let i=first;i<last;i++)add(i);
  add(index);return mounted.get(index);
 }
 function measure(){
  if(presentation!=='hongkong'||hongkongView!=='grid'||!end.isConnected)return;
  cognateGridSize(grid);
  const css=getComputedStyle(grid);
  cols=css.gridTemplateColumns.split(' ').length;
  end.style.gridArea=Math.ceil(items.length/cols)+' / 1';
  for(const [i,node] of mounted)node.style.gridArea=(Math.floor(i/cols)+1)+' / '+(i%cols+1);
  const width=parseFloat(css.gridTemplateColumns);
  if(!width)return;
  const height=parseFloat(css.getPropertyValue('--cog-height'));
  pitch=height+parseFloat(css.rowGap);

  paint();if(grid.querySelector('.presentation-selected'))hongkongReveal();
 }
 const scroll=()=>paint();
 const observer=new ResizeObserver(measure);
 measure();observer.observe(grid);grid.addEventListener('scroll',scroll,{passive:true});
 return {paint,disconnect(){observer.disconnect();grid.removeEventListener('scroll',scroll)}};
}
function cognateViewName(){return {list:'List',carousel:'Image',grid:'Grid'}[hongkongView]}
function cognateViewMenu(){
 libraryChoices('View',['list','carousel','grid'].map((v,i)=>[['List','Image','Grid'][i],()=>{
  setHongKongOptions(v,hongkongTone);hongkongPane='games';hongkongFocus();
 }]));
}
let cogArtTimer,cogArtTime=0;
function cognateArt(game){
 const cover=$('#hongkong-cover'),details=$('#cog-details');
 clearTimeout(cogArtTimer);
 cover.hidden=!game;
 details.textContent=game?[game.genre,game.lastPlayed>0?'Last played '+desktopDateLabel(game.lastPlayed):'',showFavoriteStatus(game)?'★ Favorite':''].filter(Boolean).join(' · '):'';
 if(!game){cover.removeAttribute('src');return}
 if(hongkongView!=='list'||gameImageMatches(cover,game))return;
 const ready=illustrationCache.get(game.image)?.naturalWidth;
 prepareIllustrations(filtered,filtered.indexOf(game),0);
 // Limit cold decodes without postponing every frame until key release.
 const wait=80-(performance.now()-cogArtTime);
 const swap=()=>{
  if(presentation!=='hongkong'||game.id!==presentationId||hongkongView!=='list')return;
  cogArtTime=performance.now();
  cover.alt='';cover.setAttribute('aria-label',game.title+' cover');
  loadGameCover(cover,game)
 };
 if(!ready&&wait>0&&!topDialog())cogArtTimer=setTimeout(swap,wait);else swap();
}
let cogLastMove=0;
function cognateCenter(row,grid){
 const old=grid.scrollLeft;
 const target=row.offsetLeft-(grid.clientWidth-row.offsetWidth)/2;
 if(Math.abs(old-target)<1){grid.cogTarget=old;return}
 grid.scrollLeft=target;grid.cogTarget=grid.scrollLeft;
 const dx=grid.scrollLeft-old,now=performance.now();
 for(const tile of grid.querySelectorAll('.hongkong-game')){
  tile.cogSlide?.cancel();
  if(!durangoMotion.matches&&now-cogLastMove>130&&Math.abs(dx)<grid.clientWidth*.39)
   tile.cogSlide=tile.animate([{translate:dx+'px 0'},{translate:'0 0'}],{duration:130,easing:'ease-out'});
 }
 cogLastMove=now;
}
let cognateEdges=[];
function clearCognateEdges(){
 for(const tab of cognateEdges)tab.classList.remove('cog-cut');
 cognateEdges.length=0;
}
function cognateTabEdges(){
 const tabs=$('#hongkong-tabs');
 if(!tabs.clientWidth)return;
 const box=tabs.getBoundingClientRect();
 // Only the two straddling labels need hiding at rest. Offscreen labels
 // must already be painted when native scrolling brings them into view.
 const edges=[];
 for(const tab of tabs.children){
  const r=tab.getBoundingClientRect();
  if(r.left>=box.right)break;
  if(r.right>box.left&&(r.left<box.left-1||r.right>box.right+1))edges.push(tab);
 }
 clearCognateEdges();
 cognateEdges=edges;
 for(const tab of edges)tab.classList.add('cog-cut');
}
function cognateTabs(){
 const tabs=$('#hongkong-tabs'),tab=tabs.querySelector('.current');
 if(!tab||!tabs.clientWidth)return;
 const box=tabs.getBoundingClientRect(),r=tab.getBoundingClientRect();
 tabs.scrollLeft+=r.left+r.width/2-box.left-box.width/2;
 cognateTabEdges();
}
function cognateInit(footer,position){
 const tabs=$('#hongkong-tabs');
 // Let the strip clip naturally throughout a drag and its momentum.
 // No per-frame geometry scan, and no dependency on scrollend to show text.
 let settle;
 tabs.addEventListener('scroll',()=>{
  clearCognateEdges();
  if(!('onscrollend' in tabs)){
   clearTimeout(settle);settle=setTimeout(cognateTabEdges,140);
  }
 },{passive:true});
 tabs.addEventListener('scrollend',cognateTabEdges);
 const tone=el('button');tone.id='cog-tone';
 tone.onclick=()=>setHongKongOptions(hongkongView,hongkongTone==='light'?'dark':'light');
 footer.insertBefore(tone,position);shelfIndex(position);
 const details=el('span');details.id='cog-details';$('#hongkong-art').append(details);
 $('#hongkong-view').querySelector('[value=carousel]').textContent='Image';
}
function shelfIndex(button){
 button.title='Jump to group';
 button.setAttribute('aria-label','Jump to group');
 let scrub=null,block=false;
 function pick(e){
  const {entries,panel}=scrub;
  const rect=panel.getBoundingClientRect();
  const fraction=Math.max(0,Math.min(.999,(e.clientY-rect.top)/rect.height));
  scrub.at=entries[Math.floor(fraction*entries.length)];
  const entry=scrub.at;
  panel.firstChild.textContent=[entry.group,entry.label].filter(Boolean).join(' · ');
  panel.lastChild.textContent=filtered[entry.index]?.title||'';
  panel.style.setProperty('--mark',fraction*100+'%');
 }
 button.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!filtered.length)return;
  block=false;button.setPointerCapture(e.pointerId);
  scrub={y:e.clientY,items:filtered};
 };
 button.onpointermove=e=>{
  if(!scrub||scrub.items!==filtered||!button.hasPointerCapture(e.pointerId))return;
  if(!block){
   if(Math.abs(e.clientY-scrub.y)<9)return;
   block=true;
   scrub.entries=libraryJumpSections(filtered,libraryOrder());
   const panel=scrub.panel=el('div','shelf-scrub');
   panel.append(el('b'),el('span'));document.body.append(panel);
  }
  pick(e);
 };
 const cancel=()=>{scrub?.panel?.remove();scrub=null};
 button.onpointercancel=button.onlostpointercapture=cancel;
 button.onpointerup=()=>{
  if(scrub?.at&&scrub.items===filtered&&!topDialog())librarySelectGame(filtered[scrub.at.index]);
  cancel();
 };
 button.onclick=e=>{
  if(e.detail&&block||!filtered.length)return;
  const order=libraryOrder();
  libraryChoices('Jump to',libraryJumpSections(filtered,order).map(s=>[s.label,()=>librarySelectGame(filtered[s.index]),s]),order==='recent'?1:6);
 };
}

function cognateGridSize(grid){
 // Use entire portrait rows, reserving eight pixels for each edge of a tile.
 const w=grid.clientWidth,h=grid.clientHeight;
 if(!w||!h)return;
 const rows=h<300?1:Math.max(2,Math.round(h/216));
 const gap=12,available=w-32;
 const tileHeight=Math.floor((h-24-gap*(rows-1))/rows);
 const target=Math.max(54,(tileHeight-16)/1.5+16);
 const cols=Math.max(1,Math.round((available+gap)/(target+gap)));
 const width=Math.min(target,Math.floor((available-gap*(cols-1))/cols));
 const key=cols+' '+width+' '+tileHeight;
 if(grid.dataset.cogMetrics===key)return;
 grid.dataset.cogMetrics=key;
 grid.style.setProperty('--cog-columns',cols);
 grid.style.setProperty('--cog-width',width+'px');
 grid.style.setProperty('--cog-height',tileHeight+'px');
}
