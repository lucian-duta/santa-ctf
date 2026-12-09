# Santa's Security Flight v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn v1's 16 single-click stops into a 40-minute, rising-difficulty route: 15 stops in three legs plus 4 mini-games,
with paid hints, skip, refresh-proof saving, and an error safety net. Everything is proven by unit tests and by Playwright
play-throughs in three browser engines.

**Architecture:** This keeps v1's split: pure rule modules with no DOM, unit-tested with `node:test`, and thin DOM views on top.
- A new `stop-run` engine generalises v1's `scene-run`: several problems per stop, several hotspots per problem, gates, hints, skip,
  and snapshot/restore.
- Each mini-game is a pure `*-run.js` state machine plus a `*-view.js`.
- A `route.js` lists the 19 parts in order.
- `game.js` walks the route, saves a snapshot of the part in progress after every event, and wraps every part in an error boundary.
- Playwright (a dev dependency only) plays the real pages. It uses `page.clock` to fast-forward timers, so no test hooks ship.

**Tech Stack:** Vanilla ES modules, Node 22 `node:test`, `@playwright/test` with Chromium, Firefox and WebKit.

**Spec:** `docs/superpowers/specs/2026-12-09-santa-flight-v2-design.md` (v2, binding). It extends `2026-12-09-santa-flight-design.md` (v1).

## Global Constraints

- Static files only, served from the repo root on GitHub Pages. No CDN, no build step, no runtime npm dependencies. Playwright is a devDependency and is never loaded by the pages.
- One computer per team, mouse first, 1280×720 and up. Every drag also works as click-item-then-click-target.
- No free-text answers. The log filter box is a search tool, not an answer.
- Scoring exactly as in the spec's "Scoring" section, totalling 5,850:
  - leg stops max 150 / 300 / 400
  - hints −25% per hint, rounded with `Math.round`
  - a skip gives 0, including points already earned on that part
  - mini-games max 300 / 400 / 400 / 500, and their scores only ever build up
- A refresh never resets or replays anything. A refresh during a mini-game ends it with the points banked so far.
- Any uncaught error inside a part shows the "Something went wrong at this stop. Your points so far are saved." card with *Continue*. The route, HUD, *Finish now* and score code can never be blocked by it.
- No student-facing "flag", "CTF" or "payload". `classic/` stays git-ignored.
- `prefers-reduced-motion`: everything stays playable, and particle and slide motion become static or instant.

## Review Focus

1. **Refresh at any moment** (mid-wave, mid-turn, with a gate question open, after a hint but before a find). The team resumes the
   same part in the same state, or for mini-games ends it with the banked score. It never gains points. Tests: Task 2 (state),
   Tasks 3 and 7–11 (snapshot/restore units), Task 13 (the refresh-every-part browser test).
2. **Timers when the tab is hidden or the PC sleeps** (`setInterval` throttling). Mini-game timing is driven from elapsed wall time
   (`performance.now()` deltas, capped per frame), not from tick counts, so a throttled tab can't stall or double-fire waves. Tests:
   Tasks 8 and 9 (a `tick(dtMs)` unit test with one huge dt).
3. **Rapid or double input on mini-game controls** (pressing A twice, dropping a card on an occupied slot, clicking Check twice).
   Tests: each game's unit tests plus its monkey test.
4. **Odd window sizes and zoom** (1280×720 with 125% browser zoom is common on lab PCs). Tests: Task 13 at 1024×640, checking that
   every part's primary controls are visible without scrolling the page.
5. **Firefox and WebKit differences** (pointer events for drag, `dialog`, `structuredClone`, CSS). Tests: the Task 13 matrix runs
   every flow in all three engines.

---

## File structure (new and changed)

```
js/route.js            ordered parts, legs, maxima                       pure (new)
js/scoring.js          + leg maxima, hint factor, MAX_SCORE 5850        pure (changed)
js/state.js            per-part results, pending snapshot, h/k, errors   pure (changed)
js/scorecode.js        + keys h, k                                       pure (changed)
js/stop-run.js         multi-problem stop engine                         pure (new, replaces scene-run.js)
js/stops/leg1.js       s01–s05 (from v1 scenes.js, with hints)          data (new)
js/stops/leg2.js       s06–s10                                           data (new)
js/stops/leg3.js       s11–s13, s15                                      data (new)
js/stops/index.js      STOPS map, PRACTICE                               data (new, replaces scenes.js)
js/stops/rules-run.js  s14 firewall rule builder rules                  pure (new)
js/stops/rules-view.js s14 view                                          DOM (new)
js/stop-view.js        renders a stop: hints, skip, gates, panels        DOM (replaces scene-view.js)
js/panels.js           log filter + decoder panels                       DOM (new)
js/games/firewall-run.js / firewall-view.js
js/games/ddos-run.js     / ddos-view.js
js/games/zones-run.js    / zones-view.js
js/games/ir-run.js       / ir-view.js
js/games/common.js     shared game chrome: intro card, end card, click-or-drag helper   DOM (new)
js/game.js             route loop, snapshots, error boundary             DOM (changed)
js/instructor.js, instructor.html   slides 9, leaderboard h/k columns, answer key for all 19 parts (changed)
tests/*.test.js        unit tests (node:test)
tests/e2e/*.spec.js    Playwright play-throughs
tests/e2e/helpers.js   solve/skip/wrong helpers driven by the stop and game data
playwright.config.js
```

Common game interface (every `*-run.js`):

```js
createXRun(config, snapshot = null) => {
  phase,            // 'intro' | 'play' | 'between' | 'done' (game-specific sub-phases allowed)
  banked(),         // points that are final and can't be lost; what a refresh or Finish now keeps
  snapshot(),       // JSON-safe; createXRun(config, snapshot) restores
  isDone(),
  // game-specific actions...
}
```

Common stop interface (`stop-run.js`):

```js
createStopRun(stop, snapshot = null) => {
  phase,                          // 'find' | 'gate' | 'fix' | 'done' | 'skipped'
  click(hotId, key),              // hotId: problem id or 'decoy'; key: stable element key
     -> {event:'found'|'revealed'|'wrong'|'ignored'|'gate', problem?, points?}
  answerGate(i) -> {event:'found'|'wrong'|'revealed'|'ignored', points?},
  useHint() -> {text, index} | null,
  chooseFix(i) -> {event:'right'|'wrong'|'ignored', answer},
  skip(),
  score(),                        // current score incl. hint factor; 0 if skipped
  banked(),                       // equals score()
  snapshot(), foundIds(), unfound(), hintsUsed(), wrongCount()
}
```

Stop data shape:

```js
{ id, leg: 1|2|3, title, domain, objective, topic, prompt, art, why, answerKey,
  problems: [{ id, label, gate?: {question, options, answer} }],   // hotspots: data-hot="<problem id>"
  revealAfter: 3 | 6,
  hints: [string],                                                 // 1 in leg 1, 2 in legs 2-3
  fix: {question, options, answer},
  panels?: ['filter'] | ['decoder'],
  kind?: 'rules' }                                                 // s14 only
```

---

### Task 1: Test tooling and baseline

**Files:** `package.json`, `playwright.config.js`, `tests/e2e/smoke.spec.js`, `.gitignore` (+ `test-results/`, `playwright-report/`)

- [ ] **Step 1:** `npm i -D @playwright/test@1.65.2`, then `npx playwright install chromium firefox webkit`.
- [ ] **Step 2:** Scripts: `"test": "node --test tests/*.test.js"`, `"test:e2e": "playwright test"`, `"test:all": "npm test && npm run test:e2e"`.
- [ ] **Step 3:** The Playwright config:
  - `testDir: tests/e2e`, `fullyParallel: true`
  - `webServer: { command: 'python3 -m http.server 8123 --bind 127.0.0.1', url: 'http://127.0.0.1:8123/', reuseExistingServer: true }`
  - projects for chromium, firefox and webkit at 1280×720
  - `use.baseURL`; reporter `list`
- [ ] **Step 4:** Smoke test (v1, passing now): load `/` and `/instructor.html` in each engine, and assert the title and no `console.error` or `pageerror`.
- [ ] **Step 5:** Run `npm run test:e2e`. Expect 6 passes. Commit: `chore: playwright e2e harness`.

### Task 2: Route, scoring constants, state v2, score code keys

**Files:** Create `js/route.js`. Modify `js/scoring.js`, `js/state.js`, `js/scorecode.js`. Tests: `tests/route.test.js`, update `tests/state.test.js`, `tests/scoring.test.js`, `tests/scorecode.test.js`.

**Interfaces:**
- `ROUTE: Array<{id, type:'stop'|'game', leg:1|2|3, max:number}>`. There are 19 entries, in this order:
  s01–s05, `fw`, s06–s10, `ddos`, s11–s15, `zones`, `ir`.
  The `max` values are 150 ×5, 300, 300 ×5, 400, 400 ×5, 400, 500. `LEGS` gives each leg's title and its first index.
- `scoring.js`:
  - `spotPoints(wrong, revealed)` is unchanged
  - `FIX_POINTS_BY_LEG = {1:50, 2:100, 3:100}`
  - `HINT_PENALTY = 0.25`
  - `applyHints(points, hints) = Math.round(points * (1 - HINT_PENALTY * hints))`
  - `MAX_SCORE = 5850` (computed from ROUTE)
- `state.js` (it replaces the v1 shape, with a `santa-flight-v2` key so v1 saves are ignored):
  - `data.results: Array<{id, points, skipped:boolean, hints:number, error?:true}>`
  - `data.pending: {id, snapshot} | null`
  - `data.errors: Array<{id, message, at}>` (capped at 20)
  - `recordPart(id, {points, skipped, hints, error})` is idempotent per id and clears pending
  - `savePending(id, snapshot)`, `pendingFor(id) => snapshot|null`, `logError(id, message)`
  - `nextIndex()`, `score()`, `hintsUsed()`, `skippedCount()`, `finish()`, `reset()`, `register()`, `elapsedSeconds()` (same semantics as v1)
- `scorecode.js`: KEYS become `t, p, n, s, f, e, d, h, k`.
  - `s`: parts completed without skip or error
  - `f`: mini-games completed
  - `h`: hints
  - `k`: skips
  - `decodeScore` requires all nine to be finite

- [ ] **Step 1: Failing tests (key assertions)**

```js
assert.equal(ROUTE.length, 19);
assert.deepEqual(ROUTE.map(p=>p.id).slice(4,7), ['s05','fw','s06']);
assert.equal(ROUTE.reduce((a,p)=>a+p.max,0), 5850); assert.equal(MAX_SCORE, 5850);
assert.equal(applyHints(270,1), 203); assert.equal(applyHints(400,2), 200);
// state
s.recordPart('s01',{points:150,skipped:false,hints:0}); s.recordPart('s01',{points:0,skipped:true,hints:0}); assert.equal(s.score(),150);
s.savePending('s02',{wrong:2}); assert.deepEqual(createState(st).pendingFor('s02'), {wrong:2}); assert.equal(createState(st).pendingFor('s03'), null);
// finish payload
d = decodeScore(s.finish()).data; assert.deepEqual([d.n,d.h,d.k], [2,1,1]);
// v1 key ignored
st.setItem('santa-flight-v1', JSON.stringify({team:'Old',results:[{id:'s01'}]})); assert.equal(createState(st).data.team, null);
// errors capped
for (let i=0;i<30;i++) s.logError('s03','boom'); assert.equal(s.data.errors.length, 20);
```

- [ ] **Step 2:** Run `npm test`. Expect it to FAIL.
- [ ] **Step 3:** Implement. Delete the v1-only tests that the new shape supersedes (`recordScene`), and keep their intent in the new tests.
- [ ] **Step 4:** Run `npm test`. Expect it to PASS. Commit: `feat: v2 route, scoring, state and score code`.

### Task 3: Stop engine (`stop-run.js`)

**Files:** Create `js/stop-run.js`, `tests/stop-run.test.js`. Delete `js/scene-run.js` and `tests/scene-run.test.js` in Task 4, when the view switches.

**Rules (from the spec):**
- A wrong click is a click on `decoy` (keyed, so the same key counts once) or a wrong gate answer.
- `wrongSince` resets when a problem is found.
- Points per find are `spotPoints(wrongSince, false)`. When `wrongSince` reaches `stop.revealAfter`, the next unfound problem is revealed for 30.
- Clicking a hotspot of an already-found problem is `ignored`.
- A problem with a `gate` moves to phase `gate` on click. `answerGate(i)`: right → found with points by `wrongSince`; wrong → it
  counts as a wrong click (and may reveal, which counts the problem found for 30).
- When all problems are found, the phase is `fix`. `chooseFix(i)` gives one try for `FIX_POINTS_BY_LEG[leg]`.
- `score() = applyHints(sum(finds) + fix, hintsUsed)`, or 0 if skipped.
- `useHint()` returns `stop.hints[hintsUsed]` and increments, or `null` when hints are exhausted or phase is `done`.
- `skip()` sets phase `skipped`.
- `snapshot()` / restore round-trips every field, including the tried keys.

- [ ] **Step 1: Failing tests**, using a 3-problem stop `{leg:3, revealAfter:3, problems:[{id:'a'},{id:'b',gate:{answer:1}},{id:'c'}], hints:['h1','h2'], fix:{answer:2}}`:
  - a clean run gives finds 100,100,100, fix 100, `score()==400`
  - wrong decoy x1 then 'a' → 70, and `wrongSince` resets so the next find gives 100
  - the same decoy key twice counts once
  - 3 distinct wrongs reveal the next unfound problem for 30, `event:'revealed'`
  - gate: click 'b' gives `event:'gate'`, `answerGate(0)` is wrong (wrongSince 1), `answerGate(1)` finds it for 70
  - gate wrongs can reveal
  - `useHint` twice gives 'h1','h2' and a third gives null; the final `score()` after a perfect run with 2 hints is 200
  - skip after finds gives `score()==0` and `phase=='skipped'`
  - `createStopRun(stop, run.snapshot())` mid-gate restores phase `gate` and the same `wrongSince`
  - a hotspot of a found problem gives `ignored`
  - with `revealAfter:6` the points drop 100/70/50/30 for 0/1/2/3+ wrongs, and the reveal only comes at 6
  - **monkey:** 500 seeded random sequences of click/answerGate/useHint/chooseFix/skip. Each must reach `done` or `skipped` within
    200 actions when actions are drawn from the legal ones, never throw, and `0 <= score() <= 400` always
- [ ] **Step 2:** Run `npm test`. Expect it to FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expect it to PASS. Commit: `feat: multi-problem stop engine`.

### Task 4: Stop view, leg 1 data, route loop, error boundary

**Files:**
- Create `js/stop-view.js`, `js/panels.js`, `js/stops/leg1.js`, `js/stops/index.js`.
- Modify `js/game.js`, `css/style.css`, `js/instructor.js` (import PRACTICE from `stops/index.js`), `index.html`.
- Delete `js/scene-view.js`, `js/scene-run.js`, `js/scenes.js` and their tests.
- Test: `tests/stops.test.js` (data validity), `tests/e2e/leg1.spec.js`.

**Interfaces:**
- `renderStop(container, stop, {snapshot, scored=true, index, total, onEvent(run), onDone(result)}) => run`
  - `result = {points, skipped, hints}`
  - `onEvent` fires after every state change, so the caller can save `run.snapshot()`
- The stop panel adds:
  - a hint button labelled "Hint (−25%)" that shows the revealed hints in a list
  - "Skip this stop" (via the existing confirm dialog)
  - a found-counter "Found 1 of 3"
  - a gate modal (the question plus options) inside the stop card
  - found hotspots marked `.found`, and the revealed one `.found.revealed`
- `panels.js`:
  - `mountFilter(artEl)` is a text input that hides lines (`[data-line]`) not containing its text (case-insensitive) and shows "n of N lines"
  - `mountDecoder(panelEl)` has a textarea and Base64 / Hex buttons, outputs UTF-8, and shows "Not valid Base64" on error
- `PRACTICE` moves to the stop shape with one problem.
- `game.js`:
  - It loops over `ROUTE` from `state.nextIndex()`.
  - For a stop: `renderStop` with `snapshot: state.pendingFor(id)`, saving each event with `state.savePending(id, run.snapshot())`, and `onDone` calling `state.recordPart`.
  - Games are wired in Tasks 8–11. Until then, unknown part types are recorded as skipped so the route completes.
  - **Error boundary:** a `try/catch` around the render, plus `window.addEventListener('error'|'unhandledrejection')` while a part is active. On error it calls `state.logError` and shows the error card. *Continue* calls `recordPart(id, {points: lastRun?.banked() ?? 0, skipped:false, hints, error:true})` and moves on.
  - The HUD shows the score live (banked plus the current run's `score()`). The route bar has 19 markers, with games larger (`.game` class) and leg gaps.
  - *Finish now* records the current part with `banked()` first.
- Leg 1 data is v1's s01–s05, converted: `problems:[{id:'p'}]`, `data-hot="p"` replaces `"correct"`, `revealAfter:3`, and one hint each (written per stop, nudging toward the area without naming the answer).

- [ ] **Step 1: Failing data test** for every stop in `STOPS` and `PRACTICE`:
  - every problem id appears as `data-hot="<id>"` at least once in `art`
  - at least 2 `data-hot="decoy"` (at least 10 for `panels` including `filter`)
  - hints count is 1 for leg 1 and 2 for legs 2–3
  - fix options 3–4 with a valid answer
  - objective prefix matches the domain
  - no "flag/CTF/payload"
  - `revealAfter` is in {3,6}
- [ ] **Step 2: Failing e2e** (`leg1.spec.js`, run in all engines):
  - register, then solve s01 perfectly (helpers read `STOPS` to click `[data-hot=<id>]` and the answer): HUD 150
  - s02: use a hint, then solve: +113 (`Math.round(150*0.75)`)
  - s03: one wrong click, then **reload**: same stop, 1 wrong remembered, then solve: +120
  - s04: skip, then confirm: +0, and the route marker shows skipped
  - s05: while it is showing, `window.dispatchEvent(new ErrorEvent('error', {message:'test'}))`. The error card appears, and *Continue* moves on with s05 recorded at its banked points (0) and `errors.length` 1 in localStorage
  - no console errors except the deliberate one
- [ ] **Step 3:** Implement. Then `npm test` and `npx playwright test leg1 smoke` should PASS in all 3 engines.
- [ ] **Step 4:** Screenshot s01 with hints open and the error card at 1280×720, and check them visually. Commit: `feat: v2 stop view, leg 1, route loop, error boundary`.

### Task 5: Leg 2 stops (s06–s10)

**Files:** `js/stops/leg2.js`, `js/stops/index.js`, CSS for header/log/capture mock-ups. Tests: the existing data test, plus `tests/e2e/leg2.spec.js`.

The content is exactly as in the spec's leg 2 table, including the reworded s06, s07 and s10, s08 with the filter (`revealAfter:6`, 200 generated lines with deterministic noise from a seeded generator inside `leg2.js`, every line `data-hot="decoy"` with `data-key` = line number except the 2 answers), and s09 with the decoder and a gate on the HTTP packet.

- [ ] **Step 1:** Write `leg2.js`, then run `npm test`. The data tests are already in place, so they fail until the stops exist, then pass.
- [ ] **Step 2: e2e:**
  - solve all five perfectly, giving +1,500
  - s08: type `203.0.113.66` in the filter, and fewer than 30 lines should be visible
  - s09: decode `c2FudGE6Y2hyaXN0bWFz` in the decoder panel, and the output should be `santa:christmas`; then answer the gate
  - s06 refresh mid-fix: resumes in `fix`
- [ ] **Step 3:** Screenshot each leg 2 stop and check them visually (readable at 1280×720, nothing clipped). Commit: `feat: leg 2 stops`.

### Task 6: Leg 3 find-stops (s11, s12, s13, s15)

**Files:** `js/stops/leg3.js`, CSS. Tests: the data test, plus `tests/e2e/leg3.spec.js`.

The content is as in the spec's leg 3 table: s11 with the access log (`revealAfter:6`) plus the error page; s12's weak-crypto problem with two hotspots; s13 sudoers plus `ls -l`; s15 hash compare with the differing segment as its own `<span data-hot>`.

- [ ] **Step 1:** Write the data, then run `npm test` and expect it to PASS.
- [ ] **Step 2: e2e:**
  - perfect run on the four stops: +1,600
  - s12: click `sha1WithRSAEncryption`, then the `RSA 1024 bit` hotspot is inert (no wrong, no shake)
  - s13: 3 wrong clicks reveal one problem for 30
- [ ] **Step 3:** Screenshots and a visual check. Commit: `feat: leg 3 find stops`.

### Task 7: s14 firewall rule builder

**Files:** `js/stops/rules-run.js`, `js/stops/rules-view.js`. Add s14 (`kind:'rules'`) to `leg3.js`. Tests: `tests/rules-run.test.js`, add to `tests/e2e/leg3.spec.js`.

**Interfaces:**
- `createRulesRun(stop, snapshot)` with:
  - `list` (card ids, max 3)
  - `add(card, pos)`, `remove(pos)`, `move(from, to)`
  - `test()`: returns `{results:[{host, allowed, expected}], cost}`, where the first is free, then −50 each, max 3
  - `submit()`: returns `{pass, points}`; 400 or 0, minus test costs, floored at 0
  - `useHint()`, `skip()`, `score()`, `banked()`, `snapshot()`
- `evaluate(list, host) => 'allow'|'block'` (first match, default block). CIDR matching is implemented in `rules-run.js`.

- [ ] **Step 1: Failing tests:**
  - passing lists [A], [A,B], [B,A], [A,D], [A,B,D] pass
  - [D,A], [C], [A,C], [E,A] fail
  - test costs: 0, then −50, then −100, and a 4th test returns null
  - submitted after 2 tests and passing gives 350
  - hints apply (`applyHints`)
  - snapshot round-trip
  - a 4th add is rejected
- [ ] **Step 2:** Run `npm test`. Expect it to FAIL. **Step 3:** Implement the run and the view: drag cards into 3 slots, or click a card then a slot; ↑/↓ buttons to reorder; a Test button with the connection results table; Submit through a confirm dialog. **Step 4:** Unit tests and e2e (solve with [A,B] → +400; refresh mid-build → same list) should PASS in all engines. Commit: `feat: s14 firewall rule builder`.

### Task 8: Mini-game 1, Firewall rush

**Files:** `js/games/common.js`, `js/games/firewall-run.js`, `js/games/firewall-view.js`. Tests: `tests/firewall-run.test.js`, `tests/e2e/games.spec.js`.

**Interfaces:**
- `createFirewallRun(config = FIREWALL, snapshot)` with:
  - `start()`
  - `tick(dtMs)`: advances time, and packets reaching the wall become misses
  - `decide('allow'|'block')`: applies to the oldest undecided packet on screen
  - `visible()`, `banked()`, `isDone()`, `snapshot()`, `review()` (misjudged packets with the deciding rule)
- `FIREWALL`: the spec's rules and 24 fixed packets (an authored list, so tests are deterministic), with spawn times speeding up
  over 75s and a travel time of 6s falling to 3.5s.
- Rules: right is +15, wrong block −10, breach −20, an unanswered legitimate packet 0, an unanswered attack −20; clamp to 0..300.
  `banked()` is the clamped running score.
- `tick` caps a single dt at 1000ms (Review Focus 2) and processes in ≤100ms steps.
- `common.js`:
  - `introCard(container, {title, text, startLabel}) => Promise`
  - `endCard(container, {title, points, max, lines}) => Promise`
  - `pickPlace(el, {sources, targets, onPlace})` is the click-or-drag helper (pointer events, plus a click fallback)

- [ ] **Step 1: Failing tests:**
  - deciding every packet correctly reaches 300 (the cap)
  - no input gives 0
  - all-allow and all-block stay within range, with exact values computed from the data
  - one `tick(60_000)` doesn't skip scoring: every packet past the wall is a miss exactly once
  - `decide` with no visible packet is ignored
  - snapshot/restore mid-game keeps `banked()`
  - monkey: 300 random decide/tick sequences always end, with `0<=banked()<=300`
- [ ] **Step 2–3:** Implement. The view: the rule sheet, the packet lane with CSS-transform motion driven from `requestAnimationFrame`, a stamp animation on decide, A/B keys plus buttons, a red flash on breach, the end card with review lines. The game wires `type:'game'`, `id:'fw'`: snapshot saved on each scoring event; on resume with a snapshot, show "Connection lost, mini-game ended" and record `banked()`.
- [ ] **Step 4: e2e** with `page.clock`: a perfect run (decide from the data) gives +300; refresh mid-game ends with banked points and doesn't replay; reduced motion stays playable. Commit: `feat: firewall rush`.

### Task 9: Mini-game 2, DDoS defence

**Files:** `js/games/ddos-run.js`, `js/games/ddos-view.js`. Tests: `tests/ddos-run.test.js`, `games.spec.js`.

**Interfaces:**
- `createDdosRun(config = DDOS, snapshot)` with:
  - `phase`: `'plan'|'wave'|'done'`
  - `wave` (0–3), `coins`, `slots {edge, perimeter, proxy}`, `health`
  - `place(card, slot)`: returns `{ok, reason}`; reasons are `'slot'|'coins'|'occupied'|'phase'`
  - `remove(slot)`: refunds
  - `startWave()`
  - `tick(dtMs)`: the wave lasts 25s; at the end it applies damage and banks points, then moves to plan or done
  - `banked()`, `monitor()` (the indicators for the next wave), `snapshot()`
  - planning auto-starts the wave after 20s of `tick` in plan
- The card, slot, cost and wave table is exactly as in the spec. A wave is stopped iff its stopping card is in its slot when the
  wave starts. Unstopped: −35 health, and +25 if the server survived. Stopped: +100. Health ≤0 means done.

- [ ] **Step 1: Failing tests:**
  - the intended solution gives 400 and coins never go negative
  - placing nothing gives waves 1–2 at 25 each, then health 30 → wave 3 → 0, so done at 50
  - the Bigger server card is legal but stops nothing
  - the WAF can't sit in the Edge slot
  - over-budget placement is rejected
  - placing during a wave is rejected
  - removal refunds
  - a huge `tick` finishes the wave exactly once
  - snapshot mid-wave: restoring ends with the points from finished waves only
  - monkey: 300 random sequences always end, with `0<=banked()<=400`
- [ ] **Step 2–3:** Implement. The view: the network path with 3 slots, the card tray with costs, the coin counter, the health bar, a traffic monitor panel, particle streams on canvas (coloured per wave type, visibly absorbed at a matching slot), a planning countdown with a *Start wave* button, and the end card. Reduced motion: static flow bars.
- [ ] **Step 4: e2e:** a perfect run via clicks (card then slot) gives +400; refresh mid-wave gives banked points only. Commit: `feat: ddos defence`.

### Task 10: Mini-game 3, Network zones

**Files:** `js/games/zones-run.js`, `js/games/zones-view.js`. Tests: `tests/zones-run.test.js`, `games.spec.js`.

**Interfaces:**
- `createZonesRun(config = ZONES, snapshot)` with:
  - `place(device, zone)` and `check()`. The first check gives +25 per right placement; wrong ones are flagged and may be moved once.
    The second check gives +10 per corrected one, and part 1 then locks.
  - `setFlow(pair, allow)` and `checkFlows()`, which gives +25 per right pair, once
  - `banked()`, `isDone()`, `snapshot()`
- The device→zone and flow table is exactly as in the spec.

- [ ] **Step 1: Failing tests:**
  - perfect placement and flows give 400
  - one wrong placement then corrected gives 225+10 = 235 for part 1
  - check before all are placed is rejected
  - `checkFlows` before part 1 is locked is rejected
  - double check is idempotent
  - snapshot round-trip
  - monkey
- [ ] **Step 2–3:** Implement. The view: 5 zone panels styled as network segments, device cards with small icons, snap animation, a flow grid with toggles for the 6 highlighted pairs, and the end card. **Step 4: e2e:** perfect gives +400; refresh after part 1 keeps part 1's points. Commit: `feat: network zones`.

### Task 11: Mini-game 4, Incident response (finale)

**Files:** `js/games/ir-run.js`, `js/games/ir-view.js`. Tests: `tests/ir-run.test.js`, `games.spec.js`.

**Interfaces:**
- `createIrRun(config = IR, snapshot)` with `turn` (0–5), `options()` (4 cards for the turn, in authored order), `choose(i)`
  (returns `{right, explanation, infected}`), `banked()`, `isDone()`, `snapshot()`, and `hosts()` (a state per host for the map).
- `IR`: 6 turns as in the spec, each with 1 right and 3 wrong cards drawn from the spec's distractor list. **No distractor may
  equal a later turn's right action**, and this is tested.
- Points: +80 for each first-try right turn, 0 for a wrong one; +20 on completion.

- [ ] **Step 1: Failing tests:**
  - all right gives 500
  - all wrong gives 20
  - the distractor rule holds against the data
  - infected hosts grow on wrong answers and recover on turns 5–6
  - snapshot mid-game gives banked turns only
  - monkey
- [ ] **Step 2–3:** Implement. The view: a network map (SVG, around 8 hosts) with the infection spreading and pulsing red and recovering green; a turn card with 4 options; an explanation reveal; the finale end card. This is the richest motion in the game. **Step 4: e2e:** perfect gives +500, and the finish screen follows. Commit: `feat: incident response finale`.

### Task 12: Instructor page and briefing

**Files:** `instructor.html`, `js/instructor.js`, `css/style.css`. Tests: `tests/instructor.test.js` (escapeHtml stays), `tests/e2e/instructor.spec.js`.

- [ ] **Step 1:** The slides go to 9:
  - slide 3 (how to play) adds hints and skip
  - slide 4 (scoring) gets the new table and 5,850
  - a new slide 5 shows the route (the 3 legs and their mini-games), as a visual route line matching the game's route bar
  - the "What you'll meet" slide is built from the route
  - the practice slide, rules and Go follow
- [ ] **Step 2:** Leaderboard: columns Rank, Team, Score / 5,850, Parts, Hints, Skipped, Time.
- [ ] **Step 3:** The answer key lists all 19 parts. Stops show their problems and fix; games show a one-line solution (the
  firewall rules decide packets; the DDoS solution order; the zone map and flows; the IR order).
- [ ] **Step 4: e2e:**
  - step through all 9 slides with the keyboard and with clicks
  - the practice stop works with no points shown
  - paste 3 codes produced by other e2e runs (generated in-test with `encodeScore`, plus one tampered and one HTML-injection name)
  - expect the ranking order, escaped text and a "Not counted" entry
- [ ] **Step 5:** Commit: `feat: instructor page for v2`.

### Task 13: Full play-through matrix, README and rehearsal checklist

**Files:** `tests/e2e/full.spec.js`, `tests/e2e/helpers.js` (`solveStop`, `skipPart`, `failStop`, `solveGame`, `failGame`), `README.md`.

- [ ] **Step 1: `full.spec.js`**, with each test running in chromium, firefox and webkit:
  - `perfect run`: all 19 parts solved, so the finish screen shows 5,850, and the code decodes with `p:5850, n:19, h:0, k:0`
  - `all skip`: every part is skipped, giving 0, a valid code, and `k:19`
  - `all wrong`: every stop gets wrong clicks until revealed and a wrong fix; every game is answered badly. It completes, and the
    score equals the sum computed from the rules (30 per problem, so the same number as the helpers' expectation).
  - `refresh every part`: in the middle of each of the 19 parts it reloads, and the state is either resumed (stops) or the game is
    ended with banked points; it continues to finish, and the final score equals an uninterrupted run with the same choices
  - `finish now`: at s07, mid-fw and mid-ir; the code score equals the HUD score
  - `reduced motion`: the perfect run under `reducedMotion:'reduce'`
  - `small window`: at 1024×640, every part's primary controls are within the viewport (`toBeInViewport`)
  - every test asserts no `pageerror` and no `console.error`
- [ ] **Step 2:** Run `npm run test:all`. Everything must PASS. Fix the causes, not the tests.
- [ ] **Step 3:** README: the v2 structure and scoring, publishing (unchanged), the testing commands, and a **rehearsal checklist**:
  - play once on a lab PC in each browser the lab has
  - check the projector at full screen
  - run `npm run test:all` after any edit
  - check that *Start over* works between classes
- [ ] **Step 4:** Commit: `test: full play-through matrix; docs: v2 README and rehearsal checklist`.
