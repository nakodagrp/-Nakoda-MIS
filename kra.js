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
  var APPC = {crm:['Nakoda CRM','#DA1017'], pc:['PathConnect','#169873'], mkt:['Marketing','#1f5fbf'], sales:['Nakoda Sales','#F2552B'], mis:['MIS Tasks','#6b4bd6'], phlebo:['Phlebo Visit','#0e7490']};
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
  function loadKp(id, ym, fresh){
    var key = id + '|' + ym; if(K.kpBusy === key) return; K.kpBusy = key;
    clearTimeout(K.kpTo); K.kpTo = setTimeout(function(){ if(K.kpBusy === key && !K.kp[key]){ K.kp[key] = {ok:false, slow:1, error:'The server is taking long to send the activity.'}; if(K.who === id) paint(); } }, 45000);   /* v512 */
    post({op:'kraPerson', empId:id, month:ym, fresh:!!fresh}).then(function(r){ if(K.kpBusy === key) K.kpBusy = ''; if(K.kp[key] && K.kp[key].slow) delete K.kp[key]; K.kp[key] = r && r.ok ? r : {ok:false, error:(r && r.error) || 'No answer'}; if(K.who === id && curYm() === ym) paint(); },
      function(e){ if(K.kpBusy === key) K.kpBusy = ''; K.kp[key] = {ok:false, error:'Network: ' + (e && e.message || e)}; if(K.who === id) paint(); });
  }
  window.__kraPickMonth = function(ym){ K.pm = ym; K.af = 'all'; K.showAll = 0; paint(); if(K.who && !K.kp[K.who + '|' + ym]) loadKp(K.who, ym); };
  function openPerson(id){
    K.af = 'all'; K.tf = 'all'; K.showAll = 0; loadKp(id, curYm());
    K.who = id; K.person = fastPerson(id); paint(); window.scrollTo(0, 0);
    if(K.person && !K.person.__fast){ loadPersons(); return; }                                 /* v483: shown at once from the saved copy */
    if(K.person){ loadPersons(true); return; }
    if(K.pBusy) return; K.pBusy = true;
    post({op:'person', empId:id, period:K.per}).then(function(r){ K.pBusy = false; if(K.who !== id) return; K.person = r && r.ok ? r : {ok:false, error:(r && r.error) || 'No answer'}; paint(); },
      function(e){ K.pBusy = false; K.person = {ok:false, error:'Network: ' + (e && e.message || e)}; paint(); });
  }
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
      '<div style="text-align:center">' + ring(r.final, 100) + '<div class="kr-lb" style="color:' + col(r.final) + ';font-size:13px">' + (lab(r.final) || '—') + (r.rankAll ? ' · #' + r.rankAll + ' of ' + r.ofAll : '') + '</div></div></div>';
    /* v499: month picker + KRA boxes (from the role's parts in ⚖ KRA weights) — old 6 boxes and the KRA table removed */
    var ymSel = curYm(), kp = K.kp[K.who + '|' + ymSel], MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var mList = (kp && kp.months) || (function(){ var o = [], d = new Date(); for(var i = 0; i < 12; i++){ var z = new Date(d.getFullYear(), d.getMonth() - i, 1); o.push(z.getFullYear() + '-' + ('0' + (z.getMonth() + 1)).slice(-2)); } return o; })();
    var mLab = function(m){ return MN[Number(m.slice(5, 7)) - 1] + (m.slice(0, 4) !== mList[0].slice(0, 4) || m === mList[0] ? ' ' + m.slice(0, 4) : ''); };
    var monthBar = '<div class="kr-mon"><span class="kr-mut" style="font-weight:800">Month:</span>' + mList.slice(0, 3).reverse().map(function(m){ return '<span class="kr-c' + (m === ymSel ? ' on' : '') + '" onclick="__kraPickMonth(\'' + m + '\')">' + mLab(m) + '</span>'; }).join('') +
      '<select class="kr-sel" onchange="__kraPickMonth(this.value)"><option value="">▾ other</option>' + mList.slice(3).map(function(m){ return '<option value="' + m + '"' + (m === ymSel ? ' selected' : '') + '>' + mLab(m) + '</option>'; }).join('') + '</select>' +
      (!kp || K.kpBusy === K.who + '|' + ymSel ? '<span class="kr-mut">loading ' + mLab(ymSel) + '…</span>' : '') + '</div>';
    h = h.replace('<div style="margin-top:8px">' + chips(r) + '</div>', '<div style="margin-top:8px">' + chips(r) + '</div>' + monthBar);
    var R2 = (kp && kp.ok && kp.person) ? kp.person : r;
    if(kp && kp.ok && kp.person && ymSel !== ((K.pc && K.pc.today) || '').slice(0, 7)){   /* another month → its own score in the ring */
      h = h.replace(ring(r.final, 100), ring(R2.final, 100)).replace((lab(r.final) || '—') + (r.rankAll ? ' · #' + r.rankAll + ' of ' + r.ofAll : ''), (lab(R2.final) || '—') + (R2.rankAll ? ' · #' + R2.rankAll + ' of ' + R2.ofAll : '') + ' · ' + mLab(ymSel));
    }
    var parts = (R2.kra && R2.kra.parts && R2.kra.parts.length) ? R2.kra.parts : (function(){ var g = R2.given || 0, o = [];   /* no KRA saved yet → the old formula as boxes */
      if(g){ o.push({name:'Work done', w:40, val:R2.done, tgt:g, pct:pct(R2.done, g)}); o.push({name:'Work on time', w:40, val:R2.onTime, tgt:g, pct:pct(R2.onTime, g)}); }
      o.push({name:'Attendance', src:'mis.att', w:g ? 20 : 100, val:R2.att == null ? null : R2.att + '%', tgt:null, pct:R2.att, why:R2.att == null ? 'no attendance part' : ''});
      var sw = 0; o.forEach(function(x){ if(x.pct != null) sw += x.w; }); o.forEach(function(x){ x.pts = x.pct != null && sw ? Math.round(x.w * x.pct / sw * 10) / 10 : null; }); return o; })();
    var fmn = function(v, money){ if(v == null || v === '') return '—'; if(typeof v !== 'number') return E(v); var q = Math.round(v); if(money && Math.abs(q) >= 100000) return '₹' + (Math.round(q / 1000) / 100) + ' L'; return (money ? '₹' : '') + (Math.abs(q) >= 1000 || money ? q.toLocaleString('en-IN') : String(Math.round(v * 10) / 10)); };
    var isAtt = function(x){ return (x.srcs && x.srcs.length ? x.srcs : [x.src]).some(function(s){ return s === 'mis.att'; }); };
    var isMoney = function(x){ if(x.work || x.team || isAtt(x)) return false; return /amount|resell|₹|amt|revenue|collection/i.test(String(x.name || '')) || (x.srcs || [x.src]).some(function(s){ return /\.(campAmt|amount|resell|amt|revenue)$/i.test(String(s || '')); }); };   /* v506: visits are never ₹ */
    var half = function(v){ return v === 0.5 ? '½' : v === 0.25 ? '¼' : String(v); };
    var PC = ['#2f6fdb', '#5b8def', '#7a9ff2', '#98b4f5', '#b6c9f8', '#c9d6fa'], tw = 0; parts.forEach(function(x){ if(!x.na) tw += x.w; }); tw = tw || 100;
    var AR = (kp && kp.attRule) || (R2.kra && R2.kra.att && R2.kra.att.rule) || {grace:15, half:0.5};
    var lostLate = function(x){ if(x.work && x.work.g && x.work.late && x.work.L < 1) return Math.round(x.w / tw * 100 * x.work.late * (1 - x.work.L) / x.work.g * 10) / 10;
      if(isAtt(x) && R2.attDays && R2.attDays[1]){ var hd = (R2.attLate || 0) + (R2.attHalf || 0); return hd ? Math.round(x.w / tw * 100 * hd * (1 - AR.half) / R2.attDays[1] * 10) / 10 : 0; } return 0; };
    var sc = R2.own, segs = '', leg = '', ci = 0;
    parts.forEach(function(x){ if(x.na) return; var p2 = x.pts || 0, s2 = String(x.name || '').split(' (')[0], ll = lostLate(x), cc = isAtt(x) ? '#1a7f37' : PC[ci++ % PC.length];
      if(p2 > 0) segs += '<div style="width:' + p2 + '%;background:' + cc + '" title="' + E(s2) + ' ' + p2 + '">' + (p2 >= 6 ? E(s2.split(' ')[0]) + ' ' + p2 : '') + '</div>';
      leg += '<span>' + E(s2) + ' <b>' + (x.pts == null ? '—' : x.pts) + '</b> / ' + Math.round(x.w / tw * 1000) / 10 + (ll ? ' <b style="color:#8a4b00">(−' + ll + (isAtt(x) ? ' for half days' : ' for late') + ')</b>' : '') + (x.pct == null && !x.team ? ' <span style="color:#b3261e">· ' + E(x.why || 'no number') + '</span>' : '') + '</span>'; });
    var lost = Math.max(0, Math.round((100 - parts.reduce(function(a, x){ return a + (x.pts || 0); }, 0)) * 10) / 10);
    if(lost > 0.05) segs += '<div style="flex:1;background:#f3f4f6;color:#9aa0a6">' + lost + ' points lost</div>';
    h += '<div class="kr-card"><div class="kr-lbx">How the ' + (sc == null ? '—' : sc) + ' is made — points earned from each part (100 max)</div><div class="kr-sb">' + segs + '</div><div class="kr-lg">' + leg + '</div>' +
      (R2.kra ? '' : '<div class="kr-mut" style="margin-top:6px">No KRA weights saved for this month — old formula.</div>') + '</div>';
    h += '<div class="kr-rule"><b class="kr-lbx" style="margin:0">Rules</b><span><span class="kr-tg ok">On time</span>= 1</span><span><span class="kr-tg late">Late</span>= ' + half(((parts.filter(function(x){ return x.work; })[0] || {}).work || {L:0.5}).L) + '</span><span><span class="kr-tg bad">Not done</span>= 0</span><span><span class="kr-tg no">Not due yet</span>= not counted</span>' +
      '<span class="kr-rsep"><b>Attendance:</b> in after duty start + ' + (AR.grace == null ? 15 : AR.grace) + ' min, or early out = <span class="kr-tg late">Half day</span> ' + half(AR.half == null ? 0.5 : AR.half) + ' · absent = 0 · leave / week off = not counted</span></div>';
    h += '<div class="kr-kt" style="grid-template-columns:repeat(auto-fit,minmax(' + (parts.length > 4 ? 190 : 220) + 'px,1fr))">' + parts.map(function(x){
      var grey = x.pct == null, c = grey ? '#9aa0a6' : col(x.pct), m = isMoney(x), short = String(x.name || '').split(' (')[0], W2 = x.work, big = '', sub = '', ch = '', calc = '';
      if(x.na) return '';
      if(W2 && W2.g){ big = fmn(W2.d) + ' <span class="kr-of">of ' + fmn(W2.g) + ' due</span>'; ch = '<span class="kr-tg ok">' + W2.o + ' on time</span><span class="kr-tg late">' + W2.late + ' late</span><span class="kr-tg bad">' + W2.nd + ' not done</span>';
        calc = '(' + W2.o + (W2.late ? ' + ' + W2.late + '×' + half(W2.L) : '') + ') ÷ ' + W2.g + ' = ' + Math.round(x.pct) + '%'; }
      else if(W2){ big = '—'; sub = 'nothing was due'; }
      else if(isAtt(x) && R2.attDays){ var hd = (R2.attLate || 0) + (R2.attHalf || 0), full = Math.max(0, Math.round((R2.attDays[0] - hd * (AR.half == null ? 0.5 : AR.half)) * 10) / 10), ab = Math.max(0, Math.round((R2.attDays[1] - R2.attDays[0] - hd * (1 - (AR.half == null ? 0.5 : AR.half))) * 10) / 10);
        if(kp && kp.ok && kp.attendance){ var cf = 0, ch = 0, ca = 0; Object.keys(kp.attendance).forEach(function(d4){ if(d4 > t) return; var s4 = kp.attendance[d4]; if(s4 === 'present') cf++; else if(s4 === 'half' || s4 === 'halfLate') ch++; else if(s4 === 'absent') ca++; }); full = cf; hd = ch; ab = ca; }   /* v514: real days from the calendar (full + half + absent add up) */
        big = String(R2.attDays[0]).replace('.5', '½') + ' <span class="kr-of">of ' + R2.attDays[1] + ' days</span>'; ch = '<span class="kr-tg ok">' + full + ' full</span><span class="kr-tg late">' + hd + ' half day</span><span class="kr-tg bad">' + ab + ' absent</span>';
        if(R2.attDays[1]) calc = '(' + full + (hd ? ' + ' + hd + '×' + half(AR.half == null ? 0.5 : AR.half) : '') + ') ÷ ' + R2.attDays[1] + ' = ' + (x.pct == null ? '—' : Math.round(x.pct)) + '%'; }
      else if(x.team){ big = x.pct == null ? '—' : Math.round(x.pct) + ' <span class="kr-of">team average</span>'; sub = (x.teamN || 0) + ' people scored · not-scored people left out'; }
      else if(m){ big = fmn(typeof x.val === 'number' ? x.val : 0, true) + (x.tgt ? ' <span class="kr-of">of ' + fmn(x.tgt, true) + '</span>' : ''); sub = grey ? E(x.why || '') : Math.round(x.pct) + '% of target';
        var PX = kp && kp.ok && kp.appExtra && kp.appExtra.pc, isPc = (x.srcs && x.srcs.length ? x.srcs : [x.src]).some(function(s3){ return /^pc\./.test(String(s3 || '')); });
        if(PX && isPc){ var cw = (PX.weeks || []).filter(function(w3){ return t >= w3.from && t <= w3.to; })[0]; if(cw) sub += '<br>this week ' + fmn(cw.amt, true) + (cw.target ? ' of ' + fmn(cw.target, true) : ''); } }
      else { big = typeof x.val === 'number' && x.tgt ? fmn(x.val) + ' <span class="kr-of">of ' + fmn(x.tgt) + '</span>' : fmn(x.val); sub = grey ? E(x.why || '') : (x.tgt ? Math.round(x.pct) + '% of target' : ''); }
      var from = (x.srcs && x.srcs.length ? x.srcs : [x.src]).map(function(s){ var a = String(s || '').split('.'); return a[0] === 'mis' ? (a[1] === 'w' ? ({sales:'Nakoda Sales', crm:'Nakoda CRM', pc:'PathConnect', mkt:'Marketing', acc:'Accounts', phlebo:'Phlebo app', cnt:'Content'}[a[2]] || 'MIS') : 'MIS') : (APPC[a[0]] ? APPC[a[0]][0] : a[0]); }).filter(function(v, i, z){ return z.indexOf(v) === i; }).join(' + ');
      return '<div class="kr-kb' + (grey && !x.team ? ' grey' : '') + '"><span class="kr-w">' + x.w + '%</span><small>' + E(short.toUpperCase()) + (m ? ' · ' + MN[Number(ymSel.slice(5, 7)) - 1].toUpperCase() : '') + '</small><b>' + big + '</b>' +
        (ch ? '<div class="kr-chs">' + ch + '</div>' : '<span class="kr-mut">' + sub + '</span>') + (calc ? '<div class="kr-calc">' + calc + '</div>' : '') +
        '<div class="kr-bar" style="margin:8px 0 6px"><i style="width:' + (grey ? 0 : x.pct) + '%;background:' + (isAtt(x) ? '#1a7f37' : '#2f6fdb') + '"></i></div><div class="kr-pt"><span>Points</span><span style="color:' + (x.pts ? '#1e7a45' : '#b3261e') + ';font-size:16px">' + (x.pts == null ? '0' : x.pts) + ' <span class="kr-of">/ ' + Math.round(x.w / tw * 1000) / 10 + '</span></span></div>' +
        '<span class="kr-from">from ' + E(from || 'MIS') + '</span></div>';
    }).join('') + '</div>';
    /* v512: PathConnect target week by week + approved payments (approved image 3) */
    var PX2 = kp && kp.ok && kp.appExtra && kp.appExtra.pc;
    if(PX2 && (PX2.weeks || []).length){
      var mx = 1; PX2.weeks.forEach(function(w3){ mx = Math.max(mx, w3.amt, w3.target || 0); });
      var bars = PX2.weeks.map(function(w3){ var hit = w3.target && w3.amt >= w3.target, fut = w3.from > t;
        var hp = Math.round(w3.amt * 100 / mx);
        return '<div class="kr-wb"><span class="kr-wv" style="bottom:calc(' + hp + '% + 4px)">' + (fut ? '' : '₹' + (w3.amt >= 1000 ? Math.round(w3.amt / 1000) + 'k' : w3.amt)) + '</span><div class="kr-wbar" style="height:' + (w3.amt > 0 ? Math.max(3, hp) : 0) + '%;background:' + (fut ? '#eef0f3' : hit ? '#1a7f37' : '#2f6fdb') + '"></div>' + (w3.target ? '<div class="kr-wt" style="bottom:' + Math.round(w3.target * 100 / mx) + '%"></div>' : '') + '<small>' + E(dmon(w3.from)) + '</small></div>'; }).join('');
      var pays = ((kp.activity || []).filter(function(a){ return a.app === 'pc' && /^Payment approved/.test(a.title || ''); }));
      h += '<div class="kr-2c"><div class="kr-card"><div class="kr-h"><b>Target week by week · PathConnect</b><span class="kr-mut">' + (PX2.target ? 'target ' + fmn(PX2.target, true) + ' / week' : '<span style="color:#b3261e">no weekly target set in PathConnect</span>') + '</span></div><div class="kr-wk">' + bars + '</div><div class="kr-mut" style="margin-top:6px">dashed line = weekly target · green = target met · approved payments only</div></div>' +
        '<div class="kr-card"><div class="kr-h"><b>Approved payments · ' + MN[Number(ymSel.slice(5, 7)) - 1] + '</b><span class="kr-mut">' + pays.length + '</span></div>' + (pays.length ? '<table class="kr-t"><tr><th>Date</th><th>Client</th><th style="text-align:right">₹</th></tr>' + pays.slice(0, K.showPays ? 200 : 8).map(function(a){ var am = /₹([\d,]+)/.exec(a.sub || ''); return '<tr><td style="white-space:nowrap">' + E(dmon(String(a.at).slice(0, 10))) + '</td><td>' + E(String(a.title).replace(/^Payment approved — /, '')) + '</td><td style="text-align:right;font-weight:800">' + E(am ? am[1] : '') + '</td></tr>'; }).join('') + '</table>' + (pays.length > 8 && !K.showPays ? '<div style="text-align:center;margin-top:6px"><span class="kr-c" onclick="__kraPays()">Show all ' + pays.length + '</span></div>' : '') : '<div class="kr-mut">No approved payment this month yet.</div>') +
        (PX2.waitingN ? '<div class="kr-mut" style="margin-top:6px">+ ' + PX2.waitingN + ' waiting approval (' + fmn(PX2.waiting, true) + ') — not counted yet</div>' : '') + '</div></div>';
    }
    /* v506: every job of the month (MIS tasks, checklists, visits, calls, follow-ups, approvals …) — given · done · on time · late · % not done · % not on time */
    var bt = (kp && kp.ok && kp.byType) || [], T0 = {g:0, d:0, o:0, late:0, nd:0, nyd:0}; bt.forEach(function(b){ ['g', 'd', 'o', 'late', 'nd', 'nyd'].forEach(function(k4){ T0[k4] += b[k4] || 0; }); });
    var pp = function(a, b){ return b ? Math.round(a * 100 / b) + '%' : '—'; };
    if(!(kp && kp.ok)){ T0 = {g:'…', d:'…', o:'…', late:'…', nd:0, nyd:0}; pp = function(){ return '…'; }; }   /* v512: still loading — not 0 */
    h += '<div class="kr-card kr-ts"><div><small>ALL WORK · ' + MN[Number(ymSel.slice(5, 7)) - 1].toUpperCase() + '</small><span class="kr-mut">tasks, visits, calls, follow-ups, approvals — every app</span></div><div><small>DUE</small><b>' + T0.g + '</b></div><div><small>DONE</small><b>' + T0.d + '</b></div><div><small>ON TIME</small><b style="color:#1e6b3f">' + T0.o + '</b></div><div><small>LATE</small><b style="color:#8a4b00">' + T0.late + '</b></div><div><small>% NOT DONE</small><b style="color:' + (T0.nd ? '#b3261e' : '#1e6b3f') + '">' + pp(T0.nd, T0.g) + '</b></div><div><small>% NOT ON TIME</small><b style="color:' + (T0.nd + T0.late ? '#b3261e' : '#1e6b3f') + '">' + pp(T0.nd + T0.late, T0.g) + '</b></div></div>';
    if(bt.length) h += '<div class="kr-card"><table class="kr-t"><tr><th>Work type</th><th>Counts in</th><th>Due</th><th>Done</th><th>On time</th><th>Late</th><th>Not done</th><th>% not done</th><th>% not on time</th><th>Not due yet</th></tr>' + bt.map(function(b){
      return '<tr style="cursor:pointer" onclick="__kraAf(\'t:' + E(b.type) + '\')"><td><b>' + E(b.name) + '</b></td><td>' + (b.part ? '<span class="kr-tg ok">' + E(b.part) + '</span>' : '<span class="kr-tg no">info only</span>') + '</td><td>' + b.g + '</td><td>' + b.d + '</td><td>' + b.o + '</td><td>' + b.late + '</td><td>' + b.nd + '</td><td style="color:' + (b.nd ? '#b3261e' : '#1e6b3f') + ';font-weight:800">' + pp(b.nd, b.g) + '</td><td style="color:' + (b.nd + b.late ? '#b3261e' : '#1e6b3f') + ';font-weight:800">' + pp(b.nd + b.late, b.g) + '</td><td class="kr-mut">' + b.nyd + '</td></tr>'; }).join('') +
      '</table><div class="kr-mut" style="margin-top:6px">Tap a row → its jobs below. % not done = not done ÷ due · % not on time = (late + not done) ÷ due · 0% is best.</div></div>';
    /* activity with status + credit */
    var acts = (kp && kp.ok && kp.activity) || [], typeOfAct = function(a){ var m2 = /^([^—]+) — /.exec(a.title || ''); return a.f === 'mis.att' ? 'att' : a.f === 'work' ? (m2 ? m2[1].trim() : 'Work') : 'other'; };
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
    var ac = '<div class="kr-card"><div class="kr-h"><b>All activity — ' + mLab(ymSel) + '</b><span class="kr-mut">' + acts.length + ' lines · <span class="kr-c" id="krCsv" style="padding:3px 9px">⬇ Excel</span></span></div>' +
      (kp && kp.ok ? '<div class="kr-fl">' + fl.map(function(f){ return '<span class="kr-c' + (K.af === f[0] ? ' on' : '') + '" onclick="__kraAf(\'' + E(f[0]) + '\')">' + E(f[1]) + ' ' + f[2] + '</span>'; }).join('') + '</div>' +
        (shown.length ? '<div style="overflow-x:auto"><table class="kr-t kr-at"><tr><th style="width:84px">Date</th><th>What</th><th>Status</th><th>Counted in</th><th style="text-align:right">Credit</th></tr>' + shown.slice(0, K.showAll ? 800 : 40).map(function(a){
          return '<tr><td style="white-space:nowrap;color:#777">' + E(dmon(String(a.at).slice(0, 10)) + ' ' + String(a.at).slice(11, 16)) + '</td><td><b>' + E(a.title) + '</b>' + (a.sub ? '<div class="kr-mut">' + E(a.sub) + '</div>' : '') + '</td><td>' + stTag(a) + '</td><td>' + (a.tags || []).map(function(t2){ return '<span class="' + (TC[t2.k] || TC.no) + '">' + E(t2.t) + '</span>'; }).join('') + '</td><td style="text-align:right;font-weight:800">' + crd(a.credit) + '</td></tr>'; }).join('') + '</table></div>' +
          (shown.length > 40 && !K.showAll ? '<div style="text-align:center;margin-top:8px"><span class="kr-c" onclick="__kraAll()">Show all ' + shown.length + '</span></div>' : '') : '<div class="kr-mut" style="margin-top:6px">Nothing in ' + mLab(ymSel) + '.</div>') +
        (kp.appMsg && Object.keys(kp.appMsg).length ? '<div class="kr-mut" style="margin-top:8px">ⓘ ' + Object.keys(kp.appMsg).map(function(k2){ return E(kp.appMsg[k2]); }).join(' · ') + '</div>' : '')
      : (kp && !kp.ok ? '<div class="kr-mut" style="color:#DA1017">' + E(kp.error) + ' <span class="kr-c" onclick="__kraRetry()" style="color:#16202c">↻ Try again</span></div>' : '<div class="kr-mut" style="margin-top:6px">Loading the activity of ' + mLab(ymSel) + '…</div>')) + '</div>';
    /* every job of the month with the part it counts in */
    var tl = (kp && kp.ok && kp.tasks) || [], TS = {'on time':'ok', 'late':'late', 'not done':'bad', 'not due yet':'no'};
    var tc = {}; tl.forEach(function(q){ tc[q.st] = (tc[q.st] || 0) + 1; });
    var tshown = tl.filter(function(q){ return K.tf === 'all' || q.st === K.tf; });
    var tk = '<div class="kr-card"><div class="kr-h"><b>All work — ' + mLab(ymSel) + '</b><span class="kr-mut">' + tl.length + ' jobs</span></div>' +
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
