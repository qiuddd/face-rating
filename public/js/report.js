function groups(j) {
  return state.order.filter((i) => state.a[i] === j)
}
function ladder() {
  return (
    '<div class="ladder">' +
    labels
      .map(
        (s, j) =>
          '<div style="--c:' +
          colors[j] +
          '"><b>' +
          s +
          '</b><section>' +
          groups(j)
            .map((i) => avatar(i, 'openReview(' + i + ')'))
            .join('') +
          '</section></div>',
      )
      .join('') +
    '</div>'
  )
}

function metrics() {
  const bp = Math.round(
    (state.a.reduce((v, g, i) => v + Math.max(0, g - 1) * players[i].salary, 0) /
      players.reduce((v, p) => v + p.salary * 3, 0)) *
      100,
  )
  const fit =
    stats.total > 1
      ? Math.round(
          (state.a.reduce((s, g, i) => s + stats.counts[i][g] - 1, 0) * 100) /
            (12 * (stats.total - 1)),
        ) + '%'
      : '待对比'
  return [
    [bp + '%', '球迷血压值'],
    [fit, '审美契合度'],
  ]
}

const verdict = (i) => players[i].roasts[state.a[i]]
function popular(i) {
  const a = stats.counts[i],
    n = stats.total - 1
  if (n <= 0) return '其他玩家还没投票'
  const votes = a.map((v, k) => v - Number(state.a[i] === k)),
    best = Math.max(...votes)
  const common = labels.filter((_, j) => votes[j] === best)
  return (
    '另有 ' +
    n +
    ' 票，' +
    votes[state.a[i]] +
    ' 票与你同档' +
    (common.length === 1 ? ' · 最多选「' + common[0] + '」' : '')
  )
}
function analysisText(i) {
  const j = state.a[i],
    same = groups(j).length,
    higher = state.a.filter((g) => g < j).length
  return (
    (same === 1 ? '他独占「' + labels[j] + '」这一档。' : '他和另外 ' + (same - 1) + ' 人同档。') +
    (higher ? '你把 ' + higher + ' 人排在他前面。' : '这局没人排在他前面。')
  )
}

function comment() {
  const first = groups(Math.min(...state.a)),
    last = groups(Math.max(...state.a))
  if (first.length === 12)
    return [
      '全员「' + labels[state.a[0]] + '」，你是来团建的吧？',
      '十二个人排了半天，最后拍了张大合照。',
    ]
  const a = first[0],
    b = last[0]
  if (first.length === 1 && state.a[a] === 0)
    return [
      shortName(a) + '独享一个夯，其他十一位辛苦了。',
      '这哪是盲审，分明是给' + shortName(a) + '办的个人见面会。',
    ]
  if (groups(4).length >= 5)
    return [
      '你一口气淘汰了 ' + groups(4).length + ' 位，选秀现场秒变裁员大会。',
      shortName(b) + '还在等通知，群聊已经解散了。',
    ]
  return [
    shortName(a) +
      '拿了「' +
      labels[state.a[a]] +
      '」，' +
      shortName(b) +
      '只有「' +
      labels[state.a[b]] +
      '」。',
    verdict(b),
  ]
}
function dossier(i) {
  const { name, en, salary: p, tag } = players[i],
    j = state.a[i]
  return (
    '<article id="player' +
    i +
    '" style="--c:' +
    colors[j] +
    ';' +
    theme(i) +
    '"><div class="bio"><button class="photoLink" onclick="openReview(' +
    i +
    ')" aria-label="回看' +
    name +
    '"><img loading="lazy" src="' +
    mediaBase(i) +
    players[i].life +
    '" alt="' +
    name +
    '"><b>' +
    labels[j] +
    '</b></button><div><small>' +
    en +
    '</small><h3>' +
    name +
    '</h3><span>' +
    tag +
    '</span></div></div><div class="salary"><span>2024–25 赛季年薪</span><strong>约 ' +
    p.toLocaleString('zh-CN') +
    ' 万美元</strong></div><div class="impression"><b>大众印象</b><p>' +
    players[i].impression +
    '</p><small>本站投票　' +
    popular(i) +
    '</small></div><blockquote><b>懂球帝锐评</b><p>' +
    verdict(i) +
    '</p><span>' +
    analysisText(i) +
    '</span></blockquote></article>'
  )
}
function result(tab = 0) {
  if (!state?.done) return
  const [line] = comment()
  page(
    'results',
    '<div class="wrap"><div class="bar">' +
      (testing
        ? '<button onclick="retryTrial()" style="color:var(--lime)">重新打分 ↻</button>' +
          coffeeButton()
        : coffeeButton() || '<strong>FINAL REPORT</strong>') +
      '<button onclick="openReview()">回看打分 ↗</button></div><div class="tabs"><button class="' +
      (!tab ? 'on' : '') +
      '" onclick="result()">我的盲审</button><button class="' +
      (tab ? 'on' : '') +
      '" onclick="result(1)">实时总榜</button></div>' +
      (tab
        ? ranking()
        : '<h2>我的颜值榜<b class="tag">' +
          titleTag() +
          '</b></h2><div class="quip">' +
          line +
          '</div>' +
          ladder() +
          '<div class="break"><small>THE REVEAL　/　12</small><h2>逐个揭晓</h2><p>按你的评分从高到低排列，点头像回看。</p></div>' +
          labels
            .flatMap((_, j) => groups(j))
            .map(dossier)
            .join('') +
          '<button class="metrics" onclick="explain()">' +
          metrics()
            .map(([v, l]) => '<span><strong>' + v + '</strong>' + l + '</span>')
            .join('') +
          '</button>') +
      '<div class="tools"><button onclick="explain()">数据说明</button>' +
      '</div></div><div class="bottomBar"><div><button onclick="shareLink()" class="share">' +
      ic('arrow') +
      '分享链接</button><button class="primary" onclick="poster()">生成高清海报分享</button></div></div>',
  )
}

function coffeeButton() {
  if (!stats.pay.length) return ''
  return '<button class="coffeeBtn" onclick="coffee()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h13v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM16 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-3v3m4-2v2M2 22h18"/></svg>请我喝杯咖啡</button>'
}
function coffee() {
  const methods = stats.pay.filter((x) => x === 'wechat' || x === 'alipay')
  if (!methods.length) return
  show(
    '<section class="support"><small>THANK YOU</small><h2>请我喝杯咖啡</h2><p>如果这局让你和朋友笑出了声，欢迎随心请我喝杯咖啡。谢谢你来玩！</p>' +
      methods
        .map(
          (x) =>
            '<figure><figcaption>' +
            (x === 'wechat' ? '微信赞赏' : '支付宝赞赏') +
            '</figcaption><img class="paycode" src="/' +
            x +
            '.png" alt="自愿赞赏收款码"><a download="' +
            x +
            '.png" href="/' +
            x +
            '.png">保存收款码</a></figure>',
        )
        .join('') +
      '<p>长按识别，或保存后用对应应用扫一扫。<br>金额自定，打分、回看和分享始终免费。</p></section>',
  )
}

function explain() {
  show(
    '<h2>这份成绩怎么算？</h2><p>大众印象是对照片与视频风格的趣味描述，不代表调查结论。本站投票单独统计其他玩家的实际选择。</p><p>年薪为 2024–25 赛季的参考数字，按万美元取整。选项和锐评仅供娱乐。</p><p>球迷血压值是趣味指数。人上人、NPC、拉完了分别计 1、2、3 分，按年薪加权，再除以满分。与真实血压无关。</p><p>审美契合度为你与其他投票逐人同档的平均比例。总榜从夯到拉按 5 至 1 分计算均分，包含所有玩家，每 10 秒刷新。</p><a href="/credits.txt" target="_blank">素材和年薪来源 ↗</a>',
  )
}

function titleTag() {
  if (groups(0).length === 12) return '全员天菜'
  if (groups(4).length === 12) return '全员出局'
  if (groups(0).length === 1) return '唯一心动'
  if (groups(0).length >= 5) return '博爱评委'
  if (groups(4).length + groups(3).length >= 6) return '铁面评委'
  if (groups(0).length === 0) return '满分保留'
  return '眼光独到'
}
