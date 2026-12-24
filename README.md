# LEEZY 10 · 李泽昊

[个人主场](https://lzehao63-svg.github.io/) · [球员特写](https://lzehao63-svg.github.io/#face) · [主罚任意球](https://lzehao63-svg.github.io/#film) · [项目高光](https://lzehao63-svg.github.io/#projects)

![LEEZY 10 主场](assets/cover.webp)

在终场前主罚一次任意球。观察人墙，切换到主罚视角，在球门上点选目标再射门。点击射门后，长焦镜头跟随球员寻找目标、深呼吸和低头看球，再切到背后跟拍。可以定格、直接助跑、换机位，或从转播席、跟拍、门内和球路四个角度回看同一次射门。

在[球员特写](https://lzehao63-svg.github.io/?v=16#face)里，拖动或按左右方向键查看侧脸，按 Home 回到正面。特写默认不戴眼镜，可以自由摘戴。比赛镜头会自动摘下。关闭 WebGL 或偏好减少动态效果时，可切换预渲染视角，并直接进入助跑。

个人站的[档案](https://lzehao63-svg.github.io/#profile)、[生涯](https://lzehao63-svg.github.io/#career)、[项目](https://lzehao63-svg.github.io/#projects)和[能力](https://lzehao63-svg.github.io/#skills)均可直接进入。点击卡片、公司名、项目或雷达维度会同步切换球场视角。点击球场可以切换本节机位。使用左右键切换章节或调整瞄准位置，Esc 返回首页。

## 本地预览

运行 `python3 -m http.server 8080` 后访问 [localhost:8080](http://localhost:8080/)。GitHub Pages 直接发布 main 分支根目录。所有运行依赖自托管，不需要安装 npm 包或配置密钥。

| 模块 | 作用 |
| --- | --- |
| `src/main.js` | 交互状态、转播图形、射门、回放和页面导航 |
| `src/match.js` | 多机位、落点、门将、人墙和球路模拟 |
| `src/player.js`、`src/kit.js`、`src/head.js`、`src/eyewear.js`、`src/motion.js` | 球衣、骨骼、头部细节和动捕重定向 |
| `src/skin.js`、`src/groom.js` | 皮肤微表面、发片和碎发动态 |
| `src/performance.js`、`src/curves.js`、`src/lips.js` | 注视落点、眨眼、口型和呼吸动作 |
| `src/ball.js`、`src/stadium.js` | 比赛用球、草皮、看台和球网形变 |
| `src/content.js` | 中英文档案、项目和技能 |
| `src/audio.js` | Web Audio 球场合成音效，默认静音 |

主罚动作与机位分开控制。射门、门将和人墙的反应经过编排，选择不同区域会得到不同结果。场上计时和比分均为模拟。支持减少动态效果偏好。设备无法启用 WebGL 2 时，使用同一三维场景的分镜静帧保留交互。

## 模型与动捕

- [Mint · Footballer Character](https://mint.gg/free-3d-models/footballer-character) 以 CC0 1.0 发布。用于场上其他球员，以及主罚球员的球鞋和脚踝下段。
- [CMU Graphics Lab Motion Capture Database](https://github.com/una-dinosauria/cmu-mocap/tree/master/data/010) 的 10_06 和 10_03 组合为主罚动作。Bruce Hahne 转为 BVH，[使用说明](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt#L170-L184)。本站使用经过重定向和触地修正的关节数据。
- The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- 使用 Tripo AI 与 Stability AI 的 [TripoSR](https://github.com/VAST-AI-Research/TripoSR) 和[公开权重](https://huggingface.co/stabilityai/TripoSR)在本地分别重建身体与头部。上游项目采用 [MIT 许可](licenses/triposr.txt)。
- `assets/athlete.glb` 为绑定后的身体。运行时单独载入 `assets/portrait15.bin`，在头部关节上装配脸、后脑与发束。眼睑用贴合面部网格的形态键控制。眨眼和视线由程序驱动。身体和头部的正反面纹理由 WebGL 在模型空间合成。号码、布料、雨水和皮肤的效果均依赖网页着色器。
- 头部在离线阶段用 [MediaPipe Face Landmarker](https://github.com/google-ai-edge/mediapipe/tree/0a0541531ec732e08fab930b9439da8d5e4b7d04/mediapipe/modules/face_geometry) 定位五官。用 [PyGeM](https://github.com/mathLab/PyGeM/tree/18abffc9dc442ef1e911571fa1ccfa5497eb72df) 的薄板样条拟合面部，再用 [libigl](https://github.com/libigl/libigl-python-bindings) 的 ARAP 求解约束下的局部形状。下颌和衣领分别跟随头部与颈部关节。
- 以已有头模为基础，使用 [eos](https://github.com/patrikhuber/eos/tree/ce984207a51c2edd2e7568a64fec9b98ef61aeed) 的正交相机估计和多视图线性形状拟合，通过八张实拍共同调整同一张网格。使用自定义形变基，随后手工修整侧面轮廓。原始照片、关键点和第三方统计人脸模型均不随网页发布。眼镜为独立的三维部件。
- [3DDFA_V2](https://github.com/cleardusk/3DDFA_V2/tree/1b6c67601abffc1e9f248b291708aef0e43b55ae) 仅用于本地对比渲染帧的比例，网站不包含其权重或拟合网格。
- 封面和建模参考采用 AI 辅助创作，角色为个人形象的艺术化近似。原始照片未包含在仓库中。

## 罚球前的表情与镜头

- 用 [Kalidokit FaceSolver](https://github.com/yeemachine/kalidokit/tree/6437947da2f889fdf241b84745b53082f9e881a8/src/FaceSolver) 求解示例中真人小窗的头部姿态，截取转头、回正和低头的相对时序。[MIT 许可](licenses/kalidokit.txt)
- 从 [Live Link Face 开源样例](https://github.com/alexdjulin/LiveLinkFace-CSV-Retarget-For-Motionbuilder/tree/6492a4a14721ed2c080ae739f453dc667d580f16/anim) 提取眨眼、扫视、眉部、下颌和口唇动作曲线。根据比赛动作重新定时，联动肩、胸、颈、鼻翼和嘴唇。深呼吸与比赛机位由本站编排。[MIT 许可及改动说明](licenses/face-motion.txt)
- 特写按所选落点计算视线与头部朝向。页面只读取处理后的动作数据，不调用相机，也不加载录制视频。使用 Node.js 24 运行 `node --test tests/performance.mjs` 检查注视、呼吸、暂停与减少动态效果。

## 开源组件

- 头发使用 [Three.js Hair Shader](https://github.com/creategamecharacters/threejs-hair-shader/tree/f0d6cf0d4d309c55b9c5d11370e0a04d04ad05d3) 的 WebGL 发片材质，保留[原始库](vendor/hair-shader.js)和 [MIT 许可](licenses/hair-shader.txt)。用头模轮廓生成发片，发根固定，发梢随头部运动轻微摆动。
- 眼睛用 [Procedural Eyeball Shader](https://github.com/lighttransport/procedural-eyeball-shader/tree/f195a97af32db9d0a32993122b4a63b2540563d3) 的 `color.frag` 在本机生成纹理。头模着色器按眼窝局部坐标绘制虹膜、眼白、角膜反光和泪线，眼睑网格负责闭合。[MIT 许可](licenses/iris.txt)
- [three.ws](https://github.com/nirholas/three.ws/tree/76a3f0b029b03e9a0ab6ffc48f92d87fb56bcdce/src/shared/realism) 提供了皮肤微表面、透光着色和扩散核。用上游脚本生成毛孔与细纹贴图，将皮肤采样适配到头模的局部坐标，使用纹理的多级采样近似颜色扩散。[Apache-2.0](licenses/three-ws.txt) · [NOTICE](licenses/three-ws-NOTICE.txt)

[Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 及 GLTFLoader、BufferGeometryUtils 遵循 [MIT](licenses/three.txt)。[Lucide](https://github.com/lucide-icons/lucide) 的图标许可见 [Lucide License](licenses/lucide.txt)。Anton 和 IBM Plex Mono 分别遵循 [Anton OFL](licenses/anton.txt) 和 [IBM Plex Mono OFL](licenses/ibm-plex-mono.txt)。第三方许可适用于对应组件，个人信息与作品内容的权利归各自权利人所有。
