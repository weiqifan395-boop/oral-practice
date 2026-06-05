"""评测模块 —— 发音评测 + 语法纠错深度分析"""

import json
import os
from typing import Optional

from openai import AsyncOpenAI


class Evaluator:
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

    async def evaluate_pronunciation(
        self, intended_text: str, actual_text: str
    ) -> dict:
        if not actual_text.strip():
            return {"score": 0, "issues": [], "feedback": "未检测到语音输入。"}

        prompt = f"""你是一位专业的英语发音教练。请对比以下两段文本，评估学习者的发音准确度。

预期内容（正确文本）: "{intended_text}"
实际转写（语音识别结果）: "{actual_text}"

请从以下角度分析：
1. 单词替换/遗漏：哪些词被替换或遗漏（可能是发音不清导致识别错误）
2. 同音词混淆：是否有同音异义词的误识别
3. 整体可懂度：即使转写有差异，内容是否仍能被理解

返回 JSON 格式（不要包含其他文字）：
{{
  "score": 0-100 的整数分数,
  "issues": [
    {{"word": "识别错误的词", "likely_intended": "可能想说的词", "type": "substitution/omission/homophone"}}
  ],
  "feedback": "简短的中文发音改进建议"
}}"""

        try:
            resp = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300,
                temperature=0.3,
                response_format={"type": "json_object"},
            )
            return json.loads(resp.choices[0].message.content)
        except Exception as e:
            return {
                "score": 70,
                "issues": [],
                "feedback": f"评测暂时不可用: {str(e)}",
                "error": str(e),
            }

    async def grammar_check(self, text: str) -> dict:
        if not text.strip():
            return {"errors": [], "corrected_text": text, "accuracy": 100}

        prompt = f"""你是一位英语语法专家。请检查以下文本的语法错误：

"{text}"

分析要求：
1. 找出所有语法、用词、句式错误
2. 对每个错误给出纠正和解释
3. 计算语法准确率（(总词数 - 错误涉及词数) / 总词数 * 100）

返回 JSON（不要包含其他文字）：
{{
  "errors": [
    {{"original": "错误文本片段", "correction": "正确表达", "explanation": "中文解释", "severity": "minor/moderate/major"}}
  ],
  "corrected_text": "修正后的完整文本",
  "accuracy": 0-100 的整数,
  "summary": "一句话中文总结语法水平"
}}"""

        try:
            resp = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=400,
                temperature=0.3,
                response_format={"type": "json_object"},
            )
            return json.loads(resp.choices[0].message.content)
        except Exception as e:
            return {
                "errors": [],
                "corrected_text": text,
                "accuracy": 85,
                "summary": f"语法检查暂时不可用: {str(e)}",
                "error": str(e),
            }

    async def fluency_analysis(self, text: str, audio_duration_seconds: float) -> dict:
        if not text.strip():
            return {"wpm": 0, "level": "N/A", "feedback": "无数据"}

        word_count = len(text.split())
        wpm = int(word_count / (audio_duration_seconds / 60)) if audio_duration_seconds > 0 else 0

        if wpm < 60:
            level = "偏慢"
            feedback = "语速偏慢，可以尝试更流畅地表达，减少停顿。"
        elif wpm < 100:
            level = "适中"
            feedback = "语速适中，表达自然。继续练习可以提升到更流利的水平。"
        elif wpm < 140:
            level = "流畅"
            feedback = "语速流畅，表达自然，达到了日常对话水平。"
        else:
            level = "较快"
            feedback = "语速很快，注意保持发音清晰度。适当放慢可以让表达更有力。"

        return {"wpm": wpm, "level": level, "feedback": feedback, "word_count": word_count}
