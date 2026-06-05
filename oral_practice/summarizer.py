"""课后总结模块 —— 生成量化反馈与改进建议"""

import json
import os
from typing import Optional

from openai import AsyncOpenAI
from config import SCENES


class Summarizer:
    def __init__(self, api_key: Optional[str] = None):
        self._api_key = api_key or os.getenv("OPENAI_API_KEY")
        self._base_url = os.getenv("OPENAI_BASE_URL") or None
        self._client = None
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o")

    @property
    def client(self):
        if self._client is None:
            if not self._api_key:
                raise ValueError("未设置 OPENAI_API_KEY")
            kwargs = {"api_key": self._api_key}
            if self._base_url:
                kwargs["base_url"] = self._base_url
            self._client = AsyncOpenAI(**kwargs)
        return self._client

    async def generate_summary(
        self,
        scene: str,
        transcript: list[dict],
        total_corrections: list[dict],
        pronunciation_scores: list[int],
    ) -> dict:
        scene_name = SCENES[scene]["name"]

        total_turns = len([t for t in transcript if t["role"] == "user"])
        total_corrections_count = len(total_corrections)
        avg_pron_score = (
            sum(pronunciation_scores) / len(pronunciation_scores)
            if pronunciation_scores
            else 0
        )

        user_messages = [t["text"] for t in transcript if t["role"] == "user"]
        full_dialogue = "\n".join(
            f"{'🧑' if t['role'] == 'user' else '🤖'}: {t['text']}"
            for t in transcript
        )

        prompt = f"""你是一位资深的英语口语教练。请根据以下对话记录生成课后总结报告。

场景: {scene_name}
对话轮次: {total_turns}
纠错次数: {total_corrections_count}
平均发音分数: {avg_pron_score:.0f}/100

完整对话记录:
{full_dialogue}

请综合分析并返回 JSON（不要包含其他文字）：
{{
  "overall_score": 0-100 综合评分,
  "breakdown": {{
    "pronunciation": {{"score": 整数, "comment": "中文评语"}},
    "grammar": {{"score": 整数, "comment": "中文评语"}},
    "fluency": {{"score": 整数, "comment": "中文评语"}},
    "vocabulary": {{"score": 整数, "comment": "中文评语"}},
    "interaction": {{"score": 整数, "comment": "中文评语"}}
  }},
  "strengths": ["3-5个中文优点描述"],
  "weaknesses": ["3-5个中文待改进点"],
  "key_mistakes": [
    {{"mistake": "错误示例", "correction": "正确表达", "rule": "涉及语法规则的中文解释"}}
  ],
  "practice_tips": ["具体的中文练习建议"],
  "next_scene_suggestion": "建议的下一个练习场景",
  "encouragement": "一句鼓励的话（中文）"
}}"""

        try:
            resp = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=800,
                temperature=0.5,
                response_format={"type": "json_object"},
            )
            result = json.loads(resp.choices[0].message.content)

            result["session_stats"] = {
                "scene": scene_name,
                "total_turns": total_turns,
                "total_corrections": total_corrections_count,
                "avg_pronunciation_score": round(avg_pron_score, 1),
                "user_word_count": sum(len(m.split()) for m in user_messages),
                "duration_minutes": total_turns * 1.5,
            }
            return result

        except Exception as e:
            return self._fallback_summary(
                scene_name, total_turns, total_corrections_count, avg_pron_score, str(e)
            )

    def _fallback_summary(
        self, scene_name, total_turns, corrections, avg_pron, error
    ) -> dict:
        return {
            "overall_score": max(50, int(avg_pron)),
            "breakdown": {
                "pronunciation": {"score": int(avg_pron), "comment": "发音表现"},
                "grammar": {"score": 70, "comment": "继续加油"},
                "fluency": {"score": 70, "comment": "多练习会更流畅"},
                "vocabulary": {"score": 70, "comment": "尝试使用更多样的词汇"},
                "interaction": {"score": 75, "comment": "互动自然"},
            },
            "strengths": ["积极参与对话"],
            "weaknesses": ["需要更多练习"],
            "key_mistakes": [],
            "practice_tips": ["每天坚持15分钟口语练习", "跟读英文播客提升发音"],
            "next_scene_suggestion": "ordering",
            "encouragement": "每一次练习都在进步，继续坚持！",
            "session_stats": {
                "scene": scene_name,
                "total_turns": total_turns,
                "total_corrections": corrections,
                "avg_pronunciation_score": round(avg_pron, 1),
                "error": error,
            },
        }
