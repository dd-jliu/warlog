// Writes a plain static site from the last build: index.html, report/index.html and app.js.
// Run `npm run build -- --static` first, then `node scripts/export-static.mjs [outDir]`.
// Every link stays relative, so the folder works at a domain root or under a sub-path.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(process.argv[2] || resolve(root, '..', 'warlog-static'))

const flag = await readFile(resolve(root, 'src/.build/static.flag'), 'utf8').catch(() => '')
if (flag.trim() !== '1') {
  console.error('The last build is not a static client. Run: npm run build -- --static')
  process.exit(1)
}

const html = await readFile(resolve(root, 'src/page.html'), 'utf8')
const js = await readFile(resolve(root, 'src/.build/client.txt'), 'utf8')

const app = '<script src="/app.js?v=5"></script>'
const nav = '<a href="/">对战模拟</a><a href="/report">战报档案</a>'
if (!html.includes(app) || !html.includes(nav)) throw Error('src/page.html no longer has the expected script and nav tags')

// home -> simulator, report -> the archive page; base is the directory of each file.
const home = html.replace(nav, '<a href="./">对战模拟</a><a href="report/index.html">战报档案</a>').replace(app, '<script src="app.js?v=5"></script>')
const report = html
  .replace(nav, '<a href="../">对战模拟</a><a href="./">战报档案</a>')
  // The host may serve this page from a sub-path, so flag it instead of reading the URL.
  .replace(app, '<script>window.__WARLOG_REPORT__=true</script>' + '<script src="../app.js?v=5"></script>')

await rm(out, { recursive: true, force: true })
await mkdir(resolve(out, 'report'), { recursive: true })
await writeFile(resolve(out, 'index.html'), home)
await writeFile(resolve(out, 'report/index.html'), report)
await writeFile(resolve(out, 'app.js'), js)
console.log('Exported a static site to ' + out + ' (app.js ' + (js.length / 1024).toFixed(0) + ' KB)')
