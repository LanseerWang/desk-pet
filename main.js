const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const logFile = path.join(__dirname, 'error.log');

function log(msg) {
  fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
}

log('=== 启动 ===');

app.on('ready', () => {
  log('app ready!');

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  log(`屏幕: ${width}x${height}`);

  const win = new BrowserWindow({
    width: 400,
    height: 500,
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

  win.webContents.openDevTools();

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
