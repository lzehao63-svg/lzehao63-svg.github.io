# 李泽昊 · My Career. My Match.

[进入个人主场](https://lzehao63-svg.github.io/) · [播放七个镜头](https://lzehao63-svg.github.io/#film) · [直接查看项目](https://lzehao63-svg.github.io/#projects)

![个人站封面](assets/cover.webp)

一脚任意球，一段 21 秒的开场。七号球员、足球、看台、雨和球网由浏览器实时绘制。四个章节可以单独打开。

- [球员档案](https://lzehao63-svg.github.io/#profile) · 我是谁，我怎样做产品
- [职业生涯](https://lzehao63-svg.github.io/#career) · 从写作和创作工具到企业 AI
- [项目高光](https://lzehao63-svg.github.io/#projects) · 团队在真实产品里做过的取舍
- [能力雷达](https://lzehao63-svg.github.io/#skills) · 从一个能力维度跳转到具体案例

方向键切换章节或机位，空格键控制播放，Esc 返回主场。音效默认关闭。页面支持中英文切换和减少动态效果偏好。不支持 WebGL 2 时，播放器使用同一场景的静帧。

## 本地预览

在仓库根目录运行 `python3 -m http.server 8080`，访问 [localhost:8080](http://localhost:8080/)。网站使用原生 ES 模块，无需安装依赖。GitHub Pages 直接发布 main 分支的根目录。

| 文件 | 内容 |
| --- | --- |
| `src/content.js` | 中英文档案、项目、时间线和能力雷达 |
| `src/main.js` | 页面导航、交互、键盘操作和渲染调度 |
| `src/match.js` 和 `src/timeline.js` | 运镜、球路和镜头时间点 |
| `src/athlete.js`、`src/ball.js` 和 `src/stadium.js` | 球员动作、足球几何和球场 |
| `src/audio.js` | 使用 Web Audio 合成的环境、触球和入网声 |

## 开源组件与素材

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) · [MIT](licenses/three.txt)
- [Lucide](https://github.com/lucide-icons/lucide) · [图标许可](licenses/lucide.txt)
- [Anton](https://fontsource.org/fonts/anton) 和 [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) · [Anton OFL](licenses/anton.txt) · [IBM Plex Mono OFL](licenses/ibm-plex-mono.txt)

所有渲染依赖、图标和字体均由本站提供。封面与章节配图为 AI 生成的虚构球员和场景。第三方许可适用于对应组件，个人信息与作品内容的权利归各自权利人所有。
