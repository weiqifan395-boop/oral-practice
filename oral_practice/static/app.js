/* ===== AI 英语口语陪练 —— 前端主逻辑 ===== */

// ---- 全局状态 ----
const state = {
  ws: null,
  sessionId: null,
  currentScene: null,
  isRecording: false,
  recognition: null,
  isSpeaking: false,
  scores: [],
  corrections: [],
};

// ---- DOM 引用 ----
const $ = (id) => document.getElementById(id);
const screens = {
  scene: $("scene-screen"),
  chat: $("chat-screen"),
  summary: $("summary-screen"),
};

// ---- 页面切换 ----
function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

// ==================== 场景选择 ====================

async function loadScenes() {
  try {
    const res = await fetch("/api/scenes");
    const data = await res.json();
    renderScenes(data.scenes);
  } catch (e) {
    $("scene-grid").innerHTML =
      '<div class="loading">⚠️ 加载失败，请确认服务已启动</div>';
  }
}

function renderScenes(scenes) {
  const grid = $("scene-grid");
  grid.innerHTML = "";
  const diffLabels = { beginner: "入门", intermediate: "进阶", advanced: "高级" };

  for (const [id, scene] of Object.entries(scenes)) {
    const card = document.createElement("div");
    card.className = "scene-card";
    card.innerHTML = `
      <span class="scene-icon">${scene.icon}</span>
      <h3>${scene.name}</h3>
      <p>${scene.description}</p>
      <span class="scene-difficulty ${scene.difficulty}">${diffLabels[scene.difficulty] || scene.difficulty}</span>
    `;
    card.addEventListener("click", () => startSession(id));
    grid.appendChild(card);
  }
}

async function startSession(scene) {
  state.currentScene = scene;
  state.scores = [];
  state.corrections = [];

  showScreen("chat");
  $("chat-messages").innerHTML = "";
  $("correction-panel").classList.add("hidden");
  $("correction-content").innerHTML = "";
  $("turn-counter").textContent = "轮次: 0";
  $("live-score").textContent = "综合: --";

  connectWebSocket();
}

// ==================== WebSocket ====================

function connectWebSocket() {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${proto}//${location.host}/ws`;
  state.ws = new WebSocket(wsUrl);

  state.ws.onopen = () => {
    state.ws.send(
      JSON.stringify({
        type: "start_session",
        scene: state.currentScene,
      })
    );
  };

  state.ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    handleWSMessage(msg);
  };

  state.ws.onclose = () => {
    console.log("WebSocket 断开");
  };

  state.ws.onerror = (err) => {
    console.error("WebSocket 错误", err);
    showToast("连接失败，请刷新页面重试");
  };
}

function handleWSMessage(msg) {
  switch (msg.type) {
    case "session_started":
      state.sessionId = msg.session_id;
      $("current-scene-badge").textContent = `${msg.scene_icon} ${msg.scene_name}`;
      break;

    case "ai_message":
      removeThinking();
      addMessage("assistant", msg.text, msg.turn, msg);
      handleCorrections(msg);
      handlePronunciation(msg);
      handleGrammar(msg);
      handleFluency(msg);
      updateLiveScore();
      if (msg.error) {
        showToast("⚠️ " + (msg.error_msg || msg.error));
      } else {
        speakText(msg.text);
      }
      break;

    case "thinking":
      if (msg.status) {
        addThinking();
      }
      break;

    case "session_summary":
      removeThinking();
      renderSummary(msg.summary);
      break;

    case "session_reset":
      state.sessionId = null;
      state.scores = [];
      state.corrections = [];
      break;

    case "error":
      removeThinking();
      showToast(msg.message);
      break;
  }
}

// ==================== 消息渲染 ====================

function addMessage(role, text, turn, meta) {
  const msgs = $("chat-messages");
  const div = document.createElement("div");
  div.className = `message ${role}`;

  const avatar = role === "user" ? "🧑" : "🤖";
  const metaHtml = buildMetaHtml(role, turn, meta);

  div.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div>
      <div class="message-bubble">${escapeHtml(text)}</div>
      ${metaHtml}
    </div>
  `;

  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;

  // 更新轮次
  if (role === "assistant") {
    $("turn-counter").textContent = `轮次: ${turn}`;
  }
}

function buildMetaHtml(role, turn, meta) {
  if (role !== "user" || !meta) return "";
  const parts = [];

  if (meta.pronunciation && meta.pronunciation.score !== undefined) {
    const s = meta.pronunciation.score;
    const cls = s >= 80 ? "high" : s >= 60 ? "mid" : "low";
    parts.push(
      `<span class="score-badge ${cls}">发音 ${s}</span>`
    );
  }
  if (meta.grammar && meta.grammar.accuracy !== undefined) {
    const a = meta.grammar.accuracy;
    const cls = a >= 80 ? "high" : a >= 60 ? "mid" : "low";
    parts.push(`<span class="score-badge ${cls}">语法 ${a}%</span>`);
  }
  if (meta.fluency && meta.fluency.wpm) {
    parts.push(
      `<span class="score-badge">${meta.fluency.wpm} wpm</span>`
    );
  }

  return parts.length ? `<div class="message-meta">${parts.join("")}</div>` : "";
}

function addThinking() {
  const msgs = $("chat-messages");
  removeThinking();
  const div = document.createElement("div");
  div.className = "message assistant";
  div.id = "thinking-msg";
  div.innerHTML = `
    <div class="message-avatar">🤖</div>
    <div class="message-bubble">
      <div class="thinking-dots">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeThinking() {
  const el = document.getElementById("thinking-msg");
  if (el) el.remove();
}

// ==================== 纠错处理 ====================

function handleCorrections(msg) {
  if (!msg.corrections || msg.corrections.length === 0) return;

  state.corrections.push(...msg.corrections);
  const panel = $("correction-panel");
  const content = $("correction-content");

  panel.classList.remove("hidden");

  for (const corr of msg.corrections) {
    const item = document.createElement("div");
    item.className = "correction-item";
    item.innerHTML = `
      <div>
        <span class="original">${escapeHtml(corr.original)}</span>
        ${corr.corrected ? ` → <span class="corrected">${escapeHtml(corr.corrected)}</span>` : ""}
      </div>
      ${corr.explanation ? `<div class="explanation">💡 ${escapeHtml(corr.explanation)}</div>` : ""}
    `;
    content.appendChild(item);
  }

  $("correction-title").textContent = `📝 实时纠错 (${state.corrections.length})`;
}

function handlePronunciation(msg) {
  if (!msg.pronunciation) return;
  state.scores.push({
    type: "pronunciation",
    score: msg.pronunciation.score,
  });
}

function handleGrammar(msg) {
  if (!msg.grammar) return;
  state.scores.push({
    type: "grammar",
    score: msg.grammar.accuracy,
  });
}

function handleFluency(msg) {
  if (!msg.fluency) return;
  state.scores.push({
    type: "fluency",
    score: Math.min(100, msg.fluency.wpm),
  });
}

function updateLiveScore() {
  if (state.scores.length === 0) return;
  const avg = Math.round(
    state.scores.reduce((a, b) => a + b.score, 0) / state.scores.length
  );
  $("live-score").textContent = `综合: ${avg}`;
  $("live-score").style.color =
    avg >= 80 ? "var(--success)" : avg >= 60 ? "var(--warning)" : "var(--danger)";
}

// ==================== 语音合成 (TTS) ====================

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  // 避免重复朗读
  if (state.isSpeaking) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.95;
  utterance.pitch = 1.0;

  // 尝试选择英语声音
  const voices = window.speechSynthesis.getVoices();
  const enVoice = voices.find(
    (v) => v.lang.startsWith("en") && v.name.includes("Female")
  ) || voices.find((v) => v.lang.startsWith("en"));

  if (enVoice) utterance.voice = enVoice;

  state.isSpeaking = true;
  utterance.onend = () => {
    state.isSpeaking = false;
  };
  utterance.onerror = () => {
    state.isSpeaking = false;
  };

  window.speechSynthesis.speak(utterance);
}

// ==================== 语音识别 (STT) ====================

function initSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    $("btn-mic").style.display = "none";
    $("voice-hint").textContent = "⚠️ 当前浏览器不支持语音输入，请使用文字输入";
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";
  let startTime = Date.now();

  recognition.onresult = (event) => {
    let interim = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalTranscript += result[0].transcript + " ";
      } else {
        interim += result[0].transcript;
      }
    }

    $("text-input").value = finalTranscript + interim;
    $("voice-status-text").textContent = interim ? "聆听中: " + interim : "正在聆听...";
  };

  recognition.onerror = (event) => {
    console.error("语音识别错误", event.error);
    if (event.error === "no-speech") {
      $("voice-status-text").textContent = "未检测到语音，请再试一次";
    } else if (event.error === "not-allowed") {
      showToast("请允许麦克风权限");
      stopRecording();
    }
  };

  recognition.onend = () => {
    if (state.isRecording) {
      // 如果是持续模式且仍在录音，重新启动
      try {
        recognition.start();
      } catch (e) {
        // 忽略重复启动错误
      }
    }
  };

  return recognition;
}

function toggleRecording() {
  if (state.isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  if (!state.recognition) {
    state.recognition = initSpeechRecognition();
  }
  if (!state.recognition) return;

  try {
    state.recognition.start();
    state.isRecording = true;
    $("btn-mic").classList.add("recording");
    $("voice-indicator").classList.remove("hidden");
    $("voice-status-text").textContent = "正在聆听...";
    $("voice-hint").textContent = "🔴 正在录音，说完后再次点击 🎤 结束";
  } catch (e) {
    console.error("启动语音识别失败", e);
    showToast("语音启动失败，请重试");
  }
}

function stopRecording() {
  if (state.recognition) {
    try {
      state.recognition.stop();
    } catch (e) {
      // 忽略
    }
  }

  state.isRecording = false;
  $("btn-mic").classList.remove("recording");
  $("voice-indicator").classList.add("hidden");
  $("voice-hint").textContent = "点击 🎤 开始语音输入，说完后再点一次结束";

  // 自动发送输入的文字
  const text = $("text-input").value.trim();
  if (text) {
    sendUserMessage(text);
    $("text-input").value = "";
  }
}

// ==================== 消息发送 ====================

function sendUserMessage(text) {
  if (!text.trim()) return;
  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
    showToast("连接已断开，请返回重新开始");
    return;
  }

  // 关闭 TTS
  window.speechSynthesis?.cancel();
  state.isSpeaking = false;

  // 显示用户消息
  addMessage("user", text, 0, null);

  // 发送到服务器
  state.ws.send(
    JSON.stringify({
      type: "user_message",
      text: text,
      audio_duration: estimateAudioDuration(text),
    })
  );
}

function estimateAudioDuration(text) {
  // 估算：平均每分钟 130 词
  const words = text.split(/\s+/).length;
  return (words / 130) * 60;
}

// ==================== 结束会话 ====================

function endSession() {
  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) return;

  if (state.isRecording) stopRecording();
  window.speechSynthesis?.cancel();

  state.ws.send(JSON.stringify({ type: "end_session" }));

  setTimeout(() => {
    showScreen("summary");
    $("summary-container").innerHTML =
      '<div class="loading">正在生成课后总结...</div>';
  }, 500);
}

// ==================== 总结渲染 ====================

function renderSummary(summary) {
  showScreen("summary");
  const container = $("summary-container");

  const s = summary;
  const b = s.breakdown || {};

  const overallScore = s.overall_score || 0;
  const scoreColor =
    overallScore >= 80 ? "var(--success)" : overallScore >= 60 ? "var(--warning)" : "var(--danger)";

  let html = `
    <h2>📊 课后总结报告</h2>

    <div class="overall-score-circle" style="border-color: ${scoreColor}">
      <div class="overall-score-number" style="color: ${scoreColor}">${overallScore}</div>
      <div class="overall-score-label">综合评分</div>
    </div>

    <div class="breakdown-grid">
      ${renderBreakdownItem("发音", b.pronunciation)}
      ${renderBreakdownItem("语法", b.grammar)}
      ${renderBreakdownItem("流利度", b.fluency)}
      ${renderBreakdownItem("词汇", b.vocabulary)}
      ${renderBreakdownItem("互动", b.interaction)}
    </div>
  `;

  // 优势
  if (s.strengths && s.strengths.length) {
    html += `<div class="summary-section">
      <h4>✅ 你的优势</h4>
      <ul>${s.strengths.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </div>`;
  }

  // 待改进
  if (s.weaknesses && s.weaknesses.length) {
    html += `<div class="summary-section">
      <h4>🎯 待改进</h4>
      <ul>${s.weaknesses.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </div>`;
  }

  // 关键错误
  if (s.key_mistakes && s.key_mistakes.length) {
    html += `<div class="summary-section">
      <h4>🔍 关键错误</h4>
      ${s.key_mistakes
        .map(
          (m) => `
        <div class="mistake-item">
          <div><span class="m-original">${escapeHtml(m.mistake)}</span> → <span class="m-correction">${escapeHtml(m.correction)}</span></div>
          <div class="m-rule">${escapeHtml(m.rule)}</div>
        </div>`
        )
        .join("")}
    </div>`;
  }

  // 练习建议
  if (s.practice_tips && s.practice_tips.length) {
    html += `<div class="summary-section">
      <h4>💪 练习建议</h4>
      <ul>${s.practice_tips.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </div>`;
  }

  // 鼓励
  if (s.encouragement) {
    html += `<div class="encouragement">🌟 ${escapeHtml(s.encouragement)}</div>`;
  }

  // 统计
  if (s.session_stats) {
    const st = s.session_stats;
    html += `<div class="summary-section" style="margin-top:20px; text-align:center; color:var(--text-muted); font-size:0.8rem;">
      ${st.scene} · ${st.total_turns} 轮对话 · ${st.total_corrections} 次纠错 · 均发音 ${st.avg_pronunciation_score}
    </div>`;
  }

  container.innerHTML = html;
}

function renderBreakdownItem(label, data) {
  if (!data) return "";
  const score = data.score || 0;
  const cls = score >= 80 ? "var(--success)" : score >= 60 ? "var(--warning)" : "var(--danger)";
  return `
    <div class="breakdown-item">
      <div class="label">${label}</div>
      <div class="value" style="color:${cls}">${score}</div>
      <div class="comment">${escapeHtml(data.comment || "")}</div>
    </div>`;
}

// ==================== 工具函数 ====================

function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3000);
}

// ==================== 事件绑定 ====================

$("btn-mic").addEventListener("click", toggleRecording);
$("btn-send").addEventListener("click", () => {
  const text = $("text-input").value.trim();
  if (text) {
    if (state.isRecording) stopRecording();
    sendUserMessage(text);
    $("text-input").value = "";
  }
});
$("text-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const text = $("text-input").value.trim();
    if (text) {
      if (state.isRecording) stopRecording();
      sendUserMessage(text);
      $("text-input").value = "";
    }
  }
});
$("btn-end").addEventListener("click", endSession);
$("btn-close-correction").addEventListener("click", () => {
  $("correction-panel").classList.add("hidden");
});
$("btn-back").addEventListener("click", () => {
  if (state.ws) {
    state.ws.send(JSON.stringify({ type: "reset_session" }));
    state.ws.close();
  }
  if (state.isRecording) stopRecording();
  window.speechSynthesis?.cancel();
  showScreen("scene");
});
$("btn-new-session").addEventListener("click", () => {
  if (state.currentScene) {
    startSession(state.currentScene);
  } else {
    showScreen("scene");
  }
});
$("btn-back-scenes").addEventListener("click", () => {
  showScreen("scene");
});

// 预加载语音列表
if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

// ==================== 健康检查 ====================
async function checkApiReady() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    if (!data.api_ready && data.api_warning) {
      showToast("⚠️ " + data.api_warning);
    }
  } catch (e) {}
}

// ==================== 启动 ====================
checkApiReady();
loadScenes();


