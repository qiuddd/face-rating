function next() {
  const n = state.order.findIndex((i) => state.a[i] === null)
  if (n < 0) lock()
  else play(n)
}

let pos

function toggleMute() {
  const v = $('video')
  v.muted = !v.muted
  if (!v.muted && v.paused) v.play().catch(() => toast('请点击播放'))
}
function updateSound() {
  const v = $('video'),
    b = $('.vSound')
  if (!v || !b) return
  b.innerHTML = ic(v.muted ? 'mute' : 'sound') + (v.muted ? '开启声音' : '关闭声音')
  b.setAttribute('aria-pressed', String(!v.muted))
}

function showPlayer(n) {
  const i = state.order[n],
    base = mediaBase(i),
    read = state.done,
    j = state.a[i]
  const rail = state.order
    .map(
      (id, k) =>
        '<i class="' +
        (n === k ? 'here' : '') +
        '" style="--fill:' +
        (k === n ? 'var(--lime)' : state.a[id] !== null ? colors[state.a[id]] : '#ffffff24') +
        '"></i>',
    )
    .join('')
  const slides = [img(i), base + players[i].life, base + 'court.jpg']
    .map(
      (s, k) =>
        '<div class="slide s' +
        k +
        '"><img draggable="false" src="' +
        s +
        '" alt="' +
        titles[k] +
        '" class="' +
        (k ? 'still' : 'heroPhoto') +
        '"></div>',
    )
    .join('')
  const stamp = read
    ? '<div class="seal recorded" style="--ink:' +
      colors[j] +
      '"><div><small>★　我的打分　★</small><strong>' +
      labels[j] +
      '</strong><em>FACE DRAFT　/　' +
      pad(n + 1) +
      '</em></div></div>'
    : ''
  const bar = read
    ? '<button onclick="leaveReview()">‹ 返回结果</button><b>回看打分</b>'
    : '<button onclick="home()">‹ 首页</button>' +
      (testing
        ? '<button onclick="retryTrial()" style="color:var(--lime)">重新打分 ↻</button>'
        : '<b>盲审进行中</b>')
  const pager = read ? reviewPager(n, i) : ''
  const grades =
    '<h3>' +
    (n === 11 ? '最后一票，盖章后直接揭晓！' : '只看颜值，你给他哪一档？') +
    '</h3><div class="grades">' +
    labels
      .map(
        (l, g) =>
          '<button style="--c:' +
          colors[g] +
          '" onclick="rate(' +
          g +
          ')"><span>' +
          l +
          '</span></button>',
      )
      .join('') +
    '</div>'
  page(
    'play',
    '<div class="wrap ' +
      (read ? 'replay' : '') +
      '" style="' +
      theme(i) +
      '"><div class="bar">' +
      bar +
      '<strong>' +
      pad(n + 1) +
      ' / 12</strong></div><div class="progress">' +
      rail +
      '</div>' +
      '<div class="viewer"><div class="track">' +
      slides +
      '<div class="slide s3"><video src="' +
      base +
      'video.mp4" muted playsinline webkit-playsinline loop preload="metadata" disablepictureinpicture></video><span class="caption">' +
      players[i].caption +
      '</span><button class="vSound" onclick="toggleMute()">开启声音</button><button class="pause" aria-label="播放或暂停" onclick="toggleVideo()">Ⅱ</button></div></div><b>#' +
      pad(n + 1) +
      '</b><button class="prev" aria-label="上一项素材" onclick="setMedia(media-1)">‹</button><button class="next" aria-label="下一项素材" onclick="setMedia(media+1)">›</button>' +
      stamp +
      '</div>' +
      '<div class="switches">' +
      titles
        .map(
          (t, k) =>
            '<button onclick="setMedia(' +
            k +
            ')" class="' +
            (k ? '' : 'on') +
            '">' +
            t +
            '</button>',
        )
        .join('') +
      '</div>' +
      (read ? pager : grades) +
      '</div>',
  )
}
function play(n) {
  if (busy || !state || !Number.isInteger(n) || n < 0 || n > 11) return
  pos = n
  media = 0
  showPlayer(n)
  enablePlayerSwipe()
  $('video').onvolumechange = updateSound
  updateSound()

  const track = $('.track'),
    video = $('video')
  video.onplay = () => $('.pause') && ($('.pause').textContent = 'Ⅱ')
  video.onpause = () => $('.pause') && ($('.pause').textContent = '▶')
  video.onerror = () => {
    if (video.isConnected) $('.caption').textContent = '视频加载失败，点右下角重试'
  }
  let start
  track.onpointerdown = (e) => {
    if (busy || e.target.closest('button') || !e.isPrimary) return
    start = { x: e.clientX, y: e.clientY }
    track.setPointerCapture(e.pointerId)
  }
  track.onpointermove = (e) => {
    if (!start || busy || !e.isPrimary) return
    const dx = e.clientX - start.x
    if (Math.abs(dx) < 5) return
    track.style.transition = 'none'
    track.style.transform = 'translate3d(calc(' + -100 * media + '% + ' + dx + 'px),0,0)'
  }
  track.onpointerup = track.onpointercancel = (e) => {
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    start = null
    track.style.transition = ''
    if (e.type === 'pointerup' && Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy))
      setMedia(media - Math.sign(dx))
    else {
      setMedia(media)
      if (media === 3 && Math.abs(dx) + Math.abs(dy) < 8 && e.type === 'pointerup') toggleVideo()
    }
  }
}
function toggleVideo() {
  const v = $('video')
  if (v.error) v.load()
  if (v.paused) v.play().catch(() => toast('请重新播放'))
  else v.pause()
}
function setMedia(n) {
  if (busy || screen !== 'play') return
  const prev = media
  media = (n + 4) % 4
  const track = $('.track'),
    v = $('video')
  track.style.transform = 'translate3d(' + -100 * media + '%,0,0)'
  $('.viewer').dataset.media = media
  document
    .querySelectorAll('.switches button')
    .forEach((b, k) => b.classList.toggle('on', k === media))
  if (media === 3 && prev !== 3) {
    v.muted = true
    updateSound()
    v.play().catch(() => {
      if (v.isConnected && v.paused) $('.pause').textContent = '▶'
    })
  }
  if (media !== 3) v.pause()
}
document.addEventListener('keydown', (e) => {
  if (screen !== 'play' || busy || dlg.open) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    setMedia(media + (e.key === 'ArrowLeft' ? -1 : 1))
})

function rate(j) {
  if (state.done || state.a[state.order[pos]] !== null || !Number.isInteger(j) || j < 0 || j > 4)
    return
  if (busy || screen !== 'play') return
  busy = true
  state.a[state.order[pos]] = j
  save()
  const viewer = $('.viewer')
  $('video').pause()
  document.querySelectorAll('.grades button').forEach((b, k) => {
    b.disabled = true
    b.classList.toggle('chosen', k === j)
  })
  viewer.style.setProperty('--ink', colors[j])
  viewer.insertAdjacentHTML(
    'beforeend',
    '<div class="impact"></div><div class="seal"><div><small>★　盲 审　★</small><strong>' +
      labels[j] +
      '</strong><em>FACE DRAFT　/　' +
      pad(pos + 1) +
      '</em></div></div>',
  )
  setTimeout(() => {
    viewer.classList.add('hit')
    thump()
    if (navigator.vibrate) navigator.vibrate(30)
  }, 155)
  setTimeout(() => {
    busy = false
    next()
  }, 850)
}

async function lock() {
  if (busy || state.done) return
  busy = true
  page(
    'locking',
    '<section class="scanner"><div class="dial"><b>12</b><span> / 12</span></div><h2>排名已锁定</h2><p>正在整理你的审美证据…</p><div class="meter"></div></section>',
  )
  try {
    await Promise.all([sync(true), new Promise((ok) => setTimeout(ok, 1900))])
    state.done = true
    save()
    result()
    burst()
  } catch {
    page(
      'locking',
      '<section class="scanner"><h2>已保存全部评分</h2><p>没有收到服务器确认，重试不会重复投票。</p><button class="primary" onclick="lock()">重新生成</button></section>',
    )
  } finally {
    busy = false
  }
}
