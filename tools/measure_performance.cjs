// Local, cold-cache measurements. Set PLAYWRIGHT_CORE and CHROME_PATH as in check_site.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = process.cwd()
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.mp4':'video/mp4' }
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname))
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end()
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end()
  const size = fs.statSync(file).size
  const headers = { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
    'Accept-Ranges':'bytes', 'Cache-Control':'no-store' }
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
  if (range) {
    const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start > end || start >= size) return res.writeHead(416, { 'Content-Range':'bytes */' + size }).end()
    res.writeHead(206, { ...headers, 'Content-Range':`bytes ${start}-${end}/${size}`, 'Content-Length':end-start+1 })
    fs.createReadStream(file, { start, end }).pipe(res)
  } else {
    res.writeHead(200, { ...headers, 'Content-Length':size })
    fs.createReadStream(file).pipe(res)
  }
})
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH, headless:true })
  const rows = []
  let largestResources = []
  try {
    for (let run = 1; run <= 5; run++) {
      const context = await browser.newContext({ viewport:{ width:390, height:800 }, deviceScaleFactor:1 })
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled:true })
      await cdp.send('Network.emulateNetworkConditions', {
        offline:false, latency:150, downloadThroughput:200000, uploadThroughput:93750
      })
      let completedBytes = 0
      cdp.on('Network.loadingFinished', event => { completedBytes += event.encodedDataLength })
      await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil:'load', timeout:120000 })
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0)
      await page.waitForTimeout(500)
      const fcp = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0].startTime)
      const bytesBefore = completedBytes
      if (run === 1) largestResources = await page.evaluate(() => performance.getEntriesByType('resource')
        .map(r => ({ path:new URL(r.name).pathname, bytes:r.transferSize }))
        .sort((a,b) => b.bytes-a.bytes).slice(0, 8))
      await page.evaluate(() => {
        const video = document.querySelector('#film')
        window.firstVideoReady = new Promise((resolve, reject) => {
          video.addEventListener('loadeddata', () => resolve(performance.now()), { once:true })
          video.addEventListener('error', () => reject(new Error('Video failed')), { once:true })
        })
        window.videoStart = performance.now()
      })
      await page.locator('[data-cat="0"]').click()
      const videoMs = await page.evaluate(async () => (await window.firstVideoReady) - window.videoStart)
      rows.push({ run, fcp_ms:Math.round(fcp), completed_bytes_before_interaction:bytesBefore,
        first_video_ms:Math.round(videoMs) })
      await context.close()
    }
    const median = key => rows.map(row => row[key]).sort((a,b) => a-b)[2]
    console.log(JSON.stringify({ conditions:{ viewport:'390x800', latency_ms:150, download_bytes_s:200000,
      upload_bytes_s:93750, cache:'disabled', host:'local HTTP', interaction:'select video category' },
      runs:rows, largest_resources_first_run:largestResources, median:{ fcp_ms:median('fcp_ms'),
        completed_bytes_before_interaction:median('completed_bytes_before_interaction'),
        first_video_ms:median('first_video_ms') } }, null, 2))
  } finally { await browser.close(); server.close() }
}
main().catch(error => { console.error(error); server.close(); process.exitCode = 1 })
