# Changelog · 更新日志

Newest version first. Download any version from [Releases](https://github.com/ericzhang12111-cell/RhinE/releases).
最新版本在最上面；各版本可在 Releases 页面下载。

## 2.4.4 — 2026-12-06

**Added · 新增**
- QQ Music (`QQ`) lyrics source with bilingual translations: available both as a fixed source in the Lyrics view (`SOURCE`) and as an automatic fallback after LRCLIB and NetEase in `AUTO` mode. 新增 QQ 音乐（`QQ`）歌词源与中文双语翻译支持：可在歌词视图来源开关中选择固定使用，或在自动模式下作为 LRCLIB 与网易云之后的回退源。
- Right-click lyrics switcher and inline manual lyrics search & picker (`03 LYRICS`): right-clicking in the Lyrics view now includes `Search & choose lyrics…`, `Reload lyrics`, `Reset chosen lyrics`, and a `Lyrics source` submenu. Tracks with missing embedded tags report the missing artist/title fields and offer a one-click `SEARCH & CHOOSE LYRICS…` button to search across LRCLIB, NetEase, and QQ Music and save the chosen lyrics per track. 歌词视图右键手动切换与内嵌搜词面板（`03 歌词`）：右键菜单新增“手动搜索与切换歌词…”、“重新获取歌词”、“恢复自动匹配歌词”与“歌词来源”子菜单；当内嵌歌手/歌名标签缺失时会在提示框标出，并支持点击一键在 LRCLIB、网易云与 QQ 音乐之间手动搜索与指定歌词。
- Minimize (`—`) and Close (`×`) buttons at the top-right of the mini player (wide and square layouts) and in its right-click menu. 迷你播放器（长条与方形）右上角与右键菜单新增最小化（`—`）和关闭（`×`）按钮，无需切回大窗口即可操作。

**Improved · 优化**
- Smoother mini player window dragging: `tools/window.ps1` now tracks the cursor in compiled C# paced by `DwmFlush()` VSync and wakes on `window-cmd.txt` via `FileSystemWatcher`, eliminating the initial 120 ms wait and PowerShell sleep jitter. 优化迷你播放器拖拽流畅度：`tools/window.ps1` 现改用编译期 C# 结合 `DwmFlush()` 垂直同步跟随光标移动，并通过 `FileSystemWatcher` 即时唤醒指令监听，消除了原先 120 ms 起手延迟与 PowerShell 休眠抖动。

## 2.4.3 — 2026-12-01

**Fixed · 修复**
- The installer, uninstaller and in-theme updater now close foobar2000 with `/exit` before falling back to closing the
  window (#56), so updating works even when foobar2000 is set to minimise to the notification area on close or is already
  hidden in the tray. 安装、卸载与主题内更新程序现在优先使用 `/exit` 正常退出 foobar2000，再回退到关闭窗口（#56），即使开启了“关闭时隐藏到托盘”或窗口已在托盘中，更新也不会再超时中止。
- When an automatic update fails (`-Yes`), the updater console now pauses before closing so error messages stay visible
  instead of disappearing immediately (#56). 自动更新失败时，更新控制台窗口现在会暂停等待按回车再关闭，不再一闪而过，方便查看报错信息（#56）。

## 2.4.2 — 2026-11-30

**Fixed · 修复**
- Fixed an `Index is out of bounds` error in the Archive view when the library changed while re-indexing (#55): the new
  handle list is now swapped in only when the worker's updated catalog arrives, and handle lookups check bounds. 修复曲库在重新索引过程中发生变动时曲库视图报 `Index is out of bounds` 的问题（#55）：现在仅在后台索引返回新目录时才同步切换曲目句柄列表，并为句柄下标访问加上边界检查。

## 2.4.1 — 2026-11-25

**Fixed · 修复**
- Character pack downloads and preview images now work after installing or updating the theme: the installer had left
  out `tools/pack.ps1`, so clicking a pack card did nothing and previews stayed blank. 角色包的下载和预览图在安装或更新主题后现在可以正常工作：安装脚本之前漏复制了 `tools/pack.ps1`，导致点击角色包卡片没有反应、预览图也无法加载。
- Character pack preview images now appear as soon as they finish downloading, failed downloads report an error on the
  card instead of failing silently, and hovering an uninstalled pack card shows its preview and material source on the
  right. 角色包预览图下载完成后现在会自动刷新显示，下载启动失败时卡片会显示失败提示而不再静默无反应，鼠标悬停在未安装的角色包卡片上时右侧会显示预览图与素材来源。

## 2.4.0 — 2026-11-25

**Added · 新增**
- Character packs: `06 STYLE` › `PRESETS` now starts with `CHARACTER PACKS`, fan-made looks built around one
  character, downloaded on request and kept apart from the theme (a pack can be withdrawn without touching the
  theme). A card reads `DOWNLOAD · size`; one click downloads that pack from the releases, checks its SHA-256,
  installs it beside the theme (updates keep it) and applies it. Each pack names the source of its material, with
  links. 角色包：`06 外观` › `预设` 最上面新增 `角色包`，是围绕一个角色制作的同人外观，按需下载，与主题本体分开（下架某个角色包不影响主题）。卡片上写着 `下载 · 大小`，点一下就从 Releases 下载这个包、用 SHA-256 校验、安装到主题旁边（更新主题不会删除）并直接应用。每个角色包都注明素材来源并附链接。
- The first pack, SWEETPIE, for `小刻` of Arknights: Endfield: its own colour scheme, a black-and-honey-yellow case
  with a waffle badge (in ARRAY, GRID and the ROOM), a honey enamel title tag, waffle and three-headed-dog icons
  across the interface, a waffle emblem, the Signal ring as a turning waffle (in 2D and CLASSIC a dog chasing a
  waffle), a dog dancing to the beat in place of the Lyrics spectrum, a picture for each view and side column, the
  mini player in yellow, and an intro film of her arrival. Material from Hypergryph's Arknights: Endfield, used as a
  free fan work. 第一个角色包 SWEETPIE，主题是《明日方舟：终末地》的小刻：专属配色，黑色和蜂蜜黄的唱片盒配蜜饼徽章（陈列、网格和展室都有），蜂蜜黄搪瓷标签，整套蜜饼和三头犬图标，蜜饼徽标，可视化的环换成旋转的蜜饼（2D 和经典模式里是小狗追蜜饼），歌词页左侧的频谱换成跟着节拍跳舞的小狗，每个视图和右侧栏都有自己的背景图，黄色的迷你播放器，以及她登场的开机动画。素材来自鹰角网络《明日方舟：终末地》，作为免费同人作品使用。

**Fixed · 修复**
- Sort by rating now follows the average shown in the album file (to one decimal): rounded to whole stars, albums
  rated 4.2 and 4.4 tied and fell back to the artist order, which read as no order at all. Group by rating now
  groups by the whole stars reached, named by their range (`RATING 4.0 – 4.9`, `RATING 5.0`), instead of rounding
  (which put 1.5 – 2.4 under 2). 按评分排序现在按专辑资料中显示的平均分（保留一位小数）排列：以前四舍五入到整星，4.2 和 4.4 被当成同分，再按艺人排序，看起来像乱序。按评分分组现在按达到的整星数分组，并标出范围（`评分 4.0 – 4.9`、`评分 5.0`），不再四舍五入（以前 1.5 – 2.4 会被归为 2 星）。

## 2.3.0 — 2026-11-24

**Added · 新增**
- NetEase streams in Hi-Res (24-bit, up to 192 kHz) for the accounts that have it (SVIP), lossless otherwise. 网易云串流支持 Hi-Res（24 位，最高 192 kHz），需要账号支持（SVIP），否则为无损。
- NetEase playlists in the Archive: `GROUP` › `ONLINE` puts your liked songs and the playlists you made on shelves of
  their own, one shelf per playlist, its songs as album cases with their covers (or one case per song under `TRACKS`,
  one per playlist under `FOLDERS`), in `ARRAY`, `ROOM` and `GRID`. A double-click plays them through the 05 ONLINE
  bridge, VIP-only songs left out for other accounts; the album file lists the songs, tagged `LOCKED` or `VIP · TRIAL`.
  Right-click › `Online playlists in the Archive` chooses the playlists shown (collected ones too), and `Refresh online
  playlists` reads them again. A copy is kept on this computer, so the shelves show at once and stay while offline
  (`OFFLINE COPY`); NetEase is asked at most every 30 minutes, one playlist at a time, and only for the playlists that
  changed. Needs the bridge and a NetEase login in 05 ONLINE. 网易云歌单进入曲库：`分组` › `在线` 会把你喜欢的音乐和你创建的歌单放进曲库，每个歌单一排，歌曲按专辑做成带封面的唱片盒（选 `曲目` 时每首歌一个，选 `文件夹` 时每个歌单一个），陈列、展室和网格都能用。双击即可通过 05 在线 的本地服务播放，非 VIP 账号会跳过 VIP 专享的歌曲；专辑资料里列出全部歌曲，并标出 `已锁定` 或 `VIP · 试听`。右键 › `曲库中显示的网易云歌单` 可以选择显示哪些歌单（收藏的歌单也可以），`刷新网易云歌单` 会重新读取。歌单会在这台电脑上保存一份副本，打开时立即显示，离线时也还在（`离线副本`）；最多每 30 分钟向网易云请求一次，一次只读一个歌单，并且只读有变化的歌单。需要先在 05 在线 中安装本地服务并登录网易云。
- Edit your NetEase playlists in 05 ONLINE: right-click a song › `Add to playlist` (your liked songs, a playlist you
  made, or a new one), or `Remove from “…”` in one of yours; right-click a playlist to rename or delete one you made,
  or to collect someone else's. 在 05 在线 中编辑网易云歌单：右键歌曲 › `加入歌单`（我喜欢的音乐、你创建的歌单或新建一个），在你自己的歌单里可以 `从「…」中移除`；右键歌单可以重命名或删除你创建的歌单，或收藏别人的歌单。
- A slide bar beside 05 ONLINE's long lists (a playlist of thousands of songs, search results, all playlists). 在 05 在线 中，长列表（几千首歌的歌单、搜索结果、全部歌单）右侧加了可拖动的滑动条。

**Fixed · 修复**
- The Archive's `GROUP` and `SORT` are menus now, rather than rows of every choice; `GROUP` › `ONLINE` stands apart
  in it, with the playlists shown and `Refresh online playlists` right there while it is chosen. 曲库顶栏的 `分组` 和 `排序` 改成下拉菜单，不再把所有选项排成一行；`分组` 菜单里 `在线` 单独分开，选中时菜单里直接就有显示哪些歌单和 `刷新网易云歌单`。
- Clicking the cover in the bottom bar (or the profile card) while a NetEase song plays now opens its case under
  `GROUP` › `ONLINE` when the song is on a playlist shown there. 播放网易云歌曲时点击底栏封面（或信息卡），如果这首歌在曲库显示的歌单里，现在会切到 `分组` › `在线` 并打开它的唱片盒。
- Without media library folders, the Archive no longer shows the songs of the playlists 05 ONLINE fills (*NetEase · …*,
  *QQ Music · …*) as nameless cases. 没有设置媒体库文件夹时，曲库不会再把 05 在线 填充的播放列表（*NetEase · …*、*QQ Music · …*）里的歌曲显示成没有名字的唱片盒。
- NetEase lossless (FLAC) songs now carry their title, artists, album and cover: the track card, the visualization and
  the bottom bar show the cover, and the playlist shows the artist (before, only MP3 songs had them). Songs not played
  yet show their artist and title apart instead of "?". 网易云无损（FLAC）歌曲现在也带有标题、艺人、专辑和封面：曲目信息卡、可视化和底栏都能显示封面，播放列表能显示艺人（以前只有 MP3 歌曲有）。还没播放过的歌曲也会分开显示艺人和歌名，不再是「?」。
- foobar2000 could crash shortly after a NetEase playlist was started with the playlist view open (its total length was
  read while the songs were still being added). 播放网易云歌单后立即打开播放列表视图时，foobar2000 可能崩溃（歌曲还在加入时读取了总时长），已修复。
- A NetEase account that became VIP (or SVIP) after logging in is now seen as one: VIP songs play in full instead of
  being treated as locked (the account is read again when the bridge starts). 登录后才开通 VIP（或 SVIP）的网易云账号现在会被正确识别：VIP 歌曲可以完整播放，不再被当作锁定（本地服务启动时会重新读取账号信息）。
- Updating the theme now updates the 05 ONLINE bridge too (it stayed as first installed). 更新主题时，05 在线的本地服务也会一起更新（以前一直停留在首次安装的版本）。
- Online lyrics no longer come from another song of the same artist and length: NetEase and the LRCLIB search now also
  check the title (its aliases and translated names too), so a track found by its file name, with no title tag, gets
  no lyrics rather than wrong ones. What was found before is looked up again once. 在线歌词不会再取到同一艺人、时长相近的另一首歌：网易云和 LRCLIB 搜索现在也会核对歌名（包括别名和译名），没有标题标签、只能按文件名查找的曲目宁可不显示歌词，也不会显示错的。之前缓存的结果会重新查找一次。
- With the theme in Chinese on a Windows in another language, AUTO now asks NetEase when LRCLIB has nothing and the
  NetEase translation is on, as on a Chinese Windows (settings you already chose are kept). 界面设为中文而 Windows 是其他语言时，歌词来源 `自动` 现在也会在 LRCLIB 找不到时查找网易云，并默认开启网易云翻译，与中文 Windows 一致（已经手动设置过的不受影响）。

## 2.2.0 — 2026-11-19

**Added · 新增**
- Double-click a case in the Archive's `ARRAY` or `ROOM` to play its album (asked for on Reddit); a single click still
  selects or inspects. In all three layouts a double-click on the album already playing lets it go on (a paused one
  resumes) instead of starting it again. 在曲库的陈列和展室里双击唱片盒即可播放这张专辑（来自 Reddit 的建议），单击仍是选中或放大查看；三种布局里双击正在播放的专辑都会接着播放（暂停的会继续），不再从头开始。
- The playlist manager plays a playlist: `Enter`, or `Play playlist` at the top of a row's right-click menu. It starts
  from the top (from a random track under Random or Shuffle (tracks), from the first track of a random album or folder
  under Shuffle (albums / folders)); the playlist already playing goes on, a paused one resumes; an empty one only
  becomes active. 播放列表管理器可以直接播放播放列表：按 `Enter`，或在右键菜单顶部选 `播放此列表`。从第一首开始（播放顺序为随机或乱序（曲目）时从随机一首开始，乱序（专辑 / 文件夹）时从随机一张专辑或一个文件夹的第一首开始）；正在播放的列表会接着播放，暂停的会继续；空列表只会切换过去。
- The theme's own playlists (*Archive · Album*, *Archive · Favourites*, *Search*, *Library · Shuffle*) are muted in
  the manager and tagged `THEME`, and the playlist head shows *Archive · Album* under the album it holds
  (album — artist). 主题自用的播放列表（*Archive · Album*、*Archive · Favourites*、*Search*、*Library · Shuffle*）在管理器里以浅色显示并带有 `主题` 标签；播放列表头部把 *Archive · Album* 显示为其中的专辑（专辑 — 艺人）。
- `GROUP` › `ARTIST` in the Archive (asked for on Reddit): one group per album artist, read from the `ALBUM ARTIST` tag
  as MusicBrainz Picard writes it (else the artist of most of the album's tracks, guest "feat." credits left out), with
  different spellings of one name kept together and the artists in sort-name order (`ALBUMARTISTSORT` / `ARTISTSORT`).
  The old initial-letter grouping is now `A–Z`. 曲库新增 `分组` › `艺人`（来自 Reddit 的建议）：每位专辑艺人一组，读取 MusicBrainz Picard 写入的 `ALBUM ARTIST` 标签（没有时取专辑里多数曲目的艺人，不计 "feat." 等客座署名）；同一艺人大小写、空格不同的写法归在一起，并按排序名（`ALBUMARTISTSORT` / `ARTISTSORT`）排列。原来的首字母分组改名为 `A–Z`。
- Group and sort by rating (asked for on Reddit): `GROUP` › `RATING` puts albums under 5 to 1 and then the ones not
  rated (an album counts as the mean of its rated tracks), `SORT` › `RATING` puts the highest rated first. Both follow
  new ratings a second after you give them. 按评分分组和排序（来自 Reddit 的建议）：`分组` › `评分` 把专辑分到 5 到 1 分，最后是未评分的（专辑按其已评分曲目的平均分计）；`排序` › `评分` 把评分最高的排在最前。评分后约一秒自动跟上。
- Right-click › `One shelf per artist or folder` (on by default): grouped by artist or folder, each one has its own
  shelf instead of sharing it with its neighbours. 右键 › `每位艺人、每个文件夹单独一排`（默认开启）：按艺人或文件夹分组时，每位艺人、每个文件夹都有自己的排，不再和相邻的分组挤在一排。
- The two graphs of the Signal view (3D and 2D) can be swapped (asked for on Reddit): `PANELS` at the top right, or a
  right-click in the view. Under the ring: the spectrum, a small lyrics window (the sung line with a karaoke rule and
  its translation or romanization), level meters (L / R with a held peak, `PEAK` / `RMS` / `CORR`) or a stereo scope
  (a goniometer between balance and correlation), or nothing. Along the bottom: the signal trace, the sung line of
  the lyrics alone, with a thin rule filling up until the next line (click it to play it again) or a 60 s level history with a thin seek rule, or nothing. CLASSIC is
  unchanged. 信号视图（3D 和 2D）的两组图形可以更换（来自 Reddit 的建议）：点右上角的 `面板`，或在视图中右键。莫比乌斯环下方可选频谱、小歌词窗（当前句、卡拉 OK 进度线和译文或罗马音）、电平表（左右声道，带峰值保持和 `峰值` / `RMS` / `相关性` 读数）或立体声相位图（两侧是声道平衡和相关性），也可以不显示；底部可选整首波形、仅当前一句歌词，下方一条细线显示距下一句还有多久（点击可从这句重新播放）或带细进度线的 60 秒电平历史，也可以不显示。经典界面不变。
- A square mini player (asked for on Reddit), 304 × 304 beside the wide 560 × 136 one, with the same parts: a large
  cover, the lamps, meters, volume fader and time beside it, the lyric line or the track, the progress line and the
  keys. Both shapes come in black and in white (or follow light / dark). 新增方形迷你播放器（来自 Reddit 的建议）：304 × 304，与原来 560 × 136 的长条形并列，部件相同——更大的封面，旁边是指示灯、电平表、音量推子和播放时间，下面是歌词或曲目、进度和按键。两种形状都有黑色和白色（也可以跟随深浅色）。

- Problem reports without telemetry: `MENU › Audio Archive › Report a problem` opens a prefilled GitHub issue in the
  browser or copies the diagnostics (versions of the theme, foobar2000, Columns UI, JSplitter and Windows, the look and
  view in use, the library's size, the recent errors; no file names, folders or tracks). Script errors are kept in
  `audio-archive-cache\errors.log` (the last 40, the user's folders taken out), and a green `ERROR · REPORT` plate in
  the header shows a new one until its menu is opened. Nothing is sent by the theme. 无遥测的问题反馈：`菜单 › Audio Archive › 反馈问题` 可以在浏览器中打开预填好的 GitHub issue，或复制诊断信息（主题、foobar2000、Columns UI、JSplitter 和 Windows 的版本，当前外观和视图，曲库大小，最近的错误；不含文件名、文件夹或曲目）。脚本错误保存在 `audio-archive-cache\errors.log`（最近 40 条，已去掉用户的文件夹路径），出现新错误时顶部会显示绿色的 `出错了 · 反馈` 标牌，打开其菜单后消失。主题本身不会发送任何内容。

**Changed · 改进**
- `06 STYLE` is laid out by what you change: `ARRAY CASE`, `COLOUR SCHEME` and `ROOM CASE` are pages of their own
  (they were `CASE & COLOUR` and two rows under `DISPLAY`). `ROOM CASE` shows each of the room's cases as a render of
  the room in that case, then the lights of the one in use, each as a render too. 外观（`06 外观`）按要改的内容分页：`陈列唱片盒`、`配色方案` 和 `展室唱片盒` 各占一页（以前是 `唱片盒与配色` 一页加 `显示` 里的两行）。`展室唱片盒` 把每种唱片盒显示为展室在这种唱片盒下的渲染图，下面是当前唱片盒可选的灯光，同样是渲染图。
- CLASSIC's lyric plate is a plain rectangle (no cut corners) without the warning stripes at its right end. 经典界面的歌词条改为普通直角矩形（去掉切角），并去掉右端的警示斜纹。
- `ONLINE` comes before `STYLE` in the header: `05 ONLINE`, `06 STYLE` (keys `5` and `6`). 顶栏中 `在线` 移到 `外观` 前面：`05 在线`、`06 外观`（按键 `5` 和 `6`）。
- In the room, a click on the selected case lifts it at once and the inspection fades in a moment later, so a
  double-click plays the album without the inspection flashing up first. 在展室里单击选中的唱片盒会先立即抬起，稍后才淡入放大查看，所以双击播放时不会先闪一下放大查看。
- The mini player's shape and colour are easier to find: `MENU › Audio Archive › Mini player` now opens it and picks
  its `Shape` (wide / square) and `Colour` (black / white / follow light / dark) before it is open; its right-click
  menu has `Shape` beside `Colour`. A mini player dragged to a place of its own keeps its edges nearest its corner
  there when the shape changes. 迷你播放器的形状和颜色更容易找到：`菜单 › Audio Archive › 迷你播放器` 里可以打开它，也可以在打开之前选好 `形状`（长条 / 方形）和 `颜色`（黑色 / 白色 / 跟随深浅色）；它的右键菜单里 `颜色` 旁边新增 `形状`。拖到别处的迷你播放器换形状时，靠近所选角落的两条边保持原位。
- Double-clicking a playlist in the manager now plays it instead of renaming it (asked for on Reddit; a single
  click still only selects). Rename with `F2`, the right-click `Rename…`, or a double-click on the name in the
  playlist head. 在播放列表管理器里双击一个播放列表现在会播放它，不再是重命名（来自 Reddit 的建议；单击仍只是选中）。重命名请按 `F2`、右键选 `重命名…`，或双击播放列表头部的名称。
- `PLAY ALBUM`, `OPEN ALBUM` and the artist page's play button and tracks back up *Archive · Album* before refilling
  it, so Edit › Undo brings back what was in it; if that playlist is locked, a fresh one is made instead of failing silently. 重新填充 *Archive · Album* 之前，`播放专辑`、`打开专辑` 以及艺人页的播放按钮和曲目会先备份，可以用 编辑 › 撤销 找回原来的内容；如果这个播放列表被锁定，会新建一个，而不是静默失败。
- Grouped by folder, a shelf is named by its folder alone (the list of shelves still shows the whole path). `A–Z` and
  `SORT` › `ARTIST` go by the artist's sort name: "The Beatles" under B, "Ólafur Arnalds" under O instead of `OTHER`.
  The right-click menu lists every grouping and sort the top bar has. 按文件夹分组时，排名只显示文件夹本身的名称（排列表中仍显示完整路径）。`A–Z` 和 `排序` › `艺人` 按艺人的排序名：*The Beatles* 归在 B 下，*Ólafur Arnalds* 归在 O 下，不再归入 `其他`。右键菜单列出顶部栏里的全部分组和排序方式。

**Fixed · 修复**
- A `RATING` tag written as 0–255 (as Windows Media Player and MediaMonkey do) reads as 1–5 (64 as 2, 128 as 3, 196 as 4);
  before, everything above 100 read as 5 and 64 as 3. 以 0–255 写入的 `RATING` 标签（Windows Media Player 和 MediaMonkey 即如此）现在按 1–5 读取（64 为 2，128 为 3，196 为 4）；以前凡是大于 100 的值都读成 5，64 读成 3。
- Clicking the selected case in the array now inspects it reliably: the case under the still mouse is found again as
  the shelf slides and after an inspection closes, and the selected case is outlined under the mouse too. 在陈列里点击选中的唱片盒现在一定会放大查看：排滑动后、放大查看关闭后，不移动鼠标也能认出鼠标下的唱片盒；选中的唱片盒在鼠标下也会显示描边。
- The album file's `PLAY ALBUM` and `OPEN ALBUM` work while a case is inspected; before, a click only closed the
  inspection. 放大查看时，右侧专辑资料里的 `播放专辑` 和 `打开专辑` 按钮也能直接使用了，以前点击只会关闭放大查看。

## 2.1.1 — 2026-11-15

A small special release for the League of Legends World Championship.

**Added · 新增**
- `05 STYLE` › `PRESETS` › `WORLDS 2026 · SPECIAL`: four League of Legends World Championship special presets
  (`CHAMPIONS · BRONZE`, `STONE`, `NOIR`, `LIGHT`), each with its own wallpaper and the custom colours, custom case and
  title tag taken from it, in dark mode with the room in `WHITE`, backlit; applying one replaces your custom colours
  and custom case. The backgrounds were generated with Image-2.6-Sunburst and laid out in Photoshop.
  英雄联盟世界赛特别预设：`05 外观` › `预设` 中新增四套（`CHAMPIONS · BRONZE`、`STONE`、`NOIR`、`LIGHT`），各带一张壁纸，自定义配色、自定义唱片盒和标签颜色都按壁纸搭配，深色模式，展室为纯白逆光；应用后会替换你的自定义配色和自定义唱片盒。背景由 Image-2.6-Sunburst 生成，Photoshop 排版。
- A wallpaper can leave the track card's column plain (the special presets do). 壁纸可以不铺在右侧曲目信息栏下（特别预设即如此）。

## 2.1.0 — 2026-11-14

**Added · 新增**
- The Archive's `ROOM` layout inspects too: click the selected case, press `Enter`, or click the cover in the bottom bar
  or the signal profile card, and the case is shown square-on over the room, rendered in the same room as the material,
  light and mode in use. Before, the cover and the card switched the Archive to `ARRAY`. 曲库的 `展室` 布局也可以放大查看了：
  点击选中的唱片盒、按 `Enter`，或点击底栏封面、曲目信息卡，唱片盒会正面显示在展室上方，按当前的材质、灯光和深浅色渲染。以前点底栏封面和曲目信息卡会把曲库切回 `陈列`。
- While the Archive shows the room, the case on the track card is the room's case. 曲库用展室布局时，曲目信息卡上的唱片盒也换成展室的唱片盒。
- `RHINE LAB`'s case: clear, as in the PV; its label runs down with rounded corners and carries the album (on the
  track card, the track), with a vent etched under it. 唱片盒 `RHINE LAB` 和 PV 一样通透；标签加长、改为圆角，印着专辑信息（曲目信息卡上是当前曲目），下方刻有透气线。

**Changed · 改进**
- The `LIGHT` / `DARK` switch is gone from the bottom bar; `T`, `05 STYLE` › `MODE` and `MENU › Audio Archive` switch the
  mode. 底栏的深浅色开关已移除；用 `T`、`05 外观` › `模式` 或 `菜单 › Audio Archive` 切换。

**Fixed · 修复**
- `WHITE` in the room looked yellow in light mode (all three lights). 展室的 `纯白` 在浅色模式下偏黄（三种灯光都是）。
- `06 ONLINE`: some NetEase songs would not play ("Unsupported format"): they are FLAC files the service labels as MP3.
  部分网易云歌曲在 `06 在线` 中无法播放（提示格式不支持）：这些其实是 FLAC，服务端却标成了 MP3。

## 2.0.0 — 2026-11-11

**Added · 新增**
- `06 ONLINE`: NetEase Cloud Music and QQ Music inside the theme. Log in by scanning a QR code with the service's app
  (no password; the login stays on this computer, encrypted, and goes when you log out), then browse the day's
  recommendations, your liked songs and playlists, search the service from the header's search box, and play: a
  playlist becomes a foobar2000 playlist, with titles, artists and covers. It plays what your account may play, at the
  quality your account gets; nothing is decrypted or unlocked. The first time, the view installs a small local bridge
  (Node.js and the services' community libraries, about 160 MB) beside the foobar2000 profile; it runs only while
  foobar2000 does. 在线页（`06 在线`）：在主题里使用网易云音乐和 QQ 音乐。用对应 App 扫码登录（无需密码；登录信息只加密保存在这台电脑上，
  退出登录即删除），之后可以浏览每日推荐、我喜欢的音乐和歌单，用顶栏搜索框搜索该平台，并直接播放：歌单会成为一个 foobar2000
  播放列表，带歌名、艺人和封面。能播放的就是你的账号本来能播放的内容，音质也取决于账号；不做任何解密或解锁。第一次使用时，
  这个页面会在 foobar2000 配置文件夹旁安装一个本地小服务（Node.js 和各平台的社区接口库，约 160 MB），只在 foobar2000 运行时工作。
- Playlist import (`06 ONLINE` › `IMPORT`, no account needed): paste a NetEase or QQ Music playlist link, or open a
  file (Exportify's CSV for Spotify, Spotify's own `Playlist1.json`, a CSV, or "artist - title" lines). The songs your
  library has become a foobar2000 playlist; the rest are written to a list of what is missing. With a Spotify app of
  your own (Premium required by Spotify) a Spotify link can be read directly. 歌单导入（`06 在线` › `导入`，无需账号）：
  粘贴网易云或 QQ 音乐的歌单链接，或者打开文件（Exportify 导出的 Spotify CSV、Spotify 自己的 `Playlist1.json`、CSV，或每行
  “歌手 - 歌名”的文本）。曲库里有的歌会建成一个 foobar2000 播放列表，其余的写进缺失清单。如果你有自己的 Spotify 应用
  （Spotify 要求 Premium），也可以直接读取 Spotify 链接。
- Archive `LAYOUT` › `ROOM`: the cases stand in rows in a rendered room, the selected one lifted out with its cover.
  Five materials in `05 STYLE` › `DISPLAY`: `FROST`, `GLASS`, `WHITE` and `BLACKOUT` (these two with a choice of
  lighting), and `RHINE LAB`, a frosted translucent case after the original (light mode). 曲库 `布局` › `展室`：
  唱片盒成排立在渲染出来的展室里，选中的一张带着封面抬起。`05 外观` › `显示` 中有五种材质：`磨砂`、`玻璃`、`纯白`、`墨黑`
  （后两种可选灯光），以及 `RHINE LAB`：仿照原版的磨砂半透明唱片盒（浅色模式）。
- Mini player (`M`, or `MENU › Audio Archive › Mini player`): a small always-on-top rack unit with the cover, the
  current lyric line or the track, level meters, seek, volume and the transport keys. Drag it anywhere; it remembers
  its corner; right-click for a black or a white unit (or one that follows light / dark). A double-click or `⤢` goes back to the full window. 迷你播放器（按 `M`，或 `菜单 › Audio Archive ›
  迷你播放器`）：一个置顶的小机架面板，有封面、当前歌词或曲目、电平表、进度、音量和播放按键。可以拖到任何位置，并记住停靠的角落；右键可以选黑色或白色外观（也可以跟随深浅色）；
  双击或点 `⤢` 回到完整窗口。
- `05 STYLE` in four tabs (`CASE & COLOUR`, `TITLE TAG`, `DISPLAY`, `PRESETS`). A preset is a whole look (case, scheme,
  mode, background, tag, font, wallpaper): eight come with the theme, and `SAVE THIS LOOK` keeps up to twelve of your
  own. 外观页 `05 外观` 分成四页（`唱片盒与配色`、`标签`、`显示`、`预设`）。预设是一整套外观（唱片盒、配色、深浅色、背景、标签、字体、
  壁纸）：主题自带八套，`保存当前外观` 可以保存最多十二套你自己的。
- Archive right-click: add the album, track or folder to a playlist (a new or an existing one), and `Properties (edit
  tags)…`. Tracks can also be dragged onto a playlist in `02 PLAYLISTS`. 曲库右键菜单：把专辑、曲目或文件夹添加到播放列表
  （新建或已有的），以及 `属性（编辑标签）…`。在 `02 播放列表` 中也可以把曲目拖到左侧的某个播放列表上。
- A jump list of the shelves: click (or wheel over) the shelf name under the Archive. 排的跳转列表：点击曲库下方的排名称
  （或在上面滚动滚轮）。
- The artist lookups can be switched off (Archive right-click › `Artist file: look artists up online`); cached files
  and your own `artist.txt` / `artist.jpg` still show (#52). 可以关闭艺人资料的联网查找（曲库右键 › `艺人资料：联网查找`）；
  已缓存的资料和你自己的 `artist.txt` / `artist.jpg` 仍然显示（#52）。
- The light / dark switch in the bottom bar can be full, one button, or hidden (`MENU › Audio Archive`). 底栏的深浅色
  开关可以设为完整、单个按钮或隐藏（`菜单 › Audio Archive`）。

**Changed · 改进**
- Mixed Chinese / Japanese / Korean and Latin text: letters and figures keep the interface font instead of falling
  back to the CJK font with the rest of the line, both sit on one baseline, and CJK is set slightly smaller and
  tighter. 中西文混排：一行里的英文和数字保持界面字体，不再跟着整行换成中文字体；两者对齐到同一条基线，汉字略小、字距略紧。
- The text size now reaches the playlist's own list too (Columns UI's fonts are switched with it). 字号设置现在也作用于
  播放列表本身（会同时切换 Columns UI 的字体）。
- The Simplified and Traditional Chinese interfaces are reworded in plain player language (`曲库`, `可视化`, `唱片盒`
  …) instead of literal translations. 简体和繁体中文界面改用更直白的播放器用语（`曲库`、`可视化`、`唱片盒` 等），不再逐字直译。
- The Archive's top bar folds its controls into menus when the window is narrow; `Compact top bar` in the Archive's
  menu keeps it folded. 窗口较窄时，曲库顶栏的选项会收进下拉菜单；曲库菜单里的 `精简顶栏` 可以让它一直保持收起。
- The NO LYRICS / SEARCHING notice is neutral; the accent is kept for a missing file. 歌词页的“无歌词 / 搜索中”提示改为中性色，
  强调色只留给文件丢失的警告。

**Fixed · 修复**
- `05 STYLE`, the artist page and `06 ONLINE`'s side rail scroll when the window is too low for them (#51). 窗口太矮时，
  `05 外观`、艺人页和 `06 在线` 的侧栏可以滚动（#51）。
- Lyrics no longer run under the `SOURCE` switch. 歌词不再压到 `来源` 开关下面。
- The playlist's name always shows in its header; the figures beside it give way first. 播放列表标题栏里的名称始终显示，
  先让位的是旁边的统计数字。
- A thin white line at the edge of some covers. 部分封面边缘的一条白线。
- `F11` did nothing on an installed copy (`window.ps1` was not copied by the installer). 安装版按 `F11` 没有反应
  （安装程序没有复制 `window.ps1`）。
- Uninstalling also removes the online bridge and its saved logins. 卸载时会一并删除在线功能的本地服务和保存的登录信息。

## 1.11.0 — 2026-11-02

**Added · 新增**
- Archive: folders as cases. `SHOW [ALBUMS | TRACKS | FOLDERS]` › `FOLDERS` makes every folder one case, whatever the
  album tags in it, so a playlist downloaded into one folder is one case instead of dozens of one-track albums. A case
  holds the tracks right in its folder (a `CD1` / `Disc 2` folder counts as its parent); a subfolder is a case of its
  own, so no track is in two, and the tracks left loose beside subfolders make a case of their own, `<folder> · LOOSE
  TRACKS`. `GROUP` › `FOLDER` puts every case on the shelf of the folder it lies in, named by its path from the media
  library folder (`Music › Anime`); with `TRACKS` each folder is a shelf. Folders can have the heart too. 档案：按文件夹
  显示。`显示 [专辑 | 曲目 | 文件夹]` › `文件夹` 让每个文件夹成为一项，不论其中的专辑标签，所以下载到同一个文件夹里的歌单是一项，
  而不是几十张单曲专辑。一项包含直接位于该文件夹中的曲目（`CD1` / `Disc 2` 文件夹算作其上级文件夹）；子文件夹单独成为一项，
  所以每首曲目只属于一项；与子文件夹并列的零散曲目也单独成为一项：`<文件夹> · 散曲`。`分组` › `文件夹` 把每一项放到它所在
  文件夹的货架上，货架名是从媒体库文件夹起的路径（`Music › Anime`）；显示曲目时，每个文件夹是一个货架。文件夹也可以收藏。
- Borderless full screen: `WINDOW` › `BORDERLESS` under `DISPLAY` in `05 STYLE`, `MENU › Audio Archive › Borderless
  full screen`, or `F11`. The window loses its title bar and frame and covers the whole monitor it is on, the taskbar
  too; switched off, it goes back exactly where it was. It stays on at the next start until you switch it off.
  无边框全屏：`05 外观` › `显示` 下的 `窗口` › `无边框`，`菜单 › Audio Archive › 无边框全屏`，或按 `F11`。窗口去掉标题栏和边框，
  铺满所在的整块屏幕（包括任务栏）；关闭后回到原来的位置和大小。下次启动时仍保持无边框，直到你关闭它。
- Light / dark can follow Windows: `MODE` › `SYSTEM` in `05 STYLE`, or `MENU › Audio Archive › Follow Windows light /
  dark`. Each switch of Windows' setting then changes the theme with its usual sweep; `T` or `LIGHT` / `DARK` set a
  fixed mode again (#46). 浅色 / 深色可以跟随系统：`05 外观` 中的 `模式` › `跟随系统`，或 `菜单 › Audio Archive › 深浅色跟随
  系统`。之后 Windows 每次切换浅色 / 深色，主题都会以平常的过渡动画跟着切换；按 `T` 或选 `浅色` / `深色` 会重新固定模式（#46）。
- Factory title tags: 13 tags rendered in real materials, each in its own colours (kraft and manila card, enamelled
  steel, anodised aluminium, leather, carbon fibre, bamboo, brass), in all four shapes. Pick `FACTORY` in `05 STYLE` ›
  `TITLE TAG` and choose one on the right; the ones suggested for your colour scheme and case are marked. The song's
  title is printed the way the rest of the tag is: etched, foil-stamped, pressed or printed. The other finishes are as
  before. 出厂标题标签：13 款以真实材质渲染、各有固定颜色的标签（牛皮纸卡、马尼拉纸卡、搪瓷钢板、阳极氧化铝、皮革、碳纤维、竹、
  黄铜），四种形状都有。在 `05 外观` › `标题标签` 中选择 `出厂`，再在右侧挑选；推荐搭配当前配色方案和外壳的会带标记。歌名的印法与
  标签其余部分一致：蚀刻、烫金、压印或印刷。其他材质不变。

**Changed · 改进**
- The installer installs JSplitter 4.3.3 when it is missing (3.9.4 before). The guide no longer suggests switching to
  3.9.4 for a black window: *Error setting panel config* means the layout did not load, so check that foobar2000 and
  JSplitter are both x64 and run `install.cmd` again (#47, thanks to @dima-lur). 缺少 JSplitter 时，安装程序改为安装
  4.3.3（之前为 3.9.4）。使用说明不再建议黑屏时换用 3.9.4：*Error setting panel config* 表示布局没有加载成功，请确认
  foobar2000 和 JSplitter 都是 x64，再运行一次 `install.cmd`（#47，感谢 @dima-lur）。

**Fixed · 修复**
- Cover grid: with `GROUP` › `FAV`, taking the heart from the last favourite could stop the Archive with a script error
  (`g is undefined`). 封面网格：按 `收藏` 分组时，取消最后一个收藏可能导致档案出现脚本错误（`g is undefined`）。
- The intro film no longer plays again when foobar2000 builds its panels anew while it runs (reported when Windows
  switches light / dark, #46). 运行中的 foobar2000 重建面板时（有用户在 Windows 切换浅色 / 深色时遇到），不再重新播放开场
  动画（#46）。

## 1.10.2 — 2026-10-26

**Added · 新增**
- Archive: the frosted glass on the cases that are not selected (their covers blurred, as since 1.0) can be switched
  off, so every cover shows sharp: right-click the Archive › `Frosted glass on the cases`, or `GLASS` under `DISPLAY` ›
  `ARCHIVE` in `05 STYLE`. 档案：未选中外壳的磨砂玻璃（自 1.0 起封面会被模糊）现在可以关闭，让所有封面都清晰显示：档案右键 ›
  `外壳磨砂玻璃`，或 `05 外观` › `显示` › `档案` 下的 `玻璃`。

**Fixed · 修复**
- The header no longer overlaps itself in a narrow window: the navigation drops its numbers first, then the clock and
  the wordmark's text give way, and at last the navigation shows only the numbers. 窄窗口下顶栏不再重叠：导航先去掉编号，
  再依次隐藏时钟与标志文字，最后只显示编号。

## 1.10.1 — 2026-10-26

**Fixed · 修复**
- Artist files: after the interface language was changed, the biography could stay in the old language. It now comes
  in the new one (the file says it is looking the artist up meanwhile), and an `artist.txt` you edit is read again after
  a restart. 艺术家档案：切换界面语言后，简介可能一直停留在原来的语言；现在会改用新语言（获取期间显示正在查询），修改过的
  `artist.txt` 在重启后也会重新读取。

## 1.10.0 — 2026-10-26

**Added · 新增**
- Artist files: the album file's third page, `ARTIST`, shows who made the album: their picture, profile, biography,
  genres and related artists (those in your library marked), with `PLAY ARTIST`. `OPEN FILE` (`I`) opens the artist's
  file over the shelves, in a room of cases lit from below, and its `MAP` places the related artists around them. From
  MusicBrainz, Wikipedia (in the interface language when there is an article), Deezer, NetEase, Wikimedia Commons and
  ListenBrainz, kept for 30 days; `artist.txt` / `artist.jpg` beside an album replace the text or the picture (#25, thanks to
  @RusticBewildered for the idea). 艺术家档案：专辑档案的第三页 `艺术家` 显示专辑的作者：照片、资料、简介、流派和相关艺术家（库中有的会标出），
  并可 `播放艺术家`。`打开档案`（`I`）在货架上方打开艺术家档案，背景是自下而上照亮的档案室，其中的 `关系图` 把相关艺术家排在周围。
  资料来自 MusicBrainz、维基百科（有条目时使用界面语言）、Deezer、网易云音乐、维基共享资源和 ListenBrainz，保存 30 天；专辑旁的 `artist.txt` /
  `artist.jpg` 会代替简介或照片（#25，感谢 @RusticBewildered 的建议）。
- Wallpapers that come with the theme: `TOPOGRAPHY`, `STREAMS`, `PRINT` and `SURVEY`, each in a dark and a light
  version that follows the mode, kept quiet in the middle where the text sits. Pick one under `COMES WITH THE THEME` in
  `05 STYLE` › `DISPLAY` › `WALLPAPER ›`; a picture of your own works as before. 主题自带壁纸：`地形`、`流线`、`印刷` 和
  `测绘`，各有深色与浅色版本，随明暗模式切换，中间留白给文字。在 `05 外观` › `显示` › `壁纸 ›` 的 `主题自带` 中选择；自己的图片照常可用。
- The artist's albums and tracks in your library, to play: `IN YOUR LIBRARY` on the `ARTIST` page shows their covers
  (a click plays the album), and the artist file has a `LIBRARY` tab with every album and track (a click on a track
  plays the artist from there); `IN LIB` opens it. 库中作品：`艺术家` 页的 `库中作品` 列出该艺术家专辑的封面（点击即播放该专辑），
  艺术家档案新增 `库内作品` 标签页，列出全部专辑和曲目（点击曲目即从该处播放该艺术家）；点击 `IN LIB` 也可打开。
- Side columns you can widen or narrow: drag the edge of the Playlists view's list and card, the Lyrics view's left
  column and card, or the Archive's album file; a double-click on the edge puts it back. 侧栏宽度可调：拖动播放列表视图的
  列表与资料卡、歌词视图的左栏与资料卡、档案的专辑档案的边缘即可；双击边缘恢复原宽度。
- The text size as a number: `SIZE` in `05 STYLE` takes any size from 8 to 15 (10 is 100 %), typed or stepped with
  − / +, the wheel or ↑ ↓. 文字大小可输入数值：`05 外观` 的 `字号` 可输入 8 到 15 之间的任意大小（10 即 100%），也可用 − / +、滚轮或
  ↑ ↓ 调整。
- Archive: a case on another shelf answers the mouse, and a click switches to its shelf with it selected (#42); an
  option shows the two shelves in front, see-through, so you can click back to them (right-click › `Show the shelves in
  front (see-through)`, off by default; #43). Thanks to @CocytusChen for both. 档案：其他货架上的外壳也会响应鼠标，点击即
  切换到该货架并选中它（#42）；新选项可让前方两层货架以半透明保留在视野中，方便点回去（右键 › `显示前方货架（半透明）`，默认关闭；#43）。
  两项均感谢 @CocytusChen。

**Changed · 改进**
- The search field works like a text box: click to place the caret, drag or Shift+click to select, double-click a
  word, `Ctrl+A` / `C` / `X` / `V` / `Z`, a right-click menu, and a × that clears it. 搜索框像普通文本框一样使用：点击定位光标，
  拖动或 Shift+点击选择，双击选词，支持 `Ctrl+A` / `C` / `X` / `V` / `Z` 和右键菜单，× 可清空。
- `05 STYLE` › `DISPLAY` in four tidy groups (TEXT, ARCHIVE, PAGE, TITLE TAG) whose rows line up; a setting that does
  not apply stays in place, dimmed. The title tag is turned off with its own `OFF` card. 外观：`05 外观` › `显示` 整理为四组
  （文字、档案、背景、标题标签），各行对齐；暂不适用的设置保留在原位并变暗。标题标签改用 `OFF` 卡片关闭。
- Archive: an open inspection follows the music. When the next album starts (with `TRACKS`, the next track) while the
  playing one is inspected, its case slides out and the new one slides in. 档案：查看中的外壳会跟随播放切换：查看正在播放的
  专辑时，下一张专辑（逐曲显示时为下一首）开始播放，外壳会滑出并换成新的。

## 1.9.1 — 2026-10-20

**Changed · 改进**
- Archive: the shelves move without jumps. A shelf stops exactly in place instead of a few pixels short, the shelves
  behind shade smoothly as they move, the selected case clears and frosts gradually, and the titles, row numbers and
  spine labels fade instead of popping (#37, thanks to @CocytusChen). 档案：货架移动不再跳动。货架准确停在位置上，不再差
  几个像素；后排货架移动时颜色平滑变化，选中的外壳逐渐变清晰或变磨砂，标题、排号和书脊标签淡入淡出，不再突然出现或消失（#37，
  感谢 @CocytusChen）。

**Fixed · 修复**
- Archive: changing the sort, the grouping or `ALBUMS` / `TRACKS` no longer makes the shelves blink for a frame (#36,
  thanks to @CocytusChen). 档案：切换排序、分组或专辑与曲目时，货架不再闪烁一帧（#36，感谢 @CocytusChen）。
- A panel that reloads (after switching the interface language, for instance) could now and then miss the current
  settings and show an empty view. 面板重新加载后（例如切换界面语言后），偶尔会收不到当前设置而显示空白视图。

## 1.9.0 — 2026-10-19

**Added · 新增**
- Favourites: a heart on tracks and albums, apart from the rating. Give it on the signal profile card, beside
  `OPEN ALBUM`, on the album file's `TRACKS` page, from the Archive's menu, or with `H` for the playing track. `GROUP` ›
  `FAV` puts the favourites first, and `Open favourites playlist` collects them in *Archive · Favourites*. A track's
  heart is kept in JSplitter's database (no files written) or, if you choose, a `LOVED` tag (#17). 收藏：给曲目和专辑加上
  红心，与评分互不影响。可在信号资料卡、`打开专辑` 旁、专辑档案的全部曲目页、档案右键菜单中收藏，或按 `H` 收藏正在播放的曲目。
  分组中的 `收藏` 把收藏排在最前，`打开收藏播放列表` 把它们汇集到 *Archive · Favourites*。曲目的收藏保存在 JSplitter
  数据库（不写入文件），也可选择写入 `LOVED` 标签（#17）。
- Instrumentals: right-click the Archive › `Play albums without instrumentals` leaves out Instrumental, Off Vocal,
  Inst., Karaoke, `カラオケ`, `伴奏` … when an album plays (a track you click still plays), and the playlist manager's
  `Remove instrumentals (N)` takes them out of a playlist, undoable (#18). 伴奏：档案右键 › `播放专辑时跳过伴奏`，播放专辑时
  跳过 Instrumental、Off Vocal、Inst.、Karaoke、カラオケ、伴奏等版本（直接点击的曲目照常播放）；播放列表管理器中的
  `移除伴奏（N）` 可一键移除，并可撤销（#18）。
- Romanized lyrics for Japanese and Korean: a line in Latin letters under the sung line (`MENU › Translate lyrics`, or
  the Lyrics view's state chip). Korean is converted by the theme; Japanese romaji come from NetEase (#20). 日语和韩语的
  罗马音歌词：在正在唱的那一行下方显示拉丁字母（菜单的歌词翻译中，或歌词视图的状态标签）。韩语由主题自己转换，日语罗马音
  来自网易云（#20）。
- Edit lyrics: the track's own `.lrc` opens in Notepad (made from the shown lyrics when there is none), and what you
  save shows at once: right-click the Lyrics view (#20). 编辑歌词：用记事本打开曲目自己的 `.lrc`（没有时按当前歌词生成），
  保存后立即显示：在歌词视图中右键（#20）。
- The interface in Korean, French and German (#31). 界面新增韩语、法语和德语（#31）。

**Changed · 改进**
- Archive: shelves hold 10 to 30 cases, and a large group is shared out evenly instead of leaving a few cases alone
  on a shelf (#33, thanks to @CocytusChen). 档案：每层货架放 10 到 30 个外壳，较大的分组会平均分配，不再在最后一层只剩
  几个（#33，感谢 @CocytusChen）。
- Archive: with every track shown, the tracks of one album stay together and in order when sorted (#32, thanks to
  @CocytusChen). 档案：显示全部曲目时，同一张专辑的曲目在排序后仍然连在一起并按顺序排列（#32，感谢 @CocytusChen）。
- The transport's playhead glides instead of stepping (#34, thanks to @CocytusChen). 底栏的播放头平滑移动，不再一格一格
  跳动（#34，感谢 @CocytusChen）。

**Fixed · 修复**
- A very narrow title tag (a narrow window, or while resizing) could stop the Style view with "Font failed".
  很窄的标题标签（窗口很窄或正在调整大小时）可能导致外观视图报错“Font failed”。
- After switching the interface language, the lyrics could lose their translation until the next track.
  切换界面语言后，歌词的译文可能要到下一首才会恢复。

## 1.8.0 — 2026-10-18

**Added · 新增**
- Title tag: the song's title printed on a rendered tag on the signal profile card and the album file. Four shapes,
  seven finishes (plastic, paper, brushed metal, translucent, transparent, Tide and Aurora glass), coloured by the
  scheme, the case or your own colours; the see-through finishes show the page through them (`05 STYLE` ›
  `TITLE TAG`; hover a card for a preview). 标题标签：把歌名印在渲染出的标签上，显示在信号资料卡和专辑档案中。四种形状、
  七种材质（塑料、纸、拉丝金属、半透明、透明、潮汐玻璃、极光玻璃），颜色可取自配色方案、外壳或自定义；透明类材质能透出
  后面的页面（`05 外观` › `标题标签`；鼠标悬停卡片可预览）。
- Fonts: Oxanium and Chakra Petch beside Geist Mono (`05 STYLE` › `FONT`). 字体：除 Geist Mono 外新增 Oxanium 和
  Chakra Petch（`05 外观` › `字体`）。
- Emblem: the header shows the Möbius ring or nested triangles (`05 STYLE` › `EMBLEM`). 徽记：顶部可显示莫比乌斯环或
  三角（`05 外观` › `徽记`）。
- Lyrics: a source switch under the Lyrics view's title and in the menu: AUTO, LOCAL, LRCLIB or NETEASE. LRCLIB and
  NETEASE use only that service, even when the file has lyrics of its own (#26, thanks to @RiBunsyou). 歌词：歌词视图标题
  下方和菜单中新增来源开关：自动、本地、LRCLIB 或网易云；选 LRCLIB 或网易云时只用该来源，即使文件自带歌词（#26，感谢
  @RiBunsyou）。
- Lyrics: the translation has its own setting: off, NetEase community, machine translation or automatic, in
  `MENU › Translate lyrics` or from the Lyrics view's state chip (#26). 歌词：译文来源成为独立设置：关闭、网易云社区、
  机器翻译或自动，可在菜单的歌词翻译中或点击歌词视图的状态标签选择（#26）。

**Changed · 改进**
- Sharper on high-DPI screens: the inspection frames, the array cases, the rails and the Möbius ring are rendered at
  twice the pixels; on screens scaled above 125 % the covers are 512 px and the large cover 1280 px. The download is
  about 400 MB larger. 高分屏更清晰：查看动画、阵列外壳、货架和莫比乌斯环都以两倍像素重新渲染；缩放大于 125% 的屏幕上，
  封面缩略图为 512 像素，大封面为 1280 像素。下载包因此增大约 400 MB。
- A custom case made with an earlier version is made again from the new renders at start, in its colours. 用旧版本生成的
  自定义外壳会在启动时按新的渲染图以原有配色重新生成。
- `Fetch lyrics online (LRCLIB)` is replaced by the lyrics source; your settings carry over. 原来的在线获取歌词选项由歌词
  来源取代，原有设置会自动沿用。

**Fixed · 修复**
- Archive: the album file's `+ N MORE · ALL TRACKS` showed {0} instead of the number of tracks (#29).
  档案：专辑档案底部的“还有 N 首 · 全部曲目”显示为 {0}，而不是剩余曲目数（#29）。
- Lyrics: enhanced LRC files (a time stamp on every word) showed the word stamps as text. 歌词：增强型 LRC（每个字都带时间戳）
  会把时间戳当作文字显示，现已修复。

## 1.7.2 — 2026-10-15

**Added · 新增**
- Ratings: rate tracks 1 to 5 by clicking the marks on the album file's new `TRACKS` page or on the signal profile
  card, or with `Ctrl+1` – `Ctrl+5` (`Ctrl+0` clears). They are kept in JSplitter's own database, so no file is
  written, or in foo_playcount's statistics when it is installed; right-click the Archive › `Ratings saved in` to pick
  file tags instead. 评分：在专辑档案新的 `曲目` 页或信号资料卡上点击菱形为曲目评 1 至 5 分，或按 `Ctrl+1` – `Ctrl+5`
  （`Ctrl+0` 清除）。评分默认保存在 JSplitter 自带的数据库中，不写入文件；装有 foo_playcount 时保存在其播放统计中；也可在
  右键档案 › `评分保存在` 中改为文件标签。
- Archive: the album file has a second page listing every track with its rating, so a library can be browsed and rated
  without opening a playlist; the two dots at its bottom, or `L`, turn the page. 档案：专辑档案新增第二页，列出全部曲目及其
  评分，无需打开播放列表即可浏览与评分；点击底部的两个圆点或按 `L` 翻页。
- Archive: `Shift` + wheel (or a sideways wheel) switches shelves, as `←` `→` do; in the grid it jumps a section. 档案：
  `Shift` + 滚轮（或横向滚轮）切换货架，与 `←` `→` 相同；网格中跳到相邻分区。
- A halftone of dots on the album file and the signal profile card: along the bottom, in the lower right corner or
  off, faint to strong (`05 STYLE` › `HALFTONE`, `DOTS`). 专辑档案与信号资料卡加入半调网点装饰：沿底部、在右下角或关闭，
  浓淡可调（`05 外观` › `半调网点`、`浓度`）。

**Fixed · 修复**
- Startup: with a large library of CUE albums, 1.7.1 could make foobar2000 report the Archive's script as not
  responding (#24). The CUE sheets are now read a little at a time, and each folder once. 启动：媒体库中有大量 CUE
  专辑时，1.7.1 可能让 foobar2000 提示档案脚本无响应（#24）。现在 CUE 分轨分批读取，每个文件夹只读一次。
- Archive: CUE sheets saved in a Japanese or Chinese code page (as EAC writes them) are read, so their albums show as
  their tracks too. 档案：以日文或中文编码保存的 CUE（EAC 常见）现在也能读取，这些专辑同样按分轨显示。

## 1.7.1 — 2026-10-13

**Fixed · 修复**
- Lyrics and Signal: after a song at 44.1 or 48 kHz, a high-resolution one (88.2 to 192 kHz) froze the view's animation:
  the lyrics jumped once a second instead of scrolling, and the spectrum and read-outs stood still. 歌词与信号视图：在 44.1 或
  48 kHz 的歌曲之后播放高解析度歌曲（88.2 至 192 kHz）时，视图动画会停住：歌词每秒跳一次而不是平滑滚动，频谱和读数也不再更新。
- Lyrics: a track with no artist tag gets its lyrics online too, found by its title and length. 歌词：没有艺术家标签的曲目
  现在也会在线获取歌词，按标题与时长匹配。
- Archive: an album kept as one image file with a CUE sheet (WAV, FLAC or APE plus .cue) shows as its tracks, with the
  sheet's titles, artist and year, also when foobar2000's media library leaves the .cue files out. 档案：以整轨文件加
  CUE 分轨保存的专辑（WAV、FLAC 或 APE 加 .cue）现在按 CUE 分轨显示，带有其中的标题、艺术家与年份，即使 foobar2000 媒体库没有收录
  .cue 文件。

## 1.7.0 — 2026-10-12

**Added · 新增**
- `BLACKOUT`, a black case skin: black anodised aluminium, black-on-black etching, topographic lines on the spine
  and one white light (#22). 新外壳 BLACKOUT：黑色阳极氧化铝、黑色蚀刻，侧脊上有等高线纹样，一盏白色指示灯（#22）。
- Your own case: the `CUSTOM` card under the case skins in `05 STYLE` takes a base colour and an accent from curated
  matte plastics and a pattern (stripes, blocks or an edge band), and makes the case from them (#9). 自定义外壳：在 `05 外观`
  外壳皮肤中的 CUSTOM 卡片里，从精选的哑光塑料色中选择底色与点缀色，再选花纹（斜纹、色块或边条），即可生成外壳（#9）。
- Your own colour scheme: the `CUSTOM` card in `05 STYLE` lets you pick the page, text and accent colour for light and
  for dark; every other colour follows, and the contrast of text and accent is shown (#21). 自定义配色：在 `05 外观` 的
  CUSTOM 卡片中分别为浅色、深色选择背景、文字与强调色，其余颜色自动推算，并显示文字与强调色的对比度（#21）。
- Wallpaper: a picture of your own behind the views you pick (Archive, Playlists, Lyrics, Signal), in `05 STYLE` ›
  `DISPLAY` › `WALLPAPER`. Shown clear, frosted or as a halftone dot screen, under a light, medium or strong veil of the
  page colour so the text stays readable. 壁纸：在 `05 外观` › `显示` › `壁纸` 中，用你自己的图片作为所选视图（档案、播放列表、
  歌词、信号）的背景；可选清晰、磨砂或半调网点效果，并以低、中、高三档页面色遮罩保证文字清晰。
- `MATCHA`, a colour scheme of creamy white and matcha green: cream pages in light mode, cream type on deep matcha in
  dark. 新配色 MATCHA：奶油白与抹茶绿；浅色模式为奶油白底色，深色模式为深抹茶底配奶油色文字。
- `LIVEWIRE`, a colour scheme of lime signal and steel cyan: lime pages in light mode, lime type on near-black in dark.
  新配色 LIVEWIRE：荧光黄绿与钢青；浅色模式为黄绿底色，深色模式为近黑底配黄绿文字。

## 1.6.1 — 2026-10-12

**Changed · 改进**
- Archive: choose what the case under the mouse shows, in right-click › `Case under the mouse`: an outline (as in 1.6.0),
  its title (the album's, or the song's when every track is shown) or nothing. 档案：可在右键 › `鼠标下的外壳` 中选择鼠标下
  外壳的提示方式：描边（与 1.6.0 相同）、标题（专辑名；逐曲显示时为歌曲名）或不显示。

## 1.6.0 — 2026-10-12

**Added · 新增**
- Open a track's folder: `F` (or click `FILE` on the signal profile card) opens the folder of the playing track, with
  the file selected; in the Archive, `F` or right-click › `Open containing folder` opens the selected album's.
  打开所在文件夹：按 `F`（或点击信号资料卡片上的 `文件`）打开正在播放曲目所在的文件夹并选中该文件；在档案中，按 `F` 或右键 ›
  `打开所在文件夹` 打开选中专辑的文件夹。
- Archive: hold the album index under the shelf and drag along it; the album under the mouse is named as you go and
  releasing selects it. Hovering the index names the album too (#8). 档案：在货架下方的专辑索引上按住拖动，实时显示经过的专辑名，
  松开即选中；鼠标悬停在索引上也会显示专辑名（#8）。

**Changed · 改进**
- The update check also runs while foobar2000 stays open (once a day, as at start), so the `UPDATE` chip appears without
  a restart (#14). 检查更新在 foobar2000 一直开着时也会进行（与启动时一样每天一次），无需重启即可看到 `更新` 标签（#14）。
- Archive: `←` goes to the next shelf, which stands behind on the left, and `→` back to the one in front; the arrows
  around the shelf name match (#16). 档案：`←` 切换到下一个货架（位于后方左侧），`→` 回到前一个；货架名两侧的箭头同样对应（#16）。
- Archive: the case under the mouse is outlined, and a click lands on the case you aim at. A click counts the whole
  case (its face and top edge) where it stands, so the lift under the mouse no longer moves the target (#7). 档案：鼠标下的
  外壳会显示描边，点击总能选中所指的外壳；整个外壳（正面与顶边）都可点击，并按其原位判定，鼠标悬停引起的抬升不再让目标移动（#7）。
- The intro film says `CLICK TO SKIP` (a click ends it; `MENU › Audio Archive` turns it off). 开场动画显示 `点击跳过`
  （点击即可结束；可在 `菜单 › Audio Archive` 中关闭）。
- `RANDOM PICK` stays smooth: the album panel waits until the pick lands. 随机抽取更流畅：右侧专辑信息在抽取落定后才更新。

**Fixed · 修复**
- Lyrics: a line too long for the column wraps onto a second (the current line onto up to three) instead of ending in
  `…` (#15). 歌词：过长的歌词行会换行显示（当前行最多三行），不再以 `…` 截断（#15）。

## 1.5.1 — 2026-10-11

**Fixed · 修复**
- `RANDOM PICK` across many shelves no longer draws two shelves on top of each other, and a shelf leaving towards
  you no longer vanishes on its way out: the shelves move as one row of rows (thanks to @sm-steel for the report).
  随机抽取跨越多个货架时不再出现两排货架叠在一起，朝你移出的货架也不再中途消失：所有货架作为一个整体移动（感谢 @sm-steel 的反馈）。

## 1.5.0 — 2026-10-10

**Added · 新增**
- `HEARTH`, a warm colour scheme of walnut and candlelight in light and dark, made for `REAL STYLE` (and fine with any
  floor). With `REAL STYLE` chosen, the `05 STYLE` view offers it next to the floor. 新增暖色配色 `HEARTH`（胡桃木与烛光，
  浅色与深色），为写实风格而配，也可用于其他地面；选择写实风格时，`05 外观` 视图会在地面旁提示使用。
- Ultrawide screens: when the Archive is more than twice as wide as it is tall, more shelves stand side by side to
  fill it (up to 24), each case at its usual size (thanks to @Xuduxiu, #2). 超宽屏：档案区域宽度超过高度两倍时，更多货架并排填满
  画面（最多 24 排），外壳保持原来的大小（感谢 @Xuduxiu，#2）。

**Changed · 改进**
- `PLAY ALBUM` in the Archive shows its key, `SPACE` (it plays the selected album, or pauses it while it plays).
  档案中的 `播放专辑` 按钮标出了快捷键 `空格`（播放选中的专辑，正在播放时暂停）。
- The titles on the cases' top edges and the floors' shadows cost less to draw, so a screen full of shelves stays
  smooth. 外壳顶边标题与地面阴影的绘制开销更小，满屏货架时依然流畅。

**Fixed · 修复**
- Playlists (`ALBUM` layout): clicking `NO.` puts a sorted playlist back in album order (disc and track). Until now,
  after sorting by title there was no way back. 播放列表（`专辑` 布局）：点击 `序号` 即可恢复专辑顺序（按碟号、音轨号）；此前按标题
  排序后无法恢复。

## 1.4.0 — 2026-10-09

**Added · 新增**
- A floor under the Archive array: `FLOOR › LAB DECK` in the `05 STYLE` view (or `MENU › Audio Archive › Archive
  floor`) stands the shelves on a rendered lab deck, with their shadows on it, in light and dark. `PLAIN` keeps the
  page colour. 档案阵列可选地面：在 `05 外观` 视图中选择 `地面 › 实验甲板`（或 `菜单 › Audio Archive › 档案地面`），货架立在渲染的
  实验甲板上并投下阴影，浅色与深色均可；`纯色` 保持原来的背景色。
- `FLOOR › REAL STYLE`: the Archive as one rendered scene, frosted cases in their rails on a walnut desk in warm
  light, each case shaded by its neighbours. It always uses the FROST case. 新增写实风格（`地面 › 写实风格`）：档案呈现为一个渲染场景，
  磨砂外壳立在胡桃木桌面上的导轨里，暖光照明，每个外壳都带有相邻外壳的阴影；此模式固定使用 FROST 外壳。
- `RANDOM PICK` in the Archive (or `R`): the selection runs through the shelves and slows down on a random album,
  which is lifted out and plays (in the grid it is selected and plays). 档案新增 `随机抽取`（或按 `R`）：选择框在货架间
  跑动，逐渐减速停在一张随机专辑上，将其取出并播放（网格中则选中并播放）。
- Each case's title is printed on a strip along its top edge, so the shelves can be read from above like records in a
  crate (right-click the Archive to turn it off). 每个外壳的顶边贴有标题条，可以像翻唱片箱一样从上方读出货架上的专辑
  （可在档案中右键关闭）。

**Changed · 改进**
- The case skins are lit from the right: in the Archive the cases' tops and spine sides catch the light and the gaps
  between them are no longer in shade, so every case stands out and the covers behind the front one stay visible
  (array and inspection; the profile card is unchanged). 外壳改为从右侧打光：档案中外壳的顶面和书脊侧被照亮，外壳之间的空隙
  不再处于阴影中，每个外壳更立体，前排之后的封面也更清楚（阵列与查看动画；资料卡不变）。

**Fixed · 修复**
- The intro film plays every time foobar2000 starts (it is on by default; `MENU › Audio Archive` turns it off). Until now
  it was usually seen only on the first start after installing: on later starts it began before the window had a size
  and played unseen. 开场动画现在每次启动 foobar2000 都会播放（默认开启，可在 `菜单 › Audio Archive` 中关闭）。此前通常只在
  安装后第一次启动时看得到：之后的启动中，动画在窗口尚无尺寸时就开始播放，因此看不到。
- Lyrics written into the file are read in every common form: plain lyrics (without time stamps) are shown, unsynced,
  and scroll with the wheel; MP3 lyrics (shown by foobar2000 as `UNSYNCED LYRICS`) are found, timed or not. Synced
  lyrics online still take precedence over plain ones. 内嵌歌词的常见写法都能读取：不带时间轴的纯文本歌词会显示（未同步，可用
  滚轮浏览）；MP3 内嵌歌词（foobar2000 显示为 `UNSYNCED LYRICS`）无论是否带时间轴都能读到；在线有同步歌词时仍优先使用同步歌词。
- On smaller windows (such as 1366 × 768) the selected case near the end of a shelf could sit under the Archive's top
  bar, cut off; a shelf now scrolls far enough, and again when the window is resized. 在较小的窗口（如 1366 × 768）中，
  货架末尾附近选中的外壳可能被档案顶栏遮住；现在货架会滚动到位，窗口改变大小时也会重新滚动。
- The update check's jsDelivr fallback (for when GitHub cannot be reached) asks for the latest release rather than
  the main branch, which jsDelivr can serve hours out of date. 检查更新时的 jsDelivr 备用地址改为读取最新发布版本，而不是
  main 分支（jsDelivr 对分支的缓存可能滞后数小时）。

## 1.3.0 — 2026-10-08

**Added · 新增**
- Portable bundle `RhinE-1.3.0-portable.zip`: unzip, double-click `Setup 一键安装.cmd`, done.
  便携懒人包：解压后双击 `Setup 一键安装.cmd` 即可。
- One-click install into your own foobar2000: double-click `install.cmd`. It finds foobar2000, offers to close it, and
  installs Columns UI and JSplitter when they are missing. `uninstall.cmd` works the same way.
  一键安装到你自己的 foobar2000：双击 `install.cmd`。它会自动找到 foobar2000、询问是否关闭它，缺少 Columns UI 或
  JSplitter 时自动安装；卸载同样只需双击 `uninstall.cmd`。
- `DSP` in the bottom bar: pick a DSP preset, open the equalizer or the DSP Manager.
  底栏新增 `DSP`：切换 DSP 预设，打开均衡器或 DSP 管理器。
- `PREFERENCES` in the header opens foobar2000's Preferences. 顶栏新增 `首选项`，直接打开 foobar2000 首选项。
- `VISUALIZATIONS` in the Signal view opens foobar2000's visualizations and those of installed components.
  信号视图新增 `可视化`：打开 foobar2000 自带及已安装组件提供的可视化。
- `+ ADD MUSIC FOLDER` in the empty Archive. 档案为空时显示 `+ 添加音乐文件夹`。
- One-click updates from now on: an `UPDATE` chip in the bottom bar when a new version is out; it downloads only what
  changed (GitHub, else jsDelivr), checks it and restarts foobar2000 with your settings.
  从此可以一键更新：有新版本时底栏显示 `更新` 标签，只下载有变化的文件（GitHub，失败时 jsDelivr），校验后重启 foobar2000，设置保留。

**Changed · 改进**
- Installation guides are now separate and short: `INSTALL.md` / `安装指南.md`. Everything else is in `README.md` /
  `其他信息.md`. 安装说明独立成篇：`INSTALL.md` / `安装指南.md`；其余内容在 `README.md` / `其他信息.md`。

**Fixed · 修复**
- Light / dark now also switches in translated (e.g. Chinese) builds of foobar2000; if it still cannot, a message says
  where to switch it. 浅色 / 深色切换在汉化版 foobar2000 中也能生效；仍无法切换时会提示在哪里设置。
- Translated lyrics: many more lines get their translation. NetEase often splits, joins or words lines differently from
  LRCLIB; lines are now matched by how alike they are, in order (Believer: 44 of 45 lines instead of 37).
  歌词翻译：更多歌词行能显示译文。网易云的歌词常与 LRCLIB 分行或用词不同，现在按相似度依次匹配（Believer：45 行中
  44 行有译文，原来是 37 行）。

## 1.2.0 — 2026-10-08

**Added · 新增**
- Interface language: English, 简体中文, 日本語 (`MENU › Audio Archive › Language`; follows Windows by default).
  界面语言：英文、简体中文、日文（跟随 Windows 显示语言，可在菜单中切换）。
- Translated lyrics: Chinese community translations from NetEase Cloud Music (on by default for Chinese Windows), and
  optional machine translation (MyMemory, Baidu Translate, DeepL). NetEase also fills in lyrics LRCLIB does not have.
  歌词翻译：网易云音乐网友翻译（中文 Windows 默认开启）；可选机器翻译（MyMemory、百度翻译、DeepL）；LRCLIB 没有的歌词也会从网易云获取。
- Lyrics view: scroll with the mouse wheel to read ahead or back, click a line to play from it.
  歌词视图：滚轮前后翻看歌词，点击某一行即可从该处播放。
- `安装指南与其他信息.md`: the Chinese guide, in the download. 中文安装指南随发布包提供。

**Changed · 改进**
- Updating keeps your settings (skin, scheme, light / dark, sizes, Archive options, language).
  更新主题时保留你的设置（外壳、配色、浅色 / 深色、大小、档案选项、语言）。
- JSplitter 4.3.x works (3.9.4 still fine). The installer stops with a clear message on 32-bit foobar2000.
  支持 JSplitter 4.3.x（3.9.4 仍可用）；在 32 位 foobar2000 上安装会给出明确提示。
- Smaller download: about 210 MB instead of 320 MB. 下载更小：约 210 MB（原 320 MB）。

**Fixed · 修复**
- The profile card no longer cuts its last line in half on short windows (1366 × 768).
  在较矮的窗口（1366 × 768）上，资料卡最后一行不再被截断。

## 1.1.0 — 2026-10-07

**Added · 新增**
- Inspect the playing album from the bottom bar's cover or the *Signal profile* card.
  点击底栏封面或*信号资料*卡片即可查看正在播放的专辑。
- Text size (90 – 150 %), Archive array scale (80 – 130 %), inspection size (100 – 150 %).
  文字大小、档案阵列缩放、查看尺寸可调。
- Lyrics view: a live spectrum panel and balanced columns. 歌词视图：实时频谱面板，左右栏更均衡。

**Fixed · 修复**
- Layout at large text sizes and on 4K screens. 大字号和 4K 屏幕下的排版问题。
- A non-square cover no longer changes shape while inspecting it. 非正方形封面在查看时不再变形。
- A long format badge no longer covers the album number. 过长的格式标签不再遮住专辑编号。

## 1.0.0 — 2026-10-06

First release: Archive, Playlists, Lyrics, Signal and Style views, ten case skins, five colour schemes in light and
dark, the intro film, synced lyrics with LRCLIB.
首个版本：档案、播放列表、歌词、信号、外观五个视图，十种外壳，五套配色（浅色与深色），开场动画，同步歌词与 LRCLIB 在线获取。
