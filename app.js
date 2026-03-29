// ============================================================
// 桌宠核心逻辑 - app.js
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
  width: 450,
  height: 650,
  backgroundAlpha: 0,  // 透明背景
  resolution: window.devicePixelRatio || 1,
  autoDensity: true,
});

document.getElementById('canvas-container').appendChild(app.view);

// --- 加载 Live2D 模型 ---
async function loadModel() {
  try {
    const model = await Live2DModel.from(MODEL_PATH, { 
      autoInteract: false,
      // 禁用音效播放
      sound: false
    });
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

    // 点击模型 → 播放随机动作（无音效）
    model.interactive = true;
    model.buttonMode = true;
    model.on('pointertap', () => {
      playRandomMotion();
      speak(getRandomText('tap'));
      state.mood = Math.min(100, state.mood + 3);
      updateStatus();
    });

    // 注意：音效已在模型 JSON 配置中移除，无需额外禁用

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

// --- 播放随机动作（只做动画，已禁用音效） ---
function playRandomMotion() {
  if (!state.model) return;

  try {
    const internalModel = state.model.internalModel;
    const motions = internalModel?.settings?.motions;

    if (!motions) return;

    const allMotions = [];
    for (const [group, motionList] of Object.entries(motions)) {
      for (let i = 0; i < motionList.length; i++) {
        allMotions.push({ group, motion: motionList[i], index: i });
      }
    }

    if (allMotions.length === 0) return;

    const target = allMotions[Math.floor(Math.random() * allMotions.length)];
    
    // 明确禁用音效：传递 sound: false 参数
    internalModel.motionManager.startMotion(target.group, target.index, undefined, {
      sound: false
    });
  } catch (e) {
    console.log('playRandomMotion 错误:', e.message);
  }
}

// --- 对话气泡 ---
let speechTimer = null;

function speak(text) {
  const bubble = document.getElementById('speech-bubble');
  bubble.textContent = text;
  bubble.classList.add('show');

  // 延长显示时间（AI回复通常较长，给用户更多阅读时间）
  if (speechTimer) clearTimeout(speechTimer);
  
  // 根据文本长度动态调整显示时间
  const displayTime = Math.max(3000, text.length * 200); // 至少3秒，每字200ms
  speechTimer = setTimeout(() => {
    bubble.classList.remove('show');
  }, Math.min(displayTime, 10000)); // 最多显示10秒
}

// --- 随机台词 ---
const LINES = {
  tap: [
    '哎呀，你在戳我哦～',
    '好痒！',
    '想我了吗？',
    '再戳一下哦～',
    '你好你好！',
    '干嘛呀～',
  ],
  feed: [
    '好吃好吃！谢谢你～',
    '饱了饱了～',
    '我想吃别的……',
    '嗯～真香！',
  ],
  play: [
    '好开心哦！',
    '再来再来！',
    '我好喜欢和你玩！',
    '嘿嘿～',
  ],
  pet: [
    '好舒服哦……',
    '不要停！',
    '嗯……被摸头了',
    '哎呀，好幸福～',
  ],
  chat: [
    '今天过得怎么样呢～',
    '有什么想跟我说的吗？',
    '我一直在哦～',
    '你知道吗，我最喜欢你了！',
  ],
  idle: [
    '……（打了个哈欠）',
    '今天天气真好呀～',
    '你在忙什么呢？',
    '好无聊啊，陪我玩呗～',
    '哎呀……',
  ],
  hungry: [
    '肚子好饿……',
    '有好吃吃的吗？',
    '我想吃东西了……',
  ],
  sad: [
    '你怎么不理我哦……',
    '好想你……',
    '来陪我哦～',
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

// --- IPC 监听（托盘菜单动作） ---
const { ipcRenderer } = require('electron');
ipcRenderer.on('action', (event, type) => {
  doAction(type);
});

// ============================================================
// ASR 语音识别模块（硅基流动 SenseVoiceSmall）
// 实时流式模式：每 2.5 秒发送一段音频进行识别
// 自适应错误处理：遇到500错误自动增加间隔
// ============================================================

// AI对话接口配置
const AI_CONFIG = {
  apiUrl: 'http://127.0.0.1:8000/chat/stream',
  enabled: true,        // 是否启用AI对话（可手动关闭）
  timeout: 30000,       // 请求超时时间（30秒）
};

const ASR_CONFIG = require('./config.json');
const ASR = {
  apiUrl: ASR_CONFIG.asr.apiUrl,
  targetSampleRate: ASR_CONFIG.asr.sampleRate || 16000,
  isListening: false,
  audioStream: null,
  audioContext: null,
  analyser: null,
  source: null,
  processor: null,
  sessionId: null,
  audioBuffer: new Float32Array(0),
  CHUNK_MS: 200,            // 每200ms发送一次音频块
  SENTENCE_PAUSE: 1500,     // 1.5秒无新文本认为句子结束（依赖ASR的VAD）
  lastTextTime: 0,          // 上次文本变化的时间
  lastTextLength: 0,
  currentText: '',
  isUserSpeaking: false,
  isProcessingSentence: false,
  debugMode: true,
};

// 初始化语音识别
function initASR() {
  ASR.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  ASR.analyser = ASR.audioContext.createAnalyser();
  ASR.analyser.fftSize = 512;
  console.log('✅ ASR 语音识别初始化成功（Qwen3-ASR 多轮对话模式）');
  updateDebug('status', '已就绪，点击🎙️开始');
}

// 切换语音监听
function toggleMic() {
  if (ASR.isListening) {
    stopListening();
  } else {
    startListening();
  }
}

// 开始持续监听
async function startListening() {
  try {
    const btn = document.getElementById('mic-btn');

    // 请求麦克风权限（启用噪声抑制和回声消除）
    ASR.audioStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,      // 回声消除
        noiseSuppression: true,       // 噪声抑制
        autoGainControl: true,        // 自动增益控制
        highPassFilter: true,         // 高通滤波器（过滤低频噪声）
        sampleRate: 16000,            // 采样率（部分浏览器支持）
      }
    });

    console.log('✅ 麦克风已启用（噪声抑制 + 回声消除 + 自动增益）');

    // 创建音频上下文和分析器
    ASR.source = ASR.audioContext.createMediaStreamSource(ASR.audioStream);
    ASR.source.connect(ASR.analyser);

    // 创建 ScriptProcessor 处理音频
    const bufferSize = 4096;
    ASR.processor = ASR.audioContext.createScriptProcessor(bufferSize, 1, 1);
    ASR.source.connect(ASR.processor);
    ASR.processor.connect(ASR.audioContext.destination);

    // 开始识别会话
    const startResponse = await fetch(`${ASR.apiUrl}/api/start`, {
      method: 'POST'
    });

    if (!startResponse.ok) {
      throw new Error('无法启动识别会话');
    }

    const startData = await startResponse.json();
    ASR.sessionId = startData.session_id;
    console.log('✅ 识别会话已启动:', ASR.sessionId);

    // 音频处理回调
    ASR.processor.onaudioprocess = async (event) => {
      if (!ASR.isListening) return;

      const inputData = event.inputBuffer.getChannelData(0);

      // 重采样到 16kHz
      const resampled = resampleAudio(inputData, ASR.audioContext.sampleRate, ASR.targetSampleRate);

      // 累积音频数据
      ASR.audioBuffer = concatFloat32(ASR.audioBuffer, resampled);

      // 检查是否需要发送音频块
      const chunkSamples = Math.round(ASR.targetSampleRate * (ASR.CHUNK_MS / 1000));
      if (ASR.audioBuffer.length >= chunkSamples) {
        const chunk = ASR.audioBuffer.slice(0, chunkSamples);
        ASR.audioBuffer = ASR.audioBuffer.slice(chunkSamples);
        await sendAudioChunk(chunk);
      }
    };

    ASR.isListening = true;
    ASR.lastTextTime = Date.now();
    ASR.isUserSpeaking = false;
    ASR.currentText = '';
    ASR.lastTextLength = 0;
    ASR.isProcessingSentence = false;
    ASR.audioBuffer = new Float32Array(0);

    btn.classList.add('recording');
    btn.textContent = '🔴 多轮对话中';
    updateDebug('status', '多轮对话中（说完即回复）');
    updateDebug('interim', '🎤 请说话...');
    speak('我在听哦，想说啥就说吧～');

    // 启动音量显示和句子检测
    monitorAudio();

  } catch (err) {
    console.error('启动失败:', err.message);
    updateDebug('status', `启动失败: ${err.message}`);
    speak('唔，我好像听不到你的声音……');
    await stopListening();
  }
}

// 重采样音频
function resampleAudio(inputData, inputSampleRate, outputSampleRate) {
  if (inputSampleRate === outputSampleRate) {
    return inputData;
  }

  const ratio = inputSampleRate / outputSampleRate;
  const outputLength = Math.floor(inputData.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const inputIndex = Math.floor(i * ratio);
    output[i] = inputData[inputIndex];
  }

  return output;
}

// 拼接 Float32Array
function concatFloat32(a, b) {
  const result = new Float32Array(a.length + b.length);
  result.set(a, 0);
  result.set(b, a.length);
  return result;
}

// 发送音频块
async function sendAudioChunk(chunk) {
  if (!ASR.sessionId) return;

  try {
    const response = await fetch(
      `${ASR.apiUrl}/api/chunk?session_id=${encodeURIComponent(ASR.sessionId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: chunk.buffer
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    if (result.text && result.text !== ASR.currentText) {
      // 文本有变化，说明检测到语音（利用 ASR 的 VAD）
      ASR.currentText = result.text;
      ASR.lastTextTime = Date.now(); // 更新文本变化时间
      
      if (!ASR.isUserSpeaking) {
        ASR.isUserSpeaking = true;
        console.log('🎤 ASR 检测到语音:', result.text);
      }
      
      updateDebug('final', result.text);
      updateDebug('interim', result.language ? `语言: ${result.language}` : '正在说话...');
    }

  } catch (err) {
    console.error('发送音频块失败:', err.message);
  }
}

// 监听句子结束（基于 ASR 识别结果，不再使用音量判断）
function monitorAudio() {
  if (!ASR.isListening) return;

  const now = Date.now();
  const textIdleTime = now - ASR.lastTextTime;

  // 检测句子结束：文本长时间无变化（依赖 ASR 的 VAD 判断）
  if (ASR.isUserSpeaking && textIdleTime > ASR.SENTENCE_PAUSE && !ASR.isProcessingSentence) {
    console.log(`🔇 ASR 无新文本 ${(textIdleTime/1000).toFixed(1)}秒，检测到句子结束...`);
    updateDebug('interim', '🔇 句子结束，生成回复中...');
    
    // 处理句子
    processSentenceEnd();
  } else if (!ASR.isUserSpeaking) {
    // 未检测到语音，显示等待状态
    updateDebug('interim', `🎤 等待说话中...`);
  } else {
    // 正在说话，显示文本空闲时间
    updateDebug('interim', `💬 正在说话 (空闲${(textIdleTime/1000).toFixed(1)}秒)`);
  }

  ASR.monitorTimer = setTimeout(monitorAudio, 200); // 降低检测频率到200ms
}

// 处理句子结束
async function processSentenceEnd() {
  const startTime = Date.now();
  ASR.isProcessingSentence = true;
  ASR.isUserSpeaking = false;

  // 检查是否有新文本（避免重复发送）
  const newText = ASR.currentText.substring(ASR.lastTextLength).trim();
  
  if (newText && newText.length > 0) {
    console.log(`💬 [${Date.now() - startTime}ms] 检测到新句子:`, newText);
    
    // 更新已处理的文本长度
    ASR.lastTextLength = ASR.currentText.length;
    
    const aiStartTime = Date.now();
    console.log(`🚀 [${Date.now() - startTime}ms] 开始调用 AI...`);
    
    // 发送到 AI（不结束 ASR 会话）
    await handleUserSpeech(newText);
    
    const aiDuration = Date.now() - aiStartTime;
    console.log(`✅ [${Date.now() - startTime}ms] AI 回复完成 (AI耗时: ${aiDuration}ms)，继续监听...`);
    updateDebug('status', '多轮对话中（想说就说）');
  } else {
    console.log(`⏭️ [${Date.now() - startTime}ms] 无新文本，继续监听`);
  }

  // 重置处理状态
  ASR.isProcessingSentence = false;
}

// 停止监听（手动点击停止）
async function stopListening() {
  ASR.isListening = false;

  if (ASR.monitorTimer) {
    clearTimeout(ASR.monitorTimer);
    ASR.monitorTimer = null;
  }

  // 断开音频处理
  if (ASR.processor) {
    ASR.processor.disconnect();
    ASR.processor.onaudioprocess = null;
    ASR.processor = null;
  }

  if (ASR.source) {
    ASR.source.disconnect();
    ASR.source = null;
  }

  // 结束识别会话
  if (ASR.sessionId) {
    try {
      const response = await fetch(
        `${ASR.apiUrl}/api/finish?session_id=${encodeURIComponent(ASR.sessionId)}`,
        { method: 'POST' }
      );

      if (response.ok) {
        const result = await response.json();
        
        if (result.text) {
          // 检查是否有未处理的新文本
          const newText = result.text.substring(ASR.lastTextLength).trim();
          
          if (newText && newText.length > 0) {
            updateDebug('final', result.text);
            addHistory(newText);
            console.log('💬 停止前的最后文本:', newText);
            
            // 发送到 AI
            await handleUserSpeech(newText);
          }
        }
      }
    } catch (err) {
      console.error('结束识别失败:', err.message);
    }

    ASR.sessionId = null;
  }

  // 清理音频流
  if (ASR.audioStream) {
    ASR.audioStream.getTracks().forEach(track => track.stop());
    ASR.audioStream = null;
  }

  const btn = document.getElementById('mic-btn');
  btn.classList.remove('recording');
  btn.textContent = '🎙️ 语音';
  updateDebug('status', '已停止');
  updateDebug('interim', '...');
}

// 处理用户语音输入
async function handleUserSpeech(text) {
  console.log('💬 用户说:', text);
  
  // 如果启用了AI对话，发送到AI接口
  if (AI_CONFIG.enabled) {
    await sendToAI(text);
  } else {
    // 使用简单关键词响应（备用方案）
    simpleKeywordResponse(text);
  }
  
  state.lastInteract = Date.now();
}

// 发送到AI对话接口（流式）
async function sendToAI(userInput) {
  const startTime = Date.now();
  try {
    updateDebug('status', 'AI思考中...');
    speak('🤔 让我想想...');
    
    console.log(`🌐 [${Date.now() - startTime}ms] 发送请求到 AI:`, userInput.substring(0, 50));
    
    const requestStart = Date.now();
    const response = await fetch(AI_CONFIG.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_id: 'desk-pet-user',
        user_input: userInput,
        debug: false
      }),
    });

    console.log(`📡 [${Date.now() - startTime}ms] 收到响应头 (请求耗时: ${Date.now() - requestStart}ms)`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    // 处理流式响应 (text/event-stream)
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullReply = '';
    let buffer = '';
    let firstChunkTime = null;
    let chunkCount = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        console.log(`✅ [${Date.now() - startTime}ms] 流式传输结束`);
        break;
      }

      chunkCount++;
      if (!firstChunkTime) {
        firstChunkTime = Date.now();
        console.log(`📦 [${Date.now() - startTime}ms] 收到第一个数据块 (首字节: ${firstChunkTime - requestStart}ms)`);
      }

      buffer += decoder.decode(value, { stream: true });
      
      // 处理缓冲区中的完整行
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6).trim();
          
          if (data === '[DONE]') {
            console.log(`✅ [${Date.now() - startTime}ms] AI回复完成 (${chunkCount}个数据块): ${fullReply}`);
            break;
          }

          try {
            const json = JSON.parse(data);
            if (json.content) {
              fullReply += json.content;
              // 实时显示（逐字显示效果）
              updateDebug('final', `AI: ${fullReply}`);
              // 每个字都更新气泡（实现打字机效果）
              speak(fullReply);
            }
          } catch (e) {
            // JSON解析失败，忽略
          }
        }
      }
    }

    // 显示完整回复
    if (fullReply) {
      speak(fullReply); // 显示完整AI回复
      addHistory(`🤖 ${fullReply}`);
      playRandomMotion();
      
      const totalDuration = Date.now() - startTime;
      console.log(`📊 性能总结:
  - 请求耗时: ${requestStart ? (firstChunkTime - requestStart) : 'N/A'}ms
  - 首字节时间: ${firstChunkTime ? (firstChunkTime - requestStart) : 'N/A'}ms
  - 流式传输: ${Date.now() - firstChunkTime}ms
  - 总耗时: ${totalDuration}ms
  - 数据块数: ${chunkCount}
  - 回复长度: ${fullReply.length}字`);
      
      // 根据回复内容调整心情
      if (fullReply.includes('开心') || fullReply.includes('高兴') || fullReply.includes('棒')) {
        state.mood = Math.min(100, state.mood + 5);
        updateStatus();
      }
    } else {
      simpleKeywordResponse(userInput);
    }

    updateDebug('status', '实时流式识别中...');

  } catch (err) {
    console.log('❌ AI接口调用失败:', err.message);
    updateDebug('status', `AI错误: ${err.message}`);
    addHistory(`[AI错误] ${err.message}`);
    
    // AI接口失败，使用简单关键词响应
    simpleKeywordResponse(userInput);
  }
}

// 简单关键词响应（备用方案）
function simpleKeywordResponse(text) {
  const t = text.toLowerCase();

  if (t.includes('你好') || t.includes('嗨') || t.includes('哈喽')) {
    speak('你好呀！见到你真开心～');
    playRandomMotion();
  } else if (t.includes('吃饭') || t.includes('饿了') || t.includes('喂') || t.includes('食物')) {
    speak('我也想吃！快喂我呗～');
    playRandomMotion();
  } else if (t.includes('开心') || t.includes('高兴') || t.includes('快乐')) {
    speak('开心！你开心我就开心！');
    state.mood = Math.min(100, state.mood + 5);
    updateStatus();
    playRandomMotion();
  } else if (t.includes('难过') || t.includes('伤心') || t.includes('不开心')) {
    speak('别难过哦，有我陪着你呢～');
    playRandomMotion();
  } else if (t.includes('名字') || t.includes('叫什么')) {
    speak('我还没有名字呢，你给我取一个吧！');
    playRandomMotion();
  } else if (t.includes('聪明') || t.includes('棒') || t.includes('厉害')) {
    speak('哎呀，被夸了好开心！');
    state.mood = Math.min(100, state.mood + 8);
    updateStatus();
    playRandomMotion();
  } else if (t.includes('再见') || t.includes('拜拜') || t.includes('bye')) {
    speak('再见～我会想你的！');
    playRandomMotion();
  } else {
    // 通用回复
    const replies = [
      '嗯嗯，我在听哦！',
      '哦？然后呢？',
      '你说得好有道理！',
      '嗯嗯，继续说呗～',
      '我虽然不太懂，但我认真在听！',
      '嘿嘿，你真有趣！',
    ];
    speak(replies[Math.floor(Math.random() * replies.length)]);
    playRandomMotion();
  }
}

// 调试面板更新
function updateDebug(type, text) {
  if (!ASR.debugMode) return;
  const el = document.getElementById(`debug-${type}`);
  if (el) el.textContent = text;
}

function addHistory(text) {
  if (!ASR.debugMode) return;
  const el = document.getElementById('debug-history');
  const time = new Date().toLocaleTimeString();
  const item = document.createElement('div');
  item.className = 'history-item';
  item.innerHTML = `<span class="history-time">${time}</span> ${text}`;
  el.prepend(item);
  // 最多保留 20 条
  while (el.children.length > 20) {
    el.removeChild(el.lastChild);
  }
}

// 暴露到全局（HTML onclick 需要）
window.toggleMic = toggleMic;

// 显示调试面板
if (ASR.debugMode) {
  const panel = document.getElementById('debug-panel');
  if (panel) panel.style.display = 'block';
  updateDebug('status', '等待 ASR 初始化...');
}

// --- 启动 ---
initASR();
loadModel();
checkNewDay();
randomIdle();
updateStatus();
