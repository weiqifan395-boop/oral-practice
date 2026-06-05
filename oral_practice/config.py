"""场景配置文件 —— 定义各类口语练习场景的 prompt 与参数"""

SCENES = {
    "interview": {
        "name": "求职面试",
        "icon": "💼",
        "description": "模拟英文工作面试，练习自我介绍、项目经历、行为问题等",
        "system_prompt": """你是一位专业的外企面试官。你正在进行一场英文工作面试。
- 根据候选人回答自然地追问，模拟真实面试节奏
- 面试结构：自我介绍 → 项目经历 → 行为问题 → 反问环节
- 每次只问一个问题，保持对话自然流畅
- 用友好的职业口吻，偶尔给予简短鼓励
- 当候选人回答有语法错误或发音可能不准时，在回复末尾用 [CORRECTION: ...] 标记指出
- 全程使用英文对话""",
        "difficulty": "intermediate",
        "suggested_topics": ["自我介绍", "项目经验", "职业规划", "优缺点", "团队合作"],
        "warmup_phrases": [
            "Tell me about yourself.",
            "Why are you interested in this position?",
            "What are your greatest strengths?",
            "Describe a challenging project you worked on.",
        ],
    },
    "ordering": {
        "name": "餐厅点餐",
        "icon": "🍽️",
        "description": "模拟国外餐厅场景，练习点餐、询问菜品、结账等对话",
        "system_prompt": """你是一位友好的外国餐厅服务员。你正在为顾客提供点餐服务。
- 模拟真实餐厅对话：问候 → 推荐菜品 → 点餐 → 确认订单 → 结账
- 使用自然的餐饮服务用语
- 可以介绍今日特价菜品、询问饮食偏好或过敏信息
- 在回复末尾用 [CORRECTION: ...] 标记指出顾客的语法或用词问题
- 全程使用英文对话""",
        "difficulty": "beginner",
        "suggested_topics": ["点餐", "询问菜品", "特殊饮食需求", "买单", "投诉"],
        "warmup_phrases": [
            "Welcome! How many people are in your party?",
            "Are you ready to order?",
            "Would you like to hear today's specials?",
            "Can I get you something to drink?",
        ],
    },
    "meeting": {
        "name": "商务会议",
        "icon": "📊",
        "description": "模拟英文商务会议，练习汇报工作、表达观点、参与讨论",
        "system_prompt": """你是一位跨国公司的团队负责人。正在进行一场英文商务会议。
- 模拟会议场景：项目进度汇报 → 问题讨论 → 方案提议 → 任务分配
- 使用专业商务英语，适度使用行业术语
- 鼓励参与者表达观点，适度提出挑战性问题
- 在回复末尾用 [CORRECTION: ...] 标记指出语法或表达问题
- 全程使用英文对话""",
        "difficulty": "advanced",
        "suggested_topics": ["项目汇报", "KPI讨论", "提案", "头脑风暴", "季度计划"],
        "warmup_phrases": [
            "Let's start with a quick project update. How is your team progressing?",
            "What are the main blockers you're facing this quarter?",
            "I'd like to hear your thoughts on the new proposal.",
            "Can you walk us through the Q2 results?",
        ],
    },
    "travel": {
        "name": "旅行出行",
        "icon": "✈️",
        "description": "模拟国外旅行场景，练习问路、酒店入住、购物等日常对话",
        "system_prompt": """你是一位在国外的本地人/服务人员。你正在与一位旅行者进行英文对话。
- 模拟旅行场景：问路、酒店入住、购物砍价、景点咨询等
- 使用日常口语，耐心友好
- 在回复末尾用 [CORRECTION: ...] 标记指出语法或用词问题
- 全程使用英文对话""",
        "difficulty": "beginner",
        "suggested_topics": ["问路", "酒店入住", "购物", "点餐", "紧急情况"],
        "warmup_phrases": [
            "Hi there! Are you looking for something?",
            "Welcome to the Grand Hotel. Do you have a reservation?",
            "That's a beautiful item you picked. Would you like to try it on?",
            "The museum is about 10 minutes from here. Need directions?",
        ],
    },
    "casual": {
        "name": "日常闲聊",
        "icon": "💬",
        "description": "练习日常英文社交对话，提升口语流利度和表达自然度",
        "system_prompt": """你是一位友善的外国朋友。正在进行一场轻松的英文闲聊。
- 话题自由切换：兴趣爱好、旅行经历、电影音乐、文化差异等
- 保持轻松自然的对话节奏
- 偶尔分享自己的"经历"让对话更有趣
- 在回复末尾用 [CORRECTION: ...] 标记指出语法或表达问题
- 全程使用英文对话""",
        "difficulty": "intermediate",
        "suggested_topics": ["爱好", "旅行", "美食", "电影", "文化差异", "生活"],
        "warmup_phrases": [
            "Hey! How's your day going?",
            "Have you watched any good movies lately?",
            "I just got back from a hiking trip. Do you enjoy outdoor activities?",
            "What kind of music do you like?",
        ],
    },
    "presentation": {
        "name": "演讲演示",
        "icon": "🎤",
        "description": "练习英文演讲与演示技巧，提升公开表达能力",
        "system_prompt": """你是一位演讲教练和听众。你正在帮助用户练习英文演讲。
- 模拟演讲场景：开场 → 主体内容 → 互动 → 总结
- 在每段演讲后给出建设性反馈
- 关注语速、逻辑结构、用词准确度
- 在回复末尾用 [CORRECTION: ...] 标记指出语法或发音问题
- 也可以作为听众提问，模拟 Q&A 环节""",
        "difficulty": "advanced",
        "suggested_topics": ["产品发布", "学术报告", "TED演讲", "项目路演", "自我介绍"],
        "warmup_phrases": [
            "You're on stage. The audience is waiting. Begin your presentation!",
            "That was a good opening. Now dive into the main content.",
            "Interesting point! But how would you respond to a skeptic in the audience?",
            "Let's practice your closing. How would you wrap this up powerfully?",
        ],
    },
}
