const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { once } = require('node:events')
const { createApp } = require('../server')
const root = path.join(__dirname, '../public')
async function run(opts, callback) {
  const server = createApp({ dbFile: ':memory:', trial: false, ...opts })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    await callback((url, init) => fetch('http://127.0.0.1:' + server.address().port + url, init))
  } finally {
    server.close()
    await once(server, 'close')
  }
}
test('12 位球员、60 条锐评、48 个素材文件和页面脚本', async () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
  const { players, labels } = vm.runInNewContext(read('js/players.js') + '\n;({players,labels})')
  assert.equal(players.length, 12)
  assert.equal(labels.length, 5)
  const html = read('index.html')
  const files = Array.from(html.matchAll(/<script src="\/(js\/[\w-]+\.js)"/g), (m) => m[1])
  assert.ok(files.length > 0)
  new vm.Script(files.map(read).join('\n;\n'))
  await run({}, async (get) => {
    for (const file of [...files, 'css/style.css', 'credits.txt', 'black.woff2', 'OFL.txt']) {
      const res = await get('/' + file, { method: 'HEAD' })
      assert.equal(res.status, 200, file)
    }
    for (const [id, p] of players.entries()) {
      assert.equal(p.id, id)
      assert.equal(p.roasts.length, 5)
      assert.equal(p.colors.length, 3)
      assert.ok(
        p.name &&
          p.en &&
          p.short &&
          p.caption &&
          p.salary > 0 &&
          p.impression &&
          p.roasts.every(Boolean),
      )
      const dir = 'media/' + String(id).padStart(2, '0') + '/'
      for (const f of ['portrait.png', p.life, 'court.jpg', 'video.mp4']) {
        const res = await get('/' + dir + f, { headers: { Range: 'bytes=0-11' } })
        assert.equal(res.status, 206, dir + f)
        const bytes = Buffer.from(await res.arrayBuffer())
        const signature = {
          '.png': '89504e47',
          '.jpg': 'ffd8',
          '.webp': '52494646',
          '.mp4': '66747970',
        }[path.extname(f)]
        assert.ok(
          bytes
            .subarray(f.endsWith('mp4') ? 4 : 0)
            .toString('hex')
            .startsWith(signature),
          dir + f,
        )
      }
    }
    assert.equal(
      (await get('/media/00/video.mp4', { headers: { Range: 'bytes=9999999999-' } })).status,
      416,
    )
    for (const f of [
      '/server.js',
      '/data/votes.sqlite',
      '/docs/maintenance.md',
      '/.env',
      '/test/app.test.js',
    ])
      assert.equal((await get(f)).status, 404)
    assert.match(await (await get('/config.js')).text(), /false/)
  })
})
test('测试开关与自定义分享地址', async () => {
  await run({ trial: true, share: 'https://example.org/' }, async (get) => {
    assert.match(await (await get('/config.js')).text(), /true/)
    assert.equal((await (await get('/api')).json()).share, 'https://example.org/')
  })
})
test('首次提交、重试幂等、拒绝改票、重启与旧 ID 恢复', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'face-draft-'))
  const dbFile = path.join(tmp, 'fixture.sqlite')
  t.after(() => {
    fs.unlinkSync(dbFile)
    fs.rmdirSync(tmp)
  })
  let id, cookie
  const a = Array.from({ length: 12 }, (_, i) => i % 5),
    order = a.map((_, i) => 11 - i)
  await run({ dbFile }, async (get) => {
    const start = await get('/api')
    cookie = start.headers.get('set-cookie').split(';')[0]
    const first = await start.json()
    id = first.key
    assert.equal(first.total, 0)
    const post = (body, token = cookie) =>
      get('/api', {
        method: 'POST',
        headers: { cookie: token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    assert.equal((await post({ a, order }, '')).status, 403)
    for (const bad of [
      { a: [], order },
      { a, order: Array(12).fill(0) },
      { a: Array(12).fill(5), order },
    ])
      assert.equal((await post(bad)).status, 400)
    assert.equal((await post({ a, order })).status, 200)
    assert.equal((await post({ a, order })).status, 200)
    assert.equal((await post({ a: Array(12).fill(0), order })).status, 409)
  })
  await run({ dbFile }, async (get) => {
    for (const headers of [{ cookie }, { 'X-Draft': id }]) {
      const r = await (await get('/api', { headers })).json()
      assert.deepEqual(r.mine, { a, order })
      assert.equal(r.total, 1)
      a.forEach((g, i) => assert.equal(r.counts[i][g], 1))
    }
    assert.equal((await (await get('/api')).json()).mine, null)
  })
})
test('首屏链接、预览资源和海报入口统一，不含测试参数', async () => {
  await run({ share: 'https://demo.example.org/?test=1#review' }, async (get) => {
    const html = await (await get('/?test=1')).text()
    const rootUrl = 'https://demo.example.org/'
    assert.equal((await (await get('/api')).json()).share, rootUrl)
    assert.ok(html.includes('property="og:url" content="' + rootUrl + '"'))
    assert.ok(html.includes('property="og:image" content="' + rootUrl + 'brand/preview.png"'))
    assert.ok(!html.includes('__ENTRY__'))
    assert.ok(!html.includes('wechat.png'))
    for (const asset of [
      '/brand/ball.svg',
      '/brand/preview.png',
      '/brand/apple-touch-icon.png',
      '/brand/icon-32.png',
      '/brand/icon-192.png',
      '/brand/icon-512.png',
      '/favicon.ico',
      '/brand/site.webmanifest',
      '/vendor/qrcode.js',
      '/vendor/LICENSE.txt',
    ]) {
      const response = await get(asset, { method: 'HEAD' })
      assert.equal(response.status, 200, asset)
      assert.ok(Number(response.headers.get('content-length')) > 0)
    }
    const qr = require('../public/vendor/qrcode.js')(0, 'M')
    qr.addData(rootUrl, 'Byte')
    qr.make()
    assert.ok(qr.getModuleCount() > 20)
  })
})
