const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage();const out=path.resolve('output/opening-aspect-audit');fs.mkdirSync(out,{recursive:true});
 for(const [name,width,height] of [['dmg',551,480],['4-3',800,600],['3-2',900,600],['16-10',960,600],['21-9',980,420],['small-phone',840,360]]){
  await page.setViewportSize({width,height});await page.goto(pathToFileURL(path.resolve('app/src/main/assets/startup/index.html')).href);
  const r=await page.evaluate(()=>{
   draw(4.25);can.style.visibility='visible';
   const w=can.width,h=can.height,data=ctx.getImageData(0,0,w,h).data;
   let x=w,y=h,right=0,bottom=0;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(data[(j*w+i)*4]<155)continue;
    x=Math.min(i,x);y=Math.min(j,y);right=Math.max(i,right);bottom=Math.max(j,bottom);
   }
   return {x,y,right,bottom,w,h}
  });
  assert.ok(r.x>0&&r.y>0&&r.right<r.w-1&&r.bottom<r.h-1,name+' full console visible');
  assert.ok(r.right-r.x>Math.min(width,height*16/9)*.88,name+' full-size shell');
  assert.ok(Math.abs(r.x+r.right+1-r.w)<4&&Math.abs(r.y+r.bottom+1-r.h)<r.h*.05,name+' console centered');
  await page.screenshot({path:path.join(out,name+'.png')});
 }
 console.log('PASS opening animation fits and centers on all target screen ratios');
 for(const reduced of [false,true]){
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await page.reload();
  const result=await page.evaluate(async()=>{
   let next,done=0,now=0;
   window.StartupHost={complete:()=>done++};
   window.requestAnimationFrame=f=>{next=f;return 1};
   performance.now=()=>now;
   await startOpening(false);
   const sample=ms=>{
    now=60+ms;next();
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
    // Macro LED, LCD, and settled mouth at the 840 × 360 viewport.
    return [pixel(427,126)[0],pixel(510,140)[1],pixel(420,189)[1],done];
   };
   return [0,200,390,3250,4250,4849,4851].map(sample);
  });
  const [start,lit,bright,before,smile,hold,end]=result;
  if(reduced)assert.deepEqual(start,smile);
  else{
   assert.ok(lit[0]>start[0]);assert.ok(bright[0]>lit[0]);
   assert.ok(before[1]>lit[1]);
   assert.ok(before[2]>150&&smile[2]<110);
  }
  assert.deepEqual(hold,smile);assert.equal(hold[3],0);assert.equal(end[3],1);
 }
 console.log('PASS power light, LCD, smile and shorter hold with normal and reduced motion');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
