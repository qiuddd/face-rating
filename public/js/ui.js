const $ = (s) => document.querySelector(s),
  main = $('main'),
  dlg = $('dialog')

const ic = (n) => '<svg><use href="#' + n + '"/></svg>',
  pad = (n) => String(n).padStart(2, '0'),
  mediaBase = (i) => '/media/' + pad(i) + '/',
  img = (i) => mediaBase(i) + 'portrait.png'

function clickFx() {
  if (!enabled) return
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    const b = ctx.createBuffer(1, 2400, 48000),
      d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() - 0.5) * 0.22 * Math.exp(-i / 360)
    const src = ctx.createBufferSource()
    src.buffer = b
    src.connect(ctx.destination)
    src.start()
  } catch {}
}
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) clickFx()
})
function sound(toggle = true) {
  if (toggle) enabled = !enabled
  localStorage.muted = enabled ? '0' : '1'
  $('#audioBtn').innerHTML = ic(enabled ? 'sound' : 'mute')
  $('#audioBtn').ariaPressed = enabled
}

function toast(s) {
  $('aside').textContent = s
  clearTimeout(timer)
  timer = setTimeout(() => ($('aside').textContent = ''), 2400)
}
function show(s) {
  dlg.innerHTML = '<button aria-label="关闭" class="close" onclick="dlg.close()">×</button>' + s
  dlg.showModal()
  dlg.scrollTop = 0
}
dlg.onclick = (e) => {
  if (e.target === dlg && e.clientX !== 0) {
    const b = dlg.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dlg.close()
  }
}

function page(name, s) {
  screen = name
  document.body.className = name
  main.innerHTML = s
  window.scrollTo(0, 0)
}

function avatar(i, fn, cls = '') {
  return (
    '<button onclick="' +
    fn +
    '" class="avatar ' +
    cls +
    '" style="' +
    theme(i) +
    '"><img src="' +
    img(i) +
    '" alt="' +
    players[i].name +
    '"></button>'
  )
}

function thump() {
  if (!enabled || !ctx) return
  const b = ctx.createBuffer(1, 8500, 48000),
    d = b.getChannelData(0)
  let a = 0
  for (let i = 0; i < d.length; i++) {
    a = 0.9 * a + 0.1 * (Math.random() * 2 - 1)
    d[i] = a * Math.exp(-i / 1500) * 3 + (Math.random() - 0.5) * 0.3 * Math.exp(-i / 440)
  }
  const s = ctx.createBufferSource()
  s.buffer = b
  s.connect(ctx.destination)
  s.start()
}

function burst() {
  for (let i = 0; i < 24; i++) {
    const e = document.createElement('i')
    e.className = 'confetti'
    e.style.cssText =
      'background:' +
      colors[i % 5] +
      ';left:' +
      Math.random() * 100 +
      '%;animation-delay:' +
      Math.random() * 0.5 +
      's'
    document.body.append(e)
    setTimeout(() => e.remove(), 2200)
  }
}
