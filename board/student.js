/* 學生頁：只讀公告 V1 2026-12-28 */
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
  var expanded = {}, firstSeenSet = false;

  if (LB.DEMO) $('demo').hidden = false;
  if (SCREEN) { document.body.classList.add('screen'); $('list').hidden = true; $('screen').hidden = false; $('btnBig').hidden = true; }
  var base = LB.cfg.SITE_BASE || '';
  $('footer').innerHTML = base
    ? '老師的課程白板只會放在 <b>' + LB.esc(base) + '</b> 底下；其他網址或 QR code 都不是。<br>這裡只有公告，不會要你登入或輸入任何資料。'
    : '這裡只有公告，不會要你登入或輸入任何資料。';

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
    $('qrCap').textContent = current && current.course_name ? current.course_name : '課程公告';
    $('qrUrl').textContent = url;
    $('qrOverlay').classList.add('show');
  };
  $('qrOverlay').onclick = function () { this.classList.remove('show'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('qrOverlay').classList.remove('show'); });

  $('btnRefresh').onclick = function () { load(true); };

  function showState(title, text) {
    $('survey').innerHTML = ''; surveyKey = '';
    if (SCREEN) { $('list').hidden = false; $('screen').hidden = true; }
    $('list').innerHTML = '<div class="state"><h2>' + LB.esc(title) + '</h2><p>' + LB.esc(text) + '</p></div>';
  }
  function setSub() {
    if (!current) return;
    var s = LB.boardSub(current);
    if (lastOkAt) s += (s ? '｜' : '') + '更新於 ' + LB.fmtTime(lastOkAt.toISOString()).split(' ')[1];
    if (failCount) s += '｜暫時連不上，稍後自動再試';
    $('sub').textContent = s;
  }

  function renderScreen(data) {
    var el = $('screen');
    var list = (data.posts || []).slice().sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
    if (!list.length) { el.innerHTML = '<div class="state"><h2>等待老師推送</h2></div>' + sideQr(); return; }
    var i = scrPos == null ? list.length - 1 : Math.max(0, Math.min(scrPos, list.length - 1));
    var p = list[i], body = p.body || '', len = (p.title || '').length + body.length;
    var linkQr = LB.isHttps(p.link_url)
      ? '<div class="scr-link"><div class="qrbox" data-qr="' + LB.esc(p.link_url) + '"></div>' +
        '<div class="scr-cap">' + LB.esc(p.link_label || '掃描開啟連結') + '</div></div>' : '';
    el.innerHTML =
      (data.survey && data.survey.open ? '<div class="scr-survey">滿意度調查開放中：請用手機打開白板填寫，完全匿名。</div>' : '') +
      '<div class="scr-grid' + (linkQr ? ' has-link' : '') + '">' +
        '<section class="scr-main' + (len > 320 ? ' long' : len > 140 ? ' mid' : '') + '">' +
          '<div class="meta"><span>第 ' + (i + 1) + '／' + list.length + ' 則</span><span>' + LB.esc(LB.fmtTime(p.created_at)) + '</span>' +
          (i === list.length - 1 ? '<span class="badge new">最新</span>' : '') + '</div>' +
          (p.title ? '<h2>' + LB.esc(p.title) + '</h2>' : '') +
          (body ? '<div class="body">' + LB.textToHtml(body) + '</div>' : '') +
        '</section>' + linkQr +
      '</div>' +
      '<div class="scr-nav"><button class="btn" data-nav="-1" type="button">← 前一則</button>' +
      '<button class="btn" data-nav="1" type="button">後一則 →</button>' +
      '<button class="btn" data-nav="0" type="button">跳到最新</button></div>' + (linkQr ? '' : sideQr()); // 有投票 QR 時不放白板 QR，避免掃錯
    el.querySelectorAll('[data-qr]').forEach(function (n) { n.appendChild(LB.qrImg(n.getAttribute('data-qr'), 420)); });
    var bq = el.querySelector('.scr-board .qrimg'); if (bq) bq.appendChild(LB.qrImg(LB.boardUrl(code), 160));
    el._list = list; el._i = i;
  }
  function sideQr() {
    return '<div class="scr-board"><div class="qrimg"></div><div>掃這裡<br>看全部公告</div></div>';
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
    var key = JSON.stringify(sv.questions) + (surveyDone() ? '|done' : '') + (surveyOpenForm ? '|form' : '');
    if (key === surveyKey) return; // 題目沒變就不重畫，避免打到一半被清掉
    surveyKey = key;
    if (surveyDone()) {
      el.innerHTML = '<div class="card survey"><h2>課程滿意度調查</h2><p>你已經填過了，謝謝你的回饋！</p></div>'; return;
    }
    if (!surveyOpenForm) {
      el.innerHTML = '<div class="card survey"><h2>課程滿意度調查</h2><p class="hint">完全匿名，不會記錄你的學號或姓名，約 1 分鐘。</p>' +
        '<div class="actions"><button class="btn primary" type="button" id="svStart">填寫問卷</button></div></div>';
      $('svStart').onclick = function () { surveyOpenForm = true; renderSurvey(current); };
      return;
    }
    var html = '<form class="card survey" id="svForm" novalidate><h2>課程滿意度調查</h2>' +
      '<p class="hint">完全匿名。分數題：1＝非常不同意，5＝非常同意。文字題可以不填。</p>';
    sv.questions.forEach(function (q, i) {
      html += '<fieldset class="sq" data-q="' + LB.esc(q.id) + '"><legend>' + (i + 1) + '. ' + LB.esc(q.text) + '</legend>';
      if (q.type === 'scale') {
        html += '<div class="scale" role="radiogroup">';
        for (var v = 1; v <= 5; v++) {
          html += '<label class="sc"><input type="radio" name="' + LB.esc(q.id) + '" value="' + v + '"><span>' + v + '</span></label>';
        }
        html += '</div><div class="scale-cap"><span>非常不同意</span><span>非常同意</span></div>';
      } else {
        html += '<textarea class="i" name="' + LB.esc(q.id) + '" maxlength="2000" rows="3"></textarea>';
      }
      html += '</fieldset>';
    });
    html += '<div class="err" id="svErr"></div><div class="actions"><button class="btn primary" type="submit" id="svSend">送出</button></div></form>';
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
      if (miss) { $('svErr').textContent = '還有分數題沒選。'; miss.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var btn = $('svSend'); btn.disabled = true; $('svErr').textContent = '';
      LB.api.submitSurvey(code, LB.deviceToken(), answers).then(function (r) {
        if (r && (r.status === 'ok' || r.status === 'duplicate')) {
          try { localStorage.setItem(surveyDoneKey, '1'); } catch (e2) {}
          LB.toast(r.status === 'ok' ? '已送出，謝謝！' : '這支手機已經填過了');
          surveyKey = ''; renderSurvey(current); return;
        }
        btn.disabled = false;
        $('svErr').textContent = r && r.status === 'survey_closed' ? '老師已經關閉問卷了。' : '沒有送出成功，請再按一次送出。';
      }).catch(function () { btn.disabled = false; $('svErr').textContent = '網路不穩，請再按一次送出。'; });
    });
  }

  function render(data) {
    current = data;
    renderSurvey(data);
    if (SCREEN) {
      $('course').textContent = data.course_name || '課程公告';
      document.title = (data.course_name || '課程') + '｜投影';
      renderScreen(data); return;
    }
    $('course').textContent = data.course_name || '課程公告';
    document.title = (data.course_name || '課程') + '｜公告';
    var posts = data.posts || [];
    var firstMax = posts.reduce(function (m, p) { return p.created_at > m ? p.created_at : m; }, '');
    if (!prevSeen && !firstSeenSet) { firstSeenSet = true; prevSeen = firstMax || data.version || null; } // 第一次來：之後才出現的公告標「新」
    if (!posts.length) { $('list').innerHTML = '<div class="state"><h2>目前還沒有公告</h2><p>老師發布後，這裡會自動出現。</p></div>'; return; }
    var html = '';
    posts.forEach(function (p) {
      var isNew = prevSeen && p.created_at > prevSeen;
      var body = p.body || '';
      var long = body.length > 280 || body.split('\n').length > 6;
      var open = !!expanded[p.id];
      html += '<article class="card' + (p.pinned ? ' pinned' : '') + '" data-id="' + LB.esc(p.id) + '">' +
        '<div class="meta">' +
          (p.pinned ? '<span class="badge pin">置頂</span>' : '') +
          (isNew ? '<span class="badge new">新</span>' : '') +
          '<span>' + LB.esc(LB.fmtTime(p.created_at)) + '</span>' +
          (p.updated_at && p.updated_at.slice(0, 16) !== p.created_at.slice(0, 16) ? '<span>（已更新）</span>' : '') +
        '</div>' +
        (p.title ? '<h2>' + LB.esc(p.title) + '</h2>' : '') +
        (body ? '<div class="body' + (long && !open ? ' clamp' : '') + '">' + LB.textToHtml(body) + '</div>' : '') +
        '<div class="actions">' +
          (body || p.title ? '<button class="btn small" type="button" data-act="copy">複製內容</button>' : '') +
          (long ? '<button class="btn small" type="button" data-act="toggle">' + (open ? '收合' : '展開全文') + '</button>' : '') +
          (LB.isHttps(p.link_url) ? '<a class="btn small primary" href="' + LB.esc(p.link_url) + '" target="_blank" rel="noopener noreferrer">' + LB.esc(p.link_label || '開啟連結') + '</a>' : '') +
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
      LB.copyText(p.body || p.title).then(function (ok) { LB.toast(ok ? '已複製' : '複製失敗，請長按文字自行複製'); });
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
      showState('找不到這塊白板', '請重新掃描老師提供的 QR code。');
      $('sub').textContent = '';
      return;
    }
    LB.api.publicBoard(code).then(function (data) {
      failCount = 0; lastOkAt = new Date();
      if (!data || data.status === 'not_found') {
        current = null; stopped = true; $('sub').textContent = '';
        showState('找不到這塊白板', '請重新掃描老師提供的 QR code。');
        return;
      }
      if (data.status === 'closed') {
        current = data; $('course').textContent = data.course_name || '課程公告';
        stopped = true; showState('這塊白板已經關閉', data.term ? '本學期課程已結束，謝謝大家。' : '這場活動已結束，謝謝參與。');
        setSub(); return;
      }
      stopped = false;
      if (SCREEN) { $('list').hidden = true; $('screen').hidden = false; }
      if (manual || data.version !== lastVersion) { lastVersion = data.version; render(data); }
      setSub();
      if (manual) LB.toast('已是最新內容');
    }).catch(function () {
      failCount++;
      if (!current) { showState('暫時連不上', '請確認網路，畫面會自動再試。'); $('sub').textContent = ''; }
      else setSub();
    }).then(function () {
      if (!stopped) schedule(); // 找不到或已關閉就不再自動更新
    });
  }

  document.addEventListener('visibilitychange', function () { if (!document.hidden && !stopped) load(false); });
  load(false);
})();
