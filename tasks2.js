/* ==== tasks2.js =========================================================== */
/* ============================================================================================
 *  Nakoda MIS — TASK SYSTEM (Checklist + Delegation)                          tasks2.js   v486
 *  v486: popups open + close at once (staff list kept on the phone, saving in the background — the list
 *        changes at once, a failed save shows a red message and reopens the popup); tasks I gave that the
 *        doer finished turn GREEN (My Tasks ▸ Given by me on top + Dashboard "finished today" rows, ✕ hides).
 * --------------------------------------------------------------------------------------------
 *  Backend: 53_Tasks.gs (router 'tk').  Loads LAST in the bundle.
 *  · My Tasks page (replaces the old tabs): Today · Overdue · Upcoming · Approvals · Given by me · Done · Team
 *    ONE list of every task: checklist, given by someone, my own, leave + attendance approvals, new-date
 *    requests, old MIS tasks (training, asset, assigned …) and app tasks (CRM, PathConnect, Sales …).
 *  · Dashboard "My tasks today" card shows the same list (dashhub.js calls window.__tkAll / __tkPaintDash).
 *  · + Give a task (anyone → anyone) · + My own task · New date (reason, max 2) · Done (photo / note / number proof)
 *  · Checklist setup page (MIS admin only, sidebar "Task system").
 *  · Old "Recurring Tasks" menu is hidden by itself once the old rules are paused (tkPauseOldRecurring).
 *  SAFE: if the backend has no Task system (53_Tasks not installed / paused), the old My Tasks page and the
 *  old Dashboard list are used exactly as before.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {};
  var T = {all:null, page:null, tab:'today', who:'', staff:null, master:null, admin:false, recurPaused:false, team:null, dashChip:'all', dashMore:false, ok:null, dash:null, thumbs:{}, full:{}, st:null};
  var DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  function $id(i){ return document.getElementById(i); }
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function say(m, err){ try{ if(window.toast) window.toast(m, err); }catch(e){} }
  var WRITES = {done:1, give:1, cancel:1, revise:1, decide:1, save:1};
  function post(op, extra){
    var b = {action:'tk', op:op, token:tok()}; if(extra) for(var k in extra) b[k] = extra[k];
    var w = !!WRITES[op]; if(w) T.wPend = (T.wPend || 0) + 1;   /* v488: count saves in flight → lists read before they finished are out of date */
    var fin = function(res){ if(w){ T.wPend--; T.wEnd = (T.wEnd || 0) + 1; } return res; };
    return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(b), redirect:'follow'})
      .then(function(r){ return r.json(); }).then(function(res){ if(res && res.ok && res.st != null && op !== 'stamp' && op !== 'all') T.st = String(res.st); return res; })   /* v487: own save → no extra reload */
      .catch(function(e){ return {ok:false, error:'Network: ' + (e && e.message || e)}; }).then(fin);
  }
  /* v488: tasks I finished today, kept on this phone → an older list (refresh already on its way, saved list at reopen) can never show them open again */
  function doneKey(){ return 'tk_done_' + uid() + '_' + today(); }
  function doneGet(){ try{ return JSON.parse(localStorage.getItem(doneKey()) || '{}'); }catch(e){ return {}; } }
  function doneSet(k, x){
    try{ var d = doneGet(); if(x) d[k] = x; else delete d[k]; localStorage.setItem(doneKey(), JSON.stringify(d));
      Object.keys(localStorage).forEach(function(q){ if(q.indexOf('tk_done_') === 0 && q !== doneKey()) localStorage.removeItem(q); }); }catch(e){}
  }
  function scrub(r){
    if(!r || !r.ok || !r.mine) return r;
    var d = doneGet(), ks = Object.keys(d); if(!ks.length) return r;
    ['items', 'upcoming'].forEach(function(f){ if(r[f]) r[f] = r[f].filter(function(x){ return !d[x.k]; }); });
    ks.forEach(function(k){
      if(!(r.doneToday || []).some(function(y){ return y.k === k; })) r.doneToday = (r.doneToday || []).concat([d[k]]);
      if(r.done && !r.done.some(function(y){ return y.k === k; })) r.done.unshift(d[k]);
    });
    return r;
  }
  function today(){ if(T.today) return T.today; var d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 10); }   /* server's date wins (phone clock may be wrong) */
  function dm(d){ return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : ''; }

  /* ---------------- look ---------------- */
  function css(){
    if($id('tkCss')) return;
    var s = document.createElement('style'); s.id = 'tkCss';
    s.textContent =
      '.tk-card{background:#fff;border:1px solid #ecedf0;border-radius:18px;padding:16px 18px;margin-bottom:16px}' +
      '.tk-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.tk-h h3{margin:0;font-size:19px;font-weight:800;display:flex;align-items:center;gap:10px}' +
      '.tk-n{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:2px solid #222;border-radius:50%;font-size:13px;font-weight:800}' +
      '.tk-sp{flex:1}.tk-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 13px;border-radius:10px;border:1px solid #dfe1e5;background:#fff;font-weight:700;font-size:13px;color:#1c1c1e;cursor:pointer;white-space:nowrap;text-decoration:none}' +
      '.tk-btn:hover{background:#f6f6f8}.tk-red{background:#DA1017;border-color:#DA1017;color:#fff}.tk-red:hover{background:#b80d13}.tk-btn[disabled]{opacity:.5;pointer-events:none}' +
      '.tk-sel{min-height:38px;border:1px solid #dfe1e5;border-radius:10px;padding:0 10px;font-size:14px;background:#fff;max-width:240px}' +
      '.tk-chips{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 4px}.tk-chip{border:1px solid #dfe1e5;border-radius:20px;padding:6px 13px;font-size:13.5px;font-weight:600;background:#fff;cursor:pointer;white-space:nowrap}' +
      '.tk-chip i{font-style:normal;margin-left:4px;opacity:.75}.tk-chip.on{background:#232326;border-color:#232326;color:#fff}.tk-chip.pg.on{background:#fff5f5;border-color:#DA1017;color:#DA1017}' +
      '.tk-row{display:flex;align-items:center;gap:10px;padding:11px 2px;border-top:1px solid #f0f0f2;flex-wrap:wrap}.tk-row .x{flex:1 1 240px;min-width:0}.tk-row b{display:block;font-size:14.5px;line-height:19px}.tk-row small{color:#6b6b70;font-size:12.5px}' +
      '.tk-tag{display:inline-block;padding:2px 8px;border-radius:9px;font-size:11.5px;font-weight:800;white-space:nowrap}.tk-acts{display:flex;gap:6px;flex-wrap:wrap}' +
      '.tk-grp{font-size:12px;font-weight:800;letter-spacing:1px;color:#6b6b70;margin:14px 0 2px}.tk-empty{color:#8a8a90;text-align:center;padding:26px 0;font-size:14px}' +
      '.tk-more{text-align:right;margin-top:8px}.tk-more a{color:#DA1017;font-weight:700;cursor:pointer}.tk-hint{font-size:12px;color:#8a8a90;margin-top:6px}' +
      '.tk-f label{display:block;font-size:12.5px;font-weight:700;color:#3c3c43;margin:10px 0 4px}.tk-f input,.tk-f select,.tk-f textarea{width:100%;box-sizing:border-box;min-height:40px;border:1px solid #dfe1e5;border-radius:10px;padding:8px 10px;font-size:14px;font-family:inherit}' +
      '.tk-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tk-note{background:#fff8e6;border:1px solid #f0dca4;border-radius:10px;padding:8px 11px;font-size:12.5px;margin-top:10px;color:#5b4a14}' +
      '.tk-dchips{display:flex;gap:6px;flex-wrap:wrap}.tk-dchips span{border:1px solid #dfe1e5;border-radius:16px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer}.tk-dchips span.on{background:#232326;color:#fff;border-color:#232326}' +
      '.tk-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.tk-tbl th{text-align:left;color:#6b6b70;font-size:12px;padding:8px;border-bottom:1px solid #ecedf0;white-space:nowrap}.tk-tbl td{padding:9px 8px;border-bottom:1px solid #f2f2f4}' +
      '.nav-group.tk-grp-nav{display:flex}' +
      '.tk-row.tk-green{background:#E9F7EE;border-radius:12px;padding-left:10px;padding-right:10px;border-top:1px solid #fff}.tk-row.tk-busy{opacity:.55}' +
      '.tk-x{border:1px solid #dfe1e5;background:#fff;border-radius:9px;width:32px;height:32px;cursor:pointer;font-weight:700}' +
      '.tk-sub{border:1.5px solid #f3c0bb;background:#FFFBFB;border-radius:12px;padding:10px 12px;margin-top:4px}.tk-st{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #e6e6ea;border-radius:10px;padding:4px 8px;margin-bottom:6px}' +
      '.tk-st .h{cursor:grab;color:#aaa;padding:4px 2px;touch-action:none;user-select:none;font-weight:800;letter-spacing:-2px}.tk-st .n{width:22px;height:22px;border-radius:50%;background:#f1f1f4;font-weight:800;font-size:11.5px;display:flex;align-items:center;justify-content:center;flex:none}' +
      '.tk-st input{border:none !important;box-shadow:none !important;min-height:34px !important;padding:4px 2px !important;flex:1;background:transparent}.tk-st .rm{border:none;background:none;color:#999;font-size:16px;cursor:pointer;padding:4px}.tk-st.drag{opacity:.6;border-color:#DA1017}' +
      '.tk-tick{display:flex;align-items:center;gap:12px;padding:11px 13px;border:1px solid #e6e6ea;border-radius:12px;margin-bottom:8px;font-size:15px;cursor:pointer;user-select:none}.tk-tick.on{background:#F1FAF4;border-color:#bfe5cb}.tk-tick small{margin-left:auto;color:#137333;font-weight:700;font-size:12px;white-space:nowrap}.tk-tick.ro{cursor:default}' +
      '.tk-cb{width:24px;height:24px;border-radius:7px;border:2px solid #c7c7cc;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;color:#fff;flex:none}.tk-tick.on .tk-cb{background:#1FA34A;border-color:#1FA34A}' +
      '.tk-bar{height:8px;border-radius:5px;background:#eee;overflow:hidden;margin:4px 0 12px}.tk-bar i{display:block;height:100%;background:#1FA34A;transition:width .2s}.tk-btn[disabled]{opacity:.45;cursor:not-allowed}' +
      '.tk-row[data-row]{cursor:pointer}.tk-row[data-row]:hover{background:#fafafb}.tk-row.tk-green[data-row]:hover{background:#E1F3E7}.tk-row.tk-new{background:#FFF7F7;border-radius:12px;padding-left:10px;padding-right:10px}' +
      '.tk-det{display:block;color:#3c3c43;font-size:12.5px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.tk-thumb{width:54px;height:40px;border-radius:8px;object-fit:cover;background:#d9e8dd;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.18);cursor:pointer;flex:none}' +
      '.tk-kv{display:grid;grid-template-columns:120px 1fr;gap:8px 12px;font-size:14px;line-height:19px}.tk-kv span{color:#6b6b70}.tk-kv b{font-weight:700}.tk-kv b.n{font-weight:500}' +
      '.tk-pv{min-height:120px;background:#f4f4f6;border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden}.tk-pv img{width:100%;display:block;border-radius:12px}' +
      '@media(max-width:700px){.tk-row .x{flex-basis:100%}.tk-acts{width:100%;justify-content:flex-end}.tk-2{grid-template-columns:1fr}.tk-card{padding:13px}}';
    document.head.appendChild(s);
  }
  var TAG = {checklist:['Checklist','#F3E8FD','#7B2CBF'], delegation:['Delegation','#E8F0FE','#1A56C4'], own:['My task','#E6F4EA','#137333'],
             leave:['Leave','#CFFAFE','#0E7490'], newdate:['New date','#E8F0FE','#1A56C4'], mis:['MIS','#F1F1F0','#57534E']};
  function tagOf(x, r){
    if(TAG[x.src]){ var t = TAG[x.src]; if(x.src === 'mis' && /attendance/i.test(x.type)) t = ['Attendance','#E0E7FF','#4338CA']; else if(x.src === 'mis' && x.type && x.type !== 'task' && x.type !== 'assigned') t = ['MIS · ' + x.type,'#F1F1F0','#57534E']; return t; }
    var a = ((r && r.apps) || []).filter(function(q){ return q.id === x.app; })[0] || {name:x.app || '?', color:'#555'};
    return [a.name, a.color + '22', a.color];
  }
  function groupOf(x){ if(x.overdue) return 'overdue'; if(x.src === 'leave' || x.src === 'newdate' || (x.src === 'mis' && /attendance|leave/i.test(x.type || ''))) return 'approvals'; return 'today'; }
  function timePill(x){
    var g = groupOf(x);
    if(x._green && (x.status === 'done' || x.status === 'late')) return ['✓ DONE' + (x.doneAt ? ' ' + String(x.doneAt).slice(11, 16) : ''), '#1FA34A', '#fff'];
    if(x.status === 'done') return ['DONE' + (x.doneAt ? ' ' + String(x.doneAt).slice(11, 16) : ''), '#E6F4EA', '#137333'];
    if(x.status === 'late') return ['DONE LATE' + (x.doneAt ? ' ' + String(x.doneAt).slice(11, 16) : ''), '#FEF0DC', '#9A5B00'];
    if(x.status === 'revision' || (x.ask && x.src !== 'newdate')) return ['NEW DATE ASKED', '#FEF0DC', '#9A5B00'];   /* waiting for the giver — even when overdue */
    if(g === 'overdue') return [x.src === 'checklist' && x.lateMin ? 'LATE ' + x.lateMin + ' min' : 'OVERDUE' + (x.due && x.due < today() ? ' ' + dm(x.due) : ''), '#FCE8E6', '#DA1017'];
    if(g === 'approvals') return ['Approve', '#FEF0DC', '#9A5B00'];
    if(x.status === 'revision') return ['NEW DATE ASKED', '#FEF0DC', '#9A5B00'];
    if(x.due && x.due > today()) return [dm(x.due) + (x.time ? ' ' + x.time : ''), '#ECECEF', '#3c3c43'];
    if(x.time) return [x.time, '#FEF0DC', '#9A5B00'];
    if(x.dueFull) return ['By ' + String(x.dueFull).slice(11, 16), '#ECECEF', '#3c3c43'];
    return ['Today', '#ECECEF', '#3c3c43'];
  }
  function pill(p){ return '<span class="tk-tag" style="background:' + p[1] + ';color:' + p[2] + '">' + E(p[0]) + '</span>'; }
  /* v487 helpers: NEW marker (kept on this phone until the doer opens the task), dates, proof */
  function seenSet(){ if(T.seen && T.seenUid === uid()) return T.seen; try{ T.seen = JSON.parse(localStorage.getItem('tk_seen_' + uid()) || '{}'); }catch(e){ T.seen = {}; } T.seenUid = uid(); return T.seen; }
  function markSeen(k){ var s0 = seenSet(); if(s0[k]) return; s0[k] = Date.now();
    try{ var ks = Object.keys(s0); if(ks.length > 400) ks.sort(function(a, b){ return s0[a] - s0[b]; }).slice(0, 150).forEach(function(q){ delete s0[q]; }); localStorage.setItem('tk_seen_' + uid(), JSON.stringify(s0)); }catch(e){} }
  function addDays(d, n){ var t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function isNew(x){ return x.src === 'delegation' && x.doerId && x.doerId === uid() && x.byId !== uid() && /^(pending|overdue|revision)$/.test(x.status || '') &&
      !!x.createdAt && String(x.createdAt).slice(0, 10) >= addDays(today(), -3) && !seenSet()[x.k]; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fdt(v){ v = String(v || ''); if(!v) return ''; var t = v.slice(11, 16); return v.slice(8, 10) + ' ' + MON[+v.slice(5, 7) - 1] + ' ' + v.slice(0, 4) + (t ? ', ' + t : ''); }
  function sdt(v){ v = String(v || ''); return v ? dm(v.slice(0, 10)) + (v.slice(11, 16) ? ' ' + v.slice(11, 16) : '') : ''; }
  function mins(a, b){ return Math.round((Date.parse(a.replace(' ', 'T') + ':00Z') - Date.parse(b.replace(' ', 'T') + ':00Z')) / 60000); }
  function hm(n){ n = Math.abs(n); var h = Math.floor(n / 60), m = n % 60; return (h ? h + ' h ' : '') + (h && !m ? '' : m + ' min'); }
  var PROOF = {photo:'📷 photo needed', note:'📝 note needed', number:'🔢 number needed'};
  function stepTexts(v){ try{ var a = typeof v === 'string' ? JSON.parse(v || '[]') : (v || []); return Array.isArray(a) ? a.map(function(q){ return typeof q === 'string' ? q : (q && q.t) || ''; }).filter(String) : []; }catch(e){ return []; } }
  function stepsLeft(x){ return (x.steps || []).filter(function(q){ return !q.at; }).length; }
  function isPhoto(x){ return /^https?:/.test(x.proof || ''); }
  function proofCtl(x){
    if(isPhoto(x)) return '<img class="tk-thumb" alt="" data-thumb="' + E(x.k) + '"' + (T.thumbs[x.k] ? ' src="' + T.thumbs[x.k] + '"' : '') + '><span class="tk-btn" data-act="proof" data-k="' + E(x.k) + '">📷 View proof</span>';
    if(x.proof || x.note) return '<span class="tk-btn" data-act="proof" data-k="' + E(x.k) + '">📝 View note</span>';
    return '';
  }

  /* ---------------- one row ---------------- */
  function rowHtml(x, r, mode){
    var mine = !r || r.mine !== false, acts = '';
    var i = ' data-k="' + E(x.k) + '"';
    var fin = (mode === 'given' || mode === 'fin' || mode === 'mine') && (x.status === 'done' || x.status === 'late') && x.src !== 'mis';
    if(fin){
      x._green = 1;
      acts = (x.steps && x.steps.length ? '<span class="tk-btn" data-act="steps"' + i + '>View steps</span>' : '') + proofCtl(x) + (x.status === 'late' ? '<span class="tk-tag" style="background:#FEF0DC;color:#9A5B00">Late' + (x.lateMin ? ' ' + x.lateMin + ' min' : '') + '</span>' : '<span class="tk-tag" style="background:#E6F4EA;color:#137333">On time</span>') +
             (mode === 'fin' || mode === 'mine' ? '<button class="tk-x" title="Hide" data-act="hide"' + i + '>✕</button>' : '');
    } else if(mode === 'done' && x.src !== 'mis'){
      acts = (x.steps && x.steps.length ? '<span class="tk-btn" data-act="steps"' + i + '>View steps</span>' : '') + proofCtl(x);
    } else if(mode === 'given'){
      if(x.ask) acts = '<span class="tk-btn tk-red" data-act="nd-yes" data-rev="' + E(x.ask.revId) + '"' + i + '>Approve</span><span class="tk-btn" data-act="nd-no" data-rev="' + E(x.ask.revId) + '"' + i + '>Reject</span>';
      else if(x.src === 'mis') acts = '<span class="tk-btn" data-act="mis"' + i + '>Open</span>';
      else if(x.status === 'pending' || x.status === 'overdue') acts = '<span class="tk-btn" data-act="cancel"' + i + '>Cancel</span>';
    } else if(mode !== 'done'){
      if(x.src === 'checklist' && mine) acts = '<span class="tk-btn tk-red" data-act="done"' + i + '>' + (x.proofNeed === 'photo' ? '📷 Done' : '✓ Done') + '</span>';
      else if((x.src === 'delegation' || x.src === 'own') && mine) acts = (x.status !== 'revision' && !x.ask && (x.revisions || 0) < 2 ? '<span class="tk-btn" data-act="newdate"' + i + '>New date</span>' : '') + '<span class="tk-btn tk-red" data-act="done"' + i + '>' + (x.proofNeed === 'photo' ? '📷 Done' : '✓ Done') + '</span>';
      else if(x.src === 'leave') acts = '<span class="tk-btn tk-red" data-act="lv-yes"' + i + '>Approve</span><span class="tk-btn" data-act="lv-no"' + i + '>Reject</span>';
      else if(x.src === 'newdate') acts = '<span class="tk-btn tk-red" data-act="nd-yes" data-rev="' + E(x.id) + '"' + i + '>Approve</span><span class="tk-btn" data-act="nd-no" data-rev="' + E(x.id) + '"' + i + '>Reject</span>';
      else if(x.src === 'mis') acts = '<span class="tk-btn' + (x.overdue ? ' tk-red' : '') + '" data-act="mis"' + i + '>Open</span>';
      else if(x.app === 'cnt' && x.type === 'approval' && window.__cntQuick) acts = '<span class="tk-btn tk-ok" data-act="cnt-yes"' + i + '>✓ Approve</span><span class="tk-btn tk-no" data-act="cnt-no"' + i + '>✕ Reject</span><span class="tk-btn" data-act="cnt-open"' + i + '>' + E(window.__cntLabel ? window.__cntLabel(x) : 'Open ›') + '</span>';   /* v516: Nakoda Content approvals in the row (cntlink.js) */
      else if(x.app === 'hr' && window.__hrQuick && window.__hrKind && window.__hrKind(x) === 'appr') acts = '<span class="tk-btn tk-ok" data-act="hr-yes"' + i + '>✓ Approve</span><span class="tk-btn tk-no" data-act="hr-no"' + i + '>✕ Reject</span><span class="tk-btn" data-act="hr-open"' + i + '>Open ›</span>';   /* v530: Nakoda HR — approve hiring in the row (hrlink.js) */
      else if(x.app === 'hr' && window.__hrQuick && window.__hrKind && window.__hrKind(x) === 'info') acts = '<span class="tk-btn tk-ok" data-act="hr-ok"' + i + '>OK</span>';   /* v530: Nakoda HR — "… joins" info for the Branch Manager */
      else if(x.app === 'acc' && window.__accQuick) acts = '<span class="tk-btn tk-ok" data-act="acc-yes"' + i + '>✓ Approve</span><span class="tk-btn tk-no" data-act="acc-no"' + i + '>✕ Reject</span><span class="tk-btn" data-act="app"' + i + '>📄 Review</span>';   /* v490: approve / reject (with note) right in the row */
      else if(x.app) acts = (x.mobile ? '<a class="tk-btn" href="tel:+91' + E(String(x.mobile).replace(/\D/g, '').slice(-10)) + '">📞 Call</a>' : '') + '<span class="tk-btn' + (x.app === 'acc' ? ' tk-red' : '') + '" data-act="app"' + i + '>' + (x.app === 'acc' ? '📄 Review' : 'Open ↗') + '</span>';   /* v489: Nakoda Accounts bill → approval sheet inside the MIS (accappr.js) */
    }
    var sub = x.sub || '', det = '', isTk = x.src === 'checklist' || x.src === 'delegation' || x.src === 'own';
    if(!fin && mode !== 'given' && (x.src === 'delegation' || x.src === 'own')){   /* v487: who gave it, when, proof — doer sees everything */
      sub = (x.src === 'own' ? 'My own task' : 'From ' + (x.byName || '')) + (x.createdAt && x.src !== 'own' ? ' · given ' + sdt(x.createdAt) : '') + (PROOF[x.proofNeed] ? ' · ' + PROOF[x.proofNeed] : (x.src === 'delegation' ? ' · no proof' : ''));
      if(x.details) det = '“' + String(x.details).replace(/\s+/g, ' ').slice(0, 160) + '”';
    } else if(!fin && x.src === 'checklist' && mode !== 'done') sub = 'Checklist' + (x.steps && x.steps.length ? ' · ' + (x.steps.length - stepsLeft(x)) + ' of ' + x.steps.length + ' steps' : '') + (PROOF[x.proofNeed] ? ' · ' + PROOF[x.proofNeed] : '');
    if(fin && mode === 'mine') sub = 'You finished it' + (x.status === 'late' ? ' · ' + (x.lateMin ? x.lateMin + ' min ' : '') + 'late' : ' · on time') + (x.src === 'delegation' && x.byName ? ' · for ' + x.byName : '');
    else if(fin) sub = (mode === 'fin' ? x.doerName + ' finished it' : '→ ' + x.doerName) + (x.status === 'late' ? ' · ' + (x.lateMin ? x.lateMin + ' min ' : '') + 'late' : ' · on time') + (x.proof && !/^https?:/.test(x.proof) ? ' · “' + x.proof + '”' : (x.proof ? ' · proof ✓' : ''));
    else if(mode === 'given' && x.doerName) sub = '→ ' + x.doerName + (x.ask ? ' · asks ' + dm(String(x.ask.newDue).slice(0, 10)) + ' — “' + x.ask.reason + '”' : '') + (x.revisions ? ' · new dates ' + x.revisions : '');
    else if(x.revisions && mode !== 'given') sub += ' · new dates ' + x.revisions + '/2';
    if((fin || mode === 'done') && x.steps && x.steps.length) sub += ' · ' + (x.steps.length - stepsLeft(x)) + ' of ' + x.steps.length + ' steps' + (stepsLeft(x) ? '' : ' ✓');   /* v492 */
    if(x.app === 'cnt' && x.note && !fin && mode !== 'done') det = String(x.note).split('\n').slice(-4).join('\n');   /* v516: Nakoda Content history */
    var nw = !fin && mode !== 'given' && mode !== 'done' && isNew(x);
    var hi = x.priority === 'High' && !fin && mode !== 'done' ? ' <span class="tk-tag" style="background:#FCE8E6;color:#DA1017;vertical-align:1px">High</span>' : '';
    return '<div class="tk-row' + (fin ? ' tk-green' : '') + (nw ? ' tk-new' : '') + (x._busy ? ' tk-busy' : '') + '"' + (isTk && !x._busy ? ' data-row="' + E(x.k) + '"' : '') + '>' + (nw ? pill(['NEW', '#DA1017', '#fff']) : '') + pill(timePill(x)) + pill(tagOf(x, r)) +
      '<div class="x"><b>' + E(x.title) + hi + '</b><small>' + E(sub) + (x.note && !fin && x.src !== 'checklist' ? '' : (x.note && x.src === 'checklist' && !fin ? ' · ' + E(x.note) : '')) + '</small>' + (det ? '<small class="tk-det"' + (x.app === 'cnt' ? ' style="white-space:pre-line"' : '') + '>' + E(det) + '</small>' : '') + '</div><div class="tk-acts">' + acts + '</div></div>';
  }
  function bindRows(box, r, list, reload){
    var by = {}; list.forEach(function(x){ by[x.k] = x; });
    [].forEach.call(box.querySelectorAll('[data-act]'), function(el){
      el.onclick = function(e){ if(e) e.stopPropagation(); var x = by[el.getAttribute('data-k')]; if(!x) return; act(el.getAttribute('data-act'), x, r, reload, el); };
    });
    [].forEach.call(box.querySelectorAll('[data-row]'), function(el){   /* v487: tap the row → full task card */
      el.onclick = function(e){ if(e && e.target && e.target.closest && e.target.closest('.tk-acts,a,button,select,input,.tk-thumb')) return; var x = by[el.getAttribute('data-row')]; if(x) openCard(x, r, reload); };
    });
    [].forEach.call(box.querySelectorAll('img[data-thumb]'), function(img){ var x = by[img.getAttribute('data-thumb')]; if(!x) return; img.onclick = function(e){ if(e) e.stopPropagation(); viewProof(x); }; thumb(img, x); });
  }
  /* v487: proof photos come through the MIS (op 'proof') — no Google login needed */
  var TQ = [], TN = 0;
  function thumb(img, x){
    if(T.thumbs[x.k]){ img.src = T.thumbs[x.k]; return; }
    TQ.push([img, x]); pumpThumbs();
  }
  function pumpThumbs(){
    while(TN < 2 && TQ.length){
      var j = TQ.shift(), x = j[1];
      if(T.thumbs[x.k]){ j[0].src = T.thumbs[x.k]; continue; }
      TN++;
      (function(x){ post('proof', {k:x.k, size:'s'}).then(function(res){ TN--; if(res && res.ok){ T.thumbs[x.k] = res.dataUri;
          [].forEach.call(document.querySelectorAll('img[data-thumb]'), function(im){ if(im.getAttribute('data-thumb') === x.k) im.src = res.dataUri; }); } pumpThumbs(); }, function(){ TN--; pumpThumbs(); }); })(x);
    }
  }
  function viewProof(x){
    var photo = isPhoto(x), late = x.status === 'late';
    var kv = '<div class="tk-kv" style="margin-top:12px"><span>Done by</span><b>' + E(x.doerName || '') + '</b>' +
      '<span>Done at</span><b>' + E(fdt(x.doneAt)) + ' <span style="color:' + (late ? '#9A5B00' : '#137333') + ';font-weight:700">· ' + (late ? 'Late' + (x.lateMin ? ' ' + hm(+x.lateMin) : '') : 'On time') + '</span></b>' +
      (x.dueFull ? '<span>Deadline</span><b>' + E(fdt(x.dueFull)) + '</b>' : '') +
      (x.note ? '<span>Note</span><b class="n">' + E(x.note) + '</b>' : '') + (!photo && x.proof ? '<span>' + (x.proofNeed === 'number' ? 'Number' : 'Proof') + '</span><b>' + E(x.proof) + '</b>' : '') + '</div>';
    var src = T.full[x.k] || T.thumbs[x.k] || '';
    var m = modal((photo ? '📷 Proof — ' : '📝 ') + x.title, (photo ? '<div class="tk-pv" id="tkPv">' + (src ? '<img src="' + src + '">' : '<div class="tk-empty">Loading photo…</div>') + '</div>' : '') + kv,
      (photo ? '<a class="tk-btn" id="tkPvDl" download="proof-' + E(x.id) + '.jpg"' + (T.full[x.k] ? ' href="' + T.full[x.k] + '"' : ' style="display:none"') + '>⬇ Download</a> <a class="tk-btn" target="_blank" rel="noopener" href="' + E(x.proof) + '">Open full size ↗</a> ' : '') +
      '<button class="tk-btn tk-red" onclick="closeModal()">Close</button>');
    if(!m || !photo || T.full[x.k]) return;
    post('proof', {k:x.k}).then(function(res){
      var b = $id('tkPv'); if(!b) return;
      if(res && res.ok){ T.full[x.k] = res.dataUri; b.innerHTML = '<img src="' + res.dataUri + '">'; var dl = $id('tkPvDl'); if(dl){ dl.href = res.dataUri; dl.style.display = ''; } }
      else if(!src) b.innerHTML = '<div class="tk-empty">' + E((res && res.error) || 'Could not load the photo') + ' — use “Open full size”.</div>';
    });
  }
  /* v487: full task card (tap a row) */
  function openCard(x, r, reload){
    if(x.src === 'checklist' && x.steps && x.steps.length && x.doerId === uid() && /^(pending|overdue)$/.test(x.status || '') && (!r || r.mine !== false)) return stepsBox(x, reload);   /* v492 */
    if(isNew(x)){ markSeen(x.k); setTimeout(repaint, 0); } else markSeen(x.k);
    var me = uid(), doer = x.doerId === me, giver = x.byId === me && !doer, open = /^(pending|overdue|revision)$/.test(x.status || ''), finished = x.status === 'done' || x.status === 'late';
    var left = x.dueFull && open ? mins(x.dueFull, nowStr()) : null;
    var kv = '<div class="tk-kv">' +
      (x.details ? '<span>Details</span><b class="n">' + E(x.details) + '</b>' : '') +
      '<span>Type</span><b>' + (x.src === 'checklist' ? 'Checklist (repeating)' : x.src === 'own' ? 'My own task' : 'Delegation') + '</b>' +
      (x.src === 'delegation' ? '<span>Given by</span><b>' + E(x.byName || '') + '</b>' : '') +
      (x.src !== 'checklist' && x.createdAt ? '<span>Given on</span><b>' + E(fdt(x.createdAt)) + '</b>' : '') +
      (!doer && x.doerName ? '<span>Doer</span><b>' + E(x.doerName) + '</b>' : '') +
      '<span>Deadline</span><b>' + E(fdt(x.dueFull || x.due)) + (left !== null ? ' <span style="color:' + (left < 0 ? '#DA1017' : '#9A5B00') + '">· ' + (left < 0 ? 'overdue by ' + hm(left) : hm(left) + ' left') + '</span>' : '') + '</b>' +
      '<span>Proof needed</span><b>' + ({photo:'📷 Photo', note:'📝 Note', number:'🔢 Number'}[x.proofNeed] || 'No proof') + '</b>' +
      (x.src === 'delegation' ? '<span>Priority</span><b>' + E(x.priority || 'Normal') + '</b>' : '') +
      (x.src !== 'checklist' ? '<span>New date</span><b class="n">' + (x.ask ? 'Asked ' + E(sdt(x.ask.newDue)) + ' — waiting for ' + E(x.byName || 'the giver') : (x.revisions ? x.revisions + ' of 2 used' : 'Not asked yet (max 2)')) + '</b>' : '') +
      (finished ? '<span>Done</span><b>' + E(fdt(x.doneAt)) + ' <span style="color:' + (x.status === 'late' ? '#9A5B00' : '#137333') + '">· ' + (x.status === 'late' ? 'late' : 'on time') + '</span></b>' : '') +
      (finished && x.note ? '<span>Note</span><b class="n">' + E(x.note) + '</b>' : '') + '</div>' +
      (x.steps && x.steps.length ? '<div style="font-weight:700;font-size:14px;margin:14px 0 8px">Steps · ' + (x.steps.length - stepsLeft(x)) + ' of ' + x.steps.length + '</div>' + x.steps.map(function(q){ return '<div class="tk-tick ro' + (q.at ? ' on' : '') + '"><span class="tk-cb">✓</span><span>' + E(q.t) + '</span><small>' + (q.at ? E(String(q.at).slice(11, 16)) : '') + '</small></div>'; }).join('') : '');
    var b = [];
    if(finished && (x.proof || x.note)) b.push('<button class="tk-btn" id="tkCdP">' + (isPhoto(x) ? '📷 View proof' : '📝 View note') + '</button>');
    if(open && doer && x.src !== 'checklist' && !x.ask && x.status !== 'revision' && (x.revisions || 0) < 2) b.push('<button class="tk-btn" id="tkCdN">Ask new date</button>');
    if(open && giver && x.src === 'delegation') b.push('<button class="tk-btn" id="tkCdC">Cancel task</button>');
    if(open && doer && (r ? r.mine !== false : true)) b.push('<button class="tk-btn tk-red" id="tkCdD">' + (x.proofNeed === 'photo' ? '📷 Done with photo' : '✓ Done') + '</button>');
    else b.push('<button class="tk-btn tk-red" onclick="closeModal()">Close</button>');
    var m = modal(x.title + (x.priority === 'High' ? ' · High' : ''), kv, b.join(' '));
    if(!m) return;
    var go2 = function(id, fn){ var el = $id(id); if(el) el.onclick = function(){ closeM(); setTimeout(fn, 60); }; };
    go2('tkCdP', function(){ viewProof(x); });
    go2('tkCdN', function(){ newDateBox(x, reload); });
    go2('tkCdC', function(){ act('cancel', x, r, reload); });
    go2('tkCdD', function(){ doneBox(x, reload); });
  }

  /* ---------------- actions (v486: everything changes on screen at once, saving runs in the background) ---------------- */
  function nowStr(){ var d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 16).replace('T', ' '); }
  function repaint(){
    try{ if(T.dash && T.dash.box && document.body.contains(T.dash.box)) window.__tkPaintDash(T.dash.box, T.dash.r, T.dash.setWho, T.dash.reload); }catch(e){}
    try{ var p = pageBox(); if(T.page && p && !p.classList.contains('hidden')) paintPage(); }catch(e){}
  }
  function lists(){ var out = []; if(T.dash && T.dash.r) out.push(T.dash.r); if(T.page && T.page !== (T.dash && T.dash.r)) out.push(T.page); return out; }
  function dropItem(k){ lists().forEach(function(r){ ['items', 'upcoming'].forEach(function(f){ if(r[f]) r[f] = r[f].filter(function(x){ return x.k !== k; }); }); }); }
  function refresh(reload){ setTimeout(function(){ if(reload) reload(); if(window.__dhReloadTasks) window.__dhReloadTasks(); }, 400); }
  function afterChange(reload, msg){ if(msg) say(msg); refresh(reload); }
  function hiddenSet(){ try{ return JSON.parse(localStorage.getItem('tk_hide_' + today()) || '{}'); }catch(e){ return {}; } }
  function hideKey(k){ try{ var h = hiddenSet(); h[k] = 1; localStorage.setItem('tk_hide_' + today(), JSON.stringify(h)); }catch(e){} }
  function act(a, x, r, reload, el){
    if(x && x.k && (a === 'done' || a === 'newdate')) markSeen(x.k);
    if(a === 'done') return doneBox(x, reload);
    if(a === 'newdate') return newDateBox(x, reload);
    if(a === 'hide'){ hideKey(x.k); repaint(); return; }
    if(a === 'proof') return viewProof(x);
    if(a === 'steps') return viewSteps(x);
    if(a === 'cancel'){ if(!confirm('Cancel this task for ' + (x.doerName || '') + '?')) return;
      lists().forEach(function(q){ if(q.givenByMe) q.givenByMe = q.givenByMe.filter(function(y){ return y.k !== x.k; }); }); repaint(); say('Task cancelled');
      return post('cancel', {id:x.id}).then(function(res){ if(!res.ok){ say(res.error, true); } refresh(reload); }); }
    if(a === 'nd-yes' || a === 'nd-no'){
      var rev = el.getAttribute('data-rev'), yes = a === 'nd-yes';
      lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return !(y.src === 'newdate' && y.id === rev); }); (q.givenByMe || []).forEach(function(y){ if(y.ask && y.ask.revId === rev){ if(yes){ y.due = String(y.ask.newDue).slice(0, 10); y.dueFull = y.ask.newDue; y.revisions = (y.revisions || 0) + 1; } y.ask = null; y.status = 'pending'; } }); });
      repaint(); say(yes ? '✓ New date approved' : '✕ New date rejected');
      return post('decide', {revId:rev, approve:yes}).then(function(res){ if(!res.ok) say(res.error, true); refresh(reload); }); }
    if(a === 'lv-yes' || a === 'lv-no'){ if(window.__lv2Decide){ window.__lv2Decide(x.id, a === 'lv-yes' ? 'approve' : 'reject', function(){   /* v486: row leaves the moment the leave popup is confirmed */
        lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return y.k !== x.k; }); }); repaint(); setTimeout(function(){ refresh(reload); }, 2500); }); } else if(window.go) window.go('leave'); return; }
    if(a === 'mis') return openMis(x);
    if((a === 'cnt-yes' || a === 'cnt-no' || a === 'cnt-open') && window.__cntQuick){   /* v516: Nakoda Content — the row leaves at once */
      var cntGone = function(){ var pre = 'cnt|' + x.ref + '|'; lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return String(y.k || '').indexOf(pre) !== 0; }); }); repaint(); setTimeout(function(){ refresh(reload); }, 4000); }, cntBack = function(){ refresh(reload); };
      if(a === 'cnt-open') return window.__cntOpen(x, cntGone, cntBack);
      return window.__cntQuick(x, a === 'cnt-yes' ? 'approve' : 'reject', cntGone, cntBack); }
    if((a === 'hr-yes' || a === 'hr-no' || a === 'hr-open' || a === 'hr-ok') && window.__hrQuick){   /* v530: Nakoda HR — the row leaves at once */
      var hrGone = function(){ lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return y.k !== x.k; }); }); repaint(); setTimeout(function(){ refresh(reload); }, 4000); }, hrBack = function(){ refresh(reload); };
      if(a === 'hr-open') return window.__hrOpen(x, hrGone, hrBack);
      return window.__hrQuick(x, a === 'hr-yes' ? 'approve' : a === 'hr-ok' ? 'ok' : 'reject', hrGone, hrBack); }
    if((a === 'acc-yes' || a === 'acc-no') && window.__accQuick){   /* v490 */
      return window.__accQuick(x, a === 'acc-yes' ? 'approve' : 'reject', function(){ var pre = 'acc|' + x.ref + '|'; lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return String(y.k || '').indexOf(pre) !== 0; }); }); repaint(); setTimeout(function(){ refresh(reload); }, 4000); }, function(){ refresh(reload); }); }
    if(a === 'app' && x.app === 'acc' && window.__accOpen){   /* v489: review + approve / send back in the MIS; the row leaves at once */
      return window.__accOpen(x, function(){ var pre = 'acc|' + x.ref + '|'; lists().forEach(function(q){ if(q.items) q.items = q.items.filter(function(y){ return String(y.k || '').indexOf(pre) !== 0; }); }); repaint(); setTimeout(function(){ refresh(reload); }, 4000); }, function(){ refresh(reload); }); }
    if(a === 'app'){ var url = (r && r.urls || {})[x.app]; if(url && window.__dhOpenLink) window.__dhOpenLink(x.app, x.k, x.ref, x.mobile, url); else if(window.go){ window.__fuFocus = {app:x.app, ref:x.ref || '', k:x.k || '', name:x.title || ''}; window.go('taskmon'); } return; }
  }
  /* old MIS task → the same popup as before (tasks.js taskShared.open needs the task list first) */
  /* v486 speed: old MIS task list fetched in the background when the list has MIS rows → Open is instant */
  function teamWarm(){ if(T.team || T.teamBusy) return; T.teamBusy = 1;   /* v486 speed: managers' Team tab fetched in the background */
    post('team', {}).then(function(r){ T.teamBusy = 0; T.team = r && r.ok ? r.people : []; if(T.tab === 'team') paintPage(); }, function(){ T.teamBusy = 0; }); }
  function misWarm(r){
    var A = window.API; if(!A || !A.listMyTasks || !r || !(r.items || []).concat(r.givenByMe || []).some(function(x){ return x.src === 'mis'; })) return;
    if(T.misBusy || (T.misAt && Date.now() - T.misAt < 120000)) return; T.misBusy = 1;
    A.listMyTasks().then(function(q){ var l = (q && q.tasks) || [];
      var fin = function(l2){ T.misList = l2; T.misAt = Date.now(); T.misBusy = 0; };
      if(A.listAssignedByMe) A.listAssignedByMe().then(function(q2){ fin(l.concat((q2 && q2.tasks) || [])); }, function(){ fin(l); }); else fin(l);
    }, function(){ T.misBusy = 0; });
  }
  function openMis(x){
    var A = window.API, open = function(list){ if(window.taskShared) window.taskShared.open(x.ref, list || [], []); else if(window.openTaskDetail) window.openTaskDetail(x.ref); };
    var has = function(l){ return (l || []).some(function(t){ return String(t.taskId) === String(x.ref); }); };
    if(T.misList && has(T.misList)){ open(T.misList); T.misAt = 0; misWarm({items:[{src:'mis'}]}); return; }
    if(!A || !A.listMyTasks) return open([]);
    say('Opening…');
    A.listMyTasks().then(function(r){
      var l = (r && r.tasks) || [];
      if(has(l) || !A.listAssignedByMe) return open(l);
      A.listAssignedByMe().then(function(q){ open(l.concat((q && q.tasks) || [])); }, function(){ open(l); });
    }, function(){ open([]); });
  }
  function modal(title, body, foot){
    if(typeof window.openModal === 'function'){ window.openModal(title, '<div class="tk-f">' + body + '</div>', foot); return document.querySelector('#modalRoot .modal'); }
    alert(title); return null;
  }
  function closeM(){ if(typeof window.closeModal === 'function') window.closeModal(); }
  /* ✓ Done — the row leaves at once; the server is told in the background (a failure brings the row back) */
  function doneBox(x, reload, opt){
    opt = opt || {};
    var need = x.proofNeed || 'none';
    if(x.steps && x.steps.length && !opt.direct) return stepsBox(x, reload);   /* v492: tick the sub-steps first */
    var finish = function(sendProof, note){
      var late = nowStr() > (x.dueFull || (x.due + ' 23:59')), dn = {status:late ? 'late' : 'done', doneAt:nowStr(), _busy:0, note:note || x.note || '', lateMin:late ? mins(nowStr(), x.dueFull || (x.due + ' 23:59')) : 0};
      if(x.steps) dn.steps = x.steps.map(function(q, i){ return {t:q.t, at:q.at || ((opt.ticks || []).indexOf(i) >= 0 ? nowStr() : '')}; });
      dropItem(x.k);
      doneSet(x.k, Object.assign({}, x, dn, {_green:1, _busy:0}));
      lists().forEach(function(q){ if(q.done) q.done.unshift(Object.assign({}, x, dn));
        if(q.mine && x.doerId === uid()){ q.doneToday = [Object.assign({}, x, dn, {_green:1})].concat((q.doneToday || []).filter(function(y){ return y.k !== x.k; })); } });   /* v487: stays light green on my Dashboard */
      repaint(); say(late ? '✓ Done — late' : '✓ Done — on time');
      Promise.resolve().then(sendProof).then(function(proof){
        if(proof && proof.error) throw new Error(proof.error);
        return post('done', {id:x.id, proof:(proof && proof.url) || proof || '', note:note || '', ticks:opt.ticks || []});
      }).then(function(res){
        if(!res.ok && /^Already (done|late)/.test(res.error || '')){ refresh(reload); return; }   /* v488: it was saved already (e.g. two taps) → keep it green */
        if(!res.ok) throw new Error(res.error);
        if(res.item && res.item.status === 'late' && !late) say('✓ Done — late' + (res.item.lateMin ? ' by ' + res.item.lateMin + ' min' : ''));
        refresh(reload);
      }).catch(function(e){ doneSet(x.k, null);
        lists().forEach(function(q){ if(q.doneToday) q.doneToday = q.doneToday.filter(function(y){ return y.k !== x.k; }); if(q.done) q.done = q.done.filter(function(y){ return y.k !== x.k || y.doneAt !== dn.doneAt; }); });
        say('Not saved: ' + (e && e.message || e) + ' — the task is back in your list', true); refresh(reload); });
    };
    if(opt.direct){   /* v492: from the steps popup (proof already typed there) */
      if(opt.file){ var f0 = opt.file; return finish(function(){ return new Promise(function(ok){ shrink(f0, function(data){ ok(post('photo', {dataUri:data, ref:x.id}).then(function(res){ return res.ok ? {url:res.url} : {error:res.error}; })); }); }); }, opt.note || ''); }
      return finish(function(){ return opt.proof || ''; }, opt.note || '');
    }
    if(need === 'none') return finish(function(){ return ''; });
    var m = modal('Done — ' + x.title,
      need === 'photo' ? '<label>Photo (needed)</label><input type="file" accept="image/*" capture="environment" id="tkPh"><label>Note (optional)</label><input id="tkPn" placeholder="e.g. amount 45,200 deposited">'
                       : '<label>' + (need === 'number' ? 'Number (needed)' : 'Note (needed)') + '</label><input id="tkPr" ' + (need === 'number' ? 'inputmode="decimal"' : '') + ' placeholder="' + (need === 'number' ? 'e.g. 12450' : 'what was done') + '">',
      '<button class="tk-btn" onclick="closeModal()">Cancel</button> <button class="tk-btn tk-red" id="tkSv">Save</button>');
    if(!m) return;
    $id('tkSv').onclick = function(){
      if(need !== 'photo'){ var v = ($id('tkPr').value || '').trim(); if(!v) return say('Write the ' + need, true); closeM(); return finish(function(){ return v; }); }
      var f = $id('tkPh').files[0]; if(!f) return say('Take or pick the photo', true);
      var pn = (($id('tkPn') && $id('tkPn').value) || '').trim();
      closeM();
      finish(function(){ return new Promise(function(ok){ shrink(f, function(data){ ok(post('photo', {dataUri:data, ref:x.id}).then(function(res){ return res.ok ? {url:res.url} : {error:res.error}; })); }); }); }, pn);
    };
  }
  /* v492: sub-steps — doer ticks during the day (each tick saved at once); Done unlocks when all are ticked */
  function stepsBox(x, reload){
    markSeen(x.k);
    var need = x.proofNeed || 'none', all = x.stepsAll !== false;
    var tk = function(){ return x.steps.map(function(q){ return !!q.at; }); };
    var body = '<div class="tk-hint">Due ' + (x.due === today() ? 'today' : E(dm(x.due))) + ' ' + E(x.time || '') + ' · tick each step as you finish it</div>' +
      '<div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-top:12px"><span>Steps</span><span id="tkSpN" style="color:#137333"></span></div><div class="tk-bar"><i id="tkSpB"></i></div>' +
      '<div id="tkSpL">' + x.steps.map(function(q, i){ return '<div class="tk-tick" data-i="' + i + '"><span class="tk-cb">✓</span><span>' + E(q.t) + '</span><small></small></div>'; }).join('') + '</div>' +
      (need === 'photo' ? '<label>Photo (needed)</label><input type="file" accept="image/*" capture="environment" id="tkPh"><label>Note (optional)</label><input id="tkPn" placeholder="e.g. what was done">'
        : need === 'note' || need === 'number' ? '<label>' + (need === 'number' ? 'Number (needed)' : 'Note (needed)') + '</label><input id="tkPr" ' + (need === 'number' ? 'inputmode="decimal"' : '') + ' placeholder="' + (need === 'number' ? 'e.g. 12450' : 'what was done') + '">' : '') +
      '<div class="tk-hint" id="tkSpH" style="color:#9A5B00;margin-top:6px"></div>';
    var m = modal(x.title, body, '<button class="tk-btn" onclick="closeModal()">Close (ticks are saved)</button> <button class="tk-btn tk-red" id="tkSpD">✓ Done</button>');
    if(!m) return;
    var paint = function(){
      var t = tk(), n = t.filter(Boolean).length, left = t.length - n;
      [].forEach.call(document.querySelectorAll('#tkSpL .tk-tick'), function(el){ var i = +el.getAttribute('data-i'), q = x.steps[i];
        el.classList.toggle('on', !!q.at); el.querySelector('small').textContent = q.at ? 'ticked ' + String(q.at).slice(11, 16) : ''; });
      $id('tkSpN').textContent = n + ' of ' + t.length; $id('tkSpB').style.width = Math.round(100 * n / t.length) + '%';
      var b = $id('tkSpD'), block = all && left > 0;
      b.disabled = block; b.textContent = block ? '✓ Done — ' + left + ' step' + (left > 1 ? 's' : '') + ' left' : (need === 'photo' ? '📷 Done with photo' : '✓ Done');
      $id('tkSpH').textContent = block ? 'Tick all ' + t.length + ' steps to finish the task.' : (left ? left + ' step' + (left > 1 ? 's' : '') + ' not ticked — you can still finish.' : '');
    };
    var setAt = function(i, at){ lists().forEach(function(q){ ['items', 'upcoming'].forEach(function(f){ (q[f] || []).forEach(function(y){ if(y.k === x.k && y !== x && y.steps && y.steps[i]) y.steps[i].at = at; }); }); }); x.steps[i].at = at; };
    [].forEach.call(document.querySelectorAll('#tkSpL .tk-tick'), function(el){ el.onclick = function(){
      var i = +el.getAttribute('data-i'), was = x.steps[i].at, on = !was;
      setAt(i, on ? nowStr() : ''); paint(); repaint();
      post('step', {id:x.id, i:i, on:on}).then(function(res){
        if(res && res.ok) return;
        setAt(i, was); if($id('tkSpL')) paint(); repaint(); say('Tick not saved — ' + ((res && res.error) || 'try again'), true);
      });
    }; });
    $id('tkSpD').onclick = function(){
      var o = {direct:true, ticks:tk().map(function(v, i){ return v ? i : -1; }).filter(function(i){ return i >= 0; })};
      if(need === 'photo'){ var f = $id('tkPh').files[0]; if(!f) return say('Take or pick the photo', true); o.file = f; o.note = (($id('tkPn') && $id('tkPn').value) || '').trim(); }
      else if(need === 'note' || need === 'number'){ var v = ($id('tkPr').value || '').trim(); if(!v) return say('Write the ' + need, true); o.proof = v; }
      closeM(); doneBox(x, reload, o);
    };
    paint();
  }
  function viewSteps(x){
    var fin = x.status === 'done' || x.status === 'late', late = x.status === 'late';
    var kv = fin ? '<div class="tk-kv" style="margin-bottom:12px"><span>Done by</span><b>' + E(x.doerName || '') + '</b><span>Done at</span><b>' + E(fdt(x.doneAt)) + ' <span style="color:' + (late ? '#9A5B00' : '#137333') + '">· ' + (late ? 'Late' : 'On time') + '</span></b>' + (x.dueFull ? '<span>Deadline</span><b>' + E(fdt(x.dueFull)) + '</b>' : '') + '</div>' : '<div class="tk-hint" style="margin-bottom:10px">' + E(x.doerName || '') + ' · ' + (x.steps.length - stepsLeft(x)) + ' of ' + x.steps.length + ' steps ticked</div>';
    modal(x.title + ' — steps', kv + x.steps.map(function(q){ return '<div class="tk-tick ro' + (q.at ? ' on' : '') + '"><span class="tk-cb">✓</span><span>' + E(q.t) + '</span><small>' + (q.at ? E(String(q.at).slice(11, 16)) : '') + '</small></div>'; }).join(''),
      '<button class="tk-btn tk-red" onclick="closeModal()">Close</button>');
  }
  function shrink(file, cb){
    var rd = new FileReader();
    rd.onload = function(){ var img = new Image(); img.onload = function(){
      var mx = 1280, w = img.width, h = img.height, k = Math.min(1, mx / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.72));
    }; img.src = rd.result; };
    rd.readAsDataURL(file);
  }
  function newDateBox(x, reload, pre){
    pre = pre || {};
    var m = modal('Ask for a new date', '<div class="tk-hint">' + E(x.title) + ' · now due ' + E(dm(x.due)) + (x.time ? ' ' + E(x.time) : '') + '</div>' +
      '<div class="tk-2"><div><label>New date</label><input type="date" id="tkNd" min="' + today() + '" value="' + E(pre.date || (x.due > today() ? x.due : today())) + '"></div><div><label>Time (optional)</label><input type="time" id="tkNt" value="' + E(pre.time || '') + '"></div></div>' +
      '<label>Reason (needed)</label><input id="tkNr" placeholder="why the new date" value="' + E(pre.reason || '') + '">' +
      '<div class="tk-note">' + (x.src === 'own' ? 'Your own task — the new date applies at once (still counted).' : 'Goes to ' + E(x.byName || 'the giver') + ' to approve. Max 2 new dates per task.') + '</div>',
      '<button class="tk-btn" onclick="closeModal()">Cancel</button> <button class="tk-btn tk-red" id="tkNs">Send</button>');
    if(!m) return;
    $id('tkNs').onclick = function(){
      var v = {date:$id('tkNd').value, time:$id('tkNt').value, reason:($id('tkNr').value || '').trim()};
      if(!v.date) return say('Pick the new date', true); if(!v.reason) return say('Write the reason', true);
      closeM();
      lists().forEach(function(q){ ['items', 'upcoming'].forEach(function(f){ (q[f] || []).forEach(function(y){ if(y.k === x.k){ if(x.src === 'own'){ y.due = v.date; y.time = v.time; y.dueFull = v.date + ' ' + (v.time || '18:00'); y.overdue = false; y.revisions = (y.revisions || 0) + 1; } else y.status = 'revision'; } }); }); });
      repaint(); say(x.src === 'own' ? '✓ New date set' : '✓ Sent to ' + (x.byName || 'the giver'));
      post('revise', {id:x.id, date:v.date, time:v.time, reason:v.reason}).then(function(res){
        if(!res.ok){ say(res.error, true); newDateBox(x, reload, v); }
        refresh(reload);
      });
    };
  }
  /* staff list — kept on the phone so + Give a task opens at once; refreshed in the background */
  var STAFF_KEY = 'tk_staff_v1';
  function staffCached(){
    if(T.staff) return T.staff;
    try{ var c = JSON.parse(localStorage.getItem(STAFF_KEY) || 'null'); if(c && c.list && c.list.length){ T.staff = c.list; T._staffAt = c.at || 0; return T.staff; } }catch(e){}
    return null;
  }
  function staffRefresh(cb){
    if(T._staffBusy) return; T._staffBusy = 1;
    post('staff', {}).then(function(r){ T._staffBusy = 0; if(r.ok){ T.staff = r.staff; T._staffAt = Date.now(); try{ localStorage.setItem(STAFF_KEY, JSON.stringify({at:T._staffAt, list:r.staff})); }catch(e){} if(cb) cb(T.staff); } }, function(){ T._staffBusy = 0; });
  }
  function staffWarm(){ var c = staffCached(); if(!c || Date.now() - (T._staffAt || 0) > 6 * 3600 * 1000) staffRefresh(); }
  function staff(cb){
    var c = staffCached();
    if(c){ cb(c); if(Date.now() - (T._staffAt || 0) > 6 * 3600 * 1000) staffRefresh(); return; }
    cb(null); staffRefresh(function(list){ var box = $id('tkWhoBox'); if(box) box.innerHTML = whoSelect(list); var b2 = $id('ckWhoBox'); if(b2 && T._ckFill) T._ckFill(list); });
  }
  function whoSelect(list){
    var me = (window.S && S.user && S.user.EmpID) || '';
    if(!list) return '<select id="tkGw" disabled><option value="">Loading names…</option></select>';
    return '<select id="tkGw"><option value="">— pick a person —</option>' + list.map(function(q){ return '<option value="' + E(q.empId) + '">' + E(q.name) + (q.role ? ' · ' + E(q.role) : '') + (q.branch ? ' · ' + E(q.branch) : '') + (q.empId === me ? ' (me)' : '') + '</option>'; }).join('') + '</select>';
  }
  function giveBox(own, reload, pre){
    pre = pre || {};
    staff(function(list){
      var me = (window.S && S.user && S.user.EmpID) || '';
      var m = modal(own ? 'My own task' : 'Give a task',
        '<label>Task</label><input id="tkGt" placeholder="what has to be done" value="' + E(pre.task || '') + '">' +
        '<label>Details (optional)</label><textarea id="tkGd" rows="2">' + E(pre.details || '') + '</textarea>' +
        (own ? '' : '<label>Doer — anyone, or yourself</label><div id="tkWhoBox">' + whoSelect(list) + '</div>') +
        '<div class="tk-2"><div><label>Deadline date</label><input type="date" id="tkGdt" min="' + today() + '" value="' + E(pre.date || today()) + '"></div><div><label>Time (optional)</label><input type="time" id="tkGtm" value="' + E(pre.time || '') + '"></div></div>' +
        '<div class="tk-2"><div><label>Priority</label><select id="tkGp"><option>Normal</option><option>High</option></select></div><div><label>Proof when done</label><select id="tkGpr"><option value="none">None</option><option value="photo">Photo</option><option value="note">Note</option><option value="number">Number</option></select></div></div>' +
        '<div class="tk-note">With a time → late after that time. No time → late after the doer\'s duty end.</div>',
        '<button class="tk-btn" onclick="closeModal()">Cancel</button> <button class="tk-btn tk-red" id="tkGs">' + (own ? 'Add my task' : 'Give task') + '</button>');
      if(!m) return;
      if(pre.priority) $id('tkGp').value = pre.priority; if(pre.proof) $id('tkGpr').value = pre.proof;
      if(!own && pre.doerId && $id('tkGw')){ $id('tkGw').value = pre.doerId; try{ $id('tkGw').dispatchEvent(new Event('change', {bubbles:true})); }catch(e){} }
      $id('tkGs').onclick = function(){
        var v = {task:($id('tkGt').value || '').trim(), details:$id('tkGd').value, doerId:own ? me : ($id('tkGw') ? $id('tkGw').value : ''), date:$id('tkGdt').value, time:$id('tkGtm').value, priority:$id('tkGp').value, proof:$id('tkGpr').value};
        if(!v.task) return say('Write the task', true); if(!v.doerId) return say('Pick the doer', true);
        var who = ((staffCached() || []).filter(function(q){ return q.empId === v.doerId; })[0] || {}).name || '';
        closeM();
        var tmp = {k:'tmp|' + Date.now(), src:v.doerId === me ? 'own' : 'delegation', id:'', title:v.task, sub:v.doerId === me ? 'My own task' : '→ ' + who, due:v.date, time:v.time,
                   dueFull:v.date + ' ' + (v.time || '18:00'), hasTime:!!v.time, status:'pending', doerId:v.doerId, doerName:who, byName:'me', _busy:1, proofNeed:v.proof};
        if(v.doerId === me){ lists().forEach(function(q){ if(v.date <= today()){ if(q.items) q.items.push(tmp); } else if(q.upcoming) q.upcoming.push(tmp); }); }
        else lists().forEach(function(q){ if(q.givenByMe) q.givenByMe.unshift(tmp); });
        repaint(); say(v.doerId === me ? '✓ Your task is added' : '✓ Task given to ' + (who || 'them'));
        post('give', v).then(function(res){
          if(!res.ok){ dropItem(tmp.k); lists().forEach(function(q){ if(q.givenByMe) q.givenByMe = q.givenByMe.filter(function(y){ return y.k !== tmp.k; }); }); repaint(); say('Not saved: ' + res.error, true); giveBox(own, reload, v); return; }
          refresh(reload);
        });
      };
    });
  }

  /* ---------------- list loader ---------------- */
  function loadAll(o){
    var g0 = T.wEnd || 0, p0 = T.wPend || 0;
    return post('all', o).then(function(r){
      if(r && r.ok && !o.who && r.mine && (p0 > 0 || (T.wEnd || 0) !== g0)){   /* v488: asked before my last save finished → out of date: keep what is on screen (the refresh after the save brings the true list) */
        var cur = o.full ? T.page : (T.dash && T.dash.r);
        if(cur && cur.mine && cur.ok){ cur._stale = 1; return cur; }
      }
      if(r && r.ok) scrub(r);
      if(r && r.ok){ var first = !window.__tkListOn; T.ok = true; window.__tkListOn = true; if(first && window.__lv2Repaint){ try{ window.__lv2Repaint(); }catch(e){} }   /* leave card drops its approvals (they are rows here) */
        T.admin = !!r.admin; T.recurPaused = !!r.recurPaused; if(r.today) T.today = r.today; if(r.mine && r.st != null && r.st !== '') T.st = String(r.st); side(); staffWarm(); if(!o.who){ keep(r, !!o.full); setTimeout(function(){ misWarm(r); ckWarm(); if(o.full && (r.people || []).length) teamWarm(); }, 1500); } }
      else if(T.ok === null) T.ok = false;
      return r;
    });
  }
  window.__tkAll = function(o){ return loadAll({who:o.who || '', fresh:!!o.fresh}); };
  /* v486 speed: last good list kept on this phone per person → Dashboard and My Tasks paint at once after login, fresh list replaces it ~1 server trip later */
  function uid(){ try{ return String((window.S && S.user && (S.user.EmpID || S.user.LoginID)) || ''); }catch(e){ return ''; } }
  function ckKey(full){ return 'tk_last_' + (full ? 'p_' : 'd_') + uid(); }
  function keep(r, full){ try{ if(!uid() || !r || !r.ok || !r.mine) return; var s = JSON.stringify({at:Date.now(), r:r}); if(s.length < 600000) localStorage.setItem(ckKey(full), s); }catch(e){} }
  function cached(full){
    try{ if(!uid()) return null; var c = JSON.parse(localStorage.getItem(ckKey(full)) || 'null'); if(!c || !c.r || Date.now() - c.at > 12 * 3600000) return null;
      var d = new Date(), loc = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      if(c.r.today && c.r.today !== loc) return null; c.r._cached = 1; return scrub(c.r); }catch(e){ return null; } }
  document.addEventListener('click', function(e){ var b = e.target && e.target.closest && e.target.closest('#logoutBtn,[data-act="logout"]'); if(!b) return;   /* logout wipes the kept lists, like the app's own cache */
    try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('tk_last_') === 0 || k.indexOf('tk_done_') === 0) localStorage.removeItem(k); }); }catch(e2){} }, true);
  window.__tkCached = function(){ var r = cached(false) || cached(true); if(r){ r.__tk = 1; } return r; };

  /* ---------------- Dashboard card ---------------- */
  window.__tkPaintDash = function(box, r, setWho, reload){
    css();
    if(window.__accFilter) window.__accFilter(r);   /* v489: a bill approved / sent back here never comes back from an older list */
    T.dash = {box:box, r:r, setWho:setWho, reload:reload};
    var hid = hiddenSet(), fin = (r.doneByThem || []).filter(function(x){ return !hid[x.k]; }), mineFin = r.mine ? (r.doneToday || []).filter(function(x){ return !hid[x.k]; }) : [];
    if(r.mine) news(r);
    var counts = {all:r.items.length}, chip = T.dashChip;   /* counted here so instant changes show at once */
    r.items.forEach(function(x){ var g = groupOf(x); counts[g] = (counts[g] || 0) + 1; counts[x.src] = (counts[x.src] || 0) + 1; });
    if(chip === 'donetoday' && !mineFin.length) chip = T.dashChip = 'all';
    var list = chip === 'givendone' || chip === 'donetoday' ? [] : r.items.filter(function(x){ return chip === 'all' || groupOf(x) === chip || x.src === chip; });
    var who = r.mine ? 'My' : (((r.people || []).filter(function(p){ return p.empId === r.who; })[0] || {name:r.who}).name + '’s');
    var chips = [['all', 'All', counts.all || 0], ['overdue', 'Overdue', counts.overdue], ['approvals', 'Approvals', counts.approvals], ['checklist', 'Checklist', counts.checklist], ['delegation', 'Delegation', counts.delegation], ['own', 'My task', counts.own], ['mis', 'MIS', counts.mis]];
    (r.apps || []).forEach(function(a){ if(counts[a.id] && a.id !== 'mis') chips.push([a.id, a.name, counts[a.id]]); });
    if(fin.length) chips.push(['givendone', 'Done by them', fin.length]);
    if(mineFin.length) chips.push(['donetoday', 'Done today', mineFin.length]);
    var h = '<div class="tk-h"><h3><span class="tk-n">1</span>' + E(who) + ' tasks today' + (counts.overdue ? ' <span class="tk-tag" style="background:#FCE8E6;color:#DA1017">' + counts.overdue + ' overdue</span>' : '') + '</h3><span class="tk-sp"></span>' +
      (r.mine ? '<span class="tk-btn" id="tkDOwn">+ My own task</span><span class="tk-btn tk-red" id="tkDGive">+ Give a task</span>' : '') +
      ((r.people || []).length ? '<select class="tk-sel" id="tkDWho"><option value="">Me</option>' + r.people.map(function(p){ return '<option value="' + E(p.empId) + '"' + (!r.mine && r.who === p.empId ? ' selected' : '') + '>' + E(p.name) + '</option>'; }).join('') + '</select>' : '') + '</div>';
    h += '<div class="tk-chips">' + chips.filter(function(c){ return c[0] === 'all' || c[2]; }).map(function(c){ return '<span class="tk-chip' + (chip === c[0] ? ' on' : '') + '" data-chip="' + E(c[0]) + '"' + (c[0] === 'givendone' || c[0] === 'donetoday' ? ' style="border-color:#1FA34A;color:#137333;background:' + (chip === c[0] ? '#d6f0de' : '#E9F7EE') + '"' : '') + '>' + E(c[1]) + ' <i>' + (c[2] || 0) + '</i></span>'; }).join('') + '</div>';
    if(!list.length && chip !== 'givendone' && chip !== 'donetoday') h += '<div class="tk-empty">Nothing due today 🎉</div>';
    var show = T.dashMore ? list : list.slice(0, 8).concat(list.slice(8).filter(function(x){ return x._busy; }));   /* a task just added always shows */
    h += show.map(function(x){ return rowHtml(x, r, 'dash'); }).join('');
    if(fin.length && (chip === 'all' || chip === 'givendone')) h += '<div class="tk-grp" style="color:#137333">✓ TASKS YOU GAVE — FINISHED TODAY</div>' + fin.map(function(x){ return rowHtml(x, r, 'fin'); }).join('');
    if(mineFin.length && (chip === 'all' || chip === 'donetoday')){ var mf = chip === 'donetoday' ? mineFin : mineFin.slice(0, 5);   /* v487: what I finished today stays light green */
      h += '<div class="tk-grp" style="color:#137333">✓ DONE TODAY</div>' + mf.map(function(x){ return rowHtml(x, r, 'mine'); }).join('') + (mineFin.length > mf.length ? '<div class="tk-hint">+ ' + (mineFin.length - mf.length) + ' more — tap “Done today”</div>' : ''); }
    h += '<div class="tk-more">' + (list.length > 8 ? '<a id="tkDMore">' + (T.dashMore ? 'Show less ↑' : 'View all ' + list.length + ' →') + '</a> · ' : '') + '<a id="tkDOpen">Open My Tasks →</a></div>';
    var errs = Object.keys(r.errors || {}).filter(function(k){ return r.errors[k] && k !== 'misUp' && k !== 'misOld'; });
    if(errs.length) h += '<div class="tk-hint">Some apps did not answer right now — their tasks appear when they answer.</div>';
    box.className = (box.className || '').replace(/\btk-card\b/, '') + ' tk-card'; box.innerHTML = h;
    [].forEach.call(box.querySelectorAll('[data-chip]'), function(el){ el.onclick = function(){ T.dashChip = el.getAttribute('data-chip'); T.dashMore = false; window.__tkPaintDash(box, r, setWho, reload); }; });
    if($id('tkDMore')) $id('tkDMore').onclick = function(){ T.dashMore = !T.dashMore; window.__tkPaintDash(box, r, setWho, reload); };
    $id('tkDOpen').onclick = function(){ if(window.go) window.go('tasks'); };
    if($id('tkDOwn')) $id('tkDOwn').onclick = function(){ giveBox(true, reload); };
    if($id('tkDGive')) $id('tkDGive').onclick = function(){ giveBox(false, reload); };
    if($id('tkDWho')) $id('tkDWho').onchange = function(){ setWho(this.value); };
    bindRows(box, r, r.items.concat(fin, mineFin), reload);
    if(window.__accWarm) window.__accWarm(r.items);   /* v489: bill details fetched early → 📄 Review opens at once */
  };
  /* v487: 🔔 message when a new task arrives or a task I gave is finished (seen on the next 15 s check) */
  function news(r){
    var keys = {};
    (r.items || []).forEach(function(x){ keys[x.k] = 1; }); (r.doneByThem || []).forEach(function(x){ keys['fin:' + x.k] = 1; });
    if(T.known && T.knownUid === uid() && !r._cached){
      var nd = (r.items || []).filter(function(x){ return !T.known[x.k] && x.src === 'delegation' && x.byId !== uid() && !x._busy; });
      var nf = (r.doneByThem || []).filter(function(x){ return !T.known['fin:' + x.k]; });
      if(nd.length) say(nd.length === 1 ? '🔔 New task from ' + nd[0].byName + ' — ' + nd[0].title + (nd[0].dueFull ? ' (' + (nd[0].due === today() ? 'today ' + String(nd[0].dueFull).slice(11, 16) : sdt(nd[0].dueFull)) + ')' : '') : '🔔 ' + nd.length + ' new tasks for you');
      else if(nf.length) say(nf.length === 1 ? '✓ ' + nf[0].doerName + ' finished: ' + nf[0].title : '✓ ' + nf.length + ' tasks you gave are finished');
    }
    T.known = keys; T.knownUid = uid();
  }
  /* v487: live updates — tiny check every 15 s ("anything new for me?"); the list reloads only when something changed */
  function stampTick(force){
    if(!T.ok || !uid() || !tok() || document.hidden || T.stBusy) return;
    if(Date.now() - (T.stAt || 0) < (force ? 3000 : 12000)) return;
    T.stBusy = 1; T.stAt = Date.now();
    post('stamp', {}).then(function(res){
      T.stBusy = 0; if(!res || !res.ok || res.st == null) return;
      var st = String(res.st);
      if(T.st === null){ T.st = st; return; }
      if(st !== T.st){ T.st = st; liveReload(); }
    }, function(){ T.stBusy = 0; });
  }
  function liveReload(){
    if(window.__dhReloadTasksSoft) window.__dhReloadTasksSoft(); else if(window.__dhReloadTasks) window.__dhReloadTasks();
    var p = pageBox();
    if(p && !p.classList.contains('hidden') && p.offsetParent !== null && T.page && !T.who) reloadPage();
  }
  setInterval(function(){ stampTick(false); }, 15000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(function(){ stampTick(true); }, 300); });
  window.addEventListener('focus', function(){ setTimeout(function(){ stampTick(true); }, 300); });
  window.__tkStampTick = stampTick;

  /* ---------------- My Tasks page ---------------- */
  var oldRender = null;
  function pageBox(){ return $id('page-tasks'); }
  function renderPage(){
    var p = pageBox(); if(!p) return; css();
    if(T.pageUid !== uid()){ T.page = null; T.team = null; T.who = ''; T.pageUid = uid(); }   /* another person signed in on this phone */
    if(T.ok === false && oldRender) return oldRender();
    if(!T.page && !T.who){   /* v486 speed: paint at once from the last full list, or from today's Dashboard list (other tabs fill in a moment) */
      var c = cached(true);
      if(!c && T.dash && T.dash.r && T.dash.r.mine){ c = {}; for(var k in T.dash.r) c[k] = T.dash.r[k]; c._partial = 1; }
      if(c) T.page = c; }
    if(!T.page) p.innerHTML = '<div class="tk-card"><div class="tk-empty">Loading your tasks…</div></div>';
    else paintPage();
    loadAll({who:T.who, full:true}).then(function(r){
      if(r && r.ok){ T.page = r; paintPage(); }
      else if(!T.page){ if(oldRender){ T.ok = false; oldRender(); } else p.innerHTML = '<div class="tk-card"><div class="tk-empty">' + E(r && r.error || 'Could not load') + '</div></div>'; }
    });
  }
  function reloadPage(){ renderPage(); if(T.team && !T.teamBusy){ T.teamBusy = 1; post('team', {}).then(function(r){ T.teamBusy = 0; if(r && r.ok){ T.team = r.people; if(T.tab === 'team') paintPage(); } }, function(){ T.teamBusy = 0; }); } }   /* v486: team table kept while it refreshes */
  function paintPage(){
    var p = pageBox(), r = T.page; if(!p || !r) return;
    var items = r.items || [], over = items.filter(function(x){ return groupOf(x) === 'overdue'; }), appr = items.filter(function(x){ return groupOf(x) === 'approvals'; }), tod = items.filter(function(x){ return groupOf(x) === 'today'; });
    var tabs = [['today', 'Today', items.length], ['overdue', 'Overdue', over.length], ['upcoming', 'Upcoming', r._partial ? '' : (r.upcoming || []).length], ['approvals', 'Approvals', appr.length], ['given', 'Given by me', r._partial ? '' : (r.givenByMe || []).length], ['done', 'Done', r._partial ? '' : (r.done || []).length]];
    if((r.people || []).length) tabs.push(['team', 'Team', '']);
    var h = '<div class="tk-card"><div class="tk-h"><h3 style="font-size:24px">My Tasks</h3><span class="tk-sp"></span>' +
      ((r.people || []).length ? '<select class="tk-sel" id="tkPWho"><option value="">' + E((window.S && S.user && S.user.FullName) || 'Me') + ' (me)</option>' + r.people.map(function(q){ return '<option value="' + E(q.empId) + '"' + (!r.mine && r.who === q.empId ? ' selected' : '') + '>' + E(q.name) + '</option>'; }).join('') + '</select>' : '') +
      '<span class="tk-btn" id="tkPOwn">+ My own task</span><span class="tk-btn tk-red" id="tkPGive">+ Give a task</span></div>';
    h += '<div class="tk-chips">' + tabs.map(function(t){ return '<span class="tk-chip pg' + (T.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + (t[2] !== '' ? ' <i>' + t[2] + '</i>' : '') + '</span>'; }).join('') + '</div>';
    if(!r.mine) h += '<div class="tk-note">You are looking at ' + E((((r.people || []).filter(function(q){ return q.empId === r.who; })[0]) || {}).name || 'another person') + '’s tasks (view only).</div>';
    var body = '', all = [];
    var sec = function(title, list, mode){ if(!list.length) return ''; all = all.concat(list); return (title ? '<div class="tk-grp">' + title + '</div>' : '') + list.map(function(x){ return rowHtml(x, r, mode); }).join(''); };
    if(T.tab === 'today'){ body = sec('OVERDUE', over) + sec('WAITING FOR MY APPROVAL', appr) + sec('DUE TODAY', tod); if(!items.length) body = '<div class="tk-empty">Nothing due today 🎉</div>'; }
    else if(T.tab === 'overdue') body = sec('', over) || '<div class="tk-empty">Nothing overdue 👍</div>';
    else if(T.tab === 'approvals') body = sec('', appr) || '<div class="tk-empty">Nothing waiting for your approval</div>';
    else if(r._partial && /^(upcoming|given|done)$/.test(T.tab)) body = '<div class="tk-empty">Loading…</div>';
    else if(T.tab === 'upcoming') body = sec('', r.upcoming || [], 'up') || '<div class="tk-empty">Nothing coming up</div>';
    else if(T.tab === 'given'){
      var gb = r.givenByMe || [], gDone = gb.filter(function(x){ return x.src !== 'mis' && (x.status === 'done' || x.status === 'late'); }), gOpen = gb.filter(function(x){ return gDone.indexOf(x) < 0; });
      gDone.sort(function(a, b){ return String(a.doneAt) < String(b.doneAt) ? 1 : -1; });
      body = (sec('DONE BY THEM', gDone, 'given') + sec('STILL OPEN', gOpen, 'given')) || '<div class="tk-empty">You have not given a task yet. Tap “+ Give a task”.</div>';
    }
    else if(T.tab === 'done') body = sec('LAST 7 DAYS', r.done || [], 'done') || '<div class="tk-empty">Nothing done in the last 7 days</div>';
    else if(T.tab === 'team') body = teamHtml();
    p.innerHTML = h + body + '</div>';
    [].forEach.call(p.querySelectorAll('[data-tab]'), function(el){ el.onclick = function(){ T.tab = el.getAttribute('data-tab'); paintPage(); }; });
    $id('tkPOwn').onclick = function(){ giveBox(true, reloadPage); };
    $id('tkPGive').onclick = function(){ giveBox(false, reloadPage); };
    if($id('tkPWho')) $id('tkPWho').onchange = function(){ T.who = this.value; T.page = null; T.team = null; renderPage(); };
    bindRows(p, r, all, reloadPage);
  }
  function teamHtml(){
    if(!T.team){ teamWarm(); return '<div class="tk-empty">Loading team…</div>'; }
    if(!T.team.length) return '<div class="tk-empty">No team members found</div>';
    return '<div style="overflow-x:auto"><table class="tk-tbl"><tr><th>Person</th><th>Checklist today</th><th>Done</th><th>Late</th><th>Open</th><th>Overdue given tasks</th></tr>' +
      T.team.map(function(q){ return '<tr><td><b>' + E(q.name) + '</b> <span style="color:#8a8a90">' + E(q.branch || '') + '</span></td><td>' + q.today + '</td><td>' + q.done + '</td><td' + (q.late ? ' style="color:#DA1017;font-weight:700"' : '') + '>' + q.late + '</td><td>' + q.open + '</td><td' + (q.overdueDel ? ' style="color:#DA1017;font-weight:700"' : '') + '>' + q.overdueDel + '</td></tr>'; }).join('') + '</table></div>';
  }

  /* ---------------- Checklist setup (MIS admin) ---------------- */
  function ckPage(){
    var p = $id('page-cksetup');
    if(!p){ var base = $id('page-tasks'); if(!base || !base.parentNode) return null; p = document.createElement('div'); p.id = 'page-cksetup'; p.className = 'hidden'; base.parentNode.insertBefore(p, base.nextSibling); }
    return p;
  }
  var FREQ = {D:'Daily', W:'Weekly', M:'Monthly', Q:'Quarterly', Y:'Yearly'};
  function whenText(c){
    if(c.freq === 'D') return c.days ? c.days.replace(/,/g, ', ') : 'Every working day';
    if(c.freq === 'W') return 'Every ' + c.days.replace(/,/g, ', ');
    if(c.freq === 'M') return c.days === 'L' ? 'Last working day of month' : 'Every month on ' + c.days;
    if(c.freq === 'Q') return 'Every 3 months on ' + (c.days === 'L' ? 'last working day' : c.days);
    if(c.freq === 'Y') return 'Every year on ' + c.days;
    return '';
  }
  function ckFetch(){ if(T.ckP) return T.ckP;   /* one request at a time (page open + background warm share it) */
    T.ckP = post('master', {}).then(function(r){ T.ckP = null; return r; }, function(e){ T.ckP = null; return {ok:false, error:'Network'}; }); return T.ckP; }
  function ckWarm(){ if(!T.admin || (T.ckAt && Date.now() - T.ckAt < 300000)) return;   /* v486 speed: admin's checklist list fetched in the background */
    ckFetch().then(function(r){ if(r && r.ok && !(T.master || []).some(function(c){ return c._busy; })){ T.master = r.rows; T.ckAt = Date.now(); } }); }
  function renderCk(force){
    var p = ckPage(); if(!p) return; css();
    if(T.master) paintCk({ok:true, rows:T.master}); else p.innerHTML = '<div class="tk-card"><div class="tk-empty">Loading…</div></div>';
    (force ? post('master', {}) : ckFetch()).then(function(r){
      if(!r.ok){ if(!T.master) p.innerHTML = '<div class="tk-card"><div class="tk-empty">' + E(r.error) + '</div></div>'; return; }
      var busy = (T.master || []).filter(function(c){ return c._busy; });   /* rows still saving stay */
      T.master = r.rows.filter(function(c){ return !busy.some(function(b){ return b.ckId && b.ckId === c.ckId; }); }).concat(busy); T.ckAt = Date.now();
      paintCk({ok:true, rows:T.master});
    });
  }
  /* v532 — Checklist setup DESIGN A: search (name / task / role / branch), filter chips, totals, one colour card per person with every task given. No %. */
  function ckCss(){ if($id('ckACss')) return; var s = document.createElement('style'); s.id = 'ckACss'; s.textContent =
    '.ckA{max-width:1400px}.ckA .hd{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.ckA h1{margin:0;font-size:28px}.ckA .sub{color:#6b7280;margin-top:4px;font-size:14px}' +
    '.ckA .nb{background:linear-gradient(135deg,#ef233c,#c1121f);color:#fff;border-radius:14px;padding:12px 18px;font-weight:800;cursor:pointer;box-shadow:0 6px 16px rgba(218,16,23,.28);border:0;font-size:15px}' +
    '.ckA .bar{display:flex;gap:12px;align-items:center;margin-top:16px;flex-wrap:wrap}.ckA .sr{flex:1;min-width:240px;display:flex;align-items:center;gap:10px;border:2px solid #e5e7eb;border-radius:16px;padding:10px 14px;background:#fafafa}.ckA .sr input{border:0;outline:0;background:none;font-size:16px;flex:1;font-family:inherit}' +
    '.ckA .chs{display:flex;gap:8px;flex-wrap:wrap}.ckA .ch{border:1px solid #e5e7eb;border-radius:22px;padding:8px 14px;font-weight:700;font-size:13.5px;background:#fff;color:#4b5563;cursor:pointer}.ckA .ch.on{background:#1f2330;color:#fff;border-color:#1f2330}' +
    '.ckA .stat{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0}.ckA .st{border-radius:18px;padding:14px 16px}.ckA .st b{display:block;font-size:26px}.ckA .st span{font-size:12.5px;font-weight:800;letter-spacing:.3px;opacity:.85}' +
    '.ckA .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}.ckA .pc{border:1px solid #eceef2;border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 4px 14px rgba(20,20,40,.04)}' +
    '.ckA .ph{display:flex;align-items:center;gap:12px;padding:14px 16px}.ckA .av{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;flex:none}' +
    '.ckA .ph .n{font-weight:800;font-size:15.5px}.ckA .ph .r{font-size:12.5px;color:#6b7280}.ckA .cnt{margin-left:auto;background:#1f2330;color:#fff;border-radius:12px;padding:4px 10px;font-weight:800;font-size:12.5px;white-space:nowrap}' +
    '.ckA .tk{padding:11px 16px;border-top:1px solid #f1f2f5;display:flex;gap:10px;align-items:flex-start;cursor:pointer}.ckA .tk:hover{background:#fafbfc}.ckA .ic{width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:16px;flex:none}' +
    '.ckA .tn{font-weight:700;font-size:14px}.ckA .tm{font-size:12px;color:#6b7280;margin-top:3px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ckA .pl{border-radius:8px;padding:2px 8px;font-weight:700;font-size:11.5px}' +
    '.ckA .pD{background:#e8f5ee;color:#15803d}.ckA .pW{background:#e8eefb;color:#1f5fbf}.ckA .pM{background:#efeafd;color:#6b4bd6}.ckA .pP{background:#fff1d6;color:#8a4b00}.ckA .pS{background:#fdecec;color:#c1121f}.ckA .pO{background:#eef0f3;color:#6b7280}' +
    '.ckA .ed{margin-left:auto;color:#9aa0a6;font-size:16px;padding:0 2px}.ckA .more{padding:10px;text-align:center;color:#1f5fbf;font-weight:800;border-top:1px solid #f1f2f5;cursor:pointer}.ckA mark{background:#fde68a;color:inherit;border-radius:3px;padding:0 1px}' +
    '.ckA .rw{display:flex;align-items:center;gap:14px;border:1px solid #eceef2;border-radius:16px;padding:12px 16px;margin-bottom:10px;background:#fff;cursor:pointer;transition:box-shadow .15s}.ckA .rw:hover{box-shadow:0 4px 14px rgba(20,20,40,.07)}' +
    '.ckA .rw.op{border:2px solid #fca5a5;background:#fffafa;border-radius:16px 16px 0 0;margin-bottom:0}.ckA .who{min-width:0}.ckA .who .n{font-weight:800;font-size:15.5px}.ckA .who .r{font-size:12.5px;color:#6b7280}' +
    '.ckA .cc{margin-left:auto;display:flex;gap:8px;align-items:center;flex:none}.ckA .chs2{display:flex;gap:6px}.ckA .arr{color:#9aa0a6;font-size:15px;width:18px;text-align:center}' +
    '.ckA .dt{border:2px solid #fca5a5;border-top:0;border-radius:0 0 16px 16px;margin:0 0 10px;background:#fff}.ckA .dt .tk{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 70px;border-top:1px solid #f3f4f6;cursor:pointer}' +
    '.ckA .ic2{font-size:16px;flex:none}.ckA .dt .tn{flex:1;min-width:0;font-weight:700;font-size:14px}.ckA .bk{display:block;font-weight:500;font-size:12px;color:#6b7280}.ckA .tm2{color:#6b7280;font-size:12.5px;width:100px;flex:none}' +
    '.ckA .edb{border:1px solid #e5e7eb;border-radius:10px;padding:5px 12px;font-weight:800;font-size:12.5px;flex:none;background:#fff}' +
    '.ckA .pl{display:inline-block!important;width:auto!important;max-width:none!important;flex:none!important;white-space:nowrap}' +
    '.ckA span{width:auto!important;max-width:none!important;box-sizing:border-box}.ckA .ch,.ckA .cnt,.ckA .arr,.ckA .edb,.ckA .tm2,.ckA .ic2,.ckA .ed{display:inline-block!important;flex:none!important}' +
    '.ckA .chs2{display:flex!important;flex:none!important}.ckA .dt .tn{display:block!important;flex:1 1 auto!important;min-width:0!important}.ckA .bk{display:block!important}' +
    '@media(max-width:760px){.ckA .chs2{display:none}.ckA .dt .tk{flex-wrap:wrap;padding-left:18px}.ckA .dt .tn{flex-basis:100%}}' +
    '.ckA .none{padding:30px;text-align:center;color:#6b7280}@media(max-width:760px){.ckA .stat{grid-template-columns:repeat(2,1fr)}.ckA .grid{grid-template-columns:1fr}}';
    document.head.appendChild(s); }
  var CKPAL = [['#fde7f1','#b4236a','#fff5fa'],['#e8eefb','#1f5fbf','#f3f7ff'],['#e8f5ee','#15803d','#f1fbf5'],['#fff1ec','#d9480f','#fff8f4'],['#efeafd','#6b4bd6','#f7f4ff'],['#e0f7fa','#0e7490','#f0fcfd']];
  function ckPal(s){ var h = 0; s = String(s || ''); for(var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return CKPAL[h % CKPAL.length]; }
  function ckIcon(t){ t = String(t || '').toLowerCase();
    return /call|phone|feed ?back/.test(t) ? ['📞','#efeafd'] : /mail|email/.test(t) ? ['✉️','#efeafd'] : /whats|message|insta|reply/.test(t) ? ['💬','#e8f5ee'] : /reel|post|video|content|shoot/.test(t) ? ['🎬','#e8eefb'] :
      /collect|cash|amount|payment|bill|money/.test(t) ? ['💰','#fff1d6'] : /sale|lead|follow/.test(t) ? ['📈','#e8f5ee'] : /report|data|update|excel|sheet/.test(t) ? ['📊','#e8eefb'] : /stock|inventory|kit|reagent/.test(t) ? ['📦','#fff1ec'] : /clean|check|audit|qc/.test(t) ? ['✅','#e8f5ee'] : ['📝','#f3f4f6']; }
  function ckFreqPill(c){ var f = c.freq, cls = f === 'D' ? 'pD' : f === 'W' ? 'pW' : 'pM', d = String(c.days || '');
    var tx = f === 'D' ? (!d || /^Mon,Tue,Wed,Thu,Fri,Sat,Sun$/.test(d) ? 'Every day' : /^Mon,Tue,Wed,Thu,Fri,Sat$/.test(d) ? 'Mon–Sat' : d.replace(/,/g, ', ')) : f === 'W' ? 'Weekly · ' + d.replace(/,/g, ', ') :
      f === 'M' ? 'Monthly · ' + (d === 'L' ? 'last day' : d.replace(/(\d+)/g, function(n){ return n + (n % 10 === 1 && n != 11 ? 'st' : n % 10 === 2 && n != 12 ? 'nd' : n % 10 === 3 && n != 13 ? 'rd' : 'th'); })) : f === 'Q' ? 'Every 3 months · ' + (d === 'L' ? 'last day' : d) : f === 'Y' ? 'Yearly · ' + d : whenText(c);
    return '<span class="pl ' + cls + '">' + E(tx) + '</span>'; }
  function ckHi(s, q){ s = E(s); if(!q) return s; var i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? s : s.slice(0, i) + '<mark>' + s.slice(i, i + q.length) + '</mark>' + s.slice(i + q.length); }
  function ckWho(c){ var L = T.staff || [], s = L.filter(function(x){ return String(x.empId) === String(c.doerId || c.doer || ''); })[0] || L.filter(function(x){ return x.name === c.doerName; })[0]; return s || {}; }
  /* v535 — ONE ROW PER PERSON (name + how many tasks); tap a row → its tasks open below it */
  function ckGrid(){
    var rows = T.master || [], q = String(T.ckQ || '').trim(), ql = q.toLowerCase(), f = T.ckF || 'all', open = T.ckOpen || (T.ckOpen = {});
    var by = {}, order = [];
    rows.forEach(function(c){ if(f !== 'all' && !(f === 'D' ? c.freq === 'D' : f === 'W' ? c.freq === 'W' : c.freq === 'M' || c.freq === 'Q' || c.freq === 'Y')) return;
      var w = ckWho(c), key = c.doerName || '—', hay = [c.task, c.doerName, c.backupName, w.role, w.branch].join(' ').toLowerCase();
      if(ql && hay.indexOf(ql) < 0) return;
      if(!by[key]){ by[key] = {name:key, who:w, list:[]}; order.push(key); } by[key].list.push(c); });
    order.sort(function(a, b){ return by[b].list.length - by[a].list.length || a.localeCompare(b); });
    if(!order.length) return '<div class="none">' + (rows.length ? 'Nothing matches “' + E(q) + '”.' : 'No checklist tasks yet. Tap “+ New checklist task”.') + '</div>';
    return order.map(function(k){ var g = by[k], pal = ckPal(k), ini = String(k).trim().split(/\s+/).map(function(x){ return x[0] || ''; }).join('').slice(0, 2).toUpperCase(), n = g.list.length, isOpen = !!open[k] || !!q;
      var cnt = {D:0, W:0, M:0}; g.list.forEach(function(c){ cnt[c.freq === 'D' ? 'D' : c.freq === 'W' ? 'W' : 'M']++; });
      var chips = (cnt.D ? '<span class="pl pD">' + cnt.D + ' daily</span>' : '') + (cnt.W ? '<span class="pl pW">' + cnt.W + ' weekly</span>' : '') + (cnt.M ? '<span class="pl pM">' + cnt.M + ' monthly</span>' : '');
      return '<div class="rw' + (isOpen ? ' op' : '') + '" data-ckrow="' + E(k) + '"><div class="av" style="background:' + pal[0] + ';color:' + pal[1] + '">' + E(ini) + '</div><div class="who"><div class="n">' + ckHi(k, q) + '</div><div class="r">' + ckHi([g.who.role, g.who.branch].filter(Boolean).join(' · ') || 'Checklist doer', q) + '</div></div>' +
        '<div class="cc"><span class="chs2">' + chips + '</span><span class="cnt">' + n + ' task' + (n === 1 ? '' : 's') + '</span><span class="arr">' + (isOpen ? '▲' : '▼') + '</span></div></div>' +
        (isOpen ? '<div class="dt">' + g.list.map(function(c){ var ic = ckIcon(c.task), stp = stepTexts(c.steps).length;
          return '<div class="tk" data-ck="' + E(c.ckId) + '"' + (c.active === 'N' ? ' style="opacity:.5"' : '') + '><span class="ic2">' + ic[0] + '</span><span class="tn">' + ckHi(c.task, q) + (c.active === 'N' ? ' <span class="pl pO">off</span>' : '') + (c._busy ? ' <span class="pl pO">saving…</span>' : '') + (c.backupName ? '<span class="bk">backup ' + ckHi(c.backupName, q) + '</span>' : '') + '</span>' +
            ckFreqPill(c) + '<span class="tm2">' + E(c.time ? 'by ' + c.time : 'by duty end') + '</span>' + (c.proof && c.proof !== 'none' ? '<span class="pl pP">proof: ' + E(c.proof) + '</span>' : '<span class="pl" style="visibility:hidden">proof</span>') + (stp ? '<span class="pl pS">' + stp + ' steps</span>' : '') + '<span class="edb">✎ Edit</span></div>'; }).join('') + '</div>' : '');
    }).join('');
  }
  function ckWire(p){
    [].forEach.call(p.querySelectorAll('[data-ck]'), function(el){ el.onclick = function(ev){ ev.stopPropagation(); ckBox(T.master.filter(function(c){ return c.ckId === el.getAttribute('data-ck'); })[0]); }; });
    [].forEach.call(p.querySelectorAll('[data-ckrow]'), function(el){ el.onclick = function(){ var k = el.getAttribute('data-ckrow'); T.ckOpen[k] = !T.ckOpen[k]; if(T.ckQ && !T.ckOpen[k]) T.ckOpen[k] = false; var g = $id('ckAGrid'); if(g){ g.innerHTML = ckGrid(); ckWire(p); } }; });
  }
  function paintCk(r){
    var p = ckPage(); if(!p) return; ckCss(); if(!staffCached()) staffRefresh(function(){ if(!$id('ckAGrid')) return; var g = $id('ckAGrid'); g.innerHTML = ckGrid(); ckWire(p); });
    var rows = r.rows || [], people = {}, nD = 0, nO = 0; rows.forEach(function(c){ people[c.doerName] = 1; if(c.freq === 'D') nD++; else nO++; });
    var f = T.ckF || 'all', ch = function(v, l){ return '<span class="ch' + (f === v ? ' on' : '') + '" data-ckf="' + v + '">' + l + '</span>'; };
    var keepFocus = document.activeElement && document.activeElement.id === 'ckAQ', pos = keepFocus ? document.activeElement.selectionStart : 0;
    p.innerHTML = '<div class="tk-card ckA"><div class="hd"><div><h1>✅ Checklist setup</h1><div class="sub">Every repeating task given to each person · put on their My Tasks every night at 00:30 · holiday / week off → no task · on leave → backup</div></div><button class="nb" id="tkCkNew">+ New checklist task</button></div>' +
      '<div class="bar"><div class="sr">🔍<input id="ckAQ" placeholder="Search name, task, role or branch" value="' + E(T.ckQ || '') + '" autocomplete="off"></div><div class="chs">' + ch('all', 'All') + ch('D', 'Daily') + ch('W', 'Weekly') + ch('M', 'Monthly') + '</div></div>' +
      '<div class="stat"><div class="st" style="background:#fdecec;color:#c1121f"><b>' + rows.length + '</b><span>CHECKLIST TASKS</span></div><div class="st" style="background:#e8eefb;color:#1f5fbf"><b>' + Object.keys(people).length + '</b><span>PEOPLE</span></div><div class="st" style="background:#e8f5ee;color:#15803d"><b>' + nD + '</b><span>DAILY</span></div><div class="st" style="background:#efeafd;color:#6b4bd6"><b>' + nO + '</b><span>WEEKLY / MONTHLY</span></div></div>' +
      '<div id="ckAGrid">' + ckGrid() + '</div></div>';
    $id('tkCkNew').onclick = function(){ ckBox(null); };
    var qi = $id('ckAQ'); qi.oninput = function(){ T.ckQ = qi.value; var g = $id('ckAGrid'); g.innerHTML = ckGrid(); ckWire(p); };
    if(keepFocus){ qi.focus(); try{ qi.setSelectionRange(pos, pos); }catch(e){} }
    [].forEach.call(p.querySelectorAll('[data-ckf]'), function(el){ el.onclick = function(){ T.ckF = el.getAttribute('data-ckf'); paintCk({ok:true, rows:T.master || []}); }; });
    ckWire(p);
  }
  function ckBox(c){
    staff(function(list){
      if(!list){ say('Loading names…'); staffRefresh(function(){ ckBox(c); }); return; }
      c = c || {freq:'D', days:'Mon,Tue,Wed,Thu,Fri,Sat', active:'Y', proof:'none'};
      var opt = function(sel){ return '<option value="">— pick —</option>' + list.map(function(s){ return '<option value="' + E(s.empId) + '"' + (s.empId === sel ? ' selected' : '') + '>' + E(s.name) + (s.branch ? ' · ' + E(s.branch) : '') + '</option>'; }).join(''); };
      var st = {freq:c.freq || 'D', days:String(c.days || '')};
      var m = modal(c.ckId ? 'Edit checklist task' : 'New checklist task',
        '<label>Task</label><input id="ckT" value="' + E(c.task || '') + '">' +
        '<label>How to do it (optional)</label><input id="ckH" value="' + E(c.how || '') + '">' +
        '<div class="tk-2"><div><label>Doer</label><select id="ckD">' + opt(c.doerId) + '</select></div><div><label>Backup (if doer on leave)</label><select id="ckB">' + opt(c.backupId) + '</select></div></div>' +
        '<label>How often</label><div class="tk-dchips" id="ckF">' + Object.keys(FREQ).map(function(k){ return '<span data-f="' + k + '">' + FREQ[k] + '</span>'; }).join('') + '</div>' +
        '<div id="ckDays"></div>' +
        '<div class="tk-2"><div><label>Due time (optional)</label><input type="time" id="ckTm" value="' + E(c.time || '') + '"></div><div><label>Proof when done</label><select id="ckP"><option value="none">None</option><option value="photo">Photo</option><option value="note">Note</option><option value="number">Number</option></select></div></div>' +
        '<label>Sub-steps (optional) <span style="font-weight:500;color:#888">— the doer ticks each one</span></label><div class="tk-sub"><div id="ckSub"></div>' +
        '<div style="display:flex;gap:8px"><input id="ckStIn" placeholder="Type a step, press Enter…" maxlength="120" style="flex:1"><button class="tk-btn" id="ckStAdd" type="button">+ Add step</button></div>' +
        '<label style="display:flex;gap:8px;align-items:center;font-weight:600;margin:10px 0 2px"><input type="checkbox" id="ckStAll" style="width:auto;min-height:0"' + (c.stepsAll === 'N' || c.stepsAll === false ? '' : ' checked') + '> Done only after <b>all</b> steps are ticked</label></div>' +
        '<div class="tk-2"><div><label>Start date</label><input type="date" id="ckS" value="' + E(c.start || '') + '"></div><div><label>Active</label><select id="ckA"><option value="Y">Yes — running</option><option value="N">No — switched off</option></select></div></div>' +
        (c.ckId ? '' : '<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ckNow" style="width:auto;min-height:0"> Start today (make today\'s task now)</label>') +
        '<div class="tk-note">With a time → late after that time. No time → late after the doer\'s duty end. Not done by night → Not done (counts in KRA &amp; KPI).</div>',
        '<button class="tk-btn" onclick="closeModal()">Cancel</button> <button class="tk-btn tk-red" id="ckSv">Save</button>');
      if(!m) return;
      $id('ckP').value = c.proof || 'none'; $id('ckA').value = c.active === 'N' ? 'N' : 'Y';
      var paintDays = function(){
        [].forEach.call(document.querySelectorAll('#ckF [data-f]'), function(e){ e.classList.toggle('on', e.getAttribute('data-f') === st.freq); });
        var box = $id('ckDays'), f = st.freq;
        if(f === 'D' || f === 'W'){
          var on = st.days ? st.days.split(',') : [];
          box.innerHTML = '<label>' + (f === 'D' ? 'Days (none = every working day)' : 'Day of the week') + '</label><div class="tk-dchips">' + DAYS.map(function(d){ return '<span data-d="' + d + '" class="' + (on.indexOf(d) >= 0 ? 'on' : '') + '">' + d + '</span>'; }).join('') + '</div>';
          [].forEach.call(box.querySelectorAll('[data-d]'), function(e){ e.onclick = function(){
            var d = e.getAttribute('data-d'), cur = st.days ? st.days.split(',') : [];
            if(f === 'W') cur = cur.indexOf(d) >= 0 ? [] : [d]; else cur = cur.indexOf(d) >= 0 ? cur.filter(function(q){ return q !== d; }) : cur.concat([d]);
            st.days = DAYS.filter(function(q){ return cur.indexOf(q) >= 0; }).join(','); paintDays(); }; });
        } else if(f === 'M' || f === 'Q'){
          box.innerHTML = '<label>Day of the month</label><select id="ckMd"><option value="L">Last working day</option>' + Array.apply(null, Array(31)).map(function(_, i){ return '<option value="' + (i + 1) + '">' + (i + 1) + '</option>'; }).join('') + '</select><div class="tk-hint">Holiday or Sunday → next working day (same month).' + (f === 'Q' ? ' Runs in Jan, Apr, Jul, Oct.' : '') + '</div>';
          $id('ckMd').value = /^(L|\d{1,2})$/.test(st.days) ? st.days : '1'; st.days = $id('ckMd').value; $id('ckMd').onchange = function(){ st.days = this.value; };
        } else {
          box.innerHTML = '<label>Date every year (day-month)</label><input id="ckYd" placeholder="31-03" value="' + E(/^\d{1,2}-\d{1,2}$/.test(st.days) ? st.days : '') + '">';
          $id('ckYd').oninput = function(){ st.days = this.value.trim(); };
        }
      };
      /* v492: sub-steps — type + Enter, drag ⋮⋮ to reorder, ✕ to remove (max 15) */
      st.steps = stepTexts(c.steps);
      var readSteps = function(){ st.steps = [].map.call(document.querySelectorAll('#ckSub .tk-st input'), function(i){ return i.value; }); return st.steps; };
      var paintSteps = function(){
        var box = $id('ckSub'); if(!box) return;
        box.innerHTML = st.steps.map(function(t, i){ return '<div class="tk-st" data-i="' + i + '"><span class="h" title="Drag to move">⋮⋮</span><span class="n">' + (i + 1) + '</span><input value="' + E(t) + '" maxlength="120"><button class="rm" type="button" title="Remove" data-rm="' + i + '">✕</button></div>'; }).join('');
        [].forEach.call(box.querySelectorAll('[data-rm]'), function(b){ b.onclick = function(){ readSteps(); st.steps.splice(+b.getAttribute('data-rm'), 1); paintSteps(); }; });
        [].forEach.call(box.querySelectorAll('.tk-st .h'), function(h){
          h.onpointerdown = function(e){   /* follow the mouse / finger over the whole page (not only the handle) */
            e.preventDefault(); var row = h.parentNode; row.classList.add('drag');
            var mv = function(ev){ var el = document.elementFromPoint(ev.clientX, ev.clientY), over = el && el.closest && el.closest('#ckSub .tk-st');
              if(!over || over === row) return; var r2 = over.getBoundingClientRect(); box.insertBefore(row, ev.clientY > r2.top + r2.height / 2 ? over.nextSibling : over); };
            var up = function(){ document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); row.classList.remove('drag'); readSteps(); paintSteps(); };
            document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
          };
        });
        var ad = $id('ckStAdd'); if(ad){ ad.disabled = st.steps.length >= 15; }
      };
      var addStep = function(){ var i = $id('ckStIn'), v = (i.value || '').replace(/\s+/g, ' ').trim(); if(!v) return; readSteps(); if(st.steps.length >= 15) return say('Max 15 steps', true); st.steps.push(v); i.value = ''; paintSteps(); i.focus(); };
      $id('ckStAdd').onclick = addStep;
      $id('ckStIn').onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); addStep(); } };
      paintSteps();
      [].forEach.call(document.querySelectorAll('#ckF [data-f]'), function(e){ e.onclick = function(){ var f = e.getAttribute('data-f'); if(f !== st.freq){ st.freq = f; st.days = f === 'D' ? 'Mon,Tue,Wed,Thu,Fri,Sat' : f === 'W' ? 'Mon' : f === 'Y' ? '' : '1'; } paintDays(); }; });
      paintDays();
      $id('ckSv').onclick = function(){
        var b = this;
        var row = {ckId:c.ckId || '', task:$id('ckT').value.trim(), how:$id('ckH').value.trim(), doerId:$id('ckD').value, backupId:$id('ckB').value, freq:st.freq, days:st.days,
                   time:$id('ckTm').value, proof:$id('ckP').value, start:$id('ckS').value, active:$id('ckA').value,
                   steps:readSteps().concat([$id('ckStIn').value]).map(function(t){ return String(t || '').replace(/\s+/g, ' ').trim(); }).filter(String).slice(0, 15), stepsAll:$id('ckStAll').checked};
        if(!row.task) return say('Write the task', true); if(!row.doerId) return say('Pick the doer', true);
        var nowToo = !!($id('ckNow') && $id('ckNow').checked), keepM = (T.master || []).slice();
        var nm = function(id){ var s = (list || []).filter(function(q){ return q.empId === id; })[0]; return s ? s.name : id; };
        var temp = {}; for(var k in c) temp[k] = c[k]; for(var k2 in row) temp[k2] = row[k2]; temp.doerName = nm(row.doerId); temp.backupName = row.backupId ? nm(row.backupId) : ''; temp._busy = 1; temp.steps = row.steps.length ? JSON.stringify(row.steps) : ''; temp.stepsAll = row.stepsAll ? 'Y' : 'N';
        T.master = row.ckId ? keepM.map(function(q){ return q.ckId === row.ckId ? temp : q; }) : keepM.concat([temp]);
        closeM(); paintCk({ok:true, rows:T.master}); say('Saving…');   /* v486: popup closes at once, saved in the background */
        post('save', {row:row, today:nowToo}).then(function(res){
          if(!res || !res.ok){ T.master = keepM; paintCk({ok:true, rows:T.master}); say('Not saved — ' + ((res && res.error) || 'try again'), true); var c2 = {}; for(var k3 in c) c2[k3] = c[k3]; for(var k4 in row) c2[k4] = row[k4]; return ckBox(c2); }
          say('✓ Saved' + (res.madeToday ? ' — today\'s task made' : ' — starts ' + (row.start && row.start > today() ? dm(row.start) : 'tomorrow'))); temp._busy = 0; if(res.ckId) temp.ckId = res.ckId; T.ckAt = 0; renderCk(true);
        });
      };
    });
  }

  /* ---------------- sidebar: Task system + hide old Recurring ---------------- */
  function side(){
    try{
      var sb = $id('sidebar'); if(!sb) return;
      var rec = sb.querySelector('.nav-item[data-page="recurring"]');
      if(rec && T.recurPaused){ rec.classList.add('hidden'); rec.style.display = 'none'; }
      var n = $id('navCkSetup');
      if(T.admin && !n){
        var after = sb.querySelector('.nav-item[data-page="taskmon"]') || sb.querySelector('.nav-item[data-page="tasks"]'); if(!after) return;
        var g = document.createElement('div'); g.className = 'nav-group tk-grp-nav'; g.id = 'navTkGroup'; g.textContent = 'Task system';
        n = document.createElement('div'); n.className = 'nav-item'; n.id = 'navCkSetup'; n.setAttribute('data-page', 'cksetup'); n.innerHTML = '<span class="ic">⚙</span> Checklist setup';
        n.addEventListener('click', function(){ if(window.go) window.go('cksetup'); var s2 = $id('sidebar'); if(s2) s2.classList.remove('open'); });
        after.parentNode.insertBefore(n, after.nextSibling); after.parentNode.insertBefore(g, n);
      }
      if(!T.admin && n){ n.remove(); var g2 = $id('navTkGroup'); if(g2) g2.remove(); }
    }catch(e){}
  }
  setInterval(side, 2000);

  /* ---------------- routing ---------------- */
  if(typeof window.renderMyTasks === 'function' && !window.renderMyTasks.__tk){ oldRender = window.renderMyTasks; }
  window.renderMyTasks = function(){ var lv = $id('lv2Tasks'); if(lv) lv.style.display = ''; renderPage(); };
  window.renderMyTasks.__tk = 1;
  if(typeof window.go === 'function' && !window.go.__tk){
    var g0 = window.go;
    window.go = function(page){
      var ck = ckPage();
      if(page === 'cksetup'){
        if(!T.admin){ page = 'tasks'; }
        else {
          [].forEach.call(document.querySelectorAll('[id^="page-"]'), function(el){ el.classList.add('hidden'); });
          if(ck) ck.classList.remove('hidden');
          var lv = $id('lv2Tasks'); if(lv) lv.style.display = 'none';
          [].forEach.call(document.querySelectorAll('.nav-item'), function(n){ n.classList.toggle('active', n.getAttribute('data-page') === 'cksetup'); });
          try{ window.currentPage = 'cksetup'; }catch(e){}
          renderCk(); window.scrollTo(0, 0); return;
        }
      }
      if(ck) ck.classList.add('hidden');
      return g0.apply(this, [page].concat([].slice.call(arguments, 1)));
    };
    window.go.__tk = 1;
  }
  window.__tkState = T;   /* for checks */
})();




