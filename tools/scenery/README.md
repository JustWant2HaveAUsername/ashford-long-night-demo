# 灰渡镇场景工程

## 重建网页模型和可编辑工程

在仓库根目录运行。需要 Node、项目依赖 playwright-core、Chrome 和 Blender 3.6。其他平台可调整 BLENDER，并将 CHROME_PATH 指向本机 Chrome。生成目录放在仓库外，只向 Pages 发布 dist/。

~~~sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
mkdir -p ../Ashford-models
node tools/scenery/layout.cjs ../Ashford-models/layout.json
"$BLENDER" -b --factory-startup -t 5 --python-exit-code 1 -P tools/scenery/model.py -- ../Ashford-models --solid
cp ../Ashford-models/solids.js dist/solids.js
node tests/solids.cjs
node tools/scenery/maps.cjs ../Ashford-models
"$BLENDER" -b --factory-startup -t 5 --python-exit-code 1 -P tools/scenery/model.py -- ../Ashford-models --maps
cmp dist/solids.js ../Ashford-models/solids.js
~~~

- layout.cjs 从游戏定义读取地图、房屋占地、门位和家具尺寸。model.py 定义通用构件与道具。启用 --solid 或 --maps 时加载 solid.py，生成建筑、地形附属物和封闭构件。两个命令共用几何生成过程。材质随机数独立，保证 Blender UV 展开不改变导出的顶点。
- maps.cjs 在隔离浏览器内获取地面与摆位。使用 stageSolids 补齐墙体、路灯、桥梁和作物。--maps 生成 Ashford.blend，在场景下拉框切换 31 张地图。F12 可渲染。每个场景的透视相机取全景，游戏内跟随玩家。重复实例共享网格，修改单个实例前先独立化。Library 集合保存备用状态。地表图片已内嵌，角色、对白、特效和时间变化由网页合成。
- 游戏从 dist/solids.js 加载模型。每个闭合构件的头部为环顶点数、材质编号和 RGB，各占一字节。随后两圈顶点以小端有符号 16 位整数保存，坐标精度为 1/32。mesh.js 生成盖面和侧面三角形，按模型复用 GPU 缓冲并批量绘制实例。远处松树使用简化立体模型。网页与 Blender 共享网格，实时像素材质由 light.js 绘制。修改生成脚本后重建两版，直接修改 .blend 不会自动同步回游戏。
- 逻辑地面仍为每格 64 × 56，模型本地原点在占地左前缘，朝北为正纵深。网页将常规模型的纵深乘以 0.5，跨格铺满地面的桥、码头与作物乘以 0.4375。相机再按地面纵轴 1.48 倍换算物理尺寸。Blender 里对应纵深缩放为 0.74，桥面等另乘 56/64。检查门位时同时查看人物脚底、占地前缘和通行格。
- stage.js 与 light.js 使用同一套相机参数。室外水平偏转 24°、俯角 31°，室内偏转 15°、俯角 38°。地面先写入深度，阴影按模板缓冲去重。几何体按深度遮挡，主角及近处同伴周围局部淡出。人物和魔物为直立像素图，地图对白和交互光点沿用 lastCamera.project。地毯、水面与脚印属于地表。
- skyAt 按分钟插值。局部照明按距离和强度选择最多 12 盏灯，另绘灯晕。主画面上限 160 万像素，景深与柔光用低分辨率缓冲合成。减少动态效果时关闭飘尘。

## 兼容模式与回归

无 WebGL 2 或上下文丢失时沿用 Canvas 正交画面和简化时段光照。旧版 ashford.webp 与 frames.js 仍提供兼容图集与摆位信息。只有需要重制兼容版图集时才运行以下两步。install.cjs 使用 architecture.js 重绘图集中建筑帧，完成后重新测试网页和场景导出。

~~~sh
"$BLENDER" -b --factory-startup -t 5 --python-exit-code 1 -P tools/scenery/model.py -- ../Ashford-models
node tools/scenery/install.cjs ../Ashford-models
~~~

~~~sh
node tests/solids.cjs
node tests/lighting.cjs
node tests/render.cjs
node tests/movement.cjs
node tests/controls.cjs
node tests/world.cjs
node tests/travel.cjs
~~~

lighting.cjs 需要支持 WebGL 2 的 Chrome。可把 UI_SHOTS 指向已存在的本地文件夹以保存四个时段的画面。检查斜侧墙、旅店屋后、楼梯、渡船、桥面、镇界与树林。render.cjs 还覆盖兼容模式、不同设备尺寸和北郊行走路线。

角色导出仍使用 node tools/scenery/export-cast.cjs ../Ashford-cast，包含 26 张 PNG 和索引。见[地图角色动画交付单](actors.md)，等待画师返回样图。
