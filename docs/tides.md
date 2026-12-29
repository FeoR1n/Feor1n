# 潮汐篇章与相纸

夜航、双人舞、手绘人物和反光相纸见[新版使用说明](night-watch.md)。

日食沉入海面，鲸从标题里游过。手记翻到相册，三张相纸向两边摊开。读到纪念日，月亮升起来。

## 在站点里体验

- 打开首页，向下滑动或点「往下读」。海面、粗体字、鲸、斜体字与微粒分别随滚动推进。向上滑时它们沿原路返回。系统开启「减少动态效果」时，标题和照片保持静止。
- 「最近几页」读取已发布的手记。「相册」显示排序最靠前的三本，点相纸或其下方的标题都能打开。未建相册时，空白底片通往相册页。「纪念日」按站点日期计算天数。
- 在照片墙点开一张照片。背景取自这张照片的颜色，放映时会随着新照片渐变。点照片进入全屏，再点一次显示控制栏。双击或双指缩放查看细节，放大后可拖动画面。
- 横滑、点上一张或下一张、拖动进度条、打开底片格都能换图。点播放开始自动放映，在右上角「更多操作」可选每张 3、5 或 8 秒。切到后台时暂停。
- 轻点相纸外的空白、点左上角「收起」或在未放大时上下滑动都能退出。打开底片或设置时，点面板外部先收起面板。
- 键盘可用左右方向键切换照片，`F` 切换全屏，`Z` 放大或还原，`P` 播放或暂停，`Esc` 逐层关闭。

## 写在照片背面

点入册日期可以[翻到这一天](night-watch.md#翻到这一天)。点「夹进信里」可以用这张照片[写一封信](night-watch.md#写一封信)，在本机出片，原题注保持不变。

主人在相册中打开照片，点「翻面」，再点「写题注」或「改题注」。题注会**随照片一起展示**，访问者也能阅读。清空内容再保存即可移除。相纸上标记的入册时间来自上传记录。

- 沿用相册的 `AlbumPhoto.Caption` 字段，最多 120 个字符，保留换行。保存时还会核对原文。如果另一人已修改，会保留这次输入并提示先复制、再重新打开相册。
- 12 张示例照片保留原有短标题。只有文件和题注都与默认值相符时，背面才会显示为该图写的短诗。修改后展示你写的文字。点滴和纪念日正文中的图片沿用文章题注，正文仍通过原来的编辑入口修改。
- 新站使用《沿途》《岁时记》《幕间》。已有站点仅对保留旧版标题、简介和样片的相册显示新文案。不会批量改写数据库，也不会补回已删除的示例。已有私人照片仍从原来的位置读取。
- 此次更新需要**前后端一起发布**，无需额外建表或导入数据。部署后若仍看到旧版界面，请刷新浏览器并检查站点缓存。

## 素材

下列三幅图由内置图像生成工具创作，文件已压缩并放入 [tides 目录](../frontend/src/assets/tides/)。它们是首页界面素材，构建时会跟随站点发布。无需传到相册或数据库。旧版日食与 12 张相册示例图的提示词见 [日食海岸与相册图片](orbit-art.md)。

| 文件 | 用途 |
| --- | --- |
| [ocean.webp](../frontend/src/assets/tides/ocean.webp) | 海面水光，横版居中裁切到竖屏 |
| [humpback.webp](../frontend/src/assets/tides/humpback.webp) 和 [humpback-small.webp](../frontend/src/assets/tides/humpback-small.webp) | 同一张透明鲸图，按屏幕选取尺寸，让鲸身与前后两组字分别遮挡 |
| [moon.webp](../frontend/src/assets/tides/moon.webp) | 纪念日章节的铜色月亮，轨迹、星点和字形另行绘制 |

### 水下

```text
Single cinematic panoramic fine art underwater photograph, horizontal wide landscape 3:2 full bleed image for a photographic art book. The viewer is submerged in dark mysterious clear open ocean, looking a little UP towards the underside of the ocean surface. At the top across the width, a band of silver rippling water seen from below. The ripples extend into distance, taking up the top fifth. Near the horizontal middle a pool of glowing soft pearl light with a hint of sunset gold comes through the moving surface, sending broad incredibly beautiful faint shafts of slightly turquoise and soft blue volumetric sunlight slanting diagonally down and left through the water. High contrast between the dramatically and beautifully dappled light at the top and the almost-black midnight blue void at the bottom. A few very subtle individual suspended particles, fine film grain. Refined very deep Prussian blue, muted cyan to midnight ink navy, highlights of warm glistening pale copper and pewter. The horizontal central 45% of the image should be a complete composition in its own right to allow a mobile portrait crop. Huge serene open depths of negative space in the middle, absolutely EMPTY below the surface except for light. Single photograph with realistic fluid surface, ethereal and moving, monumental, expansive and quiet, with the color grade and clarity of a cinematographer's 70mm nature documentary. No subjects, NO ANIMALS, no divers, no sea life of any kind, NO coral, NO seabed, NO sky or land, NO horizon, no pop art, absolutely no graphics, no text, no frame.
```

### 座头鲸

```text
A single full photorealistic humpback whale, a pristine high-end natural history movie VFX asset on TRANSPARENT background. Cinematic underwater photography with concentrated shafts of silver-blue light from the top left casting dappled caustics across the whale's blue-black skin. A subtle copper gold rim light catches the leading ridges. This is an isolated graceful animal, crisply extracted. Composition is LANDSCAPE 3:2. Dynamic three-quarter side profile slightly from below as it glides weightlessly past us: its very large distinctive rounded head at the upper LEFT, closed mouth, pale pleated throat catching the light, one kind dark eye. Long gently arched dark blue spotted back sweeping across frame to the RIGHT where the strong tail curves away and turns up a little, showing the two pointed flukes. One elegant long white-patterned pectoral fin arcs down towards the lower right diagonally against the dark, the other fin on the far side seen foreshortened beneath it. Stunning realism, delicate highly detailed ridges, barnacles, soft gradients, glowing silvery water ripples on skin. Dark indigo, sea blue, slate grey, ivory with a touch of warm-orange caustic glints on the upper left, premium 70mm film. Whole body and tips of flippers and tail absolutely visible, big whale fills the frame with a small transparent margin all around. Correct marine anatomy, one animal only. NO ocean environment, NO sky, NO water, no shadows beneath it, no bubbles, no particles, no additional animals or objects, no letters, no frame, no logo. It must be a real transparent PNG cutout of JUST the whale so I can position it separately against my own ocean photograph.
```

### 月面

```text
A square, perfectly centered, original cinematic telescopic photograph of a SINGLE spectacular gibbous copper moon, isolated against pure solid absolute black (#000000) space. LARGE disc, diameter roughly 91% of the square canvas. Entire complete circular silhouette fully in frame, no cropping. True spherical depth, not flat. The light is coming from BELOW LEFT, a rich incandescent orange and apricot, revealing intricate raking highlights and long shadows on authentic lunar craters, mountain ridges, lunar rays and maria. About 60 percent of the disc is lit in restrained brilliant warm orange, transitioning diagonally across the face to the upper RIGHT in deep burnt sienna and very very dark blue-black earthshine in the shadows. An incredibly thin subtly silver rim catches just the upper right edge. Crisp surface of rock photographed at high resolution. Rich, deep color like a tungsten-lit moon in a 70mm film still, restrained copper/amber and coral against the blackness of space. Matte lunar texture with tiny, lifelike impact craters. Almost tactile. No lens flare, no stars, space is featureless black all around. No Earth, no sea or ground, no atmosphere or fog, no rings, no additional objects. No typography, no UI, no letters, no lines or logos. One round moon only.
```

## 设计参考

[Keepers 的项目介绍](https://www.realexis.com/portfolio-collections/selection/keepers) 启发了分层画面与文字的衔接。[Apple Music 播放界面](https://support.apple.com/zh-cn/guide/iphone/iph676daac9b/ios) 是专辑封面、进度条与播放键排列的参考。打开和收起相纸时的过渡，以及点背景关闭的手势，参考了 PhotoSwipe 的[过渡设计](https://photoswipe.com/opening-or-closing-transition/)和[点击行为](https://photoswipe.com/click-and-tap-actions/)。图片、文案和交互由本项目单独制作。
