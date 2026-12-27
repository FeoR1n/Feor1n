# Feor1n

两个人共用的日记、相册和纪念日。

翻开《潮汐手记》，日食里是你们在一起的天数。往下读，鲸从字间游过，手记和相纸依次展开。再往下，是下一次值得记住的日子。

## 手机预览

以下截图来自独立测试站，照片和文字均为示例。

| 入口 | 首页 | 来信 |
| --- | --- | --- |
| ![入口](screenshots/coast/entry.jpg) | ![首页](screenshots/coast/day.jpg) | ![来信](screenshots/coast/letter.jpg) |

| Tidal Notes | Still Frames | Orbit |
| --- | --- | --- |
| ![海面与鲸](screenshots/coast/tide.jpg) | ![相纸](screenshots/coast/prints.jpg) | ![月亮与倒计时](screenshots/coast/orbit.jpg) |

| 相册展览 | 照片放映 | 相纸背面 |
| --- | --- | --- |
| ![相册展览](screenshots/coast/gallery.jpg) | ![照片放映](screenshots/coast/viewer.jpg) | ![相纸背面](screenshots/coast/reverse.jpg) |

| 点滴 | 纪念日 | 管理 |
| --- | --- | --- |
| ![点滴](screenshots/coast/moments.jpg) | ![纪念日](screenshots/coast/days.jpg) | ![管理](screenshots/coast/admin.jpg) |

[最近几页](screenshots/coast/notes.jpg) · [照片墙](screenshots/coast/album.jpg) · [底片](screenshots/coast/reel.jpg) · [每日一问](screenshots/coast/question.jpg) · [夜间首页](screenshots/coast/night.jpg) · [桌面首页](screenshots/coast/desk.jpg) · [桌面海报](screenshots/coast/desk-tide.jpg)

[交互说明和潮汐图片提示词](docs/tides.md) · [封面和相册图片提示词](docs/orbit-art.md) · [其他页面的插画](docs/coast-art.md)

## 使用

- **首页**横滑或轻点天数，在「相识」和「相恋」间切换。天数按站点日期计算，开始当天为第 1 天。点「来信」拆开今天的信，点「听海」才会播放海浪声。往下滑可读最近三篇手记，翻相册，查看下一个纪念日。
- **点滴**支持图文、草稿、密码保护、留言和回复。在「照片漫游」里可以翻看点滴封面并打开原文。手机默认左右滑动，点「进入 3D」可切换到空间浏览。开启系统减少动态效果时使用静态翻页。
- **相册**横滑切换封面，或从索引找相册。打开后可切换照片墙和按月浏览。点开照片，横滑换图，拖动进度条或点底片跳转。点播放自动放映。轻点相纸全屏看图，双指缩放，点背景、上下滑或点「收起」退出。
- **相纸背面**点「翻面」阅读题注。主人可以在相册里写下或修改题注，保存后会随照片展示给访客。
- **纪念日**提供时间轴、倒计时和公历、农历月历。选中日期后可打开当天的记录。
- **更多功能**在右上角菜单里，包括每日一问、心愿清单和周期记录。管理后台可编辑内容、查看图片库、设置账号和通知。
- **访问方式**沿用站点口令和账号设置。启用入口口令时，校验通过且输入的名字与某位成员一致，会自动登录对应账号。请只把口令提供给可信的人。

## 本地运行

使用 .NET SDK 10 和 Node.js 20+。仓库包含已构建的站点资源，可以直接在根目录启动。

```bash
dotnet run --project src/OurStory.Web
```

打开 [本机站点](http://localhost:5080/)。首次启动会初始化数据库与账号，请留意启动日志中的初始凭据。数据默认存放在 `src/OurStory.Web/App_Data/`。可通过 `OURSTORY_DATA_DIR` 指定单独的数据目录。

修改 React 页面时，保持后端运行，在另一个终端执行以下命令。

```bash
cd frontend
npm ci
npm run dev
```

开发入口为 [Vite 预览](http://localhost:5173/spa/)。口令页、互动页和管理后台由 ASP.NET Core 渲染。

## 构建和测试

在仓库根目录执行以下命令。前端构建会更新 `src/OurStory.Web/wwwroot/spa/`，其中包括入口和后台使用的共享资源。

```bash
npm --prefix frontend run build
dotnet build src/OurStory.Web
dotnet test tests/OurStory.Tests
```

Razor 模板与样式需要一起发布。更新模板后重新启动站点，避免旧页面加载新样式。部署步骤见 [部署文档](DEPLOYMENT.md)。

## 维护

| 目录 | 用途 |
| --- | --- |
| `frontend/src` | React 页面、导航、主题、相册查看器及按需加载的 Three.js 场景 |
| `frontend/src/assets/tides` | 水下光影、透明鲸图与月面，随滚动按需加载 |
| `frontend/public/coast` | 横竖版日食封面、海岸插画、站点标志、共享动效和本地合成海浪声 |
| `src/OurStory.Web/wwwroot/gallery-samples` | 内置相册示例图和缩略图，沿用原有数据库记录 |
| `src/OurStory.Web/Pages` | 入口、每日一问、心愿和周期页面 |
| `src/OurStory.Web/Areas/Admin` | 管理后台 |
| `src/OurStory.Web/wwwroot/assets` | Razor 页面样式、脚本和主屏幕图标 |
| `src/OurStory.Services`、`src/OurStory.Data` | 业务服务、EF Core 与 SQLite |

封面插画只用于界面，日记与相册通过站点接口读取。全新站点可能包含初始化程序创建的示例相册。请在站内管理照片和记录。部署前备份数据目录和媒体文件，勿提交配置文件、访问凭据、数据库、密钥或私人照片。
