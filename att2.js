/* ==== att2.js ============================================================== */
/* =============================================================================================
   NAKODA MIS — NEW ATTENDANCE (att2-v1.7, 15 Dec 2026). Backend: 61_Attendance.gs (router 'att2').
   One page "Attendance" (page id att2) + a Dashboard card (#att2Dash).
     • everyone: today card (hours ring, status, place, Check in / Check out) + month calendar —
       tap a date → a row opens under that week with punch-in / punch-out time + place + map.
     • approvers / viewers: own card first (calendar folded), then EVERYONE's attendance in one list
       (pending first) with Approve + status dropdown; Register (month grid, Excel, Monthly PDF);
       Reports; ⚙ Settings (branch location + radius, rules) for MIS / Ops Manager / Director.
   The old attendance screen stays hidden (navtrim OFF 'attendance'); old links open this page.
   ============================================================================================= */
(function(){
  var A = {boot:null, at:0, busy:false, tab:'me', ym:'', sel:'', showCal:false, list:null, lf:'', lt:'', q:'', br:'', reg:null, regYm:'', regBr:'',
           open:'', punching:false, ask:null, lastTok:'', seq:0, months:{}, regC:{}, pos:null, posAt:0, phase:''};
  function $id(i){ return document.getElementById(i); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function say(m, bad){ if(typeof window.toast === 'function') window.toast(m, bad); }
  function signedIn(){ return !!(window.S && S.user && tok()); }
  /* v527: every call has a 25 s limit; a reply that is not JSON (Google error page, cold start) is NOT "no internet" */
  function post(op, data){
    var b = {action:'att2', op:op, token:tok(), data:data || {}}, ctl = window.AbortController ? new AbortController() : null;
    var t = ctl ? setTimeout(function(){ try{ ctl.abort(); }catch(e){} }, 25000) : 0;
    return fetch((window.NAKODA_CONFIG || {}).API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow', signal:ctl ? ctl.signal : undefined})
      .then(function(r){ return r.text(); })
      .then(function(tx){ clearTimeout(t); try{ return JSON.parse(tx); }catch(e){ return {ok:false, net:true, error:'Server did not answer properly'}; } })
      .catch(function(e){ clearTimeout(t); return {ok:false, net:true, error:navigator.onLine ? 'Server not reached' : 'No internet'}; });
  }
  function pad(n){ return ('0' + n).slice(-2); }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hm(d){ return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function today(){ return ymd(new Date()); }
  function mins(t){ var m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1] * 60 + +m[2]) : null; }
  function addMonth(ym, n){ var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1, 12); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  function nice(s){ var p = String(s).split('-'); if(p.length < 3) return s; var d = new Date(+p[0], +p[1] - 1, +p[2], 12); return DOW[d.getDay()] + ' ' + (+p[2]) + ' ' + MON[+p[1] - 1]; }
  function monthName(ym){ var p = ym.split('-'); return ['January','February','March','April','May','June','July','August','September','October','November','December'][+p[1] - 1] + ' ' + p[0]; }
  function initials(n){ return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function(w){ return w[0]; }).join('').toUpperCase(); }
  function mapUrl(lat, lng){ return 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng); }
  function stLabel(s){ return {present:'Full day', half:'Half day', leave:'Leave', absent:'Absent'}[s] || (s || '—'); }
  function stCls(s){ return {present:'g', half:'o', leave:'b', absent:'r'}[s] || 'gr'; }
  function isMobile(){ return window.innerWidth < 760; }

  /* ---------- styles ---------- */
  function css(){
    if($id('att2Css')) return;
    var s = document.createElement('style'); s.id = 'att2Css';
    s.textContent =
      '.a2{max-width:1180px;margin:0 auto;font-size:14px;color:#1d2230}.a2 *{box-sizing:border-box}' +
      '.a2-h{display:flex;align-items:center;gap:12px;margin:4px 0 14px}.a2-ic{width:44px;height:44px;border-radius:13px;background:#22a447;display:flex;align-items:center;justify-content:center;font-size:23px;color:#fff}.a2-h b{font-size:22px}' +
      '.a2-tabs{display:flex;gap:4px;background:#fff;border:1px solid #e9ebf0;border-radius:14px;padding:4px;margin-bottom:14px;width:max-content;max-width:100%;overflow:auto}' +
      '.a2-tabs button{border:0;background:none;padding:9px 15px;border-radius:10px;font-size:14px;font-weight:700;color:#5f677a;cursor:pointer;white-space:nowrap}.a2-tabs button.on{background:#d3121f;color:#fff}' +
      '.a2-bd{background:#d3121f;color:#fff;border-radius:9px;padding:0 6px;font-size:11px;margin-left:4px}.a2-tabs button.on .a2-bd{background:#fff;color:#d3121f}' +
      '.a2-card{background:#fff;border-radius:18px;border:1px solid #e9ebf0;box-shadow:0 2px 10px rgba(20,30,60,.04);padding:18px 20px;margin-bottom:14px}' +
      '.a2-row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}.a2-mut{color:#6b7385;font-size:13px}' +
      '.a2-pill{display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700;margin:2px 4px 2px 0}' +
      '.a2-g{background:#e5f6ea;color:#1b8a3c}.a2-o{background:#fff2dd;color:#b06100}.a2-r{background:#fde8e8;color:#c0161f}.a2-b{background:#e6efff;color:#1d5fd0}.a2-gr{background:#f0f1f4;color:#555}.a2-w{background:#efe9ff;color:#6a3fd1}' +
      '.a2-ring{width:104px;height:104px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}' +
      '.a2-ring>div{width:80px;height:80px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:19px}.a2-ring small{font-size:10px;color:#888;font-weight:600}' +
      '.a2-big{display:block;width:100%;border:0;border-radius:14px;padding:15px;font-size:17px;font-weight:800;color:#fff;background:#d3121f;cursor:pointer;margin-top:14px}.a2-big.in{background:#1f9d45}.a2-big[disabled]{opacity:.55;cursor:default}' +
      '.a2-note{font-size:12.5px;color:#6b7385;margin-top:10px}' +
      '.a2-ask{border:1.5px solid #f0c27a;background:#fffaf0;border-radius:14px;padding:12px;margin-top:12px}' +
      '.a2-btn{border:1px solid #dcdfe6;background:#fff;border-radius:10px;padding:8px 13px;font-size:13px;font-weight:700;cursor:pointer;color:#1d2230}.a2-btn.ok{background:#1f9d45;border-color:#1f9d45;color:#fff}.a2-btn.red{background:#d3121f;border-color:#d3121f;color:#fff}' +
      '.a2-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center}.a2-cal .h{font-size:11px;color:#8a91a2;font-weight:700}' +
      '.a2-d{padding:10px 0;border-radius:10px;background:#f4f5f8;font-weight:700;font-size:13px;cursor:pointer;color:#4a5160}.a2-d.e{background:none;cursor:default}' +
      '.a2-d.P{background:#dff3e5;color:#1b8a3c}.a2-d.H{background:#ffecc9;color:#a35a00}.a2-d.L{background:#dde9ff;color:#1d5fd0}.a2-d.A{background:#fbdada;color:#b3151d}.a2-d.S{background:#eef0f3;color:#b0b4bd}.a2-d.Q{background:#fff;border:2px dashed #e39b2d;color:#a35a00}' +
      '.a2-d.T{outline:2px solid #d3121f}.a2-d.SEL{outline:2.5px solid #1d2230}' +
      '.a2-day{grid-column:1/-1;text-align:left;border:1.5px solid #f0d199;background:#fffbf3;border-radius:14px;padding:12px 14px;margin:2px 0}' +
      '.a2-pins{display:flex;gap:10px;margin-top:8px;flex-wrap:wrap}.a2-pin{flex:1;min-width:170px;background:#fff;border:1px solid #eceef2;border-radius:12px;padding:10px}' +
      '.a2-pt{font-size:10.5px;font-weight:800;letter-spacing:.4px}.a2-pin.i .a2-pt{color:#1b8a3c}.a2-pin.o .a2-pt{color:#d3121f}.a2-tm{font-size:22px;font-weight:800}.a2-ad{font-size:12px;color:#444;margin-top:3px}.a2-lk{font-size:12px;color:#1d5fd0;font-weight:700;margin-top:5px;display:inline-block}' +
      '.a2-calrow{display:flex;gap:14px;align-items:flex-start}.a2-side{width:230px;flex:none}.a2-sg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.a2-sg div{background:#f7f8fa;border-radius:12px;padding:10px 0;text-align:center;font-size:12px;color:#6b7385}.a2-sg b{display:block;font-size:24px}' +
      '.a2-stats{display:flex;gap:6px;margin-top:10px}.a2-stats div{flex:1;background:#f7f8fa;border-radius:10px;padding:7px 0;text-align:center;font-size:11px;color:#6b7385}.a2-stats b{display:block;font-size:19px}' +
      '.a2-fil{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.a2-fil input,.a2-fil select{border:1px solid #dcdfe6;border-radius:10px;padding:8px 10px;font-size:13px;background:#fff}' +
      '.a2-li{border:1px solid #eceef2;border-radius:16px;padding:12px 14px;margin-bottom:8px;background:#fff;display:flex;gap:12px;align-items:flex-start}.a2-li.pend{border-color:#f0c27a}' +
      '.a2-av{width:42px;height:42px;border-radius:50%;background:#fde8e8;color:#d3121f;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none;font-size:14px}' +
      '.a2-addr{color:#d3121f;font-size:12.5px;margin:3px 0;word-break:break-word}.a2-act{display:flex;flex-direction:column;gap:6px;align-items:flex-end;min-width:150px}' +
      '.a2-act select{border:1px solid #dcdfe6;border-radius:10px;padding:8px;font-size:13px;background:#fff;min-width:130px}.a2-okd{color:#1b8a3c;font-weight:800}.a2-by{font-size:11.5px;color:#6b7385;text-align:right;margin-top:-4px}.a2-lock{font-size:12px;color:#5b6275;background:#f1f2f5;border-radius:8px;padding:6px 9px;font-weight:600;white-space:nowrap}' +
      '.a2-ex{background:#fffbf3;border-radius:12px;padding:10px;margin-top:8px;font-size:12.5px}' +
      '.a2-grid{overflow:auto}.a2-grid table{border-collapse:collapse;font-size:11.5px;min-width:100%}.a2-grid th{color:#7a8294;font-size:10.5px;padding:5px 2px;position:sticky;top:0;background:#fff}' +
      '.a2-grid td{text-align:center;padding:3px 1px;font-weight:700;border-bottom:1px solid #f3f3f5}.a2-grid td.n{text-align:left;white-space:nowrap;padding-right:8px;font-weight:600}' +
      '.a2-grid td.P{background:#dff3e5;color:#1b8a3c}.a2-grid td.H{background:#ffecc9;color:#a35a00}.a2-grid td.L{background:#dde9ff;color:#1d5fd0}.a2-grid td.A{background:#fbdada;color:#b3151d}.a2-grid td.S{background:#f4f5f8;color:#bbb}' +
      '.a2-tbl{border-collapse:collapse;width:100%;font-size:13px}.a2-tbl th{text-align:left;font-size:11px;color:#7a8294;padding:7px;border-bottom:1px solid #eee}.a2-tbl td{padding:9px 7px;border-bottom:1px solid #f3f3f5}' +
      '.a2-chip{border:0;cursor:pointer;font:inherit;font-size:13px;padding:5px 12px;transition:transform .15s ease,box-shadow .15s ease}.a2-chip:hover{transform:translateY(-2px);box-shadow:0 4px 10px rgba(20,30,60,.12)}.a2-chip.on{transform:translateY(-3px);box-shadow:0 6px 14px rgba(20,30,60,.18);outline:2px solid currentColor;outline-offset:1px}.a2-chip:active{transform:translateY(-1px)}' +
      '.a2-cfnote{font-size:12px;color:#7a8294;margin:-2px 2px 8px}.a2-cfnote a{color:#c0161f;cursor:pointer;font-weight:700}' +
      '.a2-sec{font-size:12px;font-weight:800;color:#7a8294;letter-spacing:.5px;margin:14px 2px 8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      /* dashboard card */
      '#att2Dash{background:#fff;border-radius:22px;border:1.5px solid #bfe7cb;box-shadow:0 2px 10px rgba(20,30,60,.05);padding:16px 20px;margin:0 0 16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}' +
      '#att2Dash .t{font-size:20px;font-weight:800}#att2Dash .dots{display:flex;gap:5px;margin-top:6px}#att2Dash .dots span{width:24px;height:24px;border-radius:7px;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
      '#att2Dash .dP{background:#dff3e5;color:#1b8a3c}#att2Dash .dH{background:#ffecc9;color:#a35a00}#att2Dash .dL{background:#dde9ff;color:#1d5fd0}#att2Dash .dA{background:#fbdada;color:#b3151d}#att2Dash .dN{background:#f4f5f8;color:#aaa}' +
      '#att2Dash .go{background:#d3121f;color:#fff;border:0;border-radius:14px;padding:15px 26px;font-size:17px;font-weight:800;cursor:pointer}#att2Dash .go.in{background:#1f9d45}#att2Dash .go[disabled]{opacity:.55}' +
      '@media(max-width:900px){.a2-calrow{flex-direction:column}.a2-side{width:100%}.a2-sg{grid-template-columns:repeat(4,1fr)}}' +
      '@media(max-width:760px){#page-att2{padding-bottom:calc(130px + env(safe-area-inset-bottom,0px))!important}.a2-fil{display:grid!important;grid-template-columns:auto 1fr auto 1fr;gap:8px;align-items:center}.a2-fil #a2Q{grid-column:1/-1;min-width:0!important}.a2-fil input[type=date]{min-width:0;width:100%}.a2-fil #a2Show,.a2-fil #a2Pdf{grid-column:span 2}.a2-li .a2-act{padding-top:8px;border-top:1px dashed #eceef2;margin-top:2px}.a2-act select{min-width:0}.a2-li{flex-wrap:wrap}.a2-sec>span:first-child{flex-basis:100%}.a2-chip{padding:6px 14px}.a2-act{flex-direction:row;width:100%;min-width:0;align-items:center}.a2-act>*{flex:1}.a2-tabs{width:100%}.a2-tabs button{flex:1;padding:8px 6px;font-size:12.5px}#att2Dash .go{width:100%}.a2-card{padding:14px}}';
    s.textContent += '.a2-spin{width:9px;height:9px;border-radius:50%;background:#1d5fd0;margin-left:8px;transition:opacity .3s;animation:a2p 1s infinite alternate}@keyframes a2p{from{transform:scale(.6)}to{transform:scale(1)}}';
    document.head.appendChild(s);
  }

  /* ---------- data ---------- */
  /* FAST: last data is kept on the phone → the page paints at once, fresh data comes in quietly. */
  function ckey(){ return 'att2_c_' + ((window.S && S.user && S.user.EmpID) || ''); }
  function saveCache(){
    try{ var L = A.list && A.list.rows && listDefault() ? A.list : null;
         localStorage.setItem(ckey(), JSON.stringify({boot:A.boot, list:L, at:A.at})); }catch(e){}
  }
  function restore(){
    try{
      var c = JSON.parse(localStorage.getItem(ckey()) || 'null'); if(!c || !c.boot) return;
      var b = c.boot;
      if(b.today !== today()){ b.today = today(); b.todayRow = null; b.ym = today().slice(0, 7); c.list = null; }   /* new day: no old punch shown */
      A.boot = b; A.at = 1; A.ym = b.ym; applyPending(); A.months[b.ym] = {month:b.month, leaves:b.leaves, holidays:b.holidays};
      if(c.list){ A.list = c.list; A.lf = b.today; }
    }catch(e){}
  }
  function listDefault(){ return !A.lt && !A.br && (!A.lf || (A.boot && A.lf === A.boot.today)); }
  function load(force){
    if(!signedIn()) return Promise.resolve();
    if(!force && A.boot && Date.now() - A.at < 120000) return Promise.resolve();
    if(A.busy && !force) return A.busy;
    var seq = ++A.seq, ym = A.ym || '', wl = (!A.boot || isMgr()) && listDefault();
    A.spin = true; spinDot();
    var pr = post('boot', {ym:ym, withList:wl}).then(function(r){
      if(seq !== A.seq) return;                                      /* a newer request is on the way */
      A.busy = null; A.spin = false; spinDot();
      if(!r || !r.ok){ if(!A.boot) A.err = (r && r.error) || 'Could not load attendance.'; paintAll(); return; }
      A.err = ''; var lst = r.list; delete r.list;
      A.boot = r; A.at = Date.now(); if(!A.ym) A.ym = r.ym; applyPending();
      A.months[r.ym] = {month:r.month, leaves:r.leaves, holidays:r.holidays};
      if(lst && lst.ok && listDefault()){ A.list = lst; A.lf = r.today; }
      saveCache(); paintAll(); later(prefetch);
    });
    A.busy = pr; return pr;
  }
  function later(fn){ (window.requestIdleCallback || function(f){ return setTimeout(f, 400); })(fn); }
  /* background: last month + this month's register (managers) so those taps are instant too */
  function prefetch(){
    if(!A.boot || A.pre) return; A.pre = 1;
    var pm = addMonth(A.boot.today.slice(0, 7), -1);
    if(!A.months[pm]) post('myMonth', {ym:pm}).then(function(r){ if(r && r.ok) A.months[pm] = {month:r.month, leaves:r.leaves, holidays:r.holidays}; });
    if(isMgr() && P().seeAll){ var ym = A.boot.today.slice(0, 7); post('register', {ym:ym, branch:''}).then(function(r){ if(r && r.ok){ A.regC[ym + '|'] = r; if(!A.reg || A.reg.loading){ if((A.regYm || ym) === ym && !A.regBr){ A.reg = r; if(A.tab === 'reg') paintAll(); } } } }); }
  }
  function spinDot(){ var d = $id('a2Spin'); if(d) d.style.opacity = A.spin ? '1' : '0'; }
  /* warm GPS (only if permission is already given — never pops a prompt) so Check in is instant */
  /* v533 — GPS KEEPER: while the attendance page / Dashboard card is open the phone's GPS keeps a fresh fix (watchPosition,
     high accuracy = satellites → works with NO internet). The last fix is also kept on the phone (≤ 10 min old is used). */
  var POS_OK = 60000;   /* v536: a punch needs a LIVE fix (≤ 60 s old) — an old saved fix no longer counts, so GPS off = locked */
  function posFresh(){ return A.pos && A.pos.lat && Date.now() - A.posAt < POS_OK; }
  function keepPos(p){ A.pos = {lat:p.coords.latitude, lng:p.coords.longitude, acc:p.coords.accuracy}; A.posAt = Date.now(); A.locErr = '';
    try{ localStorage.setItem('att2_pos', JSON.stringify({p:A.pos, at:A.posAt})); }catch(e){} }
  /* v536: the fix saved on the phone is NOT used for punching any more (it let a punch through with GPS off) */
  function watchGps(){
    if(!navigator.geolocation || A.watchId != null) return;
    try{ A.watchId = navigator.geolocation.watchPosition(function(p){ var had = posFresh(); keepPos(p); if(!had || A.locErr) paintAll(); }, function(e){ if(e && (e.code === 1 || e.code === 2)){ A.pos = null; A.posAt = 0; A.locErr = e.code === 1 ? 'location permission is blocked for this app' : 'GPS / Location is turned off'; paintAll(); } }, {enableHighAccuracy:true, maximumAge:10000, timeout:60000});   /* v536: GPS turned off → locked at once */ }catch(e){}
    clearTimeout(A.watchStop); A.watchStop = setTimeout(function(){ try{ navigator.geolocation.clearWatch(A.watchId); }catch(e){} A.watchId = null; }, 15 * 60000);   /* battery: stop after 15 min, starts again on the next open */
  }
  function warmGps(){
    try{ navigator.permissions.query({name:'geolocation'}).then(function(s){ if(s.state === 'granted') watchGps(); }, function(){}); }catch(e){}
    if(!navigator.geolocation || Date.now() - A.posAt < 45000 || A.warming) return;
    var go = function(){ A.warming = true;
      navigator.geolocation.getCurrentPosition(function(p){ A.warming = false; A.pos = {lat:p.coords.latitude, lng:p.coords.longitude, acc:p.coords.accuracy}; A.posAt = Date.now(); },
        function(){ A.warming = false; }, {enableHighAccuracy:true, timeout:20000, maximumAge:30000}); };
    try{ navigator.permissions.query({name:'geolocation'}).then(function(s){ if(s.state === 'granted') go(); }, function(){}); }catch(e){}
  }
  function P(){ return (A.boot && A.boot.perms) || {}; }
  function isMgr(){ var p = P(); return !!(p.canApprove || p.canOverride || p.seeAll); }

  /* ---------- punch ---------- */
  /* ---------- location: quick first (Wi-Fi / network, ≤ 6 s), never blocks the screen ---------- */
  function getPos(){
    return new Promise(function(res){
      if(!navigator.geolocation) return res({why:'this device has no location'});
      var done = false, t = setTimeout(function(){ if(!done){ done = true; res(A.pos && Date.now() - A.posAt < 600000 ? A.pos : {why:'location timed out'}); } }, 6000);
      navigator.geolocation.getCurrentPosition(function(p){ if(done) return; done = true; clearTimeout(t); res({lat:p.coords.latitude, lng:p.coords.longitude, acc:p.coords.accuracy}); },
        function(e){ if(done) return; done = true; clearTimeout(t); res({why:(e && e.code === 1) ? 'location permission is blocked for this app' : 'location not available'}); },
        {enableHighAccuracy:false, timeout:6000, maximumAge:15000});   /* v536: no old cached fix */
    });
  }
  function fastPos(){
    if(posFresh()) return Promise.resolve(A.pos);
    return getPos().then(function(p){ if(p.lat){ A.pos = p; A.posAt = Date.now(); } return p; });
  }
  function distM(a1, o1, a2, o2){ var R = 6371000, r = Math.PI / 180, dA = (a2 - a1) * r, dO = (o2 - o1) * r;
    var h = Math.sin(dA / 2) * Math.sin(dA / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dO / 2) * Math.sin(dO / 2); return Math.round(2 * R * Math.asin(Math.sqrt(h))); }

  /* ---------- OUTBOX: every punch is kept on this phone FIRST, then sent; retried by itself until the server answers.
     The same tap is never saved twice (punchId), so retries are safe. ---------- */
  function queue(){ try{ return JSON.parse(localStorage.getItem('att2_q_' + (S.user && S.user.EmpID)) || '[]'); }catch(e){ return []; } }
  function setQueue(q){ try{ localStorage.setItem('att2_q_' + (S.user && S.user.EmpID), JSON.stringify(q)); }catch(e){} }
  function retryable(r){ return !r || r.net || /busy|timed? ?out|service|exceeded|try again|unavailable|too many|lock/i.test(String(r.error || '')); }
  var WAIT = [0, 2000, 4000, 8000, 15000, 30000, 60000];
  function flushQueue(){
    if(A.sending) return; var q = queue(); if(!q.length){ A.outState = ''; return; }
    if(!navigator.onLine){ A.outState = 'offline'; paintAll(); return; }
    if(Date.now() < (A.nextTry || 0)) return;
    var item = q[0], d = Object.assign({}, item); delete d._tries; delete d._at;
    if(d.tapDate !== today()){ d.offline = true; d.clientDate = d.tapDate; d.clientTime = d.tapTime; }   /* sent next day → original tap time */
    A.sending = true;
    post('punch', d).then(function(r){
      A.sending = false;
      if(retryable(r)){
        var cur = queue(); if(cur[0] && cur[0].punchId === item.punchId){ cur[0]._tries = (cur[0]._tries || 0) + 1; setQueue(cur); }
        var n = (cur[0] && cur[0]._tries) || 1; A.nextTry = Date.now() + WAIT[Math.min(n, WAIT.length - 1)];
        A.outState = n >= 2 ? 'waiting' : 'sending'; paintAll(); return;
      }
      setQueue(queue().filter(function(x){ return x.punchId !== item.punchId; })); A.nextTry = 0;
      if(r && r.wfhPrompt){ A.ask = {kind:item.kind, dist:r.dist, branch:r.branch, t:{d:item.tapDate, t:item.tapTime}}; A.at = 0; load(true); paintAll(); return; }
      if(!r.ok){ say(r.error || 'Not saved', true); A.at = 0; load(true); return; }
      if(item.kind === 'in') say('✓ Checked in ' + r.checkIn + (r.late ? ' · late — Half day (goes to your manager)' : '') + (r.wfh ? ' · Work from home — goes to your manager' : ''));
      else say('✓ Checked out ' + r.checkOut + (r.half ? ' · ' + r.reason : ''), !!r.half);
      A.outState = queue().length ? 'sending' : ''; A.at = 0; load(true);
      setTimeout(flushQueue, 50);
    });
  }
  /* punches still in the outbox are shown on screen on top of whatever the server sent */
  function applyPending(){
    var b = A.boot; if(!b) return;
    queue().forEach(function(it){
      if(it.tapDate !== b.today && !(it.kind === 'out' && b.openNight)) return;
      if(it.kind === 'in'){ if(!b.todayRow || !b.todayRow.in) b.todayRow = {date:b.today, in:it.tapTime, out:'', status:'present', approval:'', saving:true}; }
      else if(b.openNight && !b.openNight.out) b.openNight = Object.assign({}, b.openNight, {out:it.tapTime, saving:true});
      else if(b.todayRow && b.todayRow.in && !b.todayRow.out) b.todayRow = Object.assign({}, b.todayRow, {out:it.tapTime, saving:true});
    });
  }
  function optimistic(kind, t){
    var b = A.boot; if(!b) return;
    if(kind === 'in') b.todayRow = {date:b.today, in:t, out:'', status:'present', approval:'', saving:true};
    else if(b.openNight) b.openNight = Object.assign({}, b.openNight, {out:t, saving:true});
    else if(b.todayRow) b.todayRow = Object.assign({}, b.todayRow, {out:t, saving:true});
  }
  /* v532 — LOCATION IS NEEDED: no location (GPS off / blocked / no fix) → nothing is saved, red box + Try again.
     A fresh warm fix (≤ 2 min) → punch at once (instant); else find it first (≤ 6 s quick, then ≤ 12 s precise). */
  function needPos(){
    if(posFresh()) return Promise.resolve(A.pos);
    var geo = navigator.geolocation; if(!geo) return Promise.resolve({why:'this device has no location'});
    var off = navigator.onLine === false;
    var hi = function(ms){ return new Promise(function(res){ geo.getCurrentPosition(function(q){ keepPos(q); res(A.pos); },
      function(e){ res({why:(e && e.code === 1) ? 'location permission is blocked for this app' : off ? 'GPS could not find you without internet — go near a window / outside' : 'location not available'}); }, {enableHighAccuracy:true, timeout:ms, maximumAge:15000}); }); };
    watchGps();
    /* no internet → straight to GPS satellites (up to 40 s); internet → quick network fix first, then GPS */
    return (off ? hi(40000) : getPos().then(function(p){ if(p.lat){ A.pos = p; A.posAt = Date.now(); try{ localStorage.setItem('att2_pos', JSON.stringify({p:p, at:A.posAt})); }catch(e){} return p; } return hi(25000); }))
      .then(function(p){ if(!p.lat && posFresh()) return A.pos; return p; });
  }
  /* v534 — the button is LOCKED until the location is found: start looking as soon as the card is on screen */
  function ensureLoc(){
    if(posFresh() || A.locBusy || A.punching) return;
    if(A.locErr && Date.now() - (A.locTry || 0) < 20000) return;                  /* after a fail: try again by itself every 20 s */
    A.locBusy = true; A.locTry = Date.now();
    needPos().then(function(p){ A.locBusy = false; if(!p.lat) A.locErr = p.why || 'location not available'; else A.locErr = ''; paintAll(); });
    try{ if(!A.permW) navigator.permissions.query({name:'geolocation'}).then(function(s){ A.permW = 1; s.onchange = function(){ if(s.state === 'denied'){ A.pos = null; A.posAt = 0; A.locErr = 'location permission is blocked for this app'; paintAll(); } else { A.locErr = ''; A.locTry = 0; ensureLoc(); } }; }, function(){}); }catch(e){}
  }
  function locLabel(kind){ return '🔒 ' + (kind === 'in' ? 'Check in' : 'Check out') + ' — ' + (A.locErr ? 'turn on location' : 'waiting for location'); }
  /* v536: keep the fix LIVE — every 20 s (only while we have one) ask the GPS again; GPS off → locked; fix older than 60 s → locked */
  setInterval(function(){
    if(!A.pos || !A.posAt || A.punching || !navigator.geolocation || document.visibilityState === 'hidden') return;
    var pg = $id('page-att2'), dp = $id('page-dashboard'); if(!((pg && !pg.classList.contains('hidden')) || (dp && !dp.classList.contains('hidden')))) return;   /* only while the card is on screen */
    if(Date.now() - A.posAt > 25000 && !A.refBusy){ A.refBusy = true;
      navigator.geolocation.getCurrentPosition(function(p){ A.refBusy = false; keepPos(p); }, function(e){ A.refBusy = false; if(e && (e.code === 1 || e.code === 2)){ A.pos = null; A.posAt = 0; A.locErr = e.code === 1 ? 'location permission is blocked for this app' : 'GPS / Location is turned off'; paintAll(); } }, {enableHighAccuracy:true, timeout:20000, maximumAge:15000}); }
    if(!posFresh()){ A.pos = null; A.posAt = 0; paintAll(); }
  }, 5000);
  function locRetry(){ A.locErr = ''; A.locBusy = true; A.locTry = Date.now(); paintAll(); needPos().then(function(p){ A.locBusy = false; if(!p.lat) A.locErr = p.why || 'location not available'; paintAll(); }); }
  function punch(kind, wfh){
    if(A.punching) return;
    if(!posFresh()){       /* v532/v533: no fresh location → get it first (GPS works without internet), nothing on screen changes */
      A.punching = true; A.phase = 'loc'; A.locErr = ''; paintAll();
      needPos().then(function(p){ A.punching = false; A.phase = '';
        if(!p.lat){ A.locErr = p.why || 'location not available'; paintAll(); say('No location — attendance not marked. Turn on Location / GPS.', true); return; }
        punch(kind, wfh); });
      return;
    }
    var now = new Date(), pid = (S.user.EmpID || '') + '-' + kind + '-' + now.getTime(), keep = A.boot ? {todayRow:A.boot.todayRow, openNight:A.boot.openNight} : null;
    var askT = A.ask && A.ask.t;                                   /* "Yes, punch" keeps the ORIGINAL tap time */
    A.ask = null; A.punching = true; A.phase = 'save';
    optimistic(kind, askT ? askT.t : hm(now)); paintAll();          /* on screen at once */
    fastPos().then(function(pos){
      var b = A.boot || {}, f = b.fence, me = b.me || {};
      var d = {kind:kind, punchId:pid, tapDate:askT ? askT.d : ymd(now), tapTime:askT ? askT.t : hm(now), lat:pos.lat || '', lng:pos.lng || '', acc:pos.acc || '', geoWhy:pos.why || '', wfh:!!wfh};
      /* office staff outside the branch circle → ask here at once (the server checks again) */
      if(!wfh && me.fenced && f && f.lat && f.lng && pos.lat){
        var dist = distM(f.lat, f.lng, pos.lat, pos.lng);
        if(dist > (f.radius || 150) + Math.min(100, Math.round((pos.acc || 0) / 2))){
          A.punching = false; A.phase = ''; if(keep){ b.todayRow = keep.todayRow; b.openNight = keep.openNight; }
          A.ask = {kind:kind, dist:dist, branch:f.name || 'your branch', t:{d:d.tapDate, t:d.tapTime}}; paintAll(); return;
        }
      }
      var q = queue(); q.push(d); setQueue(q);                       /* safe on the phone */
      A.punching = false; A.phase = ''; A.nextTry = 0; A.outState = 'sending'; paintAll();
      flushQueue();
    });
  }

  /* ---------- today card ---------- */
  function todayState(){
    var b = A.boot || {}, t = b.todayRow, n = b.openNight;
    if(n) return {row:n, kind:'out', night:true};
    if(!t || !t.in) return {row:t, kind:'in'};
    if(!t.out) return {row:t, kind:'out'};
    return {row:t, kind:'done'};
  }
  function ringHtml(row){
    var b = A.boot, sh = b && b.shift, len = sh ? ((mins(sh.e) - mins(sh.s) + 1440) % 1440 || 540) : 540, w = 0;
    if(row && row.in){ var i = mins(row.in), o = row.out ? mins(row.out) : mins(hm(new Date())); w = o - i; if(w < 0) w += 1440; }
    var pct = Math.max(0, Math.min(100, Math.round(w / len * 100)));
    return '<div class="a2-ring" style="background:conic-gradient(#22a447 0 ' + pct + '%,#eef0f4 ' + pct + '% 100%)"><div>' + Math.floor(w / 60) + ':' + pad(w % 60) +
           '<small>of ' + Math.floor(len / 60) + ':' + pad(len % 60) + '</small></div></div>';
  }
  function placeChip(row){
    var b = A.boot, f = b && b.fence;
    if(row && row.saving) return '';
    if(!row || !row.in) return b && b.me && !b.me.fenced ? '<span class="a2-pill a2-g">🛵 Field — punch anywhere</span>' : (f ? '<span class="a2-pill a2-gr">📍 ' + esc(f.name) + ' · ' + f.radius + ' m radius</span>' : '');
    if(row.wfh) return '<span class="a2-pill a2-w">🏠 Outside branch' + (row.distIn != null ? ' · ' + row.distIn + ' m' : '') + '</span>';
    if(row.distIn != null) return '<span class="a2-pill a2-g">📍 ' + esc((f && f.name) || 'Branch') + ' · ' + row.distIn + ' m</span>';
    if(!row.latIn) return '<span class="a2-pill a2-r">⚠ No location</span>';
    return '<span class="a2-pill a2-g">📍 location saved</span>';
  }
  function statusChip(row){
    if(row && row.saving) return A.outState === 'offline' ? '<span class="a2-pill a2-w">📱 Saved on this phone · sends when online</span>' :
                                 A.outState === 'waiting' ? '<span class="a2-pill a2-w">📱 Saved on this phone · sending…</span>' : '<span class="a2-pill a2-gr">⏳ saving…</span>';
    if(!row || !row.in) return '<span class="a2-pill a2-gr">Not checked in</span>';
    var s = stLabel(row.status) + (row.approval === 'pending' ? ' · waiting for approval' : (row.late ? ' · late' : (row.status === 'present' ? ' · on time' : '')));
    return '<span class="a2-pill a2-' + stCls(row.status) + '">' + esc(s) + '</span>';
  }
  function todayCard(compact){
    var b = A.boot; if(!b) return '<div class="a2-card">' + (A.err ? esc(A.err) : 'Loading attendance…') + '</div>';
    var st = todayState(), row = st.row, sh = b.shift;
    var btn = st.kind === 'done' ? '<button class="a2-big" disabled>✓ Done for today · ' + esc(row.in) + ' – ' + esc(row.out) + '</button>'
            : (!posFresh() && !A.punching) ? '<button class="a2-big" disabled style="background:#e5e7eb;color:#6b7280;border-color:#e5e7eb;cursor:not-allowed">' + locLabel(st.kind) + '</button>'   /* v534: locked */
            : '<button class="a2-big' + (st.kind === 'in' ? ' in' : '') + '" id="a2Punch" data-k="' + st.kind + '"' + (A.punching ? ' disabled' : '') + '>' +
              (A.punching ? (A.phase === 'save' ? 'Saving…' : (navigator.onLine === false ? '📡 Getting GPS location (no internet — up to 40 s)…' : 'Getting your location…')) : (st.kind === 'in' ? '⊕ Check in' : '⊖ Check out')) + '</button>';
    var lc = A.locErr ? '<div class="a2-ask" style="background:#fde8e8;border-color:#f5b5b5;color:#b3261e"><b>📍 Location is OFF — attendance can\'t be marked.</b><div style="margin:4px 0 8px;font-size:13px">Turn on Location / GPS and allow it for Nakoda MIS (' + esc(A.locErr) + ').</div><button class="a2-big" id="a2Loc" style="background:#fff;color:#1f2330;border:1px solid #e5e7eb">' + (A.locBusy ? 'Finding your location…' : '↻ Try location again') + '</button></div>'
           : (st.kind !== 'done' && !posFresh() ? '<div class="a2-ask" style="background:#fff1d6;border-color:#f5d48a;color:#8a4b00;font-weight:700">📡 Finding your location…' + (navigator.onLine === false ? ' (no internet — phone GPS, up to 40 s)' : '') + '</div>'
           : st.kind !== 'done' && posFresh() ? '<div class="a2-mut" style="margin-top:6px;color:#1a7f37;font-weight:700">📍 Location ready · ±' + Math.round(A.pos.acc || 0) + ' m</div>' : '');   /* v532 */
    btn = (st.kind !== 'done' && !posFresh() ? lc + btn : btn + lc);   /* v534: the message sits above a locked button */
    if(st.kind !== 'done') setTimeout(ensureLoc, 0);
    var q = queue().length;
    var ask = A.ask ? '<div class="a2-ask"><b>You are ' + esc(A.ask.dist) + ' m from ' + esc(A.ask.branch) + '</b><div class="a2-mut" style="margin:4px 0 8px">Are you working from home / on field work? It goes to your manager for approval.</div>' +
              '<button class="a2-btn ok" id="a2Wfh">Yes, punch</button> <button class="a2-btn" id="a2WfhNo">Cancel</button></div>' : '';
    var pc = !('ontouchstart' in window) && !/Android|iPhone|iPad/i.test(navigator.userAgent) ? '<div class="a2-note" style="color:#c0161f">💻 A computer has no GPS — punch from your phone, or the day goes to your manager.</div>' : '';
    return '<div class="a2-card"' + (compact ? '' : ' style="flex:1;min-width:300px"') + '><div class="a2-row" style="align-items:center">' + ringHtml(row) +
      '<div style="flex:1;min-width:180px"><div style="font-weight:800;font-size:17px">' + (st.night ? 'Night shift · ' + esc(nice(row.date)) : 'Today · ' + esc(nice(b.today))) + '</div>' +
      '<div style="margin:6px 0">' + statusChip(row) + placeChip(row) + '</div>' +
      '<div class="a2-mut">' + (row && row.in ? 'In <b style="color:#1d2230">' + esc(row.in) + '</b>' + (row.out ? ' · Out <b style="color:#1d2230">' + esc(row.out) + '</b>' : '') + ' · ' : '') + (sh ? 'Shift ' + esc(sh.label) : 'No shift set in your profile') + '</div>' +
      (sh && st.kind !== 'done' ? '<div class="a2-mut">' + (st.kind === 'in' ? 'Late after <b>' + esc(sh.lateAfter) + '</b>' : 'Full day if you leave after <b style="color:#1b8a3c">' + esc(sh.fullAfter) + '</b>') + '</div>' : '') +
      '</div></div>' + btn + ask + (q ? '<div class="a2-note">📶 ' + q + ' punch saved on this phone — will be sent when online.</div>' : '') + pc +
      (compact ? '' : '<div class="a2-note">⏰ Late after shift start +' + esc(b.settings.lateGraceMin) + ' min = Half day · 🚪 Forgetting to check out = Half day · 🏠 Outside ' + esc((b.fence && b.fence.radius) || b.settings.radius) + ' m asks “Work from home?”</div>') + '</div>';
  }

  /* ---------- my month calendar ---------- */
  function dayMap(){
    var m = {}, b = A.boot || {};
    (b.month || []).forEach(function(r){ m[r.date] = r; });
    (b.leaves || []).forEach(function(l){ if(!m[l.date]) m[l.date] = {date:l.date, status:'leave', leave:l.type}; });
    return m;
  }
  function cellCls(r, d){
    if(!r){ var dw = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 12).getDay(); var h = (A.boot.holidays || []).some(function(x){ return x.date === d; });
      if(h || dw === 0) return 'S'; return (d < A.boot.today) ? 'A0' : ''; }
    if(r.approval === 'pending') return 'Q';
    return {present:'P', half:'H', leave:'L', absent:'A'}[r.status] || '';
  }
  function dayDetail(d, r){
    var hol = (A.boot.holidays || []).filter(function(x){ return x.date === d; })[0];
    if(!r) return '<div class="a2-day"><b>' + esc(nice(d)) + '</b> <span class="a2-pill a2-gr">' + (hol ? esc(hol.name) : (d > A.boot.today ? 'Coming day' : 'No punch')) + '</span><span style="float:right;cursor:pointer;font-weight:800;color:#999" data-a2x="1">✕</span></div>';
    if(r.status === 'leave' && !r.in) return '<div class="a2-day"><b>' + esc(nice(d)) + '</b> <span class="a2-pill a2-b">Leave' + (r.leave && r.leave !== 'full' ? ' · ' + esc(r.leave) : '') + '</span><span style="float:right;cursor:pointer;font-weight:800;color:#999" data-a2x="1">✕</span></div>';
    function pin(cls, label, t, lat, lng, dist, addr){
      return '<div class="a2-pin ' + cls + '"><div class="a2-pt">⬤ ' + label + '</div><div class="a2-tm">' + esc(t || '—') + '</div>' +
        (lat ? '<div class="a2-ad">📍 ' + placeTxt(addr, lat, dist) + '</div>' +   /* v538 */ '<a class="a2-lk" target="_blank" href="' + mapUrl(lat, lng) + '">Open map ↗</a>'
             : (t ? '<div class="a2-mut">⚠ no location</div>' : '')) + '</div>';
    }
    var who = r.approvedBy === 'SYSTEM' ? 'System (rule)' : (r.approvedBy === r.empId ? 'automatic' : (r.approvedBy || '—'));
    return '<div class="a2-day"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b>' + esc(nice(d)) + '</b><span class="a2-pill a2-' + stCls(r.status) + '">' + esc(stLabel(r.status)) + '</span>' +
      (r.approval === 'pending' ? '<span class="a2-pill a2-o">waiting for approval</span>' : '') + (r.wfh ? '<span class="a2-pill a2-w">Work from home</span>' : '') +
      '<span style="margin-left:auto;cursor:pointer;font-weight:800;color:#999" data-a2x="1">✕</span></div>' +
      (r.notes ? '<div class="a2-mut" style="margin-top:3px">' + esc(r.notes) + '</div>' : '') +
      '<div class="a2-pins">' + pin('i', 'PUNCH IN', r.in, r.latIn, r.lngIn, r.distIn, r.addrIn) + pin('o', 'PUNCH OUT', r.out, r.latOut, r.lngOut, r.distOut, r.addrOut) +
      '<div class="a2-pin"><div class="a2-pt" style="color:#6b7385">DAY</div><div class="a2-tm" style="font-size:19px">' + (r.hours !== '' && r.hours != null ? esc(r.hours) + ' h' : '—') + '</div><div class="a2-mut">Approved: ' + esc(r.approval === 'pending' ? 'waiting' : who) + '</div></div></div></div>';
  }
  function calendarHtml(){
    var b = A.boot, ym = A.ym || b.ym, p = ym.split('-'), first = new Date(+p[0], +p[1] - 1, 1, 12), days = new Date(+p[0], +p[1], 0).getDate();
    var lead = (first.getDay() + 6) % 7, m = dayMap(), cells = [], c = {P:0, H:0, L:0, A:0};
    for(var i = 0; i < lead; i++) cells.push({e:1});
    for(var dd = 1; dd <= days; dd++){ var d = ym + '-' + pad(dd), r = m[d], k = cellCls(r, d); cells.push({d:d, n:dd, k:k, r:r});
      if(k === 'P') c.P++; else if(k === 'H') c.H++; else if(k === 'L') c.L++; else if(k === 'A' || k === 'A0') c.A++; }
    while(cells.length % 7) cells.push({e:1});
    var h = '<div class="a2-cal">' + ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(x){ return '<div class="h">' + x + '</div>'; }).join('');
    for(var w = 0; w < cells.length; w += 7){
      var week = cells.slice(w, w + 7), hasSel = false;
      week.forEach(function(x){ if(x.e){ h += '<div class="a2-d e"></div>'; return; }
        if(x.d === A.sel) hasSel = true;
        var k = x.k === 'A0' ? 'A' : x.k;
        h += '<div class="a2-d ' + k + (x.d === b.today ? ' T' : '') + (x.d === A.sel ? ' SEL' : '') + '" data-a2d="' + x.d + '">' + x.n + '</div>'; });
      if(hasSel) h += dayDetail(A.sel, m[A.sel]);
    }
    h += '</div>';
    var worked = c.P + c.H + c.A, pct = worked ? Math.round((c.P + c.H * 0.5) / worked * 100) : 0;
    var side = '<div class="a2-side"><div class="a2-sg"><div><b style="color:#1b8a3c">' + c.P + '</b>Present</div><div><b style="color:#a35a00">' + c.H + '</b>Half</div>' +
               '<div><b style="color:#1d5fd0">' + c.L + '</b>Leave</div><div><b style="color:#b3151d">' + c.A + '</b>Absent</div></div>' +
               '<div class="a2-mut" style="margin-top:10px">Attendance for KRA: <b style="color:#1b8a3c">' + pct + '%</b></div>' +
               '<div class="a2-mut" style="font-size:11.5px;margin-top:8px">Tap a date to see punch in / out time and place. Dashed = waiting for approval.</div></div>';
    return {html:h, side:side, c:c, pct:pct};
  }
  function calendarCard(){
    var cal = calendarHtml();
    return '<div class="a2-card" style="flex:1.4;min-width:300px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:17px">' + esc(monthName(A.ym || A.boot.ym)) + '</b>' +
      '<span><button class="a2-btn" data-a2m="-1">◀</button> <button class="a2-btn" data-a2m="1">▶</button></span></div><div class="a2-calrow"><div style="flex:1;min-width:0">' + cal.html + '</div>' + cal.side + '</div></div>';
  }

  /* ---------- everyone (managers) ---------- */
  function loadList(){
    var t = A.boot.today; if(!A.lf) A.lf = t;
    A.list = A.list || {loading:true};
    var seq = A.lseq = (A.lseq || 0) + 1;
    post('list', {from:A.lf, to:A.lt || A.lf, branch:A.br}).then(function(r){ if(seq !== A.lseq) return; A.list = r && r.ok ? r : {err:(r && r.error) || 'Could not load'}; if(r && r.ok) saveCache(); paintAll(); });
  }
  /* v538 — place in words (address filled by 62_AttGeocode from the GPS point) + distance (km over 1 km, green inside the branch area) */
  function fmtD(m){ m = Number(m); return m >= 1000 ? (Math.round(m / 100) / 10) + ' km' : Math.round(m) + ' m'; }
  function placeTxt(addr, lat, dist, rad){
    if(!lat) return '';
    var r = Number(rad) || 150, d = dist != null && dist !== '' ? '<span style="color:' + (Number(dist) <= r ? '#1a7f37' : '#c1121f') + ';font-weight:700">' + fmtD(dist) + ' from branch' + (Number(dist) <= r ? ' ✓' : '') + '</span>' : '';
    return (addr ? '<b style="color:#1d2230">' + esc(addr) + '</b>' : '<span class="a2-mut">finding place…</span>') + (d ? ' · ' + d : '');
  }
  function rowHtml(o){
    var pend = o.approval === 'pending', chips = '<span class="a2-pill a2-' + stCls(o.status) + '">' + esc(stLabel(o.status)) + '</span>' +
      (o.late ? '<span class="a2-pill a2-r">late</span>' : '') + (o.wfh ? '<span class="a2-pill a2-w">WFH</span>' : '') + (!o.latIn && o.in ? '<span class="a2-pill a2-r">no GPS</span>' : '');
    var place = o.addrIn ? o.addrIn : (o.latIn ? (o.distIn != null ? o.distIn + ' m from branch' : o.latIn + ', ' + o.lngIn) : '');
    var opts = ['present','half','leave','absent'].map(function(s){ return '<option value="' + s + '"' + (s === o.status ? ' selected' : '') + '>' + stLabel(s) + '</option>'; }).join('');
    /* v529: who approved · locked for others (only that person or the Director can change) · reserved staff (Anshum → Talha Sir) */
    var byLine = o.byName && o.byName !== 'you' ? '<div class="a2-by">by <b>' + (o.byHR ? 'HR · ' : '') + esc(o.byName) + '</b>' + (o.byAt ? ' · ' + esc(o.byAt) : '') + '</div>' : (o.auto && !pend ? '<div class="a2-by">auto</div>' : '');
    var okTxt = '<span class="a2-okd">✓ approved' + (o.byName === 'you' ? ' by you' : '') + '</span>';
    var act = !o.canDecide ? '<div class="a2-act">' + (pend ? (o.lockBy ? '<span class="a2-lock">🔒 ' + esc(o.lockBy) + ' approves</span><div class="a2-by">waiting</div>' : '<span class="a2-pill a2-o">waiting</span>') : okTxt + byLine) + '</div>'
      : '<div class="a2-act">' + (pend ? '<button class="a2-btn red" data-a2ap="' + esc(o.attId) + '" style="padding:10px 18px">Approve</button>' : okTxt + byLine) +
        '<select data-a2st="' + esc(o.attId) + '">' + opts + '</select></div>';
    var open = A.open === o.attId;
    return '<div class="a2-li' + (pend ? ' pend' : '') + '"><div class="a2-av">' + esc(initials(o.name)) + '</div><div style="flex:1;min-width:0;cursor:pointer" data-a2open="' + esc(o.attId) + '">' +
      '<div><b style="font-size:15px">' + esc(o.name) + '</b> ' + chips + (A.lt && A.lt !== A.lf ? ' <span class="a2-mut">' + esc(nice(o.date)) + '</span>' : '') + '</div>' +
      '<div class="a2-mut">In <b style="color:#1d2230">' + esc(o.in || '—') + '</b> · Out <b style="color:#1d2230">' + esc(o.out || '—') + '</b>' + (o.hours !== '' && o.hours != null ? ' · ' + esc(o.hours) + ' h' : '') + '</div>' +
      (o.latIn ? '<div class="a2-addr">📍 ' + (o.latOut ? 'In: ' : '') + placeTxt(o.addrIn, o.latIn, o.distIn, o.radius) + (o.latOut ? '<br>📍 Out: ' + placeTxt(o.addrOut, o.latOut, o.distOut, o.radius) : '') + '</div>' : (place ? '<div class="a2-addr">📍 ' + esc(place) + '</div>' : '')) +   /* v538 */
      '<div class="a2-mut" style="font-size:12px">ID ' + esc(o.empId) + ' · ' + esc(o.branchId) + (o.duty ? ' · Duty ' + esc(o.duty) : '') + (o.mode ? ' · ' + esc(o.mode) : '') + '</div>' +
      (open ? '<div class="a2-ex">' + (o.notes ? esc(o.notes) + '<br>' : '') +
        (o.latIn ? '⬤ In ' + esc(o.in) + ' — <a target="_blank" href="' + mapUrl(o.latIn, o.lngIn) + '">map ↗</a>' : '') +
        (o.latOut ? ' · ⬤ Out ' + esc(o.out) + (o.distOut != null ? ' (' + o.distOut + ' m)' : '') + ' — <a target="_blank" href="' + mapUrl(o.latOut, o.lngOut) + '">map ↗</a>' : '') +
        (o.addrOut ? '<br>Out: ' + esc(o.addrOut) : '') + '</div>' : '') +
      '</div>' + act + '</div>';
  }
  var CFN = {P:'Full day', H:'Half day', L:'Leave', W:'Work from home'};
  function leaveOnlyHtml(l){
    return '<div class="a2-li"><div class="a2-av">' + esc(initials(l.name)) + '</div><div style="flex:1;min-width:0">' +
      '<div><b style="font-size:15px">' + esc(l.name) + '</b> <span class="a2-pill a2-b">Leave' + (l.type === 'half' ? ' · ½ day' : '') + '</span> <span class="a2-mut">' + esc(nice(l.date)) + '</span></div>' +
      '<div class="a2-mut" style="font-size:12px">ID ' + esc(l.empId) + ' · ' + esc(l.branchId || '') + ' · approved in Leave (no punch)</div></div><div class="a2-act"><span class="a2-okd">✓ approved</span></div></div>';
  }
  /* rows the list shows right now (search + P/H/L/W chip) — "Approve all" acts ONLY on these */
  function shownRows(){
    var L = A.list; if(!L || !L.rows) return [];
    var qq = String(A.q || '').trim().toLowerCase(), rows = qq ? L.rows.filter(function(o){ return String(o.name).toLowerCase().indexOf(qq) >= 0 || String(o.empId).toLowerCase().indexOf(qq) >= 0; }) : L.rows;
    if(A.cf) rows = rows.filter(function(o){ return A.cf === 'W' ? !!o.wfh : A.cf === 'H' ? o.status === 'half' : A.cf === 'L' ? o.status === 'leave' : (o.status !== 'half' && o.status !== 'leave' && o.status !== 'absent'); });
    return rows;
  }
  function everyoneHtml(){
    var L = A.list, b = A.boot;
    var h = '<div class="a2-sec"><span style="color:#1d2230;font-size:13px">' + esc(A.lt && A.lt !== A.lf ? nice(A.lf) + ' – ' + nice(A.lt) : (A.lf === b.today ? 'TODAY' : nice(A.lf))) + '</span>';
    if(L && L.counts) [['P', 'g'], ['H', 'o'], ['L', 'b'], ['W', 'w']].forEach(function(x){
      h += '<button class="a2-pill a2-chip a2-' + x[1] + (A.cf === x[0] ? ' on' : '') + '" data-a2cf="' + x[0] + '" title="Show only ' + CFN[x[0]] + '">' + x[0] + ' ' + L.counts[x[0]] + '</button>';
    });
    h += '</div><div class="a2-fil"><input id="a2Q" autocomplete="off" placeholder="🔍 Search name…" value="' + esc(A.q) + '" style="flex:1;min-width:160px">' +
         '<label class="a2-mut">From</label><input type="date" id="a2F" value="' + esc(A.lf || b.today) + '"><label class="a2-mut">To</label><input type="date" id="a2T" value="' + esc(A.lt || '') + '">' +
         '<button class="a2-btn red" id="a2Show">Show</button><button class="a2-btn" id="a2Pdf">📄 Monthly PDF</button></div>';
    if(!L || L.loading) return h + '<div class="a2-mut">Loading…</div>';
    if(L.err) return h + '<div class="a2-mut">' + esc(L.err) + '</div>';
    if(!L.rows.length) return h + '<div class="a2-card a2-mut" style="text-align:center">No attendance for this day yet.</div>';
    var qq = String(A.q || '').trim().toLowerCase(), rows = shownRows();
    var extra = '';
    if(A.cf){
      if(A.cf === 'L') (L.leaveOnly || []).forEach(function(l){ if(!qq || String(l.name).toLowerCase().indexOf(qq) >= 0) extra += leaveOnlyHtml(l); });
      h += '<div class="a2-cfnote">Showing only <b>' + CFN[A.cf] + '</b> · ' + (rows.length + (A.cf === 'L' ? (L.leaveOnly || []).length : 0)) + ' · <a data-a2cf="' + A.cf + '">show all ✕</a></div>';
    }
    if(!rows.length && !extra) return h + '<div class="a2-card a2-mut" style="text-align:center">' + (A.cf ? 'No ' + CFN[A.cf] + ' in these days' + (qq ? ' for “' + esc(A.q) + '”' : '') : 'No one matches “' + esc(A.q) + '”') + '.</div>';
    var pend = rows.filter(function(o){ return o.approval === 'pending' && o.canDecide; });
    if(pend.length > 1) h += '<div style="margin-bottom:8px"><button class="a2-btn ok" id="a2All">✓ Approve all ' + pend.length + ' as rule says</button></div>';
    return h + rows.map(rowHtml).join('') + extra + (L.viewOnly ? '<div class="a2-mut" style="text-align:center">👁 View only</div>' : '');
  }

  /* ---------- register (month grid) ---------- */
  function loadReg(){
    A.regYm = A.regYm || A.ym || A.boot.ym; var k = A.regYm + '|' + (A.regBr || '');
    A.reg = A.regC[k] || {loading:true};
    post('register', {ym:A.regYm, branch:A.regBr}).then(function(r){ if(r && r.ok) A.regC[k] = r; if(k !== A.regYm + '|' + (A.regBr || '')) return; A.reg = r && r.ok ? r : (A.regC[k] || {err:(r && r.error) || 'Could not load'}); paintAll(); });
  }
  function regCalc(p, ym){
    var parts = ym.split('-'), n = new Date(+parts[0], +parts[1], 0).getDate(), c = {P:0, H:0, L:0, A:0}, cells = [], t = A.boot.today;
    for(var i = 1; i <= n; i++){
      var d = ym + '-' + pad(i), x = p.days[d], dw = new Date(+parts[0], +parts[1] - 1, i, 12).getDay(), k = '';
      if(x){ k = {present:'P', half:'H', leave:'L', absent:'A'}[x.s] || ''; if(x.p) k = k ? k : 'P'; }
      else if(dw === 0 && String(p.sunday).toLowerCase() !== 'every') k = 'S';
      else if(d < t) k = 'A';
      if(k && k !== 'S') c[k]++;
      cells.push({d:d, k:k, x:x});
    }
    var base = c.P + c.H + c.A; c.pct = base ? Math.round((c.P + c.H * 0.5) / base * 100) : 0;
    return {cells:cells, c:c, n:n};
  }
  function registerHtml(){
    var R = A.reg, ym = A.regYm || A.ym;
    var h = '<div class="a2-card"><div class="a2-fil"><b style="font-size:16px;margin-right:6px">' + esc(monthName(ym)) + '</b><button class="a2-btn" data-a2rm="-1">◀</button><button class="a2-btn" data-a2rm="1">▶</button>' +
            '<select id="a2RegBr"><option value="">All branches</option>' + branchOpts(A.regBr) + '</select><span style="flex:1"></span><button class="a2-btn" id="a2Csv">⬇ Excel</button><button class="a2-btn" id="a2Pdf2">📄 Monthly PDF</button></div>';
    if(!R || R.loading) return h + '<div class="a2-mut">Loading…</div></div>';
    if(R.err) return h + esc(R.err) + '</div>';
    var n = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), th = '<tr><th style="text-align:left">STAFF</th>';
    for(var i = 1; i <= n; i++) th += '<th>' + i + '</th>';
    th += '<th>P</th><th>H</th><th>L</th><th>A</th><th>%</th></tr>';
    var rows = R.people.map(function(p){ var g = regCalc(p, ym);
      return '<tr><td class="n">' + esc(p.name) + ' <span class="a2-mut" style="font-size:10.5px">' + esc(String(p.branch).replace('BR_', '')) + '</span></td>' +
        g.cells.map(function(c){ return '<td class="' + c.k + '" title="' + esc(c.x && c.x.in ? c.x.in + '–' + (c.x.out || '') : '') + '">' + (c.k === 'S' ? '·' : (c.x && c.x.p ? '?' : c.k)) + '</td>'; }).join('') +
        '<td>' + g.c.P + '</td><td>' + g.c.H + '</td><td>' + g.c.L + '</td><td>' + g.c.A + '</td><td><b>' + g.c.pct + '</b></td></tr>'; }).join('');
    return h + '<div class="a2-grid"><table>' + th + rows + '</table></div><div class="a2-mut" style="margin-top:8px">P Full day · H Half day · L Leave · A Absent / no punch · ? waiting for approval · · Sunday off. % = (P + ½H) ÷ working days.</div></div>';
  }
  function branchOpts(sel){
    var seen = {}, out = '';
    var src = (A.reg && A.reg.people || []).map(function(p){ return p.branch; }).concat((A.list && A.list.rows || []).map(function(o){ return o.branchId; }));
    ['HQ','BR_UDHANA','BR_PAL','BR_NAVSARI','BR_VARACHHA','BR_SOUTHBOPAL','BR_ANGEL','BR_DIGITAL'].concat(src).forEach(function(b){ if(b && !seen[b]){ seen[b] = 1; out += '<option value="' + esc(b) + '"' + (b === sel ? ' selected' : '') + '>' + esc(String(b).replace('BR_', '')) + '</option>'; } });
    return out;
  }
  function csv(){
    var R = A.reg, ym = A.regYm; if(!R || !R.people) return say('Open the month first', true);
    var n = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), lines = [['EmpID','Name','Role','Branch'].concat(Array.from({length:n}, function(_, i){ return String(i + 1); })).concat(['P','H','L','A','%']).join(',')];
    R.people.forEach(function(p){ var g = regCalc(p, ym); lines.push([p.empId, '"' + p.name + '"', '"' + p.role + '"', p.branch].concat(g.cells.map(function(c){ return c.k === 'S' ? '' : c.k; })).concat([g.c.P, g.c.H, g.c.L, g.c.A, g.c.pct]).join(',')); });
    var blob = new Blob(['﻿' + lines.join('\n')], {type:'text/csv'}), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Attendance-' + ym + (A.regBr ? '-' + A.regBr : '') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); }, 500);
  }
  function pdf(){
    var go = function(){
      var R = A.reg, ym = A.regYm, n = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
      var byBr = {}; R.people.forEach(function(p){ (byBr[p.branch] = byBr[p.branch] || []).push(p); });
      var html = '<html><head><title>Attendance ' + ym + '</title><style>body{font-family:Arial;font-size:10px}h2{margin:14px 0 6px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:2px;text-align:center}td.n{text-align:left;white-space:nowrap}.P{background:#dff3e5}.H{background:#ffecc9}.L{background:#dde9ff}.A{background:#fbdada}.pb{page-break-after:always}</style></head><body>';
      Object.keys(byBr).sort().forEach(function(br){
        html += '<div class="pb"><h2>Nakoda Diagnostics — Attendance ' + monthName(ym) + ' — ' + esc(String(br).replace('BR_', '')) + '</h2><table><tr><th>Staff</th>' + Array.from({length:n}, function(_, i){ return '<th>' + (i + 1) + '</th>'; }).join('') + '<th>P</th><th>H</th><th>L</th><th>A</th><th>%</th></tr>';
        byBr[br].forEach(function(p){ var g = regCalc(p, ym); html += '<tr><td class="n">' + esc(p.name) + '</td>' + g.cells.map(function(c){ return '<td class="' + c.k + '">' + (c.k === 'S' ? '' : c.k) + '</td>'; }).join('') + '<td>' + g.c.P + '</td><td>' + g.c.H + '</td><td>' + g.c.L + '</td><td>' + g.c.A + '</td><td>' + g.c.pct + '</td></tr>'; });
        html += '</table></div>';
      });
      html += '<script>setTimeout(function(){window.print()},400)<\/script></body></html>';
      var w = window.open('', '_blank'); if(!w) return say('Allow pop-ups to make the PDF', true); w.document.write(html); w.document.close();
    };
    if(A.reg && A.reg.people && A.regYm === (A.regYm || A.ym)) go();
    else { A.regYm = A.regYm || A.ym; post('register', {ym:A.regYm, branch:A.regBr}).then(function(r){ if(r && r.ok){ A.reg = r; go(); } else say((r && r.error) || 'Could not load', true); }); }
  }

  /* ---------- reports + settings ---------- */
  function reportsHtml(){
    return '<div class="a2-card"><b style="font-size:17px">📊 Reports</b><div class="a2-mut" style="margin:4px 0 12px">Month: ' + esc(monthName(A.regYm || A.ym)) + ' · ' + (A.regBr ? esc(A.regBr.replace('BR_', '')) : 'All branches') + ' (change it on the Register tab)</div>' +
      '<table class="a2-tbl"><tr><td>📄 <b>Monthly PDF</b> — one page per branch, everyone with attendance</td><td style="text-align:right"><button class="a2-btn ok" id="a2Pdf3">Open</button></td></tr>' +
      '<tr><td>⬇ <b>Excel register</b> — staff × days, P/H/L/A, totals, % (for Payroll)</td><td style="text-align:right"><button class="a2-btn ok" id="a2Csv2">Download</button></td></tr>' +
      '<tr><td>⬇ <b>Punch log</b> — every in/out of the month with time, place, approval, notes</td><td style="text-align:right"><button class="a2-btn ok" id="a2Log">Download</button></td></tr></table></div>';
  }
  function punchLog(){
    var ym = A.regYm || A.ym, last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
    post('list', {from:ym + '-01', to:ym + '-' + pad(last), branch:A.regBr}).then(function(r){
      if(!r || !r.ok) return say((r && r.error) || 'Could not load', true);
      var L = [['Date','EmpID','Name','Branch','In','Out','Hours','Status','Late','WFH','Approval','ApprovedBy','In lat','In lng','In m','Out lat','Out lng','Out m','Address','Notes'].join(',')];
      r.rows.slice().sort(function(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.name < b.name ? -1 : 1); }).forEach(function(o){
        L.push([o.date, o.empId, '"' + o.name + '"', o.branchId, o.in, o.out, o.hours, o.status, o.late ? 'yes' : '', o.wfh ? 'yes' : '', o.approval, o.approvedBy, o.latIn, o.lngIn, o.distIn == null ? '' : o.distIn, o.latOut, o.lngOut, o.distOut == null ? '' : o.distOut, '"' + String(o.addrIn || '').replace(/"/g, "'") + '"', '"' + String(o.notes || '').replace(/"/g, "'") + '"'].join(','));
      });
      var blob = new Blob(['﻿' + L.join('\n')], {type:'text/csv'}), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Punch-log-' + ym + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); }, 500);
    });
  }
  function fx(id){ return ((A.boot && A.boot.fences) || {})[id] || {}; }
  function settingsHtml(){
    var b = A.boot;
    var h = '<div class="a2-card"><b style="font-size:17px">⚙ Branch location &amp; radius</b><div class="a2-mut" style="margin:4px 0 12px">Stand inside the branch and press “Set from my phone”. Office staff must punch inside this circle; field staff can punch anywhere (from Employees ▸ Attendance mode).</div>';
    h += '<table class="a2-tbl"><tr><th>BRANCH</th><th>RADIUS (m)</th><th></th></tr>' + ['HQ','BR_UDHANA','BR_PAL','BR_NAVSARI','BR_VARACHHA','BR_SOUTHBOPAL','BR_ANGEL','BR_DIGITAL'].map(function(id){
      return '<tr><td><b>' + esc(id.replace('BR_', '')) + '</b><div class="a2-mut" style="font-size:11.5px">' + (fx(id).lat ? esc(fx(id).lat + ', ' + fx(id).lng) : '<span style="color:#c0161f">no location — circle check off</span>') + '</div></td><td><input type="number" min="30" max="2000" value="' + (fx(id).radius || 150) + '" id="a2R_' + id + '" style="width:90px;border:1px solid #dcdfe6;border-radius:8px;padding:6px"></td>' +
             '<td style="text-align:right"><button class="a2-btn ok" data-a2fence="' + id + '">📍 Set from my phone</button> <button class="a2-btn" data-a2rad="' + id + '">Save radius</button></td></tr>'; }).join('') + '</table></div>';
    h += '<div class="a2-card"><b style="font-size:17px">Rules</b><table class="a2-tbl" style="margin-top:8px">' +
      [['lateGraceMin','Late after shift start + (min) → Half day'], ['earlyGraceMin','Early out before shift end − (min) → Half day'], ['minHours','Worked less than (hours) → Half day'], ['defaultRadiusM','Radius when a branch has none (m)']].map(function(x){
        return '<tr><td>' + x[1] + '</td><td><input type="number" id="a2S_' + x[0] + '" style="width:90px;border:1px solid #dcdfe6;border-radius:8px;padding:6px" value="' + esc(x[0] === 'lateGraceMin' ? b.settings.lateGraceMin : x[0] === 'earlyGraceMin' ? b.settings.earlyGraceMin : x[0] === 'defaultRadiusM' ? b.settings.radius : b.settings.minHours) + '"></td><td style="text-align:right"><button class="a2-btn" data-a2set="' + x[0] + '">Save</button></td></tr>'; }).join('') +
      '</table><div class="a2-mut" style="margin-top:8px">Restricted approvers (Talha → Anshum) and view-only people (Sihir, Rita) are in the sheet “Nakoda Attendance — new system” ▸ Settings.</div></div>';
    return h;
  }

  /* ---------- page ---------- */
  function pageEl(){
    var p = $id('page-att2');
    if(!p){ var ref = $id('page-attendance') || $id('page-dashboard'); if(!ref) return null;
      p = document.createElement('div'); p.id = 'page-att2'; p.className = 'hidden'; ref.parentNode.insertBefore(p, ref.nextSibling); }
    return p;
  }
  function paintPage(){
    var p = pageEl(); if(!p || p.classList.contains('hidden')) return; css();
    var b = A.boot, mgr = b && isMgr(), pp = P();
    var tabs = '';
    if(mgr){
      var t = [['me','🕘 Attendance' + (b.pending ? ' <span class="a2-bd">' + b.pending + '</span>' : '')], ['reg','📅 Register'], ['rep','📊 Reports']];
      if(pp.canSettings) t.push(['set','⚙ Settings']);
      tabs = '<div class="a2-tabs">' + t.map(function(x){ return '<button data-a2tab="' + x[0] + '" class="' + (A.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    }
    var body = '';
    if(!b) body = todayCard(false);
    else if(A.tab === 'me' || !mgr){
      if(mgr){
        body = '<div class="a2-row">' + todayCard(false) + calendarCard() + '</div>' +
               '<div class="a2-sec" style="font-size:14px;color:#1d2230;margin-top:18px">APPROVE</div>' + everyoneHtml();
      } else body = '<div class="a2-row">' + todayCard(false) + calendarCard() + '</div>';
    }
    else if(A.tab === 'reg') body = registerHtml();
    else if(A.tab === 'rep') body = reportsHtml();
    else if(A.tab === 'set') body = settingsHtml();
    var html = '<div class="a2"><div class="a2-h"><div class="a2-ic">🕘</div><b>Attendance</b><span id="a2Spin" class="a2-spin" title="updating" style="opacity:' + (A.spin ? 1 : 0) + '"></span></div>' + tabs + body + '</div>';
    if(p._h === html) return;                                            /* nothing changed → don't touch the screen */
    var ae = document.activeElement, fid = ae && p.contains(ae) ? ae.id : '', c0 = fid && ae.selectionStart, c1 = fid && ae.selectionEnd;
    p.innerHTML = html; p._h = html; wire(p);
    if(fid){ var n = $id(fid); if(n){ n.focus(); try{ if(c0 != null) n.setSelectionRange(c0, c1); }catch(e){} } }
  }
  function showMonth(){
    var m = A.months[A.ym]; if(!m || !A.boot) { paintAll(); return; }
    A.boot.month = m.month; A.boot.leaves = m.leaves; A.boot.holidays = m.holidays; A.boot.ym = A.ym; paintAll();
  }
  function wire(p){
    function on(sel, ev, fn){ [].forEach.call(p.querySelectorAll(sel), function(el){ el.addEventListener(ev, function(e){ fn(el, e); }); }); }
    on('#a2Punch', 'click', function(el){ punch(el.getAttribute('data-k')); });
    on('#a2Loc', 'click', function(){ locRetry(); });   /* v532 */
    on('#a2Wfh', 'click', function(){ punch(A.ask.kind, true); });
    on('#a2WfhNo', 'click', function(){ A.ask = null; paintAll(); });
    on('[data-a2tab]', 'click', function(el){ A.tab = el.getAttribute('data-a2tab'); if(A.tab === 'reg') loadReg(); paintAll(); });
    on('[data-a2d]', 'click', function(el){ var d = el.getAttribute('data-a2d'); A.sel = (A.sel === d) ? '' : d; paintAll(); });
    on('[data-a2x]', 'click', function(){ A.sel = ''; paintAll(); });
    on('[data-a2m]', 'click', function(el){ A.ym = addMonth(A.ym || A.boot.ym, +el.getAttribute('data-a2m')); A.sel = ''; showMonth(); load(true); });
    on('#a2Cal', 'click', function(el, e){ e.preventDefault(); A.showCal = !A.showCal; paintAll(); });
    on('#a2Show', 'click', function(){ A.lf = ($id('a2F') || {}).value || A.boot.today; A.lt = ($id('a2T') || {}).value || ''; A.list = {loading:true}; paintAll(); loadList(); });
    on('#a2Q', 'input', function(el){ A.q = el.value; paintAll(); });                 /* instant, no server call */
    on('#a2F,#a2T', 'change', function(){ A.lf = ($id('a2F') || {}).value || A.boot.today; A.lt = ($id('a2T') || {}).value || ''; if(A.lt && A.lt < A.lf){ var t = A.lt; A.lt = A.lf; A.lf = t; } A.list = {loading:true}; paintAll(); loadList(); });
    on('[data-a2open]', 'click', function(el){ var id = el.getAttribute('data-a2open'); A.open = A.open === id ? '' : id; paintAll(); });
    on('[data-a2cf]', 'click', function(el){ var k = el.getAttribute('data-a2cf'); A.cf = A.cf === k ? '' : k; paintAll(); });
    on('[data-a2ap]', 'click', function(el){ var id = el.getAttribute('data-a2ap'), o = A.list.rows.filter(function(x){ return x.attId === id; })[0]; decide(o, o.status); });
    on('[data-a2st]', 'change', function(el){ var id = el.getAttribute('data-a2st'), o = A.list.rows.filter(function(x){ return x.attId === id; })[0]; decide(o, el.value); });
    on('#a2All', 'click', function(){ var list = shownRows().filter(function(o){ return o.approval === 'pending' && o.canDecide; });
      list.forEach(function(o){ o.approval = 'approved'; o.byName = 'you'; o.auto = false; }); if(A.boot) A.boot.pending = Math.max(0, (A.boot.pending || 0) - list.length); paintAll();   /* instant on screen */
      post('decideMany', {items:list.map(function(o){ return {attId:o.attId, status:o.status}; })}).then(function(r){
        if(r && r.ok && !r.failed) say('✓ ' + r.done + ' approved'); else say((r && (r.error || (r.failed + ' not saved'))) || 'Not saved', true);
        if(listDefault()) load(true); else { loadList(); load(true); } }); });
    on('#a2Pdf,#a2Pdf2,#a2Pdf3', 'click', function(){ pdf(); });
    on('#a2Csv,#a2Csv2', 'click', function(){ if(A.reg && A.reg.people) csv(); else { A.regYm = A.regYm || A.ym; post('register', {ym:A.regYm, branch:A.regBr}).then(function(r){ if(r && r.ok){ A.reg = r; csv(); } }); } });
    on('#a2Log', 'click', function(){ punchLog(); });
    on('[data-a2rm]', 'click', function(el){ A.regYm = addMonth(A.regYm || A.ym, +el.getAttribute('data-a2rm')); loadReg(); paintAll(); });
    on('#a2RegBr', 'change', function(el){ A.regBr = el.value; loadReg(); paintAll(); });
    on('[data-a2fence]', 'click', function(el){ var id = el.getAttribute('data-a2fence'); el.disabled = true; el.textContent = 'Getting location…';
      getPos().then(function(pos){ if(!pos.lat){ say('No location: ' + pos.why, true); paintAll(); return; }
        if(!confirmBox('Set ' + id.replace('BR_', '') + ' location to where you are standing now (±' + Math.round(pos.acc || 0) + ' m)?')){ paintAll(); return; }
        post('fence', {branchId:id, lat:pos.lat, lng:pos.lng, radius:+($id('a2R_' + id) || {}).value || 0}).then(function(r){ say(r && r.ok ? '✓ ' + id.replace('BR_', '') + ' location saved' : (r && r.error) || 'Not saved', !(r && r.ok)); paintAll(); }); }); });
    on('[data-a2rad]', 'click', function(el){ var id = el.getAttribute('data-a2rad'); post('fence', {branchId:id, radius:+($id('a2R_' + id) || {}).value || 0}).then(function(r){ say(r && r.ok ? '✓ Radius saved' : (r && r.error) || 'Not saved', !(r && r.ok)); }); });
    on('[data-a2set]', 'click', function(el){ var k = el.getAttribute('data-a2set'); post('setting', {key:k, value:+($id('a2S_' + k) || {}).value}).then(function(r){ say(r && r.ok ? '✓ Saved' : (r && r.error) || 'Not saved', !(r && r.ok)); if(r && r.ok) load(true); }); });
  }
  function confirmBox(m){ try{ return window.confirm(m); }catch(e){ return true; } }
  function decide(o, status){
    if(!o) return;
    var note = '';
    if(o.approval !== 'pending' && status !== o.status){ note = window.prompt('Reason for changing ' + o.name + ' (' + nice(o.date) + ') to ' + stLabel(status) + ':', '') ; if(note === null){ paintAll(); return; } }
    var was = {a:o.approval, s:o.status};
    if(was.a === 'pending' && A.boot) A.boot.pending = Math.max(0, (A.boot.pending || 0) - 1);
    o.approval = 'approved'; o.status = status; o.byName = 'you'; o.auto = false; paintAll();                       /* instant on screen */
    post('decide', {attId:o.attId, status:status, note:note}).then(function(r){
      if(!r || !r.ok){ o.approval = was.a; o.status = was.s; if(was.a === 'pending' && A.boot) A.boot.pending++; paintAll(); say((r && r.error) || 'Not saved', true); return; }
      say('✓ ' + o.name + ' — ' + stLabel(status)); A.at = 0; saveCache();
    });
  }

  /* ---------- dashboard card (D2) ---------- */
  function dashCard(){
    var pg = $id('page-dashboard'); if(!pg || pg.classList.contains('hidden') || !A.boot) return;
    var tasks = $id('dhTasks'), anchor = $id('dhKpi') || pg.firstElementChild; if(!tasks && !anchor) return;
    var c = $id('att2Dash');
    if(A.boot.me && !A.boot.me.punchRequired && !A.boot.pending){ if(c) c.remove(); return; }
    css(); if(!c){ c = document.createElement('div'); c.id = 'att2Dash'; }
    /* v526: ABOVE "My tasks today". The Dashboard (dashhub) keeps My tasks glued to the KRA block every 1.5 s, and the
       Leave / PathConnect cards sit right above My tasks — so the free, stable spot is above those. (v525 put the card
       under My tasks → both scripts moved it back and forth: the card jumped up and down.) */
    if(tasks && tasks.parentNode){
      var start = tasks, pv = start.previousElementSibling;
      while(pv && (pv.id === 'lv2Dash' || pv.id === 'pcpDash')){ start = pv; pv = start.previousElementSibling; }
      if(start !== c && (c.nextSibling !== start || c.parentNode !== start.parentNode)) start.parentNode.insertBefore(c, start);
    }
    else if(anchor !== c && c.nextSibling !== anchor) anchor.parentNode.insertBefore(c, anchor);
    var b = A.boot, st = todayState(), row = st.row, sh = b.shift, m = dayMap(), wk = '';
    var d0 = new Date(); var dow = (d0.getDay() + 6) % 7; d0.setDate(d0.getDate() - dow);
    for(var i = 0; i < 7; i++){ var d = ymd(d0), r = m[d], k = r ? ({present:'P', half:'H', leave:'L', absent:'A'}[r.status] || 'N') : 'N'; wk += '<span class="d' + k + '">' + 'MTWTFSS'[i] + '</span>'; d0.setDate(d0.getDate() + 1); }
    var btn = st.kind === 'done' ? '<button class="go" disabled>✓ Done · ' + esc(row.in) + '–' + esc(row.out) + '</button>' : (!posFresh() && !A.punching ? '<button class="go" disabled style="background:#e5e7eb;color:#6b7280">' + locLabel(st.kind) + '</button>' + (A.locErr ? '<button class="go" id="a2DLoc" style="background:#fff;color:#1f2330;border:1px solid #e5e7eb;margin-top:6px">↻ Try location again</button>' : '')
      : '<button class="go' + (st.kind === 'in' ? ' in' : '') + '" id="a2DashBtn"' + (A.punching ? ' disabled' : '') + '>' + (A.punching ? 'Saving…' : st.kind === 'in' ? '⊕ Check in' : '⊖ Check out') + '</button>');   /* v534: locked until location */
    if(st.kind !== 'done') setTimeout(ensureLoc, 0);
    var html = ringHtml(row) + '<div style="flex:1;min-width:220px"><div><span class="t">Attendance</span> ' + statusChip(row) + placeChip(row) + '</div>' +
      '<div class="a2-mut" style="margin-top:4px">' + (row && row.in ? 'In <b style="color:#1d2230">' + esc(row.in) + '</b> · ' : '') + (sh ? 'Shift ' + esc(sh.label) : '') +
      (sh && st.kind === 'out' ? ' · Full day if you leave after <b style="color:#1b8a3c">' + esc(sh.fullAfter) + '</b>' : '') + ' · <a href="#" id="a2DashOpen" style="color:#1d5fd0">Open Attendance</a></div>' +
      '<div class="dots">' + wk + '</div>' + (A.ask ? '<div class="a2-ask" style="margin-top:8px">You are ' + esc(A.ask.dist) + ' m from ' + esc(A.ask.branch) + ' — working from home? <button class="a2-btn ok" id="a2DWfh">Yes, punch</button> <button class="a2-btn" id="a2DWfhNo">Cancel</button></div>' : '') + '</div>' +
      (b.pending ? '<button class="a2-btn ok" id="a2DashAp" style="padding:12px 16px">✓ To approve ' + b.pending + '</button>' : '') + btn;
    if(c._h !== html){ c.innerHTML = html; c._h = html;
      var x = $id('a2DashBtn'); if(x) x.onclick = function(){ punch(st.kind); };
      var xl = $id('a2DLoc'); if(xl) xl.onclick = function(){ locRetry(); };   /* v534 */
      var o = $id('a2DashOpen'); if(o) o.onclick = function(e){ e.preventDefault(); window.go('att2'); };
      var ap = $id('a2DashAp'); if(ap) ap.onclick = function(){ A.tab = 'me'; window.go('att2'); };
      var w1 = $id('a2DWfh'); if(w1) w1.onclick = function(){ punch(A.ask.kind, true); };
      var w2 = $id('a2DWfhNo'); if(w2) w2.onclick = function(){ A.ask = null; paintAll(); };
    }
  }
  function paintAll(){ try{ paintPage(); }catch(e){ console.log('att2 page', e); } try{ dashCard(); }catch(e){ console.log('att2 dash', e); } }

  /* ---------- menu + go() ---------- */
  function addNav(){
    if($id('navAtt2')) return;
    var old = document.querySelector('.nav-item[data-page="attendance"]'); if(!old) return;
    var n = document.createElement('div'); n.className = 'nav-item'; n.id = 'navAtt2'; n.setAttribute('data-page', 'att2');
    n.innerHTML = '<span class="ic">&#128338;</span> Attendance';
    n.addEventListener('click', function(){ window.go('att2'); });
    old.parentNode.insertBefore(n, old.nextSibling);
    try{
      if(typeof NAVDEF !== 'undefined' && !NAVDEF.some(function(d){ return d[0] === 'att2'; })){
        var i = NAVDEF.map(function(d){ return d[0]; }).indexOf('dashboard'); NAVDEF.splice(i >= 0 ? i + 1 : 1, 0, ['att2', '🕘', 'Attendance']);
      }
      if(typeof window.buildMobileBottomNav === 'function') window.buildMobileBottomNav();
    }catch(e){}
  }
  if(typeof window.go === 'function' && !window.go.__att2){
    var g0 = window.go;
    window.go = function(page){
      if(page === 'attendance') page = 'att2';                         /* old links → new page */
      var r = g0.apply(this, [page].concat([].slice.call(arguments, 1)));
      var p = pageEl(); if(p) p.classList.toggle('hidden', page !== 'att2');
      if(page === 'att2'){
        [].forEach.call(document.querySelectorAll('.nav-item'), function(n){ n.classList.toggle('active', n.getAttribute('data-page') === 'att2'); });
        [].forEach.call(document.querySelectorAll('#mobileBottomNav button[data-page]'), function(b){ b.classList.toggle('active', b.getAttribute('data-page') === 'att2'); });
        css(); if(!A.boot) restore(); paintPage(); warmGps();
        if(Date.now() - A.at > 20000) load(true); else if(isMgr() && A.tab === 'me' && !listDefault() && (!A.list || A.list.err)) loadList();
      }
      return r;
    };
    window.go.__att2 = 1;
  }
  window.renderAtt2 = function(){ window.go('att2'); };
  window.__att2Load = load;

  function tick(){
    if(!signedIn()) return;
    addNav(); pageEl();
    if(tok() !== A.lastTok){ A.lastTok = tok(); A.boot = null; A.list = null; A.reg = null; A.regC = {}; A.months = {}; A.pre = 0; A.tab = 'me'; A.ym = ''; A.lf = ''; A.lt = ''; A.q = '';
      restore(); paintAll(); load(true); }
    else load(false);
    dashCard();
    var dp = $id('page-dashboard'); if(dp && !dp.classList.contains('hidden') && A.boot && A.boot.me && A.boot.me.punchRequired) warmGps();
    if(navigator.onLine && queue().length) flushQueue();
  }
  function init(){ tick(); var fast = setInterval(tick, 300); setTimeout(function(){ clearInterval(fast); setInterval(tick, 1500); }, 15000);   /* quick start after login, then calm */ setInterval(function(){ var p = $id('page-att2'); if(p && !p.classList.contains('hidden') && !A.punching) paintPage(); }, 60000);
    window.addEventListener('online', flushQueue); document.addEventListener('visibilitychange', function(){ if(!document.hidden) load(true); }); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

