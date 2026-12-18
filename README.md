# 灰渡镇：长夜

**[在线试玩《灰渡镇：长夜》](https://ashford-long-night-demo.pages.dev/)**

一款原创的中文俯视角像素 RPG 网页 Demo。你是一名正赶往王都的猎魔人，傍晚路过灰渡镇，镇长替你订下了一间客房。这一晚，你可以直接上楼休息，也可以先去酒馆坐坐，敲敲街坊的门。

## 本地试玩

下载或克隆本仓库后，在仓库根目录运行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在浏览器打开 [本地试玩页](http://127.0.0.1:8000/)。游戏使用 HTML、CSS、原生 JavaScript 和 Canvas 绘图，无需安装游戏依赖、构建或配置 API 密钥。

## 操作

- 方向键或 WASD 移动，E 与附近的人或物件交互。
- 手机使用屏幕方向键与交互键，支持横屏和竖屏。
- 按 Esc 或点右上角暂停键，打开见闻簿逐页翻阅线索。标题页的异闻录可以回看已解锁的结局。

进度和结局保存在当前浏览器的本地存储中。剧情由探索、证据和选择驱动。开发者可以在游戏场景中使用 `window.ashfordNPC.list()` 查看当前 NPC，通过 `moveTo(id, x, y)` 和 `talk(id)` 控制移动与对话。

## 项目结构

`dist/` 包含可直接运行和托管的完整游戏。剧情规则在 `game.js`，地图与居民在 `world.js` 和 `residents.js`，像素绘制与过场在 `pixels.js` 和 `cutscenes.js`。
