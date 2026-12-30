# 灰渡镇固定镜头场景

在仓库根目录运行。需要 Node、项目已安装的 playwright-core、Chrome 与 Blender 3.6。其他系统请把 BLENDER 变量改为对应可执行文件，CHROME_PATH 指向本机 Chrome。生成目录与站点分开，发布时只上传 dist/。

~~~sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
mkdir -p ../Ashford-models
node tools/scenery/layout.cjs ../Ashford-models/layout.json
"$BLENDER" -b --factory-startup -t 5 --python-exit-code 1 -P tools/scenery/model.py -- ../Ashford-models
node tools/scenery/install.cjs ../Ashford-models
node tools/scenery/maps.cjs ../Ashford-models
"$BLENDER" -b --factory-startup -t 5 --python-exit-code 1 -P tools/scenery/model.py -- ../Ashford-models --maps
node tests/render.cjs
~~~

- layout.cjs 从碰撞与场景定义读取房屋、门位及家具尺寸。每个模型以占地左边沿、朝向镜头的基线为原点。Blender 计算 35° 正交投影的外接矩形。前后方向按 1/sin(35°) 补偿，保留 64 像素的正方格，压缩源于绘制视角。
- model.py 生成网格、顶点着色、UV 纹理、材质和相机。Cycles 烘焙环境遮蔽，房屋和道具按图集帧存储。每帧有投影偏移量，换图时一并安装 frames.js 和 ashford.webp。可重复改动的来源是生成脚本，直接在工程里改网格后重跑生成器会被覆盖。
- maps.cjs 在隔离浏览器从地图绘制层取出地面纹理与模型摆位。第二次调用 Blender 会创建 Ashford.blend，31 张地图在场景下拉框切换。每个场景已有相机，F12 查看材质。重复道具共享网格，修改单个实例前先将网格独立。隐藏集合 Library 保存门状态等备用模型。
- 工程为静态场景。草地、地毯、水面、河岸、脚印等保留绘制层，角色、动态交互、过场和夜色由网页合成。无效或加载中的图集会退回旧版绘制。上楼、门后遮挡依旧在游戏里检查。
- node tools/scenery/export-cast.cjs ../Ashford-cast 导出 26 张人物 PNG、CSV、JSON 和离线浏览页。另附 [地图角色动画交付单](actors.md)。现阶段仍沿用 people.js，等待画师返回样图。
