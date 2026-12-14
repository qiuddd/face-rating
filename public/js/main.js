sound(false)
if (location.hash === '#review') history.replaceState(null, '', location.pathname + location.search)
// 分享或书签带了测试参数时，不能意外提交为正式投票。
if (!testing && new URLSearchParams(location.search).get('test') === '1') {
  busy = true
  page('locking', '<section class="scanner"><h2>测试模式未开启</h2><p>当前服务只接受正式投票。</p><a class="primary" href="/">进入正式版</a></section>')
} else {
  initialize()
}
