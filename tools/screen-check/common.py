"""Shared helpers for the screen-check tools (needs: python3 + playwright + chromium)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
STUB = open(os.path.join(HERE, 'firebase-stub.js')).read()
ROLES = ['member', 'admin', 'cfo', 'secretary', 'auditor', 'cio']

def new_page(browser, role):
    """Phone-sized page, frozen clock, fake Firebase signed in as `role`."""
    pg = browser.new_page(viewport={'width': 360, 'height': 780}, device_scale_factor=1.5,
                          is_mobile=True, has_touch=True, timezone_id='Africa/Kampala',
                          locale='en-US', reduced_motion='reduce')
    pg.clock.install(time='2026-12-03T12:00:00+03:00')
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/gstatic.com/**', lambda r: r.fulfill(body='', content_type='application/javascript'))
    pg.route('**/jsdelivr.net/**', lambda r: r.fulfill(body='', content_type='application/javascript'))
    pg.add_init_script("window.__ROLE='%s';" % role + STUB)
    return pg, errs

def open_portal(pg, root):
    pg.goto('file://' + os.path.abspath(root) + '/portal.html', wait_until='load')
    pg.clock.run_for(3000)
    pg.wait_for_timeout(300)
