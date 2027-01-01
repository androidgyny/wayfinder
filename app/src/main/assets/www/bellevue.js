// Bellevue's section identity is independent of the active preset and Sendai's assignments.
const blades=(()=>{
 const finishes=[
  ['Leaf','#b8ed43','#518610','#244615'],['Amber','#ffb136','#b74f0b','#652509'],
  ['Azure','#5bb9f6','#1766a4','#092f58'],['Violet','#d49bfa','#8340a2','#381655'],
  ['Teal','#64e3cd','#007b79','#063f49'],['Crimson','#fe8a73','#b73330','#711833'],
  ['Indigo','#83b5ff','#4059bc','#13295c'],['Ochre','#e7c877','#976016','#5d330e']
 ];
 const assigned=new Map(),custom=new Map();
 const key=s=>sendaiCategoryKey(s);
 const color=k=>custom.get(k)??assigned.get(k)??0;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let classic=false,drag=null,transition=null,last=-Infinity;
 function assign(list){
  const keys=list.map(key);
  keys.forEach((k,i)=>{
   if(assigned.has(k))return;
   let seed=0;
   for(const c of k.toLowerCase())seed=(Math.imul(seed,31)+c.codePointAt(0))>>>0;
   const defaults={'all':0,'favorites':1,'genre:platformers':0,'genre:puzzle platformers':2,'genre:metroidvanias':4,'genre:puzzles':3,'genre:roguelikes & dungeon crawlers':5};
   let n=defaults[k.toLowerCase()]??seed%finishes.length;
   const nearby=keys.slice(Math.max(0,i-1),i+2).filter(x=>x!==k&&assigned.has(x)).map(color);
   while(nearby.includes(n))n=(n+1)%finishes.length;
   assigned.set(k,n);
  });
 }
 function restore(data){
  classic=data?.classic===true;
  for(const [map,pairs] of [[assigned,data?.auto],[custom,data?.custom]]){
   if(Array.isArray(pairs))for(const p of pairs)if(Array.isArray(p)&&typeof p[0]==='string'&&Number.isInteger(p[1])&&finishes[p[1]])map.set(p[0],p[1]);
  }
  $('#blade-control').value=classic?'classic':'standard';
 }
 function rename(from,to){
  for(const map of [assigned,custom])if(map.has(from)){map.set(to,map.get(from));map.delete(from)}
 }
 function tint(node,n){
  const [,light,mid,dark]=finishes[n];
  node.style.setProperty('--blade-light',light);node.style.setProperty('--blade-color',mid);node.style.setProperty('--blade-dark',dark);
 }
 function lens(item,section){
  tint(item,color(key(section)));item.classList.add('blade-lens');
 }
 function set(k,n){
  if(n==='auto')custom.delete(k);else custom.set(k,Number(n));
  renderShowcase();persist();controls();
 }
 function choices(k){
  return [['Automatic · '+finishes[assigned.get(k)??0][0],'auto'],...finishes.map(([label],i)=>[label,String(i)])];
 }
 function controls(){
  const list=sections();assign(list);
  const target=$('#blade-section'),pick=$('#blade-finish');
  if(!$('#settings-dialog').open||!list.some(s=>key(s)===target.value))target.dataset.key=key(list[sectionIndex()]||list[0]);
  const k=target.dataset.key||target.value;
  target.replaceChildren(...list.map(s=>new Option(s.label.replace(/^★ /,''),key(s))));
  target.value=k;
  if(target.selectedIndex<0)target.selectedIndex=0;
  delete target.dataset.key;
  const id=target.value;
  pick.replaceChildren(...choices(id).map(([label,value])=>new Option(label,value)));
  pick.value=String(custom.get(id)??'auto');
  tint($('#blade-swatch'),color(id));
 }
 function settings(){
  $('#settings-dialog').addEventListener('toggle',()=>{if(presentation==='bellevue'&&$('#settings-dialog').open){
   $('#blade-section').dataset.key=key(sections()[sectionIndex()]);
   controls();
  }});
  $('#blade-control').onchange=e=>{classic=e.target.value==='classic';persist()};
  $('#blade-section').onchange=controls;
  $('#blade-finish').onchange=e=>set($('#blade-section').value,e.target.value);
  $('#blade-reset').onclick=()=>{custom.clear();renderShowcase();persist();controls()};
  const art=$('#showcase-art');
  art.addEventListener('dragstart',e=>{if(presentation==='bellevue')e.preventDefault()});
  art.addEventListener('pointerdown',startDrag);
  art.addEventListener('pointermove',moveDrag);
  art.addEventListener('pointerup',endDrag);
  art.addEventListener('lostpointercapture',cancelDrag);
  window.addEventListener('resize',stop);
  document.addEventListener('visibilitychange',stop);
  document.addEventListener('keydown',cancelDrag,true);
 }
 function decorate(list,active,start){
  if(!topDialog())$('#blade-section').value=key(list[active]);
  assign(list);
  const buttons=$('#showcase-tabs').children;
  list.forEach((s,i)=>{
   const b=buttons[i];tint(b,color(key(s)));
   const more=i===start?start:i===start+4?list.length-i-1:0;
   if(more&&!searchSummary)b.dataset.more='+'+more;else delete b.dataset.more;
  });
  tint($('#main'),color(key(list[active])));
 }
 function fit(){
  if(presentation!=='bellevue')return;
  const tab=$('#showcase-tabs .current'),label=tab?.querySelector('.showcase-tab-label'),text=label?.firstElementChild;
  if(!text)return;
  const modern=['alloy','enamel'].includes(document.body.dataset.palette);
  label.classList.toggle('blade-fit',modern);
  if(!modern){label.style.fontSize='';return}
  // Measure both insets and the full line boxes, including room for descenders.
  const style=getComputedStyle(tab);
  const area=tab.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-1;
  let lo=11,hi=Math.max(lo,Math.min(46,innerHeight*.068,area/1.35));
  for(let i=0;i<6;i++){
   const mid=(lo+hi)/2;label.style.fontSize=mid+'px';
   if(text.scrollWidth>label.clientWidth+1||text.getBoundingClientRect().height>area)hi=mid;else lo=mid;
  }
  label.style.fontSize=lo+'px';
 }
 function next(dir){
  const count=sections().length;
  if(count<2)return;
  showcaseOpen((sectionIndex()+dir+count)%count);
  showcaseFocus();
 }
 function renderPage(game,index,page,oldPage,changed,quick){
  const pages=Math.ceil(filtered.length/8),foot=$('#showcase-footer');
  foot.classList.toggle('one-page',pages<2);
  $('#showcase-position').textContent=pages?'Page '+(page+1)+' / '+pages:'';
  $('#showcase-prev').disabled=page===0;$('#showcase-next').disabled=page>=pages-1;
  const title=$('#showcase-title');
  title.textContent=!game?'':!genre?game.genre||game.title:game.lastPlayed?'Last played · '+new Date(game.lastPlayed).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Not yet played';
  const row=$('#grid .presentation-selected'),name=row?.querySelector('.game-title');
  if(name){name.classList.remove('blade-wrap');name.classList.toggle('blade-wrap',name.scrollWidth>name.clientWidth+1)}
  if(changed||quick||reduced.matches||topDialog())return;
  if(page!==oldPage)$('#grid').animate([{translate:(page>oldPage?1:-1)+'vw',opacity:.7},{translate:'0',opacity:1}],{duration:110,easing:'ease-out'});
  else if(row)row.animate([{filter:'brightness(1.17)'},{filter:'brightness(1)'}],{duration:88,easing:'ease-out'});
 }
 // Retain just the old list, title and portrait for the duration of a sweep.
 // No duplicate IDs, accessible controls or per-frame SVG rebuilds.
 function bounds(){
  const main=$('#main').getBoundingClientRect(),tab=$('#showcase-tabs .current'),nav=$('#showcase-tabs');
  if(!tab)return;
  const left=parseFloat(tab.style.getPropertyValue('--blade-face-left')),width=parseFloat(tab.style.getPropertyValue('--blade-face-width'));
  if(!(width>0))return;
  return {main,left,width,height:nav.clientHeight,tab};
 }
 function layer(b,cls){
  const l=el('div','showcase-part blade-overlay '+cls);
  l.setAttribute('aria-hidden','true');l.inert=true;
  Object.assign(l.style,{left:b.left+'px',width:b.width+'px',height:b.height+'px'});
  return l;
 }
 function snapshot(active){
  const b=bounds();if(!b)return;
  const i=[...$('#showcase-tabs').children].indexOf(b.tab);
  if(i===active)return;
  const now=performance.now(),quick=now-last<140;last=now;
  const count=sections().length,diff=active-i,dir=Math.abs(diff)===count-1&&count>2?-Math.sign(diff):Math.sign(diff);
  if(quick)return {quick:true,dir};
  const old=layer(b,'blade-out');for(const k of ['--blade-color','--blade-light','--blade-dark'])old.style.setProperty(k,b.tab.style.getPropertyValue(k));
  const copy=(source,parent)=>{
   if(!source||!source.clientHeight)return;
   const r=source.getBoundingClientRect(),cs=getComputedStyle(source);
   const n=source.tagName==='IMG'?source.cloneNode():el('div','',source.textContent);
   n.removeAttribute('id');
   Object.assign(n.style,{position:'absolute',left:r.left-b.main.left-b.left+'px',top:r.top-b.main.top+'px',width:r.width+'px',height:r.height+'px',font:cs.font,color:cs.color,letterSpacing:cs.letterSpacing,textAlign:cs.textAlign,lineHeight:cs.lineHeight,overflow:'hidden',whiteSpace:cs.whiteSpace,objectFit:cs.objectFit,borderRadius:cs.borderRadius});
   parent.append(n);
  };
  const words=el('div','blade-words');old.append(words);
  copy(b.tab.querySelector('.showcase-tab-label'),words);copy(b.tab.querySelector('.showcase-tab-count'),words);
  for(const row of document.querySelectorAll('#grid .showcase-row')){
   if(row.classList.contains('presentation-selected')){
    const r=row.getBoundingClientRect(),bar=el('div','blade-old-bar');
    Object.assign(bar.style,{left:r.left-b.main.left-b.left+'px',top:r.top-b.main.top+'px',width:r.width+'px',height:r.height+'px'});words.append(bar);
   }
   copy(row.querySelector('.game-title'),words);copy(row.querySelector('.favorite-badge'),words);
  }
  copy($('#showcase-cover'),old);copy($('#showcase-title'),old);
  return {b,old,words,dir,quick,jump:Math.abs(diff)>1,offset:Number(document.body.style.getPropertyValue('--blade-left'))-i};
 }
 function stop(){
  cancelDrag();
  if(!transition)return;
  const t=transition;transition=null;
  t.anims.forEach(a=>a.cancel());t.old?.remove();t.rib?.remove();
 }
 function sweep(t){
  if(!t)return;
  if(t.quick){
   const fade=$('#grid').animate([{opacity:.78},{opacity:1}],{duration:80});
   transition={anims:[fade]};
   fade.onfinish=()=>{if(transition?.anims[0]===fade)stop()};
   return;
  }
  const {old,words,dir,b,quick,jump}=t,now=bounds();if(!now)return;
  const main=$('#main'),rib=layer(b,'blade-rib'),start=dir>0?b.left+b.width*(1-pull):b.left+b.width*pull,end=dir>0?now.left:now.left+now.width;
  rib.style.left=start+'px';rib.style.width='';
  main.append(old,rib);
  const duration=(quick?80:jump?165:226)*(1-pull),opts={duration,easing:'cubic-bezier(.32,.05,.17,1)',fill:'forwards'};
  const shift=dir>0?Math.min(0,end-b.left):Math.max(0,end-b.left-b.width);
  const pass=rib.animate([{transform:'translateX(0)'},{transform:'translateX('+(end-start)+'px)'}],opts);
  const anims=[pass,old.animate([{clipPath:dir>0?'inset(0 '+pull*100+'% 0 0)':'inset(0 0 0 '+pull*100+'%)',translate:'0'},{clipPath:dir>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)',translate:shift+'px'}],opts)];
  if(!quick){
   anims.push(words.animate([{opacity:1},{opacity:0,offset:.41},{opacity:0}],{duration,fill:'forwards'}));
   for(const n of [$('#grid'),now.tab])anims.push(n.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1,offset:.77},{opacity:1}],{duration}));
   const offset=t.offset-Number(document.body.style.getPropertyValue('--blade-left'))+sectionIndex();
   if(offset&&!jump)for(const n of document.querySelectorAll('#showcase-tabs .showcase-tab:not(.current):not([hidden])'))
    anims.push(n.animate([{translate:offset*$('#blade-unit').offsetWidth+'px',opacity:.3},{translate:'0',opacity:1}],opts));
  }
  transition={old,rib,anims};
  pass.onfinish=()=>{if(transition?.rib===rib)stop()};
 }

 function startDrag(e){
  if(presentation!=='bellevue'||!e.isPrimary||e.button!==0||topDialog()||sections().length<2)return;
  e.preventDefault();stop();const b=bounds();if(!b)return;
  drag={b,x:e.clientX,y:e.clientY,id:e.pointerId,at:e.timeStamp,items:filtered};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function moveDrag(e){
  const g=drag;if(!g||g.id!==e.pointerId)return;
  if(topDialog()||presentation!=='bellevue'||g.items!==filtered)return cancelDrag();
  const dx=g.x-e.clientX,dy=g.y-e.clientY;
  if(!g.sheet&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx))return cancelDrag();
  if(!g.sheet&&Math.abs(dx)<9)return;
  if(!g.sheet){g.sheet=layer(g.b,'blade-pull');$('#main').append(g.sheet)}
  g.dir=Math.sign(dx)||1;
  g.fraction=Math.min(.84,Math.abs(dx)/g.b.width);
  const list=sections(),s=list[(sectionIndex()+g.dir+list.length)%list.length];
  if(g.sheet.dataset.key!==key(s)){
   g.sheet.dataset.key=key(s);g.sheet.textContent=s.label.replace(/^★ /,'');
   tint(g.sheet,color(key(s)));
  }
  g.sheet.classList.toggle('reverse',g.dir<0);
  g.sheet.style.clipPath=g.dir>0?'inset(0 0 0 '+(100-g.fraction*100)+'%)':'inset(0 '+(100-g.fraction*100)+'% 0 0)';
  g.sheet.style.setProperty('--pull',g.fraction*100+'%');
 }
 function cancelDrag(){
  drag?.sheet?.remove();drag=null;
 }
 function endDrag(e){
  const g=drag;if(!g||g.id!==e.pointerId)return;
  drag=null;if(!g.sheet)return;
  const commit=g.fraction>.2||(g.fraction>.065&&e.timeStamp-g.at<350);
  if(commit&&presentation==='bellevue'&&g.items===filtered&&!topDialog()){
   g.sheet.remove();pull=g.fraction;
   try{next(g.dir)}finally{pull=0}
  }else if(reduced.matches)g.sheet.remove();
  else{
   const a=g.sheet.animate([{clipPath:g.sheet.style.clipPath},{clipPath:g.dir>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'}],{duration:155,easing:'cubic-bezier(.2,.8,.25,1.12)'});
   transition={old:g.sheet,anims:[a]};
   a.onfinish=a.oncancel=()=>{if(transition?.old===g.sheet)stop()};
  }
 }
 let pull=0;
 function begin(change){
  stop();
  if(change&&!reduced.matches&&!topDialog()&&!document.hidden)return snapshot(sectionIndex());
 }
 return {settings,restore,rename,controls,decorate,fit,next,renderPage,begin,sweep,stop,choices,set,lens,
  get classic(){return classic},state:()=>({classic,auto:[...assigned],custom:[...custom]}),
  selection:k=>String(custom.get(k)??'auto'),name:k=>finishes[color(k)][0]};
})();
