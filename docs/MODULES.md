# 模块划分

| 模块 | 文件 | 说明 |
|---|---|---|
| scene | `src/scene/*` | 3D 场景：粒子树、彩球/礼盒/星星、飘雪、照片 |
| ui | `src/ui/*`, `src/styles.css` | 底部按钮栏、设置/相册/音乐面板 |
| controls | `src/lib/usePressControls.js`, `src/lib/gestures.js` | 鼠标/触屏长按双击、摄像头手势 |
| media | `src/lib/music.js`, `src/lib/photoStore.js` | 内置八音盒与本地音乐、照片存储（IndexedDB） |

共享（慎改）：`src/App.jsx`、`src/lib/settings.js`、`src/lib/device.js`、`vite.config.js`、`package.json`
