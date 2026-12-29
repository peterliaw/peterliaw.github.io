/* 課堂作答（Supabase 版）：學號＋四位數密碼，答案存進老師的 Supabase。
   頁面要先載入 ans-config.js、ans-common.js，再載入這支。 */
(function(){
  var SCRIPT = document.currentScript && document.currentScript.src;
  var T = {
    zh: { sid:"學號", sidMsg:"請填學號", sidBad:"學號只能填英文字母和數字（4 到 15 個字，至少 3 個數字），不用填姓名",
          pin:"密碼（4 位數字）", pinMsg:"請填老師給你的 4 位數密碼", pinBad:"學號或密碼不對，請再確認一次",
          locked:"密碼錯太多次，先鎖住 15 分鐘。忘記密碼請找老師重設。", remember:"這是我自己的手機，下次不用再輸入",
          as:"以 {sid} 交作答", swap:"不是你？換人", expired:"請重新輸入學號和密碼。",
          ans:"你的回答", qMsg:"這題還沒寫", tooLong:"這題太長了，請縮短到 6000 字以內",
          send:"送出", sending:"送出中…", hint:"每題都要填。寫到一半離開，回來時答案還在。",
          fail:"<b>這次沒有送出去。</b>請檢查網路後再按一次「送出」。如果還是不行，按下面的按鈕，會打開已經幫你填好的 Google 表單，在那裡按「提交」就可以。",
          open:"打開已填好的表單", closed:"這份作答已經停止收件，有問題請問老師。", many:"這份作答你已經送太多次了，請直接找老師。",
          done:"已收到", at:"送出時間：", times:"（這是你第 {n} 次送出，老師會看最新的一份）",
          due:"繳交期限：{t}", overdue:"已經過了期限，現在交還是會收，但會標示遲交。", lateDone:"已收到（遲交）", lateNote:"這次送出已經過了繳交期限（{t}），會標示為遲交。",
          shot:"想確認有沒有交，可以隨時到「查我的繳交紀錄」查。", check:"查我的繳交紀錄", again:"修改後再送一次",
          foot:"課堂作答｜答案只有老師看得到", suffix:"｜課堂作答", sep:"｜", other:"English" },
    en: { sid:"Student ID", sidMsg:"Please enter your student ID", sidBad:"Use letters and numbers only (4 to 15 characters, at least 3 digits). No name needed.",
          pin:"Password (4 digits)", pinMsg:"Please enter the 4-digit password from your teacher", pinBad:"Student ID or password is incorrect. Please check again.",
          locked:"Too many wrong tries. Locked for 15 minutes. If you forgot your password, ask your teacher to reset it.", remember:"This is my own phone; remember me",
          as:"Submitting as {sid}", swap:"Not you? Switch", expired:"Please enter your student ID and password again.",
          ans:"Your answer", qMsg:"Please answer this question", tooLong:"This answer is too long. Please keep it under 6,000 characters.",
          send:"Submit", sending:"Submitting…", hint:"Please answer every question. If you leave halfway, your answers will still be here when you come back.",
          fail:"<b>Your answers were not sent.</b> Check your connection and tap “Submit” again. If it still fails, tap the button below to open a Google Form with your answers filled in, then tap “Submit” there.",
          open:"Open the filled-in form", closed:"This assignment is no longer accepting answers. Please ask your teacher.", many:"You have submitted this too many times. Please talk to your teacher.",
          done:"Received", at:"Submitted at: ", times:"(This is submission no. {n}. Your teacher reads the latest one.)",
          due:"Due: {t}", overdue:"The deadline has passed. You can still submit, but it will be marked late.", lateDone:"Received (late)", lateNote:"This submission is after the deadline ({t}) and will be marked late.",
          shot:"You can check your submissions any time under “My submissions”.", check:"My submissions", again:"Edit and submit again",
          foot:"Class answers | Only your teacher can read your answers", suffix:" | Class Answers", sep:" | ", other:"中文" }
  };
  var A = window.PAGE, L = T[A.lang] || T.zh;
  var $ = function(id){ return document.getElementById(id); };
  function el(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  var UNIT = A.unit || String(A.key).replace(/-en$/, "");
  var COURSE = UNIT.split("-")[0];

  document.documentElement.lang = A.lang === "en" ? "en" : "zh-Hant";
  document.title = A.title + L.suffix;
  $("type").textContent = A.type; $("meta").textContent = A.meta; $("title").textContent = A.title;
  if ($("name")) { var nr = $("name").closest(".row"); if (nr) nr.parentNode.removeChild(nr); }   // 不收姓名
  $("sid-l").textContent = L.sid; $("sid-msg").textContent = L.sidMsg;

  // 身分區：學號＋密碼（未登入）或「以 ○○ 交作答」（已登入）
  var sidRow = $("sid").closest(".row"), card = sidRow.parentNode;
  var pinRow = el("div","row"); pinRow.id = "pinRow";
  pinRow.innerHTML = '<label class="f" for="pin"></label><input type="password" id="pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"><div class="msg" id="pin-msg"></div>' +
    '<label class="hint" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="remember" checked style="width:20px;height:20px"><span id="remember-l"></span></label>';
  card.appendChild(pinRow);
  $("pin").style.cssText = "width:100%;font:inherit;font-size:16px;color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:10px 12px;background:#fff";
  pinRow.querySelector("label.f").textContent = L.pin; $("pin-msg").textContent = L.pinMsg; $("remember-l").textContent = L.remember;
  var who = el("div","row"); who.id = "whoRow";
  who.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><b id="asTxt" style="color:var(--navy)"></b><button type="button" id="swap" style="background:#fff;color:var(--navy);border:1px solid var(--navy);padding:6px 12px;font-size:14px"></button></div>';
  card.insertBefore(who, sidRow);
  $("swap").textContent = L.swap;
  var authMsg = el("div","msg",""); authMsg.id = "auth-msg"; card.appendChild(authMsg);
  var dueLine = el("div","hint",""); dueLine.id = "dueLine"; dueLine.hidden = true; dueLine.style.cssText = "margin-top:8px;font-size:15px;color:var(--ink)";
  who.appendChild(dueLine);
  function loadDue(){
    var t = ANS.getToken(); if (!t) { dueLine.hidden = true; return; }
    ANS.rpc("ans_s_unit", { p_token: t.token, p_unit: UNIT }).then(function(r){
      if (!r || !r.due_at) { dueLine.hidden = true; return; }
      var over = new Date(r.due_at).getTime() < Date.now();
      dueLine.textContent = L.due.replace("{t}", ANS.fmtTime(r.due_at, A.lang)) + (over ? "　" + L.overdue : "");
      dueLine.style.color = over ? "var(--err)" : "var(--ink)"; dueLine.hidden = false;
    }).catch(function(e){ if (e.code === "unauthorized") { ANS.clearToken(); paintWho(); authMsg.textContent = L.expired; authMsg.style.display = "block"; } });
  }

  function paintWho(){
    var t = ANS.getToken();
    who.hidden = !t; sidRow.hidden = !!t; pinRow.hidden = !!t;
    if (t) $("asTxt").textContent = L.as.replace("{sid}", t.sid);
    if (t) loadDue(); else dueLine.hidden = true;
  }
  $("swap").addEventListener("click", function(){ ANS.clearToken(); $("sid").value = ""; $("pin").value = ""; paintWho(); $("sid").focus(); });
  paintWho();

  $("send").textContent = L.send; $("hint").textContent = L.hint; $("fallback-t").innerHTML = L.fail;
  $("openForm").textContent = L.open; $("done-h").textContent = L.done; $("shot").textContent = L.shot;
  $("again").textContent = L.again; $("foot").textContent = L.foot;
  var checkUrl = new URL("../check/", SCRIPT || location.href);
  checkUrl.searchParams.set("c", COURSE); if (A.lang === "en") checkUrl.searchParams.set("lang", "en");
  var chk = $("checkLink");
  if (!chk) { chk = el("a", "ghost", L.check); chk.id = "checkLink"; chk.style.cssText = "display:block;text-align:center;text-decoration:none;box-sizing:border-box;border-radius:8px";
              $("again").parentNode.insertBefore(chk, $("again")); }
  chk.textContent = L.check; chk.href = checkUrl.toString();
  var stat = el("div", "msg", ""); stat.id = "stat"; $("send").parentNode.insertBefore(stat, $("hint"));

  if (A.note) { $("qs").appendChild(el("div","note",A.note)); }
  A.questions.forEach(function(q,i){
    var c=el("div","card"), head=el("div","qn"), b=el("b",null,i+1), p=el("p",null,q);
    var lab=el("label","f",L.ans); lab.htmlFor="q"+i; lab.style.marginTop="4px";
    var t=document.createElement("textarea"); t.id="q"+i; t.rows=6;
    var m=el("div","msg",L.qMsg); m.id="q"+i+"-msg";
    head.appendChild(b); head.appendChild(p); c.appendChild(head); c.appendChild(lab); c.appendChild(t); c.appendChild(m);
    $("qs").appendChild(c);
  });

  // 草稿只存答案（不存密碼），沿用舊版的草稿鍵名
  var draftKey = "classanswer:" + UNIT;             // 中英文版共用同一份草稿（切換語言時答案跟著過去）
  function qids(){ return A.questions.map(function(_,i){ return "q"+i; }); }
  function saveDraft(){ var d={}; qids().forEach(function(id){ d[id]=$(id).value; }); try{ localStorage.setItem(draftKey, JSON.stringify(d)); }catch(e){} }
  try{ var d=JSON.parse(localStorage.getItem(draftKey) || localStorage.getItem("classanswer:" + A.key) || "{}"); qids().forEach(function(id){ if(d[id]) $(id).value=d[id]; }); }catch(e){}
  ["sid","pin"].concat(qids()).forEach(function(id){ $(id).addEventListener("input", function(){ $(id).classList.remove("bad"); $(id+"-msg").style.display="none"; authMsg.style.display="none"; if(id.charAt(0)==="q") saveDraft(); }); });

  function setMsg(id, msg, bad){ $(id).classList.toggle("bad", bad); $(id+"-msg").textContent = msg; $(id+"-msg").style.display = bad ? "block" : "none"; }
  function validate(){
    var first = null, ids = qids();
    if (!ANS.getToken()) ids = ["sid","pin"].concat(ids);
    ids.forEach(function(id){
      var v = $(id).value.trim(), bad = !v, msg = id==="sid" ? L.sidMsg : id==="pin" ? L.pinMsg : L.qMsg;
      if (!bad && id==="sid" && !ANS.sidOk(ANS.normSid(v))) { bad = true; msg = L.sidBad; }
      if (!bad && id==="pin" && !ANS.pinOk(ANS.normPin(v))) { bad = true; msg = L.pinMsg; }
      if (!bad && id.charAt(0)==="q" && v.length > 6000) { bad = true; msg = L.tooLong; }
      setMsg(id, msg, bad);
      if (bad && !first) first = $(id);
    });
    if(first){ first.scrollIntoView({behavior:"smooth",block:"center"}); first.focus({preventScroll:true}); return false; }
    return true;
  }
  function answers(){ return A.questions.map(function(_,i){ return $("q"+i).value.trim(); }); }
  function packAnswer(){ return answers().map(function(a,i){ return "【第 "+(i+1)+" 題】\n"+a; }).join("\n\n"); }
  function currentSid(){ var t = ANS.getToken(); return t ? t.sid : ANS.normSid($("sid").value); }
  function prefillUrl(){
    var F=ANS.config.FORM, E=F.entry, u=new URL(F.base+"/viewform"); u.searchParams.set("usp","pp_url");
    u.searchParams.set(E.sid, currentSid()); u.searchParams.set(E.course, A.course);
    u.searchParams.set(E.unit, A.unitLabel); u.searchParams.set(E.answer, packAnswer());
    return u.toString();
  }
  function showDone(r){
    $("when").textContent = L.at + ANS.fmtTime(r.submitted_at, A.lang);
    $("who").textContent = r.sid + L.sep + A.title + (r.times > 1 ? " " + L.times.replace("{n}", r.times) : "");
    $("done-h").textContent = r.late ? L.lateDone : L.done;
    var ln = $("lateNote"); if (!ln) { ln = el("p","hint",""); ln.id = "lateNote"; ln.style.cssText = "color:var(--err);font-weight:700;margin-top:10px"; $("who").parentNode.insertBefore(ln, $("who").nextSibling); }
    ln.textContent = r.late ? L.lateNote.replace("{t}", ANS.fmtTime(r.due_at, A.lang)) : ""; ln.hidden = !r.late;
    $("f").hidden=true; $("done").hidden=false; window.scrollTo(0,0);
  }
  function showAuth(msg){ paintWho(); authMsg.textContent = msg; authMsg.style.display = msg ? "block" : "none"; card.scrollIntoView({behavior:"smooth",block:"center"}); }

  function ensureToken(){
    var t = ANS.getToken();
    if (t) return Promise.resolve(t);
    return ANS.login(ANS.normSid($("sid").value), ANS.normPin($("pin").value), $("remember").checked)
      .then(function(r){ $("pin").value = ""; paintWho(); return r; });
  }

  var busy=false;
  $("f").addEventListener("submit", function(ev){
    ev.preventDefault(); if(busy||!validate()) return;
    busy=true; $("send").disabled=true; $("send").textContent=L.sending; $("fallback").style.display="none"; stat.style.display="none"; authMsg.style.display="none";
    var hadToken = !!ANS.getToken();
    ensureToken()
      .then(function(t){ return ANS.rpc("ans_s_submit", { p_token: t.token, p_unit: UNIT, p_answers: answers(), p_lang: A.lang === "en" ? "en" : "zh" }); })
      .then(function(r){ saveDraft(); showDone(r); })
      .catch(function(e){
        var c = e.code || "";
        if (c === "unauthorized") {
          ANS.clearToken();
          if (hadToken) showAuth(L.expired); else { $("pin").value = ""; showAuth(""); setMsg("pin", L.pinBad, true); }
        }
        else if (c === "locked") { $("pin").value = ""; showAuth(L.locked); }
        else if (c === "answer_too_long") { stat.textContent = L.tooLong; stat.style.display = "block"; }
        else if (c === "unit_closed") { stat.textContent = L.closed; stat.style.display = "block"; }
        else if (c === "too_many") { stat.textContent = L.many; stat.style.display = "block"; }
        else if (c === "answer_empty") { validate(); }
        else { $("fallback").style.display="block"; $("fallback").scrollIntoView({behavior:"smooth",block:"center"}); }
      })
      .then(function(){ busy=false; $("send").disabled=false; $("send").textContent=L.send; });
  });
  $("openForm").addEventListener("click", function(){ window.open(prefillUrl(),"_blank"); });
  $("again").addEventListener("click", function(){ $("done").hidden=true; $("f").hidden=false; paintWho(); });

  // 中／EN 一鍵切換：有另一種語言版本才顯示；記住學生上次選的語言，下次打開中文頁會自動換到英文版（反之亦然）
  var LANG_KEY = "ans_lang";
  var otherUrl = new URL(A.lang === "en" ? "../" : "en/", location.href); otherUrl.search = ""; otherUrl.hash = "";
  var langLink = el("a", null, L.other); langLink.id = "langLink"; langLink.href = otherUrl.toString(); langLink.hidden = true;
  langLink.style.cssText = "float:right;font-size:14px;color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:999px;padding:2px 12px;text-decoration:none;margin-left:10px";
  var hw = document.querySelector("header .wrap"); hw.insertBefore(langLink, hw.firstChild);
  langLink.addEventListener("click", function(){ saveDraft(); try{ localStorage.setItem(LANG_KEY, A.lang === "en" ? "zh" : "en"); }catch(e){} });
  var pref = null; try { pref = localStorage.getItem(LANG_KEY); } catch(e){}
  fetch(otherUrl.toString(), { method: "HEAD", cache: "no-store" }).then(function(r){
    if (!r.ok) return;
    if (pref && pref !== A.lang) { saveDraft(); location.replace(otherUrl.toString()); return; }
    langLink.hidden = false;
  }).catch(function(){});

  window.__classAnswer = { unit: UNIT, course: COURSE, answers: answers, prefillUrl: prefillUrl, checkUrl: checkUrl.toString() }; // 測試用
})();
