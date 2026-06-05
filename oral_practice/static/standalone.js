const $=id=>document.getElementById(id);
const screens={scene:$("scene-screen"),chat:$("chat-screen"),sum:$("sum-screen")};
function showScreen(n){Object.values(screens).forEach(s=>s.classList.remove("active"));screens[n].classList.add("active")}
function esc(s){const d=document.createElement("div");d.textContent=s;return d.innerHTML}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)]}
function toast(m,t=2800){const el=$("toast");el.textContent=m;el.classList.remove("hidden");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.add("hidden"),t)}

const SCENES={
interview:{name:"求职面试",icon:"💼",diff:"intermediate",desc:"模拟英文工作面试，练习自我介绍、项目经历、行为问题等",states:{
start:{prompts:["Hello! Thanks for coming in today. Could you start by telling me a little about yourself?","Welcome! I would love to hear about your background. Tell me about yourself.","Hi there, thanks for making time. Let us begin — tell me about yourself."],keys:["name","from","graduate","university","college","major","degree","work","experience","year","background","myself"],onMatch:"experience",followUp:"That is interesting! Tell me more about your professional experience."},
experience:{prompts:["What would you say is your most significant professional achievement?","Can you tell me about a challenging project you worked on?","Walk me through your most recent role and responsibilities."],keys:["project","team","lead","manage","develop","build","create","achieve","result","improve","increase","percent","success","challenge","solve","problem"],onMatch:"skills",followUp:"That sounds impressive. What skills do you think are your strongest?"},
skills:{prompts:["What would you say are your greatest strengths?","Can you describe a skill you have developed recently?","What technical or soft skills set you apart from other candidates?"],keys:["skill","strength","strong","good","excel","communicate","leader","teamwork","problem","technical","program","code","language","learn","adapt","fast"],onMatch:"weakness",followUp:"That is great to hear. Now, what would you say is an area you are working to improve?"},
weakness:{prompts:["We all have areas to improve. What is one thing you are working on?","Can you share a professional weakness and how you are addressing it?","Tell me about a time you received constructive feedback."],keys:["improve","learn","weakness","challenge","feedback","mistake","fail","work","better","grow","develop","practice","patience","detail","time"],onMatch:"questions",followUp:"I appreciate your honesty. Do you have any questions for me about the role or company?"},
questions:{prompts:["Do you have any questions about the position or our team?","What would you like to know about the company culture?","Before we wrap up, is there anything you would like to ask me?"],keys:["question","ask","wonder","curious","team","culture","company","role","responsibility","growth","salary","benefit","remote","office","project","future","next","step","process"],onMatch:"end",followUp:"Great questions! We will be in touch soon. Thank you for your time today!"},
end:{prompts:["Thank you for your time! We will review everything and get back to you soon. Good luck!","It was great meeting you. We will be in touch about next steps. Take care!","Excellent conversation. The HR team will follow up within a week. Thank you!"],keys:[],onMatch:null,followUp:null}}},

ordering:{name:"餐厅点餐",icon:"🍽️",diff:"beginner",desc:"模拟国外餐厅场景，练习点餐、询问菜品、结账等对话",states:{
start:{prompts:["Good evening! Welcome to The Garden Bistro. Table for how many?","Hi there! Welcome. Would you like a table inside or on the patio?","Hello! Welcome to our restaurant. How many people are dining tonight?"],keys:["one","two","three","four","table","inside","outside","patio","just","me","alone","couple","friend","family"],onMatch:"menu",followUp:"Great, right this way! Here is your menu. Can I start you off with something to drink?"},
menu:{prompts:["Here is the menu. Today special is grilled salmon with lemon butter. Can I get you started with drinks?","Would you like to hear about our specials? We also have a great wine list.","Take your time with the menu. Would you like still or sparkling water while you decide?"],keys:["water","wine","beer","coffee","tea","juice","soda","coke","drink","special","recommend","vegetarian","vegan","allergy","gluten","spicy"],onMatch:"order",followUp:"Excellent choice! Are you ready to order, or would you like a few more minutes?"},
order:{prompts:["Are you ready to order? What can I get for you?","What would you like for your main course?","Have you decided? I am happy to make recommendations."],keys:["order","ready","have","want","like","please","steak","chicken","fish","salad","pasta","burger","soup","appetizer","dessert","medium","rare","well"],onMatch:"confirm",followUp:"Excellent! Let me confirm your order. Will there be anything else?"},
confirm:{prompts:["Will that be all? Or would you like to see the dessert menu?","Can I get you anything else? Maybe dessert or another drink?","Is everything good so far? Can I bring you the check when you are ready?"],keys:["dessert","check","bill","pay","more","another","else","done","finish","full","good","delicious","great","thank"],onMatch:"end",followUp:"I will bring the check right over. I hope you enjoyed your meal!"},
end:{prompts:["Here is your check. Thank you for dining with us! Have a wonderful evening!","That will be $42.50. Cash or card? ... Thank you! Please come again!","Here you go! We hope to see you again soon. Have a great night!"],keys:[],onMatch:null,followUp:null}}},

meeting:{name:"商务会议",icon:"📊",diff:"advanced",desc:"模拟英文商务会议，练习汇报工作、表达观点、参与讨论",states:{
start:{prompts:["Good morning everyone. Let us start with a quick round of updates. How is your project progressing?","Thanks for joining. Let us dive in — can someone summarize where we are with the Q3 deliverables?","Alright team, let us get started. First on the agenda: project status updates. Who wants to go first?"],keys:["project","progress","update","done","complete","finish","working","develop","build","test","deploy","launch","timeline","deadline","track","delay","blocker"],onMatch:"discuss",followUp:"Thanks for the update. Let us discuss the main challenges — what is blocking us?"},
discuss:{prompts:["I would like to hear everyone thoughts on the new proposal. What are your concerns?","Let us brainstorm solutions for the budget issue. Any creative ideas?","The client wants changes to the scope. How should we handle this?"],keys:["think","suggest","propose","idea","solution","approach","maybe","could","should","alternative","option","risk","cost","budget","resource","timeline","client","customer","scope"],onMatch:"decide",followUp:"Good points. Let us make a decision — which approach should we go with?"},
decide:{prompts:["Based on our discussion, let us decide on next steps. Who will take ownership of each action item?","We need to finalize the roadmap. Can we agree on priorities for the next sprint?","Let us put together an action plan. What are the top three priorities for this week?"],keys:["agree","decision","plan","action","next","step","priority","assign","owner","responsible","lead","task","sprint","week","month","deliver","milestone","goal","target"],onMatch:"end",followUp:"Great plan. Let us regroup next Monday to review progress. Meeting adjourned!"},
end:{prompts:["Good meeting everyone. Action items are clear. Let us check in on Friday. Thanks!","That wraps up today agenda. Great discussion — let us make it happen!","Thanks for your input, team. I will send the meeting notes by end of day."],keys:[],onMatch:null,followUp:null}}},

travel:{name:"旅行出行",icon:"✈️",diff:"beginner",desc:"模拟国外旅行场景，练习问路、酒店入住、购物等日常对话",states:{
start:{prompts:["Welcome to the Seaside Hotel! Do you have a reservation?","Hi there! Checking in? What name is the reservation under?","Good afternoon! Welcome. How can I help you today?"],keys:["reservation","book","reserve","check","room","name","night","stay","single","double","suite","view","ocean"],onMatch:"help",followUp:"Perfect, I have got your reservation. Is there anything else you need help with?"},
help:{prompts:["Is there anything I can help you with? Need directions or recommendations?","Are you looking for something in particular? Restaurants, attractions, transportation?","You look like you could use some help. What are you looking for?"],keys:["where","direction","how","get","find","restaurant","museum","beach","park","attraction","transport","bus","taxi","train","subway","map","near","far","walk","recommend","suggest"],onMatch:"result",followUp:"Glad I could help! Enjoy your stay!"},
result:{prompts:["While you are here, you should definitely check out the old town. It is beautiful this time of year.","The local market opens at 8 AM. Great for souvenirs and fresh food.","If you need anything else, the concierge desk is open 24/7. Have a wonderful stay!"],keys:["thanks","thank","great","wonderful","helpful","appreciate","good","nice","beautiful","love","enjoy"],onMatch:"end",followUp:"You are very welcome! Enjoy your trip!"},
end:{prompts:["My pleasure! If you need anything, do not hesitate to ask. Have a fantastic stay!","Happy to help! Enjoy exploring the city. Goodbye!","You are welcome! The city has so much to offer. Have a great time!"],keys:[],onMatch:null,followUp:null}}},

casual:{name:"日常闲聊",icon:"💬",diff:"intermediate",desc:"练习日常英文社交对话，提升口语流利度和表达自然度",states:{
start:{prompts:["Hey! How is your day going so far?","Hi there! Long time no see. What have you been up to?","Hey! Beautiful day today, is not it? What are you up to?"],keys:["good","great","fine","busy","tired","okay","day","work","school","study","relax","rest","fun","boring","weather","sun","rain"],onMatch:"topic",followUp:"Sounds like quite a day! By the way, have you watched any good shows lately?"},
topic:{prompts:["Speaking of which, have you seen any good movies or shows recently?","What do you like to do in your free time? Any hobbies?","Have you traveled anywhere interesting lately?"],keys:["movie","show","series","watch","netflix","hobby","sport","music","game","read","book","travel","trip","visit","country","city","food","cook","exercise","gym","run","walk"],onMatch:"deep",followUp:"That is really cool! Tell me more — what got you into it?"},
deep:{prompts:["That sounds fascinating. What is the best thing about it in your opinion?","I have always been curious about it. Any tips for a beginner?","How long have you been into it? You seem really passionate."],keys:["because","love","enjoy","fun","interesting","learn","start","begin","year","month","best","favorite","recommend","tip","advice","challenge","easy","hard"],onMatch:"wrap",followUp:"I should totally try that! Anyway, I should get going. Great catching up with you!"},
wrap:{prompts:["I have got to run, but it was great chatting! Let us do this again soon.","Time flies! I should head out. Really enjoyed our conversation though!","This was fun! Let us grab coffee sometime and continue this conversation."],keys:["yes","sure","definitely","great","nice","good","bye","see","later","soon","coffee","meet","again","talk","chat"],onMatch:"end",followUp:"Awesome! Take care and talk soon!"},
end:{prompts:["Bye! Have a great rest of your day!","See you later! Take care!","Goodbye! It was really nice talking to you!"],keys:[],onMatch:null,followUp:null}}},

presentation:{name:"演讲演示",icon:"🎤",diff:"advanced",desc:"练习英文演讲与演示技巧，提升公开表达能力",states:{
start:{prompts:["You are on stage. The audience is waiting. Give us your opening!","The spotlight is on you. Start strong — introduce your topic!","Welcome to the stage! Begin your presentation whenever you are ready."],keys:["hello","good","morning","afternoon","welcome","everyone","today","present","talk","topic","about","share","discuss","introduce","thank","excited","honor","pleasure"],onMatch:"body",followUp:"Good opening! Now dive into your main points. What is the key message?"},
body:{prompts:["Good start. Now walk us through your main arguments or data points.","Can you elaborate on that point? Give us some specific examples.","Interesting! But how would you respond to a skeptic in the audience?"],keys:["first","second","third","point","data","statistic","example","case","study","research","show","prove","demonstrate","evidence","result","finding","conclusion","therefore","because","reason","benefit","advantage","solution","recommend"],onMatch:"close",followUp:"Strong points! Let us work on your closing. How would you wrap this up memorably?"},
close:{prompts:["Now for the closing. Leave the audience with something to remember.","How would you summarize your key takeaways and end with impact?","Time for your conclusion. Make it powerful — inspire your audience to act."],keys:["conclusion","summary","summarize","finally","last","remember","key","takeaway","thank","question","action","next","step","future","hope","believe","together","change","make","difference"],onMatch:"end",followUp:"Excellent delivery! You have great stage presence. Any final thoughts?"},
end:{prompts:["That was a fantastic presentation! You communicated your ideas clearly and confidently. Great job!","Excellent work! Your structure was solid, and your delivery was engaging. Keep practicing!","Well done! You really connected with the audience. A few more practice rounds and you will be unstoppable!"],keys:[],onMatch:null,followUp:null}}}
};

var ST={scene:null,curState:"start",turn:0,transcript:[],corrections:[],pronScores:[],gramScores:[],isRecording:false,recognition:null,isSpeaking:false};
function getCfg(){var s=SCENES[ST.scene];return s?s.states[ST.curState]||s.states.start:null}
function kw(text){var c=getCfg(),l=text.toLowerCase();return c?c.keys.filter(function(k){return l.includes(k)}):[]}
function checkMistakes(text){
  const rules=[
    [/\bi (is|are)\b/i, "I am", "I 后用 am，不用 is/are"],
    [/\bhe (am|are)\b/i, "he is", "he/she/it 后用 is"],
    [/\bthey (is|am)\b/i, "they are", "they 后用 are"],
    [/\bvery like\b/i, "really like", "非常喜欢应说 really like"],
    [/\bno have\b/i, "don't have", "没有应说 don't have"],
    [/\bmore better\b/i, "better", "better 已是比较级"],
    [/\bmost best\b/i, "best", "best 已是最高级"],
    [/\bdiscuss about\b/i, "discuss", "discuss 直接接宾语"],
    [/\bcan able to\b/i, "can", "can 和 able to 重复"],
    [/\bi want to be (doctor|teacher|engineer|student)\b/i, null, "职业前需要冠词 a/an"],
  ];
  const corr=[];
  for(const r of rules){
    const m=text.match(r[0]);
    if(m) corr.push({original:m[0], corrected:r[1]||m[0], explanation:r[2]});
  }
  return corr;
}

function genAI(userText){
  const cfg=getCfg();
  if(!cfg) return {text:"Let's continue our conversation.",corrections:[]};
  const ks=kw(userText), cos=checkMistakes(userText);
  if(ks.length>0&&cfg.onMatch){
    ST.curState=cfg.onMatch;
    const nc=SCENES[ST.scene].states[ST.curState];
    return {text:pick(nc.prompts),corrections:cos};
  }
  if(ST.turn>2&&cfg.onMatch){
    ST.curState=cfg.onMatch;
    const nc=SCENES[ST.scene].states[ST.curState];
    if(nc) return {text:pick(nc.prompts),corrections:cos};
  }
  return {text:cfg.followUp||pick(cfg.prompts),corrections:cos};
}

function levenshtein(a,b){
  if(a.length===0)return b.length;if(b.length===0)return a.length;
  const m=[];for(let i=0;i<=b.length;i++)m[i]=[i];for(let j=0;j<=a.length;j++)m[0][j]=j;
  for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)
    m[i][j]=b.charAt(i-1)===a.charAt(j-1)?m[i-1][j-1]:Math.min(m[i-1][j-1]+1,m[i][j-1]+1,m[i-1][j]+1);
  return m[b.length][a.length];
}

function evalPron(expected,actual){
  if(!actual.trim())return{score:70,feedback:''};
  const ew=expected.toLowerCase().split(/\s+/).filter(w=>w.length>2);
  const aw=actual.toLowerCase().split(/\s+/);
  let matched=0;
  for(const ew0 of ew){for(const aw0 of aw){if(aw0.includes(ew0)||ew0.includes(aw0)||levenshtein(ew0,aw0)<=2){matched++;break}}}
  const score=ew.length>0?Math.round((matched/ew.length)*100):80;
  return {score:Math.min(100,Math.max(40,score)),feedback:score>=85?'发音清晰 👍':score>=65?'基本可辨识':'建议放慢语速'};
}

function flu(text,dur){
  const w=text.split(/\s+/).length,wpm=dur>0?Math.round((w/dur)*60):0;
  const level=wpm<50?'偏慢':wpm<90?'适中':wpm<130?'流畅':'较快';
  const tip=wpm<50?'连贯表达':wpm<90?'节奏不错':wpm<130?'语速自然 👍':'注意清晰度';
  return{wpm,level,tip};
}

function addMsg(role,text,meta){
  const ms=$("chat-msgs"),div=document.createElement("div");
  div.className="msg "+role;
  const av=role==="user"?"🧑":"🤖";
  let mh="";
  if(meta&&role==="user"){
    const p=[];
    if(meta.ps!==undefined){const c=meta.ps>=80?"high":meta.ps>=60?"mid":"low";p.push('<span class="badge '+c+'">发音 '+meta.ps+'</span>')}
    if(meta.gs!==undefined){const c=meta.gs>=80?"high":meta.gs>=60?"mid":"low";p.push('<span class="badge '+c+'">语法 '+meta.gs+'%</span>')}
    if(meta.wpm)p.push('<span class="badge">'+meta.wpm+' wpm</span>');
    mh='<div class="meta">'+p.join("")+'</div>';
  }
  div.innerHTML='<div class="avatar">'+av+'</div><div><div class="bubble">'+esc(text)+'</div>'+mh+'</div>';
  ms.appendChild(div);ms.scrollTop=ms.scrollHeight;
}

function showCorr(cs){
  if(!cs||cs.length===0)return;
  ST.corrections.push(...cs);
  const p=$("corr-panel"),b=$("corr-body");p.classList.remove("hidden");
  for(const c of cs){
    const d=document.createElement("div");d.className="corr-item";
    d.innerHTML='<div><span class="orig">'+esc(c.original)+'</span>'+(c.corrected?' → <span class="corr">'+esc(c.corrected)+'</span>':'')+'</div><div class="exp">💡 '+esc(c.explanation)+'</div>';
    b.appendChild(d);
  }
  $("corr-title").textContent="📝 纠错提示 ("+ST.corrections.length+")";
}
function toggleCorr(){$("corr-panel").classList.add("hidden")}

function updScore(){
  const all=[...ST.pronScores,...ST.gramScores];if(all.length===0)return;
  const avg=Math.round(all.reduce((a,b)=>a+b,0)/all.length);
  $("live-score").textContent="综合: "+avg;
  $("live-score").style.color=avg>=80?"var(--s)":avg>=60?"var(--w)":"var(--d)";
}

function initScenes(){
  const g=$("scene-grid"),d={beginner:"入门",intermediate:"进阶",advanced:"高级"};
  for(const[id,sc]of Object.entries(SCENES)){
    const c=document.createElement("div");c.className="card";
    c.innerHTML='<span class="icon">'+sc.icon+'</span><h3>'+sc.name+'</h3><p>'+sc.desc+'</p><span class="diff '+sc.diff+'">'+d[sc.diff]+'</span>';
    c.onclick=()=>startSession(id);g.appendChild(c);
  }
}

function startSession(sc){
  ST.scene=sc;ST.curState="start";ST.turn=0;ST.transcript=[];ST.corrections=[];ST.pronScores=[];ST.gramScores=[];
  $("chat-msgs").innerHTML="";$("corr-panel").classList.add("hidden");$("corr-body").innerHTML="";
  $("turn-num").textContent="轮次: 0";$("live-score").textContent="综合: --";$("ti").value="";
  $("scene-badge").textContent=SCENES[sc].icon+" "+SCENES[sc].name;
  showScreen("chat");
  const g=pick(SCENES[sc].states.start.prompts);
  ST.transcript.push({role:"ai",text:g});addMsg("ai",g);speakText(g);
}
function goScene(){stopRec();window.speechSynthesis&&window.speechSynthesis.cancel();showScreen("scene")}

function sendText(){const t=$("ti").value.trim();if(!t)return;processInput(t);$("ti").value=""}

function processInput(text,audioDur=0){
  if(ST.curState==="end"){addMsg("ai","Session ended. Click 📊 to see your summary.");return}
  window.speechSynthesis&&window.speechSynthesis.cancel();ST.isSpeaking=false;ST.turn++;
  ST.transcript.push({role:"user",text});
  const pa=ST.transcript.filter(t=>t.role==="ai").pop(),pat=pa?pa.text:"";
  const pr=evalPron(pat,text),fl=flu(text,audioDur);ST.pronScores.push(pr.score);
  const ms=checkMistakes(text),gs=Math.max(40,100-ms.length*12);ST.gramScores.push(gs);
  addMsg("user",text,{ps:pr.score,gs,wpm:fl.wpm});
  const ar=genAI(text);ST.transcript.push({role:"ai",text:ar.text});addMsg("ai",ar.text);
  if(ar.corrections&&ar.corrections.length>0)showCorr(ar.corrections);
  updScore();$("turn-num").textContent="轮次: "+ST.turn;speakText(ar.text);
}

function initRec(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$("btn-mic").style.display="none";$("voice-hint").textContent="⚠️ 浏览器不支持语音，请用文字输入";return null}
  const r=new SR();r.lang="en-US";r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
  let ft="",st=Date.now(),lt=Date.now();
  r.onresult=e=>{
    let im="";
    for(let i=e.resultIndex;i<e.results.length;i++){
      if(e.results[i].isFinal){ft+=e.results[i][0].transcript+" ";lt=Date.now()}
      else{im+=e.results[i][0].transcript}
    }
    $("ti").value=ft+im;$("voice-txt").textContent=im?"聆听中: "+im:"正在聆听...";
  };
  r.onerror=e=>{
    if(e.error==="no-speech")$("voice-txt").textContent="未检测到语音，请重试";
    else if(e.error==="not-allowed"){toast("请允许麦克风权限");stopRec()}
  };
  r.onend=()=>{if(ST.isRecording)try{r.start()}catch(e){}};
  r._get=()=>({text:ft.trim(),duration:(lt-st)/1000});
  r._reset=()=>{ft="";st=Date.now();lt=Date.now()};
  return r;
}

function toggleMic(){ST.isRecording?stopRec():startRec()}
function startRec(){
  if(!ST.recognition)ST.recognition=initRec();if(!ST.recognition)return;
  try{ST.recognition._reset();ST.recognition.start();ST.isRecording=true;
    $("btn-mic").classList.add("rec");$("voice-ind").classList.remove("hidden");
    $("voice-txt").textContent="正在聆听...";$("voice-hint").textContent="🔴 正在录音，说完后再点 🎤 结束"}
  catch(e){toast("语音启动失败，请重试")}
}
function stopRec(){
  if(ST.recognition)try{ST.recognition.stop()}catch(e){}ST.isRecording=false;
  $("btn-mic").classList.remove("rec");$("voice-ind").classList.add("hidden");
  $("voice-hint").textContent="点击 🎤 开始语音，说完再点结束";
  const r=ST.recognition?ST.recognition._get():{text:$("ti").value.trim(),duration:0};
  const t=r.text||$("ti").value.trim();if(t){processInput(t,r.duration);$("ti").value=""}
}

function speakText(text){
  if(!('speechSynthesis'in window)||ST.isSpeaking)return;
  window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
  u.lang="en-US";u.rate=0.95;u.pitch=1;
  const vs=window.speechSynthesis.getVoices(),ev=vs.filter(v=>v.lang.startsWith("en")&&v.name.includes("Female"))[0]||vs.filter(v=>v.lang.startsWith("en"))[0];
  if(ev)u.voice=ev;ST.isSpeaking=true;u.onend=u.onerror=()=>{ST.isSpeaking=false};window.speechSynthesis.speak(u);
}

$("ti").addEventListener("keydown",e=>{if(e.key==="Enter")sendText()});

function endSession(){stopRec();window.speechSynthesis&&window.speechSynthesis.cancel();showScreen("sum");setTimeout(genSummary,300)}

function genSummary(){
  const sc=SCENES[ST.scene],um=ST.transcript.filter(t=>t.role==="user");
  const turns=um.length,corrs=ST.corrections.length;
  const ap=ST.pronScores.length>0?Math.round(ST.pronScores.reduce((a,b)=>a+b,0)/ST.pronScores.length):70;
  const ag=ST.gramScores.length>0?Math.round(ST.gramScores.reduce((a,b)=>a+b,0)/ST.gramScores.length):70;
  const aw=um.flatMap(m=>m.text.toLowerCase().split(/\s+/).filter(w=>w.length>2));
  const uw=new Set(aw),vs=Math.min(100,Math.round(uw.size*2.5+40));
  const is=Math.min(100,Math.round(turns*8+40)),ov=Math.round((ap+ag+vs+is+70)/5);
  const sc2=ov>=80?"var(--s)":ov>=60?"var(--w)":"var(--d)";
  const st=[],wk=[];
  if(ap>=75)st.push("发音清晰，语音识别准确率高");else wk.push("发音可以更清晰，注意元音饱满度");
  if(ag>=75)st.push("语法基本准确，表达地道");else wk.push("注意基本语法规则，特别是时态和主谓一致");
  if(turns>=4)st.push("对话参与积极，互动良好");else wk.push("尝试多说几句，扩展对话深度");
  if(uw.size>=15)st.push("词汇量不错，表达多样");else wk.push("可以尝试使用更多不同的词汇");
  const tips=["每天坚持15分钟口语练习，效果最好","尝试跟读英文播客或TED演讲，模仿语音语调","练习时录音回听，自我发现发音问题","多看英文影视作品，培养语感","尝试用英文自言自语，描述身边事物"];
  const encs=["每一次开口都是在进步！继续保持 💪","语言学习贵在坚持，你已经迈出了重要一步 🌟","Practice makes perfect! 今天比昨天更强 🎯","敢于开口就是最大的成功！继续加油 🔥"];
  
  let h='<h2>📊 课后总结报告</h2>'+
    '<div class="score-circle" style="border-color:'+sc2+'"><div class="score-num" style="color:'+sc2+'">'+ov+'</div><div class="score-lbl">综合评分</div></div>'+
    '<div class="break-grid">'+
    '<div class="break-item"><div class="lbl">发音</div><div class="val" style="color:'+(ap>=80?"var(--s)":ap>=60?"var(--w)":"var(--d)")+'">'+ap+'</div><div class="cmt">'+(ap>=75?"👍":"")+'</div></div>'+
    '<div class="break-item"><div class="lbl">语法</div><div class="val" style="color:'+(ag>=80?"var(--s)":ag>=60?"var(--w)":"var(--d)")+'">'+ag+'</div><div class="cmt">'+(ag>=75?"👍":"")+'</div></div>'+
    '<div class="break-item"><div class="lbl">词汇</div><div class="val" style="color:'+(vs>=80?"var(--s)":vs>=60?"var(--w)":"var(--d)")+'">'+vs+'</div><div class="cmt">'+uw.size+' 词</div></div>'+
    '<div class="break-item"><div class="lbl">互动</div><div class="val" style="color:'+(is>=80?"var(--s)":is>=60?"var(--w)":"var(--d)")+'">'+is+'</div><div class="cmt">'+turns+' 轮</div></div>'+
    '</div>';
  if(st.length)h+='<div class="sum-sec"><h4>✅ 你的优势</h4><ul>'+st.map(s=>"<li>"+s+"</li>").join("")+'</ul></div>';
  if(wk.length)h+='<div class="sum-sec"><h4>🎯 待改进</h4><ul>'+wk.map(w=>"<li>"+w+"</li>").join("")+'</ul></div>';
  if(ST.corrections.length>0){
    h+='<div class="sum-sec"><h4>🔍 纠错回顾 ('+ST.corrections.length+' 处)</h4>';
    for(let i=Math.max(0,ST.corrections.length-5);i<ST.corrections.length;i++){
      const c=ST.corrections[i];
      h+='<div style="background:var(--bg);padding:8px 12px;border-radius:var(--rs);margin-bottom:6px;font-size:.82rem"><span style="color:var(--d);text-decoration:line-through">'+esc(c.original)+'</span>'+(c.corrected?' → <span style="color:var(--s);font-weight:600">'+esc(c.corrected)+'</span>':'')+'<div style="color:var(--tm);font-size:.75rem;margin-top:3px">'+esc(c.explanation)+'</div></div>';
    }
    h+='</div>';
  }
  h+='<div class="sum-sec"><h4>💪 练习建议</h4><ul>'+tips.slice(0,3).map(t=>"<li>"+t+"</li>").join("")+'</ul></div>';
  h+='<div class="enc">'+pick(encs)+'</div>';
  h+='<div style="text-align:center;color:var(--tm);font-size:.75rem;margin-top:16px">'+sc.name+' · '+turns+' 轮对话 · '+corrs+' 次纠错 · 均发音 '+ap+'</div>';
  $("sum-box").innerHTML=h;
}

function restartSession(){if(ST.scene)startSession(ST.scene);else goScene()}

if('speechSynthesis'in window){window.speechSynthesis.getVoices();window.speechSynthesis.onvoiceschanged=()=>window.speechSynthesis.getVoices()}
initScenes();toast("💡 零配置，打开即用！点击场景卡片开始练习",3500);