// Durango wallpapers. A single capped-resolution canvas, paused outside this layout.
const durangoMotion=matchMedia('(prefers-reduced-motion: reduce)');
const durangoSky=(()=>{
 let canvas,ctx,preview,previewVisible=false,base='#06111b',paused=false,frame=0,last=0,phase=0,rgb=[41,207,137],goal=rgb;

 function tint(values){
  const v=values.map(Number);
  if(v.length!==3||!v.every(Number.isFinite))return;
  goal=v;
  if(!canvas||!visible())return;
  if(paused||durangoMotion.matches)rgb=goal;
  schedule();
 }
 const visible=()=>presentation==='dashboard'&&backgroundActive&&!document.hidden&&!['fixed','custom'].includes(dashboardOptions.colors)&&!wallpaperKey(dashboardOptions.colors);
 // Keep the last canvas frame during navigation. Resume
 // from the same phase, without trying to catch up after a long repeat.
 let resumeTimer=0;
 function holdForNavigation(){
  if(!visible()||paused||!last)return;
  cancelAnimationFrame(frame);frame=0;
  clearTimeout(resumeTimer);
  resumeTimer=setTimeout(()=>{resumeTimer=last=0;schedule()},180)
 }
 function schedule(){if(!resumeTimer&&!frame&&visible())frame=requestAnimationFrame(draw)}
 function sync(){
  clearTimeout(resumeTimer);resumeTimer=0;
  cancelAnimationFrame(frame);frame=last=0;
  if(!canvas||presentation!=='dashboard')return;
  paused=!!document.querySelector('dialog[open]:not(#preset-audition)');
  const body=document.body,style=getComputedStyle(body);
  base=style.getPropertyValue('--bg').trim();
  const hex=key=>style.getPropertyValue(key).trim().slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3');
  const channels=key=>[0,2,4].map(i=>parseInt(hex(key).slice(i,i+2),16));
  const [r,g,b]=channels('--bg');
  body.dataset.boxerLight=String(dashboardOptions.colors!=='fixed'&&r*.213+g*.715+b*.072>140);
  if(!visible())return;
  const scale=Math.min(1,1100/innerWidth,720/innerHeight);
  const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
  if(dashboardOptions.source!=='cover'){
   goal=dashboardOptions.source==='accent'?channels('--bx-accent'):dashboardOptions.source==='scheme'?channels('--accent'):[41,207,137];
   rgb=goal;
  }else if(paused||durangoMotion.matches)rgb=goal;
  schedule();
 }
 const motionSpeed=()=>durangoMotion.matches?0:({off:0,subtle:.42,standard:1,expressive:1.8}[dashboardOptions.animation]||0);
 function draw(now){
  frame=0;if(!visible())return;
  const speed=motionSpeed();
  const liveSample=paused&&previewVisible&&$('#settings-dialog').open&&!document.querySelector('dialog[open]:not(#settings-dialog)');
  const elapsed=last?Math.min(100,now-last):50;
  if(elapsed<(liveSample?48:32))return schedule();
  last=now;phase+=elapsed*.001*speed;
  const changing=rgb.some((value,i)=>Math.abs(value-goal[i])>.55);
  rgb=changing?rgb.map((v,i)=>v+(goal[i]-v)*(1-Math.exp(-elapsed/152))):goal;
  // Animate only the small canvas while Appearance is visible. Other dialogs stay idle.
  paintSky(liveSample?preview:ctx,dashboardOptions.colors,speed?phase:0,rgb,base);
  if(!liveSample&&$('#settings-dialog').open)preview.drawImage(canvas,0,0,preview.canvas.width,preview.canvas.height);
  if((liveSample||!paused)&&(speed||changing))schedule();else last=0;
 }
 function init(){
  canvas=el('canvas');ctx=canvas.getContext('2d',{alpha:false});$('#bx-light').replaceChildren(canvas);
  preview=$('#bx-preview-sky').getContext('2d',{alpha:false});
  new IntersectionObserver(([entry])=>{
   previewVisible=entry.isIntersecting;
   if(paused)sync();
  }).observe(preview.canvas);
  window.addEventListener('resize',sync);document.addEventListener('visibilitychange',sync);durangoMotion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-presentation','data-palette']});
  const dialogs=new MutationObserver(sync);
  for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  sync();
 }
 function previewSky(target,elapsed){
  if(!visible())return false;
  const speed=motionSpeed();
  paintSky(target.getContext('2d'),dashboardOptions.colors,speed?phase+elapsed*speed:0,rgb,base);
  return !!speed;
 }
 return {init,sync,tint,holdForNavigation,preview:previewSky};
})();

function durangoSizing(width,height,caption,preferred){
 const density=dashboardOptions.density;
 if(dashboardOptions.fit==='off'&&density!=='showcase')return {columns:Math.max(1,Math.floor((width+16)/(preferred+16)),Math.ceil((width+16)/(Math.max(40,(height-24-caption)/1.5)+16))),gap:16};
 const rows=Math.max(1,Math.min(({showcase:1,spacious:2,balanced:2,dense:3})[density],Math.floor((height-8)/(caption+94))));
 const limit=Math.max(20,((height-8)/rows-16-caption)/1.5);
 const minColumns=Math.max(1,Math.ceil((width+16)/(limit+16)));
 const columns=minColumns+(density==='balanced'&&width>=600?1:0);
 return {columns,gap:16,cover:Math.min(limit,(width+16)/columns-16)};
}
function durangoMotionIn(node,kind){
 if(!node||presentation!=='dashboard'||durangoMotion.matches||dashboardOptions.motion==='off')return;
 const times={view:240,category:165,focus:115};
 node._durango?.cancel();
 const start=kind==='view'?'translateY(10px)':kind==='category'?'translateX(8px)':'scale(.975)';
 node._durango=node.animate([{opacity:kind==='focus'?.88:.48,transform:start},{opacity:1,transform:'none'}],{duration:times[kind],easing:'cubic-bezier(.2,.72,.3,1)'});
}
function durangoMasks(){
 const n=$('#dashboard-categories');
 n.classList.toggle('bx-start',n.scrollLeft>1);
 n.classList.toggle('bx-end',n.scrollWidth>n.clientWidth+n.scrollLeft+1);
}
function durangoNearest(){
 const row=$('#bx-groups'),selected=$('#bx-games .chosen');
 if(!selected)return 0;
 const mid=b=>{const r=b.getBoundingClientRect();return r.left+r.width/2};
 const x=mid(selected);
 let best=Infinity,index=0;
 [...row.children].forEach((b,i)=>{const dist=Math.abs(x-mid(b));if(dist<best){best=dist;index=i}});
 return index;
}
function durangoSide(dialog){
 const target=dashboardTarget(),r=target?.getBoundingClientRect();
 dialog.classList.toggle('bx-left',presentation==='dashboard'&&!!r&&r.left+r.width/2>innerWidth/2);
}
function durangoInit(){
 durangoSky.init();
 const cats=$('#dashboard-categories');
 cats.addEventListener('scroll',durangoMasks,{passive:true});
 new ResizeObserver(durangoMasks).observe(cats);
 durangoEditorInit();
}


// Store game IDs, never copied artwork. Limit palette sampling to a small shortlist per tile.
const durangoArtJobs=new Map();
function durangoArt(s){
 if(!s.items.length)return;
 const cache=boxer.prefs.art??={},stored=cache[s.key]||[];
 const valid=stored.map(id=>s.items.find(g=>g.id===id&&g.image)).filter(Boolean);
 if(valid.length===2){s.art=valid.map(g=>g.image);return}
 const ranked=s.items.filter(g=>g.image).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)||(b.lastPlayed||0)-(a.lastPlayed||0));
 const unique=ranked;
 const pair=[...valid];
 for(const g of unique)if(pair.length<2&&!pair.some(v=>v.image===g.image))pair.push(g);
 s.art=pair.map(g=>g.image);
 if(!pair.length||window.appearanceAudition)return;
 if(valid.length===stored.length&&valid.length===pair.length)return;
 cache[s.key]=pair.map(g=>g.id);boxer.save();
 if(!boxer.groups.includes(s)||pair.length<2||valid.length||durangoArtJobs.has(s.key))return;
 const candidates=[pair[0],...ranked.filter(g=>g.image!==pair[0].image).sort((a,b)=>(b.lastPlayed||0)-(a.lastPlayed||0)).slice(0,5)];
 const ids=cache[s.key];durangoArtJobs.set(s.key,ids);
 Promise.all(candidates.map(async g=>{
  const img=boxerArt(g.image);try{await img.decode();return coverColor(img)?.split(',').map(Number)}catch{return null}
 })).then(colors=>{
  if(window.appearanceAudition||!colors[0]||cache[s.key]!==ids||presentation!=='dashboard')return;
  let best=-1,chosen=1;
  for(let i=1;i<colors.length;i++){
   const rgb=colors[i];if(!rgb)continue;
   const contrast=Math.hypot(...rgb.map((c,j)=>c-colors[0][j]));
   const score=contrast+(candidates[i].lastPlayed?100:0);
   if(score>best){best=score;chosen=i}
  }
  if(best>=0&&candidates[chosen].id!==ids[1]){
   cache[s.key]=[ids[0],candidates[chosen].id];boxer.save();
   if(boxer.home){
    const i=boxer.groups.findIndex(group=>group.key===s.key);
    const tile=$('#bx-groups').children[i];
    if(tile&&tile.lastElementChild&&tile.querySelectorAll('img')[1])tile.querySelectorAll('img')[1].src=candidates[chosen].image;
   }
  }
 }).finally(()=>durangoArtJobs.delete(s.key));
}
function durangoTile(b,s){
 b.classList.add('bx-tile');
 const label=s.label.replace(/^★ /,'');
 b.style.setProperty('--tone',s.key==='all'?'#195b3a':'hsl('+([...label].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,0))+' 43% 24%)');
 if(s.key==='all')b.append($('#bx-tools button:nth-child(2) svg').cloneNode(true));
 s.art.forEach((src,i)=>{
  const img=boxerArt(src);
  if(!i)img.onload=()=>{
   const rgb=coverColor(img)?.split(',').map(Number);
   if(rgb)b.style.setProperty('--tone','rgb('+rgb.map(c=>Math.round(c*.31+13)).join(',')+')');
  };
  b.append(img);
 });
 b.append(el('strong','',label),el('small','',s.count.toLocaleString()+(s.count===1?' game':' games')));
 b.setAttribute('aria-label',label+', '+s.count);
}
const bxEdit={page:'',index:0,grab:-1};
function durangoEditorInit(){
 const dialog=el('dialog');dialog.id='bx-editor';dialog.setAttribute('aria-labelledby','bx-edit-title');
 const title=el('h2');title.id='bx-edit-title';
 const close=boxerBtn('Back',durangoEditorBack);close.textContent='×';
 const head=el('header');head.append(title,close);
 dialog.append(head,el('section'),el('footer'));document.body.append(dialog);
 dialog.oncancel=e=>{e.preventDefault();durangoEditorBack()};
}
function boxerCustomize(){durangoEditor('tiles')}
function durangoShortcutMenu(index=boxer.group){
 const s=boxer.groups[index];
 if(!s||s.key==='all')return boxerCustomize();
 durangoEditor('options',s.key);
}
function durangoEditorBack(){
 const e=bxEdit;
 if(e.grab>=0){e.grab=-1;durangoEditor('tiles',e.key);return}
 if(e.page==='tiles'||e.direct&&e.page==='options')return durangoEditorClose();
 durangoEditor(e.page==='art'?'options':'tiles',e.key);
}
function durangoEditorClose(){
 bxEdit.grab=-1;hideDialog('#bx-editor');
 if(!topDialog()&&boxer.home){
  boxer.group=Math.max(0,boxer.groups.findIndex(s=>s.key===bxEdit.key));dashboard.pane='groups';dashboardFocus();
 }
}
function durangoEditor(page,key,grab=-1){
 const e=bxEdit,dialog=$('#bx-editor'),list=dialog.querySelector('section'),help=dialog.querySelector('footer');
 boxerShortcutData();
 if(!dialog.open){e.direct=page==='options';showDialog('#bx-editor')}
 e.page=page;e.key=key;e.grab=grab;e.index=0;e.cols=1;
 const keys=boxer.groups.slice(1).map(s=>s.key),item=boxer.available.get(key),at=keys.indexOf(key);
 list.replaceChildren();list.className=page;
 const title=t=>$('#bx-edit-title').textContent=t;
 const save=(newKeys,selected)=>{
  boxer.prefs.groups=newKeys;boxer.save();if(boxer.home)boxerRenderGroups();
  e.direct=false;durangoEditor('tiles',selected);
 };
 const add=(label,action)=>{
  const b=boxerBtn(label,action);b.textContent=label;b.onfocus=()=>e.index=[...list.children].indexOf(b);list.append(b);return b;
 };
 const move=dir=>{
  const i=keys.indexOf(key),j=Math.max(0,Math.min(keys.length-1,i+dir));
  if(i<0||i===j)return;
  [keys[i],keys[j]]=[keys[j],keys[i]];save(keys,key);
 };
 help.textContent='A  Choose     ·     B  Back';
 if(page==='tiles'){
  title(grab>=0?'Moving '+item.label.replace(/^★ /,'')+' · '+(grab+1)+' of '+keys.length:'Edit Home');
  help.textContent=grab>=0?'← →  Move     ·     A  Place     ·     B  Cancel':'A  Pick up     ·     X  Options     ·     B  Done';
  e.cols=innerWidth<620?2:3;
  const order=grab>=0?e.order:keys;
  for(const [i,k] of order.entries()){
   const s=boxer.available.get(k);
   const b=add(s.label,()=>{
    if(grab>=0){const from=e.order.indexOf(key);e.order.splice(from,1);e.order.splice(i,0,key);save(e.order,key)}
    else{e.order=[...keys];durangoEditor('tiles',k,i)}
   });
   b.textContent='';durangoTile(b,s);
   b.oncontextmenu=ev=>{ev.preventDefault();durangoEditor('options',k)};
   if(k===key)e.index=i;
   if(grab===i)b.classList.add('held');
  }
  if(grab<0){
   add('+  Add shortcut',()=>durangoEditor('add')).className='add';
   if(keys.length)add('Shortcut options',()=>durangoEditor('list'));
   add('Automatic shortcuts',()=>save(undefined));
   add('Refresh automatic covers',()=>{
    for(const k of keys)if(!boxer.prefs.manual?.[k]&&boxer.prefs.art)delete boxer.prefs.art[k];
    save(boxer.prefs.groups);
   });
   if(Object.keys(boxer.prefs.removed||{}).length)add('Restore hidden games',()=>{delete boxer.prefs.removed;boxer.save();boxerRender();durangoEditor('tiles')});
  }
 }else if(page==='list'){
  title('Shortcut options');for(const k of keys)add(boxer.available.get(k).label,()=>durangoEditor('options',k));
 }else if(page==='options'&&item){
  title(item.label.replace(/^★ /,''));
  if(!$('#settings-dialog').open)add('Open category',()=>{durangoEditorClose();dashboardOpen(librarySections().list.findIndex(t=>t.key===key),'games')});
  add('Choose representative covers',()=>{e.picks=[];durangoEditor('art',key)});
  add('Refresh covers',()=>{if(boxer.prefs.art)delete boxer.prefs.art[key];if(boxer.prefs.manual)delete boxer.prefs.manual[key];save(boxer.prefs.groups,key)});
  if(at>0)add('Move left',()=>move(-1));
  if(at<keys.length-1)add('Move right',()=>move(1));
  add('Replace shortcut',()=>durangoEditor('add',key));
  add('Remove shortcut',()=>save(keys.filter(k=>k!==key)));
  add('Edit Home',()=>{e.direct=false;durangoEditor('tiles',key)});
 }else if(page==='art'){
  title('Choose first cover');e.cols=innerWidth<620?4:7;
  help.textContent='A  Choose a cover     ·     B  Cancel';
  const choices=item.items.filter(g=>g.image);
  for(const g of choices){
   const b=add(g.title,()=>{
    if(e.picks.includes(g.id))return;
    e.picks.push(g.id);b.classList.add('held');
    if(e.picks.length===Math.min(2,choices.length)){
     (boxer.prefs.art??={})[key]=e.picks;(boxer.prefs.manual??={})[key]=true;save(boxer.prefs.groups,key);
    }else title('Choose second cover');
   });
   const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.style.visibility='hidden';img.src=g.image;b.replaceChildren(img,el('span','',g.title));
  }
 }else{
  title(key?'Replace shortcut':'Add shortcut');
  for(const [k,s] of boxer.available)if(k!=='all'&&s.count&&!keys.includes(k)){
   add(s.label+' · '+s.count,()=>{keys.splice(at<0?keys.length:at,at<0?0:1,k);save(keys,k)});
  }
 }
 if(!list.children.length)add('No more choices · Back',durangoEditorBack);
 controllerFocus(list.children[e.index],true);
}
function durangoEditControl(action){
 const list=$('#bx-editor section'),e=bxEdit,i=e.index;
 if(action==='back')return durangoEditorBack();
 if(action==='activate')return list.children[i]?.click();
 if(action==='edit'&&e.page==='tiles'&&e.grab<0&&boxer.groups[i+1])return durangoEditor('options',boxer.groups[i+1].key);
 const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length;
 const step={left:-1,right:1,down:cols,up:-cols,pageUp:-cols*4,pageDown:cols*4}[action];
 if(!step)return;
 const next=Math.max(0,Math.min(list.children.length-1,i+step));
 if(e.grab>=0){
  e.order.splice(e.grab,1);e.order.splice(next,0,e.key);
  return durangoEditor('tiles',e.key,next);
 }
 controllerFocus(list.children[next],true);
}
