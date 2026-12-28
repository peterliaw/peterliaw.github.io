/* 老師頁：發公告、管理白板與 QR code V1 2026-12-28 */
(function () {
  'use strict';
  var LB = window.LB, api = LB.api, $ = function (id) { return document.getElementById(id); };
  var boards = [], posts = [], editingId = null;
  var LAST = 'lb_admin_board';

  if (LB.DEMO) $('demo').hidden = false;

  function show(v) { $('vLogin').hidden = v !== 'login'; $('vMain').hidden = v !== 'main'; $('btnOut').hidden = v !== 'main' || LB.DEMO; }
  function fail(el) { return function (e) { $(el).textContent = '沒有成功：' + (e && e.message ? e.message : e); }; }

  // ---------- 登入 ----------
  function start() {
    api.session().then(function (s) {
      if (!s) { show('login'); return; }
      return enter(s);
    }).catch(function (e) { show('login'); $('loginErr').textContent = e.message; });
  }
  function enter(s) {
    return api.isTeacher().then(function (ok) {
      if (!ok) {
        $('loginErr').textContent = '這個帳號不是老師帳號。';
        return api.signOut().then(function () { show('login'); });
      }
      $('who').textContent = LB.DEMO ? '示範模式' : '已登入：' + s.email;
      show('main'); return refreshBoards();
    });
  }
  $('btnLogin').onclick = function () {
    $('loginErr').textContent = '';
    var email = $('email').value.trim(), pw = $('pw').value;
    if (!email || !pw) { $('loginErr').textContent = '請輸入信箱和密碼。'; return; }
    this.disabled = true; var b = this;
    api.signIn(email, pw).then(enter).catch(fail('loginErr')).then(function () { b.disabled = false; $('pw').value = ''; });
  };
  $('pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('btnLogin').click(); });
  $('btnOut').onclick = function () { api.signOut().then(function () { show('login'); }); };

  // ---------- 分頁 ----------
  function tab(which) {
    $('tabPost').setAttribute('aria-selected', which === 'post'); $('tabBoards').setAttribute('aria-selected', which === 'boards');
    $('tabSurvey').setAttribute('aria-selected', which === 'survey');
    $('pPost').hidden = which !== 'post'; $('pBoards').hidden = which !== 'boards'; $('pSurvey').hidden = which !== 'survey';
    if (which === 'survey') surveyEnter();
  }
  $('tabPost').onclick = function () { tab('post'); };
  $('tabBoards').onclick = function () { tab('boards'); };
  $('tabSurvey').onclick = function () { tab('survey'); };

  // ---------- 白板 ----------
  function guessTerm() {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1;
    var ay = m >= 8 ? y - 1911 : y - 1912;
    if (m === 12 || m === 1) return ay + '-2';      // 寒假前後：準備下學期
    if (m === 6 || m === 7) return (ay + 1) + '-1';  // 暑假前後：準備下學年
    return ay + '-' + (m >= 8 || m === 1 ? 1 : 2);
  }
  $('nTerm').value = guessTerm();

  function refreshBoards() {
    return api.listBoards().then(function (list) {
      boards = list || [];
      renderBoardSelect(); renderBoards(); renderSurveySelect();
      return refreshPosts();
    }).catch(fail('postErr'));
  }
  function openBoards() { return boards.filter(function (b) { return b.is_open; }); }
  function currentBoard() {
    var id = $('selBoard').value;
    return boards.filter(function (b) { return b.id === id; })[0] || null;
  }
  function renderBoardSelect() {
    var open = openBoards(), last = localStorage.getItem(LAST), sel = $('selBoard');
    sel.innerHTML = open.map(function (b) {
      return '<option value="' + LB.esc(b.id) + '">' + LB.esc(LB.boardLabel(b)) + '</option>';
    }).join('');
    if (open.some(function (b) { return b.id === last; })) sel.value = last;
    $('noBoard').hidden = open.length > 0;
    $('btnPublish').disabled = open.length === 0; $('btnDraft').disabled = open.length === 0;
    var cb = currentBoard();
    $('openStudent').href = cb ? (LB.DEMO ? 'index.html?b=' + cb.code : LB.boardUrl(cb.code)) : '#';
    $('openScreen').href = cb ? (LB.DEMO ? 'index.html?b=' + cb.code : LB.boardUrl(cb.code)) + '&view=screen' : '#';
  }
  $('selBoard').onchange = function () {
    localStorage.setItem(LAST, this.value); cancelEdit(); renderBoardSelect(); refreshPosts();
  };

  function renderBoards() {
    var el = $('boardList');
    if (!boards.length) { el.innerHTML = '<p class="hint">還沒有白板。</p>'; return; }
    el.innerHTML = '';
    boards.forEach(function (b) {
      var url = LB.boardUrl(b.code);
      var card = document.createElement('div'); card.className = 'card' + (b.is_open ? '' : ' hidden');
      card.innerHTML =
        '<div class="boardrow"><div class="qr"></div><div class="grow">' +
          '<h2>' + LB.esc(LB.boardLabel(b)) + ' ' + (b.is_open ? '' : '<span class="badge off">已關閉</span>') + '</h2>' +
          '<div class="mono">' + LB.esc(url) + '</div>' +
        '</div></div>' +
        '<div class="actions">' +
          '<button class="btn small" data-a="copy" type="button">複製網址</button>' +
          '<button class="btn small" data-a="dl" type="button">下載 QR 圖</button>' +
          '<button class="btn small" data-a="proj" type="button">投影 QR</button>' +
          '<button class="btn small ' + (b.is_open ? 'danger' : '') + '" data-a="toggle" type="button">' + (b.is_open ? (b.term ? '學期結束，關閉白板' : '活動結束，關閉白板') : '重新開啟') + '</button>' +
          (b.is_open ? '' : '<button class="btn small danger" data-a="del" type="button">刪除白板</button>') +
        '</div>';
      card.querySelector('.qr').appendChild(LB.qrImg(url, 200));
      card.addEventListener('click', function (e) {
        var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
        if (a === 'copy') LB.copyText(url).then(function (ok) { LB.toast(ok ? '網址已複製' : '複製失敗'); });
        if (a === 'dl') downloadQr(b, url);
        if (a === 'proj') projectQr(b, url);
        if (a === 'del') {
          if (!confirm('刪除「' + LB.boardLabel(b) + '」？這塊白板和裡面所有公告都會一起刪掉，無法復原。學生打開舊網址會看到「找不到這塊白板」。')) return;
          api.deleteBoard(b.id).then(refreshBoards).then(function () { LB.toast('已刪除'); }).catch(fail('boardErr'));
        }
        if (a === 'toggle') {
          var msg = b.is_open ? '關閉後，學生打開這個網址只會看到「白板已關閉」。之後可以再重新開啟。確定關閉「' + b.course_name + '」？' : '重新開啟「' + b.course_name + '」？';
          if (!confirm(msg)) return;
          api.updateBoard(b.id, { is_open: !b.is_open }).then(refreshBoards).then(function () { LB.toast(b.is_open ? '已關閉' : '已重新開啟'); }).catch(fail('boardErr'));
        }
      });
      el.appendChild(card);
    });
  }
  function downloadQr(b, url) {
    var a = document.createElement('a');
    a.href = LB.qrPng(url, 900); a.download = 'QR_' + LB.boardLabel(b).replace(/[\\/:*?"<>|\s｜]+/g, '_') + '.png';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  function projectQr(b, url) {
    var box = $('qrBox'); box.innerHTML = ''; box.appendChild(LB.qrImg(url, 520));
    $('qrCap').textContent = LB.boardLabel(b); $('qrUrl').textContent = url;
    $('qrOverlay').classList.add('show');
  }
  $('qrOverlay').onclick = function () { this.classList.remove('show'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('qrOverlay').classList.remove('show'); });
  $('btnQrNow').onclick = function () { var b = currentBoard(); if (b) projectQr(b, LB.boardUrl(b.code)); };

  function kind() { return $('kOther').checked ? 'other' : 'course'; }
  function syncKind() { var o = kind() === 'other'; $('rowOther').hidden = !o; $('rowCourse').hidden = o; }
  $('kCourse').onchange = syncKind; $('kOther').onchange = syncKind;

  $('btnNewBoard').onclick = function () {
    $('boardErr').textContent = '';
    var o;
    if (kind() === 'course') {
      var term = $('nTerm').value.trim(), course = $('nCourse').value.trim();
      if (!term || !course) { $('boardErr').textContent = '請填學期和課程名稱。'; return; }
      o = { term: term, course_name: course };
    } else {
      var name = $('nName').value.trim(), date = $('nDate').value;
      if (!name) { $('boardErr').textContent = '請填名稱。'; return; }
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('boardErr').textContent = '日期格式不對。'; return; }
      o = { term: null, course_name: name, event_date: date || null };
    }
    var label = LB.boardLabel(o);
    var dup = boards.some(function (b) { return LB.boardLabel(b) === label; });
    if (dup && !confirm('「' + label + '」已經有一塊白板了，還要再開一塊嗎？')) return;
    var btn = this; btn.disabled = true;
    api.createBoard(o).then(function (b) {
      $('nCourse').value = ''; $('nName').value = ''; $('nDate').value = ''; localStorage.setItem(LAST, b.id);
      LB.toast('已新增，QR code 在下面');
      return refreshBoards();
    }).catch(fail('boardErr')).then(function () { btn.disabled = false; });
  };

  // ---------- 公告 ----------
  function refreshPosts() {
    var b = currentBoard();
    if (!b) { posts = []; renderPosts(); return Promise.resolve(); }
    return api.listPosts(b.id).then(function (list) { posts = list || []; renderPosts(); }).catch(fail('postErr'));
  }
  function postCard(p) {
    var draft = !p.visible;
    return '<article class="card' + (p.pinned ? ' pinned' : '') + (draft ? ' draft' : '') + '" data-id="' + LB.esc(p.id) + '">' +
      '<div class="meta">' + (p.pinned ? '<span class="badge pin">置頂</span>' : '') + (draft ? '<span class="badge off">草稿，學生看不到</span>' : '') +
      '<span>' + LB.esc(draft ? '建立於 ' + LB.fmtTime(p.created_at) : LB.fmtTime(LB.pubOf(p))) + '</span></div>' +
      (p.title ? '<h2>' + LB.esc(p.title) + '</h2>' : '') +
      (p.body ? '<div class="body clamp">' + LB.textToHtml(p.body) + '</div>' : '') +
      (p.link_url ? '<div class="hint">連結：' + LB.esc(p.link_label || p.link_url) + '</div>' : '') +
      '<div class="actions">' +
        (draft ? '<button class="btn primary" data-a="push" type="button">推送給學生</button>' : '') +
        '<button class="btn small" data-a="pin" type="button">' + (p.pinned ? '取消置頂' : '置頂') + '</button>' +
        (draft ? '' : '<button class="btn small" data-a="vis" type="button">收回成草稿</button>') +
        '<button class="btn small" data-a="edit" type="button">修改</button>' +
        '<button class="btn small danger" data-a="del" type="button">刪除</button>' +
      '</div></article>';
  }
  function renderPosts() {
    var b = currentBoard(), el = $('postList');
    $('listTitle').textContent = b ? '公告（' + LB.boardLabel(b) + '）' : '公告';
    if (!posts.length) { el.innerHTML = '<p class="hint">這門課還沒有公告。</p>'; return; }
    var drafts = posts.filter(function (p) { return !p.visible; })
      .sort(function (a, c) { return a.created_at < c.created_at ? -1 : 1; }); // 依準備順序
    var live = posts.filter(function (p) { return p.visible; }).sort(LB.sortPosts);
    el.innerHTML =
      (drafts.length ? '<h3 class="sec">待推送的草稿（' + drafts.length + '）：上課時依序按「推送給學生」</h3>' + drafts.map(postCard).join('') : '') +
      '<h3 class="sec">學生看得到的（' + live.length + '）</h3>' +
      (live.length ? live.map(postCard).join('') : '<p class="hint">還沒有。</p>');
  }
  $('postList').addEventListener('click', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
    var id = e.target.closest('article').getAttribute('data-id');
    var p = posts.filter(function (x) { return String(x.id) === id; })[0]; if (!p) return;
    var job = null;
    if (a === 'pin') job = api.updatePost(p.id, { pinned: !p.pinned });
    if (a === 'vis') job = api.updatePost(p.id, { visible: false });
    if (a === 'push') job = api.updatePost(p.id, { visible: true });
    if (a === 'del') { if (!confirm('刪除後無法復原，確定刪除這則公告？')) return; job = api.deletePost(p.id); }
    if (a === 'edit') { startEdit(p); return; }
    if (job) job.then(refreshPosts).then(function () { LB.toast(a === 'push' ? '已推送，學生 10 秒內會看到' : '已更新'); }).catch(fail('postErr'));
  });

  function startEdit(p) {
    editingId = p.id;
    $('pTitle').value = p.title || ''; $('pBody').value = p.body || '';
    $('pLink').value = p.link_url || ''; $('pLinkLabel').value = p.link_label || '';
    $('pPin').checked = !!p.pinned; $('moreLink').open = !!p.link_url;
    $('btnPublish').textContent = '儲存修改'; $('btnCancelEdit').hidden = false; $('btnDraft').hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' }); $('pBody').focus();
  }
  function cancelEdit() {
    editingId = null; clearForm();
    $('btnPublish').textContent = '發布'; $('btnCancelEdit').hidden = true; $('btnDraft').hidden = false;
  }
  function clearForm() {
    $('pTitle').value = ''; $('pBody').value = ''; $('pLink').value = ''; $('pLinkLabel').value = '';
    $('pPin').checked = false; $('moreLink').open = false; $('postErr').textContent = '';
  }
  $('btnCancelEdit').onclick = cancelEdit;

  $('btnPublish').onclick = function () { submit(false, this); };
  $('btnDraft').onclick = function () { submit(true, this); };
  function submit(asDraft, btn) {
    $('postErr').textContent = '';
    var b = currentBoard(); if (!b) return;
    var title = $('pTitle').value.trim(), body = $('pBody').value.replace(/\s+$/, ''), link = $('pLink').value.trim(), label = $('pLinkLabel').value.trim();
    if (!title && !body.trim()) { $('postErr').textContent = '標題和內容至少填一個。'; return; }
    if (link && !LB.isHttps(link)) { $('postErr').textContent = '連結要用 https:// 開頭的完整網址。'; return; }
    var hits = LB.privacyHits(title + '\n' + body + '\n' + label);
    if (hits.length && !confirm('內容裡好像有' + hits.join('、') + '。公告是公開的，確定要' + (asDraft ? '存下來' : '發布') + '嗎？')) return;
    var data = { title: title, body: body, link_url: link || null, link_label: link ? (label || null) : null, pinned: $('pPin').checked };
    if (!editingId) data.visible = !asDraft;
    btn.disabled = true;
    var job = editingId ? api.updatePost(editingId, data) : api.createPost(Object.assign({ board_id: b.id }, data));
    job.then(function () {
      LB.toast(editingId ? '已儲存修改' : asDraft ? '已存成草稿，學生看不到' : '已發布給「' + b.course_name + '」');
      cancelEdit(); return refreshPosts();
    }).catch(fail('postErr')).then(function () { btn.disabled = false; });
  }

  // ---------- 滿意度調查 ----------
  var sQs = [], sDirty = false, sResp = [];
  function sBoard() { var id = $('sBoard').value; return boards.filter(function (b) { return b.id === id; })[0] || null; }
  function renderSurveySelect() {
    var sel = $('sBoard'), keep = sel.value || localStorage.getItem(LAST);
    sel.innerHTML = boards.map(function (b) {
      return '<option value="' + LB.esc(b.id) + '">' + LB.esc(LB.boardLabel(b) + (b.is_open ? '' : '（已關閉）') + (b.survey_open ? '｜問卷開放中' : '')) + '</option>';
    }).join('');
    if (boards.some(function (b) { return b.id === keep; })) sel.value = keep;
    if (!$('pSurvey').hidden) surveyShow(false);
  }
  function surveyEnter() {
    // 進到問卷分頁時，預設選「發公告」那邊正在用的白板
    var cur = $('selBoard').value;
    if (cur && boards.some(function (b) { return b.id === cur; })) $('sBoard').value = cur;
    sDirty = false; surveyShow(true);
  }
  $('sBoard').onchange = function () {
    if (sDirty && !confirm('題目還沒儲存，要放棄修改嗎？')) return;
    sDirty = false; surveyShow(true);
  };
  function surveyShow(reloadQs) {
    var b = sBoard();
    if (!b) { $('sStatus').textContent = '還沒有白板。'; $('sQuestions').innerHTML = ''; $('sResults').innerHTML = ''; return; }
    $('sStatus').textContent = !b.is_open ? '這塊白板已關閉，學生看不到問卷。' : b.survey_open ? '問卷開放中，學生現在可以填。' : '問卷目前沒有開放。';
    $('btnSurveyToggle').textContent = b.survey_open ? '關閉填寫' : '開放填寫';
    $('btnSurveyToggle').className = 'btn ' + (b.survey_open ? '' : 'primary');
    $('btnSurveyToggle').disabled = !b.is_open && !b.survey_open;
    if (reloadQs || !sDirty) { sQs = JSON.parse(JSON.stringify(b.survey_questions || LB.DEFAULT_SURVEY)); renderQs(); }
    loadResults();
  }
  function renderQs() {
    var el = $('sQuestions');
    el.innerHTML = sQs.map(function (q, i) {
      return '<div class="qrow" data-i="' + i + '"><span class="tag">' + (q.type === 'scale' ? '分數' : '開放') + '</span>' +
        '<input class="i grow" maxlength="120" value="' + LB.esc(q.text) + '" aria-label="第 ' + (i + 1) + ' 題">' +
        '<button class="btn small" data-m="up" type="button" aria-label="上移">↑</button>' +
        '<button class="btn small danger" data-m="del" type="button" aria-label="刪除這題">刪</button></div>';
    }).join('') || '<p class="hint">還沒有題目。</p>';
  }
  $('sQuestions').addEventListener('input', function (e) {
    var row = e.target.closest('.qrow'); if (!row) return;
    sQs[+row.getAttribute('data-i')].text = e.target.value; sDirty = true;
  });
  $('sQuestions').addEventListener('click', function (e) {
    var m = e.target.getAttribute && e.target.getAttribute('data-m'); if (!m) return;
    var i = +e.target.closest('.qrow').getAttribute('data-i');
    if (m === 'del') sQs.splice(i, 1);
    if (m === 'up' && i > 0) { var t = sQs[i - 1]; sQs[i - 1] = sQs[i]; sQs[i] = t; }
    sDirty = true; renderQs();
  });
  function newId(prefix) {
    var n = 0; sQs.concat(LB.DEFAULT_SURVEY).forEach(function (q) { var m = new RegExp('^' + prefix + '(\\d+)$').exec(q.id); if (m) n = Math.max(n, +m[1]); });
    return prefix + (n + 1);
  }
  $('btnAddScale').onclick = function () { sQs.push({ id: newId('q'), type: 'scale', text: '' }); sDirty = true; renderQs(); var ins = $('sQuestions').querySelectorAll('input'); ins[ins.length - 1].focus(); };
  $('btnAddText').onclick = function () { sQs.push({ id: newId('o'), type: 'text', text: '' }); sDirty = true; renderQs(); var ins = $('sQuestions').querySelectorAll('input'); ins[ins.length - 1].focus(); };
  $('btnResetQ').onclick = function () { if (!confirm('換回預設的 8 題？')) return; sQs = JSON.parse(JSON.stringify(LB.DEFAULT_SURVEY)); sDirty = true; renderQs(); };
  function cleanQs() {
    var out = [], seen = {};
    for (var i = 0; i < sQs.length; i++) {
      var q = sQs[i], t = String(q.text || '').trim();
      if (!t) throw new Error('第 ' + (i + 1) + ' 題沒有題目文字。');
      if (seen[q.id]) throw new Error('題目代號重複，請重新整理頁面。');
      seen[q.id] = 1; out.push({ id: q.id, type: q.type === 'scale' ? 'scale' : 'text', text: t.slice(0, 120) });
    }
    if (!out.length) throw new Error('至少要有一題。');
    return out;
  }
  $('btnSaveQ').onclick = function () {
    $('sErr').textContent = ''; var b = sBoard(); if (!b) return;
    var qs; try { qs = cleanQs(); } catch (e) { $('sErr').textContent = e.message; return; }
    if (sResp.length && !confirm('已經有 ' + sResp.length + ' 份回答。改題目文字不會改到舊回答；刪掉的題目，舊回答仍會留在下載檔。確定儲存？')) return;
    var btn = this; btn.disabled = true;
    api.updateBoard(b.id, { survey_questions: qs }).then(function () { sDirty = false; LB.toast('題目已儲存'); return refreshBoards(); })
      .catch(fail('sErr')).then(function () { btn.disabled = false; });
  };
  $('btnSurveyToggle').onclick = function () {
    $('sErr').textContent = ''; var b = sBoard(); if (!b) return;
    var patch = { survey_open: !b.survey_open };
    if (!b.survey_open) {
      var qs; try { qs = cleanQs(); } catch (e) { $('sErr').textContent = e.message; return; }
      if (sDirty || !b.survey_questions) patch.survey_questions = qs; // 開放時一併存下目前的題目
    }
    var btn = this; btn.disabled = true;
    api.updateBoard(b.id, patch).then(function () { sDirty = false; LB.toast(patch.survey_open ? '問卷已開放，學生 10 秒內會看到' : '問卷已關閉'); return refreshBoards(); })
      .catch(fail('sErr')).then(function () { btn.disabled = false; });
  };

  function loadResults() {
    var b = sBoard(); if (!b) return;
    $('sResTitle').textContent = '結果';
    return api.listResponses(b.id).then(function (list) { sResp = list || []; renderResults(); }).catch(function (e) {
      $('sResults').innerHTML = '<p class="err">讀不到結果：' + LB.esc(e.message) + '</p>';
    });
  }
  function allQs() {
    // 目前的題目，加上舊回答裡出現、但已刪掉的題目（避免下載時漏掉）
    var b = sBoard(), qs = (b && b.survey_questions) || sQs, ids = {}, out = qs.slice();
    qs.forEach(function (q) { ids[q.id] = 1; });
    sResp.forEach(function (r) { Object.keys(r.answers || {}).forEach(function (k) {
      if (!ids[k]) { ids[k] = 1; out.push({ id: k, type: typeof r.answers[k] === 'number' ? 'scale' : 'text', text: '（已刪除的題目 ' + k + '）' }); }
    }); });
    return out;
  }
  function renderResults() {
    var el = $('sResults'), n = sResp.length;
    $('sResTitle').textContent = '結果（' + n + ' 人填答）';
    $('btnResClear').hidden = !n; $('btnCsv').disabled = !n;
    if (!n) { el.innerHTML = '<p class="hint">還沒有人填。</p>'; return; }
    var html = '';
    allQs().forEach(function (q, i) {
      var vals = sResp.map(function (r) { return r.answers ? r.answers[q.id] : undefined; });
      html += '<div class="res"><h3>' + (i + 1) + '. ' + LB.esc(q.text) + '</h3>';
      if (q.type === 'scale') {
        var nums = vals.filter(function (v) { return typeof v === 'number'; }), cnt = [0, 0, 0, 0, 0, 0];
        nums.forEach(function (v) { cnt[v]++; });
        var avg = nums.length ? nums.reduce(function (a, c) { return a + c; }, 0) / nums.length : 0;
        html += '<div><span class="avg">' + (nums.length ? avg.toFixed(2) : '–') + '</span> <span class="hint">平均（滿分 5，' + nums.length + ' 人回答）</span></div><div class="bars">';
        for (var v = 5; v >= 1; v--) {
          var pct = nums.length ? Math.round(cnt[v] / nums.length * 100) : 0;
          html += '<div class="bar"><span>' + v + ' 分</span><div class="track"><div class="fill" data-w="' + pct + '"></div></div><span>' + cnt[v] + ' 人 ' + pct + '%</span></div>';
        }
        html += '</div>';
      } else {
        var texts = vals.filter(function (v) { return typeof v === 'string' && v; });
        html += '<p class="hint">' + texts.length + ' 則回答</p>' + texts.map(function (t) { return '<div class="ans">' + LB.esc(t) + '</div>'; }).join('');
      }
      html += '</div>';
    });
    el.innerHTML = html;
    el.querySelectorAll('.fill').forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
  }
  $('btnResRefresh').onclick = function () { loadResults(); };
  $('btnResClear').onclick = function () {
    var b = sBoard(); if (!b || !sResp.length) return;
    if (!confirm('刪除「' + LB.boardLabel(b) + '」的 ' + sResp.length + ' 份回答？刪了無法復原，建議先下載 CSV。')) return;
    api.deleteResponses(b.id).then(loadResults).then(function () { LB.toast('回答已刪除'); }).catch(fail('sErr'));
  };
  function csvCell(v) {
    var t = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(t)) t = "'" + t; // 避免 Excel 把回答當成公式
    return '"' + t.replace(/"/g, '""') + '"';
  }
  $('btnCsv').onclick = function () {
    var b = sBoard(); if (!b || !sResp.length) return;
    var qs = allQs(), rows = [['填答時間'].concat(qs.map(function (q) { return q.text; }))];
    sResp.forEach(function (r) {
      rows.push([LB.fmtTime(r.created_at)].concat(qs.map(function (q) { return r.answers ? r.answers[q.id] : ''; })));
    });
    var csv = '\ufeff' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url;
    a.download = '滿意度_' + LB.boardLabel(b).replace(/[\\/:*?"<>|\s｜]+/g, '_') + '.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };

  start();
})();
