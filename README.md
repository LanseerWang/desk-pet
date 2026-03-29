# 🐾 桌宠伙伴 - Desk Pet

基于 Electron + Live2D 的桌面宠物应用，支持无限进化、AI 对话、成长陪伴。

## 功能

- ✅ Live2D 角色显示（眼睛跟随鼠标）
- ✅ 点击互动（随机台词 + 动作）
- ✅ 喂食 / 玩耍 / 摸头互动
- ✅ 心情 / 饱食度自动衰减
- ✅ 随机自言自语
- ✅ 陪伴天数记录
- ✅ 系统托盘菜单
- ✅ 透明无边框窗口

## 安装

```bash
npm install
```

> ⚠️ `live2dcubismcore.min.js` 需要单独从 [Live2D 官网](https://cubism.live2d.com/en/sdk-download/) 下载 Cubism SDK for Web，将 `Core/live2dcubismcore.min.js` 放到项目根目录。

## 运行

```bash
npm start
```

## 项目结构

```
desk-pet/
├── main.js                    ← Electron 主进程（窗口 + 托盘）
├── index.html                 ← 页面（UI + 样式）
├── app.js                     ← 核心逻辑（Live2D + 互动 + 状态）
├── live2dcubismcore.min.js    ← Live2D Cubism 4 核心运行时
├── kei_zh/                    ← Live2D 模型文件（示例）
└── package.json
```

## 技术栈

- **Electron** — 桌面应用框架
- **Pixi.js v7** — 2D 渲染
- **pixi-live2d-display** — Live2D Cubism 4 插件
- **Live2D Cubism 4** — 角色渲染引擎
