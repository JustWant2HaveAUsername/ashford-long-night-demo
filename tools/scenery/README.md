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

- layout.cjs 从碰撞与场景定义读取房屋、门位及家具尺寸。每个模型以占地左边沿、朝向镜头的基线为原点。Blender 相机从水平线向下 30°。为保持地图的原有纵深比例，模型前后每格长 1.75 单位，投影后为 56 像素。横向每格 64 像素。地面、脚底、遮挡和交互坐标都按此换算，立起的人物保持原高。调整角度时需同时检查 model.py 的 angle 与 PITCH、pixels.js 的 tileRise 和角色交付单。
- model.py 生成网格、顶点着色、UV 纹理、材质和相机。Cycles 烘焙环境遮蔽，房屋和道具按图集帧存储。每帧有投影偏移量，换图时一并安装 frames.js 和 ashford.webp。可重复改动的来源是生成脚本，直接在工程里改网格后重跑生成器会被覆盖。
- install.cjs 在离线 Chrome 中将 architecture.js 绘制的 29 帧像素建筑烘入 Blender 图集的原始槽位。沿用 art.js 的像素笔刷，建筑从投影正面的左下角开始绘制。painted.webp 和 painted.json 留给下一步组装工程。只改建筑绘制时可直接从安装步骤重跑。
- maps.cjs 在隔离浏览器从地图绘制层取出地面纹理与模型摆位。第二次调用 Blender 会创建 Ashford.blend，31 张地图在场景下拉框切换。每个场景已有相机，F12 查看材质。重复道具共享网格，修改单个实例前先将网格独立。隐藏集合 Library 保存门状态等备用模型。编辑视口保留实体建筑，F12 使用挂在建筑上的 Pixel camera pass 像素面片。面片只适配当前正交角度，改用自由镜头时应关闭对应集合的渲染并恢复建筑实体的渲染。
- 工程为静态场景。草地、地毯、水面、河岸、脚印等保留绘制层，角色、动态交互、过场和夜色由网页合成。无效或加载中的图集会退回旧版绘制。上楼、门后遮挡依旧在游戏里检查。
- node tools/scenery/export-cast.cjs ../Ashford-cast 导出 26 张人物 PNG、CSV、JSON 和离线浏览页。另附 [地图角色动画交付单](actors.md)。现阶段仍沿用 people.js，等待画师返回样图。
