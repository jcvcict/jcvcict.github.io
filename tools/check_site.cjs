// Set PLAYWRIGHT_CORE to the installed playwright-core package if it is not on NODE_PATH.
const engines = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = process.cwd()
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.jpg':'image/jpeg', '.webp':'image/webp', '.mp4':'video/mp4', '.pdf':'application/pdf',
  '.vtt':'text/vtt; charset=utf-8' }
const server = http.createServer((req,res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname))
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end(); return }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html')
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return }
  const size = fs.statSync(file).size
  const headers = {'Content-Type':mime[path.extname(file)] || 'application/octet-stream',
    'Accept-Ranges':'bytes'}
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
  let start = 0, end = size - 1
  if (range) {
    start = Number(range[1]); end = range[2] ? Math.min(Number(range[2]), end) : end
    if (start > end || start >= size) { res.writeHead(416, {'Content-Range':`bytes */${size}`}).end(); return }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  }
  headers['Content-Length'] = Math.max(0, end - start + 1)
  res.writeHead(range ? 206 : 200, headers)
  if (req.method === 'HEAD' || size === 0) { res.end(); return }
  fs.createReadStream(file, {start,end}).pipe(res)
})
async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  const engine = process.env.BROWSER_ENGINE || 'chromium'
  const browser = await engines[engine].launch({
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath:process.env.CHROME_PATH } : {}),
    headless:true
  })
  const failures = []
  try {
    for (const width of [320, 390, 1280]) {
      const page = await browser.newPage({viewport:{width,height:800}})
      page.on('pageerror', e => failures.push(e.message))
      const routes = ['/', '/en/', ...fs.globSync('projects/**/index.html')
        .map(p=>'/'+p.replaceAll('\\','/').replace(/index\.html$/, ''))]
      for (const route of routes) {
        const response = await page.goto(base+route)
        if (response.status() !== 200) failures.push(route + ' HTTP ' + response.status())
        if (await page.locator('h1').count() !== 1) failures.push(route + ' h1 count')
        if (await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth+1)) failures.push(route + ' overflow')
      }
      await page.goto(base+'/')
      await page.locator('[data-cat="1"]').focus()
      await page.locator('[data-cat="1"]').press('Enter')
      if (await page.evaluate(()=>document.activeElement?.dataset.cat) !== '1') failures.push('category focus')
      await page.locator('[data-count="1"]').focus()
      await page.locator('[data-count="1"]').press('Enter')
      if (await page.evaluate(()=>document.activeElement?.dataset.count) !== '1') failures.push('count focus')
      await page.locator('[data-profile="1"]').focus()
      await page.locator('[data-profile="1"]').press('Enter')
      if (await page.evaluate(()=>document.activeElement?.dataset.profile) !== '1') failures.push('profile focus')
      await page.locator('#resetDemo').click()
      await page.goto(base+'/en/')
      if (await page.locator('html').getAttribute('lang') !== 'en') failures.push('English language')
      await page.locator('[data-cat="2"]').click()
      if (await page.locator('#cuePoint').count() !== 1) failures.push('Missing evidence cue')
      for (const home of ['/', '/en/']) {
        await page.goto(base+home)
        const featured = page.locator('#demostraciones video')
        if (await featured.count() !== 3) failures.push(home + ' missing featured videos')
        if (width === 1280) {
          for (const video of await featured.all()) {
            const src = await video.getAttribute('src')
            const track = await video.locator('track').getAttribute('src')
            if (!(await page.request.head(new URL(src, base+home).href)).ok() ||
                !(await page.request.head(new URL(track, base+home).href)).ok())
              failures.push(home + ' missing featured asset')
            await video.evaluate(async element => {
              element.muted = true
              await element.play()
            })
            await page.waitForFunction(element => element.currentTime > 0.1, await video.elementHandle())
            await video.evaluate(element => element.pause())
          }
        }
        await page.locator('[data-cat="-1"]').click()
        await page.locator('#playlist img[src]').first().waitFor({ state:'attached' })
        const assets = await page.locator('#playlist img, .roster img').evaluateAll(nodes =>
          nodes.map(n => new URL(n.dataset.src || n.src, document.baseURI).href))
        for (const asset of assets) {
          if (!(await page.request.head(asset)).ok()) failures.push(home + ' missing ' + asset)
        }
        await page.locator('[data-index="1"]').click()
        const video = await page.locator('#film').evaluate(n => n.src)
        if (!(await page.request.head(video)).ok()) failures.push(home + ' missing video ' + video)
        await page.locator('details:has(video[data-poster]) summary').click()
        await page.waitForFunction(() => !!document.querySelector('video[data-poster]')?.getAttribute('poster'))
        const secondary = page.locator('details video[data-poster]')
        const secondarySrc = await secondary.getAttribute('src')
        const secondaryTrack = await secondary.locator('track').getAttribute('src')
        const lang = home === '/en/' ? 'en' : 'es'
        if (!secondarySrc.includes('media/editions/' + lang + '/plantilla.mp4') ||
            !(await page.request.head(new URL(secondaryTrack, base + home).href)).ok())
          failures.push(home + ' missing localized squad edition')
      }
      const clipPage = base + '/projects/match-intelligence/clips/corner/en/'
      await page.goto(clipPage)
      const seek = page.locator('[data-seek]')
      await seek.click()
      await page.waitForFunction(() => {
        const video = document.querySelector('main video')
        return video.readyState >= 1 && Math.abs(video.currentTime - 15.25) < 0.2
      }, undefined, { timeout:15000 })
      const track = page.locator('main video track')
      if (!(await page.request.get(await track.getAttribute('src').then(src => new URL(src, clipPage).href))).ok())
        failures.push('Missing visual guide')
      await page.close()
    }
  } finally { await browser.close(); server.close() }
  if (failures.length) throw Error(failures.join('\n'))
  console.log('Routes, responsive widths and keyboard focus passed.')
}
main().catch(e=>{ console.error(e); server.close(); process.exitCode=1 })
