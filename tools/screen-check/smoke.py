"""Click through the real menu / bottom bar / back button for every role and report what happens.
   usage: python3 smoke.py <project_folder>   (prints one line per action; compare two runs with diff)"""
import sys
from playwright.sync_api import sync_playwright
from common import ROLES, new_page, open_portal

root = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch()
    for role in ROLES:
        pg, errs = new_page(b, role)
        open_portal(pg, root)
        def snap(what):
            pg.clock.run_for(300); pg.wait_for_timeout(80)
            head = pg.evaluate("(document.querySelector('#app h1, #app h2')||{}).textContent||''")
            print(role, '|', what, '| tab =', pg.evaluate('tab'), '| heading =', head.strip()[:50], '| hash =', pg.evaluate('location.hash'), '| errors =', len(errs))
        snap('start')
        pg.click('.menu-toggle'); snap('open hamburger menu')
        n = pg.locator('.menu-page-item').count()
        for i in range(n):
            if pg.evaluate('tab') != 'menu':
                pg.click('.menu-toggle'); pg.clock.run_for(200)
            label = pg.locator('.menu-page-item b').nth(i).text_content()
            pg.locator('.menu-page-item').nth(i).click(); snap('menu item %d "%s"' % (i + 1, label))
        pg.evaluate("tab='voice';render()"); snap('Voice page (opened directly)')
        if role == 'member':
            pg.evaluate("vcSet('suggest')"); pg.fill('#sg', 'draft')
            pg.evaluate("document.querySelector('.vc-chips button:nth-child(2)').click()")
            snap('Voice: typed draft kept after filter tap = %s' % (pg.evaluate("document.getElementById('sg').value") == 'draft'))
        pg.evaluate("tab='ppl';render()"); snap('Member directory (opened directly)')
        pg.evaluate("tab='com';render()"); snap('Community hub (opened directly)')
        pg.evaluate("tab='home';render()")
        for i in range(pg.locator('.bottom-nav-item').count()):
            label = pg.locator('.bottom-nav-item').nth(i).text_content().strip()
            pg.locator('.bottom-nav-item').nth(i).click(); snap('bottom bar "%s"' % label)
        pg.go_back(); snap('browser back')
        pg.close()
    b.close()
