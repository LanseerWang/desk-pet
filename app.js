// ============================================================
// 桌宠核心逻辑 — app.js
// ============================================================

const path = require('path');

// --- Live2D 注册 ---
const { Live2DModel } = PIXI.live2d;

// 模型路径
const MODEL_PATH = path.resolve(__dirname, 'kei_zh/kei_basic_free/runtime/kei_basic_free.model3.json');

// --- 全局状态 ---
const state = {
  mood: 100,      // 心情 0-100
  hunger: 80,     // 饱食 0-100
  days: 1,        // 陪伴天数
  model: null,    // Live2D 模型实例
  lastInteract: Date.now(),
};

// --- 初始化 Pixi ---
const app = new PIXI.Application({
  width: 400,
  height: 500,
  backgroundAlpha: 0,  // 透明背景
  resolution: window.devicePixelRatio || 1,
  autoDensity: true,
});

document.getElementById('canvas-container').appendChild(app.view);

// --- 加载 Live2D 模型 ---
async function loadModel() {
  try {
    const model = await Live2DModel.from(MODEL_PATH, { autoInteract: false });
    state.model = model;

    // 调整大小和位置
    model.anchor.set(0.5, 0.5);
    model.x = app.screen.width / 2;
    model.y = app.screen.height / 2;
    const scale = Math.min(app.screen.width / model.width, app.screen.height * 0.7 / model.height);
    model.scale.set(scale);

    app.stage.addChild(model);

    // 鼠标跟踪（眼睛跟随）
    app.view.addEventListener('mousemove', (e) => {
      const rect = app.view.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * 2 - 1;
      const y = (e.clientY - rect.top) / rect.height * 2 - 1;
      model.focus(x * 0.5, -y * 0.5);
    });

    // 点击模型 → 播放随机动作
    model.interactive = true;
    model.buttonMode = true;
    model.on('pointertap', () => {
      playRandomMotion();
      speak(getRandomText('tap'));
      state.mood = Math.min(100, state.mood + 3);
      updateStatus();
    });

    // 加载成功提示
    speak('你好呀～我是你的小伙伴！');
    console.log('✅ Live2D 模型加载成功');

  } catch (err) {
    console.error('❌ 模型加载失败:', err);
    // 在页面上显示错误
    const text = new PIXI.Text('模型加载失败\n请检查模型文件路径', {
      fontSize: 16,
      fill: '#ff6666',
      align: 'center',
    });
    text.anchor.set(0.5);
    text.x = app.screen.width / 2;
    text.y = app.screen.height / 2;
    app.stage.addChild(text);
  }
}

// --- 播放随机动作 ---
function playRandomMotion() {
  if (!state.model) return;

  const manager = state.model.internalModel.motionManager;
  const motions = state.model.settings.motions;

  if (!motions) return;

  // 获取所有可用的动作
  const allMotions = [];
  for (const [group, motionList] of Object.entries(motions)) {
    for (const motion of motionList) {
      allMotions.push({ group, motion });
    }
  }

  if (allMotions.length === 0) return;

  // 随机选一个
  const { group, motion } = allMotions[Math.floor(Math.random() * allMotions.length)];

  try {
    manager.startMotion(group, motion.Sound ? Math.floor(Math.random() * 3) : 0);
  } catch (e) {
    // 静默失败
  }
}

// --- 对话气泡 ---
let speechTimer = null;

function speak(text) {
  const bubble = document.getElementById('speech-bubble');
  bubble.textContent = text;
  bubble.classList.add('show');

  if (speechTimer) clearTimeout(speechTimer);
  speechTimer = setTimeout(() => {
    bubble.classList.remove('show');
  }, 3000);
}

// --- 随机台词 ---
const LINES = {
  tap: [
    '嘿嘿，你在戳我呀～',
    '好痒！',
    '想我了吗？',
    '再戳一下嘛～',
    '你好你好！',
    '干嘛呀～',
  ],
  feed: [
    '好吃好吃！谢谢你～',
    '饱了饱了～',
    '我想吃别的……',
    '嗯嗯，真香！',
  ],
  play: [
    '好开心呀！',
    '再来再来！',
    '我好喜欢和你玩！',
    '嘻嘻～',
  ],
  pet: [
    '好舒服呀……',
    '不要停！',
    '嗯……被摸头了～',
    '嘿嘿，好幸福～',
  ],
  chat: [
    '今天过得怎么样呀？',
    '有什么想跟我说的吗？',
    '我一直在哦～',
    '你知道吗，我最喜欢你了！',
  ],
  idle: [
    '……（打了个哈欠）',
    '今天天气真好呀～',
    '你在忙什么呢？',
    '好无聊呀，陪我玩嘛～',
    '嘿嘿……',
  ],
  hungry: [
    '肚子好饿……',
    '有好吃的吗？',
    '我想吃东西了……',
  ],
  sad: [
    '你怎么不理我呀……',
    '好想你……',
    '来陪我嘛～',
  ],
};

function getRandomText(type) {
  const lines = LINES[type] || LINES.idle;
  return lines[Math.floor(Math.random() * lines.length)];
}

// --- 交互动作 ---
function doAction(type) {
  switch (type) {
    case 'feed':
      state.hunger = Math.min(100, state.hunger + 20);
      state.mood = Math.min(100, state.mood + 5);
      speak(getRandomText('feed'));
      playRandomMotion();
      break;

    case 'play':
      state.mood = Math.min(100, state.mood + 15);
      state.hunger = Math.max(0, state.hunger - 5);
      speak(getRandomText('play'));
      playRandomMotion();
      break;

    case 'chat':
      speak(getRandomText('chat'));
      playRandomMotion();
      break;

    case 'pet':
      state.mood = Math.min(100, state.mood + 10);
      speak(getRandomText('pet'));
      break;
  }
  updateStatus();
  state.lastInteract = Date.now();
}

// --- 更新状态显示 ---
function updateStatus() {
  document.getElementById('mood').textContent = Math.round(state.mood);
  document.getElementById('hunger').textContent = Math.round(state.hunger);
  document.getElementById('days').textContent = state.days;
}

// --- 自动衰减（每分钟） ---
setInterval(() => {
  state.hunger = Math.max(0, state.hunger - 1);
  state.mood = Math.max(0, state.mood - 0.5);
  updateStatus();

  // 饿了
  if (state.hunger < 30 && Math.random() > 0.5) {
    speak(getRandomText('hungry'));
  }

  // 伤心了
  if (state.mood < 30 && Math.random() > 0.5) {
    speak(getRandomText('sad'));
  }
}, 60000);

// --- 随机自言自语（每5-15分钟） ---
function randomIdle() {
  const delay = (5 + Math.random() * 10) * 60 * 1000;
  setTimeout(() => {
    if (Date.now() - state.lastInteract > 120000) {
      speak(getRandomText('idle'));
      playRandomMotion();
    }
    randomIdle();
  }, delay);
}

// --- 陪伴天数计算 ---
function checkNewDay() {
  const saved = localStorage.getItem('desk-pet-last-date');
  const today = new Date().toDateString();
  if (saved && saved !== today) {
    state.days++;
    localStorage.setItem('desk-pet-days', state.days);
    speak(`新的一天！我们一起加油吧～第 ${state.days} 天了哦！`);
  }
  localStorage.setItem('desk-pet-last-date', today);
}

// 加载天数
const savedDays = localStorage.getItem('desk-pet-days');
if (savedDays) state.days = parseInt(savedDays);

// --- IPC 监听（托盘菜单动作）---
const { ipcRenderer } = require('electron');
ipcRenderer.on('action', (event, type) => {
  doAction(type);
});

// --- 启动 ---
loadModel();
checkNewDay();
randomIdle();
updateStatus();
