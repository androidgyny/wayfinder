const builtinBackgrounds={tidal:{file:'tidal-waves.svg',credit:'Tidal Waves · Original vector artwork for Wayfinder.'},forest:{file:'forest-of-illusion.webp',credit:'Forest of Illusion by Luis Zuno (ansimuz) · CC0. Adapted as a 48-second parallax loop.'},underwater:{file:'underwater-diving.webp',credit:'Underwater Diving by Luis Zuno (ansimuz) · CC0 artwork. Adapted as a 48-second parallax loop; no music included.'},fort:{file:'fort-of-illusion.webp',credit:'Fort of Illusion by Luis Zuno (ansimuz). Used under the included permissive license; adapted as a 60-second parallax loop.'},alien:{file:'alien-environment.webp',credit:'Alien Environment by Luis Zuno (ansimuz) · CC0. Adapted as a 60-second parallax loop.'},another:{file:'another-world.webp',credit:'Another World by Luis Zuno (ansimuz) · CC0. Adapted as a 60-second parallax loop.'},mountain:{file:'mountain-dusk.webp',credit:'Mountain at Dusk by Luis Zuno (ansimuz) · CC0. Adapted as a looping parallax background.'},magical:{file:'magical-road.webp',credit:'Magical Road by Luis Zuno (ansimuz) · CC0. Adapted as a framed, 60-second parallax loop.'},urban:{file:'urban-landscape.webp',credit:'Urban Landscape by Luis Zuno (ansimuz) · CC0. Adapted as a skyline-framed, 60-second parallax loop.'}};
// Distinguish Topography (contours) from Flowing Contours (live-contours).
const liveEffects=Object.fromEntries(Object.keys(abstractEffects).map(key=>[key,'wall-'+key]));
function wallpaperKey(value){
 const key=typeof value==='string'&&value.startsWith('wall-')&&value.slice(5);
 return Object.hasOwn(abstractEffects,key)||builtinBackgrounds[key]?.file.endsWith('.webp')?key:null;
}
{
 const main=document.getElementById('backdrop'),grid=document.getElementById('taipei-gridBackdrop');
 const sendai=document.getElementById('sendai-ribbon');
 for(const option of [...main.options]){
  if(!wallpaperKey('wall-'+option.value))continue;
  const key='wall-'+option.value;
  boxerOptions.colors[1][key]=option.text;
  sendai.add(new Option(option.text,key));
 }
 for(const [mode,label] of Object.entries({...skyEffects,...waveEffects})){
  const key=mode==='on'?'ribbon':'live-'+mode;
  liveEffects[key]=mode;
  for(const select of [main,grid])select.add(new Option(label,key),select.lastElementChild);
  if(Object.hasOwn(skyEffects,mode))sendai.add(new Option(label,mode),sendai.querySelector('[value=off]'));
 }
}

// Group only after the layout-specific menus and Afterglow have registered.
// Keep option nodes and saved values intact, including the two Contours effects.
function groupBackdropChoices(){
 const sections=[
  ['Basics',['off','flat','fixed','custom','gradient','tidal']],
  ['Waves & patterns',['ribbon','ripple','flow','orbit','contours','digital']],
  ['Light & weather',['afterglow','aurora','bokeh','fireflies','snow','snowflake','stars']],
  ['Animated scenes',['alien','another','forest','fort','magical','mountain','underwater','urban']]
 ];
 for(const id of ['backdrop','taipei-gridBackdrop','sendai-ribbon','bx-option-colors']){
  const select=document.getElementById(id),value=select.value;
  const local=id==='sendai-ribbon'||id==='bx-option-colors';
  const grouped=new Map();
  for(const option of select.options){
   const key=option.value;
   const kind=key==='live-contours'||local&&key==='contours'?'flow':
    local&&key==='on'?'ribbon':key.replace(/^(wall-|live-)/,'');
   const group=sections.find(([,keys])=>keys.includes(kind))||['Other',[]];
   if(!grouped.has(group[0]))grouped.set(group[0],[]);
   grouped.get(group[0]).push({option,order:group[1].indexOf(kind)});
  }
  const fragment=document.createDocumentFragment();
  for(const [name] of [...sections,['Other']]){
   const items=grouped.get(name);if(!items)continue;
   const group=document.createElement('optgroup');group.label=name;
   for(const {option} of items.sort((a,b)=>a.order-b.order))group.append(option);
   fragment.append(group);
  }
  select.replaceChildren(fragment);select.value=value;
 }
}

// Keep the last rendered frame during a burst. Use a deadline rather than a
// restart timer so visibility, dialogs and reduced motion still own playback.
let browseLayout='',lastBrowse=-Infinity,holdBackdropUntil=0;
function noteBrowseMotion(repeating=false){
 const now=performance.now();
 if(browseLayout!==presentation)holdBackdropUntil=0;
 if(repeating||(browseLayout===presentation&&now-lastBrowse<180)){
  holdBackdropUntil=now+180;
  if(presentation==='dashboard'&&holdLiveEffect(dashboardOptions.colors))durangoSky.holdForNavigation()
 }
 lastBrowse=now;browseLayout=presentation
}
function holdLiveEffect(mode){
 // Snow was cheap on the Portal. Bokeh only paid off on Sendai's own canvas.
 return mode!=='snow'&&mode!=='snowflake'&&(mode!=='bokeh'||presentation==='sendai')
}
function backdropHeld(mode){
 return browseLayout===presentation&&performance.now()<holdBackdropUntil&&holdLiveEffect(mode)
}

// One full-size surface, with small samples only while visible in Appearance.
const liveBackdrop=(()=>{
 let frame=0,last=0,phase=0,active,base,accent,light;
 const samples=new Map();
 const visible=new Set();
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
  schedule();
 });
 function surface(image,width,height){
  const canvas=el('canvas');
  canvas.width=width;canvas.height=height;canvas.hidden=true;
  canvas.setAttribute('aria-hidden','true');
  image.after(canvas);
  return canvas;
 }
 function sample(image,key){
  let canvas=samples.get(image);
  if(!canvas&&!Object.hasOwn(liveEffects,key))return;
  if(!canvas){
   canvas=surface(image,360,202);canvas.className=image.className;
   observer.observe(canvas);samples.set(image,canvas);
  }
  canvas.hidden=!Object.hasOwn(liveEffects,key);
  if(canvas.hidden)return;
  canvas.dataset.scene=key;
  const sendai=presentation==='sendai'&&!Object.hasOwn(abstractEffects,key);
  canvas.style.background=sendai?getComputedStyle(document.body).backgroundImage:'';
  canvas.style.opacity=sendai?'1':image.style.opacity;canvas.style.filter=sendai?'none':image.style.filter;
  paint(canvas,key);schedule();
 }
 function paint(canvas,key,phaseTime=phase){
  const mode=liveEffects[key],c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  if(Object.hasOwn(abstractEffects,key)){paintAbstract(c,key,phaseTime);return}
  if(presentation==='sendai'){
   if(Object.hasOwn(skyEffects,mode))paintSky(c,mode,phaseTime,[125,208,255],null);
   else paintWaves(c,mode,phaseTime*.46,sendaiOptions.intensity);
   return;
  }
  if(Object.hasOwn(skyEffects,mode))paintSky(c,mode,phaseTime,accent,base);
  else{
   paintWaves(c,mode,phaseTime*.46);
   if(light){
    c.save();c.globalCompositeOperation='source-in';c.fillStyle='rgb('+accent+')';
    c.fillRect(0,0,canvas.width,canvas.height);c.restore();
   }
  }
 }
 function schedule(){
  if(!frame&&(active||visible.size)&&!document.hidden&&backgroundActive&&!durangoMotion.matches)frame=requestAnimationFrame(tick);
 }
 let paused=false;
 function tick(now){
  frame=0;
  if(!paused&&active&&!active.hidden&&backdropHeld(liveEffects[active.dataset.scene])){
   last=now;return schedule()
  }
  const elapsed=last?Math.min(100,now-last):50;
  if(elapsed<(paused?50:32))return schedule();
  last=now;phase+=elapsed*.001;
  if(!paused&&active&&!active.hidden)paint(active,active.dataset.scene);
  else if(paused&&visible.size&&$('#settings-dialog').open&&!document.querySelector('dialog[open]:not(#settings-dialog)')){
   for(const canvas of visible)if(!canvas.hidden)paint(canvas,canvas.dataset.scene);
  }else{last=0;return;}
  schedule();
 }
 function sync(key){
  cancelAnimationFrame(frame);frame=last=0;
  // Taipei resyncs on each shelf change, even for the same effect.
  const retain=active&&!active.hidden&&active.dataset.scene===key&&!paused&&backdropHeld(liveEffects[key]);
  if(active)active.hidden=true;
  for(const canvas of samples.values())canvas.hidden=true;
  const live=Object.hasOwn(liveEffects,key);
  if(!live&&!(presentation==='taipei'&&[backdrop,taipeiOptions.gridBackdrop].some(k=>Object.hasOwn(liveEffects,k))))return;
  const image=$('#custom-backdrop');
  if(!active){active=surface(image,960,540);active.id='live-backdrop';}
  const style=getComputedStyle(document.body);
  const read=name=>style.getPropertyValue(name).trim();
  const channels=hex=>[0,2,4].map(i=>parseInt(hex.slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3').slice(i,i+2),16));
  base=read(presentation==='taipei'?'--taipei-paper':'--bg')||'#101824';
  accent=channels(read(presentation==='taipei'?'--taipei-title':'--accent'));
  if(!accent.every(Number.isFinite))accent=[70,156,230];
  const [r,g,b]=channels(base);
  light=r*.213+g*.715+b*.072>140;
  if(live&&backgroundActive&&!document.hidden){
   active.dataset.scene=key;active.style.opacity=image.style.opacity;
   if(!retain)paint(active,key);
   active.hidden=false;schedule();
  }
 }
 function pause(){
  paused=!!document.querySelector('dialog[open]:not(#preset-audition)');schedule();
 }
 function init(){
  const dialogs=new MutationObserver(pause);
  for(const d of document.querySelectorAll('dialog'))dialogs.observe(d,{attributes:true,attributeFilter:['open']});
  pause();
  durangoMotion.addEventListener('change',syncCustomBackground);
  new MutationObserver(()=>{if(active)syncCustomBackground()}).observe(document.body,{attributes:true,attributeFilter:['data-palette']});
 }
 return {sync,sample,init,get phase(){return phase},preview:paint};
})();
// A single color matrix remaps luminance, without blur or extra artwork layers.
function updateBackgroundPalette(){
 const style=getComputedStyle(document.body),parse=name=>{const hex=style.getPropertyValue(name).trim().replace('#','');return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);};
 let low=parse('--bg'),high=parse('--accent');if(presentation==='taipei'){low=parse('--taipei-paper');high=parse('--taipei-title');}const luma=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
 if(luma(low)>luma(high))[low,high]=[high,low];
 const matrix=low.flatMap((v,i)=>{const delta=high[i]-v;return [.2126*delta,.7152*delta,.0722*delta,0,v];});
 matrix.push(0,0,0,1,0);$('#background-palette-matrix').setAttribute('values',matrix.join(' '));
}
function setBackgroundColor(value){backgroundColor=['muted','palette'].includes(value)?value:'original';applyBackdropTreatment();$('#background-color').value=backgroundColor;updateBackgroundPalette();syncPreviewBackdrop();persist();}
// One stationary image layer; never rebuild it when the selected game changes.
let backgroundColor='original',backgroundDim=60,backgroundInfo={url:'',name:''},backgroundActive=true;
function setBackgroundDim(value){backgroundDim=Math.max(0,Math.min(100,Number.isFinite(Number(value))?Number(value):60));$('#background-dim').value=backgroundDim;$('#background-dim-value').textContent=backgroundDim+'%';applyBackdropTreatment();if(typeof syncPreviewBackdrop==='function')syncPreviewBackdrop();persist();}
function applyBackdropTreatment(){
 const grid=presentation==='taipei'&&taipeiShelf;
 document.body.dataset.backgroundColor=grid?taipeiOptions.gridColor:backgroundColor;
 $('#custom-backdrop').style.opacity=String(1-(grid?taipeiOptions.gridDim:backgroundDim)/100);
 if($('#live-backdrop'))$('#live-backdrop').style.opacity=$('#custom-backdrop').style.opacity;
}
// Keep the saved choice for the next layout that offers the backdrop picker.
function supportsBackdrop(layout){
 if(layout==='dashboard')return dashboardOptions.colors==='custom';
 return !['bend','brussels','flagstaff','osaka','monterey','cannes','sendai','florence','hongkong','ithaca','manhattan','portland','redmond','rochester','sanfrancisco','seattle','sedona','tacoma'].includes(layout);
}
function syncCustomBackground(){
 const wallpaper=wallpaperKey(presentation==='dashboard'?dashboardOptions.colors:presentation==='sendai'?sendaiOptions.ribbon:null);
 const categoryBackdrop=wallpaper||(supportsBackdrop(presentation)?backdrop:'flat');
 applyBackdropTreatment();
 const categoryEffects=Boolean(liveEffects[categoryBackdrop]||builtinBackgrounds[categoryBackdrop]||categoryBackdrop==='custom');
 const gridChoice=presentation==='taipei'?taipeiOptions.gridBackdrop:'flat';
 const gridEffects=Boolean(liveEffects[gridChoice]||builtinBackgrounds[gridChoice]||gridChoice==='custom');
 $('#taipei-slot-colors').hidden=$('#taipei-slot-dim').hidden=!categoryEffects;
 $('#taipei-grid-effects').hidden=!gridEffects;
 const activeBackdrop=presentation==='taipei'&&taipeiShelf?gridChoice:categoryBackdrop;
 document.body.dataset.backdrop=activeBackdrop;
 syncAfterglow(activeBackdrop,categoryBackdrop,gridChoice);
 liveBackdrop.sync(activeBackdrop);
 const builtIn=builtinBackgrounds[activeBackdrop],image=$('#custom-backdrop'),url=builtIn?'backgrounds/'+builtIn.file:activeBackdrop==='custom'?backgroundInfo.url:'',enabled=!!url&&backgroundActive&&!document.hidden;
 const custom=categoryBackdrop==='custom'||gridChoice==='custom';
 $('#custom-background-controls').hidden=!(categoryEffects||gridEffects);$('#custom-background-file').hidden=!custom;$('#mountain-credit').hidden=!builtIn;$('#mountain-credit').textContent=builtIn?.credit||'';$('#background-file-name').textContent=backgroundInfo.name||'No image selected';$('#background-remove').disabled=!backgroundInfo.url;
 image.hidden=!enabled;
 if(enabled){if(image.getAttribute('src')!==url)image.src=url;}
 else image.removeAttribute('src');if(typeof syncPreviewBackdrop==='function')syncPreviewBackdrop();
}
function refreshCustomBackground(){try{backgroundInfo=native?.backgroundSettings?JSON.parse(native.backgroundSettings()):{url:'',name:''}}catch{backgroundInfo={url:'',name:''}}syncCustomBackground();}
function initCustomBackground(value){
 liveBackdrop.init();
 setBackgroundColor(value.backgroundColor);setBackgroundDim(value.backgroundDim??60);refreshCustomBackground();
 $('#background-choose').onclick=()=>{if(native?.chooseBackground)native.chooseBackground();else toast('Choose a background in the Android app')};
 $('#background-remove').onclick=()=>native?.clearBackground?.();
 $('#background-color').onchange=e=>{setBackgroundColor(e.target.value);effect('select')};
 $('#background-dim').oninput=e=>setBackgroundDim(e.target.value);
 $('#custom-backdrop').onerror=()=>{$('#custom-backdrop').hidden=true;toast('Could not display this background. Choose a different image.');};
 document.addEventListener('visibilitychange',syncCustomBackground);
}
window.onNativePause=()=>{finishCopenhagenDrag(true);if(pinDrag)finishPinDrag(true);backgroundActive=false;syncCustomBackground();sendaiBackground.sync();durangoSky.sync();};
function resumeCustomBackground(){backgroundActive=true;syncCustomBackground();sendaiBackground.sync();durangoSky.sync();syncSystemBarColor();}
