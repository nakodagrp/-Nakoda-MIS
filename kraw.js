/* ==== kraw.js ============================================================= */
/* ============================================================================================
 *  Nakoda MIS — ⚖ KRA WEIGHTS (only the MIS admin sees this tab)                     kraw.js   v503 (counted from: type-and-search, several numbers added up, wanted numbers that connect by themselves, Wanted numbers card) · v501 (final layout: parts list + edit panel beside it, wider grades, preview 3 columns + warning) · v499b (instant: saved copy at once, fast kwGet + background kwPeople, optimistic Save, prefetch after login; v498)
 *  · Edit weights — per role: parts (name · counted from · target · weight %), MIS roles, managers own/team,
 *    starts-from month, grades. Save only when every role totals 100 %. Live preview with real numbers.
 *  · All roles — the overview table + Copy table / Copy for WhatsApp.   · Change history — who changed what.
 *  Backend: 45_DashHub 'dhub' ops kwMe / kwGet / kwSave (56_KraWeights.gs). Scores: 52_WorkKra.gs. Loads after kra.js.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {};
  var W = {tab:'edit', data:null, draft:null, sel:'', prev:'', busy:false, saving:false, err:'', admin:null, meTok:''};
  var LS = 'kw_cache_v1';
  function $(i){ return document.getElementById(i); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function post(b){ b.action = 'dhub'; b.token = tok(); return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow'}).then(function(r){ return r.json(); }); }
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function say(m, bad){ try{ if(typeof window.toast === 'function') return window.toast(m, bad ? 'error' : 'success'); }catch(e){} var t = $('kwToast'); if(!t){ t = document.createElement('div'); t.id = 'kwToast'; document.body.appendChild(t); } t.textContent = m; t.className = 'kw-toast' + (bad ? ' bad' : ''); clearTimeout(t._h); t._h = setTimeout(function(){ t.className = 'kw-toast hide'; }, 3500); }
  function lsGet(){ try{ var o = JSON.parse(localStorage.getItem(LS) || 'null'); return o && o.tok === tok() ? o.d : null; }catch(e){ return null; } }
  function lsPut(d){ try{ var s = JSON.stringify({tok:tok(), d:d}); if(s.length < 2500000) localStorage.setItem(LS, s); }catch(e){} }

  /* ---------- the same counting as 56_KraWeights.gs (for the live preview) ---------- */
  function units(){ var u = {}; ((W.data && W.data.catalog) || []).forEach(function(c){ u[c.src] = c.unit; }); return u; }
  function tgtOf(part){
    var n = Number(String(part.tgt == null ? '' : part.tgt).replace(/[^\d.]/g, '')); if(!(n > 0)) return 0;
    var P = W.data.period, fw = W.data.fullWd || 26;
    if(part.per === 'day') return n * P.workDays;
    return n * P.workDays / fw;
  }
  /* v503: several numbers per part + wanted numbers that connect by themselves (same rules as 56_KraWeights.gs) */
  function norm(t){ return String(t || '').toLowerCase().replace(/₹|rs\.?/g, '').replace(/[^a-z0-9]/g, '').replace(/s$/, ''); }
  function readable(src){ return String(src || '').split('.').slice(1).join('.').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function(m){ return m.toUpperCase(); }); }
  function srcsOf(x){ return (x.srcs && x.srcs.length) ? x.srcs : (x.src ? [{src:x.src, label:''}] : []); }
  function labIdx(){ if(W._li && W._liAt === W.data) return W._li; var L = {}; ((W.data && W.data.catalog) || []).forEach(function(c){ if(c.app === 'mis') return; (L[c.app] = L[c.app] || []).push({key:c.src, n:norm(c.label.split(' · ').slice(1).join(' · ') || c.label), i:norm(c.src.split('.').slice(1).join('.'))}); }); W._li = L; W._liAt = W.data; return L; }
  function resolve(e, U){
    var src = String((e && e.src) || ''); if(!src) return null; U = U || units();
    if(/^mis\./.test(src) || U[src]) return src;
    var app = src.split('.')[0], want = [norm(e.label), norm(src.split('.').slice(1).join('.'))].filter(function(x){ return x && x.length >= 3; }), hit = null;
    want = want.concat(want.map(function(w){ return w.replace(/pathconnect|digipath|pathoflex|nakoda|phlebo|sales|crm|marketing|app/g, ''); }).filter(function(w){ return w.length >= 3; }));
    (labIdx()[app] || []).some(function(m){ return want.some(function(w){ if(m.n === w || m.i === w || (m.i.length >= 5 && w.indexOf(m.i) === 0) || (w.length >= 5 && (m.n.indexOf(w) >= 0 || w.indexOf(m.n) >= 0) && m.n.length >= 5)){ hit = m.key; return true; } return false; }); });
    return hit;
  }
  function partOf(part, raw, U){
    var list = srcsOf(part), live = [], wait = [];
    list.forEach(function(e){ var k = resolve(e, U); if(k) live.push(k); else wait.push(e.label || String(e.src).split('.').slice(1).join('.').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function(m){ return m.toUpperCase(); })); });
    if(!live.length) return {pct:null, val:null, tgt:null, why:list.length ? 'waiting for the app to send “' + wait.join('”, “') + '”' : 'no number picked'};
    if(live.length > 1 && live.every(function(k){ return U[k] === 'work'; })){ raw = raw || {work:{}}; var seen = {}, wk = {work:{}}; live.forEach(function(k){ workOf(k, raw).by.forEach(function(t){ if(!seen[t]){ seen[t] = 1; wk.work[t] = raw.work[t]; } }); }); return work1(part, workOf('mis.done', wk), false); }
    if(live.length === 1 || live.some(function(k){ return /^mis\./.test(k) || U[k] === 'pct'; })) return part1(part, live[0], raw, U);
    raw = raw || {app:{}}; var val = 0, at = 0; live.forEach(function(k){ var v = (raw.app || {})[k]; if(v){ val += Number(v[0]) || 0; at += Number(v[1]) || 0; } });
    var tgt = tgtOf(part) || at; return {pct:tgt > 0 ? Math.max(0, Math.min(100, val * 100 / tgt)) : null, val:val, tgt:tgt || null, why:tgt > 0 ? '' : 'no target set'};
  }
  function part1(part, s, raw, U){
    s = String(s || ''); var pct = null, val = null, tgt = null, why = '';
    raw = raw || {app:{}};
    if(s === 'mis.att'){ if(raw.att == null) return {pct:null, val:null, tgt:null, why:'no attendance part (top role)', na:true}; pct = raw.att; val = raw.att + '%'; }
    else if(s === 'mis.team') return {pct:raw.team == null ? null : raw.team, val:raw.team, tgt:null, why:'team average is added after everyone is scored', team:true};
    else if(U[s] === 'work' || /^mis\.w\./.test(s) || WORK[s]) return work1(part, workOf(s, raw), s === 'mis.ontime');
    else {
      var unit = U[s], v = (raw.app || {})[s];
      if(!unit) why = 'the app does not send this number yet';
      else if(unit === 'pct'){ if(!v || !(Number(v[1]) > 0)) why = 'nothing to count yet'; else { val = Number(v[0]) || 0; tgt = Number(v[1]); pct = val * 100 / tgt; } }
      else { val = v ? (Number(v[0]) || 0) : 0; tgt = tgtOf(part) || (v ? Number(v[1]) || 0 : 0); if(!(tgt > 0)) why = 'no target set'; else pct = val * 100 / tgt; }
    }
    if(pct != null) pct = Math.max(0, Math.min(100, pct));
    return {pct:pct, val:val, tgt:tgt, why:why};
  }
  /* v506: work parts — on time 1 · late ½ (part.late) · not done 0; points = part % × weight, no number = 0 points (same as 56_KraWeights.gs) */
  var WORK = {'mis.tasks':['mis.task', 'tk'], 'mis.fu':'!', 'mis.done':'*', 'mis.ontime':'*'}, OWNT = {'mis.task':1, tk:1, 'tk.ck':1, 'tk.dl':1, phlebo:1};   /* v512b: FMS = every app job in My Tasks */
  function workOf(src, raw){ var Wk = (raw && raw.work) || {}, list = WORK[src]; if(list === '*') list = Object.keys(Wk).filter(function(t){ return t !== 'tk.ck' && t !== 'tk.dl'; }); else if(list === '!') list = Object.keys(Wk).filter(function(t){ return !OWNT[t]; }); else if(!list) list = /^mis\.w\./.test(src) ? [src.slice(6)] : [];
    var g = 0, d = 0, o = 0, by = []; list.forEach(function(t){ var x = Wk[t]; if(x && x.g){ g += x.g; d += x.d; o += x.o; by.push(t); } }); return {g:g, d:d, o:Math.min(o, d), by:by}; }
  function lateOf(part){ return part.late == null || part.late === '' ? 0.5 : Math.max(0, Math.min(1, Number(part.late))); }
  function work1(part, w, strict){ var L = strict ? 0 : lateOf(part); if(!w.g) return {pct:null, val:0, tgt:0, why:'nothing was due', work:{g:0, d:0, o:0, late:0, nd:0, L:L}};
    var late = w.d - w.o; return {pct:Math.max(0, Math.min(100, (w.o + late * L) * 100 / w.g)), val:w.d, tgt:w.g, why:'', work:{g:w.g, d:w.d, o:w.o, late:late, nd:w.g - w.d, L:L}}; }
  function scoreOf(pr, raw){
    var U = units(), tw = 0, parts = (pr.parts || []).map(function(part){ var w = Number(part.w) || 0, r = partOf(part, raw, U); r.w = w; r.name = part.name; if(!r.na) tw += w; return r; });
    if(!(tw > 0)) return {score:null, parts:parts};
    var sc = 0; parts.forEach(function(x){ x.pts = x.na ? null : Math.round((x.pct || 0) * x.w / tw * 10) / 10; if(!x.na) sc += (x.pct || 0) * x.w / tw; });
    return {score:Math.round(sc), parts:parts, hasTeam:parts.some(function(x){ return x.team; })};
  }
  function grades(){ return ((W.draft && W.draft.grades) || []).slice().sort(function(a, b){ return b.min - a.min; }); }
  function gradeOf(v){ if(v == null) return ''; var g = grades(); for(var i = 0; i < g.length; i++) if(v >= Number(g[i].min)) return g[i].l; return g.length ? g[g.length - 1].l : ''; }
  function colOf(v){ return v == null ? '#9aa0a6' : v >= 90 ? '#1a7f37' : v >= 60 ? '#c78a00' : '#DA1017'; }
  function total(pr){ return (pr.parts || []).reduce(function(a, x){ return a + (Math.round(Number(x.w)) || 0); }, 0); }
  function prof(){ var d = W.draft; if(!d) return null; var p = null; d.profiles.forEach(function(x){ if(x.id === W.sel) p = x; }); return p || d.profiles[0]; }
  /* v508: own KRA → KRA naming the person → role KRA → Default (same as 56_KraWeights kwProfileOf_) */
  function profileFor(x){ x = typeof x === 'object' && x ? x : {role:x}; var r = String(x.role || '').trim().toLowerCase(), id = String(x.empId || ''), def = null, hit = null, own = null, named = null;
    W.draft.profiles.forEach(function(p){ if(p.id === 'default') def = p; if(id && p.person && String(p.person.empId) === id) own = own || p; if(id && (p.people || []).some(function(z){ return String(z.empId) === id; })) named = named || p;
      if(!hit && !p.person && (p.roles || []).some(function(z){ return String(z).trim().toLowerCase() === r; })) hit = p; }); return own || named || hit || def; }
  function peopleOf(pr){ var L = ((W.data && W.data.people) || []).filter(function(x){ return profileFor(x) === pr; });
    if(pr.person && !L.length){ var st = staffOf(pr.person.empId); if(st) L = [{empId:st.empId, name:st.name, role:st.role, raw:null}]; } return L; }
  /* v509: staff = Employees sheet (kwGet) + everyone scored this month (kwPeople) — so the search works even before the new server code or from the saved copy */
  function staffAll(){ var m = {}, L = [];
    ((W.data && W.data.staff) || []).concat(((W.data && W.data.people) || []).map(function(x){ return {empId:x.empId, name:x.name, role:x.role, branch:x.branch}; })).forEach(function(z){ if(z && z.empId && !m[z.empId]){ m[z.empId] = 1; L.push(z); } });
    return L; }
  function staffOf(id){ return staffAll().filter(function(z){ return String(z.empId) === String(id); })[0] || null; }
  function initials(n){ return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function(w){ return w.charAt(0).toUpperCase(); }).join(''); }
  function fromOf(pr){ if(!pr || !pr.person) return null; return W.draft.profiles.filter(function(q){ return q.id === pr.person.from; })[0] || null; }
  function rolesKraOf(st){ return st ? profileFor({role:st.role}) : null; }
  function fmt(v){ if(v == null || v === '') return '—'; if(typeof v !== 'number') return E(v); var r = Math.round(v); return Math.abs(r) >= 1000 ? r.toLocaleString('en-IN') : String(Math.round(v * 10) / 10); }
  function dirty(){ return W.data && W.draft && JSON.stringify(W.draft) !== JSON.stringify(W.data.draft); }
  function monthName(ym){ var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return M[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4); }
  function addMonths(d10, n){ var y = +d10.slice(0, 4), m = +d10.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0') + '-01'; }

  function css(){
    if($('kwCss')) return;
    var s = document.createElement('style'); s.id = 'kwCss';
    s.textContent =
      '.kw-wrap{max-width:1500px}.kw-card{background:#fff;border:1px solid #e3e7ec;border-radius:14px;padding:14px;margin-bottom:12px}.kw-card h4{margin:0 0 10px;font-size:12px;color:#5b6675;letter-spacing:.05em;text-transform:uppercase}' +
      '.kw-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.kw-h h2{margin:0;font-size:20px}.kw-lock{font-size:12px;background:#f1eafd;color:#5b2fa8;border-radius:20px;padding:3px 10px;font-weight:700}' +
      '.kw-tabs{display:flex;gap:6px;margin:12px 0 14px;flex-wrap:wrap;align-items:center}.kw-tb{padding:7px 14px;border-radius:20px;border:1px solid #d5dbe3;font-size:13px;font-weight:700;cursor:pointer;background:#fff;color:#334}.kw-tb.on{background:#16202c;color:#fff;border-color:#16202c}' +
      '.kw-grid{display:grid;grid-template-columns:236px minmax(0,1fr) 330px;gap:14px;align-items:start}' +
      '.kw-gr{display:grid;grid-template-columns:minmax(0,1fr) 44px 10px 18px;gap:5px;align-items:center;margin-bottom:7px}' +
      '.kw-wrap2{display:grid;grid-template-columns:minmax(0,1fr);border:1px solid #e3e7ec;border-radius:14px;overflow:hidden;background:#fff}.kw-wrap2.ed{grid-template-columns:minmax(0,1fr) minmax(290px,350px)}.kw-wrap2.ed .kw-bar{display:none}.kw-wrap2.ed .kw-rw{font-size:17px;min-width:44px}' +
      '.kw-list{padding:12px;background:#f8fafb;min-width:0}.kw-row{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e3e7ec;border-radius:11px;padding:11px 13px;margin-bottom:7px;cursor:pointer}.kw-row:hover{border-color:#aab4c0}.kw-row.on{border:2px solid #2f6fdb;padding:10px 12px}' +
      '.kw-rn{flex:1;min-width:0}.kw-rn b{font-size:14.5px;display:block}.kw-rw{font-size:19px;font-weight:800;min-width:52px;text-align:right}.kw-tag{display:inline-block;border-radius:9px;padding:1px 7px;font-size:11px;font-weight:800;background:#fdecec;color:#b3261e;margin-left:2px}' +
      '.kw-drw{padding:16px;border-left:1px solid #e3e7ec;background:#fff;box-shadow:-8px 0 24px rgba(0,0,0,.05);min-width:0}.kw-dh{display:flex;align-items:center;gap:8px}.kw-dh b{flex:1;font-size:16px}.kw-back{display:none}' +
      '.kw-lb{font-size:11px;font-weight:800;color:#5b6675;margin:12px 0 5px;letter-spacing:.05em}.kw-srcs{border:1px solid #e3e7ec;border-radius:10px;max-height:230px;overflow:auto}.kw-srcs div{padding:7px 11px;font-size:13px;border-bottom:1px solid #f1f3f5;cursor:pointer}.kw-srcs div:hover{background:#f6f8fa}.kw-srcs .g{background:#f6f8fa;font-size:10.5px;font-weight:800;color:#7a8594;padding:4px 11px;cursor:default;position:sticky;top:0}.kw-srcs .on{background:#e8f1fe;color:#1d4fb8;font-weight:800}' +
      '.kw-ch{display:inline-block;border:1px solid #d5dbe3;border-radius:16px;padding:6px 11px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;background:#fff}.kw-ch.on{background:#16202c;color:#fff;border-color:#16202c}' +
      '.kw-st{width:40px;height:40px;border-radius:9px;border:1px solid #d5dbe3;font-size:20px;font-weight:800;background:#fff;cursor:pointer}' +
      '.kw-cols2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}.kw-h5{font-size:11.5px;font-weight:800;color:#5b6675;letter-spacing:.05em;margin-bottom:6px}' +
      '.kw-ban{display:flex;gap:12px;align-items:center;border-radius:12px;padding:11px 14px;font-weight:700;font-size:13.5px;margin-bottom:8px}.kw-ban.red{background:#fdecec;color:#b3261e}.kw-ban.yel{background:#fff4d6;color:#8a4b00}' +
      '.kw-apps{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.kw-ap{border:1px solid #e3e7ec;border-radius:10px;padding:7px 10px;background:#fff;max-width:340px}.kw-ap.need{border-color:#9aa5b1}.kw-ap b{display:block;font-size:13px}' +
      '.kw-wrap{overflow-x:auto}' +
      '.kw-sg{border:1px solid #e3e7ec;border-radius:10px;margin-top:6px;max-height:260px;overflow:auto}.kw-sg div{padding:7px 11px;font-size:13px;border-bottom:1px solid #f1f3f5;display:flex;justify-content:space-between;gap:8px;cursor:pointer}.kw-sg div:hover{background:#f6f8fa}.kw-sg .h{background:#f6f8fa;font-size:10.5px;font-weight:800;color:#7a8594;padding:4px 11px;cursor:default;position:sticky;top:0}.kw-sg .best{background:#e8f1fe}.kw-sg small{color:#7a8594;font-size:11px;white-space:nowrap}' +
      '.kw-none{background:#fff8ee;border:1.5px dashed #e0b060;border-radius:10px;padding:9px 11px;margin-top:8px;font-size:13px}' +
      '.kw-cmb{border:1px solid #e3e7ec;border-radius:10px;padding:7px 9px;display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:13px}.kw-cmb.live{background:#f1faf4;border-color:#bfe3cb}.kw-cmb.wt{background:#fffaeb;border-color:#f1d79a}.kw-op{width:22px;height:22px;border-radius:50%;background:#eef2f7;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}' +
      '.kw-tag.ok{background:#e7f6ec;color:#1e6b3f}.kw-tag.wt{background:#fff4d6;color:#8a4b00}' +
      '.kw-pv td{vertical-align:top}.kw-note{margin-top:10px;background:#fff4d6;color:#8a4b00;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:700}' +
      '.kw-prow{justify-content:flex-start;gap:9px}.kw-av{width:30px;height:30px;border-radius:50%;background:#fdecec;color:#c8232b;font-weight:800;font-size:11.5px;display:inline-flex;align-items:center;justify-content:center;flex:none}.kw-sub2{display:block;font-weight:500;color:#7a8494;font-size:11.5px;margin-top:1px;white-space:normal}' +
      '.kw-who{background:#f7f9fc;border:1px solid #e1e6ec;border-radius:12px;padding:10px 12px;margin-bottom:10px}.kw-pp{background:#fdecec!important;color:#b3261e!important}.kw-ex{background:#f1f3f6!important;color:#7a8494!important;text-decoration:line-through}.kw-diff{display:inline-block;font-size:10.5px;font-weight:800;background:#fff1d6;color:#8a4b00;border-radius:6px;padding:0 6px;margin-left:4px}' +
      '#kwPpl{overflow-x:auto}#kwPpl td{vertical-align:top}.kw-psrch{margin-top:6px}.kw-psrch input{width:100%;max-width:520px}.kw-dd{border:1px solid #dde2e8;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.08);margin-top:4px;font-size:13px;max-width:560px}.kw-dd>div{padding:8px 12px;border-bottom:1px solid #f0f2f5;display:flex;gap:8px;align-items:center;cursor:pointer}.kw-dd>div:last-child{border:0}.kw-dd>div:hover,.kw-dd .hl{background:#eef3fb}.kw-dd small{color:#7a8494;margin-left:auto;white-space:nowrap}' +
      '.kw-ovl{position:fixed;inset:0;background:rgba(15,23,42,.35);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:60px 12px;overflow:auto}.kw-pop{background:#fff;border-radius:16px;padding:16px;width:min(480px,100%);box-shadow:0 18px 50px rgba(0,0,0,.2)}.kw-opt{border:1px solid #e1e6ec;border-radius:10px;padding:9px 12px;margin-bottom:8px;font-size:12.5px;cursor:pointer;color:#5b6675}.kw-opt b{display:block;font-size:13.5px;color:#16202c}.kw-opt.on{border:2px solid #1f4e9c;background:#eef3fb}' +
      '.kw-role{display:flex;justify-content:space-between;align-items:center;padding:10px 11px;border-radius:9px;margin-bottom:6px;font-weight:700;font-size:14px;border:1px solid #e1e6ec;cursor:pointer;background:#fff}.kw-role.on{border:2px solid #16202c;background:#f6f8fa}.kw-role small{font-weight:700;font-size:12px;color:#1e7a46}.kw-role small.bad{color:#c8232b}' +
      '.kw-add{border:1.5px dashed #aab4c0;color:#5b6675;text-align:center;padding:9px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer}' +
      '.kw-t{width:100%;border-collapse:collapse;font-size:13.5px}.kw-t th{text-align:left;font-size:11px;color:#7a8594;letter-spacing:.05em;padding:6px;border-bottom:1px solid #e1e6ec;text-transform:uppercase}.kw-t td{padding:7px 6px;border-bottom:1px solid #eef1f4;vertical-align:middle}' +
      '.kw-in{border:1px solid #cbd3dc;border-radius:8px;padding:7px 9px;background:#fff;font-size:13.5px;width:100%;box-sizing:border-box;font-family:inherit}.kw-in:focus{outline:2px solid #2f6fdb33;border-color:#2f6fdb}' +
      '.kw-w{width:64px;text-align:center;font-weight:800;font-size:15px}.kw-bar{height:8px;border-radius:5px;background:#eef1f4;overflow:hidden;min-width:60px}.kw-bar i{display:block;height:100%;background:#2f6fdb}' +
      '.kw-x{color:#9aa4b1;font-size:16px;text-align:center;cursor:pointer;background:none;border:0}.kw-x:hover{color:#c8232b}' +
      '.kw-tot{display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px 14px;border-radius:10px;background:#e8f6ee;color:#1e6b3f;font-weight:800}.kw-tot.bad{background:#fdecec;color:#b3261e}' +
      '.kw-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.kw-b{padding:10px 16px;border-radius:9px;font-weight:700;font-size:13.5px;border:1px solid #cbd3dc;background:#fff;cursor:pointer}.kw-b.pr{background:#16202c;color:#fff;border-color:#16202c}.kw-b[disabled]{opacity:.5;cursor:default}' +
      '.kw-chip{display:inline-flex;align-items:center;gap:6px;background:#eef2f7;border-radius:14px;padding:4px 6px 4px 10px;font-size:12.5px;margin:0 4px 6px 0;font-weight:700}.kw-chip button{border:0;background:none;color:#8a94a3;cursor:pointer;font-size:13px}' +
      '.kw-mini{font-size:12.5px;color:#5b6675;line-height:1.5}.kw-warn{color:#b3261e;font-size:11.5px;font-weight:700}.kw-sel{border:1px solid #cbd3dc;border-radius:8px;padding:6px 8px;font-size:12.5px;background:#fff;font-family:inherit;max-width:100%}' +
      '.kw-score{display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding:12px 14px;border-radius:10px;font-weight:800;font-size:16px}' +
      '.kw-ov td,.kw-ov th{border:1px solid #d5dbe3;padding:9px;font-size:13px;text-align:left}.kw-ov th{background:#1f3a5f;color:#fff;font-size:12px}' +
      '.kw-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#16202c;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.25);transition:opacity .3s}.kw-toast.bad{background:#b3261e}.kw-toast.hide{opacity:0;pointer-events:none}' +
      '@media(max-width:1650px){.kw-grid{grid-template-columns:240px minmax(0,1fr)}.kw-right{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start}.kw-right .kw-card:last-child{display:none}}' +
      '@media(max-width:1100px){.kw-right{grid-template-columns:1fr}.kw-grid{grid-template-columns:1fr}.kw-t .kw-hb{display:none}.kw-cols2{grid-template-columns:1fr}}' +
      '@media(max-width:820px){.kw-wrap2.ed{grid-template-columns:1fr}.kw-drw{position:fixed;inset:0;z-index:9990;overflow:auto;border:0;padding:16px 16px 40px}.kw-back{display:inline-block;font-size:22px}}';
    document.head.appendChild(s);
  }
  function page(){
    var p = $('page-kraw');
    if(!p){ var ref = $('page-kra') || $('page-leave') || $('page-dashboard'); if(!ref) return null; p = document.createElement('div'); p.id = 'page-kraw'; p.className = 'hidden'; ref.parentNode.insertBefore(p, ref.nextSibling); }
    return p;
  }

  /* v499b INSTANT: the saved copy shows at once; kwGet (fast: weights, roles, history) then kwPeople (slow: preview numbers) refresh it quietly */
  function load(fresh){
    if(!W.data){ var c = lsGet(); if(c){ W.data = c; W.draft = clone(c.draft); if(!W.sel) W.sel = W.draft.profiles[0].id; paint(); } }
    if(W.busy) return; W.busy = true; W.err = '';
    post({op:'kwGet'}).then(function(r){
      W.busy = false;
      if(!r || !r.ok){ if(!W.data) W.err = (r && r.error) || 'No answer'; paint(); return; }
      if(W.saving) return;                                     /* a save is on its way — keep what is on screen */
      var keep = dirty() ? W.draft : null, old = W.data || {};
      r.people = old.people || null; r.appState = old.appState || null; r.peopleAt = old.peopleAt || 0;
      if(!(r.catalog || []).some(function(c){ return c.app !== 'mis'; }) && old.catalog) r.catalog = old.catalog;
      W.data = r; lsPut(r);
      W.draft = keep || clone(r.draft);
      if(!W.sel || !W.draft.profiles.some(function(p){ return p.id === W.sel; })) W.sel = W.draft.profiles[0].id;
      paint(); loadPeople(fresh);
    }, function(e){ W.busy = false; if(!W.data) W.err = 'Network: ' + (e && e.message || e); paint(); });
  }
  function loadPeople(fresh){
    if(W.pBusy) return; W.pBusy = true;
    post({op:'kwPeople', fresh:!!fresh}).then(function(r){
      W.pBusy = false; if(!r || !r.ok || !W.data) return;
      W.data.people = r.people; W.data.appState = r.appState; if(r.catalog && r.catalog.length) W.data.catalog = r.catalog; W.data.period = r.period || W.data.period; W.data.fullWd = r.fullWd || W.data.fullWd; W.data.peopleAt = Date.now();
      lsPut(W.data); var p = page(); if(p && !p.classList.contains('hidden') && W.tab === 'edit'){ var ae = document.activeElement; if(ae && p.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)){ W.needPaint = 1; ae.addEventListener('blur', function(){ setTimeout(function(){ if(W.needPaint){ W.needPaint = 0; paint(); } }, 150); }, {once:true}); } else paint(); }   /* v501: never redraw under the user's typing */
    }, function(){ W.pBusy = false; });
  }
  /* quietly get everything ready right after login, so the first click is instant too */
  function prefetch(){ if(W.pre) return; W.pre = 1; var c = lsGet(); if(c && c.peopleAt && Date.now() - c.peopleAt < 10 * 60000) return; setTimeout(function(){ load(false); }, 2500); }

  /* ---------- painting ---------- */
  function paint(){
    var p = page(); if(!p || p.classList.contains('hidden')) return;
    css();
    var h = '<div class="kw-wrap"><div class="kw-h"><h2>⚖ KRA weights by role and person</h2><span class="kw-lock">🔒 Only MIS can see and edit</span>' + (W.busy ? '<span class="kw-mini">Refreshing…</span>' : '') + '</div>' +
      '<div class="kw-tabs">' + [['edit','Edit weights'],['all','All roles (overview)'],['hist','Change history']].map(function(t){ return '<span class="kw-tb' + (W.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</span>'; }).join('') +
      (W.tab === 'all' ? '<span style="margin-left:auto"></span><span class="kw-tb" data-copy="t">⧉ Copy table</span><span class="kw-tb" data-copy="w">⧉ Copy for WhatsApp</span>' : '') + '</div>';
    if(!W.data){ h += '<div class="kw-card">' + (W.err ? '<b style="color:#b3261e">' + E(W.err) + '</b>' : 'Loading…') + '</div></div>'; p.innerHTML = h; wire(p); return; }
    if(W.err) h += '<div class="kw-card" style="color:#b3261e;font-weight:700">' + E(W.err) + '</div>';
    if(W.tab === 'edit') h += editHtml(); else if(W.tab === 'all') h += allHtml(); else h += histHtml();
    p.innerHTML = h + '</div>' + (W.pop ? popHtml() : ''); wire(p); calc();
    if(W.pop && W.pop.focus){ W.pop.focus = 0; var pi = p.querySelector('[data-popq]'); if(pi){ pi.focus(); pi.setSelectionRange(pi.value.length, pi.value.length); } }
  }
  function srcOptions(cur){
    var cat = W.data.catalog || [], groups = {}, order = [], found = false;
    cat.forEach(function(c){ var g = c.app === 'mis' ? 'MIS' : (c.label.split(' · ')[0] || c.app); if(!groups[g]){ groups[g] = []; order.push(g); } groups[g].push(c); if(c.src === cur) found = true; });
    var h = '<option value="">— pick —</option>';
    if(cur && !found) h += '<option value="' + E(cur) + '" selected>⚠ ' + E(cur) + ' — not sent by the app yet</option>';
    order.forEach(function(g){ h += '<optgroup label="' + E(g) + '">' + groups[g].map(function(c){ return '<option value="' + E(c.src) + '"' + (c.src === cur ? ' selected' : '') + '>' + E(c.label.indexOf(' · ') > 0 && c.app !== 'mis' ? c.label.split(' · ').slice(1).join(' · ') : c.label) + '</option>'; }).join('') + '</optgroup>'; });
    return h;
  }
  /* v501: FINAL layout — roles + grades (left) · parts list + edit panel beside it (format C) · live preview (right) */
  function srcLabel(src){ var c = ((W.data && W.data.catalog) || []).filter(function(z){ return z.src === src; })[0]; return c ? c.label : (src ? src + ' (not sent by the app yet)' : '— pick where it is counted from'); }
  function appName(a){ var c = ((W.data && W.data.catalog) || []).filter(function(z){ return z.app === a; })[0]; if(c) return c.label.split(' · ')[0]; var st = W.data && W.data.appState && W.data.appState[a]; return (st && st.name) || ({crm:'Nakoda CRM', sales:'Nakoda Sales', phlebo:'Phlebo Visits', pc:'PathConnect', mkt:'Marketing', acc:'Nakoda Accounts', cnt:'Nakoda Content', hr:'Nakoda HR'})[a] || a; }
  function firstLive(x){ var U = units(), k = null; srcsOf(x).some(function(e){ k = resolve(e, U); return !!k; }); return k; }
  /* v532 — points by slab: ₹ / number in the month → points (top slab = full points of the part) */
  var SLAB0 = [{from:500, pts:5}, {from:1500, pts:10}, {from:3000, pts:15}, {from:15000, pts:25}];
  function slabEd(x){ var S = x.slabs || [], mx = 0; S.forEach(function(s){ if(Number(s.pts) > mx) mx = Number(s.pts); });
    return '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="color:#7a8494;font-size:11.5px"><td>FROM (in the month)</td><td>TO</td><td>POINTS</td><td></td></tr>' + S.map(function(s, i){ var nx = S[i + 1];
      return '<tr><td style="padding:3px 4px 3px 0"><input class="kw-in" data-slab="from" data-si="' + i + '" value="' + E(s.from) + '" inputmode="numeric" style="width:100%;padding:8px"></td><td class="kw-mini" style="padding:0 6px">' + (nx ? 'to ' + (Number(nx.from) - 1).toLocaleString('en-IN') : 'and more') + '</td>' +
        '<td style="padding:3px 0"><input class="kw-in" data-slab="pts" data-si="' + i + '" value="' + E(s.pts) + '" inputmode="numeric" style="width:70px;padding:8px;text-align:center;font-weight:800"></td><td><button class="kw-x" data-slabdel="' + i + '" title="Remove">✕</button></td></tr>'; }).join('') + '</table>' +
      '<button class="kw-b" data-slabadd="1" style="margin-top:6px;padding:6px 10px;font-size:12.5px">+ Add slab</button>' +
      '<div class="kw-mini" style="margin-top:6px">Below the first slab = 0 points. Top slab (' + mx + ') = full points, so set the weight to <b>' + mx + '%</b> to get exactly these points. Slabs are per month; a week or other dates cut the limits to those days.</div>'; }
  function tmode(x){ if(x.mode === 'slab') return 'slab'; return (x.tm === 'one' || String(x.tgt == null ? '' : x.tgt) !== '' || x.wk != null) ? 'one' : 'app'; }
  var SETIN = {pc:'PathConnect ▸ Team & Settings (₹ / week)', sales:'Nakoda Sales ▸ Team (target)', phlebo:'Phlebo app (target)', crm:'Nakoda CRM (targets set by Anurag)', mkt:'Marketing', acc:'Nakoda Accounts'};
  var APPN = {pc:'PathConnect', sales:'Nakoda Sales', phlebo:'Phlebo app', crm:'Nakoda CRM', mkt:'Marketing', acc:'Accounts'};
  function appOf(x){ var a = ''; srcsOf(x).some(function(e){ var k = String(e.src || ''); if(k && !/^mis\./.test(k)){ a = k.split('.')[0]; return true; } return false; }); return a; }
  function appSetIn(x){ var a = appOf(x); return SETIN[a] || (APPN[a] || 'the app'); }
  function isWork(x){ var U = units(); return srcsOf(x).some(function(e){ var k = resolve(e, U); return k && (U[k] === 'work' || /^mis\.w\./.test(k)); }); }
  function isPct(x){ var U = units(), k = firstLive(x) || x.src || ''; return U[k] === 'pct' || /^mis\./.test(k); }
  function srcText(e){ var k = resolve(e); return k ? srcLabel(k) : (e.label || readable(e.src)) + ' · ' + appName(String(e.src).split('.')[0]); }
  function rowSub(x){ return rowSub0(x) + diffTag(x); }
  function diffTag(x){ var pr = prof(), f = fromOf(pr); if(!f) return '';                       /* v508: own KRA vs the KRA it was copied from */
    var y = (f.parts || []).filter(function(z){ return z.name === x.name || (z.src && z.src === x.src); })[0];
    if(!y) return ' <span class="kw-diff">new</span>'; var b = [];
    if((Number(y.w) || 0) !== (Number(x.w) || 0)) b.push('was ' + (Number(y.w) || 0) + '%');
    if(String(y.tgt || '') !== String(x.tgt || '') || (y.per || 'month') !== (x.per || 'month')) b.push('target changed (' + E(f.name) + ' ' + (y.tgt ? fmt(Number(y.tgt)) + '/' + (y.per || 'month') : '—') + ')');
    if(String(y.late == null ? '' : y.late) !== String(x.late == null ? '' : x.late)) b.push('late value changed');
    return b.length ? ' <span class="kw-diff">' + b.join(' · ') + '</span>' : ''; }
  function rowSub0(x){
    var L = srcsOf(x); if(!L.length) return '<span class="kw-tag">pick where it is counted from</span>';
    var U = units(), wait = L.filter(function(e){ return !resolve(e, U); });
    var s = L.map(function(e){ return E(srcText(e)); }).join(' <b>+</b> ') + (wait.length ? ' <span class="kw-tag wt">⏳ waiting: ' + E(wait.map(function(e){ return e.label || readable(e.src); }).join(', ')) + '</span>' : '');
    if(wait.length === L.length) return s;
    if(x.mode === 'slab' && x.slabs && x.slabs.length) return s + ' · <span class="kw-tag" style="background:#e8eefb;color:#1f5fbf">points by slab · ' + x.slabs.length + ' slabs</span>';   /* v532 */
    x = {src:firstLive(x), tgt:x.tgt, per:x.per, name:x.name};
    if(isPct(x)) return s + ' (a %)';
    var n = Number(String(x.wk ? x.wk : (x.tgt || '')).replace(/[^\d.]/g, ''));
    var cU = ((W.data.catalog || []).filter(function(z){ return z.src === x.src; })[0] || {});
    if(n > 0) return s + ' · ' + (cU.unit === 'inr' || /₹/.test(cU.label || '') ? '₹' + n.toLocaleString('en-IN') : n) + ' / ' + (x.wk ? 'week' : x.per === 'day' ? 'day' : 'month');
    var app = null; (W.data.people || []).some(function(p){ var v = p.raw && p.raw.app && p.raw.app[x.src]; if(v && Number(v[1]) > 0){ app = v[1]; return true; } return false; });
    return s + (app ? ' · target from app' : ' <span class="kw-tag">no target yet</span>');
  }
  /* v503: type-and-search over the numbers of every connected app */
  var SYN = {amount:['amount','revenue','business','sale','bill','collected','resell','₹','rs','money','income'], sale:['amount','revenue','camp'], sales:['amount','revenue','camp'], revenue:['amount','bill'], business:['amount'], money:['amount','collected'],
    call:['call','phone','dial'], phone:['call'], visit:['visit'], late:['time','ontime'], ontime:['time','ontime'], time:['time'], tie:['tie','meeting'], tieup:['tie','meeting'], meeting:['meeting','tie'],
    card:['card','membership'], membership:['card','membership'], referral:['referral','refer'], refer:['referral'], attendance:['attendance','present'], present:['attendance'], task:['work','task','done'], work:['work','done'], follow:['follow','followup'], followup:['follow'],
    lead:['lead'], camp:['camp'], resell:['resell','extra'], extra:['extra','resell'], test:['test','extra'], msg:['msg','message'], message:['msg']};
  function lev1(a, b){ if(Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, d = 0; while(i < a.length && j < b.length){ if(a[i] === b[j]){ i++; j++; continue; } if(++d > 1) return false; if(a.length > b.length) i++; else if(b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; }
  function searchSrc(q){
    var toks = String(q || '').toLowerCase().replace(/₹/g, ' amount ').split(/[^a-z0-9]+/).filter(function(t){ return t.length >= 2; });
    if(!toks.length) return [];
    var out = [];
    ((W.data && W.data.catalog) || []).forEach(function(c){
      var app = c.app === 'mis' ? 'mis' : c.app, words = (c.label + ' ' + c.src.replace('.', ' ') + (/₹/.test(c.label) || c.unit === 'inr' ? ' amount money' : '')).toLowerCase().split(/[^a-z0-9]+/).filter(String), an = appName(app).toLowerCase(), sc = 0;
      toks.forEach(function(t){
        var best = 0;
        words.forEach(function(w){ if(w === t) best = Math.max(best, 3); else if(t.length >= 3 && (w.indexOf(t) === 0 || t.indexOf(w) === 0) && w.length >= 3) best = Math.max(best, 2.2); else if(t.length >= 4 && lev1(t, w)) best = Math.max(best, 1.8); });
        (SYN[t] || []).forEach(function(sy){ words.forEach(function(w){ if(w === sy || (sy.length >= 3 && w.indexOf(sy) === 0)) best = Math.max(best, 1.5); }); });
        if(an.indexOf(t) >= 0 || (t === 'phlebo' && app === 'phlebo') || (t === 'mis' && app === 'mis')) best = Math.max(best, 1.2) + 0.6;
        sc += best;
      });
      if(sc > 0) out.push({c:c, s:sc});
    });
    return out.sort(function(a, b){ return b.s - a.s; });
  }
  function sugHtml(q){
    var cat = (W.data && W.data.catalog) || [], ed = prof().parts[W.ed], have = {}; if(ed) srcsOf(ed).forEach(function(e){ have[e.src] = 1; });
    var item = function(c, best){ var parts2 = c.label.split(' · '), nm = c.app !== 'mis' && parts2.length > 1 ? parts2.slice(1).join(' · ') : c.label; return '<div data-srcpick="' + E(c.src) + '" data-lab="' + E(nm) + '"' + (best ? ' class="best"' : '') + '><span>' + (best ? '✓ ' : '') + '<b>' + E(nm) + '</b> · ' + E(c.app === 'mis' ? 'MIS' : parts2[0]) + '</span><small>' + (c.unit === 'pct' ? '%' : c.unit === 'inr' || /₹/.test(c.label) ? '₹' : 'count') + '</small></div>'; };
    if(!String(q || '').trim()){
      var groups = {}, order = []; cat.forEach(function(c){ if(have[c.src]) return; var g = c.app === 'mis' ? 'MIS' : c.label.split(' · ')[0]; if(!groups[g]){ groups[g] = []; order.push(g); } groups[g].push(c); });
      return '<div class="kw-sg">' + order.map(function(g){ return '<div class="h">' + E(g) + '</div>' + groups[g].map(function(c){ return item(c, false); }).join(''); }).join('') + '</div><div class="kw-mini" style="margin-top:4px">…or type in your own words.</div>';
    }
    var r = searchSrc(q).filter(function(x){ return !have[x.c.src]; }), good = r.length && r[0].s >= 1.8;
    var title = String(q).trim().replace(/\s+/g, ' ').replace(/\b\w/g, function(m){ return m.toUpperCase(); });
    var apps = {}; cat.forEach(function(c){ if(c.app !== 'mis') apps[c.app] = 1; }); ['crm', 'sales', 'phlebo', 'pc', 'mkt', 'cnt', 'hr'].forEach(function(a){ apps[a] = 1; });   /* v532: + Content, HR */
    var guess = r.length && r[0].c.app !== 'mis' ? r[0].c.app : (/(tie|camp|doctor|lab|visit|lead)/i.test(q) ? 'sales' : /(call|card|referr|patient)/i.test(q) ? 'crm' : /(phlebo|sample|resell)/i.test(q) ? 'phlebo' : 'sales');
    var want = '<div class="kw-none">' + (good ? '<span class="kw-mini">Not what you want?</span>' : '✕ <b>No app sends “' + E(String(q).trim()) + '” yet.</b>' + (r.length ? '<div class="kw-mini">Closest: ' + r.slice(0, 3).map(function(x){ return E(x.c.label); }).join(' · ') + '</div>' : '')) +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><button class="kw-b pr" data-act="wantAdd" style="padding:7px 11px;font-size:12.5px">+ Save as wanted number “' + E(title) + '”</button><span class="kw-mini">from</span><select class="kw-sel" id="kwWantApp" onchange="window.__kwWantApp=this.value">' + Object.keys(apps).map(function(a){ return '<option value="' + a + '"' + (a === (window.__kwWantApp && apps[window.__kwWantApp] ? window.__kwWantApp : guess) ? ' selected' : '') + '>' + E(appName(a)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="kw-mini" style="margin-top:4px">It waits and connects by itself when that app sends a number with this name.</div></div>';
    return (r.length ? '<div class="kw-sg">' + (good ? '<div class="h">BEST MATCH</div>' + item(r[0].c, true) + (r.length > 1 ? '<div class="h">ALSO FOUND</div>' + r.slice(1, 7).map(function(x){ return item(x.c, false); }).join('') : '') : r.slice(0, 5).map(function(x){ return item(x.c, false); }).join('')) + '</div>' : '') + want;
  }
  function wantedList(){
    var U = units(), out = [];
    (W.draft.profiles || []).forEach(function(p){ (p.parts || []).forEach(function(x){ srcsOf(x).forEach(function(e){ if(/^mis\./.test(e.src)) return; var k = resolve(e, U); var known = ((W.data.catalog || []).some(function(c){ return c.src === e.src; }));
      if(!k || !known) out.push({num:e.label || (k ? srcLabel(k).split(' · ').slice(-1)[0] : readable(e.src)), app:appName(String(e.src).split('.')[0]), used:p.name + ' · ' + String(x.name || '').split(' (')[0], live:!!k}); }); }); });
    return out;
  }
  function wantedHtml(){
    var L = wantedList(); if(!L.length) return '';
    return '<div class="kw-card"><h4>Wanted numbers — not sent by an app yet</h4><table class="kw-t"><tr><th>Number</th><th>App</th><th>Used in</th><th>Status</th></tr>' + L.map(function(x){ return '<tr><td><b>' + E(x.num) + '</b></td><td>' + E(x.app) + '</td><td>' + E(x.used) + '</td><td><span class="kw-tag ' + (x.live ? 'ok' : 'wt') + '">' + (x.live ? '✓ live' : '⏳ waiting') + '</span></td></tr>'; }).join('') + '</table>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="kw-b" data-act="wantCopy" style="padding:6px 10px;font-size:12.5px">⧉ Copy list</button><button class="kw-b" data-act="wantCsv" style="padding:6px 10px;font-size:12.5px">⬇ Excel</button></div>' +
      '<div class="kw-mini" style="margin-top:6px">The MIS counts only what an app sends. A waiting number needs a small update in that app; after that it connects by itself.</div></div>';
  }
  /* v508: person search (people chips + Add person popup) */
  function pqHtml(q, mode){
    q = String(q || '').trim().toLowerCase(); if(!q) return '';
    var words = q.split(/\s+/).filter(Boolean), all = staffAll();
    var L = all.filter(function(z){ var n = String(z.name || '').toLowerCase().replace(/\s+/g, ' '); return String(z.empId).toLowerCase() === q || words.every(function(w){ return n.indexOf(w) >= 0; }); }).slice(0, 8);
    if(!all.length) return '<div class="kw-dd"><div class="kw-mini" style="padding:8px 12px">Loading the staff list… (if this stays, paste the new 56_KraWeights.gs and deploy a New version)</div></div>';
    if(!L.length) return '<div class="kw-dd"><div class="kw-mini" style="padding:8px 12px">Nobody called “' + E(q) + '”.</div></div>';
    return '<div class="kw-dd">' + L.map(function(z){ var now = profileFor(z), own = now && now.person;
      return '<div data-' + (mode === 'add' ? 'addp' : 'popp') + '="' + E(z.empId) + '"' + (mode === 'pop' && W.pop && W.pop.empId === z.empId ? ' class="hl"' : '') + '><span class="kw-av" style="width:24px;height:24px;font-size:10px">' + E(initials(z.name)) + '</span><b>' + E(z.name) + '</b> · ' + E(z.role) + (z.branch ? ' · ' + E(z.branch) : '') + '<small>now: ' + E(own ? 'own KRA' : (now ? now.name : '—')) + '</small></div>'; }).join('') + '</div>';
  }
  function popHtml(){
    var P0 = W.pop; if(!P0) return '';
    var st = P0.empId ? staffOf(P0.empId) : null, rk = rolesKraOf(st), others = W.draft.profiles.filter(function(q){ return !q.person; });
    return '<div class="kw-ovl" data-act="popClose"><div class="kw-pop" data-stop="1"><h4 style="margin:0 0 10px">+ Add person — own KRA</h4>' +
      '<input class="kw-in" data-popq="1" placeholder="🔍 Type a name…" value="' + E(P0.q || '') + '" style="width:100%">' + '<div id="kwPopq">' + pqHtml(P0.q, 'pop') + '</div>' +
      (st ? '<div class="kw-mini" style="margin:8px 0">Picked: <b>' + E(st.name) + '</b> · ' + E(st.role) + '</div>' : '') +
      '<div class="kw-h5">START FROM</div>' +
      '<div class="kw-opt' + (P0.start === 'role' ? ' on' : '') + '" data-pstart="role"><b>Copy of ' + (st ? 'his / her role KRA' : 'the role KRA') + (rk ? ' (' + E(rk.name) + ')' : '') + '</b>same parts, then change what you want</div>' +
      '<div class="kw-opt' + (P0.start === 'other' ? ' on' : '') + '" data-pstart="other"><b>Copy of another KRA</b><select class="kw-sel" data-act="popOther" style="margin-top:4px">' + others.map(function(q){ return '<option value="' + E(q.id) + '"' + (P0.other === q.id ? ' selected' : '') + '>' + E(q.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="kw-opt' + (P0.start === 'empty' ? ' on' : '') + '" data-pstart="empty"><b>Empty</b>add parts yourself (Attendance 15 is put in)</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="kw-b" data-act="popClose">Cancel</button><button class="kw-b pr" data-act="popCreate"' + (st ? '' : ' disabled') + '>Create own KRA</button></div></div></div>';
  }
  function createOwn(){
    var P0 = W.pop, st = staffOf(P0.empId); if(!st) return;
    if(W.draft.profiles.some(function(q){ return q.person && String(q.person.empId) === String(st.empId); })){ W.pop = null; W.sel = W.draft.profiles.filter(function(q){ return q.person && String(q.person.empId) === String(st.empId); })[0].id; paint(); return say(st.name + ' already has an own KRA'); }
    var base = P0.start === 'role' ? rolesKraOf(st) : P0.start === 'other' ? W.draft.profiles.filter(function(q){ return q.id === P0.other; })[0] : null;
    var parts = base ? clone(base.parts) : [{name:'', src:'', tgt:'', per:'month', w:85}, {name:'Attendance', src:'mis.att', tgt:'', per:'month', w:15}];
    W.draft.profiles.forEach(function(q){ if(q.people) q.people = q.people.filter(function(z){ return String(z.empId) !== String(st.empId); }); });   /* one KRA per person */
    var np = {id:'p_' + String(st.empId).replace(/[^\w-]/g, ''), name:st.name + ' · own', roles:[], mgrOwn:base ? base.mgrOwn : 50, parts:parts, person:{empId:st.empId, name:st.name, from:base ? base.id : ''}};
    W.draft.profiles.splice(Math.max(0, W.draft.profiles.length - 1), 0, np); W.sel = np.id; W.prev = st.empId; W.pop = null; W.ed = null; paint(); say('Own KRA for ' + st.name + ' — change it, then Save weights');
  }
  function editHtml(){
    var d = W.draft, pr = prof(), isDef = pr.id === 'default';
    if(W.ed != null && !(pr.parts || [])[W.ed]) W.ed = null;
    var used = {}; d.profiles.forEach(function(x){ if(x !== pr) (x.roles || []).forEach(function(r){ used[r.toLowerCase()] = x.name; }); });
    var roleList = Object.keys(W.data.roles || {}).sort();
    var left = '<div><div class="kw-card"><h4>KRAs (shared by many people)</h4>' + d.profiles.filter(function(x){ return !x.person; }).map(function(x){ var t = total(x), np = (x.people || []).length, nr = (x.roles || []).length;
      var sub = x.id === 'default' ? '' : (np ? np + ' ' + (np === 1 ? 'person' : 'people') + ' · by name' : '') + (np && nr ? ' + ' : '') + (nr ? nr + ' MIS role' + (nr > 1 ? 's' : '') : '');
      return '<div class="kw-role' + (x === pr ? ' on' : '') + '" data-sel="' + E(x.id) + '"><span>' + E(x.name) + (sub ? '<span class="kw-sub2">' + E(sub) + '</span>' : '') + '</span><small class="' + (t === 100 ? '' : 'bad') + '" data-rt="' + E(x.id) + '">' + t + (t === 100 ? ' ✓' : ' ✗') + '</small></div>'; }).join('') +
      '<div class="kw-add" data-act="addRole">+ New KRA</div></div>' +
      '<div class="kw-card"><h4>People — own KRA</h4>' + d.profiles.filter(function(x){ return x.person; }).map(function(x){ var t = total(x), st = staffOf(x.person.empId) || {}, f = fromOf(x);
        return '<div class="kw-role kw-prow' + (x === pr ? ' on' : '') + '" data-sel="' + E(x.id) + '"><span class="kw-av">' + E(initials(x.person.name)) + '</span><span style="flex:1;min-width:0">' + E(x.person.name || x.person.empId) + '<span class="kw-sub2">' + E(st.role || '') + ' · own KRA' + (f ? ' (from ' + E(f.name) + ')' : '') + '</span></span><small class="' + (t === 100 ? '' : 'bad') + '" data-rt="' + E(x.id) + '">' + t + (t === 100 ? ' ✓' : ' ✗') + '</small></div>'; }).join('') +
      '<div class="kw-add" data-act="addPerson">+ Add person (type a name)</div><div class="kw-mini" style="margin-top:6px">Remove a person here → they go back to their role KRA.</div></div>' +
      '<div class="kw-card"><h4>Grades</h4>' + d.grades.map(function(g, i){ return '<div class="kw-gr"><input class="kw-in" data-g="l" data-i="' + i + '" value="' + E(g.l) + '"><input class="kw-in" data-g="min" data-i="' + i + '" value="' + E(g.min) + '" inputmode="numeric" style="text-align:center;font-weight:800;padding:7px 4px"><span class="kw-mini">+</span>' + (d.grades.length > 2 ? '<button class="kw-x" data-act="delGrade" data-i="' + i + '" title="Remove">✕</button>' : '<span></span>') + '</div>'; }).join('') +
      '<div class="kw-add" data-act="addGrade" style="padding:6px">+ Add grade</div><div class="kw-mini" style="margin-top:6px">Score at or above the number gets that grade. Same for every role.</div></div>' +
      (function(){ var A = d.att || {grace:15, half:0.5, on:true}; return '<div class="kw-card"><h4>Attendance · late in</h4><label style="display:flex;gap:6px;align-items:center;font-size:13px;cursor:pointer"><input type="checkbox" data-act="attOn"' + (A.on !== false ? ' checked' : '') + '> Late in = half day</label>' +
        (A.on !== false ? '<div style="display:flex;gap:6px;align-items:center;margin-top:8px;font-size:13px">In after duty start + <input class="kw-in" data-att="grace" value="' + E(A.grace == null ? 15 : A.grace) + '" inputmode="numeric" style="width:52px;text-align:center;padding:5px;font-weight:800"> min</div><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">' + [[0.5, '½ day'], [0.25, '¼ day'], [0, '0 (absent)']].map(function(o){ return '<span class="kw-ch' + (Number(A.half == null ? 0.5 : A.half) === o[0] ? ' on' : '') + '" data-atth="' + o[0] + '">' + o[1] + '</span>'; }).join('') + '</div>' : '') +
        '<div class="kw-mini" style="margin-top:6px">e.g. duty 09:30 + 15 → in after 09:45 counts as a half day in KRA. Early out stays half day (as now).</div></div>'; })() + '</div>';
    var list = (pr.parts || []).map(function(x, i){
      return '<div class="kw-row' + (W.ed === i ? ' on' : '') + '" data-ed="' + i + '"><div class="kw-rn"><b data-rname="' + i + '">' + (x.name ? E(x.name) : '<span class="kw-mini">(no name yet)</span>') + '</b><div class="kw-mini" data-rsub="' + i + '">' + rowSub(x) + '</div></div>' +
        '<div class="kw-bar" style="width:70px;min-width:70px"><i data-bar="' + i + '" style="width:' + Math.min(100, Number(x.w) || 0) + '%"></i></div><span class="kw-rw" data-rw="' + i + '">' + (Number(x.w) || 0) + '%</span></div>';
    }).join('');
    var drw = '';
    if(W.ed != null){
      var x = pr.parts[W.ed], LS2 = srcsOf(x), U2 = units(), showQ = !LS2.length || W.adding;
      var conn = LS2.map(function(e, j){ var k = resolve(e, U2), ex = '';
        if(k && W.data.people){ var pp = peopleOf(pr).filter(function(z){ return z.raw && z.raw.app && z.raw.app[k]; })[0]; if(pp) ex = E(pp.name.split(' ')[0]) + ' ' + fmt(Number(pp.raw.app[k][0]) || 0) + ' this month'; }
        return '<div class="kw-cmb ' + (k ? 'live' : 'wt') + '"><span class="kw-op">' + (j ? '+' : '=') + '</span><span class="kw-tag ' + (k ? 'ok' : 'wt') + '">' + (k ? '✓ live' : '⏳ waiting') + '</span><span style="flex:1;min-width:0"><b>' + E(k ? srcLabel(k).split(' · ').slice(-1)[0] : (e.label || readable(e.src))) + '</b> · ' + E(k ? (srcLabel(k).split(' · ').length > 1 ? srcLabel(k).split(' · ')[0] : 'MIS') : appName(String(e.src).split('.')[0])) + (ex ? '<div class="kw-mini">' + ex + '</div>' : (k ? '' : '<div class="kw-mini">connects by itself when the app sends it</div>')) + '</span><button class="kw-x" data-srcdel="' + j + '" title="Remove">✕</button></div>'; }).join('');
      var srcs = conn + (showQ ? '<input class="kw-in" id="kwQ" data-q="1" value="' + E(W.q || '') + '" placeholder="Type what to count — e.g. sales amount, calls, doctor tie-up" style="font-size:14.5px;padding:10px 12px;margin-top:' + (LS2.length ? 6 : 0) + 'px"><div id="kwSug">' + sugHtml(W.q || '') + '</div>'
        : '<div style="color:#2f6fdb;font-weight:800;font-size:13px;cursor:pointer;margin-top:4px" data-act="addSrc">+ add another number (added up)</div>');
      var so = '';
      if(!isPct(x) && W.data.period){ var tg = tgtOf(x); if(tg) so = 'So far this month (' + W.data.period.workDays + ' of ' + (W.data.fullWd || 26) + ' working days): ' + fmt(tg) + '.'; }
      drw = '<div class="kw-drw"><div class="kw-dh"><button class="kw-x kw-back" data-act="edDone" title="Back">←</button><b>Edit · ' + E(x.name || 'new part') + '</b><button class="kw-x" data-act="edDone" title="Close" style="font-size:20px">✕</button></div>' +
        '<div class="kw-lb">PART NAME</div><input class="kw-in" data-p="name" data-i="' + W.ed + '" value="' + E(x.name) + '" placeholder="e.g. Amount generated" style="font-size:15px;padding:10px 12px">' +
        '<div class="kw-lb">COUNTED FROM — type in your words</div>' + srcs +
        '<div class="kw-lb">TARGET</div>' + (isPct(x) ? '<div class="kw-mini">' + (isWork(x) ? 'Counted from the jobs that were due (on time / late / not done) — no target needed.' : 'This number is already a % — no target needed.') + '</div>' :
          /* v512: each person's own target from the app, or one number for everyone */
          '<div class="kw-chs" style="margin-bottom:8px"><span class="kw-ch' + (tmode(x) === 'app' ? ' on' : '') + '" data-tmode="app">Each person\'s target from the app</span><span class="kw-ch' + (tmode(x) === 'one' ? ' on' : '') + '" data-tmode="one">One number for everyone</span><span class="kw-ch' + (tmode(x) === 'slab' ? ' on' : '') + '" data-tmode="slab">Points by slab (no target)</span></div>' +
          (tmode(x) === 'slab' ? slabEd(x) : tmode(x) === 'app' ? '<div class="kw-mini">Set in <b>' + E(appSetIn(x)) + '</b>. A person with no target there earns 0 for this part — “Everyone in this KRA” shows who.</div>' :
          '<div style="display:flex;gap:6px;align-items:center"><input class="kw-in" data-p="tgt" data-i="' + W.ed + '" value="' + E(x.wk != null ? x.wk : x.tgt) + '" inputmode="numeric" placeholder="from the app" style="flex:1;font-size:15px;padding:10px 12px"><span class="kw-ch' + (x.per !== 'day' && x.wk == null ? ' on' : '') + '" data-per="month">per month</span><span class="kw-ch' + (x.wk != null ? ' on' : '') + '" data-per="week">per week</span><span class="kw-ch' + (x.per === 'day' && x.wk == null ? ' on' : '') + '" data-per="day">per day</span></div>' +
          '<div class="kw-mini" style="margin-top:4px">Everyone in this KRA gets this target. <span id="kwSoFar">' + so + '</span></div>')) +
        (isWork(x) ? '<div class="kw-lb">A JOB DONE LATE COUNTS</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + [[1, 'full (1)'], [0.5, 'half (½)'], [0.25, 'quarter (¼)'], [0, 'nothing (0)']].map(function(o){ return '<span class="kw-ch' + (lateOf(x) === o[0] ? ' on' : '') + '" data-late="' + o[0] + '">' + o[1] + '</span>'; }).join('') + '</div><div class="kw-mini" style="margin-top:4px">On time = 1 · not done = 0 · not due yet = not counted.</div>' : '') +
        '<div class="kw-lb">WEIGHT %</div><div style="display:flex;align-items:center;gap:8px"><button class="kw-st" data-wstep="-1">−</button><input class="kw-in" data-p="w" data-i="' + W.ed + '" value="' + E(x.w) + '" inputmode="numeric" style="width:70px;text-align:center;font-size:21px;font-weight:800;padding:6px"><button class="kw-st" data-wstep="1">+</button><span class="kw-mini">' + E(pr.name) + ' total <b id="kwDTot"></b></span></div>' +
        '<div style="margin-top:16px;display:flex;justify-content:space-between;gap:8px"><button class="kw-b" data-act="delPart" data-i="' + W.ed + '" style="color:#b3261e">🗑 Remove part</button><button class="kw-b pr" data-act="edDone">✓ Done</button></div>' +
        '<div class="kw-mini" style="margin-top:8px">Done keeps it in the list — press “Save weights” to save everything.</div></div>';
    }
    var opts = roleList.filter(function(r){ return !used[r.toLowerCase()] && !(pr.roles || []).some(function(z){ return z.toLowerCase() === r.toLowerCase(); }); });
    var fromOpts = [], cur = d.from, t1 = (W.data.today || '').slice(0, 8) + '01';
    [0, 1, 2, 3].forEach(function(n){ fromOpts.push(addMonths(t1, n)); });
    if(fromOpts.indexOf(cur) < 0) fromOpts.unshift(cur);
    var own = !!pr.person, fp = fromOf(pr);
    var head = own ? '<span class="kw-av" style="width:36px;height:36px;font-size:13px">' + E(initials(pr.person.name)) + '</span><span style="font-size:18px;font-weight:800;flex:1">' + E(pr.person.name) + ' · own KRA</span>' + (fp ? '<button class="kw-b" data-act="resetOwn" style="padding:6px 10px;font-size:12.5px">↺ Same as ' + E(fp.name) + ' again</button>' : '')
      : W.ren && !isDef ? '<input class="kw-in" data-pr="name" value="' + E(pr.name) + '" style="font-weight:800;font-size:16px;max-width:320px"><button class="kw-b" data-act="renDone" style="padding:6px 10px">✓</button><span style="flex:1"></span>'
      : '<span style="font-size:18px;font-weight:800;flex:1">' + E(pr.name) + ' · parts and weights</span>' + (isDef ? '' : '<button class="kw-b" data-act="ren" style="padding:6px 10px;font-size:12.5px">✎ Rename</button>');
    var center = '<div class="kw-card"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">' + head + (isDef ? '' : '<button class="kw-b" data-act="delRole" style="padding:6px 10px;font-size:12.5px;color:#b3261e">🗑 Remove' + (own ? '' : ' role') + '</button>') + '</div>' +
      (own ? '<div class="kw-who"><div class="kw-h5" style="margin-top:0">WHO USES THIS KRA</div><span class="kw-chip kw-pp">👤 ' + E(pr.person.name) + (staffOf(pr.person.empId) ? ' · ' + E(staffOf(pr.person.empId).role) + ' · ' + E(staffOf(pr.person.empId).branch) : '') + '</span>' +
        '<div class="kw-mini" style="margin-top:6px">' + (fp ? 'Copied from <b>' + E(fp.name) + '</b>. ' : '') + 'Changes here are only for ' + E(String(pr.person.name).split(' ')[0]) + (fp ? ' — ' + E(fp.name) + ' stays the same.' : '.') + '</div></div>' +
        (fp ? '<div class="kw-mini" style="margin:0 2px 8px"><span class="kw-diff">changed</span> = different from ' + E(fp.name) + '</div>' : '') : '') +
      '<div class="kw-wrap2' + (W.ed != null ? ' ed' : '') + '"><div class="kw-list"><div class="kw-mini" style="margin:0 2px 8px">Tap a part to edit it</div>' + list +
      '<div style="font-size:14px;color:#2f6fdb;font-weight:800;cursor:pointer;margin:8px 2px" data-act="addPart">+ Add part</div><div class="kw-tot" id="kwTot"></div></div>' + drw + '</div>' +
      '<div class="kw-cols2"><div>' + (own ? '<div class="kw-mini">This is ' + E(pr.person.name) + '\'s own KRA — nobody else uses it.</div>' : '<div class="kw-h5">WHO GETS THIS KRA (MIS roles + people)</div>' +
      (isDef ? '<div class="kw-mini">Everyone whose MIS role is not in another KRA (' + peopleOf(pr).length + ' people now).</div>' :
        (pr.roles || []).map(function(r, i){ return '<span class="kw-chip">' + E(r) + ' <span class="kw-mini">' + ((W.data.roles || {})[r] || 0) + '</span><button data-act="delMisRole" data-i="' + i + '" title="Remove">✕</button></span>'; }).join('') +
        '<select class="kw-sel" data-act="addMisRole"><option value="">+ add MIS role</option>' + opts.map(function(r){ return '<option value="' + E(r) + '">' + E(r) + ' (' + W.data.roles[r] + ')</option>'; }).join('') + '</select>' +
        (Object.keys(used).length ? '<div class="kw-mini" style="margin-top:4px">Roles already in another KRA are not listed.</div>' : '')) +
      (isDef ? '' : '<div style="margin-top:6px">' + (pr.people || []).map(function(z, i){ var st = staffOf(z.empId) || {}; return '<span class="kw-chip kw-pp">👤 ' + E(z.name || st.name || z.empId) + ' <span class="kw-mini">' + E(st.role || '') + '</span><button data-act="delPerson" data-i="' + i + '" title="Remove">✕</button></span>'; }).join('') +
        d.profiles.filter(function(q){ return q.person && rolesKraOf(staffOf(q.person.empId)) === pr; }).map(function(q){ return '<span class="kw-chip kw-ex">👤 ' + E(q.person.name) + ' — has own KRA</span>'; }).join('') +
        '<div class="kw-mini" style="margin-top:6px">Change a weight here → changes for all ' + peopleOf(pr).length + '. Each person\'s target comes from their app.</div>' +
        '<div class="kw-psrch"><input class="kw-in" data-pq="1" placeholder="🔍 Add a person by name (uses this KRA even with another MIS role)…" value="' + E(W.pq || '') + '"><div id="kwPq">' + pqHtml(W.pq, 'add') + '</div></div></div>')) + '</div>' +
      '<div><div class="kw-h5">MANAGERS · STARTS FROM</div><div style="font-size:13px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">own <input class="kw-in" data-pr="mgrOwn" value="' + E(pr.mgrOwn) + '" inputmode="numeric" style="width:54px;text-align:center;padding:4px"> % + team <b id="kwTeam">' + (100 - (Number(pr.mgrOwn) || 0)) + '</b> % · ' +
      '<select class="kw-sel" data-act="from">' + fromOpts.map(function(m){ return '<option value="' + m + '"' + (m === cur ? ' selected' : '') + '>1 ' + monthName(m) + (m === t1 ? ' (this month)' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="kw-mini" style="margin-top:4px">This month → scores change as soon as you save. A later month → this month keeps its weights.</div></div></div>' +
      '<div class="kw-btns"><button class="kw-b" data-act="undo"' + (dirty() ? '' : ' disabled') + '>Undo changes</button><button class="kw-b pr" data-act="save" id="kwSave">✓ Save weights</button>' + (W.saving ? '<span class="kw-mini" style="align-self:center">sending to the server…</span>' : '') + '</div></div>';
    var ppl = peopleOf(pr), who = ppl.filter(function(z){ return z.empId === W.prev; })[0] || ppl[0];
    var right = '<div><div class="kw-card"><h4>Live preview · this month</h4>' + (!W.data.people ? '<div id="kwPrev"></div>' : ppl.length ? '<select class="kw-sel" data-act="prev" style="width:100%;margin-bottom:8px;font-size:13.5px;padding:8px">' + ppl.map(function(z){ return '<option value="' + E(z.empId) + '"' + (who && z.empId === who.empId ? ' selected' : '') + '>' + E(z.name) + ' · ' + E(z.role) + '</option>'; }).join('') + '</select><div id="kwPrev"></div>' : '<div class="kw-mini">Nobody has this KRA yet — add an MIS role or a person.</div>') + '</div>' +
      '<div class="kw-card"><h4>Everyone in this KRA · ' + E(monthName((W.data.today || '').slice(0, 7) + '-01').split(' ')[0]) + '</h4><div id="kwPpl"></div></div>' +
      wantedHtml() +
      '<div class="kw-card"><h4>Where each target is set</h4><table class="kw-t"><tr><th>Number</th><th>Set in</th></tr><tr><td>PathConnect approved payments ₹</td><td>PathConnect ▸ Team &amp; Settings (₹ / week)</td></tr><tr><td>Sales camp amount, visits</td><td>Nakoda Sales ▸ Team (target)</td></tr><tr><td>Phlebo resell ₹</td><td>Phlebo app (target)</td></tr><tr><td>CRM amount, referrals, cards</td><td>Nakoda CRM (Anurag) — after the CRM update</td></tr></table></div>' +
      '<div class="kw-card"><h4>Rules</h4><div class="kw-mini">• Total must be exactly 100.<br>• Points = part % × weight. Each part is capped at 100%.<br>• A part with no number / no target earns <b>0 points</b> (no false 100).<br>• Work parts: on time 1 · late ½ · not done 0 · not due yet not counted.<br>• Team performance = average score of the people who report to them.<br>• Old months keep their old weights.<br>• Every save is written in Change history.</div></div></div>';
    return banners(pr) + '<div class="kw-grid">' + left + center + right.replace('<div><div class="kw-card"><h4>Live preview', '<div class="kw-right"><div class="kw-card"><h4>Live preview') + '</div>';
  }
  /* v502: say clearly what is wrong — not saved · MIS roles left in Default · which app sends numbers */
  function banners(pr){
    var h = '';
    if(W.data.seed506 && !hasNew()) h += '<div class="kw-ban yel"><span style="flex:1">★ NEW: each part counts the person\'s real work — on time = 1 · late = ½ · not done = 0 · late in = half day · Operation Manager gets “Team performance 50%”. Put this structure into the roles?</span><button class="kw-b pr" data-act="apply506">Use the new structure</button></div>';
    if(!W.data.saved) h += '<div class="kw-ban red"><span style="flex:1">● NOT SAVED YET — nobody is scored with these weights. Everyone still gets the old formula (40 done + 40 on time + 20 attendance).</span><button class="kw-b pr" data-act="save">✓ Save weights</button></div>';
    if(pr.id !== 'default'){
      var inAny = {}; W.draft.profiles.forEach(function(x){ (x.roles || []).forEach(function(r){ inAny[r.toLowerCase()] = 1; }); });
      var keys = [String(pr.name || '').toLowerCase().split(/[^a-z]+/)[0], String(pr.id || '').toLowerCase()].filter(function(k){ return k && k.length >= 3 && !/^r[0-9a-z]{6,}$/.test(k); });
      var sug = Object.keys(W.data.roles || {}).filter(function(r){ var l = r.toLowerCase(); return !inAny[l] && keys.some(function(k){ return l.indexOf(k) >= 0 || (k.length >= 4 && k.indexOf(l) >= 0 && l.length >= 3); }); });
      sug.forEach(function(r){
        var who = ((W.data.people || []).filter(function(p){ return String(p.role || '').toLowerCase() === r.toLowerCase(); }).map(function(p){ return p.name; }));
        h += '<div class="kw-ban yel"><span style="flex:1">⚠ ' + (who.length ? '<b>' + E(who.slice(0, 3).join(', ')) + (who.length > 3 ? ' +' + (who.length - 3) : '') + '</b> (MIS role “' + E(r) + '”) ' + (who.length > 1 ? 'are' : 'is') : 'MIS role “' + E(r) + '” (' + W.data.roles[r] + ' people) is') + ' in <b>Default</b>, not in ' + E(pr.name) + '. Add the role “' + E(r) + '” to ' + E(pr.name) + '?</span><button class="kw-b" data-addrole="' + E(r) + '">+ Add “' + E(r) + '”</button></div>';
      });
    }
    var st = W.data.appState;
    if(st && Object.keys(st).length){
      var need = {}; (pr.parts || []).forEach(function(x){ var a = String(x.src || '').split('.')[0]; if(a && a !== 'mis') need[a] = 1; });
      h += '<div class="kw-apps"><span class="kw-mini" style="font-weight:800;align-self:center">Numbers from the apps:</span><button class="kw-b" data-act="askApps" style="padding:5px 10px;font-size:12px;align-self:center">' + (W.pBusy ? '⏳ asking the apps…' : '↻ Ask the apps again') + '</button>' + Object.keys(st).map(function(a){ var x = st[a]; if(typeof x === 'string') x = {name:a, ok:x === 'ok', error:x === 'ok' ? '' : x, metrics:[]};
        return '<div class="kw-ap' + (need[a] ? ' need' : '') + '"><b style="color:' + (x.ok ? '#1e6b3f' : '#b3261e') + '">' + (x.ok ? '✓ ' : '✕ ') + E(x.name || a) + '</b><span class="kw-mini">' + (x.ok ? (x.metrics.length ? E(x.metrics.join(' · ')) : 'answers, but sends no numbers') : 'not answering — ' + E(x.error || '')) + '</span></div>'; }).join('') + '</div>';
    }
    return h;
  }
  /* numbers only — called on every key press (no re-render, so typing keeps its place) */
  function calc(){
    if(W.tab !== 'edit' || !W.draft) return;
    var pr = prof(), t = total(pr), el = $('kwTot');
    if(el){ el.className = 'kw-tot' + (t === 100 ? '' : ' bad'); el.innerHTML = 'TOTAL ' + t + '% <span style="font-weight:600">' + (t === 100 ? '✓ ready to save' : (t < 100 ? 'add ' + (100 - t) + '% more' : 'remove ' + (t - 100) + '%') + ' before Save works') + '</span>'; }
    (pr.parts || []).forEach(function(x, i){ var b = document.querySelector('[data-bar="' + i + '"]'); if(b) b.style.width = Math.min(100, Number(x.w) || 0) + '%';
      var rn = document.querySelector('[data-rname="' + i + '"]'); if(rn) rn.innerHTML = x.name ? E(x.name) : '<span class="kw-mini">(no name yet)</span>';
      var rs = document.querySelector('[data-rsub="' + i + '"]'); if(rs) rs.innerHTML = rowSub(x);
      var rw = document.querySelector('[data-rw="' + i + '"]'); if(rw) rw.textContent = (Number(x.w) || 0) + '%'; });
    var dt = $('kwDTot'); if(dt){ dt.textContent = t + '%' + (t === 100 ? ' ✓' : ''); dt.style.color = t === 100 ? '#1e6b3f' : '#b3261e'; }
    var sf = $('kwSoFar'); if(sf && W.ed != null && pr.parts[W.ed]){ var tg = tgtOf(pr.parts[W.ed]); sf.textContent = tg && W.data.period ? 'So far this month (' + W.data.period.workDays + ' of ' + (W.data.fullWd || 26) + ' working days): ' + fmt(tg) + '.' : ''; }
    W.draft.profiles.forEach(function(x){ var s = document.querySelector('[data-rt="' + x.id + '"]'); if(s){ var tt = total(x); s.className = tt === 100 ? '' : 'bad'; s.textContent = tt + (tt === 100 ? ' ✓' : ' ✗'); } });
    var tm = $('kwTeam'); if(tm) tm.textContent = Math.max(0, 100 - (Number(pr.mgrOwn) || 0));
    var ppl = peopleOf(pr), who = ppl.filter(function(x){ return x.empId === W.prev; })[0] || ppl[0];
    var pv = $('kwPrev');
    if(pv && !W.data.people){ pv.innerHTML = '<div class="kw-mini">Getting this month\'s numbers… (you can edit and save meanwhile)</div>'; }
    if(pv && who){
      var sc = scoreOf(pr, who.raw);
      var nc = sc.parts.filter(function(x){ return x.pct == null && !x.na && !x.team; }).length;
      pv.innerHTML = (who.raw ? '' : '<div class="kw-warn">No numbers for this person yet.</div>') + '<table class="kw-t kw-pv"><tr><th>Part</th><th>Done / target</th><th style="text-align:right">Pts</th></tr>' + sc.parts.map(function(x){
        return '<tr' + (x.pct == null ? ' style="color:#a0a7b1"' : '') + '><td><b>' + E(String(x.name || '').split(' (')[0]) + '</b> · ' + x.w + '%<div class="kw-mini">' + (x.pct == null ? (x.na ? 'not for this person' : '<span class="kw-warn">0 points — ' + E(x.why) + '</span>') : Math.round(x.pct) + '%' + (x.work && x.work.g ? ' · ' + x.work.o + ' on time · ' + x.work.late + ' late · ' + x.work.nd + ' not done' : '')) + '</div></td><td>' + fmt(x.val) + (x.tgt ? ' / ' + fmt(x.tgt) : '') + '</td><td style="text-align:right"><b>' + (x.pts == null ? '—' : x.pts) + '</b></td></tr>'; }).join('') + '</table>' +
        '<div class="kw-score" style="background:' + colOf(sc.score) + '18;color:' + colOf(sc.score) + '"><span>SCORE ' + (sc.score == null ? '—' : sc.score) + '</span><span>' + E(gradeOf(sc.score)) + '</span></div>' +
        '<div class="kw-mini" style="margin-top:6px">Own score with the weights on screen. Now: ' + (who.final == null ? '—' : who.final) + ' ' + E(who.label || '') + '.</div>' +
        (pr.person && fromOf(pr) && who.raw ? '<div class="kw-mini">With the ' + E(fromOf(pr).name) + ' KRA: <b>' + (scoreOf(fromOf(pr), who.raw).score == null ? '—' : scoreOf(fromOf(pr), who.raw).score) + '</b>.</div>' : '') +
        (sc.hasTeam ? '<div class="kw-note">Team performance shows after everyone is scored (see the KRA & KPI page).</div>' : '') +
        (nc ? '<div class="kw-note">⚠ ' + nc + ' part' + (nc > 1 ? 's earn' : ' earns') + ' 0 points (no target / no data yet). Tap the part ▸ Target to fix.</div>' : '');
    }
    var pl = $('kwPpl');
    if(pl && !W.data.people){ pl.innerHTML = '<div class="kw-mini">Loading…</div>'; pl = null; }
    if(pl){                                                                          /* v512: target from the app · achieved · score, per person */
      var tp = (pr.parts || []).filter(function(z){ return appOf(z) && !isPct(z); })[0], U2 = units(), tk = tp ? srcsOf(tp).map(function(e){ return resolve(e, U2); }).filter(Boolean)[0] : null;
      var money = function(v){ v = Math.round(Number(v) || 0); return v >= 100000 ? '₹' + Math.round(v / 1000) / 100 + ' L' : '₹' + v.toLocaleString('en-IN'); };
      pl.innerHTML = ppl.length ? '<table class="kw-t"><tr><th>Person</th>' + (tp ? '<th>Target (' + (tmode(tp) === 'app' ? 'from app' : 'one number') + ')</th><th style="text-align:right">Achieved</th>' : '') + '<th style="text-align:right">Score</th></tr>' + ppl.map(function(x){
        var sc = scoreOf(pr, x.raw), s2 = sc.score, cell = '';
        if(tp){ var av = (x.raw && x.raw.app && tk) ? x.raw.app[tk] : null, val = av ? Number(av[0]) || 0 : null, tg = tmode(tp) === 'app' ? (av ? Number(av[1]) || 0 : 0) : tgtOf(tp), isM = (U2[tk] === 'inr');
          var tgS = tg > 0 ? (isM ? money(tg) : fmt(tg)) + ' <span class="kw-mini">so far</span>' : (tmode(tp) === 'app' ? '<span class="kw-warn" style="font-size:11px">not set in ' + E(APPN[appOf(tp)] || 'the app') + '</span>' : '—');
          cell = '<td>' + tgS + '</td><td style="text-align:right">' + (val == null ? '<span class="kw-mini">—</span>' : (isM ? money(val) : fmt(val)) + (tg > 0 ? ' · ' + Math.round(val * 100 / tg) + '%' : '')) + '</td>'; }
        return '<tr style="cursor:pointer" data-pick="' + E(x.empId) + '"><td><b>' + E(x.name) + '</b><div class="kw-mini">' + E(x.role) + '</div></td>' + cell + '<td style="text-align:right;white-space:nowrap"><b style="color:' + colOf(s2) + '">' + (s2 == null ? '—' : s2) + '</b> <span class="kw-mini">' + E(gradeOf(s2)) + '</span></td></tr>'; }).join('') + '</table>' +
        '<div class="kw-mini" style="margin-top:6px">Tap a person → their preview. Score = own score with the weights on screen' + (tp && tmode(tp) === 'app' ? '; a person whose target is not set in the app earns 0 for ' + E(String(tp.name).split(' (')[0]) : '') + '.</div>' : '<div class="kw-mini">Nobody yet.</div>';
    }
    var sb = $('kwSave'); if(sb) sb.disabled = false;
    var ub = document.querySelector('[data-act="undo"]'); if(ub) ub.disabled = !dirty();
  }
  function ovRows(){ var d = W.draft, max = 0; d.profiles.forEach(function(p){ max = Math.max(max, p.parts.filter(function(x){ return x.src !== 'mis.att'; }).length); }); return {d:d, max:max}; }
  function allHtml(){
    var o = ovRows(), d = o.d, cols = [];
    for(var i = 0; i < o.max; i++) cols.push('Part ' + (i + 1));
    var cell = 'border:1px solid #9aa5b1;padding:8px;text-align:left;vertical-align:top';
    var t = '<div id="kwOv"><p style="font-family:Arial,sans-serif;font-size:15px;font-weight:bold;color:#111;margin:0 0 8px">Nakoda Diagnostics: KRA weights by role (total 100)' + (dirty() ? ' — NOT SAVED YET' : '') + '</p>' +
      '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px;color:#111"><tr style="background:#1f3a5f;color:#fff"><th style="' + cell + '">Role</th>' + cols.map(function(c){ return '<th style="' + cell + '">' + c + '</th>'; }).join('') + '<th style="' + cell + '">Attendance</th><th style="' + cell + '">Total</th></tr>' +
      d.profiles.map(function(p, k){ var parts = p.parts.filter(function(x){ return x.src !== 'mis.att'; }), att = p.parts.filter(function(x){ return x.src === 'mis.att'; }).reduce(function(a, x){ return a + (Number(x.w) || 0); }, 0);
        var tds = ''; for(var i = 0; i < o.max; i++){ var x = parts[i]; tds += '<td style="' + cell + '">' + (x ? E(x.name.split(' (')[0]) + ' <b>' + x.w + '</b>' + (x.name.indexOf(' (') > 0 ? '<br>(' + E(x.name.split(' (').slice(1).join(' (')) : '') : '—') + '</td>'; }
        return '<tr style="background:' + (k % 2 ? '#f2f5f8' : '#fff') + '"><td style="' + cell + ';font-weight:bold">' + E(p.name) + '</td>' + tds + '<td style="' + cell + '"><b>' + (att || '—') + '</b></td><td style="' + cell + ';font-weight:bold">' + total(p) + '</td></tr>'; }).join('') + '</table>' +
      '<p style="font-family:Arial,sans-serif;font-size:12px;color:#444;margin:8px 0 0">Each part = achieved ÷ target, capped at 100%. Managers: own % + team average. Grades: ' + grades().map(function(g, i, a){ return E(g.l) + ' ' + (i === a.length - 1 && g.min <= 0 ? 'below ' + (a[i - 1] ? a[i - 1].min : '') : g.min + '+'); }).join(', ') + '. Starts from 1 ' + monthName(d.from) + '.</p></div>';
    return '<div class="kw-card" style="overflow-x:auto">' + t + '</div>';
  }
  function waText(){
    var d = W.draft, L = ['*Nakoda Diagnostics: KRA weights by role (total 100)*', ''];
    d.profiles.forEach(function(p){ L.push('*' + p.name.toUpperCase() + '*'); p.parts.forEach(function(x){ L.push('• ' + x.name + ' – ' + x.w); }); L.push(''); });
    L.push('_Each part = achieved ÷ target, capped at 100%. Grades: ' + grades().map(function(g, i, a){ return g.l + ' ' + (i === a.length - 1 && g.min <= 0 ? 'below ' + (a[i - 1] ? a[i - 1].min : '') : g.min + '+'); }).join(', ') + '._');
    return L.join('\n');
  }
  function histHtml(){
    var h = W.data.history || [];
    return '<div class="kw-card"><table class="kw-t"><tr><th>When</th><th>Starts from</th><th>Change</th><th>By</th></tr>' + (h.length ? h.map(function(x){ return '<tr><td style="white-space:nowrap">' + E(x.at) + '</td><td>' + E(monthName(x.from)) + '</td><td>' + E(x.change).replace(/ \| /g, '<br>') + '</td><td>' + E(x.by) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="kw-mini">Nothing saved yet — until the first Save the old formula (40 done + 40 on time + 20 attendance) is used for everyone.</td></tr>') + '</table>' +
      '<div class="kw-mini" style="margin-top:8px">Old months keep the weights that were set for them. Nothing is ever deleted.</div></div>';
  }

  /* ---------- actions ---------- */
  function copyOv(kind){
    if(kind === 'w'){ var tx = waText(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function(){ say('Copied — paste in WhatsApp'); }, function(){ var t = document.createElement('textarea'); t.value = tx; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); say('Copied — paste in WhatsApp'); }catch(e){ say('Copy did not work here', true); } t.remove(); }); return; }
    var n = $('kwOv'); if(!n) return;
    var done = function(){ say('Copied — paste in email, Word, Docs or Excel'); };
    try{ if(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write){ navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([n.innerHTML], {type:'text/html'}), 'text/plain':new Blob([n.innerText], {type:'text/plain'})})]).then(done, sel); return; } }catch(e){}
    sel();
    function sel(){ var r = document.createRange(); r.selectNode(n); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try{ document.execCommand('copy'); done(); }catch(e){ say('Select the table and press Ctrl+C', true); } s.removeAllRanges(); }
  }
  function validate(){
    var d = W.draft, seen = {};
    for(var i = 0; i < d.profiles.length; i++){
      var p = d.profiles[i]; if(!String(p.name || '').trim()) return {p:p, m:'Every role needs a name.'};
      if(!p.parts.length) return {p:p, m:p.name + ': add at least one part.'};
      for(var k = 0; k < p.parts.length; k++){ var x = p.parts[k]; if(!String(x.name || '').trim()) return {p:p, m:p.name + ': every part needs a name.'}; if(!x.src) return {p:p, m:p.name + ' · ' + x.name + ': pick where it is counted from.'}; }
      var t = total(p); if(t !== 100) return {p:p, m:p.name + ': weights total ' + t + '% — they must total exactly 100%.'};
      for(var j = 0; j < (p.roles || []).length; j++){ var r = p.roles[j].toLowerCase(); if(seen[r]) return {p:p, m:'"' + p.roles[j] + '" is in two KRAs.'}; seen[r] = 1; }
    }
    return null;
  }
  /* v499b INSTANT SAVE: “Saved ✓” at once, the server is told in the background; if it refuses, your changes stay on screen as not saved */
  function save(){
    var v = validate(); if(v){ W.sel = v.p.id; W.tab = 'edit'; paint(); say(v.m, true); return; }
    if(W.saving) return;
    var sent = clone(W.draft), before = clone(W.data.draft), beforeSaved = W.data.saved, t1 = (W.data.today || '').slice(0, 8) + '01';
    var me = (window.S && S.user && S.user.FullName) || '', hist = {at:'saving…', by:me, from:sent.from, change:'(saving…)'};
    W.saving = true; W.data.draft = clone(sent); W.data.saved = true; (W.data.history = W.data.history || []).unshift(hist);
    try{ window.__kwGrades = sent.grades; }catch(e){}
    say(sent.from <= t1 ? 'Saved ✓ — KRA & KPI now uses these weights' : 'Saved ✓ — starts from 1 ' + monthName(sent.from));
    paint();
    post({op:'kwSave', data:sent}).then(function(r){
      W.saving = false;
      if(!r || !r.ok){ fail((r && r.error) || 'not saved'); return; }
      hist.at = r.at; hist.change = r.change; lsPut(W.data);
      try{ if(typeof window.__kraReset === 'function') window.__kraReset(); }catch(e){}
      paint();
    }, function(e){ W.saving = false; fail('network: ' + (e && e.message || e)); });
    function fail(m){
      W.data.draft = before; W.data.saved = beforeSaved; W.data.history = (W.data.history || []).filter(function(h){ return h !== hist; });
      W.draft = sent; lsPut(W.data); paint(); say('NOT saved — ' + m + '. Your changes are still on screen — press Save again.', true);
    }
  }
  /* v506: put the agreed structure into every role (keeps each role's MIS roles and targets) — then Save */
  function hasNew(){ return W.draft.profiles.some(function(x){ return (x.parts || []).some(function(z){ return srcsOf(z).some(function(e){ return /^mis\.(w\.|team|tasks)/.test(e.src); }); }); }); }
  function applyNew(){
    var S = (W.data && W.data.seed506) || []; if(!S.length) return say('Reload the page first', true);
    if(!confirm('Put the new structure (work done on time · late counts ½ · Team performance for managers) into the roles below?\n\n' + S.map(function(x){ return x.name + ': ' + x.parts.map(function(z){ return z.name + ' ' + z.w; }).join(' · '); }).join('\n') + '\n\nMIS roles and targets you typed are kept. Nothing is saved until you press Save weights.')) return;
    var match = function(sp){ var re = sp.id === 'opsmgr' ? /op(e)?ration/i : null; return W.draft.profiles.filter(function(x){ return x.id === sp.id || (re && re.test(x.name)) || String(x.name).toLowerCase() === String(sp.name).toLowerCase(); })[0]; };
    S.forEach(function(sp){
      var cur = match(sp), parts = clone(sp.parts);
      if(cur){ parts.forEach(function(np){ var old = (cur.parts || []).filter(function(op){ return op.name === np.name || op.src === np.src; })[0]; if(old && old.tgt) { np.tgt = old.tgt; np.per = old.per; } }); cur.parts = parts; if(sp.id === 'opsmgr') cur.mgrOwn = 0; }
      else { var np2 = clone(sp); np2.roles = []; Object.keys(W.data.roles || {}).forEach(function(r){ if(sp.id === 'opsmgr' && /op(e)?ration/i.test(r) && !W.draft.profiles.some(function(x){ return (x.roles || []).some(function(z){ return z.toLowerCase() === r.toLowerCase(); }); })) np2.roles.push(r); }); W.draft.profiles.splice(Math.max(0, W.draft.profiles.length - 1), 0, np2); }
    });
    W.draft.att = W.draft.att || {grace:15, half:0.5, on:true}; W.ed = null; paint(); say('New structure put in — check it, then press Save weights');
  }
  function wire(p){
    p.onclick = function(ev){
      var t = ev.target.closest('[data-tab],[data-sel],[data-act],[data-copy],[data-pick],[data-ed],[data-srcpick],[data-srcdel],[data-per],[data-wstep],[data-addrole],[data-late],[data-atth],[data-tmode],[data-addp],[data-popp],[data-pstart],[data-stop],[data-slabadd],[data-slabdel]'); if(!t || t.tagName === 'SELECT') return;
      if(t.dataset.stop && !ev.target.closest('[data-act],[data-popp],[data-pstart]')) return;
      if(t.dataset.ed != null && t.dataset.act == null){ W.ed = Number(t.dataset.ed); paint(); var dn = p.querySelector('.kw-drw [data-p="name"]'); if(dn && !prof().parts[W.ed].name) dn.focus(); return; }
      if(t.dataset.srcpick != null){ var px = prof().parts[W.ed]; if(!px) return; var L0 = srcsOf(px).slice(); if(!L0.some(function(e){ return e.src === t.dataset.srcpick; })) L0.push({src:t.dataset.srcpick, label:t.dataset.lab || ''}); px.srcs = L0; px.src = L0[0].src;
        if(!px.name) px.name = t.dataset.lab || ''; W.adding = false; W.q = ''; paint(); return; }
      if(t.dataset.srcdel != null){ var pd = prof().parts[W.ed]; if(!pd) return; var L1 = srcsOf(pd).slice(); L1.splice(Number(t.dataset.srcdel), 1); pd.srcs = L1; pd.src = L1.length ? L1[0].src : ''; paint(); return; }
      if(t.dataset.per){ var pp = prof().parts[W.ed]; if(!pp) return;
        /* v511 — per WEEK: kept as a day target (week ÷ 6 working days) so the server's monthly math stays the same; wk = the number you typed */
        var shown = String(pp.wk != null ? pp.wk : (pp.tgt == null ? '' : pp.tgt)).replace(/[^\d.]/g, '');
        if(t.dataset.per === 'week'){ pp.wk = shown; pp.per = 'day'; pp.tgt = shown ? String(Math.round(Number(shown) / 6 * 100) / 100) : ''; }
        else { if(pp.wk != null){ pp.tgt = shown; delete pp.wk; } pp.per = t.dataset.per; }
        var on = pp.wk != null ? 'week' : pp.per;
        [].forEach.call(p.querySelectorAll('[data-per]'), function(e){ e.classList.toggle('on', e.dataset.per === on); }); calc(); return; }
      if(t.dataset.wstep){ var pw = prof().parts[W.ed]; if(!pw) return; pw.w = Math.max(0, Math.min(100, (Number(pw.w) || 0) + Number(t.dataset.wstep))); var wi = p.querySelector('.kw-drw [data-p="w"]'); if(wi) wi.value = pw.w; calc(); return; }
      if(t.dataset.tmode){ var pt = prof().parts[W.ed]; if(!pt) return; if(t.dataset.tmode === 'slab'){ pt.mode = 'slab'; if(!pt.slabs || !pt.slabs.length) pt.slabs = SLAB0.map(function(s){ return {from:s.from, pts:s.pts}; }); pt.tgt = ''; delete pt.wk; delete pt.tm; }
        else { delete pt.mode; if(t.dataset.tmode === 'app'){ pt.tgt = ''; delete pt.wk; delete pt.tm; } else pt.tm = 'one'; } paint(); return; }   /* v532: + slab */
      if(t.dataset.slabadd){ var ps = prof().parts[W.ed]; if(!ps) return; ps.slabs = ps.slabs || []; var ls = ps.slabs[ps.slabs.length - 1]; ps.slabs.push({from:ls ? Number(ls.from) * 2 : 500, pts:ls ? Number(ls.pts) + 5 : 5}); paint(); return; }
      if(t.dataset.slabdel != null){ var pz = prof().parts[W.ed]; if(!pz || !pz.slabs) return; pz.slabs.splice(Number(t.dataset.slabdel), 1); paint(); return; }
      if(t.dataset.late != null){ var pl0 = prof().parts[W.ed]; if(!pl0) return; pl0.late = Number(t.dataset.late); if(pl0.late === 0.5) delete pl0.late; [].forEach.call(p.querySelectorAll('[data-late]'), function(e){ e.classList.toggle('on', Number(e.dataset.late) === lateOf(pl0)); }); calc(); return; }
      if(t.dataset.atth != null){ W.draft.att = W.draft.att || {grace:15, half:0.5, on:true}; W.draft.att.half = Number(t.dataset.atth); [].forEach.call(p.querySelectorAll('[data-atth]'), function(e){ e.classList.toggle('on', Number(e.dataset.atth) === W.draft.att.half); }); calc(); return; }
      if(t.dataset.addp != null){ var pa2 = prof(), st2 = staffOf(t.dataset.addp); if(!st2) return;   /* v508: person added by name to this KRA (taken out of any other KRA) */
        var ownK = W.draft.profiles.filter(function(q){ return q.person && String(q.person.empId) === String(st2.empId); })[0];
        if(ownK && !confirm(st2.name + ' has an own KRA. Remove it and use “' + pa2.name + '”?')) return;
        if(ownK) W.draft.profiles = W.draft.profiles.filter(function(q){ return q !== ownK; });
        W.draft.profiles.forEach(function(q){ if(q.people) q.people = q.people.filter(function(z){ return String(z.empId) !== String(st2.empId); }); });
        pa2.people = (pa2.people || []).concat([{empId:st2.empId, name:st2.name}]); W.pq = ''; paint(); say(st2.name + ' → ' + pa2.name + ' — press Save weights'); return; }
      if(t.dataset.popp != null){ W.pop.empId = t.dataset.popp; var sp = staffOf(t.dataset.popp); W.pop.q = sp ? sp.name : W.pop.q; paint(); return; }
      if(t.dataset.pstart){ W.pop.start = t.dataset.pstart; [].forEach.call(p.querySelectorAll('[data-pstart]'), function(e){ e.classList.toggle('on', e.dataset.pstart === W.pop.start); }); return; }
      if(t.dataset.tab){ W.tab = t.dataset.tab; paint(); return; }
      if(t.dataset.addrole){ var pa = prof(); pa.roles = pa.roles || []; if(pa.roles.indexOf(t.dataset.addrole) < 0) pa.roles.push(t.dataset.addrole); paint(); say('Added “' + t.dataset.addrole + '” — press Save weights'); return; }
      if(t.dataset.copy){ copyOv(t.dataset.copy); return; }
      if(t.dataset.sel){ W.sel = t.dataset.sel; W.prev = ''; W.ed = null; W.ren = 0; paint(); return; }
      if(t.dataset.pick){ W.prev = t.dataset.pick; var s = p.querySelector('[data-act="prev"]'); if(s) s.value = W.prev; calc(); return; }
      var a = t.dataset.act, pr = prof(), i = Number(t.dataset.i), d = W.draft;
      if(a === 'addPart'){ pr.parts.push({name:'', src:'', tgt:'', per:'month', w:0}); W.ed = pr.parts.length - 1; paint(); var ins = p.querySelector('.kw-drw [data-p="name"]'); if(ins) ins.focus(); }
      else if(a === 'delPart'){ if(pr.parts[i] && pr.parts[i].name && !confirm('Remove the part "' + pr.parts[i].name + '"?')) return; pr.parts.splice(i, 1); W.ed = null; paint(); }
      else if(a === 'edDone'){ W.ed = null; W.adding = false; W.q = ''; paint(); }
      else if(a === 'addSrc'){ W.adding = true; W.q = ''; paint(); var qi = $('kwQ'); if(qi) qi.focus(); }
      else if(a === 'wantAdd'){ var pw2 = pr.parts[W.ed]; if(!pw2 || !String(W.q || '').trim()) return; var lab = String(W.q).trim().replace(/\s+/g, ' ').replace(/\b\w/g, function(m){ return m.toUpperCase(); }), app = ($('kwWantApp') || {}).value || 'sales';
        var key = app + '.' + lab.toLowerCase().replace(/[^a-z0-9]+(.)/g, function(m, c){ return c.toUpperCase(); }).replace(/[^a-zA-Z0-9]/g, ''); var L2 = srcsOf(pw2).slice(); if(!L2.some(function(e){ return e.src === key; })) L2.push({src:key, label:lab}); pw2.srcs = L2; pw2.src = L2[0].src; if(!pw2.name) pw2.name = lab; W.adding = false; W.q = ''; paint(); say('Saved as a wanted number — it connects by itself when ' + appName(app) + ' sends it'); }
      else if(a === 'wantCopy' || a === 'wantCsv'){ var WL = wantedList(); if(a === 'wantCopy'){ var tx = 'Numbers the MIS KRA needs from the apps:\n' + WL.map(function(x){ return '• ' + x.num + ' — ' + x.app + ' (used in ' + x.used + ') — ' + (x.live ? 'live' : 'waiting'); }).join('\n'); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function(){ say('Copied'); }, function(){ say('Copy did not work here', true); }); }
        else { var csv = '\ufeff' + [['Number', 'App', 'Used in', 'Status']].concat(WL.map(function(x){ return [x.num, x.app, x.used, x.live ? 'live' : 'waiting']; })).map(function(r){ return r.map(function(v){ return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'); var bl = new Blob([csv], {type:'text/csv'}), u3 = URL.createObjectURL(bl), aa = document.createElement('a'); aa.href = u3; aa.download = 'KRA-wanted-numbers.csv'; document.body.appendChild(aa); aa.click(); setTimeout(function(){ URL.revokeObjectURL(u3); aa.remove(); }, 400); } }
      else if(a === 'ren'){ W.ren = 1; paint(); var rn2 = p.querySelector('[data-pr="name"]'); if(rn2){ rn2.focus(); rn2.select(); } }
      else if(a === 'renDone'){ W.ren = 0; paint(); }
      else if(a === 'addRole'){ var id = 'r' + Date.now().toString(36); d.profiles.splice(Math.max(0, d.profiles.length - 1), 0, {id:id, name:'New role', roles:[], mgrOwn:50, parts:[{name:'', src:'', tgt:'', per:'month', w:85}, {name:'Attendance', src:'mis.att', tgt:'', per:'month', w:15}]}); W.sel = id; W.ed = null; W.ren = 1; paint(); var nm = p.querySelector('[data-pr="name"]'); if(nm){ nm.focus(); nm.select(); } }
      else if(a === 'delRole'){ if(pr.id === 'default') return; if(!confirm(pr.person ? 'Remove ' + pr.person.name + '\'s own KRA? They go back to their role KRA after you save.' : 'Remove the KRA "' + pr.name + '"? Its people will use Default after you save.')) return; d.profiles = d.profiles.filter(function(x){ return x !== pr; }); W.sel = d.profiles[0].id; paint(); }
      else if(a === 'delMisRole'){ pr.roles.splice(i, 1); paint(); }
      else if(a === 'addGrade'){ d.grades.push({l:'New grade', min:50}); paint(); }
      else if(a === 'delGrade'){ d.grades.splice(i, 1); paint(); }
      else if(a === 'undo'){ W.ed = null; W.ren = 0; W.draft = clone(W.data.draft); if(!W.draft.profiles.some(function(x){ return x.id === W.sel; })) W.sel = W.draft.profiles[0].id; paint(); }
      else if(a === 'save'){ save(); }
      else if(a === 'apply506'){ applyNew(); }
      else if(a === 'askApps'){ if(!W.pBusy){ loadPeople(true); paint(); say('Asking every app for fresh numbers…'); } }
      else if(a === 'addPerson'){ W.pop = {q:'', empId:'', start:'role', other:(W.draft.profiles.filter(function(q){ return !q.person; })[0] || {}).id, focus:1}; paint(); }
      else if(a === 'popClose'){ if(ev.target.closest('.kw-pop') && t.classList.contains('kw-ovl')) return; W.pop = null; paint(); }
      else if(a === 'popCreate'){ createOwn(); }
      else if(a === 'delPerson'){ (pr.people || []).splice(i, 1); paint(); }
      else if(a === 'resetOwn'){ var fb = fromOf(pr); if(fb && confirm('Make ' + pr.person.name + '\'s KRA the same as ' + fb.name + ' again?')){ pr.parts = clone(fb.parts); W.ed = null; paint(); } }
      else if(a === 'attOn'){ W.draft.att = W.draft.att || {grace:15, half:0.5, on:true}; W.draft.att.on = !(W.draft.att.on !== false); paint(); }
    };
    p.oninput = function(ev){
      var t = ev.target, pr = prof(); if(!pr) return;
      if(t.dataset.pq){ W.pq = t.value; var pd = $('kwPq'); if(pd) pd.innerHTML = pqHtml(W.pq, 'add'); return; }
      if(t.dataset.popq){ W.pop.q = t.value; W.pop.empId = ''; var pd2 = $('kwPopq'); if(pd2) pd2.innerHTML = pqHtml(W.pop.q, 'pop'); var cb = document.querySelector('[data-act="popCreate"]'); if(cb) cb.disabled = true; return; }
      if(t.dataset.slab){ var xs = pr.parts[W.ed]; if(!xs || !xs.slabs) return; var si = xs.slabs[Number(t.dataset.si)]; if(!si) return; t.value = t.value.replace(/[^\d]/g, '').slice(0, 9); si[t.dataset.slab] = t.value === '' ? 0 : Number(t.value); calc(); return; }   /* v532 */
      if(t.dataset.q){ W.q = t.value; var sg = $('kwSug'); if(sg) sg.innerHTML = sugHtml(W.q); return; }   /* v503: suggestions only, no redraw */
      if(t.dataset.p && t.tagName === 'INPUT'){ var x = pr.parts[Number(t.dataset.i)]; if(!x) return; if(t.dataset.p === 'w'){ t.value = t.value.replace(/[^\d]/g, '').slice(0, 3); x.w = t.value === '' ? 0 : Number(t.value); } else if(t.dataset.p === 'tgt'){ t.value = t.value.replace(/[^\d.]/g, ''); if(x.wk != null){ x.wk = t.value; x.tgt = t.value ? String(Math.round(Number(t.value) / 6 * 100) / 100) : ''; } else x.tgt = t.value; } else x[t.dataset.p] = t.value; calc(); }
      else if(t.dataset.pr){ if(t.dataset.pr === 'mgrOwn'){ t.value = t.value.replace(/[^\d]/g, '').slice(0, 3); pr.mgrOwn = Math.min(100, Number(t.value) || 0); } else { pr.name = t.value; var s = p.querySelector('.kw-role.on span'); if(s) s.textContent = t.value; } calc(); }
      else if(t.dataset.att === 'grace'){ t.value = t.value.replace(/[^\d]/g, '').slice(0, 3); W.draft.att = W.draft.att || {grace:15, half:0.5, on:true}; W.draft.att.grace = Math.min(120, Number(t.value) || 0); calc(); }
      else if(t.dataset.g){ var g = W.draft.grades[Number(t.dataset.i)]; if(!g) return; if(t.dataset.g === 'min'){ t.value = t.value.replace(/[^\d]/g, '').slice(0, 3); g.min = Number(t.value) || 0; } else g.l = t.value; calc(); }
    };
    p.onkeydown = function(ev){ if(ev.target && ev.target.dataset && ev.target.dataset.q && ev.key === 'Enter'){ ev.preventDefault(); var b0 = p.querySelector('#kwSug .best') || p.querySelector('#kwSug [data-srcpick]'); if(b0 && String(W.q || '').trim()) b0.click(); else { var wa = p.querySelector('[data-act="wantAdd"]'); if(wa) wa.click(); } } };
    p.onchange = function(ev){
      var t = ev.target, pr = prof(); if(!pr) return;
      if(t.tagName !== 'SELECT') return;
      if(t.dataset.p === 'src'){ var x = pr.parts[Number(t.dataset.i)]; x.src = t.value; if(!x.name){ var c = (W.data.catalog || []).filter(function(z){ return z.src === t.value; })[0]; if(c) x.name = c.label.split(' · ').slice(-1)[0]; } paint(); }
      else if(t.dataset.p === 'per'){ pr.parts[Number(t.dataset.i)].per = t.value; calc(); }
      else if(t.dataset.act === 'addMisRole'){ if(t.value){ pr.roles = pr.roles || []; pr.roles.push(t.value); paint(); } }
      else if(t.dataset.act === 'from'){ W.draft.from = t.value; calc(); }
      else if(t.dataset.act === 'prev'){ W.prev = t.value; calc(); }
      else if(t.dataset.act === 'popOther'){ W.pop.other = t.value; W.pop.start = 'other'; [].forEach.call(p.querySelectorAll('[data-pstart]'), function(e){ e.classList.toggle('on', e.dataset.pstart === 'other'); }); }
    };
  }

  /* ---------- menu (MIS admin only) + go('kraw') ---------- */
  function checkAdmin(){
    var t = tok(); if(!t) return;
    if(W.meTok === t && W.admin != null) return;
    try{ var c = JSON.parse(localStorage.getItem('kw_me') || 'null'); if(c && c.tok === t){ W.meTok = t; W.admin = c.admin; return; } }catch(e){}
    if(W.meBusy) return; W.meBusy = true;
    post({op:'kwMe'}).then(function(r){ W.meBusy = false; W.meTok = t; W.admin = !!(r && r.ok && r.admin); try{ localStorage.setItem('kw_me', JSON.stringify({tok:t, admin:W.admin})); }catch(e){} }, function(){ W.meBusy = false; });
  }
  function addNav(){
    checkAdmin();
    var n = $('navKraw');
    if(!W.admin || W.meTok !== tok()){ if(n) n.remove(); return; }
    prefetch();
    if(n) return;
    var after = $('navKra') || document.querySelector('.nav-item[data-page="attendance"]'); if(!after) return;
    n = document.createElement('div'); n.className = 'nav-item'; n.id = 'navKraw'; n.setAttribute('data-page', 'kraw');
    n.innerHTML = '<span class="ic">⚖</span> KRA weights <span style="background:#6D3FC0;color:#fff;border-radius:4px;font-size:10px;padding:1px 5px;margin-left:4px;font-weight:700">MIS</span>';
    n.addEventListener('click', function(){ if(typeof window.go === 'function') window.go('kraw'); });
    after.parentNode.insertBefore(n, after.nextSibling);
  }
  window.renderKraWeights = function(){ css(); checkAdmin(); if(W.admin !== true && W.meTok === tok()){ var p = page(); if(p) p.innerHTML = '<div class="kw-card">Only the MIS admin can open KRA weights.</div>'; return; } paint(); load(false); };
  if(typeof window.go === 'function' && !window.go.__kraw){
    var g0 = window.go;
    window.go = function(pg){
      if(pg === 'kraw' && dirty() === false){}
      var r = g0.apply(this, arguments), p = page();
      if(p) p.classList.toggle('hidden', pg !== 'kraw');
      if(pg === 'kraw'){
        [].map.call(document.querySelectorAll('[id^="page-"]'), function(e){ return e; }).forEach(function(e){ if(e.id !== 'page-kraw') e.classList.add('hidden'); });
        [].forEach.call(document.querySelectorAll('.nav-item'), function(n){ n.classList.toggle('active', n.getAttribute('data-page') === 'kraw'); });
        try{ var tt = $('pageTitle'); if(tt) tt.textContent = 'KRA weights'; }catch(e){}
        window.renderKraWeights();
      }
      return r;
    };
    window.go.__kraw = 1;
  }
  window.addEventListener('beforeunload', function(e){ if(dirty()){ e.preventDefault(); e.returnValue = ''; } });
  setInterval(function(){ if(window.S && S.user) addNav(); else { var n = $('navKraw'); if(n) n.remove(); } }, 1500);
})();



