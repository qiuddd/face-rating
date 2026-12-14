function card(i, c, num) {
  return (
    '<div class="card ' +
    c +
    '"><div class="mesh"></div><img src="' +
    img(i) +
    '" alt=""><div class="gloss"></div><b>NO. ' +
    num +
    '</b><div class="cardline">✦ &nbsp; MYSTERY PLAYER <em></em></div></div>'
  )
}
function rules() {
  if (busy) return
  show(
    '<small>HOW TO PLAY</small><h2>颜值打分</h2><p>01　左右滑动查看定妆照、生活照、赛场照和个人视频。视频默认静音，点「开启声音」听原声。</p><p>02　每位球星只选一次，盖章后不能改分。中途退出，回到当前浏览器可以接着打分。</p><p>03　第 12 票自动锁榜。之后再打开会直接进入「我的盲审」，点头像或「回看打分」可重看原图、视频和评分。</p><p>' +
      (testing
        ? '测试模式可无限重新打分，成绩仅供预览，不会写入正式总榜。'
        : '本站按浏览器记录一份成绩。') +
      '分享链接只邀请朋友参与，不会带上你的成绩。</p><a href="/credits.txt" target="_blank">素材与薪资来源 ↗</a>',
  )
}

function home() {
  if (busy) return
  if (state?.done) {
    if (screen === 'play') leaveReview()
    else result()
    return
  }
  const pending = state && !state.done
  page(
    'home',
    '<div class="hero"><section class="copy"><div class="eyebrow"><i></i> ' +
      (testing ? '测试模式 · 可无限重试' : 'NBA BLIND RANKING') +
      '</div><h1>NBA 球星<br><strong>颜值打分</strong></h1><p>不看球技，只看脸。12 位球星，谁是你的天菜？</p></section>' +
      '<div class="deck"><div class="orbit"></div><div class="orbit o2"></div>' +
      card(1, 'left', '01') +
      card(3, 'right', '03') +
      card(0, 'center', '02') +
      '<div class="sticker">从夯到拉<span>!</span></div><div class="spark">' +
      ic('star') +
      ic('star') +
      '</div><div class="scribble">' +
      ic('star') +
      '</div><div class="stamp">?</div></div>' +
      '<div class="controls"><button class="primary" onclick="begin()">' +
      (pending ? '继续打分 · ' + state.a.filter((v) => v !== null).length + '/12' : '开始打分') +
      ic('arrow') +
      '</button><div class="meta"><span><i></i> 已完成 <b>' +
      stats.total +
      '</b> 次打分</span><button onclick="shareLink()">分享链接 ↗</button></div></div></div>' +
      '<div class="legend">' +
      labels.map((l, j) => '<span style="--c:' + colors[j] + '">' + l + '</span>').join('') +
      '</div>',
  )
}

function begin() {
  if (busy || state?.done) return
  if (!state) {
    const order = players.map((_, i) => i)
    for (let i = 11; i; i--) {
      let r = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[r]] = [order[r], order[i]]
    }
    state = { order, a: players.map(() => null), id: stats.key }
  }
  save()
  next()
}
