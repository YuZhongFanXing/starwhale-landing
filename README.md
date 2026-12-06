# 奔赴属于我的星辰大海

## 本地预览

构建后的网页位于 `dist/`。在项目目录打开终端，运行以下命令，再以浏览器打开 [本地预览](http://127.0.0.1:8765/dist/)。

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

## 修改网页

首屏和栏目结构位于 `index.html`，版式位于 `styles.css`。`main.js` 负责页面、音乐和滚动，`scene.js` 负责 WebGL 场景，鲸鱼和少年的网格、水面及粒子由 `rig.js`、`water.js` 和 `atmosphere.js` 分别绘制。

使用 Node.js 24，在项目目录运行：

```powershell
npm.cmd ci
npm.cmd run dev
```

开发预览使用终端打印的地址。退出开发服务后运行 `npm.cmd run build` 更新 `dist/`。

## 首屏操作

鼠标划过水面会激起细波，点击或轻触会产生较强的波纹。点到少年会触发光环。双击或快速双点场景会召唤海豚，首屏闲置约 12 秒会出现鲸鸣光波。向下滚动可观看巨鲸穿云，再进入正文。右上角提供昼夜切换和《星辰大海》播放控件。

《星辰大海》默认尝试有声循环播放。浏览器拦截时，在访客首次点击或轻触页面后开始播放。右上角可以手动关闭或重新开启，设置会随刷新保留。

## 旅程

顶部「旅程」直达时间轴。滚动、点击上一条或下一条，或在时间轴控件聚焦时按左右方向键，可以切换九段经历。点击图片可以查看原图，按 Esc 关闭。系统开启「减少动态效果」时，页面使用纵向时间轴。日期和文字在 `index.html` 中维护，原图和预览位于 `art/journey/`。

## 设计参考

首屏由 Motion 编排滚动，由 PixiJS 绘制二维场景。排版参考 AI Design Skills 的间距和文字规则。 [Motion](https://github.com/motiondivision/motion) · [PixiJS](https://github.com/pixijs/pixijs) · [AI Design Skills](https://github.com/elayadesign/ai-design-skills)
