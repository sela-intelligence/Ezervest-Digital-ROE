# My Twin: light hero and real-world growth scenes

**What changed**
- The Twin hero card is now light (white card, navy and gold, serif stage name) instead of the dark navy block.
- The tree area is a morning meadow (sky, sun, hills, field, soil) drawn for all six stages: Seed, Sprout, Sapling, Young tree, Strong tree, Grove.
- Gold fruit still equals shares (up to 12). Before the tree can carry fruit (Seed, Sprout) the fruit rests on the soil, up to 3.
- Savings tile spans the full width so long amounts do not wrap; Shares and Growth points sit side by side below it.
- Stage stepper: done stages solid gold, current stage gold with halo, upcoming stages hollow.
- Gentle motion (sway, drifting cloud, glowing sun, butterfly) only when the phone has not asked for reduced motion.

**Files**
- `js/community.js` (v24): `cmTree()` redrawn; stage rules and growth points are unchanged.
- `css/community.css` (v16): `tz-*` hero rules made light; scene animation rules added at the end.
- `portal.html`: asset versions for the two files raised by one.

**Checked:** syntax of `community.js`; the Twin screen rendered in a headless browser at phone width with no console errors, for the empty state, Sprout with sample data, and all six stages. **Not checked:** a real phone, other roles' screens, rules tests.

**Note:** the stage comes from growth points (2 per saving month, 3 per share, 2 per reading month, 1 per meeting attended), not from the savings amount itself.
