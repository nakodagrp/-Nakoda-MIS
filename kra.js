/* ==== kra.js ============================================================== */
/* ============================================================================================
 *  Nakoda MIS — KRA & KPI page (menu tab, like Leave / Training)                    kra.js   v499 (person page: month, KRA boxes, all activity with counted-in, tasks, attendance) · v498 (role KRA weights + grades from ⚖ KRA weights; v481)
 *  · Every person — profile cards: photo (or initials), score ring, Excellent / Good / Average / Poor, system chip.
 *  · By branch — one box per branch: team average ring + each person.   · My score   · How it is counted
 *  · Tap a profile → that person's dashboard: score, 6 tiles, KRA by system, trend, open work from every app,
 *    attendance calendar, activity of the last 7 days.  Everyone sees everyone (asked 26 Nov).
 *  v483: level boxes (Excellent · Good · Average · Poor) are buttons — tap → lifts, only those people below; doctors left out;
 *        INSTANT — the list and every profile are kept on this device and shown at once, then refreshed quietly
 *        (all profiles come in ONE call, op 'persons').
 *  Backend: 45_DashHub 'dhub' op 'kpi' + op 'person' / 'persons' (52_WorkKra.gs v483). Loads after dashhub.js.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {};
  var K = {pm:'', kp:{}, kpBusy:'', af:'all', showAll:0, tf:'all', tab:'all', per:'month', branch:'', role:'', data:null, busy:false, who:'', person:null, pBusy:false, at:0, lvl:'', pc:null, pcAt:0, pcBusy:false};
  /* v483 — saved on this device (per login) so every screen opens at once */
  var LS = 'kr_cache_v1';
  function lsGet(){ try{ var o = JSON.parse(localStorage.getItem(LS) || 'null'); return o && o.tok === localStorage.getItem('nk_tok') ? o : null; }catch(e){ return null; } }
  function lsPut(k, v){ try{ var o = lsGet() || {tok:localStorage.getItem('nk_tok')}; o[k] = v; var s = JSON.stringify(o); if(s.length < 3000000) localStorage.setItem(LS, s); }catch(e){} }
  function dKey(){ return 'd|' + K.per + '|' + K.branch + '|' + K.role; }
  function isDoc(r){ return /patholog|doctor|radiolog|physician/i.test(String(r.role || '')) || /^dr\.?\s/i.test(String(r.name || '').trim()); }
  var APPC = {crm:['Nakoda CRM','#DA1017'], pc:['PathConnect','#169873'], mkt:['Marketing','#1f5fbf'], sales:['Nakoda Sales','#F2552B'], mis:['MIS Tasks','#6b4bd6'], phlebo:['Phlebo Visit','#0e7490'], hr:['Nakoda HR','#b4236a'], cnt:['Nakoda Content','#7c3aed'], acc:['Nakoda Accounts','#0f766e']};   /* v539: + HR, Content, Accounts */
  var AV = [['#fdecec','#DA1017'],['#e6f6f0','#169873'],['#e8eefb','#1f5fbf'],['#fff1ec','#F2552B'],['#efeafd','#6b4bd6'],['#e0f7fa','#0e7490']];
  function $(i){ return document.getElementById(i); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function post(b){ b.action = 'dhub'; b.token = tok(); return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow'}).then(function(r){ return r.json(); }); }
  function col(v){ return v == null ? '#9aa0a6' : v >= 90 ? '#1a7f37' : v >= 60 ? '#c78a00' : '#DA1017'; }
  /* v498: grades come from the MIS ▸ KRA weights tab (server sends them); old 4 grades until something is saved */
  var GR0 = [{l:'Excellent', min:90}, {l:'Good', min:75}, {l:'Average', min:60}, {l:'Poor', min:0}];
  function GR(){ var g = (K.data && K.data.grades) || window.__kwGrades || GR0; return g.slice().sort(function(a, b){ return b.min - a.min; }); }
  function lab(v){ if(v == null) return ''; var g = GR(); for(var i = 0; i < g.length; i++) if(v >= g[i].min) return g[i].l; return g.length ? g[g.length - 1].l : ''; }
  function gcol(i, n){ return i === 0 ? '#1a7f37' : i === n - 1 ? '#DA1017' : '#c78a00'; }
  function pct(a, b){ return b ? Math.round(a * 100 / b) : 0; }
  function ini(n){ return E(String(n || '?').trim().split(/\s+/).map(function(w){ return w[0] || ''; }).join('').slice(0, 2).toUpperCase()); }
  function hash(s){ var h = 0; s = String(s || ''); for(var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function av(p, size){
    var c = AV[hash(p.empId || p.name) % AV.length], s = size || 44, ph = String(p.photo || '');
    var inner = ph ? '<img src="' + E(ph) + '" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">' : '';
    return '<div class="kr-av" style="width:' + s + 'px;height:' + s + 'px;background:' + c[0] + ';color:' + c[1] + ';font-size:' + Math.round(s * .36) + 'px">' + (inner || ini(p.name)) + (inner ? '<span>' + ini(p.name) + '</span>' : '') + '</div>';
  }
  function ring(v, s){
    s = s || 56; var r = s / 2 - 5, c = 2 * Math.PI * r, d = v == null ? 0 : c * Math.min(100, v) / 100;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '"><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="#eef0f4" stroke-width="5"/>' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + col(v) + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + d + ' ' + c + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/>' +
      '<text x="50%" y="53%" text-anchor="middle" dominant-baseline="middle" font-size="' + Math.round(s * .3) + '" font-weight="800" fill="' + col(v) + '">' + (v == null ? '—' : v) + '</text></svg>';
  }
  function chip(s){ var a = APPC[s.id] || [s.name, s.color || '#555']; return '<span class="kr-chip" style="background:' + E(s.color || a[1]) + '">' + E(s.name || a[0]) + '</span>'; }
  function chips(p){ var k = p.kra && p.kra.profile && p.kra.profileId !== 'default' ? '<span class="kr-chip" style="background:#6D3FC0">KRA · ' + E(p.kra.profile) + '</span> ' : '';   /* v498 */
    return k + ((p.systems || []).length ? p.systems.map(chip).join(' ') : (k ? '' : '<span class="kr-mut">Attendance only</span>')); }
  function css(){
    if($('krCss')) return;
    var s = document.createElement('style'); s.id = 'krCss';
    s.textContent =
      '.kr-wrap{max-width:1400px}.kr-card{background:#fff;border:1px solid #ecedf0;border-radius:16px;box-shadow:0 4px 16px rgba(0,0,0,.05);padding:16px 18px;margin-bottom:14px}' +
      '.kr-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.kr-h h2{margin:0;font-size:20px}' +
      '.kr-f{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.kr-c{border:1px solid #dde1e8;background:#fff;border-radius:18px;padding:6px 12px;font-size:12.5px;font-weight:700;color:#666;cursor:pointer}.kr-c.on{background:#222;color:#fff;border-color:#222}' +
      '.kr-sel{border:1px solid #dde1e8;border-radius:9px;padding:6px 10px;font-size:12.5px;background:#fff}' +
      '.kr-tabs{display:flex;gap:22px;border-bottom:1px solid #eceef2;margin:12px 0 14px;overflow-x:auto}.kr-tabs span{padding:8px 2px;font-size:14px;color:#666;cursor:pointer;white-space:nowrap}.kr-tabs .on{color:#DA1017;font-weight:800;border-bottom:3px solid #DA1017}' +
      '.kr-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.kr-sum div{border:1px solid #eceef2;border-radius:12px;padding:10px 12px;background:#fff;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;transition:transform .18s cubic-bezier(.3,1.6,.6,1),box-shadow .18s}.kr-sum div:hover{transform:translateY(-3px);box-shadow:0 6px 14px rgba(0,0,0,.07)}.kr-sum div.on{transform:translateY(-6px);box-shadow:0 10px 20px rgba(0,0,0,.12);border-width:2px}.kr-sum div:active{transform:translateY(-4px) scale(.98)}.kr-sum span{display:block;margin-top:2px}.kr-sum small{font-size:11px;color:#888;font-weight:700}.kr-sum b{display:block;font-size:24px}' +
      '.kr-srch{display:flex;gap:10px;align-items:center;margin:0 0 12px}.kr-srch input{flex:1;max-width:520px;border:1px solid #dde2e8;border-radius:10px;padding:10px 14px;font-size:14.5px;background:#fff;outline:none}.kr-srch input:focus{border-color:#16202c;box-shadow:0 0 0 3px rgba(22,32,44,.08)}' +
      '.kr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}' +
      '.kr-p{border:1px solid #eceef2;border-radius:14px;padding:12px 10px;text-align:center;position:relative;cursor:pointer;transition:transform .15s,box-shadow .15s;background:#fff}.kr-p:hover{transform:translateY(-3px);box-shadow:0 8px 18px rgba(0,0,0,.08)}' +
      '.kr-p .rk{position:absolute;left:10px;top:8px;color:#bbb;font-weight:800;font-size:12px}.kr-p b{display:block;font-size:13px;margin-top:6px}.kr-mut{color:#888;font-size:11.5px}' +
      '.kr-av{border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;overflow:hidden;position:relative;flex:none;border:2px solid #fff;box-shadow:0 0 0 1px #e3e6ec}.kr-av img{position:absolute;inset:0}' +
      '.kr-chip{display:inline-block;color:#fff;border-radius:5px;padding:2px 7px;font-size:10px;font-weight:800;margin:1px}' +
      '.kr-lb{font-size:11.5px;font-weight:800}' +
      '.kr-br{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}.kr-bx{border:1px solid #eceef2;border-radius:14px;padding:12px}' +
      '.kr-pr{display:flex;align-items:center;gap:8px;padding:5px 0;cursor:pointer}.kr-bar{height:7px;background:#eef0f4;border-radius:5px;overflow:hidden}.kr-bar i{display:block;height:100%}' +
      '.kr-hero{display:flex;gap:18px;align-items:center;background:linear-gradient(120deg,#fff 55%,#fdecec)}' +
      '.kr-mon{display:flex;gap:6px;align-items:center;margin-top:10px;flex-wrap:wrap}.kr-c.on{background:#16202c;color:#fff;border-color:#16202c}.kr-sel{border:1px solid #d5dbe3;border-radius:18px;padding:5px 10px;font-size:12.5px;font-weight:700;background:#fff;font-family:inherit}' +
      '.kr-kt{display:grid;gap:12px;margin-bottom:8px}.kr-kb{background:#fff;border:1px solid #ecedf0;border-radius:14px;padding:13px 14px;position:relative;min-width:0}.kr-kb.grey{background:#f6f7f9;color:#9aa0a6}.kr-kb small{display:block;font-size:10.5px;color:#777;font-weight:800;letter-spacing:.04em;padding-right:44px}.kr-kb b{display:block;font-size:24px;margin:4px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kr-of{font-size:14px;color:#888;font-weight:600}' +
      '.kr-w{position:absolute;right:10px;top:10px;font-size:11px;background:#eef2f7;border-radius:10px;padding:2px 8px;font-weight:800;color:#334}.kr-pt{display:flex;justify-content:space-between;font-size:12.5px;font-weight:800}.kr-own{text-align:right;font-weight:800;font-size:14px;margin:4px 4px 14px}.kr-own b{font-size:20px}' +
      '.kr-fl{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 10px}.kr-tg{display:inline-block;border-radius:10px;padding:2px 8px;font-size:11.5px;font-weight:800;margin:0 4px 4px 0}.kr-tg.ok{background:#e7f6ec;color:#1e6b3f}.kr-tg.amt{background:#fff1dc;color:#8a4b00}.kr-tg.att{background:#f1eafd;color:#5b2fa8}.kr-tg.bad{background:#fdecec;color:#b3261e}.kr-tg.no{background:#f1f3f5;color:#6b7684}' +
      '.kr-pn{background:#fff4d6;color:#8a4b00;border-radius:12px;padding:10px 14px;font-size:13px;font-weight:700;margin-bottom:10px}.kr-wrap{overflow-x:auto}' +
      '@media(max-width:1650px){.kr-2{grid-template-columns:1fr}}' +
      '.kr-lbx{font-size:11px;font-weight:800;color:#7a8494;letter-spacing:.04em;text-transform:uppercase;margin-bottom:8px}.kr-sb{display:flex;height:28px;border-radius:8px;overflow:hidden;border:1px solid #e1e6ec;margin-bottom:8px}.kr-sb div{display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden}' +
      '.kr-lg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#5b6675}.kr-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
      '.kr-rule{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:#f7f9fc;border:1px solid #e1e6ec;border-radius:12px;padding:10px 14px;font-size:12.5px;margin-bottom:14px}.kr-rsep{border-left:1px solid #dde2e8;padding-left:14px}' +
      '.kr-tg.late{background:#fff1d6;color:#8a4b00}.kr-chs{display:flex;flex-wrap:wrap;gap:2px;margin-top:4px}.kr-calc{font-size:11px;color:#5b6675;margin-top:4px;font-family:ui-monospace,Consolas,monospace}.kr-from{display:inline-block;font-size:11px;color:#1f4e9c;background:#eef3fb;border-radius:6px;padding:2px 7px;margin-top:7px}' +
      '.kr-ts{display:grid;grid-template-columns:1.5fr repeat(6,1fr);padding:0}.kr-ts>div{padding:12px 14px;border-right:1px solid #eef0f3}.kr-ts>div:last-child{border:0}.kr-ts small{font-size:10.5px;color:#7a8494;font-weight:800;display:block}.kr-ts b{display:block;font-size:22px}' +
      '.kr-cal div{height:auto!important;min-height:38px;flex-direction:column;padding:3px 0}' +
      '.kr-date{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border:2px solid #16202c;padding:12px 14px}.kr-date input[type=date]{border:1px solid #dde2e8;border-radius:9px;padding:7px 9px;font-weight:800;font-size:14px;font-family:inherit}.kr-dsc{margin-left:auto;font-size:14px;font-weight:700}' +
      '.kr-kb.kr-click{cursor:pointer;transition:transform .12s,box-shadow .12s}.kr-kb.kr-click:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(0,0,0,.08)}.kr-kb.kr-sel{border:2.5px solid #2f6fdb;box-shadow:0 8px 20px rgba(47,111,219,.18);overflow:visible}.kr-kb.kr-sel:after{content:"";position:absolute;left:50%;bottom:-14px;margin-left:-12px;border:12px solid transparent;border-top-color:#2f6fdb;border-bottom:0}.kr-det{margin-top:16px}' +
      '.kr-det{border:2px solid #2f6fdb}.kr-k4{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}.kr-k4>div{border:1px solid #e1e6ec;border-radius:11px;padding:8px 11px}.kr-k4 small{display:block;font-size:10.5px;font-weight:800;color:#7a8494}.kr-k4 b{font-size:19px}' +
      '.kr-2d{display:grid;grid-template-columns:1fr 1.3fr;gap:16px}.kr-h5{font-size:13px;font-weight:800;margin:4px 0 6px}' +
      '.kr-wr{display:grid;grid-template-columns:1.5fr 1fr;gap:16px;align-items:start}.kr-wr>div,.kr-2d>div,.kr-det{min-width:0}.kr-wcal{display:grid;grid-template-columns:92px repeat(7,minmax(38px,1fr)) 132px;gap:5px;font-size:12px;text-align:center;min-width:560px}.kr-wh{font-size:10px;font-weight:800;color:#7a8494}' +
      '.kr-wl{text-align:left;font-weight:800;font-size:12px;padding:7px 6px;border-radius:9px;background:#f7f9fb;cursor:pointer}.kr-wl span{display:block;font-weight:600;color:#7a8494;font-size:11px}.kr-wd{border-radius:9px;padding:5px 0;font-weight:800;min-height:44px;cursor:pointer}.kr-wd small{display:block;font-size:10px;font-weight:700;margin-top:2px}.kr-win{box-shadow:inset 0 0 0 2px #16202c}' +
      '.kr-ws{border-radius:9px;padding:5px 8px;text-align:left;font-size:11.5px;border:1px solid #e1e6ec;line-height:1.4;cursor:pointer}.kr-wsel{outline:2px solid #16202c;outline-offset:1px}.kr-verd{border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.5;margin-bottom:10px}' +
      '@media(max-width:1100px){.kr-wr,.kr-2d{grid-template-columns:1fr}}@media(max-width:760px){#page-kra .kr-t{display:block;overflow-x:auto;max-width:100%}#page-kra .kr-2>div,#page-kra .kr-card{min-width:0;max-width:100%}.kr-date input[type=date]{font-size:13px;padding:6px}.kr-dsc{margin-left:0;width:100%}}' +
      '.kr-2c{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.kr-2c .kr-card{margin:0}.kr-wk{display:flex;gap:8px;align-items:flex-end;height:120px;margin:22px 0 26px;border-bottom:1px solid #e1e6ec}.kr-wb{flex:1;height:100%;position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch}.kr-wbar{border-radius:5px 5px 0 0;min-height:2px}.kr-wv{position:absolute;left:0;right:0;text-align:center;font-size:11px;font-weight:800}.kr-wt{position:absolute;left:-3px;right:-3px;border-top:2px dashed #b3261e}.kr-wb small{position:absolute;bottom:-18px;left:0;right:0;text-align:center;font-size:10px;color:#7a8494}' +
      '@media(max-width:900px){.kr-2c{grid-template-columns:1fr}}' +
      '@media(max-width:760px){.kr-ts{grid-template-columns:repeat(3,1fr)}.kr-ts>div:first-child{grid-column:1/-1}.kr-rsep{border:0;padding:0}}' +
      '.kr-at td{vertical-align:top}.kr-tm{display:block;font-size:8.5px;font-weight:600;opacity:.8;line-height:1}' +
      '.kr-tiles{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:14px}.kr-tiles div{background:#fff;border:1px solid #ecedf0;border-radius:12px;padding:10px 12px}.kr-tiles small{font-size:10.5px;color:#888;font-weight:700}.kr-tiles b{display:block;font-size:22px}' +
      '.kr-2{display:grid;grid-template-columns:1.45fr 1fr;gap:14px}.kr-t{width:100%;border-collapse:collapse;font-size:12.5px}.kr-t th{font-size:10px;color:#999;text-transform:uppercase;text-align:left;padding:6px}.kr-t td{padding:7px 6px;border-top:1px solid #f2f3f5}' +
      '.kr-ow{display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid #f2f3f5;font-size:12.5px}.kr-ow .w{width:90px;font-weight:700;font-size:11.5px}' +
      '.kr-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px}.kr-cal div{height:26px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700}' +
      '.kr-act{display:flex;gap:10px;padding:6px 0;border-top:1px solid #f4f5f7;font-size:12px}.kr-act i{width:9px;height:9px;border-radius:50%;margin-top:4px;flex:none}' +
      '.kr-trend{display:flex;align-items:flex-end;gap:8px;height:80px;margin-top:8px}.kr-trend div{flex:1;text-align:center;font-size:10.5px;color:#888}.kr-trend i{display:block;border-radius:6px 6px 0 0;margin-bottom:3px}' +
      '@media(max-width:760px){.kr-kt{grid-template-columns:1fr 1fr!important}.kr-kb b{font-size:19px}.kr-at th:first-child,.kr-at td:first-child{width:62px!important;white-space:normal!important}.kr-card{padding:12px}.kr-grid{grid-template-columns:1fr 1fr;gap:8px}.kr-sum{grid-template-columns:1fr 1fr}.kr-tiles{grid-template-columns:repeat(3,1fr);gap:7px}.kr-tiles b{font-size:18px}' +
      '.kr-2{grid-template-columns:1fr}.kr-hero{flex-direction:column;text-align:center}.kr-p{padding:10px 6px}.kr-p b{font-size:11.5px}}';
    document.head.appendChild(s);
  }
  function page(){
    var p = $('page-kra');
    if(!p){ var ref = $('page-leave') || $('page-dashboard'); if(!ref) return null; p = document.createElement('div'); p.id = 'page-kra'; p.className = 'hidden'; ref.parentNode.insertBefore(p, ref.nextSibling); }
    return p;
  }
  function load(fresh){
    var c = lsGet(), key = dKey();
    if(c && c[key] && (!K.data || K.data.__k !== key)){ K.data = c[key]; paint(); }          /* v483: saved copy at once */
    if(!c || !c.pc || !K.pc){ if(c && c.pc){ K.pc = c.pc; } }
    if(K.busy) return; K.busy = true;
    post({op:'kpi', period:K.per, branch:K.branch, role:K.role, fresh:!!fresh}).then(function(r){ K.busy = false; if(r && r.ok){ (r.rows || []).forEach(function(x, i){ x.rank = i + 1; }); if(r.grades) window.__kwGrades = r.grades; r.__k = key; K.data = r; K.at = Date.now(); lsPut(key, r); loadPersons(); } else if(!K.data) K.data = {ok:false, error:(r && r.error) || 'No answer'}; if(!K.who) paint(); },
      function(e){ K.busy = false; if(!K.data) K.data = {ok:false, error:'Network: ' + (e && e.message || e)}; paint(); });
  }
  function head(){
    var d = K.data || {}, br = d.branches || [];
    return '<div class="kr-h"><h2>🏆 KRA &amp; KPI</h2><div class="kr-f">' + [['today','Today'],['week','Week'],['month','Month']].map(function(x){ return '<span class="kr-c' + (K.per === x[0] ? ' on' : '') + '" data-per="' + x[0] + '">' + x[1] + '</span>'; }).join('') +
      '<select class="kr-sel" id="krBr"><option value="">All branches</option>' + br.map(function(b){ return '<option value="' + E(b.id) + '"' + (K.branch === b.id ? ' selected' : '') + '>' + E(b.name) + '</option>'; }).join('') + '</select>' +
      '<select class="kr-sel" id="krRole"><option value="">All roles</option>' + (d.roles || []).map(function(x){ return '<option' + (K.role === x ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('') + '</select>' +
      '<span class="kr-c" id="krXls">⬇ Excel</span></div></div>' +
      '<div class="kr-tabs">' + [['all','👥 Every person'],['branch','🏢 By branch'],['me','👤 My score'],['how','❓ How it is counted']].map(function(t){ return '<span data-tab="' + t[0] + '" class="' + (K.tab === t[0] ? 'on' : '') + '">' + t[1] + '</span>'; }).join('') + '</div>';
  }
  function cardsHtml(rows){
    var G = GR(), n = {}, LV = G.map(function(g, i){ var hi = i ? G[i - 1].min : null, k = 'g' + i; n[k] = 0;
      return [k, String(g.l).toUpperCase() + ' (' + (i === G.length - 1 && g.min <= 0 ? 'below ' + (hi == null ? '' : hi) : g.min + (hi == null ? '+' : '–' + (hi - 1))) + ')', gcol(i, G.length), g.l, g.min, hi]; });
    var lvOf = function(v){ for(var i = 0; i < LV.length; i++) if(v >= LV[i][4] || i === LV.length - 1) return LV[i][0]; return ''; };
    rows.forEach(function(r){ if(r.final != null) n[lvOf(r.final)]++; });
    if(K.lvl && !n.hasOwnProperty(K.lvl)) K.lvl = '';
    var inLv = function(r){ if(!K.lvl) return true; if(r.final == null) return false; return lvOf(r.final) === K.lvl; };
    var qOf = function(r){ return (String(r.name || '') + ' ' + String(r.role || '') + ' ' + String(r.branch || '') + ' ' + String(r.empId || '')).toLowerCase(); };   /* v514: search by name */
    var qWords = String(K.q || '').toLowerCase().split(/\s+/).filter(Boolean), inQ = function(r){ var t2 = qOf(r); return qWords.every(function(w){ return t2.indexOf(w) >= 0; }); };
    var shown = rows.filter(inLv), cur = LV.filter(function(l){ return l[0] === K.lvl; })[0];
    return '<div class="kr-sum">' + LV.map(function(l){ var on = K.lvl === l[0]; return '<div class="kr-lv' + (on ? ' on' : '') + '" data-lv="' + l[0] + '" role="button" tabindex="0" style="' + (on ? 'border-color:' + l[2] + ';background:' + l[2] + '10' : '') + '"><small style="' + (on ? 'color:' + l[2] : '') + '">' + l[1] + '</small><b style="color:' + l[2] + '">' + n[l[0]] + '</b><span class="kr-mut">' + (on ? '● showing — tap again for all' : 'tap to see who') + '</span></div>'; }).join('') + '</div>' +
      (cur ? '<div style="font-weight:800;font-size:13.5px;margin:-2px 0 10px">' + cur[3] + ' — ' + shown.length + ' ' + (shown.length === 1 ? 'person' : 'people') + ' <span class="kr-c" data-lv="' + cur[0] + '" style="padding:3px 9px;font-size:11px">✕ show everyone</span></div>' : '') +
      '<div class="kr-srch"><input id="krQ" type="search" placeholder="🔍 Search a name, role or branch…" value="' + E(K.q || '') + '" autocomplete="off"><span class="kr-mut" id="krQn">' + (qWords.length ? shown.filter(inQ).length + ' of ' + shown.length : shown.length + ' people') + '</span></div>' +
      (shown.length ? '' : '<div class="kr-mut" style="padding:16px;text-align:center">Nobody here.</div>') +
      '<div class="kr-mut" id="krQnone" style="padding:16px;text-align:center;' + (qWords.length && shown.length && !shown.filter(inQ).length ? '' : 'display:none') + '">Nobody called “' + E(K.q || '') + '”.</div>' +
      '<div class="kr-grid">' + shown.map(function(r){
        return '<div class="kr-p" data-who="' + E(r.empId) + '" data-q="' + E(qOf(r)) + '"' + (inQ(r) ? '' : ' style="display:none"') + '><span class="rk">#' + r.rank + '</span>' + av(r, 54) + '<b>' + E(r.name) + '</b><div class="kr-mut">' + E(r.role) + (r.branch ? ' · ' + E(r.branch) : '') + ((r.team || []).length ? ' · team of ' + r.team.length : '') + '</div>' +
          '<div style="margin:6px 0 2px">' + ring(r.final, 62) + '</div><div class="kr-lb" style="color:' + col(r.final) + '">' + (lab(r.final) || '—') + '</div><div style="margin-top:5px">' + chips(r) + '</div></div>';
      }).join('') + '</div>';
  }
  function branchHtml(rows){
    var g = {}, order = []; rows.forEach(function(r){ var b = r.branch || '—'; if(!g[b]){ g[b] = []; order.push(b); } g[b].push(r); });
    order.sort();
    return '<div class="kr-br">' + order.map(function(b){
      var l = g[b], sc = l.filter(function(r){ return r.final != null; }), avg = sc.length ? Math.round(sc.reduce(function(a, r){ return a + r.final; }, 0) / sc.length) : null;
      return '<div class="kr-bx"><div class="kr-h"><div><b style="font-size:14px">🏢 ' + E(b) + '</b><div class="kr-mut">team average · ' + l.length + ' people</div></div>' + ring(avg, 48) + '</div>' +
        l.map(function(r){ return '<div class="kr-pr" data-who="' + E(r.empId) + '">' + av(r, 30) + '<span style="flex:1;font-size:12.5px;font-weight:700">' + E(r.name) + '<div class="kr-mut" style="font-weight:400">' + E(r.role) + '</div></span><div class="kr-bar" style="width:80px"><i style="width:' + (r.final || 0) + '%;background:' + col(r.final) + '"></i></div><b style="color:' + col(r.final) + ';width:30px;text-align:right">' + (r.final == null ? '—' : r.final) + '</b></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function howHtml(){
    var G = GR();
    return '<div style="font-size:13.5px;line-height:1.8;color:#444"><b>Score out of 100 — higher is better:</b> ' + G.map(function(g, i){ return '<b style="color:' + gcol(i, G.length) + '">' + (i === G.length - 1 && g.min <= 0 ? 'below ' + (G[i - 1] ? G[i - 1].min : '') + ' ' : g.min + '+ ') + E(g.l) + '</b>'; }).join(' · ') + '<br>' +
      (K.data && K.data.kraFrom ? '<b>Each role has its own KRA</b> (parts and weights set by MIS in ⚖ KRA weights, since ' + E(K.data.kraFrom.slice(0, 7)) + '). Tap a person to see their parts.<br>' : '') +
      '<b>Work given</b> = every task / follow-up / visit due in the period (and older ones still open) from every system the person works in (Nakoda CRM, PathConnect, Marketing, Nakoda Sales, MIS Tasks … and any app added later).<br>' +
      '<b>KRA ①</b> All work done = done ÷ given · <b>KRA ②</b> Done on time = done on or before its date ÷ given<br><b>KPI</b> Not done % = not done ÷ given · Late % = done after its date ÷ given<br>' +
      '<b>Attendance</b> = present days ÷ working days (Mon–Sat).<br><b>Own score</b> = 40% work done + 40% on time + 20% attendance. Nobody in any work system → attendance only.<br>' +
      '<b>Manager</b> = 50% own score + 50% average of the team (staff whose “Reports to” is that manager).' + (K.data && K.data.since ? '<br><span class="kr-mut">Counting since ' + E(K.data.since) + '.</span>' : '') + '</div>';
  }
  function paint(){
    var p = page(); if(!p) return; css();
    if(K.who){ paintPerson(p); return; }
    var d = K.data, h = '<div class="kr-wrap"><div class="kr-card">' + head();
    if(!d) h += '<div class="kr-mut" style="padding:20px;text-align:center">Loading…</div>';
    else if(!d.ok) h += '<div class="kr-mut" style="padding:20px;text-align:center">' + E(d.error) + '</div>';
    else if(d.v !== 2) h += '<div class="kr-mut" style="padding:20px">The server is older — paste the new 52_WorkKra.gs and deploy.</div>';
    else if(K.tab === 'all') h += cardsHtml((d.rows || []).filter(function(r){ return !isDoc(r); }));
    else if(K.tab === 'branch') h += branchHtml((d.rows || []).filter(function(r){ return !isDoc(r); }));
    else if(K.tab === 'me'){ var me = d.mine; if(me){ K.who = me.empId; K.fromMe = 1; paint(); openPerson(me.empId); return; } h += '<div class="kr-mut">No score yet.</div>'; }
    else h += howHtml();
    var fq = document.activeElement && document.activeElement.id === 'krQ', fs = fq ? document.activeElement.selectionStart : 0;   /* v514: a refresh never takes the search box away */
    p.innerHTML = h + '</div></div>';
    wire(p);
    if(fq){ var q2 = document.getElementById('krQ'); if(q2){ q2.focus(); try{ q2.setSelectionRange(fs, fs); }catch(e){} } }
  }
  function wire(p){
    var each = function(s, f){ [].forEach.call(p.querySelectorAll(s), f); };
    each('[data-per]', function(e){ e.onclick = function(){ K.per = e.getAttribute('data-per'); load(); paint(); }; });
    each('[data-tab]', function(e){ e.onclick = function(){ K.tab = e.getAttribute('data-tab'); K.fromMe = 0; paint(); }; });
    each('[data-who]', function(e){ e.onclick = function(){ openPerson(e.getAttribute('data-who')); }; });
    var qi = document.getElementById('krQ');                                   /* v514: filter as you type — no repaint, the box keeps focus */
    if(qi) qi.oninput = function(){ K.q = qi.value; var ws = K.q.toLowerCase().split(/\s+/).filter(Boolean), all = 0, hit = 0;
      each('.kr-grid .kr-p', function(c){ all++; var ok = ws.every(function(w){ return (c.getAttribute('data-q') || '').indexOf(w) >= 0; }); c.style.display = ok ? '' : 'none'; if(ok) hit++; });
      var qn = document.getElementById('krQn'); if(qn) qn.textContent = ws.length ? hit + ' of ' + all : all + ' people';
      var nn = document.getElementById('krQnone'); if(nn){ nn.style.display = ws.length && all && !hit ? '' : 'none'; nn.textContent = 'Nobody called “' + K.q + '”.'; } };
    each('[data-lv]', function(e){ e.onclick = function(){ var v = e.getAttribute('data-lv'); K.lvl = K.lvl === v ? '' : v; paint(); }; });
    var b = $('krBr'); if(b) b.onchange = function(){ K.branch = this.value; load(); };
    var r = $('krRole'); if(r) r.onchange = function(){ K.role = this.value; load(); };
    var x = $('krXls'); if(x) x.onclick = xls;
    var d1 = $('krD1'), d2 = $('krD2'); if(d1 && d2){ var dch = function(){ if(d1.value && d2.value) window.__kraRange('pick', d1.value, d2.value); }; d1.onchange = dch; d2.onchange = dch; }   /* v518 */
    var bk = $('krBack'); if(bk) bk.onclick = function(){ K.who = ''; K.person = null; if(K.fromMe){ K.tab = 'all'; K.fromMe = 0; } paint(); };
  }
  function xls(){
    var d = K.data; if(!d || !d.rows) return;
    var L = [['Rank','Person','Role','Branch','Systems','Work given','Done','On time','Not done yet','Done %','On time %','Attendance %','Own','Team','Final','Rating']];
    d.rows.forEach(function(r){ L.push([r.rank, r.name, r.role, r.branch, (r.systems || []).map(function(s){ return s.name; }).join(' + ') || 'Attendance only', r.given, r.done, r.onTime, r.pending, r.given ? pct(r.done, r.given) : '', r.given ? pct(r.onTime, r.given) : '', r.att == null ? '' : r.att, r.own == null ? '' : r.own, r.teamScore == null ? '' : r.teamScore, r.final == null ? '' : r.final, lab(r.final)]); });
    var csv = L.map(function(l){ return l.map(function(c){ return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv'})); a.download = 'KRA-KPI-' + (d.period ? d.period.from + '-to-' + d.period.to : 'export') + '.csv'; a.click();
  }

  /* ---------- one person ---------- */
  /* v483 — every profile's details in ONE call, kept on this device → tapping a profile is instant */
  function loadPersons(force){
    if(K.pcBusy || (!force && K.pc && Date.now() - K.pcAt < 240000)) return; K.pcBusy = true;
    post({op:'persons', period:K.per}).then(function(r){ K.pcBusy = false; if(r && r.ok){ K.pc = r; K.pcAt = Date.now(); lsPut('pc', r); if(K.who && (!K.person || K.person.__fast)) { K.person = fastPerson(K.who); paint(); } } }, function(){ K.pcBusy = false; });
  }
  function fastPerson(id){
    var row = ((K.data && K.data.rows) || []).filter(function(r){ return r.empId === id; })[0]; if(!row) return null;
    var pc = K.pc && K.pc.persons ? (K.pc.persons[id] || {open:[], openCount:0, lateCount:0, attendance:{}, activity:[], trend:(K.pc.months || []).map(function(m){ return {m:m, pct:null}; })}) : null;
    var ranked = ((K.data && K.data.rows) || []).filter(function(r){ return r.final != null; }), rk = ranked.indexOf(row);
    var r2 = {}; Object.keys(row).forEach(function(k){ r2[k] = row[k]; }); r2.rankAll = rk + 1; r2.ofAll = ranked.length;
    var mgr = ''; ((K.data && K.data.rows) || []).forEach(function(r){ if(r.empId === row.mgr) mgr = r.name; });
    var t = (K.pc && K.pc.today) || new Date().toISOString().slice(0, 10);
    return {ok:true, __fast:!pc, person:r2, manager:mgr, open:pc ? pc.open : [], openCount:pc ? pc.openCount : 0, lateCount:pc ? pc.lateCount : 0, attendance:pc ? pc.attendance : {},
      month:(K.pc && K.pc.month) || t.slice(0, 7), activity:pc ? pc.activity : [], trend:pc ? pc.trend : [], today:t, loadingMore:!pc};
  }
  /* v499: person page for a month — KRA boxes, every activity line with “counted in”, tasks, attendance (op 'kraPerson') */
  function curYm(){ return K.pm || ((K.pc && K.pc.today) || new Date().toISOString()).slice(0, 7); }
  /* v539 — INSTANT: the last answer for this person + month is kept on this device and shown at once; the fresh one replaces it quietly */
  function kpLsGet(key){ try{ var o = JSON.parse(localStorage.getItem('kra_kp_' + key) || 'null'); return o && o.ok ? o : null; }catch(e){ return null; } }
  function kpLsPut(key, r){ try{ var ix = JSON.parse(localStorage.getItem('kra_kp_ix') || '[]').filter(function(x){ return x !== key; }); ix.unshift(key);
      ix.slice(12).forEach(function(x){ localStorage.removeItem('kra_kp_' + x); }); ix = ix.slice(0, 12);
      localStorage.setItem('kra_kp_' + key, JSON.stringify(r)); localStorage.setItem('kra_kp_ix', JSON.stringify(ix)); }catch(e){ try{ localStorage.removeItem('kra_kp_' + key); }catch(x){} } }
  function loadKp(id, ym, fresh){
    var key = id + '|' + ym; if(K.kpBusy === key) return; K.kpBusy = key;
    if(!K.kp[key] && !fresh){ var old = kpLsGet(key); if(old){ old._stale = 1; old._asked = 1; K.kp[key] = old; if(K.who === id) setTimeout(paint, 0); } }   /* v539 */
    clearTimeout(K.kpTo); K.kpTo = setTimeout(function(){ if(K.kpBusy === key && !K.kp[key]){ K.kp[key] = {ok:false, slow:1, error:'The server is taking long to send the activity.'}; if(K.who === id) paint(); } }, 45000);   /* v512 */
    post({op:'kraPerson', empId:id, month:ym, fresh:!!fresh}).then(function(r){ if(K.kpBusy === key) K.kpBusy = ''; if(K.kp[key] && K.kp[key].slow) delete K.kp[key]; if(r && r.ok){ K.kp[key] = r; kpLsPut(key, r); } else if(!(K.kp[key] && K.kp[key]._stale)) K.kp[key] = {ok:false, error:(r && r.error) || 'No answer'}; if(K.who === id && rgMonths(rgCur()).indexOf(ym) >= 0) paint(); },   /* v539: keep the saved copy if the server fails */
      function(e){ if(K.kpBusy === key) K.kpBusy = ''; if(!(K.kp[key] && K.kp[key]._stale)) K.kp[key] = {ok:false, error:'Network: ' + (e && e.message || e)}; if(K.who === id) paint(); });
  }
  function openPerson(id){
    K.af = 'all'; K.tf = 'all'; K.showAll = 0; K.op = null; rgMonths(rgCur()).forEach(function(m){ loadKp(id, m); });
    K.who = id; K.person = fastPerson(id); paint(); window.scrollTo(0, 0);
    if(K.person && !K.person.__fast){ loadPersons(); return; }                                 /* v483: shown at once from the saved copy */
    if(K.person){ loadPersons(true); return; }
    if(K.pBusy) return; K.pBusy = true;
    post({op:'person', empId:id, period:K.per}).then(function(r){ K.pBusy = false; if(K.who !== id) return; K.person = r && r.ok ? r : {ok:false, error:(r && r.error) || 'No answer'}; paint(); },
      function(e){ K.pBusy = false; K.person = {ok:false, error:'Network: ' + (e && e.message || e)}; paint(); });
  }
  /* ===== v518: DATE BOX — any dates; the boxes, details, week calendar, report card and lists follow them ===== */
  var MNs = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function d10(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dAdd(s, n){ var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return d10(d); }
  function dDays(a, b){ return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5) + 1; }
  function mEnd(ym){ var d = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0); return d10(d); }
  function monday(s){ var d = new Date(s + 'T00:00:00'), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d10(d); }
  function dLab(s){ return Number(s.slice(8, 10)) + ' ' + MNs[Number(s.slice(5, 7)) - 1]; }
  function rLab(a, b){ return a === b ? dLab(a) : (a.slice(5, 7) === b.slice(5, 7) ? Number(a.slice(8, 10)) + ' – ' + dLab(b) : dLab(a) + ' – ' + dLab(b)); }
  function todayS(){ return (K.pc && K.pc.today) || d10(new Date()); }
  function rgCur(){
    if(K.rg) return K.rg;
    var ym = curYm(); return {from:ym + '-01', to:mEnd(ym), month:true, key:'month'};
  }
  function rgMonths(R){ var o = [], m = R.from.slice(0, 7); while(m <= R.to.slice(0, 7)){ o.push(m); var y = +m.slice(0, 4), mm = +m.slice(5, 7) + 1; if(mm > 12){ y++; mm = 1; } m = y + '-' + ('0' + mm).slice(-2); } return o; }
  window.__kraRange = function(key, a, b){
    var t = todayS(), R = null;
    if(key === 'today') R = {from:t, to:t};
    else if(key === 'week'){ var m1 = monday(t); R = {from:m1, to:dAdd(m1, 6)}; }
    else if(key === 'lastweek'){ var m2 = dAdd(monday(t), -7); R = {from:m2, to:dAdd(m2, 6)}; }
    else if(key === 'month'){ K.rg = null; K.pm = t.slice(0, 7); }
    else if(key === 'lastmonth'){ var d = new Date(t + 'T00:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 1); K.rg = null; K.pm = d10(d).slice(0, 7); }
    else if(key === 'ym'){ K.rg = null; K.pm = a; }
    else if(key === 'pick'){ if(!a || !b) return; if(b < a){ var z = a; a = b; b = z; } R = {from:a, to:b}; }
    if(R){ R.key = key; R.month = (R.from.slice(8) === '01' && R.to === mEnd(R.from.slice(0, 7))); if(R.month){ K.rg = null; K.pm = R.from.slice(0, 7); } else { K.rg = R; K.pm = R.from.slice(0, 7); } }
    K.af = 'all'; K.tf = 'all'; K.showAll = 0; K.op = K.op;
    var Rc = rgCur(); rgMonths(Rc).forEach(function(m){ var kk = K.who + '|' + m; if(K.who && (!K.kp[kk] || (K.kp[kk]._stale && !K.kp[kk]._asked))){ if(K.kp[kk]) K.kp[kk]._asked = 1; loadKp(K.who, m); } });
    paint();
  };
  window.__kraPickMonth = function(ym){ if(ym) window.__kraRange('ym', ym); };
  window.__kraOpenPart = function(i){ K.op = K.op === i ? null : i; K.df = 'all'; K.dAll = 0; var y = window.scrollY; paint(); window.scrollTo(0, y); if(K.op != null) setTimeout(function(){ var d = document.querySelector('.kr-det'); if(d){ var r = d.getBoundingClientRect(); if(r.top > window.innerHeight - 160 || r.top < 0) d.scrollIntoView({behavior:'smooth', block:'start'}); } }, 30); };   /* v520: click a box → details open at once below the boxes */
  window.__kraDf = function(f){ K.df = f; paint(); };
  window.__kraDAll = function(){ K.dAll = 1; paint(); };
  /* the months of the dates, merged into one */
  function kpMerge(R){
    var ms = rgMonths(R), L = ms.map(function(m){ return K.kp[K.who + '|' + m]; });
    if(L.some(function(x){ return !x; })) return L.filter(Boolean).length && L[L.length - 1] ? null : null;
    var bad = L.filter(function(x){ return !x.ok; })[0]; if(bad) return bad;
    if(L.length === 1) return L[0];
    var o = Object.assign({}, L[L.length - 1]); o.tasks = []; o.activity = []; o.attendance = {}; o.attTimes = {};
    var pc = null;
    L.forEach(function(x){ o.tasks = o.tasks.concat(x.tasks || []); o.activity = o.activity.concat(x.activity || []); Object.assign(o.attendance, x.attendance || {}); Object.assign(o.attTimes, x.attTimes || {});
      var p = x.appExtra && x.appExtra.pc; if(p){ if(!pc) pc = {weeks:[], target:p.target, waiting:0, waitingN:0}; (p.weeks || []).forEach(function(w){ if(!pc.weeks.some(function(z){ return z.from === w.from; })) pc.weeks.push(w); else pc.weeks.forEach(function(z){ if(z.from === w.from) z.amt = Math.max(z.amt, w.amt); }); }); pc.waiting += p.waiting || 0; pc.waitingN += p.waitingN || 0; } });
    o.appExtra = Object.assign({}, o.appExtra || {}); if(pc) o.appExtra.pc = pc;
    o.activity.sort(function(a, b){ return String(b.at).localeCompare(String(a.at)); });
    return o;
  }
  function shortN(n){ return String(n || '').split(' (')[0]; }
  function srcsOfP(x){ return (x.srcs && x.srcs.length ? x.srcs : [x.src]).map(function(s){ return String(s || ''); }); }
  function isAttP(x){ return srcsOfP(x).some(function(s){ return s === 'mis.att'; }); }
  function isCnt(x){ return srcsOfP(x).some(function(s){ return /^cnt\./.test(s); }) && !x.work; }   /* v521 */
  function cntRange(x, M, from, to){
    var CT = (M && M.appExtra && M.appExtra.cnt && M.appExtra.cnt.target) || {reels:3, posts:3}, ss = srcsOfP(x), hR = ss.indexOf('cnt.reels') >= 0, hP = ss.indexOf('cnt.posts') >= 0, r = 0, p = 0;
    ((M && M.activity) || []).forEach(function(a){ var d = String(a.at).slice(0, 10); if(a.app !== 'cnt' || d < from || d > to) return; (a.tags || []).forEach(function(g){ if(g.k !== 'ok') return; if(g.src === 'cnt.reels' && hR) r++; if(g.src === 'cnt.posts' && hP) p++; }); });
    var dd = Math.max(0, dDays(from, to)), rt = hR ? Math.round((Number(CT.reels) || 0) / 7 * dd) : 0, pt = hP ? Math.round((Number(CT.posts) || 0) / 7 * dd) : 0;
    return {r:r, p:p, rt:rt, pt:pt, hR:hR, hP:hP, wr:Number(CT.reels) || 0, wp:Number(CT.posts) || 0};
  }
  /* v531 — any app that sends day-by-day lines (Phlebo Visit, …): count its numbers for ANY dates from those lines */
  function appSrcs(x){ return srcsOfP(x).filter(function(s){ return s && !/^(mis|pc|cnt)\./.test(s); }); }
  function appTally(M, S, from, to){
    var T = {ok:0, bad:0, no:0, amt:0, n:0, day:{}};
    ((M && M.activity) || []).forEach(function(a){ var d = String(a.at || '').slice(0, 10); if(d < from || d > to) return;
      (a.tags || []).forEach(function(g){ if(!g || S.indexOf(g.src) < 0) return; var D = T.day[d] || (T.day[d] = {ok:0, bad:0, no:0, amt:0}); T.n++;
        if(g.k === 'amt'){ var m = /₹([\d,]+)/.exec(g.t || ''), v = m ? Number(m[1].replace(/,/g, '')) : 0; T.amt += v; D.amt += v; }
        else if(g.k === 'ok'){ T.ok++; D.ok++; } else if(g.k === 'bad'){ T.bad++; D.bad++; } else if(g.k === 'no'){ T.no++; D.no++; } }); });
    return T;
  }
  function appRange(x, M, from, to){
    var S = appSrcs(x); if(!S.length) return null;
    var ym = from.slice(0, 7), Mo = appTally(M, S, ym + '-01', mEnd(ym)), R = appTally(M, S, from, to);
    if(!Mo.n && !R.n) return null;                                                   /* the app sends no lines → month total as before */
    var money = Mo.amt > 0 || R.amt > 0 || /amount|resell|₹|amt|revenue|collection/i.test(String(x.name || '')) || S.some(function(s){ return /\.(amount|resell|amt|revenue|campAmt)$/i.test(s); });
    var mt = Number(x.tgt) || 0, near = function(a, b){ return Math.abs(a - b) <= Math.max(1, b * 0.03); };
    var kind = money ? 'money' : (/on ?time|%/i.test(String(x.name || '')) || S.some(function(s){ return /ontime|pct|rate/i.test(s); }) || (mt && near(mt, Mo.ok + Mo.bad) && Mo.bad)) ? 'ratio' : (mt && near(mt, Mo.ok + Mo.no)) ? 'given' : 'own';
    var dm = dDays(ym + '-01', mEnd(ym)), dd = Math.max(0, dDays(from, to)), y = {val:0, tgt:0, kind:kind};
    if(kind === 'money'){ y.val = R.amt; y.tgt = mt ? Math.round(mt * dd / dm) : 0; }
    else if(kind === 'ratio'){ y.val = R.ok; y.tgt = R.ok + R.bad; y.late = R.bad; }
    else if(kind === 'given'){ y.val = R.ok; y.tgt = R.ok + R.no; }
    else { y.val = R.ok; y.tgt = mt ? Math.round(mt * dd / dm * 10) / 10 : 0; }
    y.pct = y.tgt > 0 ? Math.max(0, Math.min(100, y.val * 100 / y.tgt)) : null;
    y.why = y.tgt > 0 ? '' : (kind === 'ratio' || kind === 'given' ? 'nothing in these dates' : 'no target set');
    y.monthTgt = mt;
    if(dd <= 31){ y.days = []; for(var d = from; d <= to; d = dAdd(d, 1)){ var D = R.day[d] || {ok:0, bad:0, no:0, amt:0};
      y.days.push({d:d, v:kind === 'money' ? D.amt : kind === 'ratio' ? (D.ok + D.bad ? Math.round(D.ok * 100 / (D.ok + D.bad)) : null) : D.ok, sub:kind === 'ratio' ? D.ok + ' of ' + (D.ok + D.bad) + ' on time' : ''}); } }
    return y;
  }
  /* v532 — Checklist / Delegation with nothing given = full points · Points by slab */
  /* v537 — RESELL RULE (decided 19 Dec): Phlebo Visit "Amount resell" with no target → points by slab, automatically:
     ₹500 → 5 · ₹1,500 → 10 · ₹3,000 → 15 · ₹15,000 → 25 points (per month; a week cuts the ₹ limits to its days). Points never exceed the part weight. */
  var RESELL_SLABS = [{from:500, pts:5}, {from:1500, pts:10}, {from:3000, pts:15}, {from:15000, pts:25}];
  function autoSlab(x){ return x && x.mode !== 'slab' && !(Number(x.tgt) > 0 && !x.slab) && srcsOfP(x).indexOf('phlebo.resell') >= 0; }
  function isFreeP(x){ var s = srcsOfP(x); return s.length && s.every(function(v){ return v === 'mis.w.tk.ck' || v === 'mis.w.tk.dl'; }); }
  function slabOf(slabs, val, f){ var S = (slabs || []).slice().sort(function(a, b){ return a.from - b.from; }), mx = 0, pts = 0, at = -1;
    S.forEach(function(s, i){ if(s.pts > mx) mx = s.pts; if(val >= s.from * f){ pts = s.pts; at = i; } });
    return {pts:pts, max:mx, pct:mx ? pts * 100 / mx : 0, from:at >= 0 ? Math.round(S[at].from * f) : 0, next:S[at + 1] ? {from:Math.round(S[at + 1].from * f), pts:S[at + 1].pts} : null, f:f}; }
  /* v540 — apps with no day-by-day list (Nakoda Sales, CRM, Marketing, HR …): the MIS asks the app itself for EXACTLY the picked dates
     (op kraPerson + rfrom/rto → each app's kpiFeed for those dates, targets cut to those days). Kept per person+dates (memory + device). */
  K.rx = K.rx || {}; K.rxQ = K.rxQ || []; K.rxBusy = 0;
  function rxKey(from, to){ return K.who + '|' + from + '|' + to; }
  function rxAppsOf(x){ var o = {}; srcsOfP(x).forEach(function(s){ var a = String(s || '').split('.')[0]; if(a && a !== 'mis' && a !== 'pc' && a !== 'cnt') o[a] = 1; }); return Object.keys(o); }
  function rxGet(from, to){ var k = rxKey(from, to); if(K.rx[k]) return K.rx[k]; try{ var o = JSON.parse(localStorage.getItem('kra_rx_' + k) || 'null'); if(o && o.ok && Date.now() - (o._at || 0) < 6 * 3600e3){ K.rx[k] = o; return o; } }catch(e){} return null; }
  function rxNeed(from, to, apps){
    var k = rxKey(from, to), have = K.rx[k]; if(have && (have.ok || have._fail) && apps.every(function(a){ return have.apps && have.apps.indexOf(a) >= 0; })) return;
    if(K.rxQ.some(function(q){ return q.k === k; })) return;
    K.rxQ.push({k:k, who:K.who, from:from, to:to, apps:apps}); rxRun();
  }
  function rxRun(){
    if(K.rxBusy >= 2 || !K.rxQ.length) return; var q = K.rxQ.shift(); K.rxBusy++;
    post({op:'kraPerson', empId:q.who, rfrom:q.from, rto:q.to, apps:q.apps.join(',')}).then(function(r){
      K.rxBusy--; if(r && r.ok && r.rx){ r.apps = q.apps; r._at = Date.now(); K.rx[q.k] = r; try{ localStorage.setItem('kra_rx_' + q.k, JSON.stringify(r)); }catch(e){} }
      else K.rx[q.k] = {_fail:1, apps:q.apps, error:(r && r.error) || 'no answer'};
      if(K.who === q.who) paint(); rxRun();
    }, function(){ K.rxBusy--; K.rx[q.k] = {_fail:1, apps:q.apps}; rxRun(); });
  }
  function rxPart(x, from, to){
    var apps = rxAppsOf(x); if(!apps.length) return null;
    var R = rxGet(from, to);
    if(!R || !R.ok || apps.some(function(a){ return !R.apps || R.apps.indexOf(a) < 0; })){ rxNeed(from, to, apps); return {wait:1}; }
    var val = 0, tgt = 0, any = 0;
    srcsOfP(x).forEach(function(s){ var a = String(s).split('.')[0], m = String(s).slice(a.length + 1), v = R.rx[a] && R.rx[a][m]; if(v && v.length){ any = 1; val += Number(v[0]) || 0; tgt += Number(v[1]) || 0; } });
    if(!any) return {val:0, tgt:0, none:1};
    if(!tgt && Number(x.tgt) > 0){ var ym = from.slice(0, 7); tgt = Math.round(Number(x.tgt) * Math.max(0, dDays(from, to)) / dDays(ym + '-01', mEnd(ym)) * 10) / 10; }   /* own month target cut to the days */
    return {val:val, tgt:tgt};
  }
  function isPcMoney(x){ return srcsOfP(x).some(function(s){ return /^pc\./.test(s); }) && !x.work; }
  function payLines(M, from, to){ return ((M && M.activity) || []).filter(function(a){ var d = String(a.at).slice(0, 10); return a.app === 'pc' && /^Payment /.test(a.title || '') && d >= from && d <= to; })
    .map(function(a){ var am = /₹([\d,]+)/.exec(a.sub || ''), st = /^Payment approved/.test(a.title) ? 'approved' : /^Payment waiting/.test(a.title) ? 'waiting' : 'rejected';
      var who = String(a.title).replace(/^Payment [a-z ]+ — /, ''), sv = / · (Digipath|Pathoflex)$/.exec(who); return {d:String(a.at).slice(0, 10), client:sv ? who.slice(0, sv.index) : who, service:sv ? sv[1] : '', amt:am ? Number(am[1].replace(/,/g, '')) : 0, st:st, sub:a.sub || ''}; }); }
  /* one part for any dates — same rules as the server (on time 1 · late = the part's late value · not done 0 · not due yet not counted) */
  function partRange(x, M, from, to, t){
    var y = Object.assign({}, x), to2 = to > t ? t : to, H = ((M && M.attRule) || {}).half; H = H == null ? 0.5 : H;
    if(y.na || y.team) { y.monthOnly = !!y.team; return y; }
    if(x.work){
      var q = ((M && M.tasks) || []).filter(function(z){ var dd = String(z.due).slice(0, 10); return z.part === shortN(x.name) && dd >= from && dd <= to && z.st !== 'not due yet'; });
      var o = 0, lt = 0, nd = 0; q.forEach(function(z){ if(z.st === 'on time') o++; else if(z.st === 'late') lt++; else nd++; });
      var L = x.work.L == null ? 0.5 : x.work.L, g = q.length;
      y.work = {g:g, d:o + lt, o:o, late:lt, nd:nd, L:L}; y.val = o + lt; y.tgt = g; y.pct = g ? Math.max(0, Math.min(100, (o + lt * L) * 100 / g)) : null; y.why = g ? '' : 'nothing was due';
      if(!g && isFreeP(x)){ y.pct = 100; y.why = 'nothing given → full points'; y.free = true; }   /* v532 */
    } else if(isAttP(x)){
      var f = 0, h = 0, a = 0; Object.keys((M && M.attendance) || {}).forEach(function(d){ if(d < from || d > to2) return; var s = M.attendance[d]; if(s === 'present') f++; else if(s === 'half' || s === 'halfLate') h++; else if(s === 'absent') a++; });
      var wd = f + h + a; y.attR = {full:f, half:h, ab:a, wd:wd, H:H}; y.pct = wd ? (f + h * H) * 100 / wd : null; y.val = f + h * H; y.tgt = wd; y.why = wd ? '' : 'no working day';
    } else if(isPcMoney(x) && M && M.appExtra && M.appExtra.pc){
      var v = 0; payLines(M, from, to).forEach(function(p){ if(p.st === 'approved') v += p.amt; });
      var wk = M.appExtra.pc.target || 0, tg = wk ? Math.round(wk / 7 * Math.max(0, dDays(from, to))) : 0;   /* v519: target for ALL the picked dates (full week = weekly target), not cut at today */
      y.val = v; y.tgt = tg; y.pct = tg ? Math.min(100, v * 100 / tg) : null; y.why = tg ? '' : 'no weekly target in PathConnect'; y.wkTarget = wk;
    } else if(isCnt(x) && M && M.appExtra && M.appExtra.cnt){                     /* v521: Nakoda Content reels / posts for these dates */
      var CS = cntRange(x, M, from, to); y.cntS = CS; y.val = CS.r + CS.p; y.tgt = CS.rt + CS.pt;
      y.pct = y.tgt ? Math.min(100, y.val * 100 / y.tgt) : null; y.why = y.tgt ? '' : 'no weekly target in Nakoda Content';
    } else { var AP = appRange(x, M, from, to);                                     /* v531: Phlebo Visit & co. — counted for these dates from the app's lines */
      if(AP){ y.val = AP.val; y.tgt = AP.tgt; y.pct = AP.pct; y.why = AP.why; y.days = AP.days; y.akind = AP.kind; y.aLate = AP.late; y.monthTgt = AP.monthTgt; }
      else { var RX = rxPart(x, from, to);   /* v540: ask the app for exactly these dates */
        if(RX && RX.wait){ y.monthOnly = true; y.rxWait = 1; }
        else if(RX){ y.val = RX.val; y.tgt = RX.tgt || null; y.pct = RX.tgt > 0 ? Math.max(0, Math.min(100, RX.val * 100 / RX.tgt)) : null; y.why = RX.tgt > 0 ? '' : 'no target set'; y.rx = 1; }
        else y.monthOnly = true; } }
    var AS = autoSlab(x);
    if(((x.mode === 'slab' && x.slabs && x.slabs.length) || AS) && !y.work && !isAttP(x)){   /* v532: points by slab — ₹ limits are per month, cut to the picked days · v537: resell automatic */
      var ym2 = from.slice(0, 7), f2 = y.monthOnly ? 1 : Math.max(0.01, Math.min(1, dDays(from, to) / dDays(ym2 + '-01', mEnd(ym2))));
      y.slab = slabOf(AS ? RESELL_SLABS : x.slabs, Number(y.val) || 0, f2); if(AS){ y.slab.pct = Math.min(100, y.slab.pts * 100 / (Number(x.w) || 25)); y.slab.auto = 1; }
      y.pct = y.slab.pct; y.why = ''; y.tgt = null; }
    return y;
  }
  function partsRange(parts, M, from, to, t){
    var out = parts.map(function(x){ return partRange(x, M, from, to, t); }), tw = 0, sc = 0;
    out.forEach(function(x){ if(!x.na) tw += x.w; }); tw = tw || 100;
    out.forEach(function(x){ x.pts = x.na ? null : Math.round((x.pct || 0) * x.w / tw * 10) / 10; if(!x.na) sc += (x.pct || 0) * x.w / tw; });
    return {parts:out, score:Math.round(sc)};
  }
  function csvDl(name, rows){ var csv = rows.map(function(r){ return r.map(function(c){ c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); }, 500); }
  window.__kraDCsv = function(){ if(K.dCsv) csvDl(K.dCsv[0], K.dCsv[1]); };
  function dmon(s){ if(!s) return ''; var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return Number(s.slice(8, 10)) + ' ' + M[Number(s.slice(5, 7)) - 1]; }
  function paintPerson(p){
    var x = K.person, back = '<span class="kr-c" id="krBack">← Back to KRA &amp; KPI</span>';
    if(!x){
      var r0 = ((K.data && K.data.rows) || []).filter(function(r){ return r.empId === K.who; })[0] || {name:'', empId:K.who};
      p.innerHTML = '<div class="kr-wrap"><div style="margin-bottom:10px">' + back + '</div><div class="kr-card kr-hero">' + av(r0, 84) + '<div><b style="font-size:22px">' + E(r0.name) + '</b><div class="kr-mut">Loading everything about ' + E(String(r0.name || '').split(' ')[0]) + '…</div></div></div></div>'; wire(p); return;
    }
    if(!x.ok){ p.innerHTML = '<div class="kr-wrap"><div style="margin-bottom:10px">' + back + '</div><div class="kr-card">' + E(x.error) + '</div></div>'; wire(p); return; }
    var r = x.person, t = x.today, ph = String(r.phone || '').replace(/\D/g, '').slice(-10);
    var h = '<div class="kr-wrap"><div style="margin-bottom:10px">' + back + '</div>';
    h += '<div class="kr-card kr-hero">' + av(r, 88) + '<div style="flex:1"><div style="font-size:22px;font-weight:900">' + E(r.name) + '</div><div class="kr-mut" style="font-size:13px">' + E(r.role) + (r.branch ? ' · ' + E(r.branch) : '') + (x.manager ? ' · reports to ' + E(x.manager) : '') + ((r.team || []).length ? ' · team of ' + r.team.length : '') + '</div>' +
      '<div style="margin-top:8px">' + chips(r) + '</div>' + (ph ? '<div style="margin-top:8px"><a class="kr-c" href="tel:+91' + ph + '" style="text-decoration:none">📞 Call</a> <a class="kr-c" target="_blank" href="https://wa.me/91' + ph + '" style="text-decoration:none;color:#1b6e3a">💬 WhatsApp</a></div>' : '') + '</div>' +
      '%%KRRING%%</div>';
    /* v499: month picker + KRA boxes (from the role's parts in ⚖ KRA weights) — old 6 boxes and the KRA table removed */
    var RG = rgCur(), ymSel = RG.from.slice(0, 7), kp = kpMerge(RG) || K.kp[K.who + '|' + ymSel], MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var kpOne = K.kp[K.who + '|' + ymSel];
    var mList = (kp && kp.months) || (function(){ var o = [], d = new Date(); for(var i = 0; i < 12; i++){ var z = new Date(d.getFullYear(), d.getMonth() - i, 1); o.push(z.getFullYear() + '-' + ('0' + (z.getMonth() + 1)).slice(-2)); } return o; })();
    var mLab = function(m){ return MN[Number(m.slice(5, 7)) - 1] + (m.slice(0, 4) !== mList[0].slice(0, 4) || m === mList[0] ? ' ' + m.slice(0, 4) : ''); };
    var loadingTxt = rgMonths(RG).some(function(m){ return !K.kp[K.who + '|' + m]; }) ? '<span class="kr-mut">loading…</span>' : rgMonths(RG).some(function(m){ return K.kpBusy === K.who + '|' + m || (K.kp[K.who + '|' + m] || {})._stale; }) ? '<span class="kr-mut">↻ updating…</span>' : '';
    var curKey = K.rg ? K.rg.key : (ymSel === t.slice(0, 7) ? 'month' : (function(){ var d = new Date(t + 'T00:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 1); return d10(d).slice(0, 7) === ymSel ? 'lastmonth' : 'ym'; })());
    var dateBox = '<div class="kr-card kr-date"><b style="font-size:15px">📅 Dates</b><input type="date" id="krD1" value="' + RG.from + '"> → <input type="date" id="krD2" value="' + RG.to + '"><span class="kr-mut">' + dDays(RG.from, RG.to) + ' day' + (RG.from === RG.to ? '' : 's') + '</span>' +
      [['today','Today'],['week','This week'],['lastweek','Last week'],['month','This month'],['lastmonth','Last month']].map(function(c){ return '<span class="kr-c' + (curKey === c[0] ? ' on' : '') + '" onclick="__kraRange(\'' + c[0] + '\')">' + c[1] + '</span>'; }).join('') +
      '<select class="kr-sel" onchange="__kraPickMonth(this.value)"><option value="">▾ month</option>' + mList.map(function(m){ return '<option value="' + m + '"' + (!K.rg && m === ymSel ? ' selected' : '') + '>' + mLab(m) + '</option>'; }).join('') + '</select>' + loadingTxt +
      '<span class="kr-dsc" id="krDsc"></span></div>';
    var R2 = (kpOne && kpOne.ok && kpOne.person) ? kpOne.person : r;
    h += dateBox;
    var parts = (R2.kra && R2.kra.parts && R2.kra.parts.length) ? R2.kra.parts : (function(){ var g = R2.given || 0, o = [];   /* no KRA saved yet → the old formula as boxes */
      if(g){ o.push({name:'Work done', w:40, val:R2.done, tgt:g, pct:pct(R2.done, g)}); o.push({name:'Work on time', w:40, val:R2.onTime, tgt:g, pct:pct(R2.onTime, g)}); }
      o.push({name:'Attendance', src:'mis.att', w:g ? 20 : 100, val:R2.att == null ? null : R2.att + '%', tgt:null, pct:R2.att, why:R2.att == null ? 'no attendance part' : ''});
      var sw = 0; o.forEach(function(x){ if(x.pct != null) sw += x.w; }); o.forEach(function(x){ x.pts = x.pct != null && sw ? Math.round(x.w * x.pct / sw * 10) / 10 : null; }); return o; })();
    var fmn = function(v, money){ if(v == null || v === '') return '—'; if(typeof v !== 'number') return E(v); var q = Math.round(v); if(money && Math.abs(q) >= 100000) return '₹' + (Math.round(q / 1000) / 100) + ' L'; return (money ? '₹' : '') + (Math.abs(q) >= 1000 || money ? q.toLocaleString('en-IN') : String(Math.round(v * 10) / 10)); };
    var isAtt = function(x){ return (x.srcs && x.srcs.length ? x.srcs : [x.src]).some(function(s){ return s === 'mis.att'; }); };
    var isMoney = function(x){ if(x.work || x.team || isAtt(x)) return false; return /amount|resell|₹|amt|revenue|collection/i.test(String(x.name || '')) || (x.srcs || [x.src]).some(function(s){ return /\.(campAmt|amount|resell|amt|revenue)$/i.test(String(s || '')); }); };   /* v506: visits are never ₹ */
    var half = function(v){ return v === 0.5 ? '½' : v === 0.25 ? '¼' : String(v); };
    var parts0 = parts, RR = null;                                                /* v518: the dates in the date box */
    if(!RG.month && kp && kp.ok){ RR = partsRange(parts0, kp, RG.from, RG.to, t); parts = RR.parts; }
    else if(kp && kp.ok && kp.appExtra && kp.appExtra.cnt) parts = parts.map(function(x){ if(!isCnt(x)) return x; var z = Object.assign({}, x); z.cntS = cntRange(x, kp, RG.from, RG.to > t ? t : RG.to); return z; });   /* v521: whole month — split the server number into reels / posts */
    if(!RR) parts = parts.map(function(x){ if(!autoSlab(x) || x.slab) return x; var z = Object.assign({}, x); z.slab = slabOf(RESELL_SLABS, Number(x.val) || 0, 1); z.slab.pct = Math.min(100, z.slab.pts * 100 / (Number(x.w) || 25)); z.slab.auto = 1; z.pct = z.slab.pct; z.pts = Math.round(z.pct * (Number(x.w) || 0)) / 100; z.tgt = null; return z; });   /* v537 */
    if(!RR && kp && kp.ok) parts = parts.map(function(x){ if(x.work || x.na || x.team || isAttP(x) || isPcMoney(x) || isCnt(x)) return x; var AP = appRange(x, kp, RG.from, RG.to); if(!AP || !AP.days) return x; var z = Object.assign({}, x); z.days = AP.days; z.akind = AP.kind; return z; });   /* v531: month — day bars too */
    var scR = RR ? RR.score : R2.own, rgL = RG.month ? mLab(ymSel) : rLab(RG.from, RG.to);
    var PC = ['#2f6fdb', '#5b8def', '#7a9ff2', '#98b4f5', '#b6c9f8', '#c9d6fa'], tw = 0; parts.forEach(function(x){ if(!x.na) tw += x.w; }); tw = tw || 100;
    var AR = (kp && kp.attRule) || (R2.kra && R2.kra.att && R2.kra.att.rule) || {grace:15, half:0.5};
    var lostLate = function(x){ if(x.work && x.work.g && x.work.late && x.work.L < 1) return Math.round(x.w / tw * 100 * x.work.late * (1 - x.work.L) / x.work.g * 10) / 10;
      if(isAtt(x) && x.attR){ return x.attR.wd && x.attR.half ? Math.round(x.w / tw * 100 * x.attR.half * (1 - x.attR.H) / x.attR.wd * 10) / 10 : 0; }
      if(isAtt(x) && R2.attDays && R2.attDays[1]){ var hd = (R2.attLate || 0) + (R2.attHalf || 0); return hd ? Math.round(x.w / tw * 100 * hd * (1 - AR.half) / R2.attDays[1] * 10) / 10 : 0; } return 0; };
    var sc = scR, segs = '', leg = '', ci = 0;
    parts.forEach(function(x){ if(x.na) return; var p2 = x.pts || 0, s2 = String(x.name || '').split(' (')[0], ll = lostLate(x), cc = isAtt(x) ? '#1a7f37' : PC[ci++ % PC.length];
      if(p2 > 0) segs += '<div style="width:' + p2 + '%;background:' + cc + '" title="' + E(s2) + ' ' + p2 + '">' + (p2 >= 6 ? E(s2.split(' ')[0]) + ' ' + p2 : '') + '</div>';
      leg += '<span>' + E(s2) + ' <b>' + (x.pts == null ? '—' : x.pts) + '</b> / ' + Math.round(x.w / tw * 1000) / 10 + (ll ? ' <b style="color:#8a4b00">(−' + ll + (isAtt(x) ? ' for half days' : ' for late') + ')</b>' : '') + (x.pct == null && !x.team ? ' <span style="color:#b3261e">· ' + E(x.why || 'no number') + '</span>' : '') + '</span>'; });
    var lost = Math.max(0, Math.round((100 - parts.reduce(function(a, x){ return a + (x.pts || 0); }, 0)) * 10) / 10);
    if(lost > 0.05) segs += '<div style="flex:1;background:#f3f4f6;color:#9aa0a6">' + lost + ' points lost</div>';
    h = h.replace('%%KRRING%%', '<div style="text-align:center"><div class="kr-lbx" style="margin:0 0 4px">Total score · ' + E(rgL) + '</div>' + ring(sc, 100) + '<div class="kr-lb" style="color:' + col(sc) + ';font-size:13px">' + (lab(sc) || '—') + '</div>' +
      '<div class="kr-mut" style="font-size:11.5px">' + (RR ? 'month (' + mLab(ymSel) + '): ' + (R2.final == null ? '—' : R2.final) + (R2.rankAll ? ' · #' + R2.rankAll + ' of ' + R2.ofAll : '') : (R2.rankAll ? '#' + R2.rankAll + ' of ' + R2.ofAll : '')) + '</div></div>');
    h = h.replace('<span class="kr-dsc" id="krDsc"></span>', '<span class="kr-dsc">Score for these dates: <b style="color:' + col(sc) + '">' + (sc == null ? '—' : sc) + ' · ' + E(lab(sc) || '—') + '</b></span>');
    /* v520: 'How the score is made' bar + Rules row removed (the 5 boxes come right after the date box; the maths is in each box and its details) */
    h += '<div class="kr-kt" style="grid-template-columns:repeat(auto-fit,minmax(' + (parts.length > 4 ? 190 : 220) + 'px,1fr))">' + parts.map(function(x, xi){
      var grey = x.pct == null, c = grey ? '#9aa0a6' : col(x.pct), m = isMoney(x), short = String(x.name || '').split(' (')[0], W2 = x.work, big = '', sub = '', ch = '', calc = '';
      if(x.na) return '';
      if(W2 && W2.g){ big = fmn(W2.d) + ' <span class="kr-of">of ' + fmn(W2.g) + ' due</span>'; ch = '<span class="kr-tg ok">' + W2.o + ' on time</span><span class="kr-tg late">' + W2.late + ' late</span><span class="kr-tg bad">' + W2.nd + ' not done</span>';
        calc = '(' + W2.o + (W2.late ? ' + ' + W2.late + '×' + half(W2.L) : '') + ') ÷ ' + W2.g + ' = ' + Math.round(x.pct) + '%'; }
      else if(W2){ big = '0 <span class="kr-of">of 0 due</span>'; ch = '<span class="kr-tg ok">0 on time</span><span class="kr-tg late">0 late</span><span class="kr-tg bad">0 not done</span>'; calc = (x.free || (x.pct === 100 && isFreeP(x))) ? '<span style="color:#1a7f37;font-weight:800;font-family:inherit">No task was given → full points</span>' : 'nothing was due → 0 points'; }
      else if(x.slab){ var SB = x.slab; big = fmn(typeof x.val === 'number' ? x.val : 0, m);   /* v532: points by slab */
        sub = (SB.pts ? 'slab ' + fmn(SB.from, true) + '+ → <span style="font-weight:800;color:#1e7a45">' + SB.pts + ' points</span>' : 'below the first slab → 0 points') + (SB.next ? '<br><span class="kr-mut">next slab at ' + fmn(SB.next.from, true) + ' → ' + SB.next.pts + ' points (' + fmn(Math.max(0, SB.next.from - (Number(x.val) || 0)), true) + ' more)</span>' : '') +
          (SB.f < 1 ? '<br><span class="kr-mut">month slabs cut to ' + Math.round(SB.f * 100) + '% for these dates</span>' : ''); }   /* v518: 0, never blank */
      else if(isAtt(x) && x.attR){ var AA = x.attR; big = String(Math.round((AA.full + AA.half * AA.H) * 10) / 10).replace('.5', '½') + ' <span class="kr-of">of ' + AA.wd + ' days</span>'; ch = '<span class="kr-tg ok">' + AA.full + ' full</span><span class="kr-tg late">' + AA.half + ' half day</span><span class="kr-tg bad">' + AA.ab + ' absent</span>';
        calc = AA.wd ? '(' + AA.full + (AA.half ? ' + ' + AA.half + '×' + half(AA.H) : '') + ') ÷ ' + AA.wd + ' = ' + Math.round(x.pct) + '%' : 'no working day → 0 points'; }
      else if(isAtt(x) && R2.attDays){ var hd = (R2.attLate || 0) + (R2.attHalf || 0), full = Math.max(0, Math.round((R2.attDays[0] - hd * (AR.half == null ? 0.5 : AR.half)) * 10) / 10), ab = Math.max(0, Math.round((R2.attDays[1] - R2.attDays[0] - hd * (1 - (AR.half == null ? 0.5 : AR.half))) * 10) / 10);
        if(kp && kp.ok && kp.attendance){ var cf = 0, ch = 0, ca = 0; Object.keys(kp.attendance).forEach(function(d4){ if(d4 > t) return; var s4 = kp.attendance[d4]; if(s4 === 'present') cf++; else if(s4 === 'half' || s4 === 'halfLate') ch++; else if(s4 === 'absent') ca++; }); full = cf; hd = ch; ab = ca; }   /* v514: real days from the calendar (full + half + absent add up) */
        big = String(R2.attDays[0]).replace('.5', '½') + ' <span class="kr-of">of ' + R2.attDays[1] + ' days</span>'; ch = '<span class="kr-tg ok">' + full + ' full</span><span class="kr-tg late">' + hd + ' half day</span><span class="kr-tg bad">' + ab + ' absent</span>';
        if(R2.attDays[1]) calc = '(' + full + (hd ? ' + ' + hd + '×' + half(AR.half == null ? 0.5 : AR.half) : '') + ') ÷ ' + R2.attDays[1] + ' = ' + (x.pct == null ? '—' : Math.round(x.pct)) + '%'; }
      else if(x.cntS){ var CS = x.cntS; big = fmn(typeof x.val === 'number' ? x.val : 0) + ' <span class="kr-of">of ' + fmn(x.tgt || 0) + '</span>';   /* v521 */
        ch = (CS.hR ? '<span class="kr-tg ' + (CS.r >= CS.rt && CS.rt ? 'ok' : 'late') + '">🎬 ' + CS.r + ' / ' + CS.rt + ' reels</span>' : '') + (CS.hP ? '<span class="kr-tg ' + (CS.p >= CS.pt && CS.pt ? 'ok' : 'late') + '">🖼 ' + CS.p + ' / ' + CS.pt + ' posts</span>' : '');
        calc = 'target ' + [CS.hR ? CS.wr + ' reels' : '', CS.hP ? CS.wp + ' posts' : ''].filter(String).join(' + ') + ' a week' + (x.pct == null ? '' : ' → ' + Math.round(x.pct) + '%'); }
      else if(x.team){ big = x.pct == null ? '—' : Math.round(x.pct) + ' <span class="kr-of">team average</span>'; sub = (x.teamN || 0) + ' people scored · not-scored people left out'; }
      else if(m){ big = fmn(typeof x.val === 'number' ? x.val : 0, true) + (x.tgt ? ' <span class="kr-of">of ' + fmn(x.tgt, true) + '</span>' : ''); sub = grey ? E(x.why || '') : Math.round(x.pct) + '% of target';
        var PX = kp && kp.ok && kp.appExtra && kp.appExtra.pc, isPc = (x.srcs && x.srcs.length ? x.srcs : [x.src]).some(function(s3){ return /^pc\./.test(String(s3 || '')); });
        if(RR && x.wkTarget) sub = (x.pct == null ? E(x.why || '') : Math.round(x.pct) + '% of the target for these dates') + '<br>weekly target ' + fmn(x.wkTarget, true);
        if(PX && isPc && !RR){ var cw = (PX.weeks || []).filter(function(w3){ return t >= w3.from && t <= w3.to; })[0]; if(cw) sub += '<br>this week ' + fmn(cw.amt, true) + (cw.target ? ' of ' + fmn(cw.target, true) : ''); } }
      else { big = typeof x.val === 'number' && x.tgt ? fmn(x.val) + ' <span class="kr-of">of ' + fmn(x.tgt) + '</span>' : fmn(x.val); sub = grey ? E(x.why || '') : (x.tgt ? Math.round(x.pct) + '% of target' : ''); }
      var from = (x.srcs && x.srcs.length ? x.srcs : [x.src]).map(function(s){ var a = String(s || '').split('.'); return a[0] === 'mis' ? (a[1] === 'w' ? ({sales:'Nakoda Sales', crm:'Nakoda CRM', pc:'PathConnect', mkt:'Marketing', acc:'Accounts', phlebo:'Phlebo app', cnt:'Content'}[a[2]] || 'MIS') : 'MIS') : (APPC[a[0]] ? APPC[a[0]][0] : a[0]); }).filter(function(v, i, z){ return z.indexOf(v) === i; }).join(' + ');
      if(x.monthOnly && RR) sub = (sub ? sub + '<br>' : '') + (x.rxWait ? '<span class="kr-mut">⏳ counting for these dates…</span>' : '<span style="color:#8a4b00">month total — this app sends no day-by-day list</span>');
      if(RR && x.rx && !x.slab){ sub = x.pct == null ? '<span class="kr-mut">' + (x.why || 'no target set') + '</span>' : Math.round(x.pct) + '% of the target for these dates'; }   /* v540 */
      if(RR && x.akind && !x.monthOnly && !x.slab){   /* v531 (v532: not for slab parts) */
        if(x.akind === 'ratio') sub = x.pct == null ? E(x.why || '') : Math.round(x.pct) + '% on time · ' + (x.aLate || 0) + ' late';
        else if(x.pct != null) sub = Math.round(x.pct) + '% of the target for these dates' + (x.monthTgt && (x.akind === 'money' || x.akind === 'own') ? '<br><span class="kr-mut">month target ' + fmn(x.monthTgt, x.akind === 'money') + ' cut to ' + dDays(RG.from, RG.to) + ' days</span>' : '');
      }
      var bars = '';
      if(x.days && x.days.length > 1 && x.days.length <= 31){   /* v531: one bar per day — tap a bar → that day */
        var mx = 0; x.days.forEach(function(q){ if(q.v != null && q.v > mx) mx = q.v; }); if(x.akind === 'ratio') mx = 100;
        bars = '<div style="display:flex;gap:2px;align-items:flex-end;height:38px;margin-top:8px">' + x.days.map(function(q){ var hp = q.v == null || !mx ? 4 : Math.max(6, Math.round(q.v * 100 / mx)), fut = q.d > t;
          return '<div onclick="event.stopPropagation();__kraRange(\'pick\',\'' + q.d + '\',\'' + q.d + '\')" title="' + E(dLab(q.d) + ' · ' + (q.v == null ? '—' : (x.akind === 'money' ? fmn(q.v, true) : x.akind === 'ratio' ? q.v + '% · ' + q.sub : q.v))) + '" style="flex:1;cursor:pointer;height:' + hp + '%;border-radius:3px 3px 0 0;background:' + (fut || q.v == null || !q.v ? '#e5e7eb' : '#93b4f0') + '"></div>'; }).join('') + '</div>' +
          (x.days.length <= 7 ? '<div style="display:flex;gap:2px;font-size:10px;color:#8a919c">' + x.days.map(function(q){ return '<span style="flex:1;text-align:center">' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(q.d + 'T00:00:00').getDay()] + '</span>'; }).join('') + '</div>' : '<div style="display:flex;justify-content:space-between;font-size:10px;color:#8a919c"><span>' + E(dLab(x.days[0].d)) + '</span><span>' + E(dLab(x.days[x.days.length - 1].d)) + '</span></div>');
      }
      return '<div class="kr-kb kr-click' + (K.op === xi ? ' kr-sel' : '') + '" onclick="__kraOpenPart(' + xi + ')" title="Click for every line"><span class="kr-w">' + x.w + '%</span><small>' + E(short.toUpperCase()) + (m ? ' · ' + E((RR && !x.monthOnly ? rgL : MN[Number(ymSel.slice(5, 7)) - 1]).toUpperCase()) : '') + '</small><b>' + big + '</b>' +
        (ch ? '<div class="kr-chs">' + ch + '</div>' : '<span class="kr-mut">' + sub + '</span>') + (calc ? '<div class="kr-calc">' + calc + '</div>' : '') + bars +
        '<div class="kr-bar" style="margin:8px 0 6px"><i style="width:' + (grey ? 0 : x.pct) + '%;background:' + (isAtt(x) ? '#1a7f37' : '#2f6fdb') + '"></i></div><div class="kr-pt"><span>Points</span><span style="color:' + (x.pts ? '#1e7a45' : '#b3261e') + ';font-size:16px">' + (x.pts == null ? '0' : x.pts) + ' <span class="kr-of">/ ' + Math.round(x.w / tw * 1000) / 10 + '</span></span></div>' +
        '<span class="kr-from">from ' + E(from || 'MIS') + (RR && x.rx ? ' · these dates' : '') + '</span></div>';
    }).join('') + '</div>';
    h += detailsHtml();
    /* ===== v518: tap a box → its full list (any part, any KRA) ===== */
    function detailsHtml(){
      var x = parts[K.op]; if(K.op == null || !x) return '';
      var M = kp && kp.ok ? kp : null, nm = shortN(x.name), from = RG.from, to = RG.to, f = K.df || 'all', top = '', tab = '', fl = '', csv = [], note = '';
      var close = '<span class="kr-c" onclick="__kraOpenPart(' + K.op + ')" style="margin-left:auto">✕ close</span>';
      if(!M) return '<div class="kr-card kr-det"><div class="kr-h"><b>' + E(nm) + '</b>' + close + '</div><div class="kr-mut">Loading…</div></div>';
      var chipsF = function(list){ return '<div class="kr-fl">' + list.map(function(c){ return '<span class="kr-c' + (f === c[0] ? ' on' : '') + '" onclick="__kraDf(\'' + c[0] + '\')">' + E(c[1]) + ' ' + c[2] + '</span>'; }).join('') + '<span class="kr-c" style="margin-left:auto" onclick="__kraDCsv()">⬇ Excel</span></div>'; };
      var more = function(n){ return n > 60 && !K.dAll ? '<div style="text-align:center;margin-top:8px"><span class="kr-c" onclick="__kraDAll()">Show all ' + n + '</span></div>' : ''; };
      var cut = function(L){ return K.dAll ? L : L.slice(0, 60); };
      var k4 = function(L){ return '<div class="kr-k4">' + L.map(function(z){ return '<div><small>' + E(z[0]) + '</small><b style="color:' + (z[2] || '#16202c') + '">' + z[1] + '</b>' + (z[3] ? ' <span class="kr-mut">' + z[3] + '</span>' : '') + '</div>'; }).join('') + '</div>'; };
      var stC = {'on time':'ok', 'late':'late', 'not done':'bad', 'not due yet':'no'}, crd = function(v){ return v == null ? '—' : v === 1 ? '1' : v === 0 ? '0' : half(v); };
      if(x.work){
        var L = (M.tasks || []).filter(function(z){ var dd = String(z.due).slice(0, 10); return z.part === nm && dd >= from && dd <= to; }).sort(function(a, b){ return String(b.due).localeCompare(String(a.due)); });
        var c = {}; L.forEach(function(z){ c[z.st] = (c[z.st] || 0) + 1; });
        var W2 = x.work || {g:0, o:0, late:0, nd:0, L:0.5};
        top = k4([['DUE', W2.g], ['ON TIME', W2.o, '#1e6b3f'], ['LATE', W2.late, '#8a4b00', 'count ' + half(W2.L)], ['NOT DONE', W2.nd, '#b3261e'], ['NOT DUE YET', c['not due yet'] || 0, '#7a8494']]);
        fl = chipsF([['all', 'All', L.length]].concat(['on time', 'late', 'not done', 'not due yet'].filter(function(k){ return c[k]; }).map(function(k){ return [k, k.charAt(0).toUpperCase() + k.slice(1), c[k]]; })));
        var S = L.filter(function(z){ return f === 'all' || z.st === f; });
        csv = [['Due', 'Type', 'Job', 'Done at', 'Status', 'Counts']].concat(S.map(function(z){ return [z.due, z.typeName || z.type, z.title, z.done || '', z.st, z.credit == null ? '' : z.credit]; }));
        tab = S.length ? '<table class="kr-t"><tr><th>Due</th><th>Job</th><th>Done at</th><th>Status</th><th style="text-align:right">Counts</th></tr>' + cut(S).map(function(z){ var dd = String(z.due);
          return '<tr><td style="white-space:nowrap">' + E(dLab(dd.slice(0, 10)) + (dd.length > 10 ? ' ' + dd.slice(11, 16) : '')) + '</td><td><span class="kr-tg no">' + E(z.typeName || z.type) + '</span> <b>' + E(z.title) + '</b></td><td style="white-space:nowrap">' + (z.done ? E(dLab(z.done.slice(0, 10)) + ' ' + z.done.slice(11, 16)) : '—') + '</td><td><span class="kr-tg ' + (stC[z.st] || 'no') + '">' + E(z.st) + '</span></td><td style="text-align:right;font-weight:800">' + crd(z.credit) + '</td></tr>'; }).join('') + '</table>' + more(S.length)
          : '<div class="kr-mut" style="padding:10px 0">Nothing was due for ' + E(nm) + ' in these dates → 0 points.</div>';
        note = 'On time = 1 · late = ' + half(W2.L) + ' · not done = 0 · not due yet = not counted.';
      } else if(isAtt(x)){
        var t2 = to > t ? t : to, ds = [], dsS = M.dutyStart || '', G = (M.attRule || {}).grace, H = ((M.attRule || {}).half); G = G == null ? 15 : G; H = H == null ? 0.5 : H;
        var mm = function(s){ var q = /^(\d\d):(\d\d)/.exec(s || ''); return q ? (+q[1]) * 60 + (+q[2]) : null; }, hm = function(n){ return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + (n % 60)).slice(-2); };
        for(var d = from; d <= to; d = dAdd(d, 1)) ds.push(d);
        var cnt = {present:0, half:0, absent:0, leave:0, off:0};
        var RW = ds.map(function(d){ var st = (M.attendance || {})[d] || '', tm = String((M.attTimes || {})[d] || ''), ii = tm.slice(0, 5), oo = (tm.split('–')[1] || '').slice(0, 5), sun = new Date(d + 'T00:00:00').getDay() === 0;
          var k = st === 'present' ? 'full' : (st === 'half' || st === 'halfLate') ? 'half' : st === 'absent' ? 'absent' : st === 'leave' ? 'leave' : (d > t2 ? 'future' : (sun ? 'off' : (st ? st : 'nopunch')));
          if(k === 'full') cnt.present++; else if(k === 'half') cnt.half++; else if(k === 'absent') cnt.absent++; else if(k === 'leave') cnt.leave++; else if(k === 'off') cnt.off++;
          var why = '', mi = mm(ii), ds0 = mm(dsS);
          if(st === 'halfLate' && mi != null && ds0 != null) why = 'in ' + (mi - ds0 - G) + ' min after ' + hm(ds0 + G); else if(st === 'halfLate') why = 'late in'; else if(st === 'half') why = 'half day (early out / marked)'; else if(k === 'full') why = 'on time';
          var hrs = (mi != null && mm(oo) != null) ? Math.floor((mm(oo) - mi) / 60) + ' h ' + ((mm(oo) - mi) % 60) + ' m' : (ii && !oo && d === t ? 'still in' : '');
          var cv = k === 'full' ? '1' : k === 'half' ? half(H) : k === 'absent' ? '0' : (k === 'leave' || k === 'off') ? 'not counted' : '—';
          return {d:d, k:k, ii:ii, oo:oo, hrs:hrs, why:why, cv:cv}; });
        var AA = x.attR || {full:cnt.present, half:cnt.half, ab:cnt.absent, wd:cnt.present + cnt.half + cnt.absent, H:H};
        top = k4([['WORKING DAYS', AA.wd], ['FULL DAYS', AA.full, '#1e6b3f'], ['HALF DAYS', AA.half, '#8a4b00', 'late in / early out'], ['ABSENT', AA.ab, '#b3261e'], ['LEAVE / WEEK OFF', cnt.leave + ' / ' + cnt.off]]);
        var KL = {full:'Full day', half:'Half day', absent:'Absent', leave:'Leave', off:'Week off', future:'not yet', nopunch:'no punch'}, KC = {full:'ok', half:'late', absent:'bad', leave:'no', off:'no', future:'no', nopunch:'no'};
        fl = chipsF([['all', 'All', RW.length], ['full', 'Full', cnt.present], ['half', 'Half day', cnt.half], ['absent', 'Absent', cnt.absent], ['leave', 'Leave', cnt.leave], ['off', 'Week off', cnt.off]].filter(function(z){ return z[0] === 'all' || z[2]; }));
        var S2 = RW.filter(function(z){ return f === 'all' || z.k === f; });
        csv = [['Date', 'In', 'Out', 'Hours', 'Status', 'Why', 'Counts']].concat(S2.map(function(z){ return [z.d, z.ii, z.oo, z.hrs, KL[z.k] || z.k, z.why, z.cv]; }));
        tab = '<table class="kr-t"><tr><th>Date</th><th>Day</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Why</th><th style="text-align:right">Counts</th></tr>' + cut(S2).map(function(z){
          return '<tr><td>' + E(dLab(z.d)) + '</td><td>' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(z.d + 'T00:00:00').getDay()] + '</td><td>' + E(z.ii || '—') + '</td><td>' + E(z.oo || '—') + '</td><td class="kr-mut">' + E(z.hrs) + '</td><td><span class="kr-tg ' + (KC[z.k] || 'no') + '">' + E(KL[z.k] || z.k) + '</span></td><td class="kr-mut">' + E(z.why) + '</td><td style="text-align:right;font-weight:800">' + E(z.cv) + '</td></tr>'; }).join('') +
          (AA.wd ? '<tr><td colspan="8"><b>(' + AA.full + (AA.half ? ' + ' + AA.half + ' × ' + half(AA.H) : '') + ') ÷ ' + AA.wd + ' = ' + Math.round(x.pct || 0) + '%</b> → ' + Math.round(x.pct || 0) + '% × ' + x.w + ' = <b style="color:#1e7a45">' + (x.pts == null ? 0 : x.pts) + ' points</b></td></tr>' : '') + '</table>' + more(S2.length);
        note = 'Duty ' + (dsS || '—') + ' · in after ' + G + ' min = ' + half(H) + ' day · approved leave / week off = not counted.';
      } else if(isPcMoney(x) && M.appExtra && M.appExtra.pc){
        var P3 = payLines(M, from, to), ap = 0, wt = 0, wtn = 0; P3.forEach(function(p3){ if(p3.st === 'approved') ap += p3.amt; else if(p3.st === 'waiting'){ wt += p3.amt; wtn++; } });
        var wk = M.appExtra.pc.target || 0, tg = typeof x.tgt === 'number' ? x.tgt : 0;
        top = k4([['APPROVED', fmn(ap, true), '#1e7a45', P3.filter(function(p3){ return p3.st === 'approved'; }).length + ' payments'], ['WEEKLY TARGET', wk ? fmn(wk, true) : '—', null, 'PathConnect'], ['STILL TO GO', fmn(Math.max(0, tg - ap), true), '#b3261e', 'for these dates'], ['WAITING APPROVAL', fmn(wt, true), '#8a4b00', wtn + ' · not counted']]);
        var WK = (M.appExtra.pc.weeks || []).filter(function(w){ return w.to >= from && w.from <= to; }).sort(function(a, b){ return a.from.localeCompare(b.from); });
        var wtab = '<table class="kr-t"><tr><th>Week</th><th style="text-align:right">Target</th><th style="text-align:right">Approved</th><th style="text-align:right">%</th></tr>' + WK.map(function(w){ var fut = w.from > t, cur = t >= w.from && t <= w.to;
          return '<tr' + (cur ? ' style="background:#fffbea"' : '') + '><td>' + E(rLab(w.from, w.to)) + '</td><td style="text-align:right">' + (w.target ? fmn(w.target, true) : '—') + '</td><td style="text-align:right">' + (fut ? '—' : fmn(w.amt, true)) + '</td><td style="text-align:right;font-weight:800;color:' + (w.target && w.amt >= w.target ? '#1e7a45' : '#8a4b00') + '">' + (fut || !w.target ? '' : Math.round(w.amt * 100 / w.target) + '%') + '</td></tr>'; }).join('') + '</table>';
        var cP = {}; P3.forEach(function(p3){ cP[p3.st] = (cP[p3.st] || 0) + 1; });
        fl = chipsF([['all', 'All', P3.length]].concat(['approved', 'waiting', 'rejected'].filter(function(k){ return cP[k]; }).map(function(k){ return [k, k.charAt(0).toUpperCase() + k.slice(1), cP[k]]; })));
        var S3 = P3.filter(function(p3){ return f === 'all' || p3.st === f; });
        csv = [['Paid on', 'Client', 'Service', 'Amount', 'Status', 'Details']].concat(S3.map(function(p3){ return [p3.d, p3.client, p3.service, p3.amt, p3.st, p3.sub]; }));
        var ptab = S3.length ? '<table class="kr-t"><tr><th>Paid on</th><th>Client</th><th>Service</th><th style="text-align:right">Amount</th><th>Status</th></tr>' + cut(S3).map(function(p3){
          return '<tr><td>' + E(dLab(p3.d)) + '</td><td><b>' + E(p3.client) + '</b></td><td>' + (p3.service ? '<span class="kr-tg ' + (p3.service === 'Digipath' ? 'att' : 'amt') + '">' + E(p3.service) + '</span>' : '') + '</td><td style="text-align:right;font-weight:800">' + fmn(p3.amt, true) + '</td><td><span class="kr-tg ' + (p3.st === 'approved' ? 'ok' : p3.st === 'waiting' ? 'late' : 'bad') + '">' + (p3.st === 'approved' ? '✓ approved' : p3.st === 'waiting' ? '⏳ waiting' : '✕ rejected') + '</span> <span class="kr-mut">' + E(p3.sub.replace(/^₹[\d,]+( · )?/, '')) + '</span></td></tr>'; }).join('') +
          '<tr><td colspan="3"><b>Counted (approved)</b></td><td style="text-align:right"><b>' + fmn(ap, true) + '</b></td><td></td></tr></table>' + more(S3.length) : '<div class="kr-mut" style="padding:10px 0">No payment in these dates.</div>';
        tab = '<div class="kr-2d"><div><div class="kr-h5">Week by week (Mon–Sun)</div>' + wtab + '</div><div><div class="kr-h5">Payments in these dates</div>' + fl + ptab + '</div></div>'; fl = '';
        note = 'From PathConnect — counted only after the accountant approves, by payment date. Target = the person\'s ₹ / week in PathConnect ▸ Team & Settings.';
      } else if(x.team){
        var TL = ((R2.kra && R2.kra.team) || []).slice().sort(function(a, b){ return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score); });
        csv = [['Person', 'Role', 'Score']].concat(TL.map(function(m3){ return [m3.name, m3.role, m3.score == null ? '' : m3.score]; }));
        tab = '<div class="kr-fl"><span class="kr-c" style="margin-left:auto" onclick="__kraDCsv()">⬇ Excel</span></div><table class="kr-t"><tr><th>Person</th><th>Role</th><th style="text-align:right">Score</th></tr>' + TL.map(function(m3){ return '<tr style="cursor:pointer" onclick="openKraPerson(\'' + E(m3.empId) + '\')"><td><b>' + E(m3.name) + '</b></td><td class="kr-mut">' + E(m3.role || '') + '</td><td style="text-align:right;font-weight:800;color:' + col(m3.score) + '">' + (m3.score == null ? '— not scored' : m3.score + ' · ' + E(lab(m3.score))) + '</td></tr>'; }).join('') + '</table>';
        note = 'Team average = the month score of the people who report to ' + E(String(r.name || '').split(' ')[0]) + ' (not-scored people left out).';
      } else {
        var SS = srcsOfP(x), LA = (M.activity || []).filter(function(a){ var dd = String(a.at).slice(0, 10); return dd >= from && dd <= to && (a.tags || []).some(function(t3){ return (t3.src && SS.indexOf(t3.src) >= 0) || String(t3.t || '').indexOf('→ ' + nm) >= 0; }); });
        csv = [['When', 'What', 'Details', 'Counted in']].concat(LA.map(function(a){ return [a.at, a.title, a.sub || '', (a.tags || []).map(function(t3){ return t3.t; }).join(' | ')]; }));
        tab = '<div class="kr-fl"><span class="kr-mut">' + LA.length + ' lines</span><span class="kr-c" style="margin-left:auto" onclick="__kraDCsv()">⬇ Excel</span></div>' + (LA.length ? '<table class="kr-t"><tr><th>Date</th><th>What</th><th>Counted in</th></tr>' + cut(LA).map(function(a){ return '<tr><td style="white-space:nowrap">' + E(dLab(String(a.at).slice(0, 10))) + '</td><td><b>' + E(a.title) + '</b>' + (a.sub ? '<div class="kr-mut">' + E(a.sub) + '</div>' : '') + '</td><td>' + (a.tags || []).map(function(t3){ return '<span class="kr-tg ' + (t3.k === 'amt' ? 'amt' : 'ok') + '">' + E(t3.t) + '</span>'; }).join('') + '</td></tr>'; }).join('') + '</table>' + more(LA.length)
          : '<div class="kr-mut" style="padding:10px 0">' + ((M.appMsg && Object.keys(M.appMsg).length) ? E(Object.keys(M.appMsg).map(function(k){ return M.appMsg[k]; }).join(' · ')) : 'This app sends no line-by-line list yet — the box shows its total.') + '</div>');
        note = x.monthOnly && RR ? 'The box shows the month total — this app does not send day-by-day numbers.' : '';
      }
      K.dCsv = [E(String(r.name || 'person').replace(/\s+/g, '-')) + '-' + nm.replace(/\s+/g, '-') + '-' + from + '_' + to + '.csv', csv];
      return '<div class="kr-card kr-det"><div class="kr-h"><b style="font-size:16px">' + E(nm) + ' — every line · ' + E(rgL) + '</b>' + close + '</div>' + top + fl + tab + (note ? '<div class="kr-mut" style="margin-top:8px">' + note + '</div>' : '') + '</div>';
    }
    /* ===== v518: calendar by week + report card ===== */
    function weekCal(){
      var M1 = kpOne && kpOne.ok ? kpOne : null; if(!M1) return '<div class="kr-mut">Loading…</div>';
      var mFrom = ymSel + '-01', mTo = mEnd(ymSel), w0 = monday(mFrom), hh = '<div class="kr-wcal"><div class="kr-wh" style="text-align:left">WEEK</div>' + ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(d){ return '<div class="kr-wh">' + d + '</div>'; }).join('') + '<div class="kr-wh" style="text-align:left">WEEK RESULT</div>';
      var pcP = parts0.filter(function(z){ return isPcMoney(z); })[0], n = 0;
      for(var ws = w0; ws <= mTo; ws = dAdd(ws, 7)){
        n++; var we = dAdd(ws, 6), a = ws < mFrom ? mFrom : ws, b = we > mTo ? mTo : we, inR = !RG.month && RG.from === a && RG.to === b;
        hh += '<div class="kr-wl' + (inR ? ' kr-wsel' : '') + '" onclick="__kraRange(\'pick\',\'' + a + '\',\'' + b + '\')">Week ' + n + '<span>' + E(rLab(a, b)) + '</span></div>';
        for(var i = 0; i < 7; i++){
          var d = dAdd(ws, i);
          if(d < mFrom || d > mTo){ hh += '<div class="kr-wd" style="background:none"></div>'; continue; }
          var J = (M1.tasks || []).filter(function(z){ return String(z.due).slice(0, 10) === d && z.st !== 'not due yet'; }), o2 = J.filter(function(z){ return z.st === 'on time'; }).length;
          var st = (M1.attendance || {})[d] || '', sun = new Date(d + 'T00:00:00').getDay() === 0, fut = d > t, pc2 = J.length ? Math.round(o2 * 100 / J.length) : null;
          var bg = fut ? ['#f6f7f9', '#b0b6be'] : pc2 == null ? (st === 'present' ? ['#eef8f1', '#1e6b3f'] : (st === 'half' || st === 'halfLate') ? ['#fff6e3', '#8a4b00'] : st === 'absent' ? ['#fde8e8', '#b3261e'] : ['#eef0f3', '#7a8494']) : pc2 >= 80 ? ['#e2f4e8', '#1e6b3f'] : pc2 >= 50 ? ['#ffe7b8', '#8a4b00'] : ['#fddcdc', '#b3261e'];
          var sm = fut ? '' : pc2 != null ? pc2 + '%' : (st === 'present' ? 'in' : (st === 'half' || st === 'halfLate') ? '½ day' : st === 'absent' ? 'absent' : st === 'leave' ? 'leave' : sun ? 'off' : '');
          hh += '<div class="kr-wd' + (!RG.month && d >= RG.from && d <= RG.to ? ' kr-win' : '') + '" style="background:' + bg[0] + ';color:' + bg[1] + '" title="' + E(dLab(d) + (J.length ? ' · ' + o2 + ' of ' + J.length + ' jobs on time' : '') + (st ? ' · ' + st : '')) + '" onclick="__kraRange(\'pick\',\'' + d + '\',\'' + d + '\')">' + Number(d.slice(8)) + '<small>' + sm + '</small></div>';
        }
        if(a > t){ hh += '<div class="kr-ws kr-mut">not started</div>'; continue; }
        var WR = partsRange(parts0, M1, a, b, t), wp = pcP ? WR.parts.filter(function(z){ return isPcMoney(z); })[0] : null;
        var wkJ = (M1.tasks || []).filter(function(z){ var dd = String(z.due).slice(0, 10); return dd >= a && dd <= b && z.st !== 'not due yet'; }), wkO = wkJ.filter(function(z){ return z.st === 'on time'; }).length;
        hh += '<div class="kr-ws' + (inR ? ' kr-wsel' : '') + '" onclick="__kraRange(\'pick\',\'' + a + '\',\'' + b + '\')"><b style="font-size:16px;color:' + col(WR.score) + '">' + WR.score + '</b> ' + E(lab(WR.score) || '') +
          (wp ? '<br>' + fmn(wp.val || 0, true) + (wp.wkTarget ? ' / ' + fmn(wp.wkTarget, true) + ' wk' : '') : '') + '<br><span class="kr-mut">jobs on time ' + wkO + '/' + wkJ.length + '</span></div>';
      }
      return hh + '</div>';
    }
    function reportCard(){
      if(!(kp && kp.ok)) return '<div class="kr-mut">Loading…</div>';
      var tw2 = 0; parts.forEach(function(z){ if(!z.na) tw2 += z.w; }); tw2 = tw2 || 100;
      var prev = null;
      if(!RG.month){ var len = dDays(RG.from, RG.to), pf = dAdd(RG.from, -len), pt = dAdd(RG.from, -1), Mp = kpMerge({from:pf, to:pt}); if(Mp && Mp.ok) prev = partsRange(parts0, Mp, pf, pt, t).score; }
      var bits = [];
      parts.forEach(function(z){ var n2 = shortN(z.name);
        if(z.na) return;
        if(z.work){ var W = z.work; if(!W.g) bits.push(n2 + ': nothing due'); else bits.push(n2 + ': ' + W.d + ' of ' + W.g + ' done' + (W.late ? ' (' + W.late + ' late)' : '') + (W.nd ? ', ' + W.nd + ' not done' : '')); }
        else if(isAtt(z)){ var AA = z.attR; if(AA) bits.push('came ' + (AA.full + AA.half) + ' of ' + AA.wd + ' days' + (AA.half ? ', ' + AA.half + ' half day' + (AA.half > 1 ? 's' : '') : '')); else if(R2.attDays) bits.push('attendance ' + Math.round(z.pct || 0) + '%'); }
        else if(isMoney(z)) bits.push(fmn(typeof z.val === 'number' ? z.val : 0, true) + (z.tgt ? ' of ' + fmn(z.tgt, true) : '') + ' ' + n2.toLowerCase());
      });
      var vb = sc >= 75 ? '#e7f6ec' : sc >= 35 ? '#fff1d6' : '#fdecec';
      var verdict = '<div class="kr-verd" style="background:' + vb + '"><b>' + E(rgL) + ' · Score ' + (sc == null ? '—' : sc) + ' · ' + E(lab(sc) || '—') + '</b>' + (prev != null ? ' (before: ' + prev + ' ' + (sc >= prev ? '▲ +' + (sc - prev) : '▼ ' + (sc - prev)) + ')' : '') + '. ' + E(bits.join('; ')) + '.</div>';
      var rows = parts.filter(function(z){ return !z.na; }).map(function(z){ var n2 = shortN(z.name), dn = '', lt = '', ms = '';
        if(z.work){ dn = z.work.d; lt = z.work.late; ms = z.work.nd; }
        else if(isAtt(z) && z.attR){ dn = z.attR.full + z.attR.half + ' days'; lt = z.attR.half + ' half'; ms = z.attR.ab; }
        else if(isAtt(z)){ dn = Math.round(z.pct || 0) + '%'; lt = ''; ms = ''; }
        else if(isMoney(z)){ dn = fmn(typeof z.val === 'number' ? z.val : 0, true); lt = '—'; ms = z.tgt ? fmn(Math.max(0, z.tgt - (z.val || 0)), true) + ' to go' : '—'; }
        else if(z.team){ dn = z.pct == null ? '—' : Math.round(z.pct); lt = '—'; ms = '—'; }
        else if(z.akind === 'ratio'){ dn = (z.val || 0) + ' on time'; lt = z.aLate || 0; ms = 'of ' + (z.tgt || 0); }   /* v531 */
        else { dn = fmn(z.val); lt = '—'; ms = z.tgt ? 'of ' + fmn(z.tgt) : '—'; }
        return '<tr><td>' + E(n2) + '</td><td style="text-align:right">' + dn + '</td><td style="text-align:right;color:#8a4b00;font-weight:800">' + lt + '</td><td style="text-align:right;color:#b3261e;font-weight:800">' + ms + '</td><td style="text-align:right;font-weight:800;color:' + (z.pts ? '#1e7a45' : '#b3261e') + '">' + (z.pts || 0) + ' / ' + Math.round(z.w / tw2 * 1000) / 10 + '</td></tr>'; }).join('');
      return verdict + '<table class="kr-t"><tr><th>Part</th><th style="text-align:right">Done</th><th style="text-align:right">Late</th><th style="text-align:right">Missed</th><th style="text-align:right">Points</th></tr>' + rows + '<tr><td><b>Total</b></td><td></td><td></td><td></td><td style="text-align:right"><b>' + (sc == null ? '—' : sc) + ' / 100</b></td></tr></table>';
    }
    h += '<div class="kr-card"><div class="kr-h"><b>📅 Calendar by week + report card · ' + E(mLab(ymSel)) + '</b><span class="kr-mut">tap a week or a day → the date box changes</span></div><div class="kr-wr"><div style="overflow-x:auto">' + weekCal() + '</div><div>' + reportCard() + '</div></div>' +
      '<div class="kr-mut" style="margin-top:8px">Day colour = jobs on time that day (green 80%+ · yellow 50–79% · red below 50%); no jobs → attendance colour. Week result = score for that week with these weights.</div></div>';
    h += weekTable();   /* v531 */
    function weekTable(){   /* v531 — week by week: every KRA part for each week of the month + score; tap a week → the date box changes */
      var M1 = kpOne && kpOne.ok ? kpOne : null; if(!M1) return '';
      var mFrom = ymSel + '-01', mTo = mEnd(ymSel), P0 = parts0.filter(function(z){ return !z.na; }), rows = '', n = 0;
      var cell = function(z){ if(z.pct == null && z.val == null) return '—';
        if(z.work) return z.work.d + ' of ' + z.work.g;
        if(isAttP(z) && z.attR) return String(Math.round((z.attR.full + z.attR.half * z.attR.H) * 10) / 10).replace('.5', '½') + ' / ' + z.attR.wd;
        if(z.akind === 'ratio') return (z.val || 0) + ' of ' + (z.tgt || 0) + (z.tgt ? ' · ' + Math.round(z.pct) + '%' : '');
        if(z.monthOnly) return '<span class="kr-mut">month only</span>';
        if(isMoney(z)) return fmn(typeof z.val === 'number' ? z.val : 0, true);
        return fmn(z.val) + (z.tgt ? ' <span class="kr-mut">of ' + fmn(z.tgt) + '</span>' : ''); };
      for(var ws = monday(mFrom); ws <= mTo; ws = dAdd(ws, 7)){
        n++; var we = dAdd(ws, 6), a = ws < mFrom ? mFrom : ws, b = we > mTo ? mTo : we, on = !RG.month && RG.from === a && RG.to === b;
        if(a > t){ rows += '<tr style="color:#9aa0a6"><td>Week ' + n + ' · ' + E(rLab(a, b)) + '</td><td colspan="' + (P0.length + 1) + '">not started</td></tr>'; continue; }
        var WR = partsRange(parts0, M1, a, b, t), WP = WR.parts.filter(function(z){ return !z.na; });
        rows += '<tr style="cursor:pointer' + (on ? ';background:#eef4ff;font-weight:800' : '') + '" onclick="__kraRange(\'pick\',\'' + a + '\',\'' + b + '\')"><td>Week ' + n + ' · ' + E(rLab(a, b)) + (on ? ' ◀' : '') + '</td>' + WP.map(function(z){ return '<td style="text-align:right">' + cell(z) + '</td>'; }).join('') +
          '<td style="text-align:right;font-weight:800;color:' + col(WR.score) + '">' + WR.score + ' · ' + E(lab(WR.score) || '') + '</td></tr>';
      }
      var MR = partsRange(parts0, M1, mFrom, mTo, t);
      rows += '<tr style="cursor:pointer;border-top:2px solid #e5e7eb" onclick="__kraPickMonth(\'' + ymSel + '\')"><td><b>' + E(mLab(ymSel)) + '</b></td>' + MR.parts.filter(function(z){ return !z.na; }).map(function(z){ return '<td style="text-align:right"><b>' + cell(z) + '</b></td>'; }).join('') + '<td style="text-align:right"><b>' + MR.score + ' · ' + E(lab(MR.score) || '') + '</b></td></tr>';
      return '<div class="kr-card"><div class="kr-h"><b>📊 Week by week · ' + E(mLab(ymSel)) + '</b><span class="kr-mut">tap a week → the date box changes</span></div><div style="overflow-x:auto"><table class="kr-t"><tr><th>Week</th>' +
        P0.map(function(z){ return '<th style="text-align:right">' + E(shortN(z.name)) + '</th>'; }).join('') + '<th style="text-align:right">Score</th></tr>' + rows + '</table></div>' +
        '<div class="kr-mut" style="margin-top:6px">Each week is counted from the app’s own day-by-day lines; a target per month is cut to the days of the week. “month only” = that app sends no day-by-day list yet.</div></div>';
    }
    /* v506: every job of the month (MIS tasks, checklists, visits, calls, follow-ups, approvals …) — given · done · on time · late · % not done · % not on time */
    var inRg = function(d){ d = String(d || '').slice(0, 10); return d >= RG.from && d <= RG.to; };   /* v518: lists follow the date box */
    var tasksR = (kp && kp.ok && kp.tasks || []).filter(function(z){ return inRg(z.due); });
    var bt = (function(){ if(!(kp && kp.ok)) return []; var by = {}; tasksR.forEach(function(z){ var b = by[z.type] = by[z.type] || {type:z.type, name:z.typeName, part:z.part, g:0, d:0, o:0, late:0, nd:0, nyd:0};
      if(z.st === 'not due yet'){ b.nyd++; return; } b.g++; if(z.st === 'on time'){ b.d++; b.o++; } else if(z.st === 'late'){ b.d++; b.late++; } else b.nd++; });
      return Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return b.g - a.g; }); })(), T0 = {g:0, d:0, o:0, late:0, nd:0, nyd:0}; bt.forEach(function(b){ ['g', 'd', 'o', 'late', 'nd', 'nyd'].forEach(function(k4){ T0[k4] += b[k4] || 0; }); });
    var pp = function(a, b){ return b ? Math.round(a * 100 / b) + '%' : '—'; };
    if(!(kp && kp.ok)){ T0 = {g:'…', d:'…', o:'…', late:'…', nd:0, nyd:0}; pp = function(){ return '…'; }; }   /* v512: still loading — not 0 */
    h += '<div class="kr-card kr-ts"><div><small>ALL WORK · ' + E(rgL.toUpperCase()) + '</small><span class="kr-mut">tasks, visits, calls, follow-ups, approvals — every app</span></div><div><small>DUE</small><b>' + T0.g + '</b></div><div><small>DONE</small><b>' + T0.d + '</b></div><div><small>ON TIME</small><b style="color:#1e6b3f">' + T0.o + '</b></div><div><small>LATE</small><b style="color:#8a4b00">' + T0.late + '</b></div><div><small>% NOT DONE</small><b style="color:' + (T0.nd ? '#b3261e' : '#1e6b3f') + '">' + pp(T0.nd, T0.g) + '</b></div><div><small>% NOT ON TIME</small><b style="color:' + (T0.nd + T0.late ? '#b3261e' : '#1e6b3f') + '">' + pp(T0.nd + T0.late, T0.g) + '</b></div></div>';
    if(bt.length) h += '<div class="kr-card"><table class="kr-t"><tr><th>Work type</th><th>Counts in</th><th>Due</th><th>Done</th><th>On time</th><th>Late</th><th>Not done</th><th>% not done</th><th>% not on time</th><th>Not due yet</th></tr>' + bt.map(function(b){
      return '<tr style="cursor:pointer" onclick="__kraAf(\'t:' + E(b.type) + '\')"><td><b>' + E(b.name) + '</b></td><td>' + (b.part ? '<span class="kr-tg ok">' + E(b.part) + '</span>' : '<span class="kr-tg no">info only</span>') + '</td><td>' + b.g + '</td><td>' + b.d + '</td><td>' + b.o + '</td><td>' + b.late + '</td><td>' + b.nd + '</td><td style="color:' + (b.nd ? '#b3261e' : '#1e6b3f') + ';font-weight:800">' + pp(b.nd, b.g) + '</td><td style="color:' + (b.nd + b.late ? '#b3261e' : '#1e6b3f') + ';font-weight:800">' + pp(b.nd + b.late, b.g) + '</td><td class="kr-mut">' + b.nyd + '</td></tr>'; }).join('') +
      '</table><div class="kr-mut" style="margin-top:6px">Tap a row → its jobs below. % not done = not done ÷ due · % not on time = (late + not done) ÷ due · 0% is best.</div></div>';
    /* activity with status + credit */
    var acts = ((kp && kp.ok && kp.activity) || []).filter(function(a){ return inRg(a.at); }), typeOfAct = function(a){ var m2 = /^([^—]+) — /.exec(a.title || ''); return a.f === 'mis.att' ? 'att' : a.f === 'work' ? (m2 ? m2[1].trim() : 'Work') : 'other'; };
    var tyN = {}; (kp && kp.ok && kp.tasks || []).forEach(function(tk2){ tyN[tk2.type] = tk2.typeName; });
    var fl = [['all', 'All', acts.length]];
    bt.forEach(function(b){ var n = acts.filter(function(a){ return a.f === 'work' && String(a.title || '').indexOf(b.name + ' — ') === 0; }).length; if(n) fl.push(['t:' + b.type, b.name, n]); });
    var nA = acts.filter(function(a){ return a.f === 'mis.att'; }).length; if(nA) fl.push(['att', 'Attendance', nA]);
    var nAm = acts.filter(function(a){ return (a.tags || []).some(function(t2){ return t2.k === 'amt'; }); }).length; if(nAm) fl.push(['amt', 'Amount', nAm]);
    var nL = acts.filter(function(a){ return a.st === 'late' || a.st === 'half'; }).length; if(nL) fl.push(['late', 'Late only', nL]);
    var nN = acts.filter(function(a){ return a.st === 'not done'; }).length; if(nN) fl.push(['nd', 'Not done only', nN]);
    var shown = acts.filter(function(a){ var f = K.af; if(f === 'all') return true; if(f === 'att') return a.f === 'mis.att'; if(f === 'amt') return (a.tags || []).some(function(t2){ return t2.k === 'amt'; }); if(f === 'late') return a.st === 'late' || a.st === 'half'; if(f === 'nd') return a.st === 'not done';
      if(f.indexOf('t:') === 0){ var nm = tyN[f.slice(2)] || ''; return a.f === 'work' && String(a.title || '').indexOf(nm + ' — ') === 0; } return (a.tags || []).some(function(t2){ return t2.src === f; }); });
    var TC = {ok:'kr-tg ok', amt:'kr-tg amt', att:'kr-tg att', bad:'kr-tg bad', no:'kr-tg no', late:'kr-tg late'};
    var stTag = function(a){ var s = a.st; if(!s) return ''; var c3 = s === 'on time' || s === 'full' ? 'ok' : s === 'late' || s === 'half' ? 'late' : s === 'not done' ? 'bad' : 'no'; return '<span class="kr-tg ' + c3 + '">' + E(s === 'full' ? 'Full day' : s === 'half' ? 'Half day' : s.charAt(0).toUpperCase() + s.slice(1)) + '</span>'; };
    var crd = function(v){ return v == null ? '—' : v === 1 ? '1' : v === 0 ? '0' : half(v); };
    var ac = '<div class="kr-card"><div class="kr-h"><b>All activity — ' + E(rgL) + '</b><span class="kr-mut">' + acts.length + ' lines · <span class="kr-c" id="krCsv" style="padding:3px 9px">⬇ Excel</span></span></div>' +
      (kp && kp.ok ? '<div class="kr-fl">' + fl.map(function(f){ return '<span class="kr-c' + (K.af === f[0] ? ' on' : '') + '" onclick="__kraAf(\'' + E(f[0]) + '\')">' + E(f[1]) + ' ' + f[2] + '</span>'; }).join('') + '</div>' +
        (shown.length ? '<div style="overflow-x:auto"><table class="kr-t kr-at"><tr><th style="width:84px">Date</th><th>What</th><th>Status</th><th>Counted in</th><th style="text-align:right">Credit</th></tr>' + shown.slice(0, K.showAll ? 800 : 40).map(function(a){
          return '<tr><td style="white-space:nowrap;color:#777">' + E(dmon(String(a.at).slice(0, 10)) + ' ' + String(a.at).slice(11, 16)) + '</td><td><b>' + E(a.title) + '</b>' + (a.sub ? '<div class="kr-mut">' + E(a.sub) + '</div>' : '') + '</td><td>' + stTag(a) + '</td><td>' + (a.tags || []).map(function(t2){ return '<span class="' + (TC[t2.k] || TC.no) + '">' + E(t2.t) + '</span>'; }).join('') + '</td><td style="text-align:right;font-weight:800">' + crd(a.credit) + '</td></tr>'; }).join('') + '</table></div>' +
          (shown.length > 40 && !K.showAll ? '<div style="text-align:center;margin-top:8px"><span class="kr-c" onclick="__kraAll()">Show all ' + shown.length + '</span></div>' : '') : '<div class="kr-mut" style="margin-top:6px">Nothing in ' + mLab(ymSel) + '.</div>') +
        (kp.appMsg && Object.keys(kp.appMsg).length ? '<div class="kr-mut" style="margin-top:8px">ⓘ ' + Object.keys(kp.appMsg).map(function(k2){ return E(kp.appMsg[k2]); }).join(' · ') + '</div>' : '')
      : (kp && !kp.ok ? '<div class="kr-mut" style="color:#DA1017">' + E(kp.error) + ' <span class="kr-c" onclick="__kraRetry()" style="color:#16202c">↻ Try again</span></div>' : '<div class="kr-mut" style="margin-top:6px">Loading the activity of ' + mLab(ymSel) + '…</div>')) + '</div>';
    /* every job of the month with the part it counts in */
    var tl = tasksR, TS = {'on time':'ok', 'late':'late', 'not done':'bad', 'not due yet':'no'};
    var tc = {}; tl.forEach(function(q){ tc[q.st] = (tc[q.st] || 0) + 1; });
    var tshown = tl.filter(function(q){ return K.tf === 'all' || q.st === K.tf; });
    var tk = '<div class="kr-card"><div class="kr-h"><b>All work — ' + E(rgL) + '</b><span class="kr-mut">' + tl.length + ' jobs</span></div>' +
      (kp && kp.ok ? '<div class="kr-fl">' + [['all', 'All', tl.length]].concat(['on time', 'late', 'not done', 'not due yet'].filter(function(k3){ return tc[k3]; }).map(function(k3){ return [k3, k3.charAt(0).toUpperCase() + k3.slice(1), tc[k3]]; })).map(function(f){ return '<span class="kr-c' + (K.tf === f[0] ? ' on' : '') + '" onclick="__kraTf(\'' + f[0] + '\')">' + f[1] + ' ' + f[2] + '</span>'; }).join('') + '</div>' +
        (tshown.length ? '<table class="kr-t"><tr><th>Job</th><th>Due</th><th>Status</th><th>Counts in</th><th style="text-align:right">Credit</th></tr>' + tshown.slice(0, K.showAllT ? 600 : 40).map(function(q){
          return '<tr><td><span class="kr-tg no" style="margin-bottom:2px">' + E(q.typeName || q.type) + '</span><br><b>' + E(q.title) + '</b>' + (q.done ? '<div class="kr-mut">done ' + E(dmon(q.done.slice(0, 10)) + ' ' + q.done.slice(11, 16)) + '</div>' : '') + '</td><td style="white-space:nowrap">' + E(String(q.due).length > 10 ? dmon(q.due.slice(0, 10)) + ' ' + q.due.slice(11, 16) : dmon(q.due)) + '</td><td><span class="kr-tg ' + (TS[q.st] || 'no') + '">' + E(q.st) + '</span></td><td>' + (q.part ? '<b>' + E(q.part) + '</b>' : '<span class="kr-mut">info only</span>') + '</td><td style="text-align:right;font-weight:800">' + crd(q.credit) + '</td></tr>'; }).join('') + '</table>' +
          (tshown.length > 40 && !K.showAllT ? '<div style="text-align:center;margin-top:8px"><span class="kr-c" onclick="__kraAllT()">Show all ' + tshown.length + '</span></div>' : '')
        : '<div class="kr-mut" style="margin-top:6px">No jobs in ' + mLab(ymSel) + '.</div>') : '<div class="kr-mut" style="margin-top:6px">Loading…</div>') + '</div>';
    if(kp && kp.ok){ x = Object.assign({}, x, {attendance:kp.attendance || {}, month:kp.month}); }
    var ym = x.month, days = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), first = (new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).getDay() + 6) % 7, cal = '', cnt = {p:0, h:0, a:0, l:0};
    for(var i = 0; i < first; i++) cal += '<div></div>';
    for(var dd = 1; dd <= days; dd++){
      var ds = ym + '-' + ('0' + dd).slice(-2), st = (x.attendance || {})[ds] || '', sun = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, dd).getDay() === 0, c = ['#f4f5f8', '#bbb'];
      if(st === 'present'){ c = ['#e3f4ea', '#1a7f37']; cnt.p++; } else if(st === 'half' || st === 'halfLate'){ c = ['#ffe7b8', '#8a4b00']; cnt.h++; } else if(st === 'absent'){ c = ['#fde8e8', '#c62828']; cnt.a++; } else if(st === 'leave'){ c = ['#e8eefb', '#1f5fbf']; cnt.l++; } else if(sun){ c = ['#eef0f3', '#7a8494']; } else if(ds < t){ c = ['#fff', '#ccc']; }
      var tm = kp && kp.attTimes && kp.attTimes[ds], tin = tm ? String(tm).slice(0, 5) : '';
      cal += '<div title="' + E(ds + (st ? ' · ' + (st === 'halfLate' ? 'half day (late in)' : st) : '') + (tm ? ' · ' + tm : '')) + '" style="background:' + c[0] + ';color:' + c[1] + (ds === t ? ';box-shadow:inset 0 0 0 2px #16202c' : '') + '">' + dd + (tin ? '<span class="kr-tm">' + E(tin) + (st === 'halfLate' || st === 'half' ? ' ½' : '') + '</span>' : (sun && !st ? '<span class="kr-tm">off</span>' : '')) + '</div>';
    }
    var at = '<div class="kr-card"><div class="kr-h"><b>Attendance calendar — ' + mLab(ymSel) + '</b><span class="kr-mut" style="color:#1e6b3f;font-weight:800">' + cnt.p + ' full · ' + cnt.h + ' half · ' + cnt.a + ' absent · ' + cnt.l + ' leave</span></div><div class="kr-cal">' + ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(w){ return '<div style="height:auto;color:#999;font-size:10px;background:none">' + w + '</div>'; }).join('') + cal + '</div>' +
      '<div class="kr-lg" style="margin-top:8px"><span><i style="background:#e3f4ea"></i>Full day</span><span><i style="background:#ffe7b8"></i>Half day (late in / early out)</span><span><i style="background:#fde8e8"></i>Absent</span><span><i style="background:#e8eefb"></i>Leave</span><span><i style="background:#eef0f3"></i>Week off</span></div></div>';
    var teamL = (R2.kra && R2.kra.team) || [];
    var tm2 = teamL.length ? '<div class="kr-card"><div class="kr-h"><b>Team — ' + teamL.length + ' people</b><span class="kr-mut">average ' + (((parts.filter(function(z){ return z.team; })[0]) || {}).pct == null ? '—' : Math.round(parts.filter(function(z){ return z.team; })[0].pct)) + '</span></div>' + teamL.slice().sort(function(a, b){ return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score); }).map(function(m3){
      return '<div class="kr-ow" style="cursor:pointer" onclick="openKraPerson(\'' + E(m3.empId) + '\')"><span style="flex:1"><b>' + E(m3.name) + '</b> <span class="kr-mut">' + E(m3.role || '') + '</span></span><b style="color:' + col(m3.score) + '">' + (m3.score == null ? '— not scored' : m3.score + ' · ' + E(lab(m3.score))) + '</b></div>'; }).join('') + '<div class="kr-mut" style="margin-top:6px">Not-scored people are left out of the average.</div></div>' : '';
    h += '<div class="kr-2"><div>' + ac + '</div><div>' + at + tm2 + tk + '</div></div></div>';
    p.innerHTML = h; wire(p);
    var cv = $('krCsv'); if(cv) cv.onclick = function(){ var rows = [['When', 'Activity', 'Details', 'Status', 'Counted in', 'Credit']].concat(acts.map(function(a){ return [a.at, a.title, a.sub || '', a.st || '', (a.tags || []).map(function(t){ return t.t; }).join(' | '), a.credit == null ? '' : a.credit]; }));
      var csv = '\ufeff' + rows.map(function(rw){ return rw.map(function(v){ return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var bl = new Blob([csv], {type:'text/csv;charset=utf-8'}), u2 = URL.createObjectURL(bl), aa = document.createElement('a'); aa.href = u2; aa.download = 'KRA-' + String(r.name || 'person').replace(/\s+/g, '-') + '-' + ymSel + '.csv'; document.body.appendChild(aa); aa.click(); setTimeout(function(){ URL.revokeObjectURL(u2); aa.remove(); }, 500); };
  }

  /* ---------- menu + go('kra') ---------- */
  function addNav(){
    if($('navKra')) return;
    var after = document.querySelector('.nav-item[data-page="attendance"]'); if(!after) return;
    var n = document.createElement('div'); n.className = 'nav-item'; n.id = 'navKra'; n.setAttribute('data-page', 'kra');
    n.innerHTML = '<span class="ic">🏆</span> KRA &amp; KPI';
    n.addEventListener('click', function(){ if(typeof window.go === 'function') window.go('kra'); });
    after.parentNode.insertBefore(n, after.nextSibling);
    try{ if(typeof NAVDEF !== 'undefined' && !NAVDEF.some(function(d){ return d[0] === 'kra'; })){ var i = NAVDEF.map(function(d){ return d[0]; }).indexOf('attendance'); NAVDEF.splice(i >= 0 ? i + 1 : 3, 0, ['kra', '🏆', 'KRA']); }
      if(typeof window.buildMobileBottomNav === 'function') window.buildMobileBottomNav(); }catch(e){}
  }
  window.__kraAf = function(f){ K.af = f; K.showAll = 0; paint(); };
  window.__kraTf = function(f){ K.tf = f; paint(); };
  window.__kraAll = function(){ K.showAll = 1; paint(); };
  window.__kraAllT = function(){ K.showAllT = 1; paint(); };
  window.__kraPays = function(){ K.showPays = 1; paint(); };
  window.__kraRetry = function(){ if(K.who){ delete K.kp[K.who + '|' + curYm()]; K.kpBusy = ''; loadKp(K.who, curYm(), true); paint(); } };
  window.__kraReset = function(){ K.kp = {}; K.data = null; K.at = 0; K.pc = null; K.pcAt = 0; K.person = null; try{ localStorage.removeItem(LS); }catch(e){} };   /* v498: after KRA weights are saved */
  window.renderKra = function(){ css(); if(!K.data || Date.now() - K.at > 300000) load(); paint(); };
  window.openKraPerson = function(id){ if(typeof window.go === 'function') window.go('kra'); openPerson(id); };
  if(typeof window.go === 'function' && !window.go.__kra){
    var g0 = window.go;
    window.go = function(page){
      var r = g0.apply(this, arguments), p = page_();
      if(p) p.classList.toggle('hidden', page !== 'kra');
      if(page === 'kra'){
        ['page-dashboard'].concat([].map.call(document.querySelectorAll('[id^="page-"]'), function(e){ return e.id; })).forEach(function(id){ var e = $(id); if(e && id !== 'page-kra') e.classList.add('hidden'); });
        [].forEach.call(document.querySelectorAll('.nav-item'), function(n){ n.classList.toggle('active', n.getAttribute('data-page') === 'kra'); });
        [].forEach.call(document.querySelectorAll('#mobileBottomNav button[data-page]'), function(b){ b.classList.toggle('active', b.getAttribute('data-page') === 'kra'); });
        try{ var tt = $('pageTitle'); if(tt) tt.textContent = 'KRA & KPI'; }catch(e){}
        window.renderKra();
      }
      return r;
    };
    window.go.__kra = 1;
  }
  function page_(){ return page(); }
  setInterval(function(){ if(window.S && S.user) addNav(); }, 1500);
})();


