/* 課後習題：共用程式。每一頁的題目放在該頁的 window.QUIZ（頁面上沒有答案）。
   答案送到同一份 Google 表單「課堂作答」，表單代號與個案作答頁相同。 */
(function(){
  var FORM = {
    base: "https://docs.google.com/forms/d/e/1FAIpQLSeewY8P_2rDkDgoeJQxqBBb-b2ordXVtfJ_efbdYvPkj5vs4A",
    entry: { sid:"entry.524271747", name:"entry.324162882", course:"entry.1868274918", unit:"entry.161367276", answer:"entry.2103518096" }
  };
  var T = {
    zh: { sid:"學號", name:"姓名", sidMsg:"請填學號", nameMsg:"請填姓名", ans:"你的回答", qMsg:"這題還沒寫", mcMsg:"這題還沒選",
          mcSec:"選擇題", mcN:"共 {n} 題，每題選一個最適合的答案", esSec:"問答題", esN:"共 {n} 題，請用自己的話回答",
          prog:"已完成 {d} / {t}", tag:"課後習題",
          send:"送出", sending:"送出中…", hint:"每題都要作答。寫到一半離開，回來時答案還在。",
          fail:"<b>這次沒有送出去。</b>請檢查網路後再按一次「送出」。如果還是不行，按下面的按鈕，會打開已經幫你填好的 Google 表單，在那裡按「提交」就可以。",
          open:"打開已填好的表單", done:"已收到", at:"送出時間：", shot:"請把這個畫面截圖留存，當作繳交證明。", again:"修改後再送一次",
          mine:"你的選擇題作答：", foot:"課後習題｜答案會送到老師的 Google 表單", locale:"zh-TW", suffix:"｜課後習題" },
    en: { sid:"Student ID", name:"Name", sidMsg:"Please enter your student ID", nameMsg:"Please enter your name", ans:"Your answer", qMsg:"Please answer this question", mcMsg:"Please choose an answer",
          mcSec:"Multiple choice", mcN:"{n} questions. Choose the best answer for each.", esSec:"Short answer", esN:"{n} questions. Answer in your own words.",
          prog:"Done {d} / {t}", tag:"Practice Questions",
          send:"Submit", sending:"Submitting…", hint:"Please answer every question. If you leave halfway, your answers will still be here when you come back.",
          fail:"<b>Your answers were not sent.</b> Check your connection and tap “Submit” again. If it still fails, tap the button below to open a Google Form with your answers filled in, then tap “Submit” there.",
          open:"Open the filled-in form", done:"Received", at:"Submitted at: ", shot:"Please take a screenshot of this screen as proof of submission.", again:"Edit and submit again",
          mine:"Your multiple-choice answers: ", foot:"Practice questions | Your answers go to your teacher's Google Form", locale:"en-US", suffix:" | Practice Questions" }
  };
  var Q = window.QUIZ, L = T[Q.lang] || T.zh, LET = ["A","B","C","D","E","F"];
  var $ = function(id){ return document.getElementById(id); };
  function el(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function fmt(s,o){ return s.replace(/\{(\w+)\}/g,function(_,k){ return o[k]; }); }
  document.documentElement.lang = Q.lang === "en" ? "en" : "zh-Hant";
  document.title = Q.title + L.suffix;
  $("type").textContent = L.tag; $("meta").textContent = Q.meta; $("title").textContent = Q.title;
  ["sid","name"].forEach(function(k){ $(k+"-l").textContent = L[k]; $(k+"-msg").textContent = L[k+"Msg"]; });
  $("send").textContent = L.send; $("hint").textContent = L.hint; $("fallback-t").innerHTML = L.fail;
  $("openForm").textContent = L.open; $("done-h").textContent = L.done; $("shot").textContent = L.shot;
  $("again").textContent = L.again; $("foot").textContent = L.foot;
  var box = $("qs"), nMC = Q.mc.length, nES = Q.es.length;
  var prog = el("div","prog"); box.appendChild(prog);
  function sec(t,n){ var h=el("h2","sec",t); h.appendChild(el("small",null,n)); box.appendChild(h); }
  sec(L.mcSec, fmt(L.mcN,{n:nMC}));
  Q.mc.forEach(function(m,i){
    var c=el("div","card"), head=el("div","qn"); head.appendChild(el("b",null,String(i+1))); head.appendChild(el("p",null,m.q));
    var g=el("div","opts"); g.id="m"+i; g.setAttribute("role","radiogroup");
    m.o.forEach(function(t,j){
      var lab=el("label","opt"), r=document.createElement("input"); r.type="radio"; r.name="m"+i; r.value=LET[j];
      lab.appendChild(r); lab.appendChild(el("span","lt",LET[j]+".")); lab.appendChild(el("span",null,t)); g.appendChild(lab);
    });
    var msg=el("div","msg",L.mcMsg); msg.id="m"+i+"-msg";
    c.appendChild(head); c.appendChild(g); c.appendChild(msg); box.appendChild(c);
  });
  sec(L.esSec, fmt(L.esN,{n:nES}));
  Q.es.forEach(function(q,i){
    var c=el("div","card"), head=el("div","qn"); head.appendChild(el("b",null,String(i+1))); head.appendChild(el("p",null,q));
    var lab=el("label","f",L.ans); lab.htmlFor="e"+i; lab.style.marginTop="4px";
    var t=el("textarea"); t.id="e"+i; t.rows=6;
    var m=el("div","msg",L.qMsg); m.id="e"+i+"-msg";
    c.appendChild(head); c.appendChild(lab); c.appendChild(t); c.appendChild(m); box.appendChild(c);
  });
  function mcVal(i){ var r=document.querySelector('input[name="m'+i+'"]:checked'); return r?r.value:""; }
  function texts(){ var ids=["sid","name"]; for(var i=0;i<nES;i++) ids.push("e"+i); return ids; }
  function updProg(){ var d=0; for(var i=0;i<nMC;i++) if(mcVal(i)) d++; for(var j=0;j<nES;j++) if($("e"+j).value.trim()) d++; prog.textContent=fmt(L.prog,{d:d,t:nMC+nES}); }
  var draftKey = "classquiz:" + Q.key;
  function saveDraft(){ var d={}; texts().forEach(function(id){ d[id]=$(id).value; }); var m=[]; for(var i=0;i<nMC;i++) m.push(mcVal(i)); d.mc=m; try{ localStorage.setItem(draftKey, JSON.stringify(d)); }catch(e){} }
  try{ var d=JSON.parse(localStorage.getItem(draftKey)||"{}");
    texts().forEach(function(id){ if(d[id]) $(id).value=d[id]; });
    (d.mc||[]).forEach(function(v,i){ if(v&&i<nMC){ var r=document.querySelector('input[name="m'+i+'"][value="'+v+'"]'); if(r) r.checked=true; } });
  }catch(e){}
  texts().forEach(function(id){ $(id).addEventListener("input", function(){ $(id).classList.remove("bad"); $(id+"-msg").style.display="none"; saveDraft(); updProg(); }); });
  for(var i=0;i<nMC;i++)(function(i){ $("m"+i).addEventListener("change", function(){ $("m"+i).classList.remove("bad"); $("m"+i+"-msg").style.display="none"; saveDraft(); updProg(); }); })(i);
  updProg();
  function mcCode(){ var s=""; for(var i=0;i<nMC;i++) s+=(mcVal(i)||"-"); return s; }
  function packAnswer(){
    var out=["選擇題代碼 MC="+mcCode(),"","【選擇題】"], line=[];
    for(var i=0;i<nMC;i++){ line.push((i+1)+"."+(mcVal(i)||"-")); if(line.length===5||i===nMC-1){ out.push(line.join("  ")); line=[]; } }
    for(var j=0;j<nES;j++){ out.push(""); out.push("【問答 "+(j+1)+"】"); out.push($("e"+j).value.trim()); }
    return out.join("\n");
  }
  function payload(){ var E=FORM.entry, o={}; o[E.sid]=$("sid").value.trim(); o[E.name]=$("name").value.trim(); o[E.course]=Q.course; o[E.unit]=Q.unitLabel; o[E.answer]=packAnswer(); return o; }
  function validate(){
    var first=null;
    function mark(node,msgId,bad){ node.classList.toggle("bad",bad); $(msgId).style.display=bad?"block":"none"; if(bad&&!first) first=node; }
    ["sid","name"].forEach(function(id){ mark($(id),id+"-msg",!$(id).value.trim()); });
    for(var i=0;i<nMC;i++) mark($("m"+i),"m"+i+"-msg",!mcVal(i));
    for(var j=0;j<nES;j++) mark($("e"+j),"e"+j+"-msg",!$("e"+j).value.trim());
    if(first){ first.scrollIntoView({behavior:"smooth",block:"center"}); if(first.focus) first.focus({preventScroll:true}); return false; }
    return true;
  }
  function prefillUrl(){ var u=new URL(FORM.base+"/viewform"); u.searchParams.set("usp","pp_url"); var p=payload(); Object.keys(p).forEach(function(k){ u.searchParams.set(k,p[k]); }); return u.toString(); }
  function showDone(){
    var t=new Date().toLocaleString(L.locale,{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
    $("when").textContent=L.at+t; $("who").textContent=$("sid").value.trim()+"　"+$("name").value.trim()+(Q.lang==="en"?" | ":"｜")+Q.title;
    $("mine").textContent=L.mine+mcCode();
    $("f").hidden=true; $("done").hidden=false; window.scrollTo(0,0);
  }
  var busy=false;
  $("f").addEventListener("submit", function(ev){
    ev.preventDefault(); if(busy||!validate()) return;
    busy=true; $("send").disabled=true; $("send").textContent=L.sending; $("fallback").style.display="none";
    var body=new URLSearchParams(payload()); var ctrl=("AbortController" in window)?new AbortController():null;
    var timer=setTimeout(function(){ if(ctrl) ctrl.abort(); },15000);
    fetch(FORM.base+"/formResponse",{method:"POST",mode:"no-cors",body:body,signal:ctrl?ctrl.signal:undefined})
      .then(function(){ clearTimeout(timer); showDone(); })
      .catch(function(){ clearTimeout(timer); $("fallback").style.display="block"; $("fallback").scrollIntoView({behavior:"smooth",block:"center"}); })
      .then(function(){ busy=false; $("send").disabled=false; $("send").textContent=L.send; });
  });
  $("openForm").addEventListener("click", function(){ window.open(prefillUrl(),"_blank"); });
  $("again").addEventListener("click", function(){ $("done").hidden=true; $("f").hidden=false; });
  window.__classQuiz={payload:payload,prefillUrl:prefillUrl,packAnswer:packAnswer,mcCode:mcCode};
})();
