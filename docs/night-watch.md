# 一封寄自海边的信

从首页往下读，纸船会在三处出现。它从日食和潮水之间出发，经过天亮前的海面，最后停在落款旁。点顶部「目录」可以从中间读起。在点滴、相册、纪念日和它们的详情页，也可以按页尾的邮票读下一章。

每处都有自己的地址，例如 `/?chapter=yours`。在已打开的页面中返回，会尽量回到刚才读到的地方。重新载入后按地址打开。

| 章节 | 地址参数 | 可以做什么 |
| --- | --- | --- |
| 00 日食 | `cover` | 拆来信，听海，切换相识和相恋的天数 |
| 01 潮汐 | `tide` | 看鲸游过标题，向下读手记 |
| 最近几页 | `recent` | 点附言下的底片，打开有照片的手记或相册 |
| 02 相册 | `prints` | 摊开相纸，去冲印室，点邮戳看那天发生的事 |
| 03 纪念日 | `almanac` | 看月亮下的倒计时，翻到初识或相恋那一天 |
| 04 夜航 | `watch` | 点亮灯塔，捞一张照片 |
| 05 双人舞 | `duet` | 触摸牵起的手，留一张票根 |
| 06 浮光 | `blue` | 轻点水面放出水母 |
| 07 落款 | `yours` | 在纸船旁写信，或者回到封面 |

封面、鲸和最近几页先就绪。第一次向下读时再取后续章节与相册封面，通过地址或目录直达会同时准备所需的页面。系统开启「减少动态效果」时可以直接看静帧。

## 从夜航到浮光

- **夜航**　点灯塔或「捞一张照片」。一张照片会从海上浮出来。轻点它可以放大、横滑、翻面。收起时，海上会留下最后看的那一张。左下角能回到它所在的相册。
- **双人舞**　轻触两人牵起的手，一条细线会绕出一颗心。点「印一张票根」把那天的夕阳带走。
- **浮光**　轻点水面，指尖会游出一只小水母。换一个位置再试试。往上翻、打开弹窗或切到后台时会暂停绘制。开启系统的「减少动态效果」后，仍可以点出水母。

## 翻到这一天

- 相册下方的邮戳来自展示的相册中最近的入册日。无照片时，邮戳回到初识。手记、纪念日详情、月历及相纸背面的日期也能翻到当天。
- 左右箭头逐日翻页，点日期可以直接选一天。当天的纪念日、手记和照片各自排列，内容较多时点「继续读这一天」。打开照片后，可以翻面、放映或夹进信里，收起预览仍在当天。
- 相册按站点时区的**入册日期**归档。历史照片可能在很久以后才上传。手记按记录日期，重复纪念日按当年的实际日期，包括农历换算。
- `GET /api/day?date=2026-12-23&page=1` 只读，日期用公历。每类每页至多 12 项。手记只包含当前读者已能阅读的已发布内容，主人在这里也看不到草稿。响应标记为 `private, no-store`。

## 写一封信

点来信里的「写回信」、落款里的「写一封回信」或日期页底部的「写封信」。五种信纸沿用日食、潮汐、夜航、双人舞和浮光。可以「借一句」再改，也可以直接写。称呼和落款可留白。

1. 想随信附上照片时，在站内照片预览中点「翻面」再点「夹进信里」。照片加载完成并且有日期时可用。它沿用那天的日期，保留整张照片，用画面里的颜色衬底。
2. 换到海景信纸会拿掉照片。选回「相片」就能重新夹入。切换时保留文字。点「预览信纸」检查排版，再点「接着写」修改或「保存」下载。
3. 正文最多 220 个字符，排版后不超过 18 行。JPG 宽 1440 像素，海景短笺高 2024 像素。文字较多或夹入竖图时，信纸向下延长。

信纸**只在本机生成**，没有站内投递和云端草稿。临时收起信纸再从原处打开可以继续写。离开入口、关闭照片、切换日期或刷新前请先保存。分享前请确认日期、文字和相片都适合交给对方。封面「寄一颗心」仍是独立的操作。

## 换一天印票

在双人舞、浮光或月亮下打开票根。也可以从纪念日详情、月历和能阅读的手记进入。农历月历会用对应的公历日期印票。四款票面都可保存为 1080 × 1650 的 JPG。

点「换一天」，选初识、相恋、今天或自己指定的日期。也可以直接填相恋天数，或用 100、365、520、1000、1314 快捷键。相恋当天算第 1 天。更早的日子会印上「序章 PRELUDE」。

## 扫码重温

两部手机在一起时，点「扫码」或右下角的二维码，另一部手机对着[放大码](../screenshots/coast/ticket-zoom.jpg)扫。再点一下回到票面。只有一部手机时，先点「保存票根」，再从扫一扫的相册入口选取原图。整屏截图里的小码有些应用会漏识别。旧版票根底部的竖条是装饰，需重新印制才有码。

进入站点后，票根会回到当初选定的日期和款式。点「看双人舞」「去看鲸」「去灯塔」或「去看水母」可以回到首页对应的场景。在放大视图点「保存票根」仍会下载整张票。

二维码在浏览器里生成，只含当前站点地址、日期和款式。启用入口口令时，新设备通过门禁后才会显示票根。票面上直接印有两人的名字和相恋日期，分享整张图片前请留意。

链接为 `/t/YYYYMMDD/d`、`/t/YYYYMMDD/t`、`/t/YYYYMMDD/n` 和 `/t/YYYYMMDD/b`，末位分别代表双人舞、潮汐、夜航和浮光。保存前请用另一部手机也能访问的域名打开站点。换域名时应保留旧链接的跳转。站点不另存票根副本，重新打开时使用当前的名字、相恋起始日和插画。要保留当时的画面，请留好 JPG 原图。

## 冲印室

从首页 STILL、相册页或相册内打开「冲印室」。想用眼前这张照片时，点大图右上角的「更多」，也可以翻到背面点「冲印」。

1. 选版式，在「选片」中选相册照片、六幅手绘或「从手机选」。三连拍可以一次选三张，也可以先点一格，再单独替换。
2. 拖动照片，双指放大缩小。在「构图」中旋转、还原或换用原色、暖调和黑白。
3. 「题字」可以改日期和文字。点「署名」切换到「匿名」或「无字」。匿名会去掉署名，分享前仍请检查画面和题字。
4. 点「出片」后下载 JPG，或长按成片保存。手机选片只在当前浏览器处理，关闭后不会保存编辑进度，也不会改动原件。

| 版式 | 输出像素 | 试一试 |
| --- | --- | --- |
| 明信片 | 1350 × 1710 | 写一句寄给对方的话 |
| 唱片 | 1600 × 1600 | 选一张合照做方形封面 |
| 三连拍 | 1180 × 2580 | 把同一天的早、中、晚放在一起 |
| 锁屏 | 1290 × 2796 | 上方留给时钟，切到无字可铺满照片 |
| 双人屏 | 左右各 1290 × 2796 | 选手绘里的沙滩牵手图，分别题字、对调署名，保存左右两张 |

两部手机设壁纸时尽量保持同样的缩放和上下位置。不同屏幕比例或系统的自动放大会影响接缝。若浏览器无法读取 HEIC 等格式，可换 JPEG 或 PNG。外站图片需允许跨域读取，无法出片时可以从手机选择本地原图。

## 分享成片

在支持文件分享的浏览器里，点「分享」或带向上箭头的方框，再从系统面板选应用和接收人。信纸、票根、冲印成片和年度邮册交给系统的 JPG 都与「保存」得到的文件相同。分享应用可能会压图，有原图选项时建议勾选。

[双人屏成片](../screenshots/coast/studio-pair.jpg)可以点「分享两张」。只想给对方其中一张时，先点「保存左图」或「保存右图」。设备或内置浏览器无法分享文件时，保留原来的下载与长按保存方式。站点不会在后台自动发送。

## 月份邮册

在「点滴」搜标题、摘要、正文、地点或心情。点搜索框旁的筛选图标，可以只看有封面的手记、切换时间顺序或翻开「月份邮册」。随机翻页会在当前筛选内抽一篇已发布且能读的手记。读完返回时，页面会重新检查哪些手记还可以看。

邮册沿用关键词和「只看有图」条件，按站点时区统计。每月用最新一张符合条件的封面作邮票，没有手记的月份留白。点一枚邮票读那个月的手记。点「印成一页」在本机生成 1500 × 2220 的 JPG。年册会展示封面和篇数，搜索词、姓名和正文不会另行印上去。想收齐一年的可读记录，先「清空筛选」。

检索和邮册共用 `POST /api/moments/find`，关键词放在请求体中，响应标记为 `private, no-store`。访客的结果不含草稿和未解锁的手记。主人看到的邮册可能包含草稿，分享前请检查封面。

## 在指尖转动相纸

点开照片后，按住约四分之一秒再慢慢拖动。高光和倾角会跟着手指走，松开后相纸回正。直接横滑会换照片。轻点照片可隐藏控件，双指缩放后可以左右平移。点照片外的空白、点左上角「收起」，或在未放大时上下滑，可回到原处。

- 光面有一道窄亮纹，珠光会散出几种颜色，哑光用来看照片原本的光线。
- 点相纸旁的材质名称或按 `G` 轮换。选择保存在当前浏览器。它不会写进照片文件。
- 点「翻面」看题注。在相册中，主人可以修改文字。题注会向能浏览相册的访客展示。
- 点播放开始放映，点底片格可跳到任意一张。右上角能改速度，另有放大、隐藏控件和下载等操作。键盘操作见[相纸说明](tides.md)。

## 照片漫游

在「点滴」点「照片漫游」。向左右滑动胶片，点照片放大，点标题打开当天的手记。点「放映」从当前位置开始。点「进入 3D」可用上下滑动沿星轨浏览。点远处相纸让它靠近，再点居中的照片看大图。「回到胶片」会带回当前这张。

从漫游打开手记后，点「回到照片漫游」或用浏览器返回，会回到刚才的照片和视图。这个位置只在当前标签页内暂存，刷新后从头开始。如果照片已移除或不再可见，就从当前能看到的第一张开始。

`/api/replay` 先筛选当前读者可看的点滴，再取最近 24 张有效封面，按时间从早到晚播放。访客看不到草稿，带密码的点滴要先解锁。响应禁止共享缓存。夜航从相册里随机取最多 12 张，不读取点滴正文。

手机默认使用原生横滑。漫游先取当前和相邻缩略图，稍停才尝试更清楚的预览。省流量模式和浏览器报告为 2G 的连接会跳过这一步。3D 视图只在点击后加载，照片保留原比例。系统开启「减少动态效果」时保留平面翻页和看大图。

## 替换素材时

**部署时直接发布仓库即可，无需向数据库导入插画。** 私人照片请从站内上传，以下文件夹都位于公开的静态目录。

| 用途 | 放置位置与更新方式 |
| --- | --- |
| 六幅手记插画 | [journal](../src/OurStory.Web/wwwroot/assets/journal/) 保留每幅的 `.webp` 和 `-thumb.webp` 两份。尺寸分别为 1440 × 1080 和 600 × 450。 |
| 内置相册 | [gallery-samples](../src/OurStory.Web/wwwroot/gallery-samples/) 使用原来的图号。人物插画为 01、03、04、09、10、12。缩略图长边为 640 像素。其余六张风景沿用旧图。 |
| 双人舞和夜航 | [tides](../frontend/src/assets/tides/) 中的 `dance` 需保留透明背景。人物脚底和牵手处是倒影和描线的对齐点。更新原图与手机小图后重新构建。 |
| 浮光和目录 | [medusa.mjs](../frontend/artwork/medusa.mjs) 绘制水母，触须随水流实时绘制。[atlas.mjs](../frontend/artwork/atlas.mjs) 使用内置插画制作目录缩略图。两者的成品已随仓库提交。 |
| 封面 | [coast](../frontend/public/coast/) 中的 `eclipse`、`summer`、`night` 都有横竖两版，每版各有 AVIF 和 WebP。更新时让入口、首页预加载、切换主题和样式引用同一个版本。 |

早期示例里的白心 JPEG 文件名各不相同。[JournalArtwork](../src/OurStory.Web/Infrastructure/JournalArtwork.cs) 用长度与 SHA-256 两项比对六份已知样本。在手记、纪念日和文章内显示对应插画，原附件和正文均保留。未匹配的照片不会按名字、日期或题注猜测替换。空封面用装饰画补位，不增加相册照片数，也不编造日记或纪念日。

以后若再换图，调整 [SpaGalleryEndpoints](../src/OurStory.Web/Api/SpaGalleryEndpoints.cs) 的图片版本并同步测试。替换封面就更新 [首页](../frontend/index.html)、[入口](../src/OurStory.Web/Pages/Shared/_AuthLayout.cshtml)、[海岸样式](../frontend/public/coast/shore.css) 和[主题切换脚本](../frontend/public/coast/motion.js)。提交时包含前端源文件和构建输出。

## 复用插画提示词

下面是按这组图整理的英文提示词。保留构图时将原场景作为第一张参考，人物画法以[双人舞](../frontend/src/assets/tides/dance.webp)为第二张参考。只需要重绘局部时，记得指定人物位置和比例。静物可直接使用画材段和相应场景段。

### 人物和纸张

```text
Draw two ordinary young adults from life in a contemporary illustrated travel diary. Warm faces, dark windblown hair, simple noses and a small, slightly awkward shared gesture. A few searching, broken graphite contours with varying pressure. Scuffed colored pencils, dry wax crayon and matte gouache on uncoated paper. Let small gaps in the fill show the tooth of the paper. Use deep ultramarine, a note of vermilion, warm ivory and ink navy. Keep shadows flat. No glossy hair, oversized eyes, airbrushing, photographic people, digital glow, lettering, card border or watermark.
```

### 六张手记扉页

横向 4∶3 满版。焦点尽量落在中间一半的画面里，适合竖向封面裁切。

#### 快门响之前 · first

```text
The two lovers taking their very first, slightly crooked seaside self-portrait. a candid close-up of their two heads leaning together, one blowing a lock of hair off the other one's nose. Clean graphic sky and sea of deep saturated turquoise and ultramarine, cream beach parasol stripes disappearing off the left edge, two tiny gull marks, one white sail, a band of beach at the far edge. The man in a crumpled warm ivory shirt is trying to look serious while the woman in a vermilion summer dress beside him has just broken into loud laughter, eyes closed and shoulders raised. Crops at mid chest. The woman has windblown long dark hair. Intimate funny human moment. Keep both simple, lively faces very close together in the center of the image, with a little sky above their heads. Do not show their hands or a camera.
```

#### 靠窗的座位 · rail

```text
Late summer on a slow train. a bright lapis blue bay viewed through the broad rounded corners of a vintage teal railway carriage window, ferry passing in the middle distance, two white seabirds, soft green headland and little red tile roofs. A squat vermilion metal thermos and two small tangerines, one half peeled, are in the center foreground on a sun-warmed cream window ledge. Reflections sketched onto the glass, long dark olive and turquoise hills receding on the island. A red-and-white railway crossing sign at the right edge, a couple of sweeping telephone cables cutting diagonally across the top. No people or characters, no legible text. Boldest summer blue against deep green. Spontaneous and light.
```

#### 晚饭 · supper

```text
Slightly elevated, close observational view of a small kitchen table set for two on the last night of summer. Two everyday bowls of steaming Chinese tomato and egg noodles in mismatched cream and cobalt-blue striped bowls, a pair of chopsticks over each bowl. One solitary tomato aside. One spotted white enamel mug with a single loose daisy stalk. Cropped hints of two old turquoise chairs, red window sill, a soft diagonal slash of yellow late-afternoon sun on a light wooden tabletop, an ordinary evening in a familiar home. Intimate and delicious. Keep it uncluttered, stylized and graphic. NO people, no faces or hands. No writing.
```

#### 两支蜡烛 · cake

```text
A tiny, lovingly lopsided layer cake for two on a small blue and white ceramic plate, two very slender red striped lit candles of slightly mismatched heights, three strawberries, an uneven sweep of vanilla cream. It sits on a spare cobalt and bone gingham cloth on a deep-blue balcony overlooking the soft inky sea at night. One vivid red terrace railing, a small out-of-focus harbor with lighted windows, a cobalt night with a pale moon the size of a thumbnail. Two old silver dessert forks placed already for the lovers, one on each side of the plate. A crumb or two. Warm small pale yellow flames. NO people, no faces, no hands, no text. Very particular, stylish still life. The table comes in at an oblique angle from the lower third of the image. A quiet feeling of anticipation.
```

#### 潮水来过 · walk

```text
Seen from above and behind, the same two adult lovers as in the reference clasping hands, walking very close together along the edge of the sea. Small delicate silhouettes in the middle of the page. A rolled-up white shirt, dark trousers and a red dress with billowing hem. Their two long joined indigo shadows lead across peach-colored sand. A scalloped edge of white surf and a wave of deeply saturated Mediterranean turquoise wind around them in a strong diagonal. A few unsteady tracks of little footprints at the bottom edge. A cropped rock with a little orange crab on it in the lower left. Emphasize lovely shapes and negative space.
```

#### 寻常日子 · ordinary

```text
A lived-in little apartment on a bright late morning, seen from inside. an open casement window with two simple linen curtains drifting to the right, sun on a faded indigo wooden floor. A patched black-and-white tuxedo cat immediately to the left of a small terracotta pot of oversized red geraniums on the sunny central window sill, looking out to an expanse of bright blue sea, yellow buildings with deep red roofs. A glimpse of two white shirts hanging on a line. Two tiny hand-drawn birds, a few dry pencil tracks. Ordinary, luminous. No people. Composed like a lovingly observed graphic print.
```

### 相册里的六个瞬间

将下面的场景段与上面的画材段一起使用。原图的时间、光线和人物位置要保留。

#### 01 · 山间日落

```text
Landscape 3:2 ratio. Two tiny hand-drawn hikers atop the sloping ridge in a deep mountain valley, bathed in the sun’s last rays. Young couple in hiking backpacks, the taller one in a cream sweater helping the young woman in a red jacket. Distant, small. Keep the sweeping golden grass, deep violet-blue hazy hills and pink sky and the circle of sunset peeking out from behind the mountain. Intense painterly atmosphere and distance.
```

#### 03 · 回家的路口

```text
Landscape aspect ratio 3:2. A Japanese shopping street descending to the sea at blue hour. Preserve the crosswalk, pink sunset sky, poles and tangle of telephone wires, warm amber storefronts, foreground and little red lights. Our tiny couple at the bottom of the hill, fingers intertwined walking away down the street, the young woman with long black hair wearing a coral-red sundress, the young man an ivory short sleeve shirt and charcoal trousers. They are clearly drawn in loose pencil strokes, distant small, delicate and lyrical. No other human figures.
```

#### 04 · 十月银杏

```text
Portrait aspect ratio 2:3. A quiet, overhead aerial view of an avenue thick with golden ginkgo leaves. Keep every ounce of the interplay of intense golden yellow leaves and graphic long deep shadows, framed through leaves. One dark-haired young man with a long blue jacket riding an old-fashioned bicycle with one brown basket. A vivid red scarf fluttering behind. He and his bicycle very small, accurately drawn. No one else.
```

#### 09 · 四月樱花

```text
Portrait aspect ratio 2:3. The two small characters in the white rowboat are an adult animated couple surrounded by pale blush cherry blossoms, the girl with very long flowing dark hair and a coral cardigan, the young man with a loose ivory shirt. One pair of oars, held by the young man facing the young woman. Keep their little white rowboat and lovely rings in the muted jade water, petals floating away, spring branches looming overhead. Precise soft shading in the boat. Tender, candid moment.
```

#### 10 · 十二月落雪

```text
Portrait 4:5 ratio. One solitary tiny hand-drawn figure in a hooded vermilion red winter parka and dark boots quietly standing under a lone windblown snow-covered pine tree on the edge of a snowy ridge. Young woman, seen from the back. Keep her very small to stress the scale of the pink-tinged alpine mountains and swirling mists far behind. Gently falling snow in the foreground. Quiet pale warm and cool pastels. No other people.
```

#### 12 · 薰衣草田

```text
Landscape aspect ratio 3:2. Our heroine, a tiny hand-drawn young adult woman in an airy ivory cotton summer dress with very dark hair worn loose, a slim red ribbon in her hair, at the top of a lavender hill at sunset, facing away. Keep the deep-violet out-of-focus foreground, individual lavender petals caught in the light on the left, peach sun and rolling hills in the distance. Tiny character in the right third of the composition. Ethereal, nostalgic and luminous.
```

### 人物与封面

#### 双人舞 · 红裙转圈

```text
Refine the transparent full-body drawing of two young adults dancing barefoot on the shore. Keep the couple's faces and playful expression. She turns toward him, laughing with her eyes closed. The breeze lifts her long dark hair, the tie and the hem of her vermilion cotton dress to the left. Her free hand lightly gathers her skirt. She pivots on one planted foot and flicks the other back to the left, knee softly bent. He wears a loose ivory short-sleeved shirt and rolled indigo trousers. He watches her with a small smile, one heel lifted. His left hand cups her right in a relaxed arch, wrists flowing into the gesture. Light graphite contours, loose watercolor, a peach and violet wash in the shirt and broken pencil marks along the hem. Keep a clear opening for the sunset between them. Square canvas, raised hands at 46.5% from the left and 4.2% from the top, soles near 98% height. Keep every fingertip and toe inside the frame. Opaque characters with real transparency around them and between the limbs. No scenery, ground, shadows, reflections, halo, text, symbols or white border.
```

#### 日食 · 竖屏

```text
MAKE A VERY LOCALIZED EDIT OF THE FIRST IMAGE. Use that exact composition, tall 911:1727 vertical frame edge-to-edge, same aspect ratio as the first image. Preserve its beautiful landscape and framing. ONLY redraw its two small people and any immediate shadows/reflections. The second picture is purely a style guide for the personality and handmade linework of the tiny people, NOT a reference for poses, clothes, subject size, color or setting. This is not a picture of dancers. A dark charcoal sky and the huge black eclipsed sun with fine fiery rim must be absolutely untouched. The disk stays a perfect circle at x50%, y38.4%, diameter 69% of image width. Do not lighten the dark interior. The snowy mountains, ocean, sunset reflections and foreground stay precisely in their places. The two very small characters belong at exactly the same spot, on the central vertical axis, with bare feet at y75% and height 9% of the image height. Woman in a scarlet dress to the LEFT with windblown hair, man in a bone-white shirt and navy trousers beside her on the right. They stand looking away towards the eclipse, hands gently meeting, a tiny cherished detail. Keep their vertical reflections. Their outlines are playful and economical, like little cut-out crayon drawings, instead of rendered human figures. The new little couple should feel like a real illustrator drew them in the margins of an everyday travel diary. Whimsical contemporary illustrated book figures with uneven graphite pencil strokes, simple silhouettes, a few deliberate color marks and limited muted flat shadow. Let them harmonize with their surroundings. No smooth anime finish, no hair highlights, no 3d sculpted shading, no glossy AI figure, no photorealistic people. Both faces turned AWAY. Never add a couple anywhere else in the picture. No lettering, marks, numbers, frames, signatures or labels. Exactly tall 911:1727 vertical.
```

#### 海边 · 夏日

```text
MAKE A VERY LOCALIZED EDIT OF THE FIRST IMAGE. Use that exact composition, 9:16 tall vertical frame edge-to-edge, same aspect ratio as the first image. Preserve its beautiful landscape and framing. ONLY redraw its two small people and any immediate shadows/reflections. The second picture is purely a style guide for the personality and handmade linework of the tiny people, NOT a reference for poses, clothes, subject size, color or setting. This is not a picture of dancers. Keep every feature of the first landscape. Preserve the exact bright, brilliant ultramarine midday sky, gulls, diagonally billowing cumulus clouds, sparkling sea and sloping flowery grass with red poppies. Keep the couple seated at the lower right, in the exact original place and size, at x63% and y76%. Keep the large quiet sky at the top left free of detail. The woman with long black hair on the left in a simple long white summer dress leans her head on the man’s shoulder, a tiny soft red ribbon flies behind her hair. The man to the right wears a pale rolled shirt, dark short hair and navy pants. Show only their backs, a casual and slightly awkward slouch. A few scratchy strokes of dark graphite contour, broken edges with small gaps. simple opaque gouache shapes with a rugged colored pencil fill. Put all the love into two relaxed characters, not heaps of folds and shiny hairs. The new little couple should feel like a real illustrator drew them in the margins of an everyday travel diary. Whimsical contemporary illustrated book figures with uneven graphite pencil strokes, simple silhouettes, a few deliberate color marks and limited muted flat shadow. Let them harmonize with their surroundings. No smooth anime finish, no hair highlights, no 3d sculpted shading, no glossy AI figure, no photorealistic people. Both faces turned AWAY. Never add a couple anywhere else in the picture. No lettering, marks, numbers, frames, signatures or labels. Exactly 9:16 tall vertical.
```

#### 海边 · 夜色

```text
MAKE A VERY LOCALIZED EDIT OF THE FIRST IMAGE. Use that exact composition, 9:16 tall vertical frame edge-to-edge, same aspect ratio as the first image. Preserve its beautiful landscape and framing. ONLY redraw its two small people and any immediate shadows/reflections. The second picture is purely a style guide for the personality and handmade linework of the tiny people, NOT a reference for poses, clothes, subject size, color or setting. This is not a picture of dancers. Keep every feature of the first landscape. Preserve the exact navy moonlit scene, the cloud shapes, single crescent moon, lights and their reflections. NO SUN and no bright daytime colors. The people should be dark with subtle blue moonlight on the fabric. Keep the couple seated at the lower right, in the exact original place and size, at x63% and y76%. Keep the large quiet sky at the top left free of detail. The woman with long black hair on the left in a simple long white summer dress leans her head on the man’s shoulder, a tiny soft red ribbon flies behind her hair. The man to the right wears a pale rolled shirt, dark short hair and navy pants. Show only their backs, a casual and slightly awkward slouch. A few scratchy strokes of dark graphite contour, broken edges with small gaps. simple opaque gouache shapes with a rugged colored pencil fill. Put all the love into two relaxed characters, not heaps of folds and shiny hairs. The new little couple should feel like a real illustrator drew them in the margins of an everyday travel diary. Whimsical contemporary illustrated book figures with uneven graphite pencil strokes, simple silhouettes, a few deliberate color marks and limited muted flat shadow. Let them harmonize with their surroundings. No smooth anime finish, no hair highlights, no 3d sculpted shading, no glossy AI figure, no photorealistic people. Both faces turned AWAY. Never add a couple anywhere else in the picture. No lettering, marks, numbers, frames, signatures or labels. Exactly 9:16 tall vertical.
```

横图用原来的宽幅构图，日食为 2∶1，圆心在宽度的 50% 和高度的 35.5%，直径约为画幅宽度的 24%。夏日和夜色为 8∶5，人物在右下，左上留出标题空间。

### 其他图层

#### 湿沙与晨光

```text
A single full-bleed, stunning cinematic photograph of a completely EMPTY beach of dark, wet, mirror-like sand at apricot dawn, landscape 3:2. A surreal tranquil atmospheric scene on an Atlantic black beach, taken at waist level on 70mm analog film. It's a backdrop for people who will be added separately, so subjects are forbidden. Composition critical. the clean, perfectly level distant sea horizon occupies a very narrow band at around 59 percent of the photograph HEIGHT. Above it a vast luminous peach, honey beige and apricot pink early morning sky. Vaporous, dramatic, coral colored clouds catch first morning light at the far left and right of the frame. Central sky soft and empty, light creamy beige blending to deep yellow warm glow at the horizon, like an exquisite, nostalgic 1980s European summer movie. In the very far distance near the edges, soft bluish-grey faded headlands barely break the horizon, some tiny quiet breakers in the distance. The bottom 37% of frame is a huge expanse of unbroken perfectly flat wet dark sand reflecting warm amber tangerine sunlight in the center and the sky and clouds all the way down to the bottom. A fine film of shallow still water on the beach with subtle horizontal ripples only, a glassy mirror surface. Poetic, tactile, dreamlike natural light with very subtle grain. Very restrained, tonal. A vertical crop of the central third should still be beautiful. NO sun disc, no objects in the sky, no stars, NO people or silhouettes, no birds, no footsteps or markings, no plants or beach debris, no boats, no structures, no letters, no text, no frame, no watermarks. Real cinematography, no illustration, no fantasy. Just sea, sky and reflections.
```

#### 灯塔与海岸

```text
Create a single extraordinary cinematic fine art photograph, horizontal wide landscape 3:2 full bleed, for a photographic art book about two lovers on the northern ocean. A lone off-white slightly tapering stone lighthouse with a dark iron lantern room and tiny brilliant WARM amber light stands tall on a jagged island of ancient black basalt rocks amid a wild open sea at the very end of blue hour. ONE atmospheric and photorealistic scene with an unforgettable graphic silhouette. Composition critical. place the lighthouse shaft at about 61% of the frame width, the lamp at about 37% of the frame height and the rocky base about 62% down. Tower and cliff together fill about 33% height. Behind on the distant horizon at 58% height, a razor-thin sliver of persimmon-orange sunset fading into deep indigo clouds. Sea in lower 40%. the camera is low over a dark Pacific wave. Rolling inky midnight-blue swells are caught by the wind, spectacular teal blue-white sea spray crashes against black rocks. Single broken narrow trail of orange light ripples from the island toward the viewer. Textural sharp water detail in the foreground, subtle natural film grain. Sky above is overwhelmingly dark midnight blue-black with a few very sparse pinpoint stars, thin wisps of cloud near horizon and vast empty negative space at the left and top. The image should feel vast, intimate, quiet and real, 70mm film cinematography with deep blacks, naturalistic grading of dark marine blue, touches of patinated cyan, warm amber zinc and cream. The lamp emits ONLY a small point of radiant warm light with a hint of bloom. No light beam, absolutely no visible beam, I will animate it later. No moon, no sun disc, no aurora, no text or lettering, no people, no boats, no logos or UI, no frame. Central third must work on its own as a tall mobile crop.
```

#### 燕鸥

```text
One beautiful real Arctic tern in flight, high-end natural history photography, isolated cleanly with TRANSPARENT background, horizontal landscape 3:2 composition. A single whole graceful pale sea bird soaring and gliding towards the left of the picture in three quarter side view slightly from below, its long pointed slender wings elegantly extended in a broad arc, one folds up, the distant one extends left towards camera and slightly down. Black cap, short coral red beak pointing LEFT, small black eye, slim pearl-white chest, icy blue-gray shadows on the wings, black-tipped primary feathers lit translucent ivory from above, two long exquisite white tail feathers trailing to the right. Breezy and alive. Soft pale gold-orange rim light from the top left on feathers. Dark contrast shadows on the underside with individual delicate textures visible, like an astonishing 70mm motion picture still of the ocean air. Full bird fills frame, both tips of the wings inside the frame and tips of the tail in frame with a bit of margin all around. Only one bird. Authentic anatomically accurate wildlife. NO environment, no shadow behind it, no other items, no lettering, no graphic frame, no ocean, no sky. Real alpha transparent PNG cutout, not illustration.
```

#### 土星

```text
One achingly beautiful photorealistic ringed Saturn, seen by the Cassini spacecraft against pure uniform BLACK space. Single photorealistic planet, bold oblique composition 3:2 landscape, a very pronounced 24-degree tilt, with the far LEFT side of rings LOW and the far RIGHT side HIGH. Entire set of ring tips inside frame, from 3% of width to 97% of width. Sphere is centered, fill as much frame as possible. The planet is an exquisite shade of pale dusty peach, copper, pale warm gold and chalk pearl, with delicate darker bands, swirling cloud storms and dramatic shadow from the rings on its main body. Golden warm highlights from upper left and subtle blueish rim on right side. Sculptural realism and immense depth. Rings very delicate but glowing warm silvery ivory on black. Needle fine subdivisions of the broad rings clearly defined, elliptical, gorgeous, a dramatic crescent of shadow on the lower right. True space photograph with elegant color processing. Surrounding space must be absolutely pitch-black (#000000). No lens flare, no bloom, no stars, no scenery, no other moons, no logos or text, no frame. Strictly isolated ringed Saturn on black.
```
