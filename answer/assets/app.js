/* 課堂作答：共用程式。每一頁的內容放在該頁的 window.PAGE。
   答案送到同一份 Google 表單；表單代號沿用 2026-12-26 試用版（已核對）。 */
(function(){
  var FORM = {
    base: "https://docs.google.com/forms/d/e/1FAIpQLSeewY8P_2rDkDgoeJQxqBBb-b2ordXVtfJ_efbdYvPkj5vs4A",
    entry: { sid:"entry.524271747", name:"entry.324162882", course:"entry.1868274918", unit:"entry.161367276", answer:"entry.2103518096" }
  };
  var T = {
    zh: { sid:"學號", name:"姓名", sidMsg:"請填學號", nameMsg:"請填姓名", ans:"你的回答", qMsg:"這題還沒寫",
          send:"送出", sending:"送出中…", hint:"每題都要填。寫到一半離開，回來時答案還在。",
          fail:"<b>這次沒有送出去。</b>請檢查網路後再按一次「送出」。如果還是不行，按下面的按鈕，會打開已經幫你填好的 Google 表單，在那裡按「提交」就可以。",
          open:"打開已填好的表單", done:"已收到", at:"送出時間：", shot:"請把這個畫面截圖留存，當作繳交證明。", again:"修改後再送一次",
          foot:"課堂作答｜答案會送到老師的 Google 表單", locale:"zh-TW", suffix:"｜課堂作答" },
    en: { sid:"Student ID", name:"Name", sidMsg:"Please enter your student ID", nameMsg:"Please enter your name", ans:"Your answer", qMsg:"Please answer this question",
          send:"Submit", sending:"Submitting…", hint:"Please answer every question. If you leave halfway, your answers will still be here when you come back.",
          fail:"<b>Your answers were not sent.</b> Check your connection and tap “Submit” again. If it still fails, tap the button below to open a Google Form with your answers filled in, then tap “Submit” there.",
          open:"Open the filled-in form", done:"Received", at:"Submitted at: ", shot:"Please take a screenshot of this screen as proof of submission.", again:"Edit and submit again",
          foot:"Class answers | Your answers go to your teacher's Google Form", locale:"en-US", suffix:" | Class Answers" }
  };
  var A = window.PAGE, L = T[A.lang] || T.zh;
  var $ = function(id){ return document.getElementById(id); };
  function el(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  document.documentElement.lang = A.lang === "en" ? "en" : "zh-Hant";
  document.title = A.title + L.suffix;
  $("type").textContent = A.type; $("meta").textContent = A.meta; $("title").textContent = A.title;
  ["sid","name"].forEach(function(k){ $(k+"-l").textContent = L[k]; $(k+"-msg").textContent = L[k+"Msg"]; });
  $("send").textContent = L.send; $("hint").textContent = L.hint; $("fallback-t").innerHTML = L.fail;
  $("openForm").textContent = L.open; $("done-h").textContent = L.done; $("shot").textContent = L.shot;
  $("again").textContent = L.again; $("foot").textContent = L.foot;
  if (A.note) { var n = el("div","note",A.note); $("qs").appendChild(n); }
  A.questions.forEach(function(q,i){
    var c=el("div","card"), head=el("div","qn"), b=el("b",null,String(i+1)), p=el("p",null,q);
    var lab=el("label","f",L.ans); lab.htmlFor="q"+i; lab.style.marginTop="4px";
    var t=el("textarea"); t.id="q"+i; t.rows=6;
    var m=el("div","msg",L.qMsg); m.id="q"+i+"-msg";
    head.appendChild(b); head.appendChild(p); c.appendChild(head); c.appendChild(lab); c.appendChild(t); c.appendChild(m);
    $("qs").appendChild(c);
  });
  var draftKey = "classanswer:" + A.key;
  function fields(){ var ids=["sid","name"]; A.questions.forEach(function(_,i){ ids.push("q"+i); }); return ids; }
  function saveDraft(){ var d={}; fields().forEach(function(id){ d[id]=$(id).value; }); try{ localStorage.setItem(draftKey, JSON.stringify(d)); }catch(e){} }
  try{ var d=JSON.parse(localStorage.getItem(draftKey)||"{}"); fields().forEach(function(id){ if(d[id]) $(id).value=d[id]; }); }catch(e){}
  fields().forEach(function(id){ $(id).addEventListener("input", function(){ $(id).classList.remove("bad"); $(id+"-msg").style.display="none"; saveDraft(); }); });
  function packAnswer(){ return A.questions.map(function(q,i){ return "【第 "+(i+1)+" 題】\n"+$("q"+i).value.trim(); }).join("\n\n"); }
  function payload(){ var E=FORM.entry, o={}; o[E.sid]=$("sid").value.trim(); o[E.name]=$("name").value.trim(); o[E.course]=A.course; o[E.unit]=A.unitLabel; o[E.answer]=packAnswer(); return o; }
  function validate(){
    var first=null;
    fields().forEach(function(id){ var bad=!$(id).value.trim(); $(id).classList.toggle("bad",bad); $(id+"-msg").style.display=bad?"block":"none"; if(bad&&!first) first=$(id); });
    if(first){ first.scrollIntoView({behavior:"smooth",block:"center"}); first.focus({preventScroll:true}); return false; }
    return true;
  }
  function prefillUrl(){ var u=new URL(FORM.base+"/viewform"); u.searchParams.set("usp","pp_url"); var p=payload(); Object.keys(p).forEach(function(k){ u.searchParams.set(k,p[k]); }); return u.toString(); }
  function showDone(){
    var t=new Date().toLocaleString(L.locale,{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
    $("when").textContent=L.at+t; $("who").textContent=$("sid").value.trim()+"　"+$("name").value.trim()+(A.lang==="en"?" | ":"｜")+A.title;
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
  window.__classAnswer={payload:payload,prefillUrl:prefillUrl,packAnswer:packAnswer};
})();
