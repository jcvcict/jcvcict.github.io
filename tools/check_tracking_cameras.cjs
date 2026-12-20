const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||path.join(os.tmpdir(),'portfolio-browser-check','node_modules','playwright-core'));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.TEST_URL||'http://127.0.0.1:8765')+'/projects/match-intelligence/');
  const stage=page.locator('[data-pitch-stage]');
  await stage.locator('canvas').waitFor();
  await page.locator('[data-play]').click();
  await page.locator('[data-timeline]').fill('5');
  for(const mode of ['group','tactical','sideline','ball','wide','top','broadcast','free']){
    await page.locator('[data-camera]').selectOption(mode);
    assert.equal(await stage.getAttribute('data-camera-mode'),mode);
  }
  assert.equal(await page.locator('[data-flight-controls]').isVisible(),true);
  await page.locator('[data-camera]').selectOption('tactical');
  await page.locator('[data-follow-distance]').fill('45');
  await page.locator('[data-follow-reset]').click();
  assert.equal(await page.locator('[data-follow-distance]').inputValue(),'90');
  await page.locator('[data-camera]').selectOption('free');
  await stage.focus();await page.waitForTimeout(400);
  const before=await stage.screenshot();
  await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
  const after=await stage.screenshot();assert.notDeepEqual(before,after);
  await page.locator('[data-camera]').selectOption('broadcast');
  assert.equal(await page.locator('[data-camera-settings]').isVisible(),true);
  await page.locator('[data-zoom]').fill('2');
  assert.match(await page.locator('[data-value="zoom"]').innerText(),/2.0/);
  await page.locator('[data-broadcast-reset]').click();
  assert.equal(await page.locator('[data-zoom]').inputValue(),'1');
  await page.locator('.tracking-split').screenshot({path:path.join(os.tmpdir(),'broadcast-camera-check.png')});
  await page.locator('.tracking-video [data-view-mode="video"]').click();
  assert.equal(await page.locator('[data-viewer]').getAttribute('data-focus'),'video');
  assert.equal(await stage.isVisible(),false);
  await page.locator('.tracking-focus-controls [data-view-mode="field"]').click();
  assert.equal(await stage.isVisible(),true);
  await page.locator('.tracking-focus-controls [data-view-mode="both"]').click();
  assert.equal(await page.locator('[data-viewer]').getAttribute('data-focus'),'both');
  assert.deepEqual(errors,[]);
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
