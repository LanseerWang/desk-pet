const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const fs = require('fs');

// 禁用 SSL 证书验证（用于连接本地自签名证书服务，如 Qwen3-ASR）
app.commandLine.appendSwitch('ignore-certificate-errors');
app.commandLine.appendSwitch('ignore-certificate-errors-spki-list');

// HTTP 代理配置（如需访问海外服务可启用）
// const PROXY = 'http://127.0.0.1:10811';
// if (!process.argv.includes('--no-proxy')) {
//   app.commandLine.appendSwitch('proxy-server', PROXY);
// }
const logFile = path.join(__dirname, 'error.log');

function log(msg) {
  fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
}

log('=== 启动 ===');

// 处理证书错误（允许自签名证书）
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  log(`证书错误: ${url}`);
  event.preventDefault();
  callback(true); // 允许证书
});

app.on('ready', () => {
  log('app ready!');

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  log(`屏幕: ${width}x${height}`);

  const win = new BrowserWindow({
    width: 450,
    height: 650,
    x: width - 420,
    y: height - 520,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  win.loadFile('index.html').then(() => {
    log('页面加载完成');
  }).catch(err => {
    log(`页面加载失败: ${err.message}`);
  });

  // 开发时打开调试工具（生产环境可注释）
  // win.webContents.openDevTools();

  win.webContents.on('console-message', (event, level, msg) => {
    log(`[renderer] ${msg}`);
  });

  log('窗口创建完成');
});

app.on('window-all-closed', () => {
  // 不退出
});

process.on('uncaughtException', (err) => {
  log(`异常: ${err.message}\n${err.stack}`);
});
