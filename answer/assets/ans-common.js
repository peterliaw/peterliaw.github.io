/* 學生作答（Supabase 版）共用小工具：學號整理、呼叫資料庫、時間格式 */
(function () {
  var C = window.ANS_CONFIG || {};
  var FW = "０１２３４５６７８９ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ";
  var HW = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

  // 與資料庫 ans_sid 同一套：全形轉半形、去空白、轉大寫
  function normSid(s) {
    s = String(s || "");
    var out = "";
    for (var i = 0; i < s.length; i++) { var k = FW.indexOf(s[i]); out += k >= 0 ? HW[k] : s[i]; }
    return out.replace(/[\s\u3000]/g, "").toUpperCase();
  }
  // 4～15 個英數字、至少 3 個數字
  function sidOk(s) { return /^[A-Z0-9]{4,15}$/.test(s) && s.replace(/[^0-9]/g, "").length >= 3; }

  function fmtTime(iso, lang) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleString(lang === "en" ? "en-US" : "zh-TW", {
      timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }) + (lang === "en" ? " (Taipei)" : "");
  }

  // 呼叫資料庫函式；失敗時丟出 {code, msg, net}
  function rpc(fn, args, token) {
    var h = { "apikey": C.SUPABASE_KEY, "Content-Type": "application/json", "Accept": "application/json" };
    if (token) h["Authorization"] = "Bearer " + token;
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    return fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: h, body: JSON.stringify(args || {}), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (r.ok) return j;
        var err = new Error((j && (j.message || j.msg)) || ("HTTP " + r.status));
        err.code = (j && j.message) || ""; err.status = r.status; err.net = r.status >= 500 || r.status === 0;
        throw err;
      });
    }, function () {
      clearTimeout(timer);
      var err = new Error("network"); err.net = true; err.code = "network"; throw err;
    });
  }

  function signIn(email, pw) {
    return fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/token?grant_type=password", {
      method: "POST", headers: { "apikey": C.SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: pw })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.access_token) { var e = new Error("login"); e.status = r.status; throw e; }
        return { token: j.access_token, email: (j.user && j.user.email) || email,
                 exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000 };
      });
    }, function () { var e = new Error("network"); e.net = true; throw e; });
  }

  // 學生：學號＋四碼換通行證。通行證與 Classroom Hub 學生入口共用同一組鍵名（同一個網站）。
  var TK = "hub_s_token", TS = "hub_s_sid";
  function getToken() {
    try { var t = sessionStorage.getItem(TK) || localStorage.getItem(TK), s = sessionStorage.getItem(TS) || localStorage.getItem(TS);
          return t && s ? { token: t, sid: s } : null; } catch (e) { return null; }
  }
  function saveToken(t, sid, remember) {
    try { clearToken(); var st = remember ? localStorage : sessionStorage; st.setItem(TK, t); st.setItem(TS, sid); } catch (e) {}
  }
  function clearToken() { try { [localStorage, sessionStorage].forEach(function (st) { st.removeItem(TK); st.removeItem(TS); }); } catch (e) {} }
  function pinOk(p) { return /^[0-9]{4}$/.test(p); }
  function normPin(p) { return normSid(p); }
  // 成功回傳 {token, sid}；失敗丟出 code = unauthorized | locked | network
  function login(sid, pin, remember) {
    return rpc("hub_s_login", { p_sid: sid, p_pin: pin }).then(function (r) {
      if (!r || r.error || !r.token) { var e = new Error((r && r.error) || "unauthorized"); e.code = (r && r.error) || "unauthorized"; throw e; }
      saveToken(r.token, r.sid, remember); return r;
    });
  }

  window.ANS = { normSid: normSid, sidOk: sidOk, fmtTime: fmtTime, rpc: rpc, signIn: signIn, config: C,
                 login: login, getToken: getToken, clearToken: clearToken, pinOk: pinOk, normPin: normPin };
})();
