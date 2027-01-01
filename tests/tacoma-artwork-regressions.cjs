const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
 try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
   const dimensions = [[64,64],[128,128],[192,192],[512,512],[800,400],[400,800],[600,900]];
   const library = dimensions.map(([width,height],i) => ({id:'g'+i,title:'Artwork '+i,genre:'Test',favorite:true,lastPlayed:100+i,package:'test.game',image:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#cb4264"/></svg>`)}));
   window.Portal = {view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(library),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(() => typeof restoring !== 'undefined' && !restoring);
  await page.evaluate(() => applyAppearanceValues(builtinAppearancePresets.find(p => p.name === 'Mixtape').values));
  let checks = 0;
  for (const [width,height] of [[1097,592],[800,600],[900,600],[960,600],[1260,540],[640,320]]) {
   await page.setViewportSize({width,height});
   for (const mode of ['favorites','recent','directory','titles']) {
    await page.evaluate(mode => {tacomaPageTo(mode==='favorites'?0:mode==='recent'?1:2);if(mode==='titles')tacomaOpenCategory('');},mode);
    for (const fit of ['cover','contain']) {
     await page.evaluate(fit => setArtFit(fit),fit);
     let expectedFrame;
     for (let index=0;index<(mode==='titles'?7:1);index++) {
      if(mode==='titles')await page.evaluate(index => tacomaSelect(index),index);
      const selector = mode==='favorites'||mode==='recent'?'#grid .tc-row img':'#tacoma-art img';
      await page.locator(selector).evaluateAll(images => Promise.all(images.map(image => {image.loading='eager';return image.decode();})));
      const frames = await page.locator(selector).evaluateAll(images => images.map(image => {
       const rect=image.getBoundingClientRect(),panel=image.parentElement.getBoundingClientRect();
       return {width:rect.width,height:rect.height,panelWidth:panel.width,panelHeight:panel.height,fit:getComputedStyle(image).objectFit};
      }));
      for(const frame of frames){
       const context=JSON.stringify({width,height,mode,fit,index,frame});
       assert.equal(frame.fit,fit,context);
       assert.ok(Math.abs(frame.width*1.5-frame.height)<1, 'portrait frame: '+context);
       assert.ok(frame.width<=frame.panelWidth+1&&frame.height<=frame.panelHeight+1,'panel bounds: '+context);
       if(mode==='titles'){
        if(expectedFrame)assert.ok(Math.abs(frame.width-expectedFrame.width)<1&&Math.abs(frame.height-expectedFrame.height)<1,'resolution-independent sizing: '+context);
        expectedFrame=frame;
        assert.ok(Math.abs(frame.height-Math.min(frame.panelHeight,frame.panelWidth*1.5))<1,'use available space: '+context);
       }
       checks++;
      }
     }
     await page.evaluate(() => {showDialog('#settings-dialog');updateAppearancePreview();});
     await page.locator('.appearance-sample img').evaluate(image => image.decode());
     await page.evaluate(() => updateAppearancePreview());
     const preview = await page.locator('.appearance-sample img').evaluate(image => ({fit:getComputedStyle(image).objectFit,width:parseFloat(image.style.width),height:parseFloat(image.style.height)}));
     assert.equal(preview.fit,fit,'settings preview Fill/Fit');
     assert.ok(Math.abs(preview.width*1.5-preview.height)<1,'settings preview portrait frame');
     await page.evaluate(() => hideDialog('#settings-dialog'));
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Tacoma artwork checks passed: '+checks+' frames; Fill/Fit, small icons, image ratios, all views, six screen sizes');
 } finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode=1;});
