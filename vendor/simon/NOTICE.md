# 开场动画的来源与许可

本目录直接复用 SimonAKing/HomePage 的开场。参考版本为 `19b90161b231cd64bd9c3aeb2afc723e04259df8`。2026-12-02 核对时，作者在线站点引用的 `SimonAKing.github.io@5d99fdfc457e2/js/background.js` 和该版本仓库的 `dist/js/background.js` 具有相同的 SHA-256 值 `b7215994ec74c6618c10d72e96ccb0caf5fa7ef3da8552644555c663d552c2a1`。[参考版本](https://github.com/SimonAKing/HomePage/tree/19b90161b231cd64bd9c3aeb2afc723e04259df8) · [在线主页](https://simonaking.com/)

| 文件 | 来源和修改 |
| --- | --- |
| `background.js` | 来自上游可读源文件 `src/js/background.js`，保留求解器、着色器、泛光、光束、随机初始注墨和原作者 Pavel Dobryakov 的 MIT 声明。2026-12-02 将脚本包装为可挂载和释放的函数，输入改为首屏内的指针位置，接入本地纹理、后台暂停、GPU 回收和无 WebGL 降级。 |
| `background.png` | 原样复制自上游 `src/assets/background.png`，是显示着色器的抖动纹理。 |
| `intro.js` | 首页 HTML 中的 GitHub 角标、SVG 波浪形状来自上游编译后的 `dist/index.html`。动画参数复制自 `src/components/scripts.pug`，三个并行的 anime.js 转场来自 `src/js/main.js` 的 `switchPage`。2026-12-02 接入自定义姓名与逐字副标题、可访问的按钮、五个栏目捷径及重播。 |
| `intro.css` | 字体、淡入、逐字发光、标题阴影、流光按钮和双箭头等样式来自上游 `src/css/intro/intro.less`、`src/css/layout/layout.less` 和 `src/css/common/variable.less`。2026-12-02 限定开场样式范围，并添加移动端、键盘及减少动态效果支持。 |
| `still.webp` | 本工程用以上 WebGL 渲染器和同一套原始参数生成的无字静帧。在系统减弱动态效果、设备缺少 WebGL 或画布丢失时显示。 |
| `anime.min.js`、`anime.js` | 原站转场依赖 anime.js 3.2.1，分别为 npm 官方发行包中的运行文件和可读源文件，均原样复制。默认使用本地 `anime.min.js`。 |

SimonAKing/HomePage 采用 GNU LGPL v3。许可全文见 [LICENSE-HomePage.txt](./LICENSE-HomePage.txt) 和其引用的 [COPYING-GPL-3.0.txt](./COPYING-GPL-3.0.txt)。本目录及工程中的上游界面改动按相同许可提供。本工程提供未压缩的对应代码，修改保存后可直接重新发布。Pavel Dobryakov 的 MIT 许可全文保留在 [background.js](./background.js) 开头。[流体原项目](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation)

anime.js 作者为 Julian Garnier，依 MIT 许可分发。GitHub Corners 角标由 Tim Holman 创作，依 MIT 许可分发。[anime.js 许可](./LICENSE-animejs.txt) · [GitHub Corners 许可](./LICENSE-github-corners.txt)
