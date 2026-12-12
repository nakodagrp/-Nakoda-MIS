#!/usr/bin/env python3
"""
============================================================================================
 NAKODA MIS — bundle builder
============================================================================================

 READ THIS BEFORE YOU EDIT ANY .js FILE.

 index.html no longer loads the individual modules. It loads ONE generated file,
 nakoda.bundle.js, which is every module joined together in the order they used to load in.

 So editing tasks.js and uploading it changes NOTHING on the live site. You must rebuild the
 bundle afterwards. That is what this script does.

 WHY IT IS LIKE THIS. Publishing an update used to mean dragging up to thirty files onto
 GitHub and counting them on screen, and the file that got forgotten was the file nobody saw
 (the project's own read-me used to warn "hrmodules.js keeps getting left behind"). One file
 cannot be half-uploaded.

--------------------------------------------------------------------------------------------
 HOW TO USE

   1. Edit whichever module you need — tasks.js, accounts.js, patients.js, etc.
   2. From this folder, run:

          python build-bundle.py

   3. It rewrites nakoda.bundle.js and bumps the service-worker cache version in sw.js
      (that bump is what makes browsers fetch the new build instead of the cached one).
   4. Copy index.html, nakoda.bundle.js and sw.js into GITHUB-FOLDER, then upload
      GITHUB-FOLDER to GitHub.

   Run with --check to verify without writing anything:

          python build-bundle.py --check

--------------------------------------------------------------------------------------------
 RULES

   * ORDER MATTERS and is fixed in MODULES below. api.js must come before app.js; patients.js
     must come after ops.js and membership.js because it calls into their modals. If you add a
     new module, put it in the right place in that list — not at the end by default.
   * config.js is NEVER bundled. It holds this installation's live /exec URL and must not be
     overwritten by an update.
   * Do not edit nakoda.bundle.js by hand. It is generated, and your change will be lost the
     next time anyone runs this.
============================================================================================
"""

import sys, os, re, datetime

# The load order. This is the order index.html used before bundling — do not shuffle it.
MODULES = [
    'api.js',            # data layer + offline outbox — must be first
    'punchq.js',         # offline attendance punch queue
    'app.js',            # shell, routing, dashboard — defines $, esc, toast, openModal…
    'branches.js',
    'watemplates.js',
    'membership.js',     # must precede patients.js (openIssueCardModal)
    'bulksend.js',
    # 'messaging.js'  — v469: removed (screen gone; file kept in _removed-v469)
    'cardadmin.js',
    'tasks.js',
    'calendar.js',
    'attendance.js',
    'hrmodules.js',
    # 'leave.js'  — v469: removed (screen gone; file kept in _removed-v469)
    # 'accounts.js',   # v480: Accounts removed from the MIS
    'training.js',
    'assets.js',
    # 'inventory.js'  — v495: replaced by inv2.js (new Inventory)
    # 'stockauto.js'  — v495: replaced by inv2.js
    # 'purchase.js'  — v495: replaced by inv2.js
    'inv2.js',          # v495: NEW Inventory — reagents in tests, order & send, tests-done upload, audit (backend 55_Inv2.gs)
    # 'payreq.js'  — v469: removed (screen gone; file kept in _removed-v469)
    'combo.js',
    'recurring.js',      # v470: back (user keeps Recurring Tasks)
    # 'finance.js',   # v480: Accounts removed from the MIS
    # 'statementtable.js',   # v480: Accounts removed from the MIS
    # 'bankpreview.js',   # v480: Accounts removed from the MIS
    'ops.js',            # must precede patients.js (openCollectSample)
    # 'patients.js'  — v469: removed (screen gone; file kept in _removed-v469)
    # 'quicklog.js'  — v469: removed (screen gone; file kept in _removed-v469)
    'extras.js',
    'crmlink.js', 'mktlink.js', 'pclink.js', 'saleslink.js', 'fuhub.js', 'dashhub.js', 'navtrim.js', 'leave2.js', 'payslip.js', 'kra.js', 'kraw.js', 'homebar.js', 'tasks2.js', 'accappr.js', 'acclink.js', 'pcpay.js',   # v484: Task system — Checklist + Delegation, new My Tasks (tasks2.js; backend 53_Tasks.gs)
             # v481: KRA & KPI tab + home app bar   # v449 PathConnect CRM button · v458/v460 Dashboard (dashhub.js)
           # v435 Open CRM button (Nakoda CRM app in /crm/) - must be LAST
    'push.js',
    'cntlink.js',        # v516: Nakoda Content icon + approvals (after push.js, as live)           # v507: phone notifications — must be LAST
]

OUT = 'nakoda.bundle.js'
SW  = 'sw.js'

# v447 — NEVER SHIP A BUNDLE THAT HAS LOST A FIX.
# On 25 Oct a bundle built from OLD copies of the modules (another folder) went live and silently removed the
# v444 iPhone "Check in does nothing" fix. Every fix that must never disappear is listed here with a piece of
# text that only exists when that fix is in the code. If any is missing the build STOPS and nothing is written.
# When you add an important fix, add a line here.
REQUIRED_FIXES = [
    ("ATT._pqPaintTs",                 "v444 iPhone Check in fix (paint loop) — attendance.js"),
    ("box._attHtml",                    "v447 iPhone tap safety net — attendance.js"),
    ("needSelfie(){ return false; }",   "v438 no selfie — attendance.js"),
    ("_noPhotos",                       "v439/v440 no photo boxes + punch location — attendance.js"),
    ("dragSelect(table)",               "v442 drag-to-tick Membership Cards — bulksend.js"),
    ("cotList",                         "v443 Doctor COT — api.js / accounts.js / app.js"),
    ("Nakoda Marketing",                "v445 Nakoda Marketing button — mktlink.js"),
    ("openPathConnect",                "v449 PathConnect CRM button + Dashboard card — pclink.js"),
    ("attDashCard",                     "v448 Attendance card + Check in / out on the Dashboard — attendance.js"),
    ("send ANY number of cards",        "v450 Membership Cards any number (cardbatch, in pclink.js)"),
    ("misTok()",                        "v451 Open CRM signs in by itself — crmlink.js"),
    ("renderFollowupHub",              "v453 Follow-ups page = all apps (CRM + PathConnect + Marketing) — fuhub.js"),
    ("LEAD_MIN = 5",                   "v454 Follow-ups doer-first, shows 5 min before — fuhub.js"),
    (".fu-filters{display:flex",       "v455 Follow-ups filter row CSS — fuhub.js"),
    ("S.user.Role)||'').trim()==='CRM Head'", "v456 WhatsApp Templates menu for CRM Head — app.js"),
    ("function attViewOnly()",          "v457 view-only attendance of all staff (Sihir Mehta) — attendance.js"),
    ("before shift end = half day",     "v452 early-out rule note — attendance.js"),
    ("__dhLoad",                       "v458 Dashboard: My tasks / KRA & KPI / card sending — dashhub.js"),
    ("getElementById('dhKpi')||crm",   "v458 Attendance card between My tasks and KRA & KPI — attendance.js"),
    ("function takeBiz(",              "v460 By branch business table under card sending — dashhub.js"),
    ("openNakodaSales",                "v462 Nakoda Sales button + Dashboard card — saleslink.js"),
    ("ATT._srvOk",                      "v461 Dashboard attendance card waits for the server before Check in — attendance.js"),
    ("saveLater(",                     "v463 Follow-ups Call later + By person — fuhub.js"),
    ("function curF()",                "v464 Follow-ups separate chips + full FMS flows — fuhub.js"),
    ("REAL numbers from each app",     "v465 FMS real numbers at every step — fuhub.js"),
    ("function deepHash(",             "v467 Dashboard Open = the app at that lead — dashhub.js"),
    ("MIS_OFF_PAGES",                  "v468 menu trim (Calendar, Patient CRM, … removed) — navtrim.js"),
    ("__lv2Load",                      "v471 new Leave system — leave2.js"),
    ("__pslLoad",                      "v473 Payslip tab + Nakoda Payroll button — payslip.js"),
    ("window.__fuFocus",               "v466 Dashboard Open = only that lead on Follow-ups — dashhub.js + fuhub.js"),
    ("window.__tkPaintDash",           "v484 Task system: My Tasks + Dashboard list + Checklist setup — tasks2.js"),
    ("window.__tkAll",                 "v484 Dashboard My tasks reads the Task system — dashhub.js"),
    ("window.__accOpen",               "v489 Nakoda Accounts bill approval inside the MIS — accappr.js"),
    ("x.app === 'acc' && window.__accOpen", "v489 My tasks 📄 Review opens the approval sheet — tasks2.js"),
    ("window.__accQuick",              "v490 Approve / Reject (with note) in the My tasks row — accappr.js"),
    ("data-act=\"acc-no\"",            "v490 Reject button in the row — tasks2.js"),
    ("acx-pg2",                        "v490 PDF patient list drawn page by page — accappr.js"),
    ("window.NAKODA_CONFIG && window.NAKODA_CONFIG.API_URL", "v491 Accounts approval calls the MIS server link — accappr.js"),
    ("window.__tkStampTick",           "v487 Tasks live updates (15 s check) — tasks2.js"),
    ("function scrub(r)",              "v488 a finished task never comes back as open — tasks2.js"),
    ("function stepsBox(",             "v492 checklist sub-steps — tasks2.js"),
    ("window.renderKraWeights",        "v498 KRA weights tab (MIS only) — kraw.js"),
    ("function sugHtml(q)",            "v503 KRA counted-from search + wanted numbers — kraw.js"),
    ("function banners(pr)",           "v502 KRA weights banners + app status — kraw.js"),
    ("function rowSub(x)",             "v501 KRA weights parts list + edit panel — kraw.js"),
    ("window.openNakodaAccounts",      "v504 Accounts icon in the app bar — acclink.js"),
    ("rita(ben)?",                     "v505 Ritaben Gandhi views attendance — attendance.js"),
    ("function applyNew()",            "v506 KRA new structure button + late value + attendance rule — kraw.js"),
    ("window.__kraAllT",               "v506 KRA person page: all work with counts-in + credit — kra.js"),
    ("window.__pushTurnOn",            "v507 phone notifications — push.js"),
    ("function staffAll()",             "v509 KRA person search from the Employees list — kraw.js"),
    ("window.__pcpayPaint",            "v510 PathConnect payment approvals — pcpay.js"),
    ("v511 — per WEEK",                "v511 KRA target per week — kraw.js"),
    ("window.__kraPays",               "v512 person page PathConnect weeks + payments — kra.js"),
    ("data-act=\"askApps\"",           "v513 KRA weights: Ask the apps again — kraw.js"),
    ("id=\"krQ\"",                     "v514 KRA & KPI name search — kra.js"),
    ("window.__cntOpen",               "v516 Nakoda Content in the MIS — cntlink.js"),
    ("kr-click",                       "v520 KRA click a box = details below — kra.js"),
    ("window.__kraRange",              "v518 KRA date box + tap-a-box details + week calendar — kra.js"),
    ("function tmode(x)",              "v512 target from the app / one number — kraw.js"),
    ("function createOwn()",           "v508 KRA by person name (own KRA + people in a KRA) — kraw.js"),
    ("window.__kraPickMonth",          "v499 KRA person page (month, activity, tasks) — kra.js"),
    ("window.__kraReset",               "v498 KRA & KPI grades + role KRA parts — kra.js"),
]
GITHUB_DIR = 'GITHUB-FOLDER'


def build_num(text, pattern):
    m = re.search(pattern, text or '')
    return int(m.group(1)) if m else 0


def fail(msg):
    print('\n  ERROR: ' + msg + '\n')
    sys.exit(1)


def main():
    check_only = '--check' in sys.argv
    here = os.path.dirname(os.path.abspath(__file__))
    os.chdir(here)

    missing = [m for m in MODULES if not os.path.exists(m)]
    if missing:
        fail('these modules are listed in MODULES but not in this folder:\n         ' +
             ', '.join(missing))

    stray = [f for f in sorted(os.listdir('.'))
             if f.endswith('.js') and f not in MODULES
             and f not in (OUT, SW, 'config.js')]
    if stray:
        print('  NOTE: these .js files are in the folder but NOT in the bundle:')
        for f in stray:
            print('        ' + f + '   (add it to MODULES if it should ship)')
        print()

    # ---- build ----
    header = (
        '/* ============================================================================================\n'
        ' *  NAKODA MIS - bundled application script\n'
        ' *\n'
        ' *  %d source files, joined in exactly the order index.html used to load them.\n'
        ' *  Generated by build-bundle.py on %s. DO NOT EDIT THIS FILE - edit the\n'
        ' *  individual modules and run the script again, or your change will be overwritten.\n'
        ' *\n'
        ' *  config.js is deliberately NOT included: it holds the live /exec URL.\n'
        ' * ============================================================================================ */\n'
        % (len(MODULES), datetime.date.today().isoformat())
    )

    parts = [header]
    for m in MODULES:
        with open(m, encoding='utf-8') as fh:
            src = fh.read()
        parts.append('\n\n/* ==== %s %s */\n' % (m, '=' * max(0, 68 - len(m))))
        parts.append(src)
        if not src.endswith('\n'):
            parts.append('\n')
    bundle = ''.join(parts)

    # ---- v447 safety checks: no lost fixes, no going backwards ----
    lost = [why for (marker, why) in REQUIRED_FIXES if marker not in bundle]
    if lost:
        fail('this build has LOST these fixes (the module files are older copies?):\n         - ' +
             '\n         - '.join(lost) +
             '\n       Nothing was written. Build only from the ROOT folder\'s current module files.')
    new_app = build_num(bundle, r"var APP_BUILD='v(\d+)'")
    # v452: bundles other sessions left in 'Claude outputs/*/upload-to-GitHub' count too (v450/v451 were only there)
    import glob
    for other in glob.glob(os.path.join('Claude outputs', '*', 'upload-to-GitHub', OUT)):
        try:
            with open(other, encoding='utf-8') as fh:
                ov = build_num(fh.read(), r"var APP_BUILD='v(\d+)'")
        except Exception:
            ov = 0
        if ov and new_app and new_app <= ov:
            fail('a NEWER or equal build v%d already exists in %s.\n'
                 '       Its changes may not be in these module files. Merge them first, then bump APP_BUILD above v%d.'
                 % (ov, other, ov))
    live_path = os.path.join(GITHUB_DIR, OUT)
    if os.path.exists(live_path):
        with open(live_path, encoding='utf-8') as fh:
            live_app = build_num(fh.read(), r"var APP_BUILD='v(\d+)'")
        if live_app and new_app and new_app < live_app:
            fail('APP_BUILD in app.js is v%d but %s already has v%d.\n'
                 '       This would go BACKWARDS. Bump APP_BUILD in app.js above v%d first.'
                 % (new_app, live_path, live_app, live_app))
    print('  safety check: all %d required fixes present, APP_BUILD v%d' % (len(REQUIRED_FIXES), new_app))

    # ---- bump the cache version so browsers actually fetch the new build ----
    new_ver = None
    if os.path.exists(SW):
        with open(SW, encoding='utf-8') as fh:
            sw = fh.read()
        m = re.search(r"nakoda-mis-v(\d+)", sw)
        if m:
            new_ver = int(m.group(1)) + 1
            sw_new = re.sub(r"nakoda-mis-v\d+", 'nakoda-mis-v%d' % new_ver, sw, count=1)
        else:
            print('  WARNING: no cache version found in sw.js — browsers may keep the old build.')
            sw_new = sw
    else:
        print('  WARNING: sw.js not found — cache version not bumped.')
        sw_new = None

    if check_only:
        print('  CHECK ONLY — nothing written.')
        print('  would bundle : %d modules, %s KB, %s lines'
              % (len(MODULES), round(len(bundle.encode()) / 1024), format(bundle.count('\n'), ',')))
        if new_ver:
            print('  would bump   : cache version -> nakoda-mis-v%d' % new_ver)
        return

    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(bundle)
    if sw_new is not None:
        with open(SW, 'w', encoding='utf-8') as fh:
            fh.write(sw_new)

    print('  built %s   %s KB, %s lines, %d modules'
          % (OUT, round(len(bundle.encode()) / 1024), format(bundle.count('\n'), ','), len(MODULES)))
    if new_ver:
        print('  cache version -> nakoda-mis-v%d' % new_ver)
    print()
    print('  NEXT: copy index.html, nakoda.bundle.js and sw.js into GITHUB-FOLDER,')
    print('        then upload GITHUB-FOLDER to GitHub and hard-refresh (Ctrl+Shift+R).')


if __name__ == '__main__':
    main()
