/* ============================================================================================
 *  Nakoda MIS — 🎬 NAKODA CONTENT in the MIS                                          cntlink.js   v515
 *  Nakoda Content (content creator FMS) is a separate Apps Script app. This file adds:
 *    1. 🎬 Content icon in the Dashboard app bar (after Accounts): red number = approvals waiting for me;
 *       tap = opens Nakoda Content already as me (#e=EmpID — no "Who are you?" screen).
 *    2. My tasks rows "Approve script / design / final video · …" (app 'cnt'): ✓ Approve / ✕ Reject / Open script ›
 *       (buttons drawn by tasks2.js, which calls window.__cntQuick / window.__cntOpen).
 *    3. Open script window inside the MIS: full script, attached file (plays here), link, her note,
 *       who gave it, rejects, history, ✓ Approve → next step / ✕ Reject + reason / Open in Nakoda Content ↗.
 *  Instant: the row leaves at once, saving runs in the background; a refused save puts the row back.
 *  Backend: 57_ContentBridge.gs v515 ops me / item / decide (router 'cnt') → Nakoda Content cnt-v2.5 doPost.
 *  Self-contained; loads after homebar.js and tasks2.js. Changes nothing else.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {}, KEY = 'nk_cnt', AT = 0, BUSY = false, C = {}, GONE = {};
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function me(){ return (window.S && S.user) || null; }
  function empId(){ var u = me(); return u ? String(u.EmpID || u.empId || '') : ''; }
  function info(){ try{ var x = JSON.parse(localStorage.getItem(KEY) || 'null'); return x && x.emp === empId() ? x : null; }catch(e){ return null; } }
  function save(x){ try{ localStorage.setItem(KEY, JSON.stringify(x)); }catch(e){} }
  function link(u){ return u + '#e=' + encodeURIComponent(empId()); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function say(m, bad){ if(typeof window.toastMsg === 'function') return window.toastMsg(m, bad); if(typeof window.toast === 'function') return window.toast(m, bad ? 'error' : 'success');
    var t = document.createElement('div'); t.textContent = m; t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;background:' + (bad ? '#c4162a' : '#1f2937') + ';color:#fff;padding:11px 18px;border-radius:12px;font:600 14px Segoe UI,Arial;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:90vw';
    document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 3800); }
  function post(op, data){
    var b = {action:'cnt', op:op, token:tok()}; for(var k in (data || {})) b[k] = data[k];
    return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow'})
      .then(function(r){ return r.text(); }).then(function(t){ try{ return JSON.parse(t); }catch(e){ return {ok:false, error:'The MIS server sent an error page — try again.'}; } }, function(){ return {ok:false, error:'No internet — try again.'}; });
  }
  function idOf(x){ return String(x.ref || String(x.k || '').split('|')[1] || ''); }

  /* ---------- 1. app bar icon ---------- */
  function ask(){
    if(BUSY || !me() || !tok() || !CFG.API_URL) return Promise.resolve(info());
    BUSY = true; AT = Date.now();
    return post('me', {}).then(function(r){ BUSY = false; if(r && r.ok){ var x = {emp:empId(), allowed:!!r.allowed, waiting:Number(r.waiting || 0), url:String(r.url || ''), at:Date.now()}; save(x); paint(); return x; } return info(); });
  }
  function open(){
    var x = info();
    if(x && x.url){ window.open(link(x.url), '_blank'); setTimeout(ask, 4000); return; }
    var w = window.open('', '_blank');
    ask().then(function(y){
      if(y && y.url){ if(w) w.location.href = link(y.url); else location.href = link(y.url); }
      else { if(w) w.close(); say('Nakoda Content is not connected to the MIS yet (MIS ▸ setupContentBridge).', true); }
    });
  }
  window.openNakodaContent = open;
  function paint(){
    var box = document.querySelector('#page-dashboard .hb-apps'); if(!box) return;
    var x = info(), el = box.querySelector('.hb-a[data-app="cnt"]');
    if(!x || !x.allowed){ if(el) el.style.display = 'none'; return; }
    if(!el){
      el = document.createElement('div'); el.className = 'hb-a'; el.setAttribute('data-app', 'cnt'); el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = 'Open Nakoda Content';
      el.innerHTML = '<div class="i" style="background:linear-gradient(145deg,#ff7eb3,#8f7bff 55%,#5b8cff)">🎬<span class="b" style="display:none"></span><span class="cb" style="display:none;position:absolute;top:-6px;right:-7px;background:#DA1017;color:#fff;border:2px solid #fff;border-radius:10px;font-size:10px;font-weight:900;padding:0 5px;box-shadow:0 1px 4px rgba(0,0,0,.2)"></span></div><div class="t">Content</div>';
      var up = function(){ el.classList.add('up'); }, down = function(){ setTimeout(function(){ el.classList.remove('up'); }, 160); };
      el.addEventListener('touchstart', up, {passive:true}); el.addEventListener('touchend', down); el.addEventListener('touchcancel', down);
      el.addEventListener('click', function(){ el.classList.add('up'); setTimeout(function(){ el.classList.remove('up'); }, 220); open(); });
      el.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') open(); });
      var after = box.querySelector('.hb-a[data-app="acc"]') || box.querySelector('.hb-a[data-app="pay"]');
      if(after && after.nextSibling) box.insertBefore(el, after.nextSibling); else box.appendChild(el);
    }
    el.style.display = '';
    var b = el.querySelector('.cb'), n = x.waiting || 0, t = n > 99 ? '99+' : String(n);
    if(b.textContent !== t) b.textContent = t; b.style.display = n ? '' : 'none';
  }
  setInterval(function(){ if(!me()) return; paint(); if(Date.now() - AT > 300000) ask(); }, 1500);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && me() && Date.now() - AT > 30000) ask(); });

  /* ---------- styles ---------- */
  function css(){
    if(document.getElementById('cnxCss')) return;
    var s = document.createElement('style'); s.id = 'cnxCss';
    s.textContent =
      '.cnx-ov{position:fixed;inset:0;background:rgba(20,22,40,.48);z-index:9998;display:flex;align-items:flex-start;justify-content:center;padding:34px 12px;overflow:auto}' +
      '.cnx{background:#fff;border-radius:22px;width:min(900px,100%);box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:inherit;color:#222;overflow:hidden}' +
      '.cnx.q{width:min(520px,100%)}' +
      '.cnx-h{padding:18px 22px 12px;border-bottom:1px solid #eee;display:flex;gap:14px;align-items:center}' +
      '.cnx-ic{width:46px;height:46px;border-radius:14px;background:linear-gradient(145deg,#ff7eb3,#8f7bff 55%,#5b8cff);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none}' +
      '.cnx-tag{font-size:12px;font-weight:700;color:#6b4dff;background:#efeaff;border-radius:8px;padding:3px 8px}' +
      '.cnx h2{margin:4px 0 2px;font-size:21px;line-height:1.2}.cnx-s{color:#666;font-size:13.5px}' +
      '.cnx-x{margin-left:auto;align-self:flex-start;border:0;background:none;font-size:20px;color:#888;cursor:pointer;padding:4px 8px}' +
      '.cnx-b{padding:16px 22px;display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:20px}' +
      '.cnx-l{font-size:11.5px;font-weight:800;color:#8a8fa0;margin:0 0 6px;letter-spacing:.02em}' +
      '.cnx-sc{background:#faf8ff;border:1px solid #ece7ff;border-radius:14px;padding:13px 15px;font-size:15px;line-height:1.65;white-space:pre-wrap;word-break:break-word}' +
      '.cnx-f{display:flex;gap:12px;align-items:center;border:1px solid #eee;border-radius:12px;padding:10px 12px;margin-top:12px;cursor:pointer}' +
      '.cnx-th{width:84px;height:56px;border-radius:8px;background:linear-gradient(135deg,#2b2d42,#5b5f97);display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;flex:none}' +
      '.cnx-fx{font-size:13px;color:#555;min-width:0}.cnx-fx b{display:block;color:#222;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.cnx-fr{width:100%;height:420px;border:0;border-radius:12px;margin-top:10px;background:#111}' +
      '.cnx-a{color:#5b3df5;font-size:13px;margin-top:8px;display:block;word-break:break-all}' +
      '.cnx-i{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:13.5px;margin-bottom:14px}.cnx-i span{color:#888}' +
      '.cnx-hs{font-size:13px;line-height:1.5}.cnx-hs div{padding:7px 0;border-top:1px solid #f0f0f0}.cnx-hs small{color:#888;display:block}.cnx-hs .r{color:#c0392b;font-weight:600}' +
      '.cnx-on{white-space:nowrap;font-size:11px;font-weight:700;border-radius:6px;padding:1px 6px;margin-left:4px;color:#178a55;background:#e5f6ec}.cnx-on.l{color:#b45309;background:#fdf0dc}' +
      '.cnx-ft{padding:12px 22px 18px;border-top:1px solid #eee;display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
      '.cnx-btn{border:1px solid #ddd;border-radius:11px;padding:11px 18px;font-weight:700;background:#fff;font-size:14.5px;cursor:pointer;font-family:inherit}' +
      '.cnx-ok{background:#18a058;color:#fff;border-color:#18a058}.cnx-no{color:#c4162a;border-color:#f3c4c8}.cnx-go{margin-left:auto;color:#5b3df5;border-color:#ddd5ff}' +
      '.cnx-red{background:#c4162a;color:#fff;border-color:#c4162a}' +
      '.cnx textarea{width:100%;min-height:84px;border:1px solid #ddd;border-radius:12px;padding:10px 12px;font:14px/1.5 inherit;font-family:inherit;box-sizing:border-box;margin-top:8px}' +
      '.cnx-ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cnx-ch span{border:1px solid #e4e4ea;border-radius:16px;padding:5px 11px;font-size:12.5px;cursor:pointer;background:#fafafc}' +
      '.cnx-wait{padding:40px;text-align:center;color:#777}' +
      '@media(max-width:760px){.cnx-ov{padding:0}.cnx{border-radius:0;min-height:100%}.cnx-b{grid-template-columns:1fr}.cnx-fr{height:260px}.cnx-go{margin-left:0}}';
    document.head.appendChild(s);
  }
  function close(){ var o = document.getElementById('cnxOv'); if(o) o.remove(); document.removeEventListener('keydown', esc); }
  function esc(e){ if(e.key === 'Escape') close(); }
  function overlay(cls, html){
    css(); close();
    var o = document.createElement('div'); o.className = 'cnx-ov'; o.id = 'cnxOv';
    o.onclick = function(e){ if(e.target === o) close(); };
    o.innerHTML = '<div class="cnx ' + (cls || '') + '">' + html + '</div>';
    document.body.appendChild(o); document.addEventListener('keydown', esc);
    return o;
  }
  function dt(s){ s = String(s || ''); if(!s) return ''; var m = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(s.slice(5, 7)) - 1] || ''; return Number(s.slice(8, 10)) + ' ' + m + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
  function mb(n){ n = Number(n || 0); return n ? (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB') : ''; }
  var WHY = ['Add price', 'Add branch phone', 'Hook is weak', 'Too long', 'Wrong offer', 'Change the music', 'Logo missing'];

  /* ---------- decide (instant) ---------- */
  function decide(id, yes, why, title, gone, back){
    GONE[id] = Date.now();
    try{ gone(); }catch(e){}
    say(yes ? '✓ Approved — ' + title : '✕ Sent back — ' + title);
    post('decide', {id:id, approve:yes, reason:why}).then(function(r){
      if(r && r.ok){ if(r.already) say('Already decided' + (r.by ? ' by ' + r.by : '') + (r.status ? ' — now ' + r.status : '')); delete C[id]; setTimeout(ask, 1500); return; }
      delete GONE[id];
      say((yes ? 'Not approved — ' : 'Not sent back — ') + ((r && r.error) || 'try again'), true);
      try{ back(); }catch(e){}
    });
  }
  function rejectSheet(x, title, gone, back, fromOpen){
    var id = idOf(x);
    var o = overlay('q', '<div class="cnx-h"><div class="cnx-ic">🎬</div><div><span class="cnx-tag">Nakoda Content</span><h2>Reject · ' + E(title) + '</h2><div class="cnx-s">It goes back to the creator with your reason</div></div><button class="cnx-x" data-c="x">✕</button></div>' +
      '<div style="padding:14px 22px"><b>Why? <span style="color:#c4162a">*</span></b><div class="cnx-ch">' + WHY.map(function(w){ return '<span data-w="' + E(w) + '">' + E(w) + '</span>'; }).join('') + '</div>' +
      '<textarea id="cnxWhy" placeholder="Write what she should change (needed)"></textarea></div>' +
      '<div class="cnx-ft">' + (fromOpen ? '<button class="cnx-btn" data-c="backopen">← Back</button>' : '<button class="cnx-btn" data-c="open">See it first</button>') + '<button class="cnx-btn cnx-red" data-c="send" style="margin-left:auto">✕ Send back</button></div>');
    var ta = o.querySelector('#cnxWhy'); setTimeout(function(){ ta.focus(); }, 50);
    [].forEach.call(o.querySelectorAll('[data-w]'), function(el){ el.onclick = function(){ ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' — ' : '') + el.getAttribute('data-w'); ta.focus(); }; });
    [].forEach.call(o.querySelectorAll('[data-c]'), function(el){ el.onclick = function(){
      var c = el.getAttribute('data-c');
      if(c === 'x') return close();
      if(c === 'open' || c === 'backopen') return window.__cntOpen(x, gone, back);
      var why = String(ta.value || '').trim();
      if(!why){ say('Write why you are sending it back', true); ta.focus(); return; }
      close(); decide(id, false, why, title, gone, back);
    }; });
  }

  /* ---------- 2. My tasks row buttons ---------- */
  window.__cntQuick = function(x, kind, onGone, onBack){
    var title = String(x.title || '').replace(/^Approve [^·]+· /, '') || 'content';
    if(kind === 'approve') return decide(idOf(x), true, '', title, onGone, onBack);
    rejectSheet(x, title, onGone, onBack, false);
  };
  window.__cntLabel = function(x){ return /final video/i.test(String(x.title || '')) ? 'Open video ›' : /design/i.test(String(x.title || '')) ? 'Open design ›' : 'Open script ›'; };

  /* ---------- 3. Open script window ---------- */
  function load(id){
    if(C[id] && Date.now() - C[id].at < 60000) return Promise.resolve(C[id].d);
    return post('item', {id:id}).then(function(r){ if(r && r.ok) C[id] = {at:Date.now(), d:r}; return r; });
  }
  window.__cntWarm = function(items){ (items || []).filter(function(x){ return x && x.app === 'cnt' && x.type === 'approval'; }).slice(0, 5).forEach(function(x){ load(idOf(x)); }); };
  function fileBox(f, label){
    if(!f) return '';
    var vid = /^video\//.test(f.mime || ''), img = /^image\//.test(f.mime || '');
    return '<div class="cnx-f" data-play="' + E(f.preview) + '"><div class="cnx-th">' + (vid ? '▶' : img ? '🖼' : '📄') + '</div><div class="cnx-fx"><b>' + E(f.name || 'file') + '</b>' + E(label || 'attached') + (f.size ? ' · ' + mb(f.size) : '') + ' · tap to ' + (vid ? 'play' : 'view') + ' here</div></div>';
  }
  window.__cntOpen = function(x, onGone, onBack){
    var id = idOf(x), title = String(x.title || '').replace(/^Approve [^·]+· /, '') || 'content';
    var o = overlay('', '<div class="cnx-h"><div class="cnx-ic">🎬</div><div><span class="cnx-tag">Nakoda Content</span><h2>' + E(x.title || 'Approval') + '</h2><div class="cnx-s">' + E(x.sub || '') + '</div></div><button class="cnx-x" data-c="x">✕</button></div><div class="cnx-wait">Opening…</div>');
    o.querySelector('[data-c="x"]').onclick = close;
    load(id).then(function(r){
      if(!document.getElementById('cnxOv')) return;
      if(!r || !r.ok){ o.querySelector('.cnx-wait').innerHTML = E((r && r.error) || 'Could not open') + '<br><br><button class="cnx-btn" id="cnxRe">Try again</button>'; var b = document.getElementById('cnxRe'); if(b) b.onclick = function(){ delete C[id]; window.__cntOpen(x, onGone, onBack); }; return; }
      var it = r.item, final = it.what === 'final video';
      var left = (final ? '' : '<div class="cnx-l">' + (it.what === 'design' ? 'DESIGN NOTE' : 'SCRIPT') + '</div><div class="cnx-sc">' + (it.script ? E(it.script) : '<span style="color:#999">No text — see the attached file</span>') + '</div>') +
        (final ? '<div class="cnx-l">FINAL VIDEO</div>' : '') + fileBox(it.file, 'attached by ' + String(it.creator || '').split(' ')[0]) + (final && !it.file && !it.link ? '<div style="color:#999;font-size:14px">No file or link attached — she marked it ready.</div>' : '') +
        (it.link ? '<a class="cnx-a" href="' + E(it.link) + '" target="_blank" rel="noopener">🔗 ' + E(it.link) + '</a>' : '') +
        (final && (it.script || it.scriptFile) ? '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;font-size:13px">Approved script</summary><div class="cnx-sc" style="margin-top:6px">' + E(it.script || '') + '</div>' + fileBox(it.scriptFile, 'script file') + '</details>' : '') +
        (it.brief ? '<div class="cnx-l" style="margin-top:14px">BRIEF</div><div style="font-size:14px;color:#444;white-space:pre-wrap">' + E(it.brief) + '</div>' : '') +
        (it.note ? '<div class="cnx-l" style="margin-top:14px">HER NOTE</div><div style="font-size:14px;color:#444;white-space:pre-wrap">' + E(it.note) + '</div>' : '');
      var right = '<div class="cnx-i"><span>Task given by</span><b>' + E(it.givenBy || '—') + '</b><span>Type</span><b>' + E(it.type) + '</b><span>Creator</span><b>' + E(it.creator) + '</b><span>Post by</span><b>' + E(dt(it.postBy) || '—') + '</b><span>Next if approved</span><b>' + E(it.next) + '</b><span>Rejected before</span><b>' + (it.rejects ? it.rejects + (it.rejects > 1 ? ' times' : ' time') : 'never') + '</b></div>' +
        '<div class="cnx-l">HISTORY</div><div class="cnx-hs">' + (it.history || []).map(function(h){ return '<div>' + E(h.act) + (/sent/i.test(h.act) ? ' (' + E(h.step) + ')' : '') + ' · ' + E(String(h.by || '').split(' ')[0]) + (/sent|done|posted/i.test(h.act) ? '<span class="cnx-on' + (h.late ? ' l">late' : '">on time') + '</span>' : '') + '<small>' + E(dt(h.at)) + '</small>' + (h.reason ? '<span class="r">“' + E(h.reason) + '”</span>' : '') + '</div>'; }).join('') + '</div>';
      var box = o.querySelector('.cnx');
      box.innerHTML = '<div class="cnx-h"><div class="cnx-ic">🎬</div><div><span class="cnx-tag">Nakoda Content</span><h2>Approve ' + E(it.what) + ' · ' + E(it.subject) + '</h2><div class="cnx-s">' + E(it.type) + ' · ' + E(it.creator) + (it.postBy ? ' · post by ' + E(dt(it.postBy)) : '') + (it.sentAt ? ' · sent ' + E(dt(it.sentAt)) + (it.sentOnTime ? ' (on time)' : ' (late)') : '') + '</div></div><button class="cnx-x" data-c="x">✕</button></div>' +
        '<div class="cnx-b"><div>' + left + '</div><div>' + right + '</div></div>' +
        '<div class="cnx-ft">' + (it.waiting ? '<button class="cnx-btn cnx-ok" data-c="yes">✓ Approve → ' + E(String(it.next).replace(/ \(.*/, '')) + '</button><button class="cnx-btn cnx-no" data-c="no">✕ Reject + reason</button>' : '<span style="color:#178a55;font-weight:700">Already decided — now ' + E(it.stepLabel) + '</span>') +
        '<button class="cnx-btn cnx-go" data-c="app">Open in Nakoda Content ↗</button></div>';
      [].forEach.call(box.querySelectorAll('[data-play]'), function(el){ el.onclick = function(){
        var fr = el.nextElementSibling && el.nextElementSibling.tagName === 'IFRAME' ? el.nextElementSibling : null;
        if(fr){ fr.remove(); return; }
        fr = document.createElement('iframe'); fr.className = 'cnx-fr'; fr.allow = 'autoplay; fullscreen'; fr.src = el.getAttribute('data-play'); el.parentNode.insertBefore(fr, el.nextSibling);
      }; });
      [].forEach.call(box.querySelectorAll('[data-c]'), function(el){ el.onclick = function(){
        var c = el.getAttribute('data-c');
        if(c === 'x') return close();
        if(c === 'app'){ window.open(link(it.url || (info() || {}).url || ''), '_blank'); return; }
        if(c === 'yes'){ close(); return decide(id, true, '', it.subject, onGone, onBack); }
        if(c === 'no') return rejectSheet(x, it.subject, onGone, onBack, true);
      }; });
    });
  };
})();
