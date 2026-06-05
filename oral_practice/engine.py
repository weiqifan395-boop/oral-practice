"""对话引擎 —— 管理对话状态，调用 OpenAI 生成回复"""

import os
import random
from dataclasses import dataclass, field
from typing import Optional

from openai import AsyncOpenAI

from config import SCENES


@dataclass
class ConversationState:
    scene: str
    messages: list = field(default_factory=list)
    turn_count: int = 0
    user_texts: list = field(default_factory=list)
    ai_texts: list = field(default_factory=list)

    def add_user(self, text: str):
        self.messages.append({"role": "user", "content": text})
        self.user_texts.append(text)
        self.turn_count += 1

    def add_ai(self, text: str):
        self.messages.append({"role": "assistant", "content": text})
        self.ai_texts.append(text)


class ConversationEngine:
    def __init__(self, api_key: Optional[str] = None):
        self._api_key = api_key or os.getenv("OPENAI_API_KEY")
        self._base_url = os.getenv("OPENAI_BASE_URL") or None
        self._client = None
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o")
        self.ready = bool(self._api_key)

    @property
    def client(self):
        if self._client is None:
            if not self._api_key:
                raise ValueError(
                    "未配置 OPENAI_API_KEY。请在 oral_practice 目录创建 .env 文件，"
                    "写入: OPENAI_API_KEY=你的密钥"
                )
            kwargs = {"api_key": self._api_key}
            if self._base_url:
                kwargs["base_url"] = self._base_url
            self._client = AsyncOpenAI(**kwargs)
        return self._client

    def create_state(self, scene: str) -> ConversationState:
        cfg = SCENES[scene]
        state = ConversationState(scene=scene)
        state.messages.append({
            "role": "system",
            "content": cfg["system_prompt"],
        })
        return state

    async def generate_greeting(self, state: ConversationState) -> tuple[str, Optional[str]]:
        cfg = SCENES[state.scene]
        greeting = random.choice(cfg["warmup_phrases"])

        if not self._api_key:
            greeting = (
                f"{greeting}\n\n⚠️ 未配置 OpenAI API Key，当前为离线演示模式。"
                f"请在 oral_practice/.env 中配置 OPENAI_API_KEY 后刷新页面。"
            )
            state.add_ai(greeting)
            return greeting, None

        try:
            resp = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": cfg["system_prompt"]},
                    {"role": "user", "content": "请开始对话，用一句自然开场白。只输出你说的话，不要加任何标注。"},
                ],
                max_tokens=100,
                temperature=0.8,
            )
            greeting = resp.choices[0].message.content.strip()
        except Exception as e:
            greeting = f"{greeting}\n\n⚠️ AI 调用失败: {e}"

        state.add_ai(greeting)
        return greeting, None

    async def generate_response(self, state: ConversationState, user_text: str) -> dict:
        state.add_user(user_text)

        if not self._api_key:
            error_text = (
                "⚠️ AI 服务未配置：缺少 OPENAI_API_KEY。\n"
                "请按以下步骤操作：\n"
                "1. 在 oral_practice/ 目录创建 .env 文件\n"
                "2. 写入: OPENAI_API_KEY=你的OpenAI密钥\n"
                "3. 重启服务并刷新页面"
            )
            state.add_ai(error_text)
            return {
                "text": error_text,
                "full_text": error_text,
                "corrections": [],
                "error": "MISSING_API_KEY",
                "error_msg": "未配置 OPENAI_API_KEY",
            }

        messages = state.messages.copy()

        eval_prompt = (
            "\n\n请在回复完对话内容后，另起一行用 [CORRECTION: 原文 → 正确表达 | 解释] 格式"
            "指出用户上一句话中的语法或表达错误（如果有的话）。"
            "如果没有错误，不要添加 [CORRECTION:] 标记。"
            "对话内容要自然流畅，不要刻意加入纠错文字到对话中。"
        )
        messages[-1] = {
            "role": "user",
            "content": user_text + eval_prompt,
        }

        try:
            resp = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                max_tokens=300,
                temperature=0.7,
            )
            full_text = resp.choices[0].message.content.strip()

            ai_text, corrections = self._parse_response(full_text)
            state.add_ai(ai_text)

            return {
                "text": ai_text,
                "full_text": full_text,
                "corrections": corrections,
            }

        except Exception as e:
            error_text = f"❌ AI 调用出错: {str(e)[:200]}"
            state.add_ai(error_text)
            return {"text": error_text, "full_text": error_text, "corrections": [], "error": str(e)[:200]}

    def _parse_response(self, full_text: str) -> tuple[str, list]:
        corrections = []
        ai_text = full_text

        if "[CORRECTION:" in full_text:
            parts = full_text.split("[CORRECTION:")
            ai_text = parts[0].strip()
            for i in range(1, len(parts)):
                corr_part = parts[i].rstrip("]").strip()
                if "]" in corr_part:
                    corr_part = corr_part.split("]")[0]
                corrections.append(self._parse_correction(corr_part))

        return ai_text, corrections

    def _parse_correction(self, corr_text: str) -> dict:
        corr_text = corr_text.strip()
        original = ""
        corrected = ""
        explanation = ""

        if "→" in corr_text:
            left, right = corr_text.split("→", 1)
            original = left.strip()
            if "|" in right:
                corrected, explanation = right.split("|", 1)
            else:
                corrected = right.strip()
        else:
            original = corr_text

        return {
            "original": original.strip(),
            "corrected": corrected.strip() if corrected else "",
            "explanation": explanation.strip() if explanation else "注意此处的表达方式",
        }
