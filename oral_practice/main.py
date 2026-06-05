"""AI 英语口语陪练 —— FastAPI 服务端"""

import json
import os
import uuid
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from config import SCENES
from engine import ConversationEngine
from evaluator import Evaluator
from summarizer import Summarizer

load_dotenv()

app = FastAPI(title="AI 英语口语陪练", version="1.0.0")

engine = ConversationEngine()
evaluator = Evaluator()
summarizer = Summarizer()

# 会话存储
sessions: dict[str, dict] = {}


# ===== REST API =====

@app.get("/api/scenes")
async def get_scenes():
    """获取所有可用场景"""
    result = {}
    for key, cfg in SCENES.items():
        result[key] = {
            "id": key,
            "name": cfg["name"],
            "icon": cfg["icon"],
            "description": cfg["description"],
            "difficulty": cfg["difficulty"],
            "suggested_topics": cfg["suggested_topics"],
        }
    return {"scenes": result}


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "model": engine.model,
        "api_ready": engine.ready,
        "api_warning": None if engine.ready else "未配置 OPENAI_API_KEY，请创建 .env 文件",
    }


# ===== WebSocket =====

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    session_id = str(uuid.uuid4())[:8]
    print(f"[WS] 新连接: {session_id}")

    state = None
    session_data = {
        "id": session_id,
        "scene": None,
        "transcript": [],
        "corrections": [],
        "pronunciation_scores": [],
    }

    try:
        while True:
            raw = await ws.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type", "")

            # ---------- 开始会话 ----------
            if msg_type == "start_session":
                scene = msg.get("scene", "casual")
                if scene not in SCENES:
                    await ws.send_json({"type": "error", "message": f"未知场景: {scene}"})
                    continue

                state = engine.create_state(scene)
                session_data["scene"] = scene
                sessions[session_id] = session_data

                # 发送开始确认
                await ws.send_json({
                    "type": "session_started",
                    "session_id": session_id,
                    "scene": scene,
                    "scene_name": SCENES[scene]["name"],
                    "scene_icon": SCENES[scene]["icon"],
                })

                # 生成并发送开场白
                greeting, _ = await engine.generate_greeting(state)
                session_data["transcript"].append({"role": "assistant", "text": greeting})
                await ws.send_json({
                    "type": "ai_message",
                    "text": greeting,
                    "turn": state.turn_count,
                })

            # ---------- 用户消息 ----------
            elif msg_type == "user_message":
                if not state:
                    await ws.send_json({"type": "error", "message": "请先开始会话"})
                    continue

                user_text = msg.get("text", "").strip()
                audio_duration = msg.get("audio_duration", 0)

                if not user_text:
                    continue

                # 记录转写
                session_data["transcript"].append({"role": "user", "text": user_text})

                # 发送处理中状态
                await ws.send_json({"type": "thinking", "status": True})

                # 并行执行：生成回复 + 发音评测 + 语法检查
                # 发音评测：对比上一轮 AI 回复的预期 vs 用户实际说的
                prev_ai_text = state.ai_texts[-1] if state.ai_texts else ""

                import asyncio
                results = await asyncio.gather(
                    engine.generate_response(state, user_text),
                    evaluator.evaluate_pronunciation(prev_ai_text, user_text),
                    evaluator.grammar_check(user_text),
                    evaluator.fluency_analysis(user_text, audio_duration),
                    return_exceptions=True,
                )

                resp_data, pron_data, grammar_data, fluency_data = results

                # 处理异常
                if isinstance(resp_data, Exception):
                    resp_data = {"text": "I didn't catch that.", "corrections": [], "error": str(resp_data)}
                if isinstance(pron_data, Exception):
                    pron_data = {"score": 70, "issues": [], "feedback": ""}
                if isinstance(grammar_data, Exception):
                    grammar_data = {"errors": [], "corrected_text": user_text, "accuracy": 85}
                if isinstance(fluency_data, Exception):
                    fluency_data = {"wpm": 0, "level": "N/A", "feedback": ""}

                # 汇总纠错
                all_corrections = resp_data.get("corrections", []) + grammar_data.get("errors", [])
                session_data["corrections"].extend(all_corrections)
                session_data["pronunciation_scores"].append(pron_data.get("score", 0))

                # 记录 AI 回复
                session_data["transcript"].append({"role": "assistant", "text": resp_data["text"]})

                # 发送完整回复
                await ws.send_json({
                    "type": "ai_message",
                    "text": resp_data["text"],
                    "turn": state.turn_count,
                    "corrections": resp_data.get("corrections", []),
                    "pronunciation": {
                        "score": pron_data.get("score", 0),
                        "issues": pron_data.get("issues", []),
                        "feedback": pron_data.get("feedback", ""),
                    },
                    "grammar": {
                        "errors": grammar_data.get("errors", []),
                        "accuracy": grammar_data.get("accuracy", 0),
                        "summary": grammar_data.get("summary", ""),
                    },
                    "fluency": fluency_data,
                    "thinking": False,
                    "error": resp_data.get("error"),
                    "error_msg": resp_data.get("error_msg"),
                })

            # ---------- 结束会话 ----------
            elif msg_type == "end_session":
                if not state or not session_data["transcript"]:
                    await ws.send_json({"type": "error", "message": "没有可总结的会话"})
                    continue

                await ws.send_json({"type": "thinking", "status": True, "message": "正在生成课后总结..."})

                summary = await summarizer.generate_summary(
                    scene=session_data["scene"],
                    transcript=session_data["transcript"],
                    total_corrections=session_data["corrections"],
                    pronunciation_scores=session_data["pronunciation_scores"],
                )

                await ws.send_json({
                    "type": "session_summary",
                    "summary": summary,
                    "thinking": False,
                })

                # 清理
                sessions.pop(session_id, None)
                state = None

            # ---------- 重新开始 ----------
            elif msg_type == "reset_session":
                if session_id in sessions:
                    sessions.pop(session_id, None)
                state = None
                await ws.send_json({"type": "session_reset"})

            else:
                await ws.send_json({"type": "error", "message": f"未知消息类型: {msg_type}"})

    except WebSocketDisconnect:
        print(f"[WS] 断开: {session_id}")
        sessions.pop(session_id, None)
    except Exception as e:
        print(f"[WS] 错误: {session_id} - {e}")
        try:
            await ws.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
        sessions.pop(session_id, None)


# ===== 静态文件 =====

import pathlib
static_dir = pathlib.Path(__file__).parent / "static"
static_dir.mkdir(exist_ok=True)
app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


@app.get("/")
async def index():
    return FileResponse(str(static_dir / "index.html"))


# ===== 启动 =====
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8765, log_level="info")


