/* ============================================================================================
 *  Nakoda MIS — 🧾 ACCOUNTS in the Dashboard app bar                                acclink.js   v504
 *  Nakoda Accounts is a separate Apps Script app (its own sheet). This adds its icon to the home app bar
 *  (next to Payroll), like Nakoda CRM / Marketing / Sales / Phlebo:
 *    - shown only to people who can use Accounts (Accountant, MIS, editors, bill approvers) — Accounts decides;
 *    - red number = bills waiting for MY approval;
 *    - tap = opens INSTANTLY, already signed in (link kept on this phone, #t=MIS token, #e=EmpID).
 *  Backend: 54_AccBridge.gs op 'me' (router 'acc' already exists) → Nakoda Accounts doPost 'misMe'.
 *  Self-contained; loads after homebar.js. Changes nothing else.
 * ============================================================================================ */
(function(){
  var CFG = window.NAKODA_CONFIG || {}, KEY = 'nk_acc', AT = 0, BUSY = false;
  function tok(){ try{ return localStorage.getItem('nk_tok') || ''; }catch(e){ return ''; } }
  function me(){ return (window.S && S.user) || null; }
  function empId(){ var u = me(); return u ? String(u.EmpID || u.empId || '') : ''; }
  function info(){ try{ var x = JSON.parse(localStorage.getItem(KEY) || 'null'); return x && x.emp === empId() ? x : null; }catch(e){ return null; } }
  function save(x){ try{ localStorage.setItem(KEY, JSON.stringify(x)); }catch(e){} }
  function link(u){ return u + '#t=' + encodeURIComponent(tok()) + '&e=' + encodeURIComponent(empId()); }

  function ask(){
    if(BUSY || !me() || !tok() || !CFG.API_URL) return Promise.resolve(info());
    BUSY = true; AT = Date.now();
    return fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action:'acc', op:'me', token:tok()}), redirect:'follow'})
      .then(function(r){ return r.json(); })
      .then(function(r){ BUSY = false; if(r && r.ok){ var x = {emp:empId(), allowed:!!r.allowed, waiting:Number(r.waiting || 0), url:String(r.url || ''), at:Date.now()}; save(x); paint(); return x; } return info(); },
            function(){ BUSY = false; return info(); });
  }

  function open(){
    var x = info();
    if(x && x.url){ window.open(link(x.url), '_blank'); setTimeout(ask, 4000); return; }   /* instant: link already on this phone */
    var w = window.open('', '_blank');                                                     /* first time only: opened inside the tap so it is not blocked */
    ask().then(function(y){
      if(y && y.url && y.allowed){ if(w) w.location.href = link(y.url); else location.href = link(y.url); }
      else { if(w) w.close(); alert(y && y.url ? 'Nakoda Accounts is only for the Accountant, MIS and bill approvers.' : 'Could not reach Nakoda Accounts. Check the internet and try again.'); }
    });
  }
  window.openNakodaAccounts = open;

  function paint(){
    var box = document.querySelector('#page-dashboard .hb-apps'); if(!box) return;
    var x = info(), el = box.querySelector('.hb-a[data-app="acc"]');
    if(!x || !x.allowed){ if(el) el.style.display = 'none'; return; }
    if(!el){
      el = document.createElement('div'); el.className = 'hb-a'; el.setAttribute('data-app', 'acc'); el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = 'Open Nakoda Accounts';
      /* .b stays empty (homebar.js clears it every 1.5 s) — our own number is .ab */
      el.innerHTML = '<div class="i" style="background:#0f7b6c">🧾<span class="b" style="display:none"></span><span class="ab" style="display:none;position:absolute;top:-6px;right:-7px;background:#DA1017;color:#fff;border:2px solid #fff;border-radius:10px;font-size:10px;font-weight:900;padding:0 5px;box-shadow:0 1px 4px rgba(0,0,0,.2)"></span></div><div class="t">Accounts</div>';
      var up = function(){ el.classList.add('up'); }, down = function(){ setTimeout(function(){ el.classList.remove('up'); }, 160); };
      el.addEventListener('touchstart', up, {passive:true}); el.addEventListener('touchend', down); el.addEventListener('touchcancel', down);
      el.addEventListener('click', function(){ el.classList.add('up'); setTimeout(function(){ el.classList.remove('up'); }, 220); open(); });
      el.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') open(); });
      var pay = box.querySelector('.hb-a[data-app="pay"]');
      if(pay && pay.nextSibling) box.insertBefore(el, pay.nextSibling); else box.appendChild(el);
    }
    el.style.display = '';
    var b = el.querySelector('.ab'), n = x.waiting || 0, t = n > 99 ? '99+' : String(n);
    if(b.textContent !== t) b.textContent = t; b.style.display = n ? '' : 'none';
  }

  /* ask once after sign-in, then every 5 min and when the MIS comes back on screen; paint every 1.5 s like homebar.js */
  setInterval(function(){ if(!me()) return; paint(); if(Date.now() - AT > 300000) ask(); }, 1500);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && me() && Date.now() - AT > 30000) ask(); });
})();
