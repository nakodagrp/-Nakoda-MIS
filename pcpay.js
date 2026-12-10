/* ============================================================================================
 *  Nakoda MIS — 💰 PATHCONNECT PAYMENT APPROVALS (Accounts)                          pcpay.js   v515
 *  A PathConnect employee moves a lead to Payment with amount + payment date + proof photo.
 *  Accounts (Ritaben Gandhi — PathConnect Settings payApprovers) approves HERE, without opening PathConnect:
 *    - card "💰 Payment approvals" on the Dashboard (above My tasks) and on the My Tasks page;
 *    - each row: proof photo (tap = full screen), amount, payment date, who sent it, client, note;
 *    - ✓ Approve / ✕ Reject (reason required) — the row changes AT ONCE, saving runs in the background;
 *      a failed save puts the row back with a red message.
 *  Backend: 54_AccBridge.gs v509 ops pcpayList / pcpayImg / pcpayDecide → PathConnect pc-v1.18 doPost.
 *  v515: several photos per payment (1/3 badge, ← → in the big view), how paid (UPI / Bank / Cheque / 💵 Cash + who has the cash),
 *        instalment '1 of 2'; MIS admins see why the card is empty when PathConnect cannot be reached.
 *  Self-contained; only shows for approvers. Changes nothing else.
 * ============================================================================================ */
(function(){
  var LASTERR = '', CFG = window.NAKODA_CONFIG || {}, KEY = 'nk_pcpay', IMG = {}, IMGQ = {}, GONE = {}, BUSY = false, AT = 0;
  function $(i){ return document.getElementById(i); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function me(){ return (window.S && S.user) || null; }
  function emp(){ var u = me(); return u ? String(u.EmpID || u.empId || '') : ''; }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function rs(n){ n = Math.round(Number(n) || 0); var x = String(n), l = x.slice(-3), o = x.slice(0, -3); return '₹' + (o ? o.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + l : l); }
  function dd(d){ var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; d = String(d || ''); return d ? (+d.slice(8, 10)) + ' ' + (M[+d.slice(5, 7) - 1] || '') + ' ' + d.slice(0, 4) : ''; }
  function toast(m, bad){ try{ if(window.toast) return window.toast(m, bad ? 'error' : undefined); }catch(e){} }
  function post(body){
    body.action = 'acc'; body.token = tok();
    return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body), redirect:'follow'})
      .then(function(r){ return r.text(); }).then(function(t){ try{ return JSON.parse(t); }catch(e){ return {ok:false, error:'The MIS server sent an unexpected answer.'}; } }, function(e){ return {ok:false, error:'No internet — ' + (e && e.message || e)}; });
  }
  function data(){ try{ var x = JSON.parse(localStorage.getItem(KEY) || 'null'); return x && x.emp === emp() ? x : null; }catch(e){ return null; } }
  function save(x){ try{ localStorage.setItem(KEY, JSON.stringify(x)); }catch(e){} }

  function load(){
    if(BUSY || !me() || !tok() || !CFG.API_URL) return;
    BUSY = true; AT = Date.now();
    post({op:'pcpayList'}).then(function(r){
      BUSY = false;
      if(r && r.ok){ save({emp:emp(), approver:!!r.approver, items:(r.items || []).filter(function(i){ return !GONE[i.id]; }), at:Date.now()}); LASTERR = ''; paint(); }
      else { LASTERR = (r && r.error) || 'no answer'; paint(); }
    });
  }

  function css(){
    if($('pcpCss')) return;
    var s = document.createElement('style'); s.id = 'pcpCss';
    s.textContent =
      '.pcp{background:#fff;border:1px solid #e6e9f0;border-radius:18px;padding:14px 16px;margin:0 0 16px;box-shadow:0 4px 14px rgba(30,40,80,.06)}' +
      '.pcp h3{margin:0 0 6px;font-size:16px;display:flex;align-items:center;gap:8px}.pcp h3 .n{background:#DA1017;color:#fff;border-radius:10px;font-size:11px;padding:1px 8px}' +
      '.pcp-r{display:flex;gap:14px;align-items:center;padding:12px 4px;border-top:1px solid #f0f1f5;transition:background .3s,opacity .3s}' +
      '.pcp-th{position:relative;width:64px;height:84px;border-radius:10px;background:linear-gradient(160deg,#e6ecf4,#cfd9e6);flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:24px;cursor:zoom-in;border:1px solid #dde3ec}' +
      '.pcp-th img{width:100%;height:100%;object-fit:cover}.pcp-t{flex:1;min-width:0}.pcp-t b{font-size:15px}' +
      '.pcp-tag{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:800;margin-left:6px}' +
      '.pcp-kv{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:5px;font-size:12.5px;color:#555}.pcp-kv i{font-style:normal;color:#9aa1ad;display:block;font-size:10.5px}' +
      '.pcp-b{display:flex;gap:8px;flex-shrink:0}.pcp-ok{background:#12855a;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer}.pcp-no{background:#fff;color:#c4402a;border:1.5px solid #c4402a;border-radius:10px;padding:9px 14px;font-weight:800;cursor:pointer}' +
      '.pcp-r.done{background:#e3f6ee}.pcp-r.rej{background:#fdecea}.pcp-r.go{opacity:0}' +
      '.pcp-m{position:fixed;inset:0;background:rgba(10,15,30,.78);z-index:9999;display:flex;align-items:center;justify-content:center;padding:10px}' +
      '.pcp-mb{background:#fff;border-radius:18px;padding:14px;width:min(560px,100%);max-height:96vh;display:flex;flex-direction:column}' +
      '.pcp-big{flex:1;min-height:220px;max-height:66vh;overflow:auto;border-radius:12px;background:#eef2f7;margin:10px 0;display:flex;align-items:center;justify-content:center;touch-action:pinch-zoom}' +
      '.pcp-big img{max-width:100%;height:auto}.pcp-chip{display:inline-block;border:1px solid #d9dee8;border-radius:999px;padding:6px 11px;margin:0 6px 6px 0;cursor:pointer;font-size:13px}' +
      '.pcp-in{width:100%;box-sizing:border-box;border:1px solid #d9dee8;border-radius:11px;padding:10px;font:inherit;min-height:60px}' +
      '@media(max-width:760px){.pcp-r{flex-wrap:wrap}.pcp-b{width:100%}.pcp-b button{flex:1;padding:12px}}';
    document.head.appendChild(s);
  }
  function thumb(i){ var u = IMG[i.id], n = Number(i.photos || (i.hasProof ? 1 : 0)), badge = n > 1 ? '<span style="position:absolute;bottom:3px;right:3px;background:#1f2333;color:#fff;border-radius:6px;font-size:10px;padding:0 5px">1/' + n + '</span>' : '';
    return (u ? (/^data:image/.test(u) ? '<img src="' + u + '" alt="proof">' : '📄') : (n ? '<span style="font-size:11px;color:#667">loading…</span>' : '<span style="font-size:10.5px;color:#a33;text-align:center;padding:4px">no photo yet</span>')) + badge; }
  function modeTag(i){ if(!i.mode) return ''; var c = i.mode === 'cash' ? 'background:#fff3df;color:#a65b00' : 'background:#e7edff;color:#2549d6'; return '<span class="pcp-tag" style="' + c + '">' + (i.mode === 'cash' ? '💵 CASH' : E(i.modeName || i.mode)) + '</span>'; }
  function rowHtml(i){
    return '<div class="pcp-r" data-id="' + E(i.id) + '"><div class="pcp-th" data-big="' + E(i.id) + '">' + thumb(i) + '</div>' +
      '<div class="pcp-t"><b>Payment ' + rs(i.amount) + ' · ' + E(i.name) + '</b><span class="pcp-tag" style="background:' + (i.service === 'DP' ? '#e7edff;color:#2549d6' : '#e3f6ee;color:#169873') + '">PathConnect · ' + E(i.svcName || i.service) + '</span>' + modeTag(i) +
      '<div class="pcp-kv"><div><i>Paid on</i>' + E(dd(i.paidOn)) + '</div>' + (i.inst ? '<div><i>Instalment</i>' + E(i.inst) + '</div>' : '') + (i.cashWith ? '<div><i>Cash with</i>' + E(i.cashWith) + '</div>' : '') + '<div><i>Sent by</i>' + E(i.by) + (i.at ? ' · ' + E(String(i.at).slice(11, 16)) : '') + '</div><div><i>Client</i>' + E([i.city, i.mobile].filter(String).join(' · ')) + '</div>' + (i.note ? '<div><i>Note</i>' + E(i.note) + '</div>' : '') + (i.mode === 'cash' ? '<div style="color:#a65b00;font-weight:700">Approve only when the cash reaches the office / bank</div>' : '') + '</div></div>' +
      '<div class="pcp-b"><button class="pcp-ok" data-ok="' + E(i.id) + '">✓ Approve</button><button class="pcp-no" data-no="' + E(i.id) + '">✕ Reject</button></div></div>';
  }
  function cardHtml(x){
    var items = (x.items || []).filter(function(i){ return !GONE[i.id]; });
    return '<h3>✅ Approvals · 💰 Payments <span class="n">' + items.length + '</span><span style="font-weight:500;font-size:12px;color:#888;margin-left:auto">PathConnect · tap a photo to see it big</span></h3>' + items.map(rowHtml).join('');
  }
  function place(host, id){
    var c = $(id);
    if(!c){ c = document.createElement('div'); c.className = 'pcp'; c.id = id; host(c); }
    return c;
  }
  function paint(){
    var x = data(), u0 = me() || {}, admin = /\b(mis|system administrator|director)\b/i.test(String(u0.Role || u0.role || ''));
    if(admin && LASTERR && !(x && x.approver)){ css(); var pt0 = $('page-tasks'); if(pt0){ var c0 = place(function(c){ var h = pt0.querySelector('.page-head'); if(h && h.nextSibling) pt0.insertBefore(c, h.nextSibling); else pt0.insertBefore(c, pt0.firstChild); }, 'pcpTasks');
      var hh = '<h3>💰 Payment approvals (PathConnect)</h3><div style="color:#a65b00;font-size:13px">Only MIS admins see this: the MIS could not get the payment list — ' + E(LASTERR) + '. Check: 54_AccBridge.gs pasted + Deploy ▸ New version, PathConnect opened once, then run testPcPay in the MIS editor.</div>';
      if(c0._h !== hh){ c0._h = hh; c0.innerHTML = hh; } c0.style.display = ''; } return; }
    if(!me() || !x || !x.approver){ ['pcpDash', 'pcpTasks'].forEach(function(id){ var c = $(id); if(c) c.style.display = 'none'; }); return; }
    var items = (x.items || []).filter(function(i){ return !GONE[i.id]; });
    css();
    var spots = [];
    var dt = $('dhTasks');
    if(dt){ spots.push(place(function(c){ var a = dt.closest ? (dt.closest('.dh-card') || dt.closest('.card') || dt) : dt; a.parentNode.insertBefore(c, a); }, 'pcpDash')); }
    var pt = $('page-tasks');
    if(pt){ spots.push(place(function(c){ var h = pt.querySelector('.page-head'); if(h && h.nextSibling) pt.insertBefore(c, h.nextSibling); else pt.insertBefore(c, pt.firstChild); }, 'pcpTasks')); }
    var html = cardHtml(x);
    spots.forEach(function(c){
      c.style.display = items.length ? '' : 'none';
      if(c._h === html) return; c._h = html; c.innerHTML = html;
      [].forEach.call(c.querySelectorAll('[data-ok]'), function(b){ b.onclick = function(){ decide(b.getAttribute('data-ok'), true, ''); }; });
      [].forEach.call(c.querySelectorAll('[data-no]'), function(b){ b.onclick = function(){ rejectAsk(b.getAttribute('data-no')); }; });
      [].forEach.call(c.querySelectorAll('[data-big]'), function(b){ b.onclick = function(){ big(b.getAttribute('data-big')); }; });
    });
    items.forEach(function(i){ if((i.photos || i.hasProof) && !IMG[i.id]) img(i.id); });
  }
  function img(id, cb, n){
    n = n || 0; var k = id + '#' + n;
    if(n === 0 && IMG[id]){ if(cb) cb(IMG[id]); return; }
    if(IMG[k]){ if(cb) cb(IMG[k]); return; }
    if(IMGQ[k]){ if(cb) IMGQ[k].push(cb); return; }
    IMGQ[k] = cb ? [cb] : [];
    post({op:'pcpayImg', id:id, n:n}).then(function(r){
      var q = IMGQ[k] || []; delete IMGQ[k];
      if(r && r.ok){ var u = /^application\/pdf/.test(r.mime) ? 'pdf:' + r.data : r.data; IMG[k] = u; if(n === 0){ IMG[id] = u; ['pcpDash', 'pcpTasks'].forEach(function(z){ var c = $(z); if(c) c._h = ''; }); paint(); } }
      q.forEach(function(f){ f(IMG[k] || '', r && r.error); });
    });
  }
  function item(id){ var x = data() || {}; return (x.items || []).filter(function(i){ return i.id === id; })[0]; }
  function modal(html){ var m = document.createElement('div'); m.className = 'pcp-m'; m.innerHTML = '<div class="pcp-mb">' + html + '</div>'; m.onclick = function(e){ if(e.target === m) m.remove(); }; document.body.appendChild(m); return m; }
  function big(id, n){
    var i = item(id); if(!i) return; n = n || 0; var of = Number(i.photos || (i.hasProof ? 1 : 0));
    var m = modal('<div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:16px">' + rs(i.amount) + ' · ' + E(i.name) + '</b><span style="font-size:22px;cursor:pointer" data-x>✕</span></div>' +
      '<div style="font-size:12.5px;color:#555;margin-top:3px">Paid ' + E(dd(i.paidOn)) + (i.modeName ? ' · ' + E(i.modeName) : '') + (i.inst ? ' · instalment ' + E(i.inst) : '') + ' · ' + E(i.by) + (i.cashWith ? ' · cash with ' + E(i.cashWith) : '') + (i.note ? ' · ' + E(i.note) : '') + '</div>' +
      '<div class="pcp-big" id="pcpBig">' + (of ? 'Loading photo ' + (n + 1) + ' of ' + of + '…' : 'No photo uploaded yet — the employee can add it from the lead.') + '</div>' +
      (of > 1 ? '<div style="display:flex;gap:8px;margin-bottom:8px;justify-content:center">' + (n > 0 ? '<button class="pcp-no" style="border-color:#ccc;color:#333" data-p>← Photo ' + n + '</button>' : '') + '<b style="align-self:center">' + (n + 1) + ' / ' + of + '</b>' + (n < of - 1 ? '<button class="pcp-no" style="border-color:#ccc;color:#333" data-n>Photo ' + (n + 2) + ' →</button>' : '') + '</div>' : '') +
      '<div style="display:flex;gap:10px"><button class="pcp-ok" style="flex:1;padding:13px" data-ok>✓ Approve</button><button class="pcp-no" style="flex:1;padding:12px" data-no>✕ Reject</button></div>');
    m.querySelector('[data-x]').onclick = function(){ m.remove(); };
    if(m.querySelector('[data-p]')) m.querySelector('[data-p]').onclick = function(){ m.remove(); big(id, n - 1); };
    if(m.querySelector('[data-n]')) m.querySelector('[data-n]').onclick = function(){ m.remove(); big(id, n + 1); };
    m.querySelector('[data-ok]').onclick = function(){ m.remove(); decide(id, true, ''); };
    m.querySelector('[data-no]').onclick = function(){ m.remove(); rejectAsk(id); };
    if(of) img(id, function(u, err){ var b = $('pcpBig'); if(!b) return;
      if(!u){ b.textContent = 'Photo could not be loaded' + (err ? ' — ' + err : '') + '.'; return; }
      if(/^pdf:/.test(u)){ var d = u.slice(4); b.innerHTML = '<a href="' + d + '" download="proof.pdf" style="font-weight:800;color:#2549d6">📄 Open the PDF proof</a>'; return; }
      b.innerHTML = '<img src="' + u + '" alt="proof">'; }, n);
  }
  function rejectAsk(id){
    var i = item(id); if(!i) return;
    var m = modal('<b style="font-size:16px">Reject ' + rs(i.amount) + ' · ' + E(i.name) + '?</b><div style="font-size:12.5px;color:#555;margin:6px 0 10px">Reason is required — ' + E(i.by) + ' sees it on the lead and can send a new photo.</div>' +
      '<div>' + ['Not in bank', 'Wrong amount', 'Photo not clear', 'Wrong date'].map(function(t){ return '<span class="pcp-chip">' + t + '</span>'; }).join('') + '</div>' +
      '<textarea class="pcp-in" id="pcpWhy" placeholder="Why?"></textarea>' +
      '<div style="display:flex;gap:10px;margin-top:12px"><button class="pcp-no" style="flex:1;background:#c4402a;color:#fff;padding:12px" data-go>✕ Reject</button><button class="pcp-no" style="flex:1;border-color:#ccc;color:#333;padding:12px" data-x>Cancel</button></div>');
    [].forEach.call(m.querySelectorAll('.pcp-chip'), function(c){ c.onclick = function(){ $('pcpWhy').value = c.textContent; }; });
    m.querySelector('[data-x]').onclick = function(){ m.remove(); };
    m.querySelector('[data-go]').onclick = function(){ var w = $('pcpWhy').value.trim(); if(!w){ $('pcpWhy').focus(); $('pcpWhy').style.borderColor = '#c4402a'; return; } m.remove(); decide(id, false, w); };
  }
  function decide(id, ok, why){
    var i = item(id); if(!i || GONE[id]) return;
    GONE[id] = 1;
    [].forEach.call(document.querySelectorAll('.pcp-r[data-id="' + id + '"]'), function(r){
      r.classList.add(ok ? 'done' : 'rej');
      var b = r.querySelector('.pcp-b'); if(b) b.innerHTML = '<b style="color:' + (ok ? '#12855a' : '#c4402a') + '">' + (ok ? '✓ Approved' : '✕ Rejected') + '</b>';
      setTimeout(function(){ r.classList.add('go'); }, 900);
    });
    setTimeout(function(){ ['pcpDash', 'pcpTasks'].forEach(function(k){ var c = $(k); if(c) c._h = ''; }); paint(); }, 1300);
    toast((ok ? '✓ Approved ' : '✕ Rejected ') + rs(i.amount) + ' · ' + i.name);
    post({op:'pcpayDecide', id:id, ok:ok, reason:why}).then(function(r){
      if(r && r.ok){ var x = data(); if(x){ x.items = (x.items || []).filter(function(z){ return z.id !== id; }); save(x); } return; }
      delete GONE[id]; ['pcpDash', 'pcpTasks'].forEach(function(k){ var c = $(k); if(c) c._h = ''; }); paint();
      toast('⚠ Not saved — ' + ((r && r.error) || 'try again'), true);
    });
  }
  window.__pcpayPaint = paint;
  setInterval(function(){ if(!me()) return; paint(); if(Date.now() - AT > 60000) load(); }, 1500);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && me() && Date.now() - AT > 15000) load(); });
})();
