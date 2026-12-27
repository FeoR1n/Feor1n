# 日食海岸与相册图片

本页保存早期封面和摄影样片的创作记录。当前版本的日食、人物样片和示例手记采用[新版插画和提示词](night-watch.md)。

这组界面图和 12 张摄影风格示例图由内置图像生成工具创作。全部文件随站点发布，访问时无需连接外部图库或生成服务。下方保留原始英文提示词。

## 部署与替换

- 首页和入口根据屏幕比例使用横版或竖版，优先使用 AVIF，保留 WebP 作为兼容格式。若重新制作，请同时更新 [源文件目录](../frontend/public/coast/) 中对应的两种格式，再构建前端。
- [相册示例目录](../src/OurStory.Web/wwwroot/gallery-samples/) 中 `sample-NN.webp` 用于大图预览，`sample-NN-thumb.webp` 用于封面、照片墙和底片。替换一张时应同时更新两个文件，缩略图保持宽高比，长边 640 像素。公开目录仅适合放示例素材，个人照片请通过站内相册上传。
- 新旧数据库都可以沿用原有记录。相册接口将内置的 `/gallery-samples/sample-01.svg` 至 `sample-12.svg` 映射到新文件。无需执行 SQL 或重新导入。用户上传的照片、题注和日期保持原样，已经删掉的示例不会重新出现。

## 日食海岸

### 竖版

[手机封面](../frontend/public/coast/orbit-portrait.webp) · [AVIF](../frontend/public/coast/orbit-portrait.avif)

```text
Create a single extraordinary original, photoreal cinematic VFX still, portrait 9:19 mobile wallpaper, NO typography, no interface, no symbols. An epic, hauntingly beautiful tender sci-fi love story on a dark volcanic black sand beach of a distant planet. Like a terribly expensive arthouse film shot on 70mm, muted grain, sophisticated minimal minimalist brutalist art direction, HUGE visual impact like an Awwwards site for a digital creative studio. The sky fills 65% of the image, with upper quarter smooth empty near-black midnight indigo fading to a dusty slate blue and burnt copper warm horizon. A COLOSSAL PERFECT CIRCULAR black eclipsed planet, exactly centered horizontally at x=50%, center y=42%, diameter 62 percent of the image WIDTH, with the lower left and bottom edges burning with a gorgeous razor sharp fiery electric tangerine orange rim of light, an amber solar flare at 7 o'clock dissolving in soft mist, faint cool silver rim around the remaining disk. Subtle surface texture, faint thin wispy clouds, wonder, negative space. A few jagged dark rugged Icelandic basalt cliffs coming in from either side along the horizon in the distance, lighter snowcapped jagged peaks in atmospheric mist further beyond. Thin amber horizon. In the foreground there are two very small, clearly and beautifully defined photoreal silhouettes of young adult soulmates in dark coats, standing close together HOLDING HANDS, seen from behind, staring up in awe at the massive eclipse. One woman's long hair and one narrow red-orange scarf streaming in the wind to her left. They are centered horizontally looking towards the horizon. Their feet are at 73% down the image, height of figures only 8% of image height. Mirror-like dark tidal shallows with beautifully detailed, elegant reflected orange light across the gloss of the black water and real subtle ripples spreading into the foreground, reflecting the tiny figures' silhouettes vertically, with dark grit and small stones coming in at the edges, fading into dark navy-black at the bottom. Dramatic high contrast cool deep blacks, bone white, blue gray and beautiful vivid saturated vermilion orange glow. Grounded in realism, intimate mood, mysterious, ethereal, extremely detailed. Clear focused composition, no clutter. The eclipse is PERFECTLY ROUND. NO additional planets or moons. No decorative graphics, absolutely no letters, text, logos, captions or borders.
```

### 横版

[宽屏封面](../frontend/public/coast/orbit.webp) · [AVIF](../frontend/public/coast/orbit.avif)。生成时以上面的竖版为构图参考。

```text
Adapt this exact cinematic scene to a 2:1 ultra-wide landscape wallpaper for a large monitor. Match every aesthetic detail as closely as possible, especially the people, the cinematic water, the ember orange detailed solar flare and the black circle eclipsing the sun. Pull back the camera — the couple should now be tiny, height just 8 percent of the total image height, centred at 50 percent across the frame, their feet at y=73%. Expand the landscape dramatically on both sides to show an epic dramatic jagged black rocky volcanic beach with reflections, and Icelandic basalt peaks and ice washed with soft rim light. Leave dark navy negative space in the upper sky to left and right. The perfect circle of the eclipse should be at x=50% of width, y=38% from the top; its diameter should be approximately 46% of the HEIGHT. Keep the atmospheric mist around the glowing rim and beautiful reflected light. Full bleed wide fine-art film frame only, no type or graphics, no borders.
```

## 相册提示词

- [旅行随笔](photos-travel.md) 收录 01 山间日落、02 海风很轻、07 沙丘与风。
- [四季](photos-seasons.md) 收录 09 四月樱花、05 六月林间、04 十月银杏。
- 以下为其余六张。

### 03 回家的路口

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-03.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-03-thumb.webp)

```text
Photorealistic analogue Japanese street photograph, 3:2 landscape. Romantic blue hour at a quiet crosswalk of a sloped back street in coastal Kamakura, view downhill to a glimpse of glowing peach sea in the distance. Tangle of black power lines silhouetted against a luminous twilight lavender and pink sky, a glowing traffic light at the crossing, tiny pair of adults walking away together, tungsten light spilling from little shops. Strongly framed like a nostalgic award-winning cinematic movie still on 35mm, subtle halation, deep petrol blacks, organic textured grain, intimate, beautiful. No overlay, no graphic, no border, no watermark.
```

### 06 下午的咖啡

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-06.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-06-thumb.webp)

```text
An exquisitely artistic analog 35mm photograph of two coffees on a wooden table by the window in a tiny Kyoto kissaten during golden hour. Portrait 4:5 composition. An ivory flat white and a black filter coffee in handmade ceramics, a small slice of cheesecake, crisp graphic diagonals of warm sun and shadow. Camera well above at a 50 degree angle. Shimmering green foliage and window reflections, striking deep black green shadows and rich honey light, tactile film grain, lived in but minimal, quiet personal and intensely romantic, intimate art-directed Japanese lifestyle magazine photography. No people, letters, words, graphics, overlays, or borders.
```

### 08 极光之夜

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-08.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-08-thumb.webp)

```text
Ultra beautiful analog travel photograph, full bleed vertical portrait 4:5 format. The real photoreal northern lights, majestic, billowing aquamarine turquoise green and a hint of violet curtains of light bending into an S-shape across an immense dark navy blue night sky studded with stars, over a vast Lofoten fjord with massive black, snow dusted, epic jagged rocky peaks and a tiny group of red Norwegian fishermen's houses, with warm golden light spilling through their windows onto a rocky shoreline beside the still sea, and reflected Aurora streaks in the water. One particularly bright vermilion amber window reflection. Beautiful graphic, dramatic composition, ultra wide angle. Rich cool dark blacks, tactile 35mm film grain, atmospheric light, spectacular clarity like a gallery fine art print. No words no watermark no letters no graphic overlays or borders.
```

### 10 十二月落雪

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-10.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-10-thumb.webp)

```text
An exquisite photoreal analog cinematic photograph shot in Japan, portrait 4:5. A solitary tiny silhouette in a vivid vermilion red parka standing in deep virgin snow beside a large dramatically sculptural windswept pine on a snow-covered ridge, in the nearer middle distance. Behind, immense misty Japanese Alps dusted with thick snow melting into blue-white layers of fog, feathery flakes of snow falling lightly, pale pink light gently striking the peaks. Deep black shadowy rocks at bottom and softly out of focus slender dark tree branches framing corners. Huge scale contrast. Premium art gallery print, graphic, simple, powerful, a wabi-sabi winter silence with one pop of RED. Tactile 35mm negative film grain and atmosphere. Dramatic negative space with a snow white blue palette and high contrast dark elements. Full bleed photography only, no border, no text, no typography, no graphics overlays, no watermark.
```

### 11 雨天车窗

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-11.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-11-thumb.webp)

```text
A very beautiful high-end analog film photograph, full bleed 4:5 portrait. An intimate travel frame from a couple's Iceland road trip, through rain-streaked window glass of a moving car at blue hour. A dramatic blurry jagged mountain pass rises on the right, a thread of open wet black asphalt road bends into the mist and down to a silvery bay. One tiny car ahead with two intense coral-red taillights and smeared warm glowing vermilion reflections on the wet road below, an electric slash of sunset behind layered misty petrol-blue mountains, small delicate raindrops in focus especially at edges. Luminous and dark. A24 romantic film still. Very tactile organic surface, subtle 35mm Kodak Portra grain, cool almost cyan mist, warm orange highlights, deep blacks, amber contrasting pops of color. A really refined cinematic composition and atmospheric analog lens quality. Photography only, no borders, no text, no typography, no graphics overlays, no watermark.
```

### 12 薰衣草田

[大图](../src/OurStory.Web/wwwroot/gallery-samples/sample-12.webp) · [缩略图](../src/OurStory.Web/wwwroot/gallery-samples/sample-12-thumb.webp)

```text
Fine art analog film landscape photograph in a lavender field, wide 3:2. From low among the wild purple flowers on a small rise, only a few sharply lit lavender stalks in focus in the foreground, looking towards the distant small silhouetted figure of a young adult woman in a windblown ivory summer dress with dark hair standing far away looking towards the sunset. Cinematic golden hour sun flare and rolling hills layered deep in a vivid peach horizon haze, soft out-of-focus violet shadows in the foreground. Luxurious art magazine travel photography, 35mm subtle grain, poetic naturalism, gentle breeze, ethereal, delicate, candid, romance. No lettering or typography, no borders.
```
