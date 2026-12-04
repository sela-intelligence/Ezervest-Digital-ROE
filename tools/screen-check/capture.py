"""Take a screenshot of EVERY portal screen for every role.
   usage: python3 capture.py <project_folder> <output_folder>"""
import sys, os, json
from playwright.sync_api import sync_playwright
from common import ROLES, new_page, open_portal

root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
index = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for role in ROLES:
        pg, errs = new_page(b, role)
        open_portal(pg, root)
        groups = pg.evaluate("roleWorkspaceGroups().map(g=>({label:g.label,items:g.items}))")
        tabs, seen = [], set()
        if role == 'member':
            tabs = [['home', 'Overview'], ['ovMoney', 'Overview: money'], ['ovProgress', 'Overview: progress'], ['ovServices', 'Overview: services']]
            seen = {'home'}
        tabs.append(['menu', 'Menu'])
        for g in groups:
            for it in g['items']:
                if it[0] not in seen:
                    seen.add(it[0]); tabs.append([it[0], it[1]])
        index[role] = []
        for t, label in tabs:
            errs.clear()
            pg.evaluate("tab='%s';render();window.scrollTo(0,0)" % t)
            pg.clock.run_for(400); pg.wait_for_timeout(100)
            pg.screenshot(path='%s/%s__%s_top.png' % (out, role, t))
            pg.screenshot(path='%s/%s__%s.png' % (out, role, t), full_page=True)
            index[role].append({'tab': t, 'label': label, 'errors': list(errs)})
        pg.close()
    b.close()
json.dump(index, open(out + '/index.json', 'w'), indent=1)
bad = sum(1 for v in index.values() for x in v if x['errors'])
print('captured', sum(len(v) for v in index.values()), 'screens; screens with JavaScript errors:', bad)
sys.exit(1 if bad else 0)
