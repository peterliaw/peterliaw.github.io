/* 課程即時公告白板：共用程式（學生頁與老師頁都用） V1 2026-12-28 */
(function () {
  'use strict';
  var cfg = window.LB_CONFIG || {};
  var DEMO = !(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  var LB = { DEMO: DEMO, cfg: cfg };

  // ---------- 小工具 ----------
  LB.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  // 純文字轉 HTML：保留換行，https 網址變成可點的連結
  LB.textToHtml = function (s) {
    var out = '', re = /https:\/\/[^\s<>"'）】」]+/g, last = 0, m;
    s = String(s || '');
    while ((m = re.exec(s))) {
      var url = m[0].replace(/[.,;:!?。，、；：！？)]+$/, '');
      out += LB.esc(s.slice(last, m.index)) +
        '<a href="' + LB.esc(url) + '" target="_blank" rel="noopener noreferrer">' + LB.esc(url) + '</a>';
      last = m.index + url.length;
      re.lastIndex = last;
    }
    return out + LB.esc(s.slice(last));
  };
  LB.isHttps = function (u) { return /^https:\/\/[^\s]+$/.test(String(u || '')); };
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  var WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // lang 不給或 'zh'＝中文；'en'＝英文（學生頁一鍵切換用）
  LB.fmtTime = function (iso, lang) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    var w = lang === 'en' ? ' (' + WEEK_EN[d.getDay()] + ')' : '（' + WEEK[d.getDay()] + '）';
    return (d.getMonth() + 1) + '/' + d.getDate() + w + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };
  LB.boardUrl = function (code) {
    var base = cfg.SITE_BASE || new URL('./', location.href).href;
    if (!/\/$/.test(base)) base += '/';
    return base + '?b=' + encodeURIComponent(code);
  };
  LB.copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    }
    return Promise.resolve(fallback());
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  };
  LB.toast = function (msg) {
    var t = document.getElementById('lb-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'lb-toast'; t.className = 'toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1800);
  };
  // QR code：回傳 <img>（data URL），size 是最小像素寬
  LB.qrImg = function (text, size) {
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), cell = Math.max(2, Math.floor((size || 240) / (n + 8)));
    var img = new Image();
    img.src = q.createDataURL(cell, cell * 4);
    img.alt = 'QR code：' + text;
    return img;
  };
  // 下載用的 PNG（白底、四周留白），px 是大約寬度
  LB.qrPng = function (text, px) {
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), cell = Math.max(4, Math.floor((px || 900) / (n + 8))), m = cell * 4;
    var c = document.createElement('canvas'); c.width = c.height = n * cell + m * 2;
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(m + k * cell, m + r * cell, cell, cell);
    return c.toDataURL('image/png');
  };
  // 發布前檢查：看起來像學號、手機、信箱、身分證字號
  LB.privacyHits = function (s) {
    s = String(s || ''); var hits = [];
    if (/(^|[^0-9A-Za-z])[A-Za-z]?\d{7,10}([^0-9]|$)/.test(s)) hits.push('一串像學號的數字');
    if (/09\d{2}[-\s]?\d{3}[-\s]?\d{3}/.test(s)) hits.push('手機號碼');
    if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s)) hits.push('電子信箱');
    if (/[A-Z][12]\d{8}/.test(s)) hits.push('身分證字號');
    return hits;
  };
  // 白板顯示名稱：學校課程「115-2｜課名」；其他（企業培訓等）「名稱｜1/15」
  LB.fmtDate = function (d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
    return m ? (+m[2]) + '/' + (+m[3]) : '';
  };
  LB.boardLabel = function (b) {
    if (!b) return '';
    if (b.term) return b.term + '｜' + b.course_name;
    var d = LB.fmtDate(b.event_date);
    return d ? b.course_name + '｜' + d : b.course_name;
  };
  LB.boardSub = function (b, lang) {
    if (!b) return '';
    if (b.term) return lang === 'en' ? 'Semester ' + b.term : b.term + ' 學期';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(b.event_date || ''));
    return m ? m[1] + '/' + (+m[2]) + '/' + (+m[3]) : '';
  };
  // 滿意度調查預設題目（每塊白板可改）
  LB.DEFAULT_SURVEY = [
    { id: 'q1', type: 'scale', text: '課程內容對我有幫助' },
    { id: 'q2', type: 'scale', text: '講師表達清楚' },
    { id: 'q3', type: 'scale', text: '時間安排適當' },
    { id: 'q4', type: 'scale', text: '整體而言，我對這次課程感到滿意' },
    { id: 'q5', type: 'scale', text: '我願意推薦這門課給別人' },
    { id: 'o1', type: 'text', text: '最有收穫的地方' },
    { id: 'o2', type: 'text', text: '建議改進的地方' },
    { id: 'o3', type: 'text', text: '其他想說的' }
  ];
  // 預設題目的英文版：只翻和預設題目一字不差的題目，老師自己改過或新增的題目照原文顯示
  var SURVEY_EN = {
    '課程內容對我有幫助': 'The course content was helpful to me',
    '講師表達清楚': 'The instructor explained things clearly',
    '時間安排適當': 'The time was well arranged',
    '整體而言，我對這次課程感到滿意': 'Overall, I am satisfied with this course',
    '我願意推薦這門課給別人': 'I would recommend this course to others',
    '最有收穫的地方': 'What I gained the most from',
    '建議改進的地方': 'What could be improved',
    '其他想說的': 'Anything else you would like to say'
  };
  LB.surveyText = function (text, lang) {
    return lang === 'en' && SURVEY_EN[String(text || '').trim()] || text;
  };
  // 這支手機的隨機記號：只用來擋重複填答，不含任何個人資料
  LB.deviceToken = function () {
    var t = null;
    try { t = localStorage.getItem('lb_device'); } catch (e) {}
    if (!t || !/^[A-Za-z0-9_-]{16,64}$/.test(t)) {
      var a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(32);
      crypto.getRandomValues(b); t = '';
      for (var i = 0; i < 32; i++) t += a[b[i] % 62];
      try { localStorage.setItem('lb_device', t); } catch (e) {}
    }
    return t;
  };
  LB.codeOk = function (c) { return /^[a-z0-9]{6,20}$/.test(String(c || '')); };

  // ---------- 示範模式：資料存在瀏覽器 ----------
  var KEY = 'lb_demo_v2';
  function dLoad() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.boards) return d; } catch (e) {}
    var now = Date.now(), b1 = 'demo-' + Math.random().toString(36).slice(2), b2 = 'demo-' + Math.random().toString(36).slice(2);
    var d0 = {
      boards: [
        { id: b1, code: 'k7f3q9xwmd', term: '115-2', course_name: '服務業管理（示範）', is_open: true, created_at: new Date(now - 864e5 + 1000).toISOString(), updated_at: new Date(now).toISOString() },
        { id: b2, code: 'p4tz8nhq2e', term: '115-2', course_name: '策略管理（示範）', is_open: true, created_at: new Date(now - 864e5).toISOString(), updated_at: new Date(now).toISOString() }
      ],
      posts: [
        { id: 'p1', board_id: b1, title: '第一週上課提醒', body: '請帶課本第 1 章，上課會分組討論。\n分組名單下週公布。', link_url: null, link_label: null, pinned: true, visible: true, created_at: new Date(now - 36e5).toISOString(), published_at: new Date(now - 36e5).toISOString(), updated_at: new Date(now - 36e5).toISOString() },
        { id: 'p2', board_id: b1, title: '個案討論提示詞', body: '請把下面這段貼給 AI：\n你是一位服務業顧問，請用三個重點分析這家飲料店排隊太久的原因，每個重點附一個改善建議。', link_url: null, link_label: null, pinned: false, visible: true, created_at: new Date(now - 6e5).toISOString(), published_at: new Date(now - 6e5).toISOString(), updated_at: new Date(now - 6e5).toISOString() },
        { id: 'p3', board_id: b1, title: '第一次作業', body: '下週一 23:59 前繳交。', link_url: 'https://forms.gle/example', link_label: '作業繳交表單', pinned: false, visible: true, created_at: new Date(now - 3e5).toISOString(), published_at: new Date(now - 3e5).toISOString(), updated_at: new Date(now - 3e5).toISOString() }
      ]
    };
    localStorage.setItem(KEY, JSON.stringify(d0));
    return d0;
  }
  function dSave(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function uid() { return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function code10() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', r = '', b = new Uint8Array(10);
    crypto.getRandomValues(b);
    for (var i = 0; i < 10; i++) r += a[b[i] % 31];
    return r;
  }
  function pubOf(p) { return p.published_at || p.created_at; }
  function sortPosts(a, b) {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return pubOf(a) < pubOf(b) ? 1 : -1;
  }
  LB.sortPosts = sortPosts;
  LB.pubOf = pubOf;
  function bump(d, boardId) {
    d.boards.forEach(function (b) { if (b.id === boardId) b.updated_at = new Date().toISOString(); });
  }
  // 白板排序：開著的在前，再依新增時間新到舊
  function boardSort(a, b) {
    if (a.is_open !== b.is_open) return a.is_open ? -1 : 1;
    if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
    return LB.boardLabel(a) < LB.boardLabel(b) ? -1 : 1;
  }
  var demo = {
    publicBoard: function (code) {
      var d = dLoad(), b = d.boards.filter(function (x) { return x.code === code; })[0];
      if (!b) return Promise.resolve({ status: 'not_found' });
      if (!b.is_open) return Promise.resolve({ status: 'closed', term: b.term, course_name: b.course_name, event_date: b.event_date || null });
      var posts = d.posts.filter(function (p) { return p.board_id === b.id && p.visible; }).sort(sortPosts)
        .map(function (p) { return Object.assign({}, p, { created_at: pubOf(p) }); }); // 與雲端相同：時間＝發布時間
      var survey = b.survey_open && b.survey_questions ? { open: true, questions: b.survey_questions } : { open: false };
      return Promise.resolve({ status: 'open', term: b.term, course_name: b.course_name, event_date: b.event_date || null, version: b.updated_at, survey: survey, posts: posts });
    },
    submitSurvey: function (code, token, answers) {
      var d = dLoad(), b = d.boards.filter(function (x) { return x.code === code; })[0];
      if (!b) return Promise.resolve({ status: 'not_found' });
      if (!b.is_open || !b.survey_open || !b.survey_questions) return Promise.resolve({ status: 'survey_closed' });
      d.responses = d.responses || [];
      if (d.responses.some(function (r) { return r.board_id === b.id && r.token === token; })) return Promise.resolve({ status: 'duplicate' });
      var clean = {};
      for (var i = 0; i < b.survey_questions.length; i++) {
        var q = b.survey_questions[i], v = answers[q.id];
        if (q.type === 'scale') { if ([1, 2, 3, 4, 5].indexOf(v) < 0) return Promise.resolve({ status: 'missing', question: q.id }); clean[q.id] = v; }
        else if (typeof v === 'string' && v.trim()) clean[q.id] = v.trim().slice(0, 2000);
      }
      d.responses.push({ id: uid(), board_id: b.id, token: token, answers: clean, created_at: new Date().toISOString() });
      dSave(d); return Promise.resolve({ status: 'ok' });
    },
    listResponses: function (boardId) {
      var d = dLoad();
      return Promise.resolve((d.responses || []).filter(function (r) { return r.board_id === boardId; })
        .map(function (r) { return { answers: r.answers, created_at: r.created_at }; }));
    },
    deleteResponses: function (boardId) {
      var d = dLoad(); d.responses = (d.responses || []).filter(function (r) { return r.board_id !== boardId; });
      dSave(d); return Promise.resolve();
    },
    session: function () { return Promise.resolve({ email: '示範老師' }); },
    signIn: function () { return Promise.resolve({ email: '示範老師' }); },
    signOut: function () { return Promise.resolve(); },
    isTeacher: function () { return Promise.resolve(true); },
    listBoards: function () {
      var d = dLoad();
      return Promise.resolve(d.boards.slice().sort(boardSort));
    },
    createBoard: function (o) {
      var d = dLoad(), now = new Date().toISOString();
      var b = { id: uid(), code: code10(), term: o.term || null, course_name: o.course_name, event_date: o.event_date || null, is_open: true, created_at: now, updated_at: now };
      d.boards.push(b); dSave(d); return Promise.resolve(b);
    },
    deleteBoard: function (id) {
      var d = dLoad(), b = d.boards.filter(function (x) { return x.id === id; })[0];
      if (!b) return Promise.resolve();
      if (b.is_open) return Promise.reject(new Error('白板要先關閉才能刪除'));
      d.boards = d.boards.filter(function (x) { return x.id !== id; });
      d.posts = d.posts.filter(function (p) { return p.board_id !== id; });
      d.responses = (d.responses || []).filter(function (r) { return r.board_id !== id; });
      dSave(d); return Promise.resolve();
    },
    updateBoard: function (id, patch) {
      var d = dLoad();
      d.boards.forEach(function (b) { if (b.id === id) { Object.assign(b, patch); b.updated_at = new Date().toISOString(); } });
      dSave(d); return Promise.resolve();
    },
    listPosts: function (boardId) {
      var d = dLoad();
      return Promise.resolve(d.posts.filter(function (p) { return p.board_id === boardId; }).sort(sortPosts));
    },
    createPost: function (o) {
      var d = dLoad(), now = new Date().toISOString();
      var p = Object.assign({ id: uid(), visible: true, pinned: false, link_url: null, link_label: null, created_at: now, updated_at: now }, o, { published_at: now });
      d.posts.push(p); bump(d, o.board_id); dSave(d); return Promise.resolve(p);
    },
    updatePost: function (id, patch) {
      var d = dLoad();
      d.posts.forEach(function (p) {
        if (p.id !== id) return;
        var wasHidden = !p.visible, now = new Date().toISOString();
        Object.assign(p, patch); 
        if (wasHidden && p.visible) p.published_at = now; // 草稿發布：排到最前
        p.updated_at = now; bump(d, p.board_id);
      });
      dSave(d); return Promise.resolve();
    },
    deletePost: function (id) {
      var d = dLoad(), p = d.posts.filter(function (x) { return x.id === id; })[0];
      d.posts = d.posts.filter(function (x) { return x.id !== id; });
      if (p) bump(d, p.board_id);
      dSave(d); return Promise.resolve();
    }
  };

  // ---------- 正式模式：Supabase ----------
  var URL0 = String(cfg.SUPABASE_URL || '').replace(/\/+$/, ''), KEY0 = cfg.SUPABASE_ANON_KEY;
  var client = null;
  function sb() {
    if (!client) {
      if (!window.supabase) throw new Error('缺少 Supabase 程式庫');
      client = window.supabase.createClient(URL0, KEY0, { auth: { persistSession: true, autoRefreshToken: true } });
    }
    return client;
  }
  function chk(r) { if (r.error) throw new Error(r.error.message || '連線錯誤'); return r.data; }
  var cloud = {
    // 學生頁不載入 Supabase 程式庫，直接呼叫唯一開放的函式
    publicBoard: function (code) {
      var h = { 'apikey': KEY0, 'Content-Type': 'application/json' };
      if (/^eyJ/.test(KEY0)) h.Authorization = 'Bearer ' + KEY0;
      return fetch(URL0 + '/rest/v1/rpc/board_public', {
        method: 'POST', headers: h, body: JSON.stringify({ p_code: code }), cache: 'no-store'
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    },
    submitSurvey: function (code, token, answers) {
      var h = { 'apikey': KEY0, 'Content-Type': 'application/json' };
      if (/^eyJ/.test(KEY0)) h.Authorization = 'Bearer ' + KEY0;
      return fetch(URL0 + '/rest/v1/rpc/board_survey_submit', {
        method: 'POST', headers: h, body: JSON.stringify({ p_code: code, p_token: token, p_answers: answers }), cache: 'no-store'
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    },
    listResponses: function (boardId) {
      return sb().from('board_survey_responses').select('answers,created_at').eq('board_id', boardId).order('created_at').then(chk);
    },
    deleteResponses: function (boardId) {
      return sb().from('board_survey_responses').delete().eq('board_id', boardId).then(chk);
    },
    session: function () {
      return sb().auth.getSession().then(function (r) { var s = r.data && r.data.session; return s ? { email: s.user.email } : null; });
    },
    signIn: function (email, password) {
      return sb().auth.signInWithPassword({ email: email, password: password }).then(function (r) {
        if (r.error) throw new Error('信箱或密碼不對');
        return { email: r.data.user.email };
      });
    },
    signOut: function () { return sb().auth.signOut(); },
    isTeacher: function () { return sb().rpc('is_teacher').then(chk); },
    listBoards: function () {
      return sb().from('board_boards').select('*').then(chk).then(function (l) { return (l || []).sort(boardSort); });
    },
    createBoard: function (o) {
      var row = { course_name: o.course_name };
      if (o.term) row.term = o.term;               // 只送有填的欄位
      if (o.event_date) row.event_date = o.event_date;
      return sb().from('board_boards').insert(row).select().single().then(chk);
    },
    updateBoard: function (id, patch) { return sb().from('board_boards').update(patch).eq('id', id).then(chk); },
    // 資料庫只允許刪除已關閉的白板；沒刪到任何一筆就回報（多半是還沒跑更新指令或白板沒關）
    deleteBoard: function (id) {
      return sb().from('board_boards').delete().eq('id', id).eq('is_open', false).select('id').then(chk).then(function (rows) {
        if (!rows || !rows.length) throw new Error('刪不掉：請確認白板已關閉，且已跑過 V1.2 更新指令');
      });
    },
    listPosts: function (boardId) {
      return sb().from('board_posts').select('*').eq('board_id', boardId)
        .order('pinned', { ascending: false }).order('created_at', { ascending: false }).then(chk);
    },
    createPost: function (o) { return sb().from('board_posts').insert(o).select().single().then(chk); },
    updatePost: function (id, patch) { return sb().from('board_posts').update(patch).eq('id', id).then(chk); },
    deletePost: function (id) { return sb().from('board_posts').delete().eq('id', id).then(chk); }
  };

  LB.api = DEMO ? demo : cloud;
  window.LB = LB;
})();
