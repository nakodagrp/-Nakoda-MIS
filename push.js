/* ============================================================================================
 *  NAKODA MIS · push.js — PHONE NOTIFICATIONS (lock screen, like WhatsApp)                 v507
 *  · Dashboard card "🔔 Get MIS alerts on your phone" ▸ Turn on (once per phone) — hidden when on
 *  · iPhone: explains Add to Home Screen first · Blocked: explains how to allow again
 *  · Sidebar "🔔 Notifications" (MIS role / System Administrator / Anurag Shukla):
 *      Phones · Not on yet · Events (on/off + quiet hours: MIS role only) · Log · Setup (Firebase key)
 *  · Tapping a notification opens the MIS on that page (sw.js posts PUSH_NAV / #push=page)
 *  Backend: 57_Push.gs (action 'push'). Firebase project nakoda-mis-pwa (public web keys below).
 *  Loads LAST in the bundle.
 * ============================================================================================ */
(function(){
  var FB = {apiKey:'AIzaSyDjUNAgkEhywT8_dErRhmUpbiKV057y6YM', authDomain:'nakoda-mis-pwa.firebaseapp.com', projectId:'nakoda-mis-pwa',
            storageBucket:'nakoda-mis-pwa.firebasestorage.app', messagingSenderId:'968791333456', appId:'1:968791333456:web:c31f87ce84e9c29e8fcf55'};
  var VAPID = 'BCw4_t0mQhzRIaXsiawuqN8JyuPXfWfjSNR_-5yUfH2mBhfGr05Lv_jbVmkPz8Toq7_99O82Ng8ehmb6vZGa99s';
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var CFG = window.NAKODA_CONFIG || {};
  var EV = [['task', '📋 New task / task overdue', 'My Tasks: a task given to you, a task due now, a task late'],
            ['leave', '🌴 Leave', 'Applied → the approvers · approved / rejected → the staff member'],
            ['payslip', '🧾 Payslip ready', 'When the accountant clicks 📢 Show payslips'],
            ['bill', '📄 Bill approval waiting', 'Nakoda Accounts bills sent for approval'],
            ['followup', '⏰ Follow-ups', 'New follow-up / follow-up due now (CRM, PathConnect, Marketing, Sales)'],
            ['checkin', '🕘 Check-in reminder', 'Coming later — not built yet']];
  var A = {state:null, admin:null, tab:'phones', br:'', busy:false, lastTok:'', sdk:null};

  function $id(i){ return document.getElementById(i); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function me(){ return (window.S && S.user) || null; }
  function say(m, bad){ if(typeof window.toast === 'function') window.toast(m, bad); }
  function post(op, extra){
    var b = {action:'push', op:op, token:tok()}; if(extra) for(var k in extra) b[k] = extra[k];
    return fetch((CFG.API_URL || window.API_URL), {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow'})
      .then(function(r){ return r.json(); }).catch(function(e){ return {ok:false, error:'Network: ' + (e && e.message || e)}; });
  }
  function ls(k, v){ try{ if(v === undefined){ return JSON.parse(localStorage.getItem(k) || 'null'); } localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function myKey(){ var u = me(); return 'nk_push_' + (u ? u.EmpID : ''); }

  var UA = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  function supported(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function platform(){ return (isIOS ? 'iPhone' : /Android/i.test(UA) ? 'Android' : /Windows/i.test(UA) ? 'Windows' : /Mac/i.test(UA) ? 'Mac' : 'Other') + (standalone ? ' · app' : ' · browser'); }

  function css(){
    if($id('pushCss')) return;
    var s = document.createElement('style'); s.id = 'pushCss';
    s.textContent =
      '.pu-card{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #f1d5d9;border-left:4px solid #c8102e;border-radius:10px;padding:12px 14px;margin:0 0 14px}' +
      '.pu-card .ic{font-size:24px}.pu-card b{font-size:15px}.pu-card .s{font-size:12.5px;color:#6b7280;margin-top:2px;line-height:1.45}.pu-card .sp{flex:1}' +
      '.pu-btn{border:1px solid #d1d5db;background:#fff;border-radius:8px;padding:7px 13px;font-size:13px;cursor:pointer;font-weight:600;color:#111}.pu-btn.r{background:#c8102e;border-color:#c8102e;color:#fff}.pu-btn.l{border:none;background:none;color:#6b7280;font-weight:500}' +
      '.pu-btn[disabled]{opacity:.55;cursor:default}' +
      '.pu-wrap{max-width:1050px;margin:0 auto}.pu-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}' +
      '.pu-kpi div{background:#fff;border:1px solid #eee;border-radius:10px;padding:10px 12px}.pu-kpi span{font-size:12px;color:#6b7280}.pu-kpi b{display:block;font-size:24px}' +
      '.pu-box{background:#fff;border:1px solid #eee;border-radius:10px;padding:12px 14px;margin-bottom:12px}.pu-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center}' +
      '.pu-tab{border:1px solid #e5e7eb;border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer;background:#fff}.pu-tab.on{background:#fdecee;border-color:#f3b5bd;color:#8a0c20;font-weight:700}' +
      '.pu-t{width:100%;border-collapse:collapse;font-size:13px}.pu-t th{text-align:left;color:#6b7280;font-weight:600;padding:6px;border-bottom:1px solid #eee}.pu-t td{padding:7px 6px;border-bottom:1px solid #f3f4f6;vertical-align:top}' +
      '.pu-ok{color:#15803d}.pu-bad{color:#b91c1c}.pu-mut{color:#6b7280;font-size:12px}.pu-ev{display:flex;gap:10px;align-items:flex-start;border:1px solid #eee;border-radius:8px;padding:9px 11px;margin-bottom:6px}' +
      '.pu-ev input[type=checkbox]{margin-top:3px;width:17px;height:17px;flex:0 0 auto}.pu-ev input[type=time]{width:120px!important;min-width:120px;height:34px;padding:4px 8px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;display:inline-block}' +
      '.pu-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
      '.nav-item[data-page="pushadmin"] .ic{font-style:normal}' +
      '@media(max-width:760px){.pu-wrap{padding-bottom:96px}}' +
      '@media(max-width:620px){.pu-t,.pu-t tbody,.pu-t tr,.pu-t td{display:block!important;width:auto!important;text-align:left!important}.pu-t thead{display:none!important}' +
      '.pu-t tr{border:1px solid #eee!important;border-radius:10px;padding:8px 10px!important;margin:0 0 8px!important;background:#fff!important;box-shadow:none!important}' +
      '.pu-t td{border:none!important;padding:2px 0!important;min-height:0!important}.pu-t td::before,.pu-t td::after{content:none!important;display:none!important}.pu-t td .pu-btn{margin-top:6px}}';
    document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- Firebase token */
  function loadScript(src){
    return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function(){ no(new Error('Could not load ' + src)); }; document.head.appendChild(s); });
  }
  function sdk(){
    if(A.sdk) return A.sdk;
    A.sdk = (window.firebase && firebase.messaging ? Promise.resolve() : loadScript(SDK + 'firebase-app-compat.js').then(function(){ return loadScript(SDK + 'firebase-messaging-compat.js'); }))
      .then(function(){ if(!firebase.apps.length) firebase.initializeApp(FB); return firebase.messaging(); })
      .catch(function(e){ A.sdk = null; throw e; });
    return A.sdk;
  }
  function fcmToken(){
    return Promise.all([sdk(), navigator.serviceWorker.ready]).then(function(x){
      return x[0].getToken({vapidKey:VAPID, serviceWorkerRegistration:x[1]});
    });
  }
  function register(silent){
    return fcmToken().then(function(t){
      if(!t) throw new Error('No phone token');
      return post('save', {fcm:t, platform:platform(), ua:UA.slice(0, 200)}).then(function(r){
        if(!r || !r.ok) throw new Error((r && r.error) || 'Not saved');
        ls(myKey(), {t:t, at:Date.now()});
        if(A.state) A.state.phones = Math.max(1, A.state.phones || 0);
        return t;
      });
    });
  }
  function turnOn(btn){
    if(!supported()){ say('This phone/browser cannot show notifications', true); return; }
    if(btn){ btn.disabled = true; btn.textContent = 'Turning on…'; }
    var fin = function(){ if(btn){ btn.disabled = false; btn.textContent = 'Turn on'; } paintCard(); paintAdmin(); };
    Notification.requestPermission().then(function(p){
      if(p !== 'granted'){ say(p === 'denied' ? 'Notifications are blocked — see the card for how to allow them' : 'Not turned on', true); fin(); return; }
      return register(false).then(function(){
        say('✓ Notifications are on for this phone');
        post('testme');
        fin();
      });
    }).catch(function(e){ say('Could not turn on: ' + (e && e.message || e), true); fin(); });
  }

  /* ---------------------------------------------------------------- Dashboard card */
  function laterKey(){ return 'nk_push_later_' + ((me() || {}).EmpID || ''); }
  function needCard(){
    if(ls(laterKey()) && Date.now() - ls(laterKey()) < 3 * 86400000) return null;
    if(isIOS && !standalone) return 'ios';
    if(!supported()) return null;
    if(Notification.permission === 'denied') return 'denied';
    if(Notification.permission === 'default') return 'off';
    var mine = ls(myKey());
    if(!mine) return (A.state && A.state.phones) ? null : 'off';
    return null;
  }
  function paintCard(){
    var dash = $id('page-dashboard'); if(!dash || !me()) return;
    var kind = needCard(), c = $id('pushCard');
    if(!kind){ if(c) c.remove(); return; }
    css();
    var h;
    if(kind === 'ios') h = '<span class="ic">🔔</span><div><b>Get MIS alerts on your iPhone</b><div class="s">1. Tap <b>Share</b> (square with ↑) ▸ <b>Add to Home Screen</b> · 2. Open the MIS from the <b>new icon</b> · 3. Tap Turn on here.<br>Needs iOS 16.4 or newer.</div></div><span class="sp"></span><button class="pu-btn l" data-pu="later">Later</button>';
    else if(kind === 'denied') h = '<span class="ic">🔕</span><div><b>MIS alerts are blocked on this phone</b><div class="s">Android: phone <b>Settings ▸ Apps ▸ Chrome</b> (or Nakoda MIS) <b>▸ Notifications ▸ Allow</b> — or tap 🔒 next to the web address ▸ Notifications ▸ Allow. Then reopen the MIS.</div></div><span class="sp"></span><button class="pu-btn l" data-pu="later">Later</button>';
    else h = '<span class="ic">🔔</span><div><b>Get MIS alerts on your phone</b><div class="s">Tasks, leave, payslip and approvals — even when the phone is locked.</div></div><span class="sp"></span><button class="pu-btn r" data-pu="on">Turn on</button><button class="pu-btn l" data-pu="later">Later</button>';
    if(!c){ c = document.createElement('div'); c.className = 'pu-card'; c.id = 'pushCard'; dash.insertBefore(c, dash.firstChild); }
    if(c._h !== h){
      c.innerHTML = h; c._h = h;
      var on = c.querySelector('[data-pu="on"]'); if(on) on.onclick = function(){ turnOn(on); };
      c.querySelector('[data-pu="later"]').onclick = function(){ ls(laterKey(), Date.now()); c.remove(); };
    }
  }
  /* keep the token fresh (tokens can change) — once a day per signed-in person */
  function refresh(){
    if(!me() || !supported() || Notification.permission !== 'granted') return;
    var mine = ls(myKey());
    if(mine && Date.now() - mine.at < 86400000) return;
    register(true).catch(function(){});
  }

  /* ---------------------------------------------------------------- admin page */
  function isAdmin(){ return !!(A.state && A.state.admin); }
  function pageEl(){
    var p = $id('page-pushadmin');
    if(!p){
      var ref = $id('page-dashboard'); if(!ref) return null;
      p = document.createElement('div'); p.id = 'page-pushadmin'; p.className = 'hidden';
      ref.parentNode.insertBefore(p, ref.nextSibling);
    }
    return p;
  }
  function addNav(){
    var n = $id('navPushAdmin');
    if(!isAdmin()){ if(n) n.style.display = 'none'; return; }
    if(n){ n.style.display = ''; return; }
    var after = $id('navPayslip') || document.querySelector('.nav-item[data-page="leave"]') || document.querySelector('.nav-item[data-page="tasks"]'); if(!after) return;
    n = document.createElement('div'); n.className = 'nav-item'; n.id = 'navPushAdmin'; n.setAttribute('data-page', 'pushadmin');
    n.innerHTML = '<span class="ic">🔔</span> Notifications';
    n.addEventListener('click', function(){ if(typeof window.go === 'function') window.go('pushadmin'); });
    after.parentNode.insertBefore(n, after.nextSibling);
  }
  function thisPhone(){
    if(isIOS && !standalone) return '<span class="pu-bad">iPhone: open the MIS from the Home Screen icon first</span>';
    if(!supported()) return '<span class="pu-mut">This browser cannot show notifications</span>';
    if(Notification.permission === 'denied') return '<span class="pu-bad">Blocked on this phone</span>';
    if(Notification.permission === 'granted' && ls(myKey())) return '<span class="pu-ok">✓ On for you on this device</span> <button class="pu-btn" data-pu="testme">Send me a test</button>';
    return '<span class="pu-mut">Off on this device</span> <button class="pu-btn r" data-pu="on">Turn on</button>';
  }
  function paintAdmin(){
    var p = $id('page-pushadmin'); if(!p || p.classList.contains('hidden')) return;
    css();
    var d = A.admin;
    if(!d){ p.innerHTML = '<div class="pu-wrap"><div class="pu-box">Loading notifications…</div></div>'; return; }
    if(d.error){ p.innerHTML = '<div class="pu-wrap"><div class="pu-box pu-bad">' + E(d.error) + '</div></div>'; return; }
    var brs = {}; (d.phones || []).concat(d.notOn || []).forEach(function(x){ if(x.branch) brs[x.branch] = 1; });
    var inBr = function(x){ return !A.br || x.branch === A.br; };
    var ph = (d.phones || []).filter(inBr), no = (d.notOn || []).filter(inBr);
    var h = '<div class="pu-wrap">';
    h += '<div class="pu-kpi"><div><span>Phones on</span><b class="pu-ok">' + ph.length + '</b></div><div><span>Staff not on yet</span><b class="pu-bad">' + no.length + '</b></div><div><span>Delivered today</span><b>' + (d.sentToday || 0) + '</b></div></div>';
    if(!d.ready || !d.timer){
      h += '<div class="pu-box" style="border-color:#f3b5bd"><b>Setup</b><div class="pu-mut" style="margin:4px 0 8px">';
      if(!d.ready) h += '⚠ Firebase key not uploaded yet — notifications cannot be sent. ';
      if(!d.timer) h += '⚠ The 5-minute timer is off — run <b>setupPush</b> once in Apps Script (follow-up / bill alerts need it).';
      h += '</div>' + (d.ready ? '' : (d.canQuiet ? '<label class="pu-btn r" style="display:inline-block">Upload Firebase key (.json)<input type="file" accept=".json,application/json" id="puKey" style="display:none"></label>' : '<span class="pu-mut">Ask the MIS team (Hethvee) to upload it.</span>')) + '</div>';
    }
    h += '<div class="pu-box"><div class="pu-row"><b>This device:</b> ' + thisPhone() + '</div></div>';
    h += '<div class="pu-tabs">' + [['phones', 'Phones'], ['noton', 'Not on yet'], ['events', 'Events'], ['log', 'Log'], ['setup', 'Setup']].map(function(t){ return '<span class="pu-tab' + (A.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</span>'; }).join('') +
         '<span style="flex:1"></span><select id="puBr" style="padding:6px;border-radius:8px;border:1px solid #e5e7eb"><option value="">All branches</option>' + Object.keys(brs).sort().map(function(b){ return '<option' + (A.br === b ? ' selected' : '') + '>' + E(b) + '</option>'; }).join('') + '</select></div>';
    h += '<div class="pu-box">';
    if(A.tab === 'phones'){
      h += ph.length ? '<table class="pu-t"><thead><tr><th>Staff</th><th>Branch</th><th>Phone</th><th>Last alert</th><th></th></tr></thead><tbody>' + ph.map(function(x){
        var ok = /^delivered/.test(x.lastResult);
        return '<tr><td><b>' + E(x.name) + '</b><div class="pu-mut">' + E(x.role) + '</div></td><td>' + E(x.branch) + '</td><td>' + E(x.platform) + '<div class="pu-mut">on since ' + E(x.updated) + '</div></td>' +
               '<td class="' + (x.lastResult ? (ok ? 'pu-ok' : 'pu-bad') : 'pu-mut') + '">' + (x.lastResult ? E((ok ? 'Delivered ' : '') + (ok ? x.lastSent : x.lastResult)) : '—') + '</td>' +
               '<td><button class="pu-btn" data-test="' + E(x.empId) + '">Send test</button></td></tr>';
      }).join('') + '</tbody></table>' : '<div class="pu-mut">No phone has turned on notifications yet. Staff see a "Turn on" card on their Dashboard.</div>';
    } else if(A.tab === 'noton'){
      h += no.length ? '<div class="pu-mut" style="margin-bottom:6px">These staff have not tapped Turn on yet (or turned it off). Ask them to open the MIS on their phone ▸ Dashboard ▸ Turn on.</div><table class="pu-t"><thead><tr><th>Staff</th><th>Role</th><th>Branch</th></tr></thead><tbody>' +
        no.map(function(x){ return '<tr><td>' + E(x.name) + '</td><td>' + E(x.role) + '</td><td>' + E(x.branch) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="pu-ok">Everyone has notifications on 🎉</div>';
    } else if(A.tab === 'events'){
      var c = d.cfg || {ev:{}, quiet:{}};
      h += '<div class="pu-mut" style="margin-bottom:8px">Which alerts go out. Changes apply at once.</div>' + EV.map(function(e){
        var dis = e[0] === 'checkin';
        return '<label class="pu-ev"><input type="checkbox" data-ev="' + e[0] + '"' + (c.ev[e[0]] ? ' checked' : '') + (dis ? ' disabled' : '') + '><div><b>' + e[1] + '</b><div class="pu-mut">' + e[2] + '</div></div></label>';
      }).join('');
      h += '<div class="pu-ev" style="display:block"><div class="pu-row"><label><input type="checkbox" id="puQon"' + (c.quiet.on ? ' checked' : '') + (d.canQuiet ? '' : ' disabled') + '> <b>Quiet hours</b></label>' +
           ' from <input type="time" id="puQf" value="' + E(c.quiet.from) + '"' + (d.canQuiet ? '' : ' disabled') + '> to <input type="time" id="puQt" value="' + E(c.quiet.to) + '"' + (d.canQuiet ? '' : ' disabled') + '></div>' +
           '<div class="pu-mut" style="margin-top:4px">' + (c.quiet.on ? 'No alerts between these times.' : 'Off — alerts come any time, day or night.') + (d.canQuiet ? '' : ' Only the MIS role can change quiet hours.') + '</div></div>';
      h += '<button class="pu-btn r" id="puSave">Save events</button>';
    } else if(A.tab === 'log'){
      var lg = (d.recent || []).filter(function(x){ return !A.br || (d.phones || []).concat(d.notOn || []).some(function(p){ return p.empId === x.empId && p.branch === A.br; }); });
      h += lg.length ? '<table class="pu-t"><thead><tr><th>Time</th><th>To</th><th>Alert</th><th>Result</th></tr></thead><tbody>' + lg.map(function(x){
        return '<tr><td>' + E(x.at) + '</td><td>' + E(x.name || x.empId) + '</td><td>' + E(x.title) + '</td><td class="' + (/^delivered/.test(x.result) ? 'pu-ok' : 'pu-mut') + '">' + E(x.result) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="pu-mut">Nothing sent yet.</div>';
    } else {
      h += '<div><b>Firebase key:</b> ' + (d.ready ? '<span class="pu-ok">✓ uploaded</span>' : '<span class="pu-bad">missing</span>') + '</div>' +
           '<div style="margin-top:4px"><b>5-minute timer:</b> ' + (d.timer ? '<span class="pu-ok">✓ on</span>' : '<span class="pu-bad">off — run setupPush in Apps Script</span>') + '</div>' +
           '<div style="margin-top:4px"><b>Server build:</b> ' + E(d.build) + '</div>' +
           (d.canQuiet ? '<div style="margin-top:10px"><label class="pu-btn">' + (d.ready ? 'Replace' : 'Upload') + ' Firebase key (.json)<input type="file" accept=".json,application/json" id="puKey" style="display:none"></label>' +
           '<div class="pu-mut" style="margin-top:4px">The file from Firebase ▸ Project settings ▸ Service accounts ▸ Generate new private key. It is saved only on the MIS server.</div></div>' : '');
    }
    h += '</div></div>';
    p.innerHTML = h;
    [].forEach.call(p.querySelectorAll('[data-tab]'), function(t){ t.onclick = function(){ A.tab = t.getAttribute('data-tab'); paintAdmin(); }; });
    var br = $id('puBr'); if(br) br.onchange = function(){ A.br = this.value; paintAdmin(); };
    var on = p.querySelector('[data-pu="on"]'); if(on) on.onclick = function(){ turnOn(on); };
    var tm = p.querySelector('[data-pu="testme"]'); if(tm) tm.onclick = function(){ tm.disabled = true; post('testme').then(function(r){ tm.disabled = false; say(r && r.ok && r.sent ? '✓ Test sent — check your notifications' : 'Not sent: ' + ((r && (r.error || (r.errors || [])[0])) || 'no phone'), !(r && r.ok && r.sent)); }); };
    [].forEach.call(p.querySelectorAll('[data-test]'), function(b){ b.onclick = function(){
      b.disabled = true; b.textContent = 'Sending…';
      post('test', {empId:b.getAttribute('data-test')}).then(function(r){
        b.disabled = false; b.textContent = 'Send test';
        if(r && r.ok && r.sent) say('✓ Test delivered to ' + r.sent + ' phone' + (r.sent > 1 ? 's' : ''));
        else say('Not sent: ' + ((r && (r.error || (r.errors || [])[0])) || 'no phone'), true);
        loadAdmin();
      });
    }; });
    var sv = $id('puSave'); if(sv) sv.onclick = function(){
      var ev = {}; [].forEach.call(p.querySelectorAll('[data-ev]'), function(x){ ev[x.getAttribute('data-ev')] = x.checked ? 1 : 0; });
      var cfg = {ev:ev}; if(d.canQuiet) cfg.quiet = {on:$id('puQon').checked ? 1 : 0, from:$id('puQf').value, to:$id('puQt').value};
      d.cfg = {ev:ev, quiet:cfg.quiet || d.cfg.quiet}; paintAdmin(); say('✓ Saved');
      post('settings', {cfg:cfg}).then(function(r){ if(!r || !r.ok){ say((r && r.error) || 'Not saved', true); loadAdmin(); } else { d.cfg = r.cfg; paintAdmin(); } });
    };
    var kf = $id('puKey'); if(kf) kf.onchange = function(){
      var f = kf.files && kf.files[0]; if(!f) return;
      var rd = new FileReader();
      rd.onload = function(){ say('Checking the key…'); post('setkey', {json:String(rd.result || '')}).then(function(r){ if(r && r.ok){ say('✓ Firebase key saved — notifications can be sent'); loadAdmin(); } else say((r && r.error) || 'Not saved', true); }); };
      rd.readAsText(f);
    };
  }
  function loadAdmin(){
    post('admin').then(function(r){ A.admin = r && r.ok ? r : {error:(r && r.error) || 'Could not load'}; paintAdmin(); });
  }
  function loadState(){
    if(A.busy) return; A.busy = true; A.lastTok = tok();
    post('state').then(function(r){
      A.busy = false;
      if(!r || !r.ok){ if(r && /Unknown action/i.test(r.error || '')) A.state = {phones:0, admin:false, missing:true}; return; }
      A.state = r;
      if(!r.phones){ try{ localStorage.removeItem(myKey()); }catch(e){} }
      addNav(); paintCard(); refresh();
    });
  }

  /* ---------------------------------------------------------------- go('pushadmin') + tap on a notification */
  function hookGo(){
    if(typeof window.go !== 'function' || window.go.__push) return;
    var g0 = window.go;
    window.go = function(page){
      var r = g0.apply(this, arguments);
      var p = pageEl(); if(p) p.classList.toggle('hidden', page !== 'pushadmin');
      if(page === 'pushadmin'){
        [].forEach.call(document.querySelectorAll('.nav-item'), function(n){ n.classList.toggle('active', n.getAttribute('data-page') === 'pushadmin'); });
        var t = document.querySelector('.topbar h1, #pageTitle, .page-title'); if(t && t.id === 'pageTitle') t.textContent = 'Notifications';
        A.admin = A.admin || null; paintAdmin(); loadAdmin();
      }
      return r;
    };
    window.go.__push = 1;
  }
  function navTo(page){
    if(!page || typeof window.go !== 'function' || !me()) return false;
    try{ window.go(page); }catch(e){ try{ window.go('dashboard'); }catch(x){} }
    return true;
  }
  if('serviceWorker' in navigator){
    navigator.serviceWorker.addEventListener('message', function(e){
      var d = e.data || {};
      if(d.type === 'PUSH_NAV') navTo(d.page);
      if(d.type === 'PUSH_IN'){ try{ if(d.page === 'tasks' && window.__tkAll) window.__tkAll(); if(d.page === 'payslip' && window.__pslLoad) window.__pslLoad(true); }catch(x){} }
    });
  }
  var pendingNav = (location.hash.match(/push=([a-z0-9]+)/) || [])[1] || '';

  function tick(){
    if(!me()){ return; }
    hookGo(); pageEl();
    if(tok() !== A.lastTok){ A.state = null; A.admin = null; loadState(); }
    if(A.state){ addNav(); paintCard(); }
    if(pendingNav && navTo(pendingNav)){ pendingNav = ''; try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} }
  }
  function init(){ tick(); setInterval(tick, 1500); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__pushTurnOn = turnOn;
})();
