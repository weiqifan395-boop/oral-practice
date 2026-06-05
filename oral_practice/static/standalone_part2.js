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