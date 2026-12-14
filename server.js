const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { randomBytes } = require('node:crypto')
const { openVotes, validBallot } = require('./votes')
const root = path.join(__dirname, 'public')
const types = {
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  webmanifest: 'application/manifest+json',
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  woff2: 'font/woff2',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
  mp4: 'video/mp4',
  txt: 'text/plain; charset=utf-8',
}
function localAddress() {
  const candidates = Object.values(os.networkInterfaces())
    .flat()
    .filter((x) => x.family === 'IPv4' && !x.internal)
  return (
    candidates.find((a) => a.address.startsWith('192.168.'))?.address ||
    candidates[0]?.address ||
    'localhost'
  )
}
function sendFile(req, res, url) {
  const file = url === '/' ? 'index.html' : url.slice(1)
  const allowed =
    /^(?:brand\/(?:ball\.svg|icon-(?:32|192|512)\.png|apple-touch-icon\.png|preview\.png|site\.webmanifest)|favicon\.ico|vendor\/(?:qrcode\.js|LICENSE\.txt)|index\.html|credits\.txt|OFL\.txt|black\.woff2|(?:wechat|alipay)\.png|js\/[\w-]+\.js|css\/[\w-]+\.css|media\/\d{2}\/(?:portrait\.png|life\.(?:webp|jpg|png)|court\.jpg|video\.mp4))$/
  const full = path.join(root, file)
  if (!allowed.test(file) || !fs.existsSync(full)) return res.writeHead(404).end()
  const { size } = fs.statSync(full)
  res.setHeader('Content-Type', types[path.extname(file).slice(1)])
  res.setHeader('Accept-Ranges', 'bytes')
  res.setHeader('Cache-Control', /^(wechat|alipay)\.png$/.test(file) ? 'no-store' : 'no-cache')
  let start = 0,
    end = size - 1
  // 移动端视频播放器会分段取文件，也可能只请求末尾字节。
  if (req.headers.range) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
    const reject = () => res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
    if (!range || (!range[1] && !range[2])) return reject()
    if (!range[1]) start = Math.max(size - Number(range[2]), 0)
    else {
      start = Number(range[1])
      if (range[2]) end = Math.min(Number(range[2]), end)
    }
    if (start > end) return reject()
    res.statusCode = 206
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size)
  }
  res.setHeader('Content-Length', end - start + 1)
  if (req.method === 'HEAD') return res.end()
  const stream = fs.createReadStream(full, { start, end })
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy())
  stream.pipe(res)
}
const validId = (x) => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x)
function createApp({
  dbFile = process.env.DB || path.join(__dirname, 'data', 'votes.sqlite'),
  trial = process.env.ENABLE_TEST === '1',
  share = process.env.PUBLIC_URL,
} = {}) {
  // 只信任部署配置，不使用任意请求头构造海报地址。
  const canonical = share ? new URL(share) : null
  if (canonical && !['https:', 'http:'].includes(canonical.protocol))
    throw Error('Invalid PUBLIC_URL')
  const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  const db = openVotes(dbFile),
    ip = localAddress()
  const server = http.createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    const fail = (status) => res.writeHead(status).end()
    res.setHeader('Cache-Control', 'no-store')
    try {
      const entry = canonical
        ? canonical.origin + '/'
        : 'http://' + ip + ':' + server.address().port + '/'
      if (url === '/' || url === '/index.html') {
        if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
        const html = template.replaceAll('__ENTRY__', entry)
        res.setHeader('Content-Type', types.html)
        res.setHeader('Content-Length', Buffer.byteLength(html))
        return res.end(req.method === 'HEAD' ? undefined : html)
      }
      if (url === '/wechat.png' || url === '/alipay.png') {
        res.setHeader('X-Robots-Tag', 'noindex, noarchive')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      }

      if (url === '/config.js') {
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        return res.end('window.trialEnabled=' + trial + ';')
      }
      if (url !== '/api') {
        if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
        return sendFile(req, res, url)
      }
      res.setHeader('Content-Type', 'application/json')
      const cookie = (req.headers.cookie || '')
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith('face_vote='))
        ?.slice(10)
      // 旧版浏览器在 localStorage 留下的随机 ID 只用于恢复已存在的记录。
      const legacy = req.headers['x-draft']
      const id = validId(cookie)
        ? cookie
        : validId(legacy) && db.read(legacy)
          ? legacy
          : randomBytes(16).toString('hex')
      res.setHeader(
        'Set-Cookie',
        'face_vote=' + id + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000',
      )
      if (req.method === 'POST') {
        if (!validId(cookie) || req.headers['content-type']?.split(';')[0] !== 'application/json')
          return fail(403)
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > 600) return fail(413)
        }
        let ballot
        try {
          ballot = JSON.parse(body)
        } catch {
          return fail(400)
        }
        if (!validBallot(ballot?.a, ballot?.order)) return fail(400)
        res.statusCode = db.submit(id, ballot.a, ballot.order)
      } else if (req.method !== 'GET') return fail(405)
      const pay = ['wechat', 'alipay'].filter((x) => fs.existsSync(path.join(root, x + '.png')))
      res.end(
        JSON.stringify({
          ...db.stats,
          mine: db.read(id),
          key: id,
          share: entry,
          pay,
        }),
      )
    } catch (error) {
      console.error('Request failed', error.message)
      if (!res.headersSent) fail(500)
      else res.destroy()
    }
  })
  server.once('close', db.close)
  return server
}
if (require.main === module) {
  const server = createApp()
  server.listen(Number(process.env.PORT || 3812), process.env.HOST || '0.0.0.0', () => {
    const { port } = server.address()
    console.log(
      'Local http://localhost:' + port + '/   LAN http://' + localAddress() + ':' + port + '/',
    )
    if (process.env.ENABLE_TEST === '1')
      console.log('Preview http://localhost:' + port + '/?test=1')
  })
}
module.exports = { createApp }
