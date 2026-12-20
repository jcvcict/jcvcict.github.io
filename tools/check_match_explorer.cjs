const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||path.join(os.tmpdir(),'portfolio-browser-check','node_modules','playwright-core'));
const base=process.env.TEST_URL||'http://127.0.0.1:8765';
const executablePath=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
(async()=>{
  const browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1360,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/projects/match-intelligence/',{waitUntil:'networkidle'});
    await page.locator('[data-case]').first().waitFor({timeout:60000});
    assert.equal(await page.locator('[data-case]').count(),4);
    await page.locator('[data-pitch-stage] canvas').waitFor({timeout:60000});
    for(const id of ['hudl_4600528','yt_VqOS5HOs32Y','yt_XJnpJRaVjwY']){
      await page.goto(base+'/projects/match-intelligence/?partido='+id,{waitUntil:'domcontentloaded'});
      await page.locator('[data-case="'+id+'"].active').waitFor({timeout:60000});
      await page.locator('[data-pitch-stage] canvas').waitFor({timeout:60000});
      await page.waitForFunction(()=>document.querySelector('[data-match-video]').readyState>=2,{timeout:60000});
      const geometry=await page.evaluate(async id=>{
        const data=await fetch('/content/processed/'+id+'/overlay.json').then(r=>r.json());
        const v=document.querySelector('[data-match-video]').getBoundingClientRect();
        const c=document.querySelector('.mx-pose-overlay').getBoundingClientRect();
        const field=document.querySelector('[data-pitch-stage]').getBoundingClientRect();
        return {width:data.width,height:data.height,videoWidth:v.width,videoHeight:v.height,videoTop:v.top,fieldTop:field.top,
          overlayWidth:c.width,overlayHeight:c.height,fieldWidth:field.width,fieldHeight:field.height};
      },id);
      assert.equal(geometry.width,1280);assert.equal(geometry.height,720);
      assert.ok(Math.abs(geometry.videoWidth-geometry.overlayWidth)<2);
      assert.ok(Math.abs(geometry.videoHeight-geometry.overlayHeight)<2);
      assert.ok(Math.abs(geometry.fieldWidth/geometry.fieldHeight-16/9)<.03);
      assert.ok(Math.abs(geometry.videoWidth/geometry.videoHeight-16/9)<.03);
      assert.ok(Math.abs(geometry.videoTop-geometry.fieldTop)<3);
      await page.locator('[data-match-video]').evaluate(v=>{v.pause();v.currentTime=5;});
      await page.locator('[data-camera]').selectOption('broadcast');
      await page.locator('[data-pitch-stage]').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector('[data-pitch-stage]').dataset.renderedMode==='broadcast'&&
        Number(document.querySelector('[data-pitch-stage]').dataset.rendered)>0,{timeout:30000});
      await page.locator('[data-pitch-stage]').hover();
      await page.mouse.wheel(0,-100);
      await page.locator('[data-overlay]').check();
      await page.locator('[data-pose]').check();
      assert.ok(await page.locator('[data-stats]').innerText());
      assert.ok(await page.locator('[data-metrics]').innerText());
    }
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.goto(base+'/projects/match-intelligence/en/',{waitUntil:'domcontentloaded'});
    await page.locator('.mx-pipeline h2').waitFor({timeout:60000});
    assert.equal(await page.locator('.mx-pipeline h2').innerText(),'System demonstrations');
    assert.deepEqual(errors,[]);
    console.log('Processed demonstrations verified');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
