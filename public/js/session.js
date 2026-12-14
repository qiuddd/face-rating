const testing =
    window.trialEnabled === true && new URLSearchParams(location.search).get('test') === '1',
  store = testing ? sessionStorage : localStorage,
  draftKey = testing ? 'trialDraft' : 'draft'
let state = JSON.parse(store.getItem(draftKey) || 'null'),
  stats = { total: 0, counts: players.map(() => labels.map(() => 0)), pay: [] },
  screen = '',
  media = 0,
  ctx,
  enabled = localStorage.muted !== '1',
  busy = false,
  timer
const save = () => {
  if (store.getItem(draftKey) !== JSON.stringify(state))
    store.setItem(draftKey, JSON.stringify(state))
}

function retryTrial() {
  if (!testing || busy) return
  state = null
  sessionStorage.removeItem(draftKey)
  history.replaceState(null, '', location.pathname + location.search)
  begin()
}
async function sync(post = false) {
  if (testing) {
    const res = await fetch('/api', { credentials: 'omit' })
    if (!res.ok) throw Error()
    stats = await res.json()
    if (post || state?.done) {
      stats.total++
      state.a.forEach((g, i) => stats.counts[i][g]++)
    }
    return
  }
  const headers = { 'Content-Type': 'application/json' }
  if (state?.id) headers['X-Draft'] = state.id
  const res = await fetch('/api', {
    method: post ? 'POST' : 'GET',
    headers,
    body: post ? JSON.stringify({ a: state.a, order: state.order }) : undefined,
  })
  if (!res.ok && res.status !== 409) throw Error()
  stats = await res.json()
  if (stats.mine) {
    state = {
      id: stats.key,
      done: true,
      a: stats.mine.a,
      order: stats.mine.order || state?.order || players.map((_, i) => i),
    }
    save()
  } else if (post) throw Error()
}

async function initialize() {
  busy = true
  try {
    await sync()
    busy = false
    if (state?.done) result()
    else if (state && state.a.every(Number.isInteger)) lock()
    else home()
  } catch {
    busy = false
    if (state?.done) result()
    else
      page(
        'locking',
        '<section class="scanner"><h2>暂时连不上服务</h2><button class="primary" onclick="initialize()">重新连接</button></section>',
      )
  }
}

window.addEventListener('storage', (e) => {
  if (!testing && e.key === 'draft' && e.newValue) {
    const other = JSON.parse(e.newValue)
    if (other.done) {
      state = other
      busy = false
      dlg.close()
      result()
      sync().catch(() => {})
    } else if (screen === 'play' && !busy && !state.done) {
      state = other
      next()
    }
  }
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted && !busy) initialize()
})

