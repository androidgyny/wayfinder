// Shared scene painters. The caller owns the clock and canvas lifetime.
const skyEffects={orbit:'Orbit',aurora:'Aurora',stars:'Starfield',contours:'Flowing Contours',ripple:'Ripple'};
const waveEffects={on:'Ribbon',snow:'Snow',bokeh:'Bokeh',snowflake:'Snowflake'};
const paintWaves=(()=>{
 function sheet(front, back, tint, context, intensity) {
  const lines = 36;
  const strength={low:.45,normal:1,high:1.75}[intensity];
  for (let i=lines; i>=0; i--) {
   const u = i/lines;
   const blend = u*u;
   const y = k => front[k]+(back[k]-front[k])*blend;
   context.beginPath();
   context.moveTo(-10,y(0));
   context.bezierCurveTo(270,y(1),650,y(2),970,y(3));
   context.lineWidth = i===0 ? 1 : 2.4;
   context.globalAlpha = strength*(i===0 ? .36 : .012+.031*(1-u));
   context.strokeStyle = tint;
   context.stroke();
  }
 }

 function ribbon(context,phase,intensity) {
  const a = Math.sin(phase), b = Math.cos(phase*.73), c = Math.sin(phase*.51);
  sheet([185+57*a,120+105*b,485-90*a,170+70*c],
        [300-35*b,330+80*c,255+90*b,380-75*a],'#fff',context,intensity);
  sheet([385+36*b,340-135*a,70+130*b,260-62*c],
        [435-55*c,190+75*b,370-105*c,210+75*a],'#d4f5ff',context,intensity);
 }

 // Pre-render soft edges and branches once, then reuse the sprites at different depths.
 const sprites = new Map();
 function sprite(kind) {
  if (sprites.has(kind)) return sprites.get(kind);
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const brush = tile.getContext('2d');
  brush.translate(64,64);
  if (kind==='snowflake') {
   brush.lineWidth = 5;
   brush.strokeStyle = '#fff';
   brush.lineCap = 'round';
   brush.beginPath();
   for (let arm=0; arm<6; arm++) {
    brush.moveTo(0,0);
    brush.lineTo(0,-59);
    for (const y of [-23,-40]) {
     brush.moveTo(-13,y-11);
     brush.lineTo(0,y);
     brush.lineTo(13,y-11);
    }
    brush.rotate(Math.PI/3);
   }
   brush.stroke();
  } else {
   const glow = brush.createRadialGradient(0,0,0,0,0,64);
   if (kind==='bokeh') {
    glow.addColorStop(0,'rgba(255,255,255,.45)');
    glow.addColorStop(.72,'rgba(255,255,255,.58)');
    glow.addColorStop(.82,'rgba(255,255,255,.95)');
   } else {
    glow.addColorStop(0,'white');
    glow.addColorStop(.32,'rgba(255,255,255,.82)');
   }
   glow.addColorStop(1,'rgba(255,255,255,0)');
   brush.fillStyle = glow;
   brush.fillRect(-64,-64,128,128);
  }
  sprites.set(kind,tile);
  return tile;
 }

 // Fixed seeds keep each particle on its own path across pauses and color changes.
 const particles = Array.from({length:190},(_,i)=>({
  x: (i*.61803399 % 1)*960,
  y: (i*.75487767 % 1)*600,
  depth: (i*.32471796 % 1),
  angle: i*2.4
 }));

 function snow(kind,context,phase) {
  const flakes = kind==='snowflake';
  const count = flakes ? 52 : particles.length;
  const tile = sprite(kind);
  for (let i=0; i<count; i++) {
   const {x,y,angle,depth} = particles[i];
   const speed = 24+depth*82;
   const top = (y+phase*speed)%600-30;
   const left = x+(16+depth*22)*Math.sin(angle+phase+top*.009);
   const size = flakes ? 8+depth*22 : 2+depth*8;
   const opacity = .18+depth*.42;
   // Ease down the crystals behind the central title column.
   const middle = Math.max(0,1-Math.abs(left-425)/320);
   context.globalAlpha = flakes ? opacity*(1-.55*middle) : opacity;
   if (flakes) {
    context.save();
    context.translate(left,top);
    context.rotate(angle+phase*(depth-.5));
    context.drawImage(tile,-size/2,-size/2,size,size);
    context.restore();
   } else context.drawImage(tile,left-size/2,top-size/2,size,size);
  }
 }

 function bokeh(context,phase) {
  const tile = sprite('bokeh');
  for (let i=0; i<26; i++) {
   const {x,y,angle,depth} = particles[i];
   const diameter = 30+depth*136;
   const top = ((y*1.2+phase*(8+depth*16))%720);
   const left = x+50*Math.sin(phase*.48+angle);
   context.globalAlpha = .12+.075*Math.sin(angle+phase*.77);
   context.drawImage(tile,left-diameter/2,630-top-diameter/2,diameter,diameter);
  }
 }

 return function(context,kind,phase,intensity='normal'){
  context.save();
  context.scale(context.canvas.width/960,context.canvas.height/540);
  if(kind==='on')ribbon(context,phase,intensity);
  else if(kind==='bokeh')bokeh(context,phase);
  else snow(kind,context,phase);
  context.restore();
 };
})();

function paintSky(c,mode,t,rgb,base){
  const w=c.canvas.width,h=c.canvas.height,TAU=Math.PI*2;
  const color=(a,white=0)=>'rgba('+rgb.map(v=>Math.round(v*(1-white)+255*white)).join(',')+','+a+')';
  function glow(x,y,r,alpha,white=0){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color(alpha,white));g.addColorStop(1,color(0,white));
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  if(base){c.fillStyle=base;c.fillRect(0,0,w,h);}
  glow(.72*w,.14*h,.78*w,.34);glow(.1*w,.65*h,.58*w,.15);
  if(Object.hasOwn(waveEffects,mode)){
   paintWaves(c,mode,t*.46);
   return;
  }
  switch(mode){
   case 'aurora':
    for(let i=0;i<3;i++){
     const g=c.createLinearGradient(0,0,0,h*.64);
     g.addColorStop(0,color(.025));g.addColorStop(.42,color(.24,i*.18));g.addColorStop(1,color(0));
     c.fillStyle=g;
     for(let x=0;x<w;x+=3){
      const u=x/w,y=h*(.25+.11*i+.08*Math.sin(7*u+t*.49+i)+.057*Math.sin(12*u-t*.71));
      c.globalAlpha=.69+.2*Math.sin(38*u+t)+.1*Math.sin(150*u);
      c.fillRect(x,0,3,y);
     }
     c.globalAlpha=1;
     glow(w*(.34+.28*Math.sin(t*.28+i*3)),h*(.18+i*.08),w*.26,.22,.25);
    }
    break;
   case 'stars':
    glow(.35*w,.18*h,.32*w,.22,.12);
    for(let i=1;i<=235;i++){
     const depth=(i*.71237)%1,x=w*((i*.61803+t*(.003+.014*depth))%1),y=h*((i*i*.37411)%1);
     c.fillStyle=color(.48+.28*Math.sin(i+t*(1+depth)),.8);
     c.beginPath();c.arc(x,y,.36+1.18*depth*depth,0,TAU);c.fill();
     if(i%16===0)glow(x,y,9,.36,.4);
    }
    break;
   case 'contours':
    for(let i=0;i<38;i++){
     c.beginPath();
     for(let x=-4;x<w+6;x+=5){
      const u=x/w,y=h*(.035+.012*i+.115*Math.sin(5*u+i*.065+t*.36)+.045*Math.cos(9*u-i*.06-t*.5));
      c.lineTo(x,y);
     }
     c.strokeStyle=color(.175+.1*Math.cos(i*.28-t),.25);c.lineWidth=i%6?1:1.9;c.stroke();
    }
    break;
   case 'ripple':
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
     const r=((i+t*.38+j*.5)%8)/8;
     c.beginPath();c.ellipse(w*(j?.2:.73),h*(j?.46:.14),r*w*.64,r*h*.46,-.22,0,TAU);
     c.strokeStyle=color(.42*Math.sin(r*Math.PI),.38);c.lineWidth=1.4;c.stroke();
    }
    break;
   default:
    for(let i=0;i<3;i++){
     const p=t*.45+i*2,dy=h*.065*Math.sin(p),end=h*([-.18,.56,.05][i]+.07*Math.cos(p));
     c.beginPath();c.moveTo(-4,h*[.72,.18,.83][i]+dy);
     c.bezierCurveTo(w*(.32+.11*Math.cos(p)),h*(i===1?.12:.65)+dy,w*(.63+.1*Math.sin(p)),h*(i===1?.4:.04)-dy,w+4,end);
     const shine=c.createLinearGradient(0,0,w,0),pos=.5+.38*Math.sin(p*1.2);
     shine.addColorStop(0,color(.25));shine.addColorStop(pos,color(.94,.78));shine.addColorStop(1,color(.37));
     c.strokeStyle=shine;c.lineWidth=1.4;c.stroke();
     c.lineTo(w+4,h);c.lineTo(-4,h);c.closePath();
     const fill=c.createLinearGradient(0,0,0,h*.68);
     fill.addColorStop(0,color(.72,.15));fill.addColorStop(.55,color(.29));fill.addColorStop(1,base||color(0));
     c.fillStyle=fill;c.fill();c.save();c.clip();glow(pos*w,h*(i===1?.32:.17),w*.23,.23,.26);c.restore();
    }
  }
}

// Legacy wallpaper IDs remain valid for presets, including wall-* on Sendai and Durango.
// Each frame is a function of the shared scene clock. Previews never advance simulation state.
const abstractEffects={contours:'Topography',digital:'Digital Rain',fireflies:'Fireflies'};
const paintAbstract=(()=>{
 const tau=Math.PI*2;
 // Stable positions across resizes and preview canvases, with independent oscillators.
 const fract=x=>x-Math.floor(x);
 const random=n=>fract(Math.sin(n*12.9898+78.233)*43758.5453);
 const flies=Array.from({length:64},(_,i)=>({
  x:random(i)*1080-60,y:random(i+88)*610-35,depth:random(i+771),
  speed:.35+.52*random(i+404),phase:tau*random(i+707)
 }));
 let spark;
 function fireflies(ctx,t){
  if(!spark){
   spark=document.createElement('canvas');spark.width=spark.height=80;
   const brush=spark.getContext('2d'),g=brush.createRadialGradient(40,40,0,40,40,40);
   g.addColorStop(0,'#fffbd3');g.addColorStop(.056,'#fff69a');g.addColorStop(.105,'#e6ff6390');
   g.addColorStop(.28,'#cdf65a38');g.addColorStop(.59,'#b7da4d10');g.addColorStop(1,'#b5ff3700');
   brush.fillStyle=g;brush.fillRect(0,0,80,80);
  }
  const haze=ctx.createRadialGradient(380+100*Math.sin(t*.072),470,0,480,450,620);
  haze.addColorStop(0,'#0b221f');haze.addColorStop(1,'#040b12');
  ctx.fillStyle=haze;ctx.fillRect(0,0,960,540);
  const wind=23*Math.sin(.24*t)+9*Math.cos(.39*t);
  for(const f of flies){
   const u=t*f.speed+f.phase;
   const x=f.x+wind*f.depth+32*Math.sin(.57*u)+12*Math.sin(1.74*u+f.phase);
   const y=f.y+34*Math.cos(.63*u)+10*Math.cos(1.4*u-f.phase);
   const pulse=.5+.5*Math.sin(2.3*u+.86*Math.sin(.72*u));
   const size=12+24*f.depth+6*pulse;
   ctx.globalAlpha=(.1+.9*pulse*pulse)*(.33+.66*f.depth);
   ctx.drawImage(spark,x-size/2,y-size/2,size,size);
  }
 }
 const glyphs='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ[]{}=+<>*';
 let atlas;
 function buildAtlas(){
  atlas=document.createElement('canvas');atlas.width=glyphs.length*20;atlas.height=48;
  const brush=atlas.getContext('2d');brush.font='15px SpaceMono, monospace';brush.textAlign='center';
  for(let row=0;row<2;row++){
   brush.fillStyle=row?'#a1ffd7':'#38d68b';
   for(let i=0;i<glyphs.length;i++)brush.fillText(glyphs[i],10+20*i,17+row*24);
  }
 }
 function rain(ctx,t){
  if(!atlas){
   buildAtlas();
   if(!document.fonts.check('15px SpaceMono'))document.fonts.load('15px SpaceMono').then(buildAtlas,()=>{});
  }
  ctx.fillStyle='#020b09';ctx.fillRect(0,0,960,540);
  for(let i=0;i<44;i++){
   const speed=2.6+random(i+17)*5.6,cycle=t*speed+random(i)*76;
   const period=44+i%13,run=Math.floor(cycle/period);
   const head=cycle%period,seed=53*i+run*271;
   const length=8+Math.floor(random(seed+66)*18);
   const depth=.38+.62*random(seed+9);
   for(let k=0;k<length;k++){
    const row=Math.floor(head)-k;
    if(row<0||row>32)continue;
    // Most characters persist as the leading cell descends. A few rewrite independently.
    const code=seed+row*17;
    const flip=code%5===0?Math.floor(t*1.6+i*.27):0;
    const glyph=Math.floor(random(code+flip)*glyphs.length);
    ctx.globalAlpha=depth*(k===0?.89:.69*(1-k/length)**1.55);
    ctx.drawImage(atlas,glyph*20,k===0?24:0,20,24,i*22+1,row*17-4,20,24);
   }
  }
 }
 // March a small scalar field, interpolating crossings between grid samples.
 // Most cells cross no level. Batch the minor and index lines into two strokes.
 const cols=96,rows=54,stride=cols+1,field=new Float32Array(stride*(rows+1));
 function topography(ctx,t){
  ctx.fillStyle='#071219';ctx.fillRect(0,0,960,540);
  for(let j=0;j<=rows;j++){
   const y=j/rows,dy=.41*Math.cos(y*6.3+t*.19);
   for(let i=0;i<=cols;i++){
    const x=i/cols;
    field[j*stride+i]=
     4.1*Math.sin(x*10.4+y*1.3+t*.155+dy)+
     3.7*Math.cos(y*7.8-x*2.2-t*.133)+
     2.55*Math.cos(x*6.2+y*5.3+t*.121)+
     1.32*Math.sin(x*15.1-y*8.6+.68*Math.sin(t*.22+x*4));
   }
  }
  const paths=[new Path2D(),new Path2D()];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const n=j*stride+i,a=field[n],b=field[n+1],c=field[n+stride+1],d=field[n+stride];
   const max=Math.max(a,b,c,d);
   for(let h=Math.floor(Math.min(a,b,c,d))+1;h<=max;h++){
    const p=paths[+(h%5===0)],x=i*10,y=j*10;
    const ab=(a<h)!==(b<h),bc=(b<h)!==(c<h),cd=(c<h)!==(d<h),da=(d<h)!==(a<h);
    const top=ab?x+10*(h-a)/(b-a):0,right=bc?y+10*(h-b)/(c-b):0;
    const bottom=cd?x+10*(h-d)/(c-d):0,left=da?y+10*(h-a)/(d-a):0;
    if(ab&&bc&&cd&&da){
     const join=(a-h)*(c-h)>(b-h)*(d-h);
     p.moveTo(top,y);p.lineTo(join?x+10:x,join?right:left);
     p.moveTo(bottom,y+10);p.lineTo(join?x:x+10,join?left:right);
    }else if(ab){
     p.moveTo(top,y);
     if(bc)p.lineTo(x+10,right);else if(cd)p.lineTo(bottom,y+10);else p.lineTo(x,left);
    }else if(bc){
     p.moveTo(x+10,right);if(cd)p.lineTo(bottom,y+10);else p.lineTo(x,left);
    }else if(cd){p.moveTo(bottom,y+10);p.lineTo(x,left)}
   }
  }
  ctx.lineCap='round';ctx.strokeStyle='#49869696';ctx.lineWidth=1.15;ctx.stroke(paths[0]);
  ctx.strokeStyle='#82bfcbab';ctx.lineWidth=1.7;ctx.stroke(paths[1]);
 }
 const painters={contours:topography,digital:rain,fireflies};
 const start=Math.random()*600;
 return (ctx,key,t)=>{
  ctx.save();ctx.scale(ctx.canvas.width/960,ctx.canvas.height/540);
  painters[key](ctx,start+t);ctx.restore();
 };
})();
