# 奔赴属于我的星辰大海

一个以鲸与星海为起点的个人主页，收录创作项目、照片和旅程。

[在线访问 · GitHub Pages](https://yuzhongfanxing.github.io/starwhale-landing/)

## 浏览网站

首页左侧有三个入口，进入后可点击左上角「返回首页」。

- **灵感创作**从随鲸入水的动画进入作品页，可以切换查看不同项目。
- **了解我**用快门拍下当前首页画面，再拉远到一条弯曲的椭圆胶片环。胶片落定后可以拖动浏览，或用下方按钮切换和查看大图。
- **旅程**跟随白色纸飞机飞入时光隧道。进入后可以滚动、使用上下一条按钮或按左右方向键浏览，点击「查看原图」可放大照片。

右上角提供昼夜切换和《星辰大海》播放控件。浏览器拦截自动播放时，背景音乐会在首次互动后尝试播放。系统开启「减少动态效果」时，可以直接进入各栏目，旅程使用纵向时间轴。

## 本地开发

使用 Node.js 24，在项目目录运行以下命令，然后打开终端显示的地址。

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成 `dist/`，再用 `npm run preview` 预览构建产物。

## 项目结构

- `index.html` 定义首页与各栏目，`main.js` 管理导航、随鲸入水和背景音乐。
- `scene.js` 使用 PixiJS 绘制首页场景，`entrances.js` 实现快门与纸飞机转场。
- `film-reel.js` 与 `film-track.js` 管理胶片照片及曲面布局，`timeline.js` 管理旅程交互。
- 照片位于 `art/orbits/`，旅程素材位于 `art/journey/`。

## 部署

GitHub Actions 在推送到 `main` 后构建网站，并将 `dist/` 发布到 GitHub Pages。可在仓库的 [Actions](https://github.com/YuZhongFanXing/starwhale-landing/actions) 查看部署进度。
