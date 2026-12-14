function reveal(i) {
  dlg.close()
  openReview(i)
}
function ranking() {
  const ranked = stats.counts
    .map((a, i) => ({
      a,
      i,
      score: a.reduce((s, n, g) => s + n * (5 - g), 0) / Math.max(stats.total, 1),
    }))
    .sort((a, b) => b.score - a.score || b.a[0] - a.a[0])
  const place = (k) =>
    ranked.findIndex((r) => r.score === ranked[k].score && r.a[0] === ranked[k].a[0]) + 1
  const name = (i) => players[i].name.split('·').pop()
  return (
    '<div id="rank"><p><i></i> ' +
    (testing ? '测试预览 · 含本轮' : '共') +
    ' ' +
    stats.total +
    ' 份盲审 · 同分同夯票并列 · 10 秒刷新</p><div class="podium">' +
    [1, 0, 2]
      .map((k) => {
        let r = ranked[k]
        return (
          '<div>' +
          avatar(r.i, 'reveal(' + r.i + ')') +
          '<b>' +
          name(r.i) +
          '</b><strong>0' +
          place(k) +
          '</strong></div>'
        )
      })
      .join('') +
    '</div><div class="key">' +
    labels.map((l, g) => '<span style="color:' + colors[g] + '">● ' + l + '</span>').join('') +
    '</div>' +
    ranked
      .map(
        ({ a, i, score }, k) =>
          '<button class="row" onclick="details(' +
          i +
          ')"><b>' +
          pad(place(k)) +
          '</b><img src="' +
          img(i) +
          '"><section><div>' +
          name(i) +
          '　' +
          score.toFixed(2) +
          '<span style="color:' +
          colors[state.a[i]] +
          '">我评 · ' +
          labels[state.a[i]] +
          '</span></div><div class="stack">' +
          a
            .map(
              (n, g) =>
                '<i style="background:' +
                colors[g] +
                ';width:' +
                (100 * n) / Math.max(stats.total, 1) +
                '%"></i>',
            )
            .join('') +
          '</div></section></button>',
      )
      .join('') +
    '</div>'
  )
}
function details(i) {
  show(
    '<h2>' +
      players[i].name +
      '</h2>' +
      labels
        .map(
          (s, g) =>
            '<p style="color:' +
            colors[g] +
            '">' +
            s +
            '　' +
            stats.counts[i][g] +
            ' 票 · ' +
            ((100 * stats.counts[i][g]) / Math.max(stats.total, 1)).toFixed(1) +
            '%' +
            (state.a[i] === g ? '　← 我的选择' : '') +
            '</p>',
        )
        .join('') +
      '<button class="primary" onclick="reveal(' +
      i +
      ')">回看打分</button>',
  )
}
setInterval(async () => {
  if (!$('#rank')) return
  const previous = stats.total
  try {
    await sync()
    if ($('#rank') && stats.total !== previous) $('#rank').outerHTML = ranking()
  } catch {
    toast('连接中断，保留上次数据')
  }
}, 10000)
