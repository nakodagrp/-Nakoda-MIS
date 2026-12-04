/* ============================================================================================
 *  Nakoda MIS — DASHBOARD: every connected app in one place                    dashhub.js   v481
 *  v481: ③ KRA & KPI = one row (top performers + my score) → tap opens the KRA & KPI tab (kra.js); badges for the app bar.
 *  v476b: ① Marketing “messages failed” task gets ✓ Close · ③ KRA table in its own scroll box (titles fixed on top, # + name fixed left).
 *  v476: ① a task the doer finished in the app disappears at once — every time the MIS comes back on screen (and every
 *        90 s while it is open) the apps are asked again (server: at most every 45 s), with a “✓ done in …” message.
 *        ③ NEW KRA & KPI: work done · on time · not done · late per person from every system they work in, attendance,
 *        score out of 100 with Excellent / Good / Average / Poor, manager = 50 % own + 50 % team, best first (52_WorkKra.gs).
 *  v467: My tasks → Open opens THAT app at that lead (CRM patient / cold lead, PathConnect lead, Marketing campaign)
 *        in a new tab, signed in. Back on the MIS → follow-ups are asked again; a finished task disappears.
 * --------------------------------------------------------------------------------------------
 *  Adds 3 blocks to the Dashboard (backend: 45_DashHub.gs, router action 'dhub'):
 *    ① My tasks today  — follow-ups / visits from Nakoda CRM, PathConnect, Marketing, Nakoda Sales (+ any app added
 *                        later) and the person's own MIS tasks. ABOVE the Attendance card.
 *    ② Attendance      — the existing card (attendance.js), not touched.
 *    ③ KRA & KPI       — every person (managers), own row (staff). BELOW Attendance.
 *    ④ Card sending    — membership cards per branch: issued / sent / failed / not sent / bulk / target.
 *  The old "My tasks" block (#dashTasks) is hidden once ① has loaded (its MIS tasks are inside ①).
 *  Only ADDS things. Loads LAST in the bundle.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {};
  var ST = {period:{kpi:'month', cards:'month'}, appTab:'all', who:'', all:false, role:'', showAll:false, data:{}, busy:{}, lastTok:'', at:{}, opened:{}};
  var LSK = 'dh_cache_v1';
  try{ ST.data = JSON.parse(localStorage.getItem(LSK) || '{}') || {}; }catch(e){ ST.data = {}; }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function signedIn(){ return !!(window.S && S.user); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function $(id){ return document.getElementById(id); }
  function save(){ try{ var s = JSON.stringify(ST.data); if(s.length < 2500000) localStorage.setItem(LSK, s); }catch(e){} }
  function post0(body){
    body.action = 'dhub'; body.token = tok();
    return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body), redirect:'follow'}).then(function(r){ return r.json(); });
  }
  /* v484 — My tasks today = ONE list from the Task system (53_Tasks.gs op 'all'): checklist, given tasks, own tasks, approvals,
     old MIS tasks and app tasks. If the backend has no Task system yet, the old list (dhub tasks) is used — nothing breaks. */
  function post(body){
    if(body.op !== 'tasks' || !window.__tkAll) return post0(body);
    var b2 = {}; for(var k in body) b2[k] = body[k];
    return window.__tkAll({who:body.who || '', fresh:!!body.fresh}).then(function(r){
      if(r && r.ok){ r.__tk = 1; return r; }
      return post0(body);
    }, function(){ return post0(body); });
  }
  function branchPick(){ var b = $('dashBranch'); return b ? b.value : ''; }
  function pct(v, t){ return t ? Math.round(v * 100 / t) : 0; }
  function col(p){ return p >= 90 ? '#1a7f37' : p >= 70 ? '#c78a00' : '#DA1017'; }
  function num(n){ return Number(n || 0).toLocaleString('en-IN'); }
  function ini(n){ return E(String(n || '?').trim().split(/\s+/).map(function(w){ return w[0] || ''; }).join('').slice(0, 2).toUpperCase()); }
  var AV = [['#fdecec','#DA1017'],['#e6f6f0','#169873'],['#e8eefb','#1f5fbf'],['#fff1ec','#F2552B'],['#efeafd','#6b4bd6']];

  function css(){
    if($('dhCss')) return;
    var s = document.createElement('style'); s.id = 'dhCss';
    s.textContent =
      '.dh-card{background:#fff;border:1px solid var(--line,#ecedf0);border-radius:16px;box-shadow:var(--shadow);padding:16px 18px;margin:0 0 16px}' +
      '.dh-h{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}' +
      '.dh-h h3{margin:0;font-size:16px;font-weight:800;display:flex;align-items:center;gap:8px}.dh-h .s{font-size:12px;color:var(--grey,#686868)}' +
      '.dh-n{display:inline-flex;width:22px;height:22px;border-radius:50%;border:2px solid #2b2b2b;align-items:center;justify-content:center;font-size:11.5px;font-weight:800}' +
      '.dh-f{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '.dh-chip{border:1px solid var(--line,#ecedf0);background:#fff;border-radius:20px;padding:6px 12px;font-size:12.5px;font-weight:700;color:#686868;cursor:pointer;display:inline-flex;gap:6px;align-items:center;white-space:nowrap}' +
      '.dh-chip.on{background:#2b2b2b;color:#fff;border-color:#2b2b2b}.dh-chip i{font-style:normal;background:#eef0f4;color:#2b2b2b;border-radius:10px;padding:0 7px;font-size:11px}.dh-chip.on i{background:rgba(255,255,255,.22);color:#fff}' +
      '.dh-sel{border:1px solid var(--line,#ecedf0);border-radius:9px;padding:6px 10px;font-size:12.5px;font-weight:600;background:#fff;max-width:220px}' +
      '.dh-dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}' +
      '.dh-t{display:flex;align-items:center;gap:12px;padding:9px 2px;border-bottom:1px solid #f2f3f5;font-size:13.5px}.dh-t:last-child{border-bottom:0}' +
      '.dh-t .tm{width:64px;font-weight:700;color:#686868;font-size:12px;flex:none}.dh-t .tm.od{color:#DA1017}' +
      '.dh-ab{font-size:10.5px;font-weight:800;padding:3px 6px;border-radius:6px;color:#fff;width:104px;text-align:center;flex:none;text-transform:uppercase;letter-spacing:.02em}' +
      '.dh-t .x{flex:1;min-width:0}.dh-t .x b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dh-t .x small{display:block;color:#686868;font-size:12px;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.dh-b{font-size:12px;font-weight:700;border-radius:8px;padding:6px 10px;border:1px solid var(--line,#ecedf0);background:#fff;white-space:nowrap;cursor:pointer;text-decoration:none;color:#2b2b2b}' +
      '.dh-b.r{background:#DA1017;color:#fff;border-color:#DA1017}' +
      '.dh-more{text-align:center;font-size:12.5px;color:#DA1017;font-weight:700;margin-top:8px;cursor:pointer}' +
      '.dh-empty{text-align:center;color:#686868;padding:18px;font-size:13px}' +
      '.dh-tw{overflow-x:auto}.dh-tb{width:100%;border-collapse:collapse;font-size:12.5px}' +
      '.dh-tb th{font-size:10px;color:#9aa0a6;font-weight:700;text-transform:uppercase;letter-spacing:.03em;padding:7px 4px;text-align:center;border-bottom:1px solid #ecedf0;white-space:nowrap}' +
      '.dh-tb td{padding:8px 4px;text-align:center;border-bottom:1px solid #f2f3f5;white-space:nowrap}.dh-tb .L{text-align:left}' +
      '.dh-tb th.ap{color:#fff;border-bottom:0;border-radius:6px 6px 0 0;padding:5px}' +
      '.dh-ctb td.R,.dh-ctb th.R{text-align:right}.dh-ctb td{font-variant-numeric:tabular-nums}' +
      '.dh-tb tr.dh-tot td{background:#f3f4f7;font-weight:800;border-top:2px solid #2b2b2b;border-bottom:0}' +
      '.dh-tb tr.dh-mine td{background:#fff8f0}.dh-tb tr.dh-mine td:first-child{box-shadow:inset 3px 0 0 #F2552B}' +
      '@media(max-width:640px){.dh-ctb{font-size:11.5px}.dh-ctb td,.dh-ctb th{padding:7px 3px}.dh-ctb th{font-size:9px}#dhCards{padding:12px}}' +
      '.dh-av{width:30px;height:30px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;margin-right:8px;vertical-align:middle}' +
      '.dh-nm{display:inline-block;vertical-align:middle;font-weight:700;line-height:1.25}.dh-nm small{display:block;font-weight:500;color:#686868;font-size:11px}' +
      '.dh-pb{display:inline-block;width:40px;height:6px;border-radius:3px;background:#eef0f4;vertical-align:middle;margin-right:5px;overflow:hidden}.dh-pb i{display:block;height:100%}' +
      '.dh-sub{font-size:10.5px;color:#9aa0a6}' +
      '.dh-sc{display:inline-block;min-width:38px;padding:4px 0;border-radius:8px;color:#fff;font-weight:800}' +
      '.dh-na{color:#c9cdd4}.dh-kra{font-size:11.5px;color:#686868;white-space:normal!important;min-width:120px;max-width:170px;text-align:left!important}' +
      '.dh-hint{font-size:12px;color:#686868;background:#f7f8fa;border-radius:10px;padding:9px 12px;margin-top:10px;line-height:1.5}' +
      '.dh-warn{font-size:12px;color:#8a6200;background:#fff8e6;border-radius:10px;padding:8px 12px;margin-bottom:10px}' +
      '.dh-my{display:flex;flex-direction:column;gap:9px}.dh-my .r{display:flex;justify-content:space-between;font-size:13px}.dh-my .bar{height:7px;border-radius:4px;background:#eef0f4;overflow:hidden;margin-top:4px}.dh-my .bar i{display:block;height:100%}' +
      /* v476b — KRA & KPI: own scroll box, titles fixed on top, # + name fixed on the left */
      '.dh-kbox{max-height:520px;overflow:auto;border:1px solid #e6e8ec;border-radius:12px;position:relative}' +
      '.dh-kbox::-webkit-scrollbar{width:12px;height:12px}.dh-kbox::-webkit-scrollbar-thumb{background:#b9bec7;border-radius:8px;border:3px solid #f1f2f4}.dh-kbox::-webkit-scrollbar-track{background:#f1f2f4}' +
      '.dh-kbox .dh-tb{border-collapse:separate;border-spacing:0}.dh-kbox .dh-tb td{background:#fff}' +
      '.dh-kbox .dh-tb th{position:sticky;top:0;z-index:2;background:#f7f8fa;border-bottom:2px solid #e3e6eb}' +
      '.dh-kbox .k0{position:sticky;left:0;z-index:1;min-width:44px;max-width:44px;width:44px}.dh-kbox .k1{position:sticky;left:44px;z-index:1;min-width:200px;box-shadow:6px 0 8px -6px rgba(0,0,0,.18)}' +
      '.dh-kbox th.k0,.dh-kbox th.k1{z-index:3}.dh-kbox tr.me td{background:#fff8f0}.dh-kbox tr.tm td{background:#fafbfd}.dh-kbox tr.dh-det td{background:#fafbfd}' +
      '@media(max-width:700px){.dh-kbox{max-height:70vh}.dh-kbox .k1{min-width:150px}}' +
      '.dh-krow{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid var(--line,#ecedf0);border-radius:16px;box-shadow:var(--shadow);padding:14px 18px;cursor:pointer;transition:transform .15s,box-shadow .15s}.dh-krow:hover{transform:translateY(-2px);box-shadow:0 10px 22px rgba(0,0,0,.08)}' +
      '.dh-kic{width:56px;height:56px;border-radius:16px;background:linear-gradient(135deg,#DA1017,#ff6b6b);color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;flex:none}' +
      '.dh-ktop{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:7px}.dh-kp{display:inline-flex;align-items:center;gap:6px;border:1px solid #eceef2;border-radius:30px;padding:3px 9px 3px 3px;font-size:12px}.dh-kp i{font-style:normal;color:#fff;border-radius:8px;padding:0 6px;font-weight:800;font-size:11px}' +
      '@media(max-width:640px){.dh-krow{padding:12px;gap:10px}.dh-kic{width:44px;height:44px;font-size:21px}.dh-kp b{display:none}}' +
      '@media(max-width:640px){.dh-ab{width:auto;min-width:70px}.dh-t{flex-wrap:wrap}.dh-t .x{flex-basis:60%}.dh-card{padding:14px}}';
    document.head.appendChild(s);
  }

  /* ---------------- placing the blocks (re-checked every 1.5 s: other modules move cards too) ---------------- */
  function place(){
    /* order: ① dhTasks · Attendance card · ③ dhKpi · ④ dhCards · (Nakoda CRM / Marketing / PathConnect cards …)
       attendance.js (v457) puts its card right above dhKpi; the app cards stay where their own modules put them. */
    var page = $('page-dashboard'); if(!page) return false;
    var base = $('crmDashCard') || $('mktDashCard') || $('pcDashCard') || $('dashTasks');
    if(!base || !base.parentNode) return false;
    var par = base.parentNode;
    ['dhTasks', 'dhKpi', 'dhCards'].forEach(function(id){ if(!$(id)){ var d = document.createElement('div'); d.id = id; d.className = 'dh-card'; d.innerHTML = '<div class="dh-empty">Loading…</div>'; par.insertBefore(d, base); } });
    var T = $('dhTasks'), K = $('dhKpi'), C = $('dhCards'), att = $('attDashCard');
    var Z = $('dhBiz'); if(!Z){ Z = document.createElement('div'); Z.id = 'dhBiz'; }
    if(Z.nextSibling !== base || Z.parentNode !== par) par.insertBefore(Z, base);
    if(C.nextSibling !== Z) par.insertBefore(C, Z);
    takeBiz(Z);
    if(K.nextSibling !== C) par.insertBefore(K, C);
    var top = (att && att.parentNode === par && att.nextSibling === K) ? att : K;   /* Attendance sits between ① and ③ */
    if(T.nextSibling !== top) par.insertBefore(T, top);
    if(ST.data.tasks && ST.data.tasks.ok){ var old = $('dashTasks'); if(old && old.style.display !== 'none') old.style.display = 'none'; }
    hideOld(page);
    return true;
  }

  /* v459 — the old Dashboard blocks are removed (asked 7 Nov): Issue card / Add patient bar, Operations tiles,
     Overview tiles, Needs attention, Membership cards by branch & type, Arrived in lab,
     bank figures, Recently added staff. The pages themselves (Membership Cards, Accounts, Operations…) are unchanged. */
  /* v460 — "By branch · business this month" is back (asked 7 Nov), right under ④ card sending.
     The old module still builds it inside #dashExtra (managers, all-branches view); we move the label, the
     "not counted above" strip and the table into #dhBiz each time the old module re-draws it. */
  function takeBiz(Z){
    if(!window.MIS_ACCOUNTS_ON){ if(Z.style.display !== 'none') Z.style.display = 'none'; return; }   /* v480: Accounts removed — no By-branch business block */
    var ex = $('dashExtra'); if(!ex) return;
    var lab = null;
    [].forEach.call(ex.querySelectorAll('.section-label'), function(l){ if(!lab && /^by branch/i.test(String(l.textContent || '').trim())) lab = l; });
    if(!lab){
      /* old module re-drew WITHOUT the table (e.g. one branch picked) → drop our stale copy */
      if(!ex.querySelector('i[data-dhbiz]')) Z.innerHTML = '';
      return;
    }
    var tbl = lab.nextElementSibling, strip = lab.previousElementSibling;
    if(!strip || !/not counted above/i.test(strip.textContent || '')) strip = null;
    Z.innerHTML = '';
    if(strip) Z.appendChild(strip);
    Z.appendChild(lab);
    if(tbl && tbl.classList && tbl.classList.contains('card')) Z.appendChild(tbl);
    var mk = document.createElement('i'); mk.setAttribute('data-dhbiz', '1'); mk.style.display = 'none'; ex.appendChild(mk);
  }

  function hideOld(page){
    ['pcDashBar', 'quickLog', 'kpis', 'dashExtra'].forEach(function(id){ var e = $(id); if(e && e.style.display !== 'none') e.style.display = 'none'; });
    var rt = $('recentTable'), rc = rt && rt.closest ? rt.closest('.card') : null; if(rc && rc.style.display !== 'none') rc.style.display = 'none';
    [].forEach.call(page.querySelectorAll('.section-label'), function(l){
      if(l.closest && l.closest('.dh-card')) return;
      var t = String(l.textContent || '').trim().toLowerCase();
      if((t === 'overview' || t === 'recently added staff') && l.style.display !== 'none') l.style.display = 'none';
    });
  }

  /* ---------------- loading ---------------- */
  function load(what, fresh){
    if(ST.busy[what]){ ST.again = ST.again || {}; ST.again[what] = 1; return; }   /* v486: a load asked while busy runs right after (a person picked during a refresh was lost) */
    ST.busy[what] = 1;
    var body = {op:what};
    if(what === 'tasks'){ if(ST.who) body.who = ST.who; }
    if(what === 'kpi'){ body.period = ST.period.kpi; body.branch = branchPick(); body.all = ST.all; body.role = ST.role; }
    if(what === 'cards'){ body.period = ST.period.cards; body.branch = branchPick(); }
    if(fresh) body.fresh = true;
    var askedWho = ST.who;
    var next = function(){ if(ST.again && ST.again[what]){ ST.again[what] = 0; setTimeout(function(){ load(what, true); }, 30); return true; } return false; };
    post(body).then(function(r){
      ST.busy[what] = 0;
      if(what === 'tasks' && askedWho !== ST.who){ if(!next()) load(what); return; }   /* answer is for the person shown before → drop it */
      if(r && r.ok){ ST.data[what] = r; ST.at[what] = Date.now(); save(); }
      else if(!ST.data[what]) ST.data[what] = {ok:false, error:(r && r.error) || 'No answer'};
      next();
      paint(what);
    }, function(e){ ST.busy[what] = 0; next(); if(!ST.data[what]) ST.data[what] = {ok:false, error:'Network: ' + (e && e.message || e)}; paint(what); });
  }
  function loadAll(fresh){ load('tasks', fresh); load('kpi', fresh); load('cards', fresh); }
  function paint(what){ try{ if(what === 'tasks') paintTasks(); else if(what === 'kpi') paintKpi(); else paintCards(); }catch(e){ var b = $({tasks:'dhTasks', kpi:'dhKpi', cards:'dhCards'}[what]); if(b) b.innerHTML = '<div class="dh-empty">Could not show this block: ' + E(e.message) + '</div>'; } }
  function errBox(r){ return '<div class="dh-empty">' + E(r && r.error || 'Loading…') + ' <a class="dh-b" onclick="window.__dhLoad(true)">Try again</a></div>'; }

  /* ---------------- ① MY TASKS TODAY ---------------- */
  function appOf(r, id){ return (r.apps || []).filter(function(a){ return a.id === id; })[0] || {name:id, color:'#555'}; }
  function paintTasks(){
    var box = $('dhTasks'); if(!box) return;
    var r = ST.data.tasks;
    if(r && r.__tk && window.__tkPaintDash){ try{ window.__dhCounts = r.counts || {}; }catch(e){} window.__tkPaintDash(box, r, function(who){ ST.who = who; ST.data.tasks = null; load('tasks'); }, function(){ load('tasks', true); }); return; }   /* v484 */
    if(!r || !r.ok){ box.innerHTML = '<div class="dh-h"><h3><span class="dh-n">1</span>My tasks today</h3></div>' + errBox(r); return; }
    try{ window.__dhCounts = r.counts || {}; }catch(e){}   /* v481: app bar badges (homebar.js) */
    var list = r.items.filter(function(x){ return ST.appTab === 'all' || x.app === ST.appTab; });
    var od = r.items.filter(function(x){ return x.overdue; }).length;
    var whoName = r.who === r.me ? 'My' : ((r.people || []).filter(function(p){ return p.empId === r.who; })[0] || {name:r.who}).name + '’s';
    var h = '<div class="dh-h"><h3><span class="dh-n">1</span>' + E(whoName) + ' tasks today' + (od ? ' <span style="font-size:11px;font-weight:700;background:#fdecec;color:#DA1017;border-radius:10px;padding:2px 9px">' + od + ' overdue</span>' : '') + '</h3><div class="dh-f">' +
      ((r.people || []).length ? '<select class="dh-sel" id="dhWho"><option value="">Me</option>' + r.people.map(function(p){ return '<option value="' + E(p.empId) + '"' + (r.who === p.empId && r.who !== r.me ? ' selected' : '') + '>' + E(p.name) + '</option>'; }).join('') + '</select>' : '') +
      '<span class="s">from every app connected to the MIS</span></div></div>';
    h += '<div class="dh-f" style="margin-bottom:10px"><span class="dh-chip ' + (ST.appTab === 'all' ? 'on' : '') + '" data-tab="all">All <i>' + r.items.length + '</i></span>' +
      r.apps.filter(function(a){ return r.counts[a.id]; }).map(function(a){ return '<span class="dh-chip ' + (ST.appTab === a.id ? 'on' : '') + '" data-tab="' + E(a.id) + '"><span class="dh-dot" style="background:' + E(a.color) + '"></span>' + E(a.name) + ' <i>' + r.counts[a.id] + '</i></span>'; }).join('') + '</div>';
    if(!list.length) h += '<div class="dh-empty">Nothing due today 🎉</div>';
    var show = ST.showAll ? list : list.slice(0, 8);
    show.forEach(function(x){
      var a = appOf(r, x.app), tm = x.overdue ? '<span class="tm od">Overdue<br><span style="font-weight:600;font-size:10.5px">' + E(x.due.slice(8, 10) + '/' + x.due.slice(5, 7)) + '</span></span>' : '<span class="tm">' + E(x.time || 'Today') + '</span>';
      var btn = (x.app === 'mkt' ? '<a class="dh-b" data-close="' + E(x.k) + '" title="Leave the failed messages as they are — comes back only if more fail">✓ Close</a>' : '') +   /* v476b */
        (x.mobile ? '<a class="dh-b" href="tel:+91' + E(String(x.mobile).replace(/\D/g, '').slice(-10)) + '">📞 Call</a>' : '') +
        '<a class="dh-b' + (x.overdue ? ' r' : '') + '" data-open="' + E(x.app) + '" data-ref="' + E(x.ref || '') + '" data-k="' + E(x.k || '') + '" data-name="' + E(x.title || '') + '" data-m="' + E(x.mobile || '') + '">' + (ST.opened[x.k] ? 'Opened ✓' : 'Open') + (x.app === 'mis' ? '' : ' ↗') + '</a>';
      if(ST.opened[x.k]) x = Object.assign({}, x, {sub:'⏳ Opened in ' + a.name + ' — finish it there, it leaves this list when done', note:''});   /* v467 */
      h += '<div class="dh-t">' + tm + '<span class="dh-ab" style="background:' + E(a.color) + '">' + E(a.name) + '</span><div class="x"><b>' + E(x.title) + '</b><small>' + E(x.sub || '') + (x.note ? ' · ' + E(x.note) : '') + '</small></div>' + btn + '</div>';
    });
    if(list.length > 8) h += '<div class="dh-more" id="dhMore">' + (ST.showAll ? 'Show less ↑' : 'View all ' + list.length + ' →') + '</div>';
    var errs = Object.keys(r.errors || {}).filter(function(k){ return r.errors[k]; });
    if(errs.length) h += '<div class="dh-hint">Not reachable right now: ' + errs.map(function(k){ return E(appOf(r, k).name || k); }).join(', ') + ' — their tasks will appear when they answer.</div>';
    box.innerHTML = h;
    [].forEach.call(box.querySelectorAll('[data-tab]'), function(el){ el.onclick = function(){ ST.appTab = el.getAttribute('data-tab'); ST.showAll = false; paintTasks(); }; });
    if($('dhMore')) $('dhMore').onclick = function(){ ST.showAll = !ST.showAll; paintTasks(); };
    if($('dhWho')) $('dhWho').onchange = function(){ ST.who = this.value; ST.data.tasks = null; box.innerHTML = '<div class="dh-empty">Loading…</div>'; load('tasks'); };
    [].forEach.call(box.querySelectorAll('[data-close]'), function(el){ el.onclick = function(){ closeTask(el.getAttribute('data-close')); }; });
    [].forEach.call(box.querySelectorAll('[data-open]'), function(el){ el.onclick = function(){ openTask(el.getAttribute('data-open'), el.getAttribute('data-ref'), r, el.getAttribute('data-k'), el.getAttribute('data-name'), el.getAttribute('data-m')); }; });
  }
  /* v467 — the link into the app at that lead. The apps read these after #t=… (CRM v2.19, PathConnect v1.11, Marketing v1.9, Nakoda Sales v1.9.1).
     An app that is not updated yet just opens signed in at its normal first page. */
  function deepHash(app, k, ref, mobile){
    var p = String(k || '').split('|'), q = encodeURIComponent, m = String(mobile || '').replace(/\D/g, '').slice(-10);
    if(app === 'crm') return '&open=' + (p[1] === 'c' ? 'c' : 'p') + '&b=' + q(p[2] || '') + '&id=' + q(p[3] || ref || '') + (m ? '&q=' + m : '');
    if(app === 'pc')  return '&lead=' + q(p[1] || ref || '');
    if(app === 'mkt') return '&page=bulk' + (p[2] ? '&camp=' + q(p[2]) : '');
    if(app === 'sales') return p[0] === 'salescamp' ? '&page=camps' : '&lead=' + q(p[1] || ref || '');   /* Nakoda Sales v1.9.1: lead / sample visit → that lead · camp result → Camps */
    return '';
  }
  /* v476b — close a Marketing "messages failed" task (it is not a follow-up; Marketing keeps it while any message is failed) */
  function closeTask(k){
    var r = ST.data.tasks; if(!r || !r.items) return;
    var x = r.items.filter(function(i){ return i.k === k; })[0]; if(!x) return;
    var keep = r.items; r.items = r.items.filter(function(i){ return i.k !== k; }); r.counts.all = r.items.length; r.counts[x.app] = Math.max(0, (r.counts[x.app] || 1) - 1); paintTasks();
    try{ if(window.toast) window.toast('✓ ' + (x.title || 'Task') + ' — closed'); }catch(e){}
    fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action:'fu', op:'close', token:tok(), data:{k:k}}), redirect:'follow'})
      .then(function(q){ return q.json(); }).catch(function(){ return null; }).then(function(res){
        if(!res || !res.ok){ r.items = keep; r.counts.all = keep.length; paintTasks(); try{ if(window.toast) window.toast('Not closed — ' + ((res && res.error) || 'try again'), true); }catch(e){} return; }
        save();
      });
  }
  window.__dhOpenLink = function(app, k, ref, mobile, url){ if(url) window.open(url + '#t=' + encodeURIComponent(tok()) + deepHash(app, k, ref, mobile), '_blank'); };   /* v476: Follow-ups page uses it */
  function openTask(app, ref, r, k, name, mobile){
    if(app === 'acc' && window.__accOpen){   /* v489: Nakoda Accounts bill → approval sheet inside the MIS (accappr.js) */
      var it = (r.items || []).filter(function(i){ return i.k === k; })[0] || {app:'acc', ref:ref, k:k, title:name};
      window.__accOpen(it, function(){ var pre = 'acc|' + ref + '|'; r.items = (r.items || []).filter(function(i){ return String(i.k || '').indexOf(pre) !== 0; }); paintTasks(); }, function(){ load('tasks', true); }); return; }
    if(app === 'mis'){ if(typeof window.go === 'function') window.go('tasks'); return; }
    var u = (r.urls || {})[app];
    if(!u && (app === 'crm' || app === 'pc' || app === 'mkt')){ window.__fuFocus = {app:app, ref:ref || '', k:k || '', name:name || ''}; if(typeof window.go === 'function') window.go('taskmon'); return; }   /* no link known yet: v466 Follow-ups page with only this lead */
    if(!u) return;
    window.open(u + '#t=' + encodeURIComponent(tok()) + deepHash(app, k, ref, mobile), '_blank');
    if(k){ ST.opened[k] = Date.now(); ST.lastFresh = 0; paintTasks(); }   /* v476: coming back = fresh at once */
  }
  /* v476 — every time the MIS comes back on screen (other tab, other app, phone unlocked) and every 90 s while the Dashboard
     is open: My tasks is asked FRESH (the server asks the apps again, at most every 45 s). A task the doer finished in
     the app is gone → message “✓ … done in …”. */
  function dashOn(){ var b = $('dhTasks'); return signedIn() && !document.hidden && b && b.offsetParent !== null; }
  function recheck(){
    if(ST.rechecking || !dashOn() || Date.now() - (ST.lastFresh || 0) < 40000) return;
    ST.rechecking = 1; ST.lastFresh = Date.now();
    var before = {}; ((ST.data.tasks && ST.data.tasks.items) || []).forEach(function(x){ before[x.k] = x; });
    var body = {op:'tasks', fresh:true}; if(ST.who) body.who = ST.who;
    post(body).then(function(r){
      ST.rechecking = 0;
      if(!r || !r.ok) return;
      ST.data.tasks = r; ST.at.tasks = Date.now(); save();
      var have = {}; (r.items || []).forEach(function(x){ have[x.k] = 1; });
      var gone = Object.keys(before).filter(function(k){ return !have[k] && before[k].app && before[k].app !== 'mis'; });   /* v484: only app tasks (Task system rows have no app) */
      Object.keys(ST.opened).forEach(function(k){ if(!have[k] || Date.now() - ST.opened[k] > 1800000) delete ST.opened[k]; });
      if(gone.length && typeof window.toast === 'function') try{
        var g0 = before[gone[0]], an = appOf(r, g0.app).name;
        window.toast(gone.length === 1 ? '✓ ' + (g0.title || 'Task') + ' — done in ' + an + ' · removed' : '✓ ' + gone.length + ' tasks done in the apps — removed from My tasks');
      }catch(e){}
      paintTasks();
    }, function(){ ST.rechecking = 0; });
  }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(recheck, 400); });
  window.addEventListener('focus', function(){ setTimeout(recheck, 400); });
  setInterval(recheck, 90000);

  /* ---------------- ③ KRA & KPI ---------------- */
  function periodChips(kind){
    return [['today','Today'],['week','Week'],['month','Month']].map(function(p){ return '<span class="dh-chip ' + (ST.period[kind] === p[0] ? 'on' : '') + '" data-per="' + kind + ':' + p[0] + '">' + p[1] + '</span>'; }).join('');
  }
  function cell(v){
    if(!v) return '<td class="dh-na">—</td>';
    if(!v[1]) return '<td><b>' + num(v[0]) + '</b></td>';
    var p = pct(v[0], v[1]);
    return '<td><span class="dh-pb"><i style="width:' + Math.min(p, 100) + '%;background:' + col(p) + '"></i></span><b style="color:' + col(p) + '">' + p + '%</b><div class="dh-sub">' + num(v[0]) + ' / ' + num(v[1]) + '</div></td>';
  }
  /* ---------------- v476 KRA & KPI (work done · on time · not done · late) ---------------- */
  function scCol(v){ return v == null ? '#9aa0a6' : v >= 90 ? '#1a7f37' : v >= 60 ? '#c78a00' : '#DA1017'; }
  function scLab(v){ if(v == null) return ''; var g = window.__kwGrades; if(g && g.length){ g = g.slice().sort(function(a, b){ return b.min - a.min; }); for(var i = 0; i < g.length; i++) if(v >= g[i].min) return g[i].l; return g[g.length - 1].l; } return v >= 90 ? 'Excellent' : v >= 75 ? 'Good' : v >= 60 ? 'Average' : 'Poor'; }   /* v498: grades from ⚖ KRA weights */
  function pbar(p, c){ return '<span class="dh-pb"><i style="width:' + Math.min(100, Math.max(0, p)) + '%;background:' + c + '"></i></span>'; }
  function kCells(x){
    if(!x.given) return '<td class="dh-na L" colspan="4">' + (x.att == null ? '—' : 'not in any work system — attendance only') + '</td>';
    var dp = pct(x.done, x.given), op = pct(x.onTime, x.given), nd = 100 - dp, lt = pct(x.done - x.onTime, x.given);
    return '<td>' + pbar(dp, col(dp)) + '<b style="color:' + col(dp) + '">' + dp + '%</b><div class="dh-sub">' + num(x.done) + ' of ' + num(x.given) + '</div></td>' +
      '<td>' + pbar(op, col(op)) + '<b style="color:' + col(op) + '">' + op + '%</b><div class="dh-sub">' + num(x.onTime) + ' on time</div></td>' +
      '<td><b style="color:' + (nd > 10 ? '#DA1017' : '#1a7f37') + '">' + nd + '%</b><div class="dh-sub">' + num(x.given - x.done) + ' not done</div></td>' +
      '<td><b style="color:' + (lt > 10 ? '#DA1017' : '#1a7f37') + '">' + lt + '%</b><div class="dh-sub">' + num(x.done - x.onTime) + ' late</div></td>';
  }
  function chips(x){ return (x.systems || []).length ? x.systems.map(function(s){ return '<span class="dh-ab" style="background:' + E(s.color) + ';width:auto;padding:3px 7px;margin:1px 3px 1px 0;display:inline-block">' + E(s.name) + '</span>'; }).join('') : '<span class="dh-sub">Attendance only</span>'; }
  function attCell(x){ return x.att == null ? '<td class="dh-na">—</td>' : '<td>' + pbar(x.att, col(x.att)) + '<b>' + x.att + '%</b><div class="dh-sub">' + num(x.attDays ? x.attDays[0] : '') + (x.attDays ? ' / ' + x.attDays[1] + ' days' : '') + '</div></td>'; }
  function finCell(v){ return '<td style="text-align:left">' + (v == null ? '<span class="dh-na">—</span>' : '<span class="dh-sc" style="background:' + scCol(v) + '">' + v + '</span> <b style="font-size:11.5px;color:' + scCol(v) + '">' + scLab(v) + '</b>') + '</td>'; }
  function sysDetail(x, span){
    if(!(x.systems || []).length) return '';
    return '<tr class="dh-det"><td colspan="' + span + '" class="L" style="background:#fafbfd;white-space:normal">' + x.systems.map(function(s){
      return '<span style="display:inline-block;margin:3px 14px 3px 0"><span class="dh-dot" style="background:' + E(s.color) + '"></span> <b>' + E(s.name) + '</b>: given ' + num(s.given) + ' · done ' + num(s.done) + ' · on time ' + num(s.onTime) + ' · not done yet ' + num(s.pending) + '</span>'; }).join('') + '</td></tr>';
  }
  function paintKpi2(box, r, head){ if(r && r.grades) window.__kwGrades = r.grades; 
    ST.kOpen = ST.kOpen || {}; ST.kDet = ST.kDet || {};
    var h = head, P = r.people || {}, span = 11;
    if(!r.rows.length){ box.innerHTML = h + '<div class="dh-empty">Nobody to show for this filter.</div>'; bindKpi(box); return; }
    var th = '<tr><th class="k0">#</th><th class="L k1">Person</th><th class="L">Systems</th><th>KRA ① All work done</th><th>KRA ② On time</th><th>KPI · Not done</th><th>KPI · Late</th><th>Attendance</th><th>Own</th><th>Team</th><th class="L">Final</th></tr>';
    var body = '';
    r.rows.forEach(function(x, i){
      var c = AV[i % AV.length], hasT = (x.team || []).length, open = ST.kOpen[x.empId];
      body += '<tr data-kp="' + E(x.empId) + '" class="' + (x.empId === r.me ? 'me' : '') + '" style="cursor:pointer"><td class="k0" style="font-weight:800;color:#9aa0a6">#' + x.rank + '</td>' +
        '<td class="L k1"><span class="dh-av" style="background:' + c[0] + ';color:' + c[1] + '">' + ini(x.name) + '</span><span class="dh-nm">' + E(x.name) + (hasT ? ' <span data-kt="' + E(x.empId) + '" style="color:#DA1017">' + (open ? '▴' : '▾') + '</span>' : '') +
        '<small>' + E(x.role) + (x.branch ? ' · ' + E(x.branch) : '') + (hasT ? ' · team of ' + x.team.length : '') + '</small></span></td>' +
        '<td class="L" style="white-space:normal;min-width:120px">' + chips(x) + '</td>' + kCells(x) + attCell(x) +
        '<td><b>' + (x.own == null ? '—' : x.own) + '</b></td>' +
        '<td>' + (x.teamScore == null ? '<span class="dh-na">—</span>' : '<b style="color:' + scCol(x.teamScore) + '">' + x.teamScore + '</b><div class="dh-sub">avg of ' + x.team.length + '</div>') + '</td>' + finCell(x.final) + '</tr>';
      if(ST.kDet[x.empId]) body += sysDetail(x, span);
      if(hasT && open){
        x.team.map(function(id){ return P[id]; }).filter(Boolean).sort(function(a, b){ return (b.final == null ? -1 : b.final) - (a.final == null ? -1 : a.final); }).forEach(function(m){
          body += '<tr class="tm"><td class="k0"></td><td class="L k1"><span style="color:#bbb;margin:0 6px 0 10px">└</span><span class="dh-nm">' + E(m.name) + '<small>team · ' + E(m.role) + '</small></span></td><td class="L" style="white-space:normal">' + chips(m) + '</td>' +
            kCells(m) + attCell(m) + '<td><b>' + (m.own == null ? '—' : m.own) + '</b></td><td class="dh-na">—</td>' + finCell(m.final) + '</tr>';
        });
      }
    });
    h += '<div class="dh-kbox"><table class="dh-tb"><thead>' + th + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="dh-sub" style="margin-top:6px">' + r.rows.length + ' people · scroll inside the box</div>' +
      '<div class="dh-hint"><b>Best first.</b> Score out of 100 — higher is better: <b style="color:#1a7f37">90+ Excellent</b> · <b style="color:#c78a00">75–89 Good · 60–74 Average</b> · <b style="color:#DA1017">below 60 Poor</b>.<br>' +
      '<b>Work given</b> = every task / follow-up / visit due in the period (+ older ones still open) from every system the person works in. ' +
      '<b>KRA ①</b> done ÷ given · <b>KRA ②</b> done by its date ÷ given · <b>KPI</b> not done = given − done · late = done after its date. ' +
      '<b>Own</b> = 40% done + 40% on time + 20% attendance (no work system → attendance only). <b>Final</b> = 50% own + 50% team for a manager (team = staff whose <i>Reports to</i> is them; tap ▾). ' +
      'Tap a person for each system’s numbers. A new app counts by itself as soon as the MIS reads its tasks.' +
      (r.since ? ' Counting since <b>' + E(r.since) + '</b>.' : '') + (r.period ? ' ' + E(r.period.from) + ' → ' + E(r.period.to) : '') + '</div>';
    box.innerHTML = h; bindKpi(box);
    [].forEach.call(box.querySelectorAll('[data-kt]'), function(el){ el.onclick = function(ev){ ev.stopPropagation(); var id = el.getAttribute('data-kt'); ST.kOpen[id] = !ST.kOpen[id]; paintKpi(); }; });
    [].forEach.call(box.querySelectorAll('[data-kp]'), function(el){ el.onclick = function(){ var id = el.getAttribute('data-kp'); ST.kDet[id] = !ST.kDet[id]; paintKpi(); }; });
    ST.csv = function(){
      var lines = [['Rank','Person','Role','Branch','Systems','Work given','Done','On time','Not done yet','KRA1 done %','KRA2 on time %','KPI not done %','KPI late %','Attendance %','Own','Team','Final','Rating']];
      r.rows.forEach(function(x){ var g = x.given; lines.push([x.rank, x.name, x.role, x.branch, (x.systems || []).map(function(s){ return s.name; }).join(' + ') || 'Attendance only', g, x.done, x.onTime, x.pending,
        g ? pct(x.done, g) : '', g ? pct(x.onTime, g) : '', g ? 100 - pct(x.done, g) : '', g ? pct(x.done - x.onTime, g) : '', x.att == null ? '' : x.att, x.own == null ? '' : x.own, x.teamScore == null ? '' : x.teamScore, x.final == null ? '' : x.final, scLab(x.final)]); });
      var csv = lines.map(function(l){ return l.map(function(c){ return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv'})); a.download = 'KRA-KPI-' + (r.period ? r.period.from + '-to-' + r.period.to : 'export') + '.csv'; a.click();
    };
  }
  /* v481 — KRA & KPI on the Dashboard = ONE row (like Attendance): 🏆, Excellent count, top performers with photo, my score ring */
  function paintKpiRow(box, r){
    var rows = r.rows || [], ex = rows.filter(function(x){ return x.final != null && x.final >= 90; }).length, me = r.mine || null;
    var top = rows.filter(function(x){ return x.final != null; }).slice(0, 5);
    var avc = function(p){ var c = AV[(String(p.empId).length + String(p.name).charCodeAt(0)) % AV.length], ph = String(p.photo || '');
      return '<span class="dh-av" style="background:' + c[0] + ';color:' + c[1] + ';width:30px;height:30px;border-radius:50%;margin:0;overflow:hidden;position:relative">' + (ph ? '<img src="' + E(ph) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">' : '') + ini(p.name) + '</span>'; };
    var ring = function(v){ var s = 54, rr = 22, c = 2 * Math.PI * rr, d = v == null ? 0 : c * Math.min(100, v) / 100, k = scCol(v);
      return '<svg width="54" height="54"><circle cx="27" cy="27" r="22" fill="none" stroke="#eef0f4" stroke-width="5"/><circle cx="27" cy="27" r="22" fill="none" stroke="' + k + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + d + ' ' + c + '" transform="rotate(-90 27 27)"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="800" fill="' + k + '">' + (v == null ? '—' : v) + '</text></svg>'; };
    box.innerHTML = '<div class="dh-krow" id="dhKrow" role="button" tabindex="0"><div class="dh-kic">🏆</div><div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:16px">KRA &amp; KPI</b>' +
      '<span style="background:#e8f6ee;color:#1a7f37;border-radius:8px;padding:1px 8px;font-weight:700;font-size:11.5px">' + ex + ' Excellent</span><span style="color:#888;font-size:12px">· ' + E(r.period && r.period.key === 'month' ? 'this month' : (r.period ? r.period.key : '')) + '</span></div>' +
      '<div class="dh-ktop">' + (top.length ? '<span style="color:#888;font-weight:700;font-size:12px">Top:</span>' + top.map(function(p){ return '<span class="dh-kp" data-who="' + E(p.empId) + '">' + avc(p) + '<b>' + E(String(p.name).split(' ')[0].charAt(0) + String(p.name).split(' ')[0].slice(1).toLowerCase()) + '</b><i style="background:' + scCol(p.final) + '">' + p.final + '</i></span>'; }).join('') : '<span style="color:#888;font-size:12px">No scores yet</span>') + '</div></div>' +
      (me ? '<div style="text-align:center">' + ring(me.final) + '<div style="color:#888;font-size:11px;font-weight:700">My score' + (me.rankAll ? ' · #' + me.rankAll : '') + '</div></div>' : '') + '<span style="color:#DA1017;font-weight:900;font-size:24px">›</span></div>';
    box.style.padding = '0'; box.style.background = 'transparent'; box.style.border = '0'; box.style.boxShadow = 'none';
    var go = function(){ if(typeof window.go === 'function') window.go('kra'); };
    var row = $('dhKrow'); if(row){ row.onclick = go; row.onkeydown = function(ev){ if(ev.key === 'Enter') go(); }; }
    [].forEach.call(box.querySelectorAll('[data-who]'), function(el){ el.onclick = function(ev){ ev.stopPropagation(); if(window.openKraPerson) window.openKraPerson(el.getAttribute('data-who')); else go(); }; });
  }
  function paintKpi(){
    var box = $('dhKpi'); if(!box) return;
    var r = ST.data.kpi;
    var head = '<div class="dh-h"><h3><span class="dh-n">3</span>' + (r && r.scope === 'me' ? 'My KRA &amp; KPI' : 'KRA &amp; KPI — every person') + '</h3><div class="dh-f">' + periodChips('kpi');
    if(r && r.ok && r.scope !== 'me'){
      head += '<select class="dh-sel" id="dhRole"><option value="">All roles</option>' + (r.roles || []).map(function(x){ return '<option' + (ST.role === x ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('') + '</select>' +
        '<span class="dh-chip ' + (ST.all ? 'on' : '') + '" id="dhAll">' + (ST.all ? 'All staff' : 'App users') + '</span><span class="dh-chip" id="dhCsv">⬇ Excel</span>';
    }
    head += '</div></div>';
    if(!r || !r.ok){ box.innerHTML = head + errBox(r); bindKpi(box); return; }
    if(r.v === 2) return paintKpiRow(box, r);   /* v481: one row like Attendance — tap → KRA & KPI tab (kra.js) */
    if(r.v === 2){ head = head.replace(/<span class="dh-chip[^"]*" id="dhAll">[^<]*<\/span>/, ''); return paintKpi2(box, r, head); }   /* v476 */
    var groups = r.groups.filter(function(g){ return g.ok && g.metrics.length; }), bad = r.groups.filter(function(g){ return !g.ok; });
    var h = head;
    if(bad.length && r.scope !== 'me') h += '<div class="dh-warn">Not connected yet: ' + bad.map(function(g){ return '<b>' + E(g.name) + '</b>'; }).join(', ') + ' — deploy its new version with kpiFeed (see README). Its columns appear by themselves.</div>';
    if(!r.rows.length){ box.innerHTML = h + '<div class="dh-empty">No numbers for this period yet.</div>'; bindKpi(box); return; }
    if(r.scope === 'me' && r.rows.length === 1){
      var me = r.rows[0], items = '';
      groups.forEach(function(g){ g.metrics.forEach(function(m){ var v = me.v[g.id + '.' + m.id]; if(!v) return;
        var p = v[1] ? pct(v[0], v[1]) : null;
        items += '<div><div class="r"><span><span class="dh-dot" style="background:' + E(g.color) + '"></span> ' + E(g.name) + ' · ' + E(m.label) + '</span><b style="color:' + (p == null ? '#2b2b2b' : col(p)) + '">' + (p == null ? num(v[0]) : p + '% <span class="dh-sub">' + num(v[0]) + ' / ' + num(v[1]) + '</span>') + '</b></div>' +
          (p == null ? '' : '<div class="bar"><i style="width:' + Math.min(p, 100) + '%;background:' + col(p) + '"></i></div>') + '</div>'; }); });
      h += '<div style="font-size:12px;color:#686868;margin-bottom:10px">KRA: ' + E(me.kra || '—') + '</div><div class="dh-my">' + (items || '<div class="dh-empty">No numbers yet</div>') + '</div>' +
        (me.score != null ? '<div style="display:flex;justify-content:space-between;align-items:center;background:#f7f8fa;border-radius:10px;padding:10px 12px;margin-top:12px"><b>My score</b><span class="dh-sc" style="background:' + col(me.score) + '">' + me.score + '</span></div>' : '');
      box.innerHTML = h; bindKpi(box); return;
    }
    var t1 = '<tr><th></th><th></th>' + groups.map(function(g){ return '<th class="ap" colspan="' + g.metrics.length + '" style="background:' + E(g.color) + '">' + E(g.name) + '</th>'; }).join('') + '<th></th></tr>';
    var t2 = '<tr><th class="L">Person</th><th class="L">KRA</th>' + groups.map(function(g){ return g.metrics.map(function(m){ return '<th>' + E(m.label) + '</th>'; }).join(''); }).join('') + '<th>Score</th></tr>';
    var body = r.rows.map(function(x, i){
      var c = AV[i % AV.length];
      return '<tr><td class="L"><span class="dh-av" style="background:' + c[0] + ';color:' + c[1] + '">' + ini(x.name) + '</span><span class="dh-nm">' + E(x.name) + '<small>' + E(x.role) + ' · ' + E(x.branch) + '</small></span></td><td class="dh-kra">' + E(x.kra || '—') + '</td>' +
        groups.map(function(g){ return g.metrics.map(function(m){ return cell(x.v[g.id + '.' + m.id]); }).join(''); }).join('') +
        '<td>' + (x.score == null ? '<span class="dh-na">—</span>' : '<span class="dh-sc" style="background:' + col(x.score) + '">' + x.score + '</span>') + '</td></tr>';
    }).join('');
    h += '<div class="dh-tw"><table class="dh-tb"><thead>' + t1 + t2 + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="dh-hint">— = not part of this person’s work. % = achieved ÷ target (targets come from each app: CRM calls/day, PathConnect calls &amp; meetings/week, Nakoda Sales visits/day; MIS: tasks done on time, attendance Mon–Sat). Score = average of the % columns (weights per role: MIS sheet tab <b>Dash_KRA</b>). ' + (r.period ? E(r.period.from) + ' → ' + E(r.period.to) : '') + '</div>';
    box.innerHTML = h; bindKpi(box);
    ST.csv = function(){
      var lines = [['Person','Role','Branch','KRA'].concat([].concat.apply([], groups.map(function(g){ return g.metrics.map(function(m){ return g.name + ' ' + m.label; }); }))).concat(['Score'])];
      r.rows.forEach(function(x){ lines.push([x.name, x.role, x.branch, x.kra].concat([].concat.apply([], groups.map(function(g){ return g.metrics.map(function(m){ var v = x.v[g.id + '.' + m.id]; return v ? (v[1] ? v[0] + ' / ' + v[1] + ' (' + pct(v[0], v[1]) + '%)' : v[0]) : ''; }); }))).concat([x.score == null ? '' : x.score])); });
      var csv = lines.map(function(l){ return l.map(function(c){ return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv'})); a.download = 'KRA-KPI-' + (r.period ? r.period.from + '-to-' + r.period.to : 'export') + '.csv'; a.click();
    };
  }
  function bindKpi(box){
    [].forEach.call(box.querySelectorAll('[data-per]'), function(el){ el.onclick = function(){ var p = el.getAttribute('data-per').split(':'); ST.period[p[0]] = p[1]; ST.data[p[0]] = null; $(p[0] === 'kpi' ? 'dhKpi' : 'dhCards').innerHTML = '<div class="dh-empty">Loading…</div>'; load(p[0]); }; });
    if($('dhRole')) $('dhRole').onchange = function(){ ST.role = this.value; load('kpi'); };
    if($('dhAll')) $('dhAll').onclick = function(){ ST.all = !ST.all; load('kpi'); };
    if($('dhCsv')) $('dhCsv').onclick = function(){ if(ST.csv) ST.csv(); };
  }

  /* ---------------- ④ CARD SENDING PER BRANCH ---------------- */
  function paintCards(){
    /* v459 — every person sees ALL branches; only the 5 card columns; Total row lines up under each column;
       the person's own branch has an orange edge. (Bulk / Marketing / Active columns removed, asked 7 Nov.) */
    var box = $('dhCards'); if(!box) return;
    var r = ST.data.cards, phone = window.innerWidth < 700;
    var h = '<div class="dh-h"><h3><span class="dh-n">4</span>' + (phone ? 'Card sending — all branches' : 'Membership card sending — per branch') + '</h3><div class="dh-f">' + periodChips('cards') + '</div></div>';
    if(!r || !r.ok){ box.innerHTML = h + errBox(r); bindKpi(box); return; }
    if(!r.rows.length){ box.innerHTML = h + '<div class="dh-empty">No card activity in this period.</div>'; bindKpi(box); return; }
    var mine = String((window.S && S.user && S.user.Branch) || r.myBranch || '');
    var anyT = r.rows.some(function(x){ return x.target; }), T = {issued:0, sent:0, failed:0, notSent:0, target:0};
    function rate(sent, issued, bar){ if(!issued) return '<span class="dh-na">—</span>'; var p = Math.min(100, pct(sent, issued));
      return (bar ? '<span class="dh-pb"><i style="width:' + p + '%;background:' + col(p) + '"></i></span>' : '') + '<b style="color:' + col(p) + '">' + p + '%</b>'; }
    var rows = r.rows.map(function(x){
      T.issued += x.issued; T.sent += x.sent; T.failed += x.failed; T.notSent += x.notSent; T.target += x.target || 0;
      var tp = x.target ? pct(x.issued, x.target) : null;
      return '<tr class="' + (x.branchId === mine ? 'dh-mine' : '') + '"><td class="L"><b>' + E(x.branch) + '</b></td><td class="R"><b>' + num(x.issued) + '</b></td><td class="R">' + num(x.sent) + '</td>' +
        '<td class="R" style="color:' + (x.failed ? '#DA1017' : '#9aa0a6') + ';font-weight:' + (x.failed ? 700 : 400) + '">' + num(x.failed) + '</td>' +
        '<td class="R" style="color:' + (x.notSent ? '#c78a00' : '#9aa0a6') + ';font-weight:' + (x.notSent ? 700 : 400) + '">' + num(x.notSent) + '</td>' +
        '<td class="' + (phone ? 'R' : 'L') + '">' + rate(x.sent, x.issued, !phone) + '</td>' +
        (anyT ? '<td class="R">' + (x.target || '—') + '</td><td class="' + (phone ? 'R' : 'L') + '">' + (tp == null ? '<span class="dh-na">—</span>' : (phone ? '' : '<span class="dh-pb"><i style="width:' + Math.min(tp, 100) + '%;background:' + col(tp) + '"></i></span>') + '<b style="color:' + col(tp) + '">' + tp + '%</b>') + '</td>' : '') + '</tr>';
    }).join('');
    rows += '<tr class="dh-tot"><td class="L">Total</td><td class="R">' + num(T.issued) + '</td><td class="R">' + num(T.sent) + '</td><td class="R" style="color:#DA1017">' + num(T.failed) + '</td>' +
      '<td class="R" style="color:#c78a00">' + num(T.notSent) + '</td><td class="' + (phone ? 'R' : 'L') + '">' + rate(T.sent, T.issued, false) + '</td>' +
      (anyT ? '<td class="R">' + num(T.target) + '</td><td class="' + (phone ? 'R' : 'L') + '">' + (T.target ? '<b style="color:' + col(pct(T.issued, T.target)) + '">' + pct(T.issued, T.target) + '%</b>' : '—') + '</td>' : '') + '</tr>';
    var ncol = 5 + (anyT ? 2 : 0);
    var head = phone
      ? '<tr><th class="L">Branch</th><th class="R">Issued</th><th class="R">Sent</th><th class="R">Failed</th><th class="R">Not sent</th><th class="R">Rate</th>' + (anyT ? '<th class="R">Target</th><th class="R">vs</th>' : '') + '</tr>'
      : '<tr><th></th><th class="ap" colspan="' + ncol + '" style="background:#DA1017">Membership cards</th></tr>' +
        '<tr><th class="L">Branch</th><th class="R">Cards issued</th><th class="R">Sent</th><th class="R">Failed</th><th class="R">Not sent yet</th><th class="L">Send rate</th>' + (anyT ? '<th class="R">Target</th><th class="L">vs target</th>' : '') + '</tr>';
    h += '<div class="dh-tw"><table class="dh-tb dh-ctb"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="dh-hint">Cards issued = new cards made in the period · Sent = card sent on WhatsApp · Failed = refused by WhatsApp · Not sent yet = issued, never sent · Send rate = sent ÷ issued. ' +
      (mine ? '<b>Your branch</b> has an orange edge. ' : '') + (anyT ? '' : 'Targets: fill <b>cardsPerMonth</b> per branch in the MIS sheet tab <b>Dash_CardTargets</b>. ') + (r.period ? E(r.period.from) + ' → ' + E(r.period.to) : '') + '</div>';
    box.innerHTML = h; bindKpi(box);
  }

  /* ---------------- start ---------------- */
  window.__dhReloadTasks = function(){ load('tasks', true); };
  window.__dhReloadTasksSoft = function(){ load('tasks'); };   /* v487: something changed in the Task system → reload (apps not asked again) */
  window.__dhLoad = function(fresh){ loadAll(fresh); };
  function tick(){
    if(!signedIn()){ ['dhTasks','dhKpi','dhCards'].forEach(function(id){ var el = $(id); if(el) el.style.display = 'none'; }); return; }
    if(!place()) return;
    ['dhTasks','dhKpi','dhCards'].forEach(function(id){ var el = $(id); if(el) el.style.display = ''; });
    var t = tok();
    if(t !== ST.lastTok){
      if(ST.data.__tok !== t){ ST.data = {__tok:t}; save(); }     /* never show another person's numbers */
      ST.lastTok = t; ST.who = '';
      if(!ST.data.tasks && window.__tkCached){ var c0 = window.__tkCached(); if(c0) ST.data.tasks = c0; }   /* v486 speed: last list on this phone shows at once */
      paint('tasks'); paint('kpi'); paint('cards');
      load('tasks'); ST.at.kpi = Math.max(ST.at.kpi || 0, Date.now() - 596000); ST.at.cards = Math.max(ST.at.cards || 0, Date.now() - 596000);   /* v461: KRA & KPI and card sending follow ~4 s later */
    }
    var b = branchPick(); if(b !== ST.branch){ if(ST.branch !== undefined){ load('kpi'); load('cards'); } ST.branch = b; }
    if(Date.now() - (ST.at.tasks || 0) > 300000) load('tasks');
    if(Date.now() - (ST.at.kpi || 0) > 600000) load('kpi');
    if(Date.now() - (ST.at.cards || 0) > 600000) load('cards');
  }
  function init(){
    css();
    document.addEventListener('click', function(e){ var t = e.target; if(t && (t.id === 'dashRefresh' || (t.closest && t.closest('#dashRefresh')))) loadAll(true); }, true);
    tick(); setInterval(tick, 1500);
    setInterval(function(){ if(signedIn() && tok() !== ST.lastTok) tick(); }, 150);   /* v486 speed: start loading right after login (was up to 1.5 s later) */
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
