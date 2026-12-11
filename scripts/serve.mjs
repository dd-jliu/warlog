import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.env.PORT || 8787)
const worker = (await import(pathToFileURL(resolve(root, 'dist/server/index.js')).href)).default

const server = createServer(async (req, res) => {
  try {
    const request = new Request('http://127.0.0.1:' + port + req.url, { method: req.method })
    const response = await worker.fetch(request)
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (e) {
    res.writeHead(500)
    res.end(String(e))
  }
})

server.listen(port, '127.0.0.1', () => console.log('Warlog on http://127.0.0.1:' + port))
