# CIO workspace refinement and Business Proposals — 6 December 2026

## CIO workspace (investment work only)
- Polls: the Investment Officer can set up **investment polls only** (For / Against / Abstain, majority or two-thirds, optional link to a pipeline opportunity). Constitutional-amendment and leadership-election options are removed for this role in the screen and in `firestore.rules`.
- Menu entry renamed "Investment polls". The poll list shown to the CIO contains investment polls only.
- Meeting-minutes dashboard removed from the CIO workspace (menu and dashboard tile).
- Governance documents dashboard removed from the CIO dashboard. It stays under Services.
- Member proposals page (`inv` route for the CIO) is now the inbox for business proposals; the earlier investment-proposal voting list sits below it.

## Business Proposal (member, Community)
- New "Business Proposal" tile beside "Today" on the Community home.
- Four short steps based on a simplified Business Model Canvas: Your idea; Customers & value; How it works; Funding. A review screen precedes submission. Required: name, short description, customers, problem, offer, revenue.
- Members see their own proposals and review status. The Investment Officer can add a note and can move a proposal into the investment pipeline (creates an "Initial research" record).

## Files
`js/proposals.js` (new), `js/cio.js`, `js/community.js`, `js/polls.js`, `js/core.js`, `js/hub.js`, `js/state.js`, `js/voting.js`, `css/community.css`, `portal.html` (asset versions), `firestore.rules` (new `businessProposals` collection; `investment` poll type, CIO limited to it), `proposals.rules.test.js` (new), `polls.rules.test.js` (CIO case moved).

## Deploy
Publish `firestore.rules` as well as the site files; without the rules, submissions and reviews are refused. No new index is needed.

## Verification
Static only: every JS file passes `node --check`. Not run: Firebase emulator tests, live submission/review, on-device layout.

## My Twin moved to the portal Home (6 December 2026)
- "My Twin" tile removed from Community. The Twin journey (growth scene, time slider, milestones, story) is now its own page, route `twin`, opened from a "My Twin" card on the Overview and from a "My Twin" menu item beside Overview.
- Same data and behaviour as before; no change to saved data or `firestore.rules`.
- Files: `js/community.js` (`twinPage`), `js/member.js` (home card), `js/core.js` (route, menu), `portal.html` (asset versions). Static syntax checks only; not viewed on a device.
