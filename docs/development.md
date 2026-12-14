# 二次开发指南

## 修改路线

页面采用原生 HTML、CSS、JavaScript。按 [index.html](../public/index.html) 底部的顺序加载普通脚本，共享同一页面作用域。页面按钮通过内联事件调用函数。拆分或更名时同步检查 HTML 字符串、脚本顺序和全局名称。直接编辑当前源码即可，不必运行任何历史生成脚本。

| 文件 | 维护内容 |
|---|---|
| [server.js](../server.js) | HTTP 启动、静态资源白名单、视频 Range、匿名标识、接口与开关 |
| [votes.js](../votes.js) | 数据校验、SQLite 表、事务、计票 |
| [players.js](../public/js/players.js) | 12 份球员档案、档位颜色、媒体标签、60 条锐评 |
| [ui.js](../public/js/ui.js) | DOM、图标、弹窗、提示、按键和盖章音效 |
| [session.js](../public/js/session.js) | 初始化、正式与试用状态、刷新恢复、跨标签同步 |
| [home.js](../public/js/home.js) | 首页、三张展示卡、玩法、随机出场顺序 |
| [scoring.js](../public/js/scoring.js) | 个人素材、滑动手势、视频声音、落印、自动锁榜 |
| [review.js](../public/js/review.js) | 从结果页进入回看、上下张卡片、底栏滑动和返回位置 |
| [report.js](../public/js/report.js) | 个人榜、逐人解读、其他玩家投票、趣味指标、称号 |
| [ranking.js](../public/js/ranking.js) | 领奖台、同分排名、分布条及每 10 秒轮询 |
| [share.js](../public/js/share.js) | 系统分享、复制链接、Canvas 海报与 PNG 下载 |
| [main.js](../public/js/main.js) | 脚本加载完成后的唯一启动入口 |

## 换照片或改文案

球员 ID、数组下标、媒体目录和投票数组下标一一对应。**已有正式投票时不要重排 players 数组。** 首页三张卡片由 home.js 的 card 调用决定，随机出场顺序由 begin 生成，均不需要重排球员配置。

| 目录 | 球员 | 目录 | 球员 |
|---|---|---|---|
| 00 | 库里 | 06 | 塔图姆 |
| 01 | 詹姆斯 | 07 | 哈登 |
| 02 | 杜兰特 | 08 | 布克 |
| 03 | 东契奇 | 09 | 爱德华兹 |
| 04 | 约基奇 | 10 | 戴维斯 |
| 05 | 字母哥 | 11 | 恩比德 |

例如修改东契奇时，打开 players.js 查找 `id: 3`。只修改这一条的业务字段。薪资单位为万美元，基准赛季为 2024–25。更换赛季时同时更新 report.js 中的展示与说明、credits.txt 和全部球员数值。

- `name / en / short` 分别用于中文全名、英文名和回看底栏、海报短名。
- `tag / impression / caption` 分别用于风格标签、大众印象、视频标题。大众印象为编辑描述，实际其他玩家分布由 popular 单独计算。
- `colors` 为定妆照的三色渐变。`roasts` 从下标 0 到 4 依次对应夯、顶级、人上人、NPC、拉完了。
- 配置中的文本会拼入页面 HTML。只放可信内容，新增用户输入先使用 textContent 或正确转义。

在 `public/media/03/` 换对应素材。文件名保持一致时不用改前端。

| 文件 | 要求 |
|---|---|
| portrait.png | 透明背景定妆照，头顶留白，供球星卡、圆头像和海报复用 |
| life.jpg | 半身或面部生活照。00 使用 life.webp，04 使用 life.png。换格式时同步修改 life 字段并只留一份 |
| court.jpg | 赛场近景，检查竖屏裁切和印章遮挡 |
| video.mp4 | 场外个人片段，H.264、yuv420p、AAC 原声，建议 faststart。封装后检查静音、开启声音和循环 |

记录出处到 [credits.txt](../public/credits.txt)。新增文件类型要同时改 server.js 白名单和 MIME、打包规则、测试。字体 black.woff2 是中文子集，新增文字可能回退到系统字体，需检查手机标题和海报。若重建字体，保留原许可证。

## 流程与数据

1. initialize 先请求 GET /api。已有成绩进入我的盲审，未完成时可从首页继续。
2. `state.order[n]` 是第 n 位出场球员的 ID。`state.a[id]` 是该 ID 的档位，未选为 null。随机顺序只影响展示。
3. rate 先写入当前浏览器再播放盖章。第 12 票后 lock 发起提交并播放生成动画。失败可重试，不能改动已选档位。
4. 正式状态存于 localStorage 的 draft，试用状态存于 sessionStorage 的 trialDraft。服务端通过 face_vote Cookie 识别成绩。X-Draft 兼容旧版随机 ID，不能把标识拼进分享链接。
5. 回看复用评分页，但只显示原印章。顶部照片与底栏手势分区处理。测试必须覆盖从按钮上开始横滑，不应触发第二次点击。

## 接口约定

| 请求 | 行为 |
|---|---|
| GET /config.js | 根据 ENABLE_TEST 设置 window.trialEnabled |
| GET /api | 读取汇总、个人成绩和可分享地址。正式浏览器首次访问收到匿名 Cookie |
| POST /api | 发送 JSON，须保留首次 GET 返回的 Cookie。首次写入或同票重试返回 200，改票返回 409 并附既有成绩 |
| GET、HEAD /media/03/video.mp4 | 支持单段字节请求，合法分段返回 206，越界返回 416 |

POST 示例。a 是 12 个 0 到 4 的整数，order 是 0 到 11 的完整排列。

```json
{"a":[0,1,2,3,4,0,1,2,3,4,0,1],"order":[3,0,8,2,4,1,6,7,5,11,9,10]}
```

响应含 total、counts、mine、key、share、pay。counts[id][grade] 是票数。mine 为 null 或含 a、order 的对象，旧数据的 order 可以是 null。400 表示结构错误，403 表示缺少有效 Cookie 或 JSON 类型，413 表示请求过大。不要把完整响应、Cookie 或数据库放入公开日志。

## 排名和数据迁移

- 综合分从夯到拉依次记 5 至 1 分，按均分降序，再按夯票数降序，同分同夯票并列。
- 审美契合度按其他玩家逐人同档的平均比例计算。仅有自己时显示待对比。球迷血压值是按档位和年薪加权的娱乐指标。
- votes 表保存 id、ratings、created，ballot_order 表保存 id、sequence。两表同事务写入。统计常驻内存，重启时重建。
- 若做新一季或更换球员身份，使用独立数据库并隔离 Cookie 和浏览器存储。变更人数或档位数量时，统一修改 votes.js、前端固定数量、海报分组尺寸、打包脚本与测试用例，再迁移历史数据。
