# How to edit the Ezervest portal safely

The portal used to be ONE file (`portal.html`, ~2,600 lines, ~490 KB). It is now split into small files.
Nothing about how the app works was changed: every screen was compared pixel-by-pixel and every menu/bottom-bar/back-button click
was compared before and after the split (identical).

## Where things live

| I want to change...                              | Open this file                                  |
|--------------------------------------------------|-------------------------------------------------|
| A member screen (overview, my money, voting...)  | `js/member.js`                                  |
| An Administrator screen                          | `js/admin.js`                                   |
| A CFO screen (cash, budget, dividends, ...)      | `js/cfo.js`                                     |
| A Secretary screen (schedule, agenda, attendance)| `js/secretary.js`                               |
| An Auditor screen                                | `js/auditor.js`                                 |
| A CIO / investment screen                        | `js/cio.js`                                     |
| Something used by several roles (reviews, minutes, messages, audit questions) | `js/shared.js`  |
| Colours, spacing, fonts, card looks              | `css/portal.css` (search for `SECTION`)         |
| Brand colours and logo (also used by index.html) | `brand.css`                                     |
| The login screen, menu, bottom bar, page routing | `js/core.js`  **(danger zone, see below)**      |
| Firebase settings, shared variables, start-up    | `js/state.js` **(danger zone, see below)**      |
| Browser back-button handling                     | `js/history.js`                                 |

`portal.html` itself is now only a tiny page shell that loads these files in a fixed order. Do not reorder the `<script>` lines.

To find the function that draws a screen, open `SCREEN_TO_CODE_MAP.md` (screen name -> function -> file).

## Danger zones (affect EVERY role at once)
* `js/core.js` - `render()`, `goTab()`, `roleWorkspaceGroups()`, `bottomNav()`. Change only if you mean to change all workspaces.
* `js/state.js` - statements run in order when the page loads. Do not reorder or delete them.
* `css/portal.css` - later sections override earlier ones. To restyle one screen, add rules in a NEW section at the END and
  make the selector specific to that screen. Never delete old sections just because they look unused.
* `firestore.rules`, `storage.rules` - security rules. Never edit without running `npm test`.

## The safe workflow (5 steps, every time)
1. **Save a restore point:** `git add -A && git commit -m "before: <what I am about to change>"`
2. **Remember how everything looks now:** `./tools/screen-check/check.sh baseline`
3. **Make ONE small change** in the one file from the table above.
4. **Check:** `./tools/screen-check/check.sh`
   * It re-photographs all ~70 screens for all 6 roles and clicks through every menu item.
   * Screens you meant to change are listed as CHANGED. **If any other screen is listed, your change leaked: fix or undo it.**
   * Any JavaScript error is reported and stops the check.
5. **Commit when happy:** `git commit -am "<what changed>"`.  Undo a bad change any time with `git checkout -- <file>` (before commit) or `git revert <commit>` (after).

Need: Python 3 with Playwright and Chromium (`pip install playwright && playwright install chromium`). The check uses a pretend
Firebase, so it never touches your real members or money.

## Releasing
1. `./tools/bump-version.sh`  (so phones do not keep using old cached CSS/JS)
2. Preview first (a private temporary link, valid 7 days, does not change the live site):
   `firebase hosting:channel:deploy preview --expires 7d`
   Open the link on your phone and log in with a test account.
3. Only then follow `DEPLOYMENT_GUIDE.md` (rules first, then `firebase deploy --only hosting`).
   If anything is wrong after going live: `firebase hosting:rollback` (or re-deploy the previous git commit).

## Rules for anyone (or any AI) editing this app
* One screen per change. Show before/after screenshots.
* Never rewrite or "clean up" a whole file. Edit the specific function only.
* Do not rename functions, element ids or tab ids (`onclick="..."` strings elsewhere call them by name).
* Do not touch `js/core.js`, `js/state.js`, `portal.html` script order, or `firebase.json` unless that is the task.
* Run `./tools/screen-check/check.sh` and read its result before saying "done".
