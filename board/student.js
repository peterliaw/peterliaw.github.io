/* 學生頁：只讀公告 V1.4 2026-12-29（加中／英一鍵切換：只換介面文字，老師寫的公告照原文） */
(function () {
  'use strict';
  var LB = window.LB, $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var code = (params.get('b') || '').trim().toLowerCase();
  var SCREEN = params.get('view') === 'screen';   // 投影畫面：一次放大一則
  var POLL_MS = SCREEN ? 5000 : 10000;
  var scrPos = null; // 投影畫面目前看第幾則（null＝跟著最新）
  var lastVersion = null, timer = null, stopped = false, failCount = 0, lastOkAt = null, current = null;
  var seenKey = 'lb_seen_' + code;
  var prevSeen = null;
  try { prevSeen = localStorage.getItem(seenKey); } catch (e) {}
  var expanded = {}, firstSeenSet = false, lastState = null;

  // ---------- 中／英介面 ----------
  var T = {
    zh: {
      title: '課程公告', loading: '載入中…', refresh: '更新', refreshTip: '立即更新', big: '大字', bigTip: '放大字體',
      qrTip: '顯示本白板的 QR code', langBtn: 'EN', langTip: 'Switch to English', qrDlg: '白板 QR code', closeAny: '按任何地方關閉',
      demo: '示範模式：這是假資料，只存在這台電腦的瀏覽器裡。',
      footBase: '老師的課程白板只會放在 <b>{base}</b> 底下；其他網址或 QR code 都不是。<br>這裡只有公告，不會要你登入或輸入任何資料。',
      foot: '這裡只有公告，不會要你登入或輸入任何資料。',
      updatedAt: '更新於 ', offline: '暫時連不上，稍後自動再試', sep: '｜',
      waiting: '等待老師推送', openLink: '開啟連結', scanLink: '掃描開啟連結',
      surveyBanner: '滿意度調查開放中：請用手機打開白板填寫，完全匿名。',
      nth: '第 {i}／{n} 則', latest: '最新', prev: '← 前一則', next: '後一則 →', toLatest: '跳到最新', scanAll: '掃這裡<br>看全部公告',
      svTitle: '課程滿意度調查', svDone: '你已經填過了，謝謝你的回饋！', svIntro: '完全匿名，不會記錄你的學號或姓名，約 1 分鐘。',
      svStart: '填寫問卷', svHint: '完全匿名。分數題：1＝非常不同意，5＝非常同意。文字題可以不填。',
      svLow: '非常不同意', svHigh: '非常同意', svSend: '送出', svMissing: '還有分數題沒選。',
      svOk: '已送出，謝謝！', svDup: '這支手機已經填過了', svClosed: '老師已經關閉問卷了。',
      svFail: '沒有送出成功，請再按一次送出。', svNet: '網路不穩，請再按一次送出。',
      tabSuffix: '｜公告', tabScreen: '｜投影', course: '課程',
      noPosts: '目前還沒有公告', noPostsText: '老師發布後，這裡會自動出現。',
      pin: '置頂', newb: '新', edited: '（已更新）', copy: '複製內容', expand: '展開全文', collapse: '收合',
      copied: '已複製', copyFail: '複製失敗，請長按文字自行複製',
      notFound: '找不到這塊白板', notFoundText: '請重新掃描老師提供的 QR code。',
      closed: '這塊白板已經關閉', closedTerm: '本學期課程已結束，謝謝大家。', closedEvent: '這場活動已結束，謝謝參與。',
      noNet: '暫時連不上', noNetText: '請確認網路，畫面會自動再試。', upToDate: '已是最新內容'
    },
    en: {
      title: 'Course announcements', loading: 'Loading…', refresh: 'Refresh', refreshTip: 'Refresh now', big: 'Larger', bigTip: 'Make the text larger',
      qrTip: 'Show this board’s QR code', langBtn: '中文', langTip: '切換成中文', qrDlg: 'Board QR code', closeAny: 'Tap anywhere to close',
      demo: 'Demo mode: this is sample data, stored only in this computer’s browser.',
      footBase: 'Your teacher’s course boards are only under <b>{base}</b>. Any other web address or QR code is not genuine.<br>This page only shows announcements. It will never ask you to sign in or enter any information.',
      foot: 'This page only shows announcements. It will never ask you to sign in or enter any information.',
      updatedAt: 'Updated ', offline: 'Can’t connect right now, will retry automatically', sep: ' · ',
      waiting: 'Waiting for the teacher', openLink: 'Open link', scanLink: 'Scan to open the link',
      surveyBanner: 'The course survey is open: open this board on your phone to fill it in. It is fully anonymous.',
      nth: '{i} of {n}', latest: 'Latest', prev: '← Previous', next: 'Next →', toLatest: 'Go to latest', scanAll: 'Scan here<br>for all announcements',
      svTitle: 'Course satisfaction survey', svDone: 'You have already filled it in. Thank you for your feedback!', svIntro: 'Fully anonymous. Your student ID and name are not recorded. Takes about 1 minute.',
      svStart: 'Fill in the survey', svHint: 'Fully anonymous. Rating questions: 1 = strongly disagree, 5 = strongly agree. Written questions are optional.',
      svLow: 'Strongly disagree', svHigh: 'Strongly agree', svSend: 'Submit', svMissing: 'Please answer every rating question.',
      svOk: 'Submitted. Thank you!', svDup: 'This phone has already submitted the survey', svClosed: 'The teacher has closed the survey.',
      svFail: 'It didn’t go through. Please tap Submit again.', svNet: 'The connection is unstable. Please tap Submit again.',
      tabSuffix: ' · Announcements', tabScreen: ' · Projection', course: 'Course',
      noPosts: 'No announcements yet', noPostsText: 'They will appear here as soon as the teacher posts them.',
      pin: 'Pinned', newb: 'New', edited: '(edited)', copy: 'Copy text', expand: 'Show all', collapse: 'Show less',
      copied: 'Copied', copyFail: 'Copy failed. Press and hold the text to copy it.',
      notFound: 'Board not found', notFoundText: 'Please scan the QR code from your teacher again.',
      closed: 'This board is closed', closedTerm: 'This semester’s course has ended. Thank you, everyone.', closedEvent: 'This event has ended. Thank you for taking part.',
      noNet: 'Can’t connect right now', noNetText: 'Please check your connection. The page will retry automatically.', upToDate: 'Already up to date'
    }
  };
  var lang = 'zh';
  try {
    var saved = localStorage.getItem('lb_lang');
    if (saved === 'zh' || saved === 'en') lang = saved;
    else if (!/^zh\b/i.test(navigator.language || 'zh')) lang = 'en'; // 沒選過：手機語言不是中文就先顯示英文
  } catch (e) {}
  function t(k, vars) {
    var s = T[lang][k]; if (s == null) s = T.zh[k];
    if (vars) Object.keys(vars).forEach(function (v) { s = s.split('{' + v + '}').join(vars[v]); });
    return s;
  }
  function applyStatic() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
    var set = function (id, txt, tip) { var n = $(id); n.textContent = txt; if (tip) n.title = tip; };
    set('btnRefresh', t('refresh'), t('refreshTip'));
    set('btnBig', t('big'), t('bigTip'));
    $('btnQr').title = t('qrTip');
    set('btnLang', t('langBtn'), t('langTip'));
    $('btnLang').setAttribute('lang', lang === 'en' ? 'zh-Hant' : 'en');
    $('demo').textContent = t('demo');
    $('qrOverlay').setAttribute('aria-label', t('qrDlg'));
    $('qrClose').textContent = t('closeAny');
    var base = LB.cfg.SITE_BASE || '';
    $('footer').innerHTML = base ? t('footBase', { base: LB.esc(base) }) : t('foot');
    if (!current) { $('course').textContent = t('title'); document.title = t('title'); }
  }

  if (LB.DEMO) $('demo').hidden = false;
  if (SCREEN) { document.body.classList.add('screen'); $('list').hidden = true; $('screen').hidden = false; $('btnBig').hidden = true; }
  $('sub').textContent = t('loading');
  applyStatic();

  // 切換語言：記住選擇，畫面上的介面文字立刻換，問卷打到一半的答案保留
  $('btnLang').onclick = function () {
    lang = lang === 'en' ? 'zh' : 'en';
    try { localStorage.setItem('lb_lang', lang); } catch (e) {}
    var keep = keepSurvey();
    applyStatic();
    if (lastState) {
      showState(lastState[0], lastState[1], lastState[2]);
      if (current) $('course').textContent = current.course_name || t('title');
    } else if (current) { surveyKey = ''; render(current); restoreSurvey(keep); }
    else $('sub').textContent = t('loading');
    setSub();
  };
  function keepSurvey() {
    var f = $('svForm'); if (!f) return null;
    var k = {};
    f.querySelectorAll('input[type=radio]:checked').forEach(function (n) { k[n.name] = n.value; });
    f.querySelectorAll('textarea').forEach(function (n) { if (n.value) k[n.name] = n.value; });
    return k;
  }
  function restoreSurvey(k) {
    var f = $('svForm'); if (!f || !k) return;
    Object.keys(k).forEach(function (name) {
      f.querySelectorAll('[name="' + name + '"]').forEach(function (n) {
        if (n.type === 'radio') n.checked = n.value === k[name]; else n.value = k[name];
      });
    });
  }

  // 大字
  function setBig(on) {
    document.body.classList.toggle('big', on);
    $('btnBig').setAttribute('aria-pressed', on ? 'true' : 'false');
    try { localStorage.setItem('lb_big', on ? '1' : '0'); } catch (e) {}
  }
  try { setBig(localStorage.getItem('lb_big') === '1'); } catch (e) {}
  $('btnBig').onclick = function () { setBig(!document.body.classList.contains('big')); };

  // QR 投影
  $('btnQr').onclick = function () {
    if (!LB.codeOk(code)) return;
    var url = LB.boardUrl(code), box = $('qrBox');
    box.innerHTML = ''; box.appendChild(LB.qrImg(url, 520));
    $('qrCap').textContent = current && current.course_name ? current.course_name : t('title');
    $('qrUrl').textContent = url;
    $('qrOverlay').classList.add('show');
  };
  $('qrOverlay').onclick = function () { this.classList.remove('show'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('qrOverlay').classList.remove('show'); });

  $('btnRefresh').onclick = function () { load(true); };

  // titleKey／textKey 是字典裡的鍵，切換語言時可以重畫
  function showState(titleKey, textKey, clearSub) {
    lastState = [titleKey, textKey, clearSub];
    $('survey').innerHTML = ''; surveyKey = '';
    if (SCREEN) { $('list').hidden = false; $('screen').hidden = true; }
    $('list').innerHTML = '<div class="state"><h2>' + LB.esc(t(titleKey)) + '</h2><p>' + LB.esc(t(textKey)) + '</p></div>';
  }
  function setSub() {
    if (!current) { if (lastState && lastState[2]) $('sub').textContent = ''; return; }
    var s = LB.boardSub(current, lang), sep = t('sep');
    if (lastOkAt) {
      var tm = LB.fmtTime(lastOkAt.toISOString(), lang); tm = tm.slice(tm.lastIndexOf(' ') + 1);
      s += (s ? sep : '') + t('updatedAt') + tm;
    }
    if (failCount) s += sep + t('offline');
    $('sub').textContent = s;
  }

  function renderScreen(data) {
    var el = $('screen');
    var list = (data.posts || []).slice().sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
    if (!list.length) { el.innerHTML = '<div class="state"><h2>' + LB.esc(t('waiting')) + '</h2></div>' + sideQr(); return; }
    var i = scrPos == null ? list.length - 1 : Math.max(0, Math.min(scrPos, list.length - 1));
    var p = list[i], body = p.body || '', len = (p.title || '').length + body.length;
    var linkQr = LB.isHttps(p.link_url)
      ? '<div class="scr-link"><div class="qrbox" data-qr="' + LB.esc(p.link_url) + '"></div>' +
        '<div class="scr-cap">' + LB.esc(p.link_label || t('scanLink')) + '</div></div>' : '';
    el.innerHTML =
      (data.survey && data.survey.open ? '<div class="scr-survey">' + LB.esc(t('surveyBanner')) + '</div>' : '') +
      '<div class="scr-grid' + (linkQr ? ' has-link' : '') + '">' +
        '<section class="scr-main' + (len > 320 ? ' long' : len > 140 ? ' mid' : '') + '">' +
          '<div class="meta"><span>' + t('nth', { i: i + 1, n: list.length }) + '</span><span>' + LB.esc(LB.fmtTime(p.created_at, lang)) + '</span>' +
          (i === list.length - 1 ? '<span class="badge new">' + LB.esc(t('latest')) + '</span>' : '') + '</div>' +
          (p.title ? '<h2>' + LB.esc(p.title) + '</h2>' : '') +
          (body ? '<div class="body">' + LB.textToHtml(body) + '</div>' : '') +
        '</section>' + linkQr +
      '</div>' +
      '<div class="scr-nav"><button class="btn" data-nav="-1" type="button">' + LB.esc(t('prev')) + '</button>' +
      '<button class="btn" data-nav="1" type="button">' + LB.esc(t('next')) + '</button>' +
      '<button class="btn" data-nav="0" type="button">' + LB.esc(t('toLatest')) + '</button></div>' + (linkQr ? '' : sideQr()); // 有投票 QR 時不放白板 QR，避免掃錯
    el.querySelectorAll('[data-qr]').forEach(function (n) { n.appendChild(LB.qrImg(n.getAttribute('data-qr'), 420)); });
    var bq = el.querySelector('.scr-board .qrimg'); if (bq) bq.appendChild(LB.qrImg(LB.boardUrl(code), 160));
    el._list = list; el._i = i;
  }
  function sideQr() {
    return '<div class="scr-board"><div class="qrimg"></div><div>' + t('scanAll') + '</div></div>';
  }
  function scrMove(d) {
    var el = $('screen'), list = el._list; if (!list || !list.length) return;
    if (d === 0) scrPos = null;
    else {
      var n = Math.max(0, Math.min((el._i || 0) + d, list.length - 1));
      scrPos = n === list.length - 1 ? null : n;
    }
    renderScreen(current);
  }
  $('screen').addEventListener('click', function (e) {
    var b = e.target.closest('[data-nav]'); if (b) scrMove(+b.getAttribute('data-nav'));
  });
  document.addEventListener('keydown', function (e) {
    if (!SCREEN || $('qrOverlay').classList.contains('show')) return;
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') scrMove(-1);
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); scrMove(1); }
    if (e.key === 'End') scrMove(0);
  });

  // ---------- 匿名滿意度調查 ----------
  var surveyKey = '', surveyOpenForm = false, surveyDoneKey = 'lb_surveyed_' + code;
  function surveyDone() { try { return localStorage.getItem(surveyDoneKey) === '1'; } catch (e) { return false; } }
  function renderSurvey(data) {
    var el = $('survey'), sv = data && data.survey;
    if (SCREEN || !sv || !sv.open || !sv.questions || !sv.questions.length) { el.innerHTML = ''; surveyKey = ''; return; }
    var key = lang + JSON.stringify(sv.questions) + (surveyDone() ? '|done' : '') + (surveyOpenForm ? '|form' : '');
    if (key === surveyKey) return; // 題目沒變就不重畫，避免打到一半被清掉
    surveyKey = key;
    if (surveyDone()) {
      el.innerHTML = '<div class="card survey"><h2>' + LB.esc(t('svTitle')) + '</h2><p>' + LB.esc(t('svDone')) + '</p></div>'; return;
    }
    if (!surveyOpenForm) {
      el.innerHTML = '<div class="card survey"><h2>' + LB.esc(t('svTitle')) + '</h2><p class="hint">' + LB.esc(t('svIntro')) + '</p>' +
        '<div class="actions"><button class="btn primary" type="button" id="svStart">' + LB.esc(t('svStart')) + '</button></div></div>';
      $('svStart').onclick = function () { surveyOpenForm = true; renderSurvey(current); };
      return;
    }
    var html = '<form class="card survey" id="svForm" novalidate><h2>' + LB.esc(t('svTitle')) + '</h2>' +
      '<p class="hint">' + LB.esc(t('svHint')) + '</p>';
    sv.questions.forEach(function (q, i) {
      html += '<fieldset class="sq" data-q="' + LB.esc(q.id) + '"><legend>' + (i + 1) + '. ' + LB.esc(LB.surveyText(q.text, lang)) + '</legend>';
      if (q.type === 'scale') {
        html += '<div class="scale" role="radiogroup">';
        for (var v = 1; v <= 5; v++) {
          html += '<label class="sc"><input type="radio" name="' + LB.esc(q.id) + '" value="' + v + '"><span>' + v + '</span></label>';
        }
        html += '</div>' + '<div class="scale-cap"><span>' + LB.esc(t('svLow')) + '</span><span>' + LB.esc(t('svHigh')) + '</span></div>';
      } else {
        html += '<textarea class="i" name="' + LB.esc(q.id) + '" maxlength="2000" rows="3"></textarea>';
      }
      html += '</fieldset>';
    });
    html += '<div class="err" id="svErr"></div><div class="actions"><button class="btn primary" type="submit" id="svSend">' + LB.esc(t('svSend')) + '</button></div></form>';
    el.innerHTML = html;
    $('svForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var answers = {}, miss = null, form = this;
      sv.questions.forEach(function (q) {
        var fs = form.querySelector('[data-q="' + q.id + '"]'); fs.classList.remove('missing');
        if (q.type === 'scale') {
          var c = form.querySelector('input[name="' + q.id + '"]:checked');
          if (c) answers[q.id] = +c.value; else { fs.classList.add('missing'); if (!miss) miss = fs; }
        } else {
          var t = form.querySelector('textarea[name="' + q.id + '"]').value.trim();
          if (t) answers[q.id] = t;
        }
      });
      if (miss) { $('svErr').textContent = t('svMissing'); miss.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var btn = $('svSend'); btn.disabled = true; $('svErr').textContent = '';
      LB.api.submitSurvey(code, LB.deviceToken(), answers).then(function (r) {
        if (r && (r.status === 'ok' || r.status === 'duplicate')) {
          try { localStorage.setItem(surveyDoneKey, '1'); } catch (e2) {}
          LB.toast(r.status === 'ok' ? t('svOk') : t('svDup'));
          surveyKey = ''; renderSurvey(current); return;
        }
        btn.disabled = false;
        $('svErr').textContent = r && r.status === 'survey_closed' ? t('svClosed') : t('svFail');
      }).catch(function () { btn.disabled = false; $('svErr').textContent = t('svNet'); });
    });
  }

  function render(data) {
    current = data;
    renderSurvey(data);
    if (SCREEN) {
      $('course').textContent = data.course_name || t('title');
      document.title = (data.course_name || t('course')) + t('tabScreen');
      renderScreen(data); return;
    }
    $('course').textContent = data.course_name || t('title');
    document.title = (data.course_name || t('course')) + t('tabSuffix');
    var posts = data.posts || [];
    var firstMax = posts.reduce(function (m, p) { return p.created_at > m ? p.created_at : m; }, '');
    if (!prevSeen && !firstSeenSet) { firstSeenSet = true; prevSeen = firstMax || data.version || null; } // 第一次來：之後才出現的公告標「新」
    if (!posts.length) { $('list').innerHTML = '<div class="state"><h2>' + LB.esc(t('noPosts')) + '</h2><p>' + LB.esc(t('noPostsText')) + '</p></div>'; return; }
    var html = '';
    posts.forEach(function (p) {
      var isNew = prevSeen && p.created_at > prevSeen;
      var body = p.body || '';
      var long = body.length > 280 || body.split('\n').length > 6;
      var open = !!expanded[p.id];
      html += '<article class="card' + (p.pinned ? ' pinned' : '') + '" data-id="' + LB.esc(p.id) + '">' +
        '<div class="meta">' +
          (p.pinned ? '<span class="badge pin">' + LB.esc(t('pin')) + '</span>' : '') +
          (isNew ? '<span class="badge new">' + LB.esc(t('newb')) + '</span>' : '') +
          '<span>' + LB.esc(LB.fmtTime(p.created_at, lang)) + '</span>' +
          (p.updated_at && p.updated_at.slice(0, 16) !== p.created_at.slice(0, 16) ? '<span>' + LB.esc(t('edited')) + '</span>' : '') +
        '</div>' +
        (p.title ? '<h2>' + LB.esc(p.title) + '</h2>' : '') +
        (body ? '<div class="body' + (long && !open ? ' clamp' : '') + '">' + LB.textToHtml(body) + '</div>' : '') +
        '<div class="actions">' +
          (body || p.title ? '<button class="btn small" type="button" data-act="copy">' + LB.esc(t('copy')) + '</button>' : '') +
          (long ? '<button class="btn small" type="button" data-act="toggle">' + LB.esc(open ? t('collapse') : t('expand')) + '</button>' : '') +
          (LB.isHttps(p.link_url) ? '<a class="btn small primary" href="' + LB.esc(p.link_url) + '" target="_blank" rel="noopener noreferrer">' + LB.esc(p.link_label || t('openLink')) + '</a>' : '') +
        '</div>' +
      '</article>';
    });
    $('list').innerHTML = html;
    var maxCreated = posts.reduce(function (m, p) { return p.created_at > m ? p.created_at : m; }, '');
    try { if (maxCreated) localStorage.setItem(seenKey, maxCreated); } catch (e) {}

  }

  $('list').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]'); if (!btn || !current) return;
    var id = btn.closest('article').getAttribute('data-id');
    var p = (current.posts || []).filter(function (x) { return String(x.id) === id; })[0]; if (!p) return;
    if (btn.getAttribute('data-act') === 'copy') {
      LB.copyText(p.body || p.title).then(function (ok) { LB.toast(ok ? t('copied') : t('copyFail')); });
    } else {
      expanded[id] = !expanded[id]; render(current);
    }
  });

  function schedule() {
    clearTimeout(timer);
    var wait = failCount ? Math.min(POLL_MS * Math.pow(2, failCount), 120000) : POLL_MS;
    timer = setTimeout(function () { if (!document.hidden) load(false); else schedule(); }, wait);
  }

  function load(manual) {
    if (!LB.codeOk(code)) {
      showState('notFound', 'notFoundText', true);
      $('sub').textContent = '';
      return;
    }
    LB.api.publicBoard(code).then(function (data) {
      failCount = 0; lastOkAt = new Date();
      if (!data || data.status === 'not_found') {
        current = null; stopped = true; $('sub').textContent = '';
        showState('notFound', 'notFoundText', true);
        return;
      }
      if (data.status === 'closed') {
        current = data; $('course').textContent = data.course_name || t('title');
        stopped = true; showState('closed', data.term ? 'closedTerm' : 'closedEvent');
        setSub(); return;
      }
      stopped = false; lastState = null;
      if (SCREEN) { $('list').hidden = true; $('screen').hidden = false; }
      if (manual || data.version !== lastVersion) { lastVersion = data.version; render(data); }
      setSub();
      if (manual) LB.toast(t('upToDate'));
    }).catch(function () {
      failCount++;
      if (!current) { showState('noNet', 'noNetText', true); $('sub').textContent = ''; }
      else setSub();
    }).then(function () {
      if (!stopped) schedule(); // 找不到或已關閉就不再自動更新
    });
  }

  document.addEventListener('visibilitychange', function () { if (!document.hidden && !stopped) load(false); });
  load(false);
})();
