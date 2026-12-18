import http from 'node:http'
import fs from 'node:fs'
import { extname } from 'node:path'
import { execFileSync } from 'node:child_process'
execFileSync(process.execPath, ['scripts/build.js'], { stdio: 'inherit' })
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
}
const port = Number(process.env.PORT || 4173)
http
  .createServer((req, res) => {
    let file
    try {
      file = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1)
    } catch {
      res.writeHead(400)
      res.end()
      return
    }
    if (!file || file.endsWith('/')) file += 'index.html'
    else if (fs.existsSync(file + '/index.html') && /^[a-z0-9_-]+$/i.test(file)) {
      res.writeHead(301, { Location: '/' + file + '/' })
      res.end()
      return
    }
    const allowed =
      JSON.parse(fs.readFileSync('scripts/generated.json')).includes(file) ||
      /^(assets|images|show)\/[^\\\0]+$/.test(file) ||
      /^favicon\.(ico|png)$/.test(file)
    const ok = allowed && !file.includes('..') && fs.statSync(file, { throwIfNoEntry: false })?.isFile()
    if (!ok) file = '404.html'
    res.writeHead(ok ? 200 : 404, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    })
    fs.createReadStream(file).pipe(res)
  })
  .listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))
