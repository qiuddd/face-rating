function shareUrl() {
  return stats.share || document.querySelector('link[rel=canonical]').href
}
async function shareLink() {
  const url = shareUrl()
  if (navigator.share)
    try {
      await navigator.share({
        title: 'NBA 球星颜值打分',
        text: '只看颜值，你会把谁放进最高档？',
        url,
      })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  try {
    await navigator.clipboard.writeText(url)
    toast('链接已复制，可以发给朋友了')
    return
  } catch {}
  const copy = document.createElement('textarea')
  copy.value = url
  copy.style.position = 'fixed'
  document.body.append(copy)
  copy.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {}
  copy.remove()
  if (ok) toast('链接已复制，可以发给朋友了')
  else {
    show(
      '<h2>分享链接</h2><input id="shareField" readonly aria-label="分享链接"><p>长按复制链接，发给朋友。</p>',
    )
    $('#shareField').value = url
    $('#shareField').select()
  }
}

// 只编码游戏根地址。四格以上白边，整数像素避免压缩后模糊。
function drawEntryCode(g, url) {
  const code = qrcode(0, 'M')
  code.addData(url, 'Byte')
  code.make()
  const n = code.getModuleCount()
  const side = 262,
    left = 761,
    top = 1629
  const cell = Math.floor(side / (n + 8))
  const inset = Math.floor((side - cell * n) / 2)
  g.fillStyle = '#fff'
  g.fillRect(left, top, side, side)
  g.fillStyle = '#100d1e'
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++)
      if (code.isDark(row, col))
        g.fillRect(left + inset + col * cell, top + inset + row * cell, cell, cell)
}

async function poster() {
  try {
    await document.fonts.ready
    const pics = await Promise.all(
      [...players.map((_, i) => img(i))].map(
        (src) =>
          new Promise((ok, no) => {
            const a = new Image()
            a.onload = () => ok(a)
            a.onerror = no
            a.src = src
          }),
      ),
    )
    const c = document.createElement('canvas')
    c.width = 1080
    c.height = 1920
    const g = c.getContext('2d'),
      lime = '#dcff41',
      white = '#ffffff',
      ink = '#141123'
    const box = (x, y, w, h, r, col) => {
      g.fillStyle = col
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    }
    const txt = (str, x, y, size, col = white, align = 'left', width = 960) => {
      g.fillStyle = col
      g.textAlign = align
      g.font = '900 ' + size + 'px Heavy, Microsoft YaHei, sans-serif'
      g.fillText(str, x, y, width)
    }
    const grad = g.createLinearGradient(0, 0, 500, 1860)
    grad.addColorStop(0, '#6734d5')
    grad.addColorStop(0.38, '#231840')
    grad.addColorStop(1, '#110f20')
    box(0, 0, 1080, 1920, 0, grad)
    for (let x = 0; x < 1080; x += 22)
      for (let y = 0; y < 1920; y += 22) box(x, y, 3, 3, 1, '#ffffff21')
    txt('FACE DRAFT   /   NBA', 60, 93, 38, lime)
    txt('12  PLAYERS', 1020, 93, 32, white, 'right')
    g.save()
    g.transform(1, 0, -0.14, 1, 35, 0)
    txt('颜值盲审', 60, 263, 146)
    g.restore()
    g.save()
    g.translate(771, 208)
    g.rotate(-0.12)
    box(-30, -55, 286, 99, 12, lime)
    txt(titleTag(), 112, 17, 49, ink, 'center')
    g.restore()
    txt('我的球星颜值榜', 63, 354, 46, white, 'left', 950)
    let y = 413
    const totalRows = labels.reduce(
        (a, l, j) => a + Math.max(1, Math.ceil(groups(j).length / 6)),
        0,
      ),
      step = 980 / totalRows
    labels.forEach((l, j) => {
      const ids = groups(j),
        h = step * Math.max(1, Math.ceil(ids.length / 6)) - 12
      box(55, y, 970, h, 19, '#352852')
      box(55, y, 164, h, 19, colors[j])
      txt(l, 137, y + h / 2 + 16, 43, ink, 'center')
      ids.forEach((i, k) => {
        const cx = 288 + (k % 6) * 132,
          cy = y + step * (0.5 + Math.floor(k / 6)) - 23,
          r = Math.min(58, step * 0.335)
        g.save()
        box(cx - r, cy - r, r * 2, r * 2, r, colors[j])
        g.clip()
        g.drawImage(pics[i], cx - r * 1.38, cy - r * 0.94, r * 2.76, r * 2.02)
        g.restore()
        txt(shortName(i), cx, cy + r + 30, 25, white, 'center', 124)
      })
      if (!ids.length) txt('—', 284, y + h / 2 + 12, 38, '#9686b4')
      y += h + 12
    })
    const [line, punch] = comment()
    box(55, 1419, 970, 187, 21, '#30234c')
    txt('懂 球 帝 锐 评   /   ROAST', 88, 1472, 28, lime)
    txt(line, 88, 1528, 38, white, 'left', 904)
    txt(punch, 88, 1577, 33, white, 'left', 904)
    box(58, 1643, 658, 3, 0, '#8872a2')
    txt('换你来打分！', 62, 1748, 67, white, 'left', 660)
    txt('扫码进入  /  NBA 球星颜值打分', 62, 1819, 35, lime, 'left', 658)
    txt('FACE DRAFT     ✦     从夯到拉', 62, 1882, 27, '#d1bfef')
    drawEntryCode(g, shareUrl())
    const data = c.toDataURL('image/png')
    show(
      '<small>长按图片保存 · 扫码进入打分页</small><img class="poster" alt="我的战绩海报" src="' +
        data +
        '"><a class="primary" download="NBA球星颜值打分.png" href="' +
        data +
        '">保存高清图片</a>',
    )
  } catch {
    toast('生成失败，请检查网络后重试')
  }
}
