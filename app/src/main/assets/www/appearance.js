const builtinAppearancePresets=[{"name":"Boxer","values":{"dashboardOptions":{"density":"balanced","colors":"orbit","animation":"standard","source":"green","brightness":"normal","fit":"on","motion":"on","dots":"touch","startup":"home","sidebar":"off","immersive":"on","captions":"off","accent":"green","tiles":"auto","hints":"always","custom":"#91ff99","collapsed":false},"presentation":"dashboard","palette":"graphite","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"outline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"soft","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"soft","titleWeight":"medium","coverShadow":"off"}},{"name":"After Hours","values":{"presentation":"oxford","palette":"midnight","typography":"clean","coverGlow":false,"backdrop":"fireflies","selectionStyle":"underline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"soft","titleWeight":"regular","coverShadow":"off","backgroundColor":"original","backgroundDim":75}},{"name":"Fan Favorite","values":{"presentation":"venice","palette":"terracotta","typography":"outfit","coverGlow":false,"backdrop":"flat","selectionStyle":"underline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"soft","coverBrightness":"even","menuButtons":"selected","coverBorder":"hairline","interfaceContrast":"soft","titleWeight":"medium","backgroundColor":"original","backgroundDim":60,"coverShadow":"off"}},{"name":"Folio Nova","values":{"presentation":"vienna","palette":"parchment","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"underline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"space","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"soft","titleWeight":"bold","backgroundColor":"original","backgroundDim":60,"coverShadow":"soft"}},{"name":"Full House","values":{"presentation":"copenhagen","palette":"felt","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"outline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"soft","coverBrightness":"even","menuButtons":"selected","coverBorder":"hairline","interfaceContrast":"soft","titleWeight":"medium","coverShadow":"crisp","backgroundColor":"original","backgroundDim":60}},{"name":"iTomes","values":{"presentation":"cupertino","palette":"graphite","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"underline","artFit":"cover","size":"comfortable","cupertinoReflections":"classic","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"below","viennaSeparators":"space","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"hairline","interfaceContrast":"soft","titleWeight":"medium","coverShadow":"off"}},{"name":"Launchbiz","values":{"presentation":"library","alexandriaOptions":{"density":"Standard","pinned":false},"palette":"graphite","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"outline","artFit":"cover","size":"compact","cupertinoReflections":"classic","cupertinoSpacing":"compact","berlinCoverSize":94.12526293442204,"kyotoTitlePlacement":"below","cupertinoTitlePlacement":"below","viennaSeparators":"space","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"hairline","interfaceContrast":"crisp","titleWeight":"medium","coverShadow":"soft"}},{"name":"Minuet","values":{"presentation":"ulm","palette":"graphite","typography":"nunito","coverGlow":false,"backdrop":"flat","selectionStyle":"outline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"crisp","titleWeight":"medium","ulmArtwork":true,"backgroundColor":"original","backgroundDim":60,"coverShadow":"off"}},{"name":"Niagaramond","values":{"presentation":"oxford","palette":"parchment","typography":"editorial","coverGlow":false,"backdrop":"flat","selectionStyle":"underline","artFit":"cover","size":"comfortable","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":120,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"space","coverCorners":"soft","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"soft","titleWeight":"regular","coverShadow":"soft"}},{"name":"Playrite","values":{"presentation":"berlin","palette":"midnight","typography":"clean","coverGlow":false,"backdrop":"flat","selectionStyle":"outline","artFit":"cover","size":"compact","cupertinoReflections":"subtle","cupertinoSpacing":"airy","berlinCoverSize":144,"kyotoTitlePlacement":"above","cupertinoTitlePlacement":"above","viennaSeparators":"lines","coverCorners":"square","coverBrightness":"even","menuButtons":"selected","coverBorder":"none","interfaceContrast":"crisp","titleWeight":"bold","coverShadow":"soft"}},{"name":"Title Commander","values":{"preserveOtherSettings":true,"presentation":"cambridge","typography":"computer","palette":"commander","titleWeight":"regular","interfaceContrast":"crisp","cambridgeArtwork":true,"artFit":"cover","coverCorners":"square","coverBorder":"hairline","coverGlow":false,"backdrop":"flat","coverShadow":"off"}}];
// One built-in preset. Preview and Apply both use the last mode selected on Kyoto's dock.
let smitchishDark=false;
function smitchishMode(dark){
 return {palette:dark?'graphite':'daylight',backdrop:dark?'gradient':'flat',
  coverGlow:false,interfaceContrast:dark?'crisp':'soft'};
}
function smitchishValues(dark){
 return {presentation:'kyoto',typography:'outfit',kyotoTitlePlacement:'below',coverShadow:'soft',
  selectionStyle:'outline',artFit:'cover',size:'comfortable',coverCorners:'soft',coverBrightness:'even',
  menuButtons:'selected',coverBorder:'none',titleWeight:'medium',backgroundDim:60,backgroundColor:'original',
  ...smitchishMode(dark)};
}
builtinAppearancePresets.push({name:'Smitchish',get values(){return {...smitchishValues(smitchishDark),soundScheme:'pop'}}});
let coverShadow='off';
builtinAppearancePresets.push({name:'MyNameIsMUD',values:{...builtinAppearancePresets[0].values,presentation:'abbotsford',typography:'ibmvga',terminalPalette:'ansi',backdrop:'flat',titleWeight:'regular'}});
let coverBorder='none',interfaceContrast='soft',titleWeight='medium';
let coverCorners='soft',coverBrightness='dimmed',menuButtons='all',menuTouchId=null,appearancePresets=[];
builtinAppearancePresets.push({name:'Hyperstack',values:{...builtinAppearancePresets[0].values,presentation:'paloalto',typography:'clean',palette:'platinum',backdrop:'flat',titleWeight:'regular',coverCorners:'square',coverBorder:'hairline',interfaceContrast:'crisp',artFit:'cover'}});

builtinAppearancePresets.push({name:'Experience',values:{...builtinAppearancePresets[0].values,presentation:'redmond',palette:'luna',typography:'winetahoma',coverCorners:'square',coverBorder:'none',titleWeight:'regular',coverGlow:false,backdrop:'flat',coverShadow:'off'}});

// Appearance stays independent of palette and layout. Only the selected image is sampled.
let viennaSeparators='lines';
let backdrop='flat',selectionStyle='outline';
let typography='computer',coverGlow=true,cupertinoReflections='subtle',cupertinoSpacing='airy',berlinCoverSize=120,kyotoTitlePlacement='above',cupertinoTitlePlacement='above';
const glowColors=new Map();let glowTimer=0,glowCard=null,hoverGlowCard=null;
let customFontInfo={},customFontFace=null,customFontRequest=0;
function refreshCustomFont(){try{customFontInfo=native?.customFontSettings?JSON.parse(native.customFontSettings()):{}}catch{customFontInfo={}}$('#custom-font-name').textContent=customFontInfo.name||'No font selected';}
function chooseCustomFont(){if(native?.chooseCustomFont)native.chooseCustomFont();else toast('Choose a font in the Android app');}
async function loadCustomFont(info,candidate=false){
 const request=++customFontRequest;
 try{
  if(!/^font\/[a-f0-9-]{36}\.(ttf|otf)$/.test(info.url||''))throw Error('Choose a custom font first');
  const face=new FontFace('WayfinderCustom'+request,'url("'+info.url+'")');await face.load();
  if(request!==customFontRequest){if(candidate)native?.discardCustomFont?.(info.file);return;}
  if(candidate&&!native.acceptCustomFont(info.file))throw Error('Could not save the font');
  document.fonts.add(face);if(customFontFace)document.fonts.delete(customFontFace);customFontFace=face;customFontInfo=info;
  document.body.style.setProperty('--custom-font-family','"'+face.family+'",sans-serif');
  typography='custom';$('#typography').value=typography;$('#custom-font-controls').hidden=false;$('#custom-font-name').textContent=info.name||'Custom font';
  refreshApplicableAppearanceControls();sizePresentation();persist();if(candidate)toast('Custom font applied');
 }catch(e){if(candidate)native?.discardCustomFont?.(info.file);if(request===customFontRequest){$('#typography').value=typography;toast(e.message==='Choose a custom font first'?e.message:'Could not load this font. Try another TTF or OTF file.');}}
}
function setTypography(value){
 if(value==='exo2')value='clean';
 if(value==='custom'){refreshCustomFont();if(customFontInfo.url){loadCustomFont(customFontInfo);return;}value='clean';toast('Choose a custom font to use this preset');}
 customFontRequest++;typography=['caslon','system','gamepocket','computer','editorial','clean','spacegrotesk','outfit','oxanium','spacemono','ibmplexsans','ibmvga','nunito','winetahoma','oswald','go'].includes(value)?value:'computer';$('#typography').value=typography;$('#custom-font-controls').hidden=true;refreshApplicableAppearanceControls();if(presentation==='tacoma')requestAnimationFrame(tacomaMarquee);persist();
}

function setCoverGlow(value){coverGlow=value!==false;syncAppearanceStyles();$('#cover-glow').value=coverGlow?'subtle':'off';queueCoverGlow();persist();}
function queueCoverGlow(){clearTimeout(glowTimer);glowTimer=setTimeout(()=>{updateCoverGlow();updateAppearancePreview();syncCupertinoPreviewAppearance()},100);}
function coverColor(img){
 const key=img.currentSrc||img.src;if(glowColors.has(key))return glowColors.get(key);
 if(!img.complete||!img.naturalWidth)return null;
 try{
  const canvas=document.createElement('canvas');canvas.width=12;canvas.height=18;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,12,18);
  const pixels=ctx.getImageData(0,0,12,18).data,buckets=new Map();
  for(let i=0;i<pixels.length;i+=4){const r=pixels[i],g=pixels[i+1],b=pixels[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(pixels[i+3]<128||hi<45||lo>225)continue;
   const weight=.15+(hi-lo)/255,key=[r>>5,g>>5,b>>5].join(',');const item=buckets.get(key)||{weight:0,r:0,g:0,b:0};item.weight+=weight;item.r+=r*weight;item.g+=g*weight;item.b+=b*weight;buckets.set(key,item);
  }
  const best=[...buckets.values()].sort((a,b)=>b.weight-a.weight)[0];if(!best)return null;
  const rgb=[best.r,best.g,best.b].map(v=>Math.round(v/best.weight));const boost=Math.max(1,200/Math.max(...rgb));const color=rgb.map(v=>Math.min(255,Math.round(v*boost))).join(',');
  if(glowColors.size>=128)glowColors.delete(glowColors.keys().next().value);glowColors.set(key,color);return color;
 }catch{return null;}
}
function updateCoverGlow(){
 syncAfterglowColor();
 if(presentation==='dashboard')syncDashboardBackdrop();
 if(presentation==='hongkong')return;if(isShowcase()){syncShowcaseCover();return;}if(presentation==='sedona'){syncSedonaCover();return;}if(presentation==='bath'){syncBathCover();return;}if(presentation==='paloalto'){syncPaloaltoCover();return;}if(presentation==='cambridge'){syncCambridgeCover();return;}if(presentation==='ulm'){syncUlmCoverAppearance();return;}
 const grid=$('#grid');if(grid.classList.contains('fluid-motion'))return;
 const carousel=['tokyo','dashboard','kyoto','cupertino','vienna','prague','copenhagen','oxford','berlin','venice'].includes(presentation);
 const selected=carousel?grid.querySelector('.presentation-selected'):(document.body.dataset.input!=='controller'&&hoverGlowCard?.isConnected?hoverGlowCard:document.activeElement?.closest('#grid .game')||grid.querySelector('.controller-selected')||grid.querySelector('.game'));
 if(glowCard!==selected){glowCard?.classList.remove('glow-selected');glowCard=selected;if(selected)selected.classList.add('glow-selected');}
 const preview=$('#catalogue-art');const img=presentation==='oxford'?preview:selected?.querySelector('.cover img');
 const color=img?coverColor(img):null;
 if(document.body.dataset.backdrop==='gradient'){const layer=$('#soft-gradient'),rgb=color||'128,128,128';if(layer.style.getPropertyValue('--backdrop-rgb')!==rgb)layer.style.setProperty('--backdrop-rgb',rgb);if($('#settings-dialog').open)$('#appearance-preview').style.setProperty('--backdrop-rgb',rgb);}
 if(selected){if(color)selected.style.setProperty('--cover-glow-rgb',color);else selected.style.removeProperty('--cover-glow-rgb');}
 preview.classList.toggle('glow-selected',(presentation==='oxford')&&!!selected);
 if(color)preview.style.setProperty('--cover-glow-rgb',color);else preview.style.removeProperty('--cover-glow-rgb');
}
function setAtmosphere(background,selection){
 // Retire the experimental layered renderer; preserve the same scene and controls.
 if(background==='fortlayers')background='fort';
 backdrop=Object.hasOwn(liveEffects,background)||Object.hasOwn(builtinBackgrounds,background)||['gradient','custom','afterglow'].includes(background)?background:'flat';selectionStyle=['outline','underline','glow'].includes(selection)?selection:'outline';
 syncAppearanceStyles();
 $('#backdrop').value=backdrop;$('#selection-style').value=selectionStyle;syncCustomBackground();queueCoverGlow();persist();
}
function setViennaSeparators(value){viennaSeparators=value==='space'?'space':'lines';document.body.dataset.viennaSeparators=viennaSeparators;$('#vienna-separators').value=viennaSeparators;persist();}
function migrateRetiredAppearance(value){return value.presentation==='losangeles'?{...value,...smitchishValues(true)}:value;}
function initAppearance(value){
 // Only upgrade the old dark defaults once. Honor a manually re-enabled glow on later launches.
 if(!value.smitchishSoftFocus && value.presentation==='kyoto' && value.palette==='graphite' &&
    value.typography==='outfit' && value.backdrop==='gradient' && value.selectionStyle==='outline' &&
    value.interfaceContrast==='crisp' && value.coverGlow===true){
  value={...value,coverGlow:false};
 }
 smitchishDark=value.presentation==='kyoto'&&['graphite','daylight'].includes(value.palette)
  ?value.palette==='graphite':value.smitchishDark===true;
 setRainOptions(value.rainOptions);setTokyoOptions(value.tokyoOptions,value.afterglowOptions);setKyotoOptions(value.kyotoOptions);
 setPragueOptions(value.pragueOptions);alexandria.configure(value.alexandriaOptions);setDashboardOptions(value.dashboardOptions,false);
 monterey.configure(value.montereyOptions);osaka.configure(value.osakaOptions);flagstaff.setSky(value.flagstaffSky);setBrusselsOptions(value.brusselsOptions,false);setGalleryWall(value.galleryWall,false);setRochesterOptions(value.rochesterOptions,false);setSedonaOptions(value.sedonaOptions,false);setBendLight(value.bendLight,false);setBendShelves(value.bendShelfCount,false);setTaipeiOptions({gridDim:value.backgroundDim??60,gridColor:value.backgroundColor??'original',...value.taipeiOptions},false);setCannesOptions(value.cannesOptions,false);setSendaiOptions(value.sendaiOptions,false);setChicagoOptions(value.chicagoOptions,false);
 setCognateOptions(value.cognateOptions);hongkongRecent=value.hongkongRecent===true;setHongKongOptions(value.hongkongView,value.hongkongTone,false);
 setTerminalPalette(value.terminalPalette,false);
 setCambridgeArtwork(value.cambridgeArtwork,false);setUlmLarge(value.ulmLarge);setUlmArtwork(value.ulmArtwork,false);
 setCoverShadow(value.coverShadow);
 $('#cover-shadow').onchange=e=>{setCoverShadow(e.target.value);effect('select')};
 setLightAppearance(value.coverBorder,value.interfaceContrast,value.titleWeight);
 for(const id of ['cover-border','interface-contrast','title-weight'])$('#'+id).onchange=()=>{setLightAppearance($('#cover-border').value,$('#interface-contrast').value,$('#title-weight').value);effect('select');};
 initCustomBackground(value);
 appearancePresets=Array.isArray(value.appearancePresets)?value.appearancePresets.filter(p=>p&&typeof p.name==='string'&&p.values&&typeof p.values==='object').slice(0,10):[];
 for (const preset of appearancePresets) {
  const values=preset.values;
  values.soundScheme??=legacySoundScheme(values);
  if(values.soundScheme==='soft'){values.soundScheme='standard';values.quietTerminal=true}
  if(values.dashboardOptions)delete values.dashboardOptions.sounds;
  if(values.sendaiOptions)delete values.sendaiOptions.sounds;
  const options = values.sendaiOptions;
  if (options) preset.values.sendaiOptions={...sendaiDefaults,...options,ribbon:sendaiEffect(options.ribbon)};

 }
 setCoverOptions(value.coverCorners,value.coverBrightness,value.menuButtons);refreshPresets();
 $('#cover-corners').onchange=$('#cover-brightness').onchange=$('#menu-buttons').onchange=()=>{setCoverOptions($('#cover-corners').value,$('#cover-brightness').value,$('#menu-buttons').value);effect('select')};
 $('#preset-save').onclick=saveAppearancePreset;$('#preset-apply').onclick=applyAppearancePreset;$('#preset-preview').onclick=auditionAppearancePreset;$('#audition-keep').onclick=()=>finishAppearanceAudition(true);$('#audition-revert').onclick=()=>finishAppearanceAudition(false);$('#preset-audition').addEventListener('cancel',e=>{e.preventDefault();finishAppearanceAudition(false)});$('#preset-delete').onclick=deleteAppearancePreset;
 $('#appearance-presets').onchange=()=>{$('#preset-name').value=$('#appearance-presets').value;refreshPresetButtons()};

 setViennaSeparators(value.viennaSeparators);$('#vienna-separators').onchange=e=>{setViennaSeparators(e.target.value);effect('select')};
 setAtmosphere(value.backdrop,value.selectionStyle);
 $('#backdrop').onchange=$('#selection-style').onchange=()=>{setAtmosphere($('#backdrop').value,$('#selection-style').value);if(backdrop==='custom'&&!backgroundInfo.url)$('#background-choose').click();effect('select')};
 berlinCoverSize=Math.max(64,Math.min(200,Number(value.berlinCoverSize)||120));kyotoTitlePlacement=value.kyotoTitlePlacement==='below'?'below':'above';cupertinoTitlePlacement=value.cupertinoTitlePlacement==='below'?'below':'above';
 refreshLayoutControls();
 $('#berlin-cover-size').oninput=e=>setBerlinCoverSize(e.target.value);
 $('#title-placement').onchange=e=>{if(presentation==='kyoto')kyotoTitlePlacement=e.target.value;else cupertinoTitlePlacement=e.target.value;refreshLayoutControls();sizePresentation();persist();effect('select')};
 setTypography(value.typography);setCoverGlow(value.coverGlow);setCupertinoOptions(value.cupertinoReflections,value.cupertinoSpacing);
 $('#cupertino-reflections').onchange=$('#cupertino-spacing').onchange=()=>{setCupertinoOptions($('#cupertino-reflections').value,$('#cupertino-spacing').value);effect('select')};
 const sample=$('.appearance-sample img');sample.hidden=true;sample.addEventListener('load',()=>{sample.hidden=false;updateAppearancePreview(false);$('#appearance-preview').style.setProperty('--cover-glow-rgb',coverColor(sample)||'150,160,150')});sample.addEventListener('error',()=>{sample.hidden=true;sample.closest('.appearance-sample').hidden=true;$('#appearance-preview>p').textContent='No artwork to preview'});
 new MutationObserver(()=>{updateAppearancePreview();syncCupertinoPreviewAppearance()}).observe(document.body,{attributes:true,attributeFilter:['data-cover-shadow','data-cover-shadow-active','data-cover-border','data-cover-corners','data-cover-glow','data-art-fit','data-palette','data-presentation','data-backdrop','data-background-color','data-selection-style','data-cover-brightness','data-title-weight','data-boxer-captions','data-boxer-dots','data-menu-buttons','data-boxer-colors','style']});
 window.addEventListener('resize',updateAppearancePreview);
 const coverResize=new ResizeObserver(()=>{if($('#settings-dialog').open)updateAppearancePreview()});
 for(const cover of document.querySelectorAll('#main img'))coverResize.observe(cover);
 new MutationObserver(()=>{refreshCupertinoControls();refreshApplicableAppearanceControls();updateAppearancePreview();if(!$('#settings-dialog').open)document.querySelectorAll('.preview-backdrop,.tp-preview-bg').forEach(image=>image.removeAttribute('src'))}).observe($('#settings-dialog'),{attributes:true,attributeFilter:['open']});
 refreshCustomFont();$('#custom-font-choose').onclick=chooseCustomFont;$('#typography').onchange=e=>{if(e.target.value==='custom'){refreshCustomFont();if(customFontInfo.url)setTypography('custom');else{$('#typography').value=typography;chooseCustomFont();}}else setTypography(e.target.value);effect('select')};$('#cover-glow').onchange=e=>setCoverGlow(e.target.value==='subtle');
 const grid=$('#grid');new MutationObserver(queueCoverGlow).observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['class','src']});
 $('#catalogue-art').addEventListener('load',queueCoverGlow);grid.addEventListener('load',queueCoverGlow,true);grid.addEventListener('focusin',queueCoverGlow);
 grid.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&document.body.dataset.input!=='controller'){hoverGlowCard=e.target.closest('.game');queueCoverGlow();}});
 grid.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY)){document.body.dataset.input='pointer';const card=e.target.closest('.game');if(hoverGlowCard!==card){hoverGlowCard=card;queueCoverGlow();}}});
 grid.addEventListener('pointerleave',()=>{hoverGlowCard=null;queueCoverGlow();});
}

function cupertinoPitch(){return cupertinoSpacing==='airy'?.82:.63;}
function cupertinoGap(){return cupertinoSpacing==='airy'?64:42;}
function setCupertinoOptions(reflections,spacing){
 stopCarouselMotion();cupertinoReflections=['off','subtle','classic'].includes(reflections)?reflections:'subtle';cupertinoSpacing=spacing==='compact'?'compact':'airy';
 document.body.dataset.cupertinoReflections=cupertinoReflections;document.body.dataset.cupertinoSpacing=cupertinoSpacing;
 document.body.style.setProperty('--cupertino-pitch',cupertinoPitch());document.body.style.setProperty('--cupertino-gap',cupertinoGap()+'px');
 $('#cupertino-reflections').value=cupertinoReflections;$('#cupertino-spacing').value=cupertinoSpacing;refreshCupertinoControls();if(presentation==="cupertino")sizePresentation();persist();
}
function refreshCupertinoControls(){
 refreshLayoutControls();
 const section=$('#cupertino-options');section.hidden=presentation!=='cupertino';if(section.hidden||!$('#settings-dialog').open)return;
 const preview=$('#cupertino-preview'),index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 preview.replaceChildren();
 for(let offset=-2;offset<=2;offset++){
  const g=filtered[index+offset];const tile=el('div','cupertino-preview-tile');tile.style.setProperty('--preview-offset',offset);tile.style.setProperty('--preview-side',Math.sign(offset));tile.style.setProperty('--preview-distance',Math.abs(offset));tile.style.zIndex=3-Math.abs(offset);tile.style.transform=flowTransform(offset,80,false);
  if(g){const img=el('img');img.src=g.image;img.alt='';tile.append(img);}else tile.classList.add('preview-placeholder');
  if(!offset)tile.classList.add('preview-selected');preview.append(tile);
 }
 $('#cupertino-preview-caption').textContent=filtered[index]?.title||'Preview · add games to see your covers here';syncCupertinoPreviewAppearance();syncPreviewBackdrop();
}

function refreshLayoutControls(){
 $('#rain-options').hidden=presentation!=='seattle';
 $('#tokyo-options').hidden=presentation!=='tokyo';
 $('#dashboard-options').hidden=presentation!=='dashboard';
 $('#mt-options').hidden=presentation!=='monterey';
 $('#os-options').hidden=presentation!=='osaka';
 $('#fs-options').hidden=presentation!=='flagstaff';
 $('#brussels-options').hidden=presentation!=='brussels';
 $('#chicago-options').hidden=presentation!=='portland';
 $('#taipei-options').hidden=presentation!=='taipei';$('#cannes-options').hidden=presentation!=='cannes';$('#sendai-options').hidden=presentation!=='sendai';
 $('#blade-options').hidden=presentation!=='bellevue';if(presentation==='bellevue')blades.controls();
 $('#florence-options').hidden=presentation!=='florence';
 $('#rochester-options').hidden=presentation!=='rochester';
 $('#sedona-options').hidden=presentation!=='sedona';
 $('#bend-options').hidden=presentation!=='bend';
 $('#hongkong-options').hidden=presentation!=='hongkong';
 $('#cambridge-options').hidden=presentation!=='cambridge';$('#ulm-options').hidden=presentation!=='ulm';$('#prague-options').hidden=presentation!=='prague';
 $('#vienna-options').hidden=presentation!=='vienna';
 const carousel=presentation==='kyoto'||presentation==='cupertino';
 $('#kyoto-options').hidden=presentation!=='kyoto';
 $('#title-placement-options').hidden=!carousel;$('#berlin-options').hidden=presentation!=='berlin';
 const placement=presentation==='kyoto'?kyotoTitlePlacement:cupertinoTitlePlacement;
 document.body.dataset.titlePlacement=carousel?placement:'above';$('#title-placement').value=placement;
 $('#berlin-cover-size').value=berlinCoverSize;
 refreshApplicableAppearanceControls();
}
function setBerlinCoverSize(value,save=true){
 berlinCoverSize=Math.max(64,Math.min(200,Number(value)||120));$('#berlin-cover-size').value=berlinCoverSize;
 if(presentation==='berlin')renderBerlin();if(save)persist();
}

function setCoverOptions(corners,brightness,menus){
 coverCorners=['square','soft','rounded'].includes(corners)?corners:'soft';coverBrightness=brightness==='even'?'even':'dimmed';menuButtons=menus==='selected'?'selected':'all';
 syncAppearanceStyles();
 if(presentation==='cupertino'){
  const current=$('#grid .presentation-selected');
  if(current?.dataset.carouselIndex!==undefined){
   const index=Number(current.dataset.carouselIndex);
   for(const b of document.querySelectorAll('#grid .game[data-carousel-index]'))flowShade(b,Math.abs(Number(b.dataset.carouselIndex)-index))
  }
 }
 $('#cover-corners').value=coverCorners;$('#cover-brightness').value=coverBrightness;$('#menu-buttons').value=menuButtons;persist();
}
function appearanceSnapshot(){return {pragueOptions:{...pragueOptions},alexandriaOptions:alexandria.settings(),soundScheme,quietTerminal,dashboardOptions:{...dashboardOptions},montereyOptions:monterey.prefs(),osakaOptions:osaka.prefs(),flagstaffSky:flagstaff.sky,brusselsOptions:{...brusselsOptions},taipeiOptions:{...taipeiOptions},cannesOptions:{...cannesOptions},sendaiOptions:{...sendaiOptions},rainOptions:{...rainOptions},tokyoOptions:{...tokyoOptions},afterglowOptions:{...afterglowOptions},kyotoOptions:{...kyotoOptions},chicagoOptions:{...chicagoOptions},galleryWall,rochesterOptions:{...rochesterOptions},sedonaOptions:{...sedonaOptions},bendShelfCount,bendLight,hongkongView,hongkongTone,cognateOptions:{...cognateOptions},terminalPalette,cambridgeArtwork,ulmArtwork,ulmLarge,coverShadow,coverBorder,interfaceContrast,titleWeight,presentation,palette,typography,coverGlow,backdrop,backgroundDim,backgroundColor,selectionStyle,artFit,size,cupertinoReflections,cupertinoSpacing,berlinCoverSize,kyotoTitlePlacement,cupertinoTitlePlacement,viennaSeparators,coverCorners,coverBrightness,menuButtons}}
function availableAppearancePresets(){return [...builtinAppearancePresets.filter(b=>!appearancePresets.some(p=>p.name.toLowerCase()===b.name.toLowerCase())),...appearancePresets].sort((a,b)=>compareTitles(a.name,b.name))}
function refreshPresetButtons(){const name=$('#appearance-presets').value;$('#preset-apply').disabled=!availableAppearancePresets().some(p=>p.name===name);$('#preset-preview').disabled=$('#preset-apply').disabled;$('#preset-delete').disabled=!appearancePresets.some(p=>p.name===name);const preset=availableAppearancePresets().find(p=>p.name===name);$('#preset-origin').textContent=preset?(builtinAppearancePresets.includes(preset)?'Built-in preset':'Your saved preset'):'';}
const featuredPresetNames=new Set(['Blades','Boxer','Cognate','Crossfade','Duality','Full House','iTomes','Mixtape','Raincheck','Smitchish'].map(name=>name.toLowerCase()));
function refreshPresets(selected=''){
 const select=$('#appearance-presets'),placeholder=new Option('Choose a preset…','');
 placeholder.hidden=true;
 const featured=el('optgroup'),collection=el('optgroup');
 featured.label='FEATURED';collection.label='COLLECTION';
 // The merged list is already alphabetical and resolves saved overrides by name.
 for(const {name} of availableAppearancePresets()){
  const group=featuredPresetNames.has(name.toLowerCase())?featured:collection;
  group.append(new Option(name,name))
 }
 select.replaceChildren(placeholder,featured,collection);
 select.value=selected;refreshPresetButtons();
}
function saveAppearancePreset(){
 const name=$('#preset-name').value.trim().slice(0,40);if(!name){$('#preset-status').textContent='Enter a name for these appearance settings.';return;}
 const found=appearancePresets.find(p=>p.name.toLowerCase()===name.toLowerCase());if(!found&&appearancePresets.length>=10){$('#preset-status').textContent='You can save up to 10 presets. Delete one or reuse its name.';return;}
 if(found){found.name=name;found.values=appearanceSnapshot()}else appearancePresets.push({name,values:appearanceSnapshot()});refreshPresets(name);persist();$('#preset-status').textContent='Saved “'+name+'”.';
}
function deleteAppearancePreset(){const name=$('#appearance-presets').value;appearancePresets=appearancePresets.filter(p=>p.name!==name);refreshPresets();$('#preset-name').value='';persist();$('#preset-status').textContent='Preset removed. Your current appearance is unchanged.';}
function applyAppearancePreset(){
 const preset=availableAppearancePresets().find(p=>p.name===$('#appearance-presets').value);if(!preset)return;applyAppearanceValues(preset.values);$('#preset-status').textContent='Applied “'+preset.name+'”.';
}
function applyAppearanceValues(v){v=migrateRetiredAppearance(v);if(v.preserveOtherSettings)v={...appearanceSnapshot(),...v};const wasRestoring=restoring;restoring=true;
 try{if(v.pragueOptions||v.presentation==='prague')setPragueOptions(v.pragueOptions);if(v.alexandriaOptions||v.presentation==="library")alexandria.configure(v.alexandriaOptions);setSoundScheme(v.soundScheme??soundScheme,v.soundScheme==null?quietTerminal:v.quietTerminal);setDashboardOptions(v.dashboardOptions??dashboardOptions,false);monterey.configure(v.montereyOptions??monterey.prefs());osaka.configure(v.osakaOptions??osaka.prefs());flagstaff.setSky(v.flagstaffSky??flagstaff.sky);setBrusselsOptions(v.brusselsOptions??brusselsOptions,false);setGalleryWall(v.galleryWall??galleryWall,false);setRochesterOptions(v.rochesterOptions??rochesterOptions,false);setSedonaOptions(v.sedonaOptions??sedonaOptions,false);setBendLight(v.bendLight??bendLight,false);setBendShelves(v.bendShelfCount??bendShelfCount,false);setTaipeiOptions(v.taipeiOptions?{gridDim:v.backgroundDim??60,gridColor:v.backgroundColor??'original',...v.taipeiOptions}:taipeiOptions,false);setCannesOptions(v.cannesOptions??cannesOptions,false);setSendaiOptions(v.sendaiOptions??sendaiOptions,false);setRainOptions(v.rainOptions??rainOptions);setTokyoOptions(v.tokyoOptions??tokyoOptions,v.afterglowOptions??afterglowOptions);setKyotoOptions(v.kyotoOptions??kyotoOptions);setChicagoOptions(v.chicagoOptions??chicagoOptions,false);setCognateOptions(v.cognateOptions??(v.presentation==="hongkong"?{}:cognateOptions));setHongKongOptions(v.hongkongView??hongkongView,v.hongkongTone??hongkongTone,false);if(['az','za','recent','favorites'].includes(v.sort)){sort=v.sort;$('#sort').value=sort;}if(v.terminalPalette!==undefined)setTerminalPalette(v.terminalPalette,false);setCoverShadow(v.coverShadow);setCambridgeArtwork(v.cambridgeArtwork,false);setUlmLarge(v.ulmLarge);setUlmArtwork(v.ulmArtwork,false);setLightAppearance(v.coverBorder,v.interfaceContrast,v.titleWeight);setBackgroundColor(v.backgroundColor);setBackgroundDim(v.backgroundDim??60);setPalette(v.palette);setTypography(v.typography);setCoverGlow(v.coverGlow);setAtmosphere(v.backdrop,v.selectionStyle);setArtFit(v.artFit);setCoverOptions(v.coverCorners,v.coverBrightness,v.menuButtons);setCupertinoOptions(v.cupertinoReflections,v.cupertinoSpacing);setBerlinCoverSize(v.berlinCoverSize);setViennaSeparators(v.viennaSeparators);kyotoTitlePlacement=v.kyotoTitlePlacement==='below'?'below':'above';cupertinoTitlePlacement=v.cupertinoTitlePlacement==='below'?'below':'above';setSize(['compact','comfortable','large'].includes(v.size)?v.size:'comfortable');setPresentation(v.presentation);refreshLayoutControls();sizePresentation();}
 finally{restoring=wasRestoring;persist()}
}


function updateInterfaceContrast(){
 const body=document.body;body.style.removeProperty('--line');body.style.removeProperty('--muted');
 if(body.dataset.interfaceContrast!=='crisp')return;
 const style=getComputedStyle(body),rgb=name=>{const hex=style.getPropertyValue(name).trim().replace('#','');return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));},bg=rgb('--bg'),text=rgb('--text');
 const mix=ratio=>'rgb('+text.map((v,i)=>Math.round(v*ratio+bg[i]*(1-ratio))).join(',')+')';
 body.style.setProperty('--line',mix(.60));body.style.setProperty('--muted',mix(.90));
}
function setLightAppearance(border,contrast,weight){
 coverBorder=['hairline','matte'].includes(border)?border:'none';interfaceContrast=contrast==='crisp'?'crisp':'soft';titleWeight=['regular','bold'].includes(weight)?weight:'medium';
 syncAppearanceStyles();
 $('#cover-border').value=coverBorder;$('#interface-contrast').value=interfaceContrast;$('#title-weight').value=titleWeight;updateInterfaceContrast();persist();
}

// Settings previews use library records, independent of rendered cover tiles.
// Load only while Settings is open, including when Ulm artwork is disabled.
function updateAppearancePreview(refreshScene=true){
 if(refreshScene)layoutPreview();
 if(presentation==='taipei'){syncTaipeiPreviews();return;}
 if(!$('#settings-dialog').open)return;
 if(document.body.dataset.backdrop==='gradient')$('#appearance-preview').style.setProperty('--backdrop-rgb',$('#soft-gradient').style.getPropertyValue('--backdrop-rgb')||'128,128,128');
 const sample=$('.appearance-sample img');
 $('#bx-preview-shell')?.remove();
 const selectedId=presentation==='dashboard'?librarySelectedId():presentation==='ulm'?presentationId:$('#grid .presentation-selected')?.dataset.id||$('#grid .controller-selected')?.dataset.id||glowCard?.dataset.id||presentationId;
 const game=presentation==='seattle'?(rain.chosen()||games.find(g=>g.id===$('#grid .rc-art.game')?.dataset.id)||filtered[0]):presentation==='ithaca'?ithacaArtwork():presentation==='tacoma'&&tacomaDirectory()?tacomaPreviews.get(tacomaCategory)?.[0]:(presentation==='dashboard'?games:filtered).find(g=>g.id===selectedId)||filtered[0];
 if(!game?.image){sample.hidden=true;sample.closest('.appearance-sample').hidden=true;sample.removeAttribute('src');$('#appearance-preview>p').textContent='No artwork to preview';syncPreviewBackdrop();return;}
 if(sample.getAttribute('src')!==game.image){sample.hidden=true;sample.src=game.image;}
 else sample.hidden=!(sample.complete&&sample.naturalWidth>0);
 sample.closest('.appearance-sample').hidden=sample.hidden;
 $('#appearance-preview>p').textContent=sample.hidden?'No artwork to preview':'Appearance preview';
 if(!sample.hidden)$('#appearance-preview').style.setProperty('--cover-glow-rgb',coverColor(sample)||'150,160,150');
 syncUlmSettingsSample(sample);syncPreviewBackdrop();
}

function syncUlmSettingsSample(sample){
 const frame=sample.closest('.appearance-sample');
 if(presentation==='flagstaff'){
  sample.removeAttribute('style');frame.removeAttribute('style');frame.dataset.previewUnderline='false';
  Object.assign(frame.style,{width:'94px',height:'141px',left:'4px',top:'6px',outline:'1px solid #ffda8a',outlineOffset:'2px',border:'0',borderRadius:'0',padding:'0',background:'#090f28',transform:'none'});
  Object.assign(sample.style,{width:'100%',height:'100%',borderRadius:'0',objectFit:artFit});return
 }
 if(presentation==='brussels'){
 frame.removeAttribute('style');sample.removeAttribute('style');frame.dataset.previewUnderline='false';
 const actual=$('#brussels-cover'),wrap=$('#brussels-print'),w=wrap.offsetWidth,h=wrap.offsetHeight,scale=Math.min(102/w,153/h),c=getComputedStyle(wrap);
 Object.assign(frame.style,{width:w+'px',height:h+'px',boxSizing:'border-box',padding:c.padding,border:c.border,background:c.background,margin:'0',left:(102-w*scale)/2+'px',transform:`scale(${scale})`,transformOrigin:'top left',borderRadius:c.borderRadius,boxShadow:c.boxShadow,outline:c.outline});
 Object.assign(sample.style,{width:actual.offsetWidth+'px',height:actual.offsetHeight+'px',maxWidth:'none',maxHeight:'none',objectFit:getComputedStyle(actual).objectFit,filter:getComputedStyle(actual).filter,border:'0',borderRadius:'0',boxShadow:'none',display:'block'});return;
 }

 if(['rochester','florence','cannes'].includes(presentation)){
  frame.removeAttribute('style');sample.removeAttribute('style');frame.dataset.previewUnderline='false';
  const actual=$('#grid .presentation-selected .cover');if(!actual)return;
  const c=getComputedStyle(actual),im=getComputedStyle(actual.querySelector('img')),w=actual.offsetWidth,h=actual.offsetHeight,scale=Math.min(102/w,153/h);
  Object.assign(frame.style,{boxSizing:'border-box',width:w+'px',height:h+'px',padding:c.padding,border:c.border,borderImage:c.borderImage,background:c.background,boxShadow:c.boxShadow,borderRadius:c.borderRadius,outline:c.outline,outlineOffset:c.outlineOffset,margin:'0',left:(102-w*scale)/2+'px',overflow:'visible',transform:`scale(${scale})`,transformOrigin:'top left'});
  Object.assign(sample.style,{width:im.width,height:im.height,maxWidth:'none',maxHeight:'none',objectFit:im.objectFit,objectPosition:im.objectPosition,borderRadius:im.borderRadius,boxShadow:im.boxShadow,position:'static',display:'block',margin:'0',transform:'none'});return;
 }
 if(presentation==='hongkong'&&hongkongView!=='list'||!['bend','ithaca','tacoma','hongkong','sedona','milan','bellevue','manhattan','bath','ulm','cambridge','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation)){
  const selected=$('#grid .presentation-selected')||$('#grid .controller-selected')||$('#grid .game');
  const actual=presentation==='seattle'?($('#grid .rc-art.game.presentation-selected')||$('#grid .rc .feature')||$('#grid .rc-art.game')):presentation==='dashboard'?(dashboard.pane==='recents'?boxerSelectedFrame()?.querySelector('img'):boxerSelectedFrame()):presentation==='sendai'&&sendaiOptions.view==='list'?$('#sendai-art'):presentation==='oxford'?$('#catalogue-art'):selected?.querySelector('.cover');
  sample.removeAttribute('style');frame.removeAttribute('style');frame.dataset.previewUnderline=String(document.body.dataset.selectionStyle==='underline'&&!!actual&&!actual.matches('img')&&getComputedStyle(actual,'::before').content!=='none');
  if(actual){const style=getComputedStyle(actual),width=actual.offsetWidth||180,height=actual.offsetHeight||width*1.5,scale=Math.min(102/width,153/height);Object.assign(frame.style,{width:width+'px',height:height+'px',margin:'0',left:(102-width*scale)/2+'px',transform:`scale(${scale})`,transformOrigin:'top left',borderStyle:style.borderStyle,borderColor:style.borderColor,borderWidth:style.borderWidth,borderRadius:style.borderRadius,background:style.backgroundColor,overflow:style.overflow,boxShadow:style.boxShadow,outline:style.outline,outlineOffset:style.outlineOffset});}
  if((presentation==='dashboard'||presentation==='seattle')&&actual){
   const img=actual.matches('img')?actual:actual.querySelector('img');
   if(img){
    const im=getComputedStyle(img);
    Object.assign(sample.style,{objectFit:im.objectFit,objectPosition:im.objectPosition,filter:im.filter});
    if(actual===img)Object.assign(frame.style,{transform:'none',width:'102px',height:'153px',left:'0',overflow:'hidden'});
   }
   frame.dataset.previewUnderline='false';
   if(presentation==='seattle')sample.style.borderRadius='inherit';
   if(actual.matches('.cover'))boxerPreviewShell(actual,frame);
  }
  return;
 }
 frame.removeAttribute('style');frame.dataset.previewUnderline='false';sample.removeAttribute('style');
 if(!sample.naturalWidth)return;
 const actual=libraryArtwork(),style=getComputedStyle(actual||$('#hongkong-cover')),rect=(actual||$('#hongkong-cover')).getBoundingClientRect();
 const width=rect.width||Math.min(innerWidth*.25,sample.naturalWidth);
 const height=rect.height||width*1.5;
 const scale=Math.min(102/width,153/height);
 Object.assign(frame.style,{transform:'none',width:width*scale+'px',height:height*scale+'px',border:'0',borderRadius:'0',outline:'none',boxShadow:'none',background:'transparent',overflow:'visible'});
 // Scale a full-size artwork treatment, including its border, corners and halo.
 Object.assign(sample.style,{display:'block',margin:'0',width:width+'px',height:height+'px',maxWidth:'none',maxHeight:'none',objectFit:style.objectFit,objectPosition:style.objectPosition,background:style.backgroundColor,boxSizing:'border-box',borderStyle:style.borderStyle,borderColor:style.borderColor,borderWidth:style.borderWidth,borderRadius:style.borderRadius,transform:`scale(${scale})`,transformOrigin:'top left'});
 sample.style.boxShadow=style.boxShadow;
 if(presentation==='bend'){
  const casing=actual?.closest('.game');if(casing){
   const c=getComputedStyle(casing),w=casing.offsetWidth,h=casing.offsetHeight,ratio=Math.min(102/w,153/h);
   Object.assign(frame.style,{boxSizing:'border-box',width:w+'px',height:h+'px',padding:c.padding,margin:'0',left:(102-w*ratio)/2+'px',background:c.background,borderRadius:c.borderRadius,boxShadow:c.boxShadow,outline:c.outline,outlineOffset:c.outlineOffset,transform:`scale(${ratio})`,transformOrigin:'top left'});
   // The selected case is lifted by a transform. Its screen rectangle
   // includes that scale, but the preview already scales the entire case.
   Object.assign(sample.style,{transform:'none',width:'100%',height:'100%',background:getComputedStyle(actual.parentElement).background});
  }
 }
 if(presentation==='cambridge')frame.style.setProperty('--preview-bracket-scale',String(scale));
 if(presentation==='bath'){frame.style.setProperty('--bath-tape-scale',String(scale));frame.style.setProperty('--bath-tape-angle',$('#bath-print').style.getPropertyValue('--bath-tape-angle'));}
}

// Settings and rendering share one visibility policy. Keep preferences intact
// so a detour through a layout with fixed styling is reversible.
function syncAppearanceStyles(rows=applicableAppearanceRows()){
 const fixedPalette={monterey:'midnight',osaka:osaka.prefs().sky==='evening'?'midnight':'daylight',flagstaff:'midnight',hongkong:'platinum',brussels:'notebook',florence:'parchment',portland:'parchment'};
 const styles={
  palette:rows.palette?palette:(fixedPalette[presentation]||'graphite'),
  typography:rows.typography?typography:(presentation==='portland'?'nunito':'clean'),
  titleWeight:rows['title-weight']?titleWeight:(!rows.typography?(presentation==='taipei'?'medium':'bold'):'regular'),
  interfaceContrast:rows['interface-contrast']?interfaceContrast:'soft',
  artFit,
  coverCorners:rows['cover-corners']?coverCorners:(presentation==='portland'?'soft':'square'),
  coverBrightness:rows['cover-brightness']?coverBrightness:'even',
  coverBorder:rows['cover-border']?coverBorder:'none',
  coverShadowActive:String(rows['cover-shadow']),
  coverShadow:rows['cover-shadow']?coverShadow:'off',
  coverGlow:String(rows['cover-glow']&&coverGlow),
  menuButtons:rows['menu-buttons']?menuButtons:'all',
  selectionStyle:rows['selection-style']?selectionStyle:'outline'
 };
 const data=document.body.dataset;
 for(const [key,value] of Object.entries(styles))if(data[key]!==value)data[key]=value;
}
// Game options can show art even when the library itself is text-only.
function hasLibraryArtwork(){
 if(presentation==='ulm')return ulmArtwork||ulmPeek;
 if(presentation==='cambridge')return cambridgeArtwork;
 return presentation!=='abbotsford'
}
function applicableAppearanceRows(){
 const bbs=presentation==='abbotsford',ulm=['ulm','cambridge','abbotsford'].includes(presentation),artwork=hasLibraryArtwork();
 const shadow=artwork&&['dashboard','library','berlin','seattle','vienna','prague','copenhagen','oxford','ulm','cambridge'].includes(presentation);
 const rows={
  'terminal-palette':bbs,'cover-shadow':shadow,
  'presentation-sort':!((presentation==='hongkong'&&hongkongRecent||dawnRecent()))&&!['oxford','copenhagen'].includes(presentation)&&!(presentation==='cambridge'&&cambridgeSection==='recent')&&!(presentation==='ulm'&&ulmLevel==='games'&&ulmSection==='recent'),
  'art-fit':true,'cover-border':artwork,'cover-corners':artwork,'cover-glow':artwork&&!['hongkong','sedona','milan','bellevue','manhattan','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation),
  'palette':!bbs&&presentation!=='hongkong','backdrop':supportsBackdrop(presentation),'interface-contrast':!bbs&&presentation!=='hongkong','title-weight':!['ibmvga','gamepocket'].includes(typography),
  'typography':true,'cover-brightness':!['hongkong','sedona','milan','bellevue','manhattan','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation)&&(!ulm||bbs),'menu-buttons':!['library','hongkong','sedona','milan','bellevue','manhattan','bath','ulm','cambridge','venice','abbotsford','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation),
  'selection-style':!ulm&&!['hongkong','sedona','milan','bellevue','manhattan','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(presentation)
 };
 if(presentation==='copenhagen')rows['menu-buttons']=false;
 // The history shelves have a fixed chronological order.
 if(monterey.history()||((presentation==='kyoto'&&kyotoRecent||presentation==='tokyo'&&tokyoRecent))||(presentation==='sendai'&&sendaiRecent))rows['presentation-sort']=false;
 if(presentation==='ithaca'){for(const id of ['cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast','cover-brightness'])rows[id]=false;rows['presentation-sort']=ithacaLevel==='games'&&ithacaScope!=='recent';}
 if(['rochester','florence','bend','brussels','flagstaff','monterey','osaka','sendai'].includes(presentation)){for(const id of ['palette','cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast','cover-brightness'])rows[id]=false;}
 if(presentation==='monterey'||presentation==='osaka'||presentation==='flagstaff'||presentation==='brussels'){rows['typography']=false;rows['title-weight']=false;} if(presentation==='portland'||presentation==='taipei'){for(const id of ['palette','cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast','cover-brightness','typography','title-weight'])rows[id]=false;}
 // Cannes keeps its own lobby colors and frames; typography sets the nameplates and box office.
 if(presentation==='cannes'){for(const id of ['palette','cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast'])rows[id]=false;}
 if(presentation==='manhattan'){for(const id of ['cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast','cover-brightness'])rows[id]=false;}
 if(presentation==='tacoma'){for(const id of ['cover-glow','cover-shadow','selection-style','menu-buttons','interface-contrast'])rows[id]=false;rows['presentation-sort']=tacomaPage!==1;rows['cover-brightness']=tacomaPage<2;}
 if(presentation==='dashboard'){
  rows['menu-buttons']=dashboardOptions.dots!=='off';
  // Order applies to My library even when Settings was opened from Home.
 }
 if(presentation==='seattle')for(const id of ['menu-buttons','selection-style','cover-corners','cover-border','cover-shadow','cover-glow','cover-brightness','interface-contrast','title-weight','palette','backdrop','typography'])rows[id]=false;
 if(presentation==='tokyo')for(const id of ['menu-buttons','selection-style','cover-corners','cover-border','cover-shadow','cover-glow','cover-brightness','interface-contrast'])rows[id]=false;
 if(presentation==='kyoto'||presentation==='cupertino')rows['menu-buttons']=false;
 if(presentation==='taipei'){rows['cover-brightness']=true;rows['cover-corners']=true;}
 return rows;
}
function refreshApplicableAppearanceControls(){
 arrangeTaipeiSettings();
 const hints={
  palette:dashboardOptions.colors==='fixed'?'Classic charcoal keeps its dark background. The scheme colors the library controls and menus.':dashboardOptions.colors==='custom'?'Sets the library colors beneath your Wayfinder wallpaper. Use the backdrop controls to tint or dim it.':'Colors the background, labels and menus. Choose Color scheme under Background color to match the animated light.',
  'presentation-sort':'Orders My library, categories and Favorites. Home and Recently played keep their own order.',
  'menu-buttons':'Choose which games in My library show a menu button when enabled.'
 };
 for(const [id,hint] of Object.entries(hints)){
  const note=$('#'+id).closest('.settings-row').querySelector('p');
  if(!note)continue;
  note.dataset.original??=note.textContent;
  const text=presentation==='dashboard'?hint:note.dataset.original;
  if(note.textContent!==text)note.textContent=text;
 }
 const rows=applicableAppearanceRows(),bbs=rows['terminal-palette'],artwork=hasLibraryArtwork();
 syncAppearanceStyles(rows);
 $('#custom-font-controls').hidden=!rows.typography||typography!=='custom';
 for(const [id,visible] of Object.entries(rows))$('#'+id).closest('.settings-row').hidden=!visible;
 const fit=$('#art-fit'),fitRow=fit.closest('.settings-row'),fitNote=fitRow.querySelector('p');
 fitNote.dataset.original??=fitNote.textContent;
 const fitLabel=bbs?'Options menu artwork':'Artwork scaling';
 fitRow.querySelector('h3').textContent=fitLabel;fit.setAttribute('aria-label',fitLabel);
 fitNote.textContent=bbs?'Choose how the cover fits in the game options menu. The directory is text only.':!artwork?'Applies to covers in game options and when artwork is shown.':fitNote.dataset.original;
 $('#appearance-preview').hidden=!artwork||presentation==='monterey'||presentation==='osaka'||presentation==='taipei'||presentation==='tokyo';
 // Oxford dims neighboring text rows rather than separate cover tiles.
 const brightness=$('#cover-brightness').closest('.settings-row');
 $('#cover-brightness').setAttribute('aria-label',presentation==='taipei'?'Unselected games':presentation==='oxford'||bbs?'Unselected titles':'Unselected covers');
 brightness.querySelector('h3').textContent=presentation==='taipei'?'Unselected games':(presentation==='oxford'||bbs)?'Unselected titles':'Unselected covers';
 brightness.querySelector('p').textContent=presentation==='taipei'?'Keep covers and titles equally bright, or dim the unselected games.':(presentation==='oxford'||bbs)?'Keep neighboring titles equally bright or dim them to emphasize your selection.':'Keep neighboring artwork equally bright or dim it to emphasize your selection.';
 for(const heading of document.querySelectorAll('#settings-appearance .settings-subheading')){
  let node=heading.nextElementSibling,visible=false;
  while(node&&!node.classList.contains('settings-subheading')){if(!node.hidden)visible=true;node=node.nextElementSibling;}
  heading.hidden=!visible;
 }
}

// Keep previews transactional: even delayed navigation saves must not store them.
// Use the same optgroup order as the preset dropdown, including saved overrides.
function presetTour(){
 return [...$('#appearance-presets').querySelectorAll('optgroup option')].filter(o=>o.value&&!o.disabled)
}
function describeAudition(name){
 if(presentation==='library')alexandria.preview(document);
 const choices=presetTour(),option=choices.find(o=>o.value===name);
 $('#audition-name').textContent=name;
 if(!option)return;
 const group=option.parentElement;
 const isSaved=appearancePresets.some(p=>p.name===name);
 $('#audition-group').textContent=group.label+'  '+([...group.children].indexOf(option)+1)+' / '+group.children.length;
 $('#audition-layout').textContent=$('#presentation').selectedOptions[0]?.textContent+(isSaved?' · Saved':'');
}
function startPresetTour(){
 const choices=presetTour();if(!choices.length)return;
 const select=$('#appearance-presets');
 const name=select.value||$('#settings-current-look').dataset.match;
 const choice=choices.find(o=>o.value===name)||choices[0];
 // Sparse layouts release most artwork. Keep a bounded set near the
 // original game alive across tour steps, released on Keep or Revert.
 const columns=alexandria.cols();
 const row=Math.floor(filtered.findIndex(g=>g.id===presentationId)/columns);
 const start=Math.max(0,row-1)*columns;
 const gamesForTour=filtered.slice(start,start+Math.min(36,columns*4));
 select.value=choice.value;refreshPresetButtons();auditionAppearancePreset();
 if(window.appearanceAudition){
  window.appearanceAudition.tour=true;
  window.appearanceAudition.covers=gamesForTour.map(g=>{
   const image=new Image();image.fetchPriority='low';loadGameCover(image,g);return image
  })
 }
}
function stepPresetTour(delta,section=false){
 const a=window.appearanceAudition;if(!a||!$('#preset-audition').open)return;
 const choices=presetTour(),index=choices.findIndex(o=>o.value===a.name);
 if(index<0)return;
 const next=section?choices.find(o=>o.parentElement!==choices[index].parentElement):choices[(index+delta+choices.length)%choices.length];
 if(!next||next.value===a.name)return;
 const preset=availableAppearancePresets().find(p=>p.name===next.value);
 if(!preset)return;
 finishAppearanceAudition(false,preset)
}
function movePresetBar(){
 const bar=$('#preset-audition');
 bar.classList.toggle('preview-above');
 $('#audition-hint').setAttribute('aria-label',bar.classList.contains('preview-above')?'Move controls to bottom':'Move controls to top')
}
function presetTourControl(action,repeated){
 if(action==='search'){if(!repeated)movePresetBar();return true}
 if(!['genrePrev','genreNext','pageUp','pageDown'].includes(action))return false;
 if(!repeated)stepPresetTour(action==='genrePrev'||action==='pageUp'?-1:1,action.startsWith('page'));
 return true
}
function initPresetTour(){
 const bar=$('#preset-audition'),label=bar.querySelector('.audition-label');
 const button=(id,name,text,fn)=>{
  const b=settingsButton(id,text,fn);b.setAttribute('aria-label',name);return b
 };
 const prev=button('audition-prev','Previous preset','‹',()=>stepPresetTour(-1));
 const next=button('audition-next','Next preset','›',()=>stepPresetTour(1));
 const group=button('audition-group','Switch Featured and Collection','',()=>stepPresetTour(1,true));
 label.replaceWith(group);
 const layout=el('span');layout.id='audition-layout';
 $('#audition-name').after(layout);
 bar.prepend(prev);$('#audition-revert').before(next);
 const hint=button('audition-hint','Move controls to top','LB / RB Presets　 LT / RT Groups　 Y Move bar',movePresetBar);
 bar.append(hint);
 const browse=settingsButton('preset-browse','Browse looks…',startPresetTour);
 $('#preset-apply').after(browse)
}
function auditionAppearancePreset(){
 if(window.appearanceAudition)return;
 const preset=availableAppearancePresets().find(p=>p.name===$('#appearance-presets').value);if(!preset)return;
 rememberCategoryPlace();
 const navigation=JSON.parse(JSON.stringify({desktopRecent,xpFilm,aquaFold,taipeiCategory,taipeiShelf,portlandCategory,portlandShelf,rochesterProject,rochesterPane,brusselsPane,brusselsSceneKey,brusselsScene,florencePane,bendPane,ithacaLevel,ithacaScope,ithacaIndex,tacomaPage,tacomaCategory,tacomaInside,dashboardPane:dashboard.pane,dashboardRecentId:dashboard.recentId,atlantisPane:atlantisBrowser.state.pane,sanfranciscoPane,redmondPane:redmondBrowser.state.pane,hongkongPane,hongkongRecent,sendaiRecent,kyotoRecent,tokyoRecent,showcasePane,sedonaPane,manhattanPane,bathPane,paloaltoPane,abbotsfordPane,ownSearchMode,ownSearchQuery,categoryPlaces,genre,query,favoritesOnly,sort,visible,presentationId,seattleBrowse,cambridgeSection,cambridgePane,cambridgePositions,ulmLevel,ulmSection,ulmPositions,ulmSlots,ulmCategoryKey,pragueKey,praguePositions,pragueBoard,viennaKey,viennaPositions,copenhagenIds,copenhagenKept,copenhagenFilter,cph,controllerGameId,menuTouchId,ulmSearchOpen}));
 window.appearanceAudition={monterey:monterey.snapshot(),osaka:osaka.snapshot(),alexandria:alexandria.snapshot(),tacoma:JSON.parse(JSON.stringify(tcSave())),rain:JSON.parse(JSON.stringify(rain.save())),boxerView:{home:boxer.home,id:boxer.id,tool:boxer.tool,group:boxer.group,ready:boxer.ready},name:preset.name,values:appearanceSnapshot(),navigation,scrollX:scrollX,scrollY:scrollY,settingsScroll:$('#settings-dialog').scrollTop,scrolls:[...document.querySelectorAll('[id]')].filter(n=>n.scrollTop||n.scrollLeft).map(n=>({id:n.id,top:n.scrollTop,left:n.scrollLeft}))};
 $('#preset-audition').classList.remove('preview-above');
 $('#audition-hint').setAttribute('aria-label','Move controls to top');
 hideDialog('#settings-dialog');
 try{applyAppearanceValues(preset.values);describeAudition(preset.name);showDialog('#preset-audition');$('#audition-keep').focus({preventScroll:true});}
 catch(error){finishAppearanceAudition(false);throw error;}
}
function finishAppearanceAudition(keep,next=null){
 const audition=window.appearanceAudition;if(!audition)return;
 // Keep the original navigation snapshot isolated from each live layout.
 const original=next?{...audition,
  navigation:JSON.parse(JSON.stringify(audition.navigation)),
  alexandria:{...audition.alexandria,orders:new Map(audition.alexandria.orders)},
  tacoma:JSON.parse(JSON.stringify(audition.tacoma)),rain:JSON.parse(JSON.stringify(audition.rain))
 }:null;
 if(!next)hideDialog('#preset-audition');
 if(!keep){
  applyAppearanceValues(audition.values);monterey.restore(audition.monterey);osaka.resume(audition.osaka);alexandria.restore(audition.alexandria);rain.leave();rain.restore(audition.rain);tcRestore(audition.tacoma);
  ({desktopRecent,xpFilm,aquaFold,taipeiCategory,taipeiShelf,portlandCategory,portlandShelf,rochesterProject,rochesterPane,brusselsPane,brusselsSceneKey,brusselsScene,florencePane,bendPane,ithacaLevel,ithacaScope,ithacaIndex,tacomaPage,tacomaCategory,tacomaInside,dashboardPane:dashboard.pane,dashboardRecentId:dashboard.recentId,atlantisPane:atlantisBrowser.state.pane,sanfranciscoPane,redmondPane:redmondBrowser.state.pane,hongkongPane,hongkongRecent,sendaiRecent,kyotoRecent,tokyoRecent,showcasePane,sedonaPane,manhattanPane,bathPane,paloaltoPane,abbotsfordPane,ownSearchMode,ownSearchQuery,categoryPlaces,genre,query,favoritesOnly,sort,visible,presentationId,seattleBrowse,cambridgeSection,cambridgePane,cambridgePositions,ulmLevel,ulmSection,ulmPositions,ulmSlots,ulmCategoryKey,pragueKey,praguePositions,pragueBoard,viennaKey,viennaPositions,copenhagenIds,copenhagenKept,copenhagenFilter,cph,controllerGameId,menuTouchId,ulmSearchOpen}=audition.navigation);
  if(presentation==='dashboard'){
   Object.assign(boxer,audition.boxerView);
   document.body.dataset.boxerHome=String(boxer.home);
   boxerPane();
  }
  renderedCategoryKey=null;$('#search').value=query;$('#sort').value=sort;update();
  for(const saved of audition.scrolls){const node=document.getElementById(saved.id);if(node){node.scrollTop=saved.top;node.scrollLeft=saved.left;}}
  window.scrollTo(audition.scrollX,audition.scrollY);
 }
 if(next){
  original.name=next.name;window.appearanceAudition=original;
  try{
   $('#appearance-presets').value=next.name;refreshPresetButtons();
   applyAppearanceValues(next.values);describeAudition(next.name);
   if(!$('#preset-audition').contains(document.activeElement))controllerFocus($('#audition-keep'),true)
  }catch(error){finishAppearanceAudition(false);throw error}
  return
 }
 window.appearanceAudition=null;
 if(keep&&presentation==='dashboard'){boxer.prefs.home=boxer.home;boxer.save()}
 persist();
 showDialog('#settings-dialog');$('#settings-dialog').scrollTop=audition.settingsScroll;
 $('#preset-status').textContent=keep?'Kept “'+audition.name+'”.':'Previous appearance restored.';
 $(audition.tour?'#preset-browse':'#preset-preview').focus({preventScroll:true});updateAppearancePreview();
}

function syncPreviewBackdrop(){
 if(presentation==='taipei'){syncTaipeiPreviews();return;}
 if(!$('#settings-dialog').open)return;
 const actual=$('#custom-backdrop'),src=actual.getAttribute('src'),style=getComputedStyle(actual);
 for(const [target,id] of [['appearance-preview','appearance-backdrop'],['cupertino-preview','cupertino-backdrop']]){
  const preview=$('#'+target);let image=$('#'+id);if(!image){image=el('img');image.id=id;image.className='preview-backdrop';image.alt='';image.setAttribute('aria-hidden','true');preview.append(image);}
  preview.style.setProperty('--backdrop-rgb',$('#soft-gradient').style.getPropertyValue('--backdrop-rgb')||'128,128,128');
  image.hidden=presentation==='atlantis'||actual.hidden||!src||(target==='cupertino-preview'&&presentation!=='cupertino');
  image.style.opacity=style.opacity;image.style.filter=style.filter;
  const scene=presentation==='sendai'?Object.keys(liveEffects).find(key=>liveEffects[key]===sendaiOptions.ribbon):document.body.dataset.backdrop;
  liveBackdrop.sample(image,target==='cupertino-preview'&&presentation!=='cupertino'?'flat':scene);
  if(image.hidden){image.removeAttribute('src');continue;}
  if(image.getAttribute('src')!==src)image.src=src;
 }
}

function syncCupertinoPreviewAppearance(){
 if(presentation!=='cupertino'||!$('#settings-dialog').open)return;
 const source=$('#grid .presentation-selected .cover')||$('#grid .cover');if(!source)return;
 const actual=getComputedStyle(source),ratio=80/(source.offsetWidth||240);
 for(const tile of $('#cupertino-preview').querySelectorAll('.cupertino-preview-tile')){
  const selected=tile.classList.contains('preview-selected');
  tile.style.borderWidth=[actual.borderTopWidth,actual.borderLeftWidth].map(v=>parseFloat(v)*ratio+'px').join(' ');tile.style.borderRadius=(parseFloat(actual.borderTopLeftRadius)*ratio)+'px';
  tile.style.outline=selected?actual.outline:'none';tile.style.outlineWidth=selected?(parseFloat(actual.outlineWidth)*ratio)+'px':'0';tile.style.outlineOffset=(parseFloat(actual.outlineOffset)*ratio)+'px';
  const scaleShadow=value=>value.replace(/(-?[\d.]+)px/g,(_,n)=>(Number(n)*ratio)+'px');
  tile.style.boxShadow=selected?scaleShadow(actual.boxShadow):'none';
  tile.style.setProperty('--preview-marker-size',Math.max(1,3*ratio)+'px');
 }
 $('#cupertino-preview-caption').style.fontWeight=getComputedStyle($('#presentation-title')).fontWeight;
}

// Static depth only: no image filters or shadow animation during navigation.
function setCoverShadow(value){
 coverShadow=['soft','crisp'].includes(value)?value:'off';
 syncAppearanceStyles();
 $('#cover-shadow').value=coverShadow;persist();
}

builtinAppearancePresets.push({name:'Final Frontier',values:{...builtinAppearancePresets[0].values,presentation:'sanfrancisco',palette:'starship',typography:'oswald',coverCorners:'square',coverBorder:'none',titleWeight:'regular',coverGlow:false,backdrop:'flat',coverShadow:'off',artFit:'cover'}});

builtinAppearancePresets.push({name:'Droplet',values:{...builtinAppearancePresets[0].values,presentation:'atlantis',palette:'pearl',typography:'go',coverCorners:'soft',coverBorder:'none',titleWeight:'regular',coverGlow:false,backdrop:'tidal',backgroundDim:0,backgroundColor:'original',coverShadow:'off',artFit:'cover'}});

builtinAppearancePresets.push({name:'Field Notes',values:{...builtinAppearancePresets[0].values,presentation:'bath',palette:'notebook',typography:'clean',backdrop:'flat',coverGlow:false,coverCorners:'square',coverBorder:'matte',titleWeight:'medium',interfaceContrast:'soft',coverShadow:'off',artFit:'cover'}});

builtinAppearancePresets.push({name:'Cross Reference',values:{...builtinAppearancePresets[0].values,presentation:'prague',pragueOptions:{...pragueDefaults},palette:'seaglass',typography:'spacegrotesk',titleWeight:'medium',backdrop:'flat',coverCorners:'soft',coverBorder:'none',coverShadow:'soft',coverGlow:false,interfaceContrast:'soft',artFit:'cover',selectionStyle:'outline',menuButtons:'selected',sort:'az'}});
builtinAppearancePresets.push({name:'Raincheck',values:{...builtinAppearancePresets[0].values,presentation:'seattle',rainOptions:{...rainDefaults},palette:'slateblue',typography:'outfit',titleWeight:'medium',backdrop:'flat',coverCorners:'soft',coverBorder:'none',coverShadow:'soft',coverGlow:false,interfaceContrast:'soft',artFit:'cover',selectionStyle:'outline',menuButtons:'selected',sort:'az'}});

builtinAppearancePresets.push({name:'Homage',values:{...builtinAppearancePresets[0].values,presentation:'milan',palette:'print',typography:'clean',titleWeight:'bold',coverCorners:'square',coverBorder:'hairline',coverShadow:'off',backdrop:'flat',artFit:'cover',sort:'az'}});
builtinAppearancePresets.push({name:'Blades',values:{...builtinAppearancePresets[0].values,presentation:'bellevue',palette:'alloy',typography:'ibmplexsans',titleWeight:'regular',coverCorners:'square',coverBorder:'hairline',coverShadow:'off',backdrop:'flat',artFit:'cover',sort:'az'}});

builtinAppearancePresets.push({name:'Amped Up',values:{...builtinAppearancePresets[0].values,presentation:'sedona',sedonaOptions:{skin:'classic',fold:false,meter:'peak'},palette:'ampere',typography:'ibmvga',titleWeight:'regular',coverCorners:'square',coverBorder:'hairline',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',sort:'az'}});

builtinAppearancePresets.push({name:'Mixtape',values:{...builtinAppearancePresets[0].values,coverBrightness:'even',presentation:'tacoma',palette:'graphite',typography:'system',titleWeight:'regular',coverCorners:'square',coverBorder:'none',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',sort:'az'}});
builtinAppearancePresets.push({name:'Cognate',values:{...builtinAppearancePresets[0].values,presentation:'hongkong',hongkongView:'list',hongkongTone:'light',palette:'platinum',typography:'gamepocket',titleWeight:'regular',coverCorners:'square',coverBorder:'none',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',sort:'az'}});

builtinAppearancePresets.push({name:'Scroll Wheel',values:{...builtinAppearancePresets[0].values,presentation:'ithaca',palette:'platinum',typography:'clean',titleWeight:'medium',coverCorners:'soft',coverBorder:'hairline',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',coverBrightness:'even',sort:'az'}});

builtinAppearancePresets.push({name:'Extra! Extra!',values:{...builtinAppearancePresets[0].values,presentation:'manhattan',palette:'newsprint',typography:'caslon',backdrop:'flat',coverGlow:false,coverCorners:'square',coverBorder:'hairline',titleWeight:'regular',interfaceContrast:'crisp',coverShadow:'off',artFit:'cover',sort:'az'}});

builtinAppearancePresets.push({name:'Be Kind, Rewind',values:{...builtinAppearancePresets[0].values,presentation:'bend',bendShelfCount:2,bendLight:'night',palette:'graphite',typography:'clean',titleWeight:'bold',backdrop:'flat',artFit:'cover',coverGlow:false,coverShadow:'off',coverBorder:'none',coverCorners:'square',sort:'az'}});

builtinAppearancePresets.push({name:'Private Collection',values:{...builtinAppearancePresets[0].values,presentation:'florence',galleryWall:'green',palette:'parchment',typography:'caslon',titleWeight:'regular',backdrop:'flat',artFit:'cover',coverGlow:false,coverShadow:'off',coverBorder:'none',coverCorners:'square',sort:'az'}});

builtinAppearancePresets.push({name:'Indigo',values:{...builtinAppearancePresets[0].values,presentation:'monterey',palette:'midnight',typography:'outfit',montereyOptions:{finish:'indigo',drift:true},sort:'az',backdrop:'flat',coverCorners:'soft',coverBorder:'none',coverShadow:'off',coverGlow:false,artFit:'cover'}});
builtinAppearancePresets.push({name:'Channel Surf',values:{...builtinAppearancePresets[0].values,presentation:'osaka',palette:'daylight',typography:'nunito',osakaOptions:{sky:'pearl',quick:false,still:false},sort:'az',backdrop:'flat',coverCorners:'soft',coverBorder:'none',coverShadow:'off',coverGlow:false,artFit:'cover'}});
builtinAppearancePresets.push({name:'Stargazer',values:{...builtinAppearancePresets[0].values,presentation:'flagstaff',palette:'midnight',typography:'outfit',flagstaffSky:'dusk',sort:'az',backdrop:'flat',coverCorners:'square',coverBorder:'none',coverShadow:'off',coverGlow:false,artFit:'cover'}});
builtinAppearancePresets.push({name:'Graphic Content',values:{...builtinAppearancePresets[0].values,presentation:'brussels',sort:'az',brusselsOptions:{strength:75,background:'rotate',density:8,sceneryColor:'muted',coverColor:'original'},palette:'notebook',typography:'clean',backdrop:'flat',coverGlow:false,coverCorners:'square',coverBorder:'none',titleWeight:'bold',coverShadow:'off',artFit:'cover'}});

builtinAppearancePresets.push({name:'Fresh Ink',values:{...builtinAppearancePresets[0].values,presentation:'portland',chicagoOptions:{...chicagoDefaults,counts:'selected'},palette:'parchment',typography:'nunito',titleWeight:'bold',coverCorners:'soft',artFit:'cover',sort:'az'}});
builtinAppearancePresets.push({name:'Crossfade',values:{
 ...builtinAppearancePresets[0].values,presentation:'sendai',sendaiOptions:{...sendaiDefaults,immersive:'on',source:'art',visibility:'auto',info:'both',counts:'on'},
 palette:'graphite',typography:'clean',titleWeight:'medium',coverCorners:'soft',
 coverBorder:'none',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',sort:'az'
}});
builtinAppearancePresets.push({name:'Now Playing',values:{...builtinAppearancePresets[0].values,presentation:'cannes',cannesOptions:{...cannesDefaults},palette:'graphite',typography:'oswald',titleWeight:'regular',coverCorners:'square',coverBorder:'none',coverShadow:'off',coverGlow:false,coverBrightness:'dimmed',backdrop:'flat',artFit:'cover',sort:'az'}});
builtinAppearancePresets.push({name:'Exposure',values:{...builtinAppearancePresets[0].values,presentation:'rochester',rochesterOptions:{view:'table',light:'white'},palette:'graphite',typography:'clean',titleWeight:'regular',coverCorners:'square',coverBorder:'none',coverShadow:'off',coverGlow:false,backdrop:'flat',artFit:'cover',sort:'az'}});
builtinAppearancePresets.push({
 name:'Dawn',
 values:{
  ...builtinAppearancePresets[0].values,presentation:'taipei',palette:'graphite',
  taipeiOptions:{rows:'two',captions:'selected',immersive:'on',palette:'amber',font:'space',gridBackdrop:'flat',gridColor:'original',gridDim:60},
  backdrop:'mountain',backgroundColor:'palette',backgroundDim:70,
  size:'comfortable',artFit:'cover',coverCorners:'soft',coverBrightness:'even',
  coverBorder:'none',coverShadow:'off',coverGlow:false,selectionStyle:'outline',sort:'az'
 }
});

builtinAppearancePresets.push({name:'Duality',values:{
 preserveOtherSettings:true,presentation:'tokyo',palette:'graphite',typography:'clean',titleWeight:'regular',
 artFit:'cover',backdrop:'afterglow',sort:'az',tokyoOptions:tokyoValues(tokyoFields),afterglowOptions:tokyoValues(afterglowFields)
}});

// Assign defaults after inherited preset values have been copied. Smitchish
// creates a fresh snapshot for its light / dark variants in its getter.
const presetSounds={
 Hyperstack:'carbon',Experience:'pointer',Droplet:'ripple',
 'Folio Nova':'vellum','Cross Reference':'press','Scroll Wheel':'dial',
 Indigo:'sonar','Channel Surf':'chime',Stargazer:'prism',Blades:'glide',Boxer:'pulse',Cognate:'pebble',Crossfade:'standard',Duality:'prism',
 Exposure:'aperture','Amped Up':'detent','Be Kind, Rewind':'checkout','Full House':'felt',Homage:'press',iTomes:'dial',Mixtape:'signal',Minuet:'dial',Raincheck:'harbor'
};
for(const preset of builtinAppearancePresets){
 if(preset.name==='Crossfade')preset.values.quietTerminal=true;
 if(preset.name==='Minuet')Object.assign(preset.values,{ulmLarge:false,titleWeight:'bold',coverCorners:'rounded'});
 if(preset.name==='Folio Nova')Object.assign(preset.values,{palette:'ivory',typography:'editorial',selectionStyle:'outline',viennaSeparators:'lines',titleWeight:'medium'});
 if(preset.name!=='Smitchish')preset.values.soundScheme=presetSounds[preset.name]??'standard';
}
