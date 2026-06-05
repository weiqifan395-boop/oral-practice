# 🎯 AI 英语口语陪练

零配置、纯前端的英语口语练习工具。打开即用，无需 API Key，无需安装。

## ✨ 特性

- **6 大场景**：求职面试、餐厅点餐、商务会议、旅行出行、日常闲聊、演讲演示
- **🎤 语音对话**：浏览器原生 Web Speech API，说完自动发送
- **🔊 TTS 朗读**：自动选英文女声，语速自然
- **📝 实时纠错**：内置常见语法规则检测（时态、主谓一致、中式英语等）
- **🎯 发音评分**：文本对比 + 编辑距离算法
- **📊 课后总结**：四维度评分 + 纠错回顾 + 练习建议

## 🚀 使用方式

### 直接打开（推荐）

用浏览器打开 `oral_practice/static/index.html` 即可。

> 💡 Chrome/Edge 体验最佳（完整语音识别支持），Firefox 可用文字输入模式。

### 本地服务器

```bash
cd oral_practice/static
python -m http.server 8765
# 打开 http://localhost:8765
```

### GitHub Pages

1. Fork 本仓库
2. Settings → Pages → Source 选 `master` 分支，文件夹选 `/oral_practice/static`
3. 保存后即可通过 `https://你的用户名.github.io/仓库名/` 访问

## 📁 项目结构

```
oral_practice/
├── static/
│   ├── index.html       # 主页面
│   ├── standalone.css   # 样式（暗色主题）
│   └── standalone.js    # 对话引擎 + 语音 + 评测
├── main.py              # FastAPI 版本（需 OpenAI Key，旧版）
├── engine.py / evaluator.py / summarizer.py  # 旧版后端
└── config.py            # 场景配置
```

## 🛠 技术栈

- 纯 HTML/CSS/JS，无框架
- 规则驱动对话引擎（状态机 + 关键词匹配）
- Web Speech API（语音识别 + 合成）
- 编辑距离算法（发音评测）
