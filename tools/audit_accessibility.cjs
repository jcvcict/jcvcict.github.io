const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axePath = require.resolve(process.env.AXE_CORE || 'axe-core/axe.min.js')
const { pathToFileURL } = require('node:url')
const path = require('node:path')

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true})
  const clips = require('../content/clips.json').clips
  const routes = ['index.html','en/index.html', ...['match-intelligence','fc-assistant','citybrain','simulator']
    .flatMap(x=>['projects/'+x+'/index.html','projects/'+x+'/en/index.html']),
    ...clips.flatMap(c=>['projects/match-intelligence/clips/'+c[0]+'/index.html',
      'projects/match-intelligence/clips/'+c[0]+'/en/index.html']),
    'projects/fc-assistant/animation/index.html','projects/fc-assistant/animation/en/index.html']
  let issues = 0
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({viewport:{width,height:800}})
      for (const route of routes) {
        await page.goto(pathToFileURL(path.resolve(route)).href)
        await page.addScriptTag({path:axePath})
        const states = route === 'index.html' || route === 'en/index.html'
          ? ['initial','camera','players','identity','ball','prediction','demo','expanded'] : ['initial']
        for (const state of states) {
          if (state !== 'initial') await page.evaluate(state => {
            if (state === 'expanded') {
              document.querySelectorAll('details').forEach(detail => { detail.open = true })
            } else if (state === 'demo') {
              document.querySelector('[data-count="1"]').click()
              document.querySelector('[data-profile="1"]').click()
            } else {
              const keys=['camera','players','identity','ball','prediction']
              document.querySelector('[data-unit="'+keys.indexOf(state)+'"]').click()
            }
          },state)
          const result = await page.evaluate(async () => await axe.run(document, {
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
          }))
          for (const v of result.violations) {
            issues += v.nodes.length
            console.log(JSON.stringify({route,width,state,id:v.id,impact:v.impact,
              nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,8)}))
          }
        }
      }
      await page.close()
    }
  } finally { await browser.close() }
  console.log('Affected nodes across pages and widths:', issues)
  if (issues) process.exitCode = 1
}
main().catch(e=>{console.error(e);process.exitCode=1})
