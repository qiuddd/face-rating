let originY = 0
function openReview(i = state.order[0]) {
  if (!state.done) return
  originY = window.scrollY
  history.pushState({ review: true }, '', location.pathname + location.search + '#review')
  play(state.order.indexOf(i))
}
function leaveReview() {
  if (history.state?.review) history.back()
  else returnToResults()
}
function returnToResults() {
  result()
  window.scrollTo(0, originY)
}
addEventListener('popstate', () => {
  if (!state?.done) return
  if (history.state?.review) play(pos || 0)
  else returnToResults()
})

function reviewPager(n, i) {
  const neighbor = (step) => {
    const id = state.order[(n + step + 12) % 12],
      label = step < 0 ? '上一张' : '下一张'
    return (
      '<button type="button" style="' +
      theme(id) +
      '" onclick="shiftPlayer(' +
      step +
      ')">' +
      ic('arrow') +
      '<span>' +
      label +
      '<small>' +
      shortName(id) +
      '</small></span><i><img draggable="false" alt="" src="' +
      img(id) +
      '"></i></button>'
    )
  }
  return (
    '<section class="playerNav" aria-label="滑动切换球星"><div class="now"><div aria-live="polite"><b>' +
    players[i].name +
    '</b><span>' +
    players[i].en +
    '</span></div><small>← 左右滑动换人 →</small></div><div class="neighbors">' +
    neighbor(-1) +
    neighbor(1) +
    '</div></section>'
  )
}
function shiftPlayer(step) {
  if (!state?.done || busy || screen !== 'play') return
  play((pos + step + 12) % 12)
}
function enablePlayerSwipe() {
  const zone = $('.playerNav')
  if (!zone) return
  let start,
    block = false
  zone.addEventListener(
    'click',
    (e) => {
      if (block && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    true,
  )
  zone.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    block = false
    start = { x: e.clientX, y: e.clientY }
    ;(e.target.closest('button') || zone).setPointerCapture(e.pointerId)
  }
  zone.onpointermove = (e) => {
    if (!start || !e.isPrimary) return
    const x = e.clientX - start.x
    if (Math.abs(x) > 10) block = true
    zone.style.setProperty('--pull', Math.max(-18, Math.min(18, x * 0.23)) + 'px')
  }
  zone.onpointerup = zone.onpointercancel = (e) => {
    if (!e.isPrimary || !start) return
    const x = e.clientX - start.x,
      y = e.clientY - start.y
    start = null
    zone.style.removeProperty('--pull')
    if (e.type === 'pointerup' && Math.abs(x) > 32 && Math.abs(x) > Math.abs(y) * 1.2) {
      block = true
      shiftPlayer(x < 0 ? 1 : -1)
    }
  }
}
