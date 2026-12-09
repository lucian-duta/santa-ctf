# Santa's Security Flight Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the complicated CTF with a static, click-only browser game. Santa flies to 16 scenes, and teams spot
the security issue in each and pick the fix. An instructor page holds the briefing slides, the leaderboard and the
answer key.

**Architecture:** Plain static files served by GitHub Pages, written in vanilla ES modules with no build step. Pure
logic lives in small modules with no DOM: scoring, score codes, leaderboard, state, and the scene state machine. These
are unit-tested with Node's built-in `node:test`. DOM views are thin layers over that logic and are verified in a real
browser with Playwright MCP against `python3 -m http.server`.

**Tech Stack:** HTML, CSS and JavaScript (ES2020 modules), Node 22 `node:test` for unit tests, and Playwright MCP for
browser checks. No npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-santa-flight-design.md`

## Global Constraints

- Static files only, deployable to GitHub Pages from the repo root. No build step, no framework, no CDN or external requests, no analytics.
- One computer per team. Built for a mouse at 1280×720 and up in current Chrome, Edge, Safari and Firefox. Must not break on a tablet.
- No student-facing jargon: never "flag", "CTF" or "payload" in UI text.
- Every interaction is a click. No downloads, decoding, typing of answers or external tools.
- All art is original SVG/CSS (Santa, sleigh, reindeer, scenes). Nothing copied from an existing game.
- Scoring: spot is 100 / 70 / 50 for 0 / 1 / 2 wrong clicks, and a 3rd wrong click auto-reveals for 30. Fix is +50 with one try. 16 scenes, max 2,400. Ties go to the shorter time.
- Clicks on empty background never count as wrong. Only elements marked `data-hot` count.
- Progress is saved to `localStorage` after every completed scene. *Start over* and *Finish now* each sit behind a confirm step.
- Respect `prefers-reduced-motion`: keep game logic, and drop parallax and snow.
- Works offline once loaded (all assets are local).
- `classic/` (the old game) is git-ignored and never published.
- Modules are loaded with `<script type="module">`, so the game is served over http(s) (GitHub Pages or `python3 -m http.server`), not opened as `file://`.

## Review Focus

1. **Team names with quotes, `<script>`, emoji or accents.** The score code must round-trip exactly (UTF-8), and the instructor leaderboard must show the name as text, never as HTML. Tests are in Task 2 (round-trip) and Task 8 (escaping).
2. **Messy pasted text in the leaderboard** (codes inside chat lines, trailing punctuation, line-wrapped Teams/Moodle messages, the same team twice). Every whole code is found, the best valid code per team is kept, and tampered codes are listed but not ranked. Tests are in Task 3.
3. **Refresh or closed tab mid-game.** The team resumes at the first unfinished scene with its score intact and no double-counting. Tests are in Task 4 (state) and Task 7 (browser check).
4. **Double-clicks and repeat clicks** on the correct hotspot or a fix button. Each scores once. Tests are in Task 5 (state machine).
5. **`localStorage` unavailable** (privacy mode, blocked storage). The game still plays, just without resume. Tests are in Task 4.

---

## File structure

```
index.html            game page
instructor.html       briefing slides, projector URL, leaderboard, answer key
css/style.css         shared styles (both pages)
js/sha256.js          sync SHA-256 (ported from src/tpl.html)       pure
js/scoring.js         points rules                                   pure
js/scorecode.js       encode/verify score codes                      pure
js/leaderboard.js     extract codes from text, rank                  pure
js/state.js           team progress + persistence (storage injected) pure
js/scene-run.js       per-scene spot/fix state machine               pure
js/scenes.js          16 scenes + practice scene (data + art HTML)   data
js/scene-view.js      renders a scene, wires clicks to scene-run     DOM
js/sky.js             flight animation, Santa SVG, route progress    DOM
js/game.js            game controller (register, fly, scenes, finish) DOM
js/instructor.js      instructor controller (slides, URL, leaderboard, key) DOM
tests/*.test.js       node:test unit tests
package.json          {"type":"module","scripts":{"test":"node --test tests/"}}
classic/              old game, moved, git-ignored
```

---

### Task 1: Repo setup, SHA-256, scoring

**Files:**
- Move: `secure-santa-ctf.html` and `src/` into `classic/` (unchanged)
- Create: `.gitignore` (`classic/`, `.playwright-mcp/`, `node_modules/`, `.DS_Store`), `package.json`
- Create: `js/sha256.js`, `js/scoring.js`
- Test: `tests/sha256.test.js`, `tests/scoring.test.js`

**Interfaces:**
- Produces: `sha256Hex(str: string) => string` (64 lowercase hex chars, UTF-8 input)
- Produces: `spotPoints(wrongClicks: number, revealed: boolean) => number`, `FIX_POINTS = 50`, `MAX_SCORE = 2400`, `SCENE_COUNT = 16`

- [ ] **Step 1:** `git init` in the repo root. Create `.gitignore` and `package.json`. Move the old files into `classic/` with `mv` (no git history exists yet). Run `git status` and expect `classic/` to be absent from the untracked list.
- [ ] **Step 2: Write failing tests**

```js
// tests/sha256.test.js
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { createHash } from 'node:crypto'; import { sha256Hex } from '../js/sha256.js';
test('abc vector', () => assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
test('matches node for utf-8 and long input', () => {
  for (const s of ['', 'Élf Squad 🎅', 'x'.repeat(1000)])
    assert.equal(sha256Hex(s), createHash('sha256').update(s, 'utf8').digest('hex'));
});
// tests/scoring.test.js
test('spot points', () => {
  assert.equal(spotPoints(0,false),100); assert.equal(spotPoints(1,false),70);
  assert.equal(spotPoints(2,false),50);  assert.equal(spotPoints(3,true),30);
});
test('constants', () => { assert.equal(FIX_POINTS,50); assert.equal(SCENE_COUNT,16); assert.equal(MAX_SCORE,2400); });
```

- [ ] **Step 3:** Run `npm test` and expect it to FAIL with "Cannot find module".
- [ ] **Step 4:** Implement `js/sha256.js`, ported from the `sha256` function in `classic/src/tpl.html` (around line 161) and exported as an ES module that takes a string and UTF-8 encodes it with `TextEncoder`. Implement `js/scoring.js`. A revealed spot always gives 30, whatever the click count.
- [ ] **Step 5:** Run `npm test` and expect everything to PASS.
- [ ] **Step 6:** Commit: `git add -A && git commit -m "chore: set up repo; add sha256 and scoring"`

### Task 2: Score codes

**Files:** Create `js/scorecode.js`, test `tests/scorecode.test.js`

**Interfaces:**
- Consumes: `sha256Hex`
- Produces: `encodeScore(p: {t:string,p:number,n:number,s:number,f:number,e:number,d:number}) => string`, which returns `"SANTA-" + base64url(UTF-8 JSON) + "." + sha256Hex(json + "|sleighbells").slice(0,10)`. Keys: t is the team, p the score, n the scenes played, s the clean spots (without reveal), f the fixes, e the elapsed seconds, d the finish epoch ms.
- Produces: `decodeScore(code: string) => {ok:true, data} | {ok:false, data|null, reason:'format'|'tampered'}`
- Produces: `CODE_RE = /SANTA-[A-Za-z0-9_-]+\.[0-9a-f]{10}/g`

- [ ] **Step 1: Write failing tests**

```js
const sample = { t:'Élf "Squad" <b>🎅', p:1730, n:16, s:14, f:12, e:2311, d:1765280000000 };
test('round trip with unicode', () => { const r = decodeScore(encodeScore(sample)); assert.equal(r.ok,true); assert.deepEqual(r.data, sample); });
test('format', () => assert.match(encodeScore(sample), /^SANTA-[A-Za-z0-9_-]+\.[0-9a-f]{10}$/));
test('edited payload is tampered', () => {
  const c = encodeScore(sample); const [h, sig] = c.split('.');
  const forged = encodeScore({ ...sample, p: 2400 }).split('.')[0] + '.' + sig;
  assert.deepEqual([decodeScore(forged).ok, decodeScore(forged).reason], [false,'tampered']);
});
test('garbage is format error', () => assert.equal(decodeScore('SANTA-!!!.zz').reason, 'format'));
test('zero scenes is valid', () => assert.equal(decodeScore(encodeScore({...sample,p:0,n:0,s:0,f:0})).ok, true));
```

- [ ] **Step 2:** Run `npm test` and expect it to FAIL.
- [ ] **Step 3:** Implement `js/scorecode.js`. Base64url should go through `TextEncoder` bytes (and `btoa`), with no padding. Decode tolerates missing padding.
- [ ] **Step 4:** Run `npm test` and expect it to PASS.
- [ ] **Step 5:** Commit: `feat: score codes`

### Task 3: Leaderboard logic

**Files:** Create `js/leaderboard.js`, test `tests/leaderboard.test.js`

**Interfaces:**
- Consumes: `CODE_RE`, `decodeScore`, `encodeScore`
- Produces: `extractCodes(text: string) => string[]` (unique, in order of appearance). It finds `CODE_RE` matches after joining line-wrapped fragments: first try the raw text, then the text with all whitespace removed, then merge the unique results.
- Produces: `rankCodes(codes: string[]) => {ranked: Array<data & {rank:number, code:string}>, rejected: Array<{code:string, reason:string, data:object|null}>}`. Valid codes are deduped by `t.trim().toLowerCase()`, keeping the highest `p` (then the lowest `e`), and sorted by `p` descending, then `e` ascending. Equal p and e share a rank. Tampered and format-error codes go to `rejected`.

- [ ] **Step 1: Write failing tests**

```js
const A = encodeScore({t:'Elves',p:900,n:16,s:9,f:6,e:2000,d:1});
const A2= encodeScore({t:' elves ',p:1200,n:16,s:12,f:8,e:2500,d:2});
const B = encodeScore({t:'Reindeer',p:1200,n:16,s:12,f:8,e:1800,d:3});
const C = encodeScore({t:'Grinches',p:1200,n:16,s:12,f:8,e:1800,d:4});
test('extract from chat text with punctuation', () =>
  assert.deepEqual(extractCodes(`Team Elves: ${A}!\nfrom us -> (${B}).`), [A, B]));
test('extract line-wrapped code', () => assert.deepEqual(extractCodes(B.slice(0,20)+'\n'+B.slice(20)), [B]));
test('dedupe keeps best per team, sorts by score then time', () => {
  const { ranked } = rankCodes([A, A2, B]);
  assert.deepEqual(ranked.map(r => [r.rank, r.t, r.p]), [[1,'Reindeer',1200],[2,' elves ',1200]]);
});
test('exact tie shares rank', () => assert.deepEqual(rankCodes([B, C]).ranked.map(r=>r.rank), [1,1]));
test('tampered listed, not ranked', () => {
  const bad = A.replace(/.$/, c => c === '0' ? '1' : '0');
  const r = rankCodes([bad, B]); assert.equal(r.ranked.length, 1); assert.equal(r.rejected[0].reason, 'tampered');
});
```

- [ ] **Step 2:** Run `npm test` and expect it to FAIL.
- [ ] **Step 3:** Implement `js/leaderboard.js`.
- [ ] **Step 4:** Run `npm test` and expect it to PASS.
- [ ] **Step 5:** Commit: `feat: leaderboard ranking`

### Task 4: Team state and persistence

**Files:** Create `js/state.js`, test `tests/state.test.js`

**Interfaces:**
- Consumes: `encodeScore`
- Produces: `createState(storage = safeLocalStorage(), now = Date.now) => State`, with:
  - `.data` holding `{team, start, results: Array<{id, spot:number, fixed:boolean, clean:boolean}>, finishedAt:null|number}`
  - `.register(team: string)`: sets the team and the start time (the start is kept if already set). Throws on an empty or whitespace-only name. The team is trimmed and capped at 40 characters.
  - `.recordScene(id: string, spot: number, fixed: boolean, clean: boolean)`: ignored if `id` is already in `results` or the run is finished. Saves after recording.
  - `.nextIndex() => number` (= `results.length`), `.score() => number`, `.isFinished() => boolean`
  - `.finish() => string`: sets `finishedAt` once (idempotent) and returns `encodeScore` of the current data (`e` = elapsed seconds, rounded down).
  - `.reset()`: clears storage and data.
- Produces: `safeLocalStorage() => {getItem,setItem,removeItem}`. It returns an in-memory fallback if `localStorage` is missing or throws on access or `setItem`. The storage key is `santa-flight-v1`.

- [ ] **Step 1: Write failing tests** (`memStore()` is a small Map-backed stub in the test file)

```js
test('register + record + resume from storage', () => {
  const st = memStore(); let t = 1000; const s = createState(st, () => t);
  s.register('  Elves  '); s.recordScene('s01', 100, true, true); s.recordScene('s01', 100, true, true);
  const s2 = createState(st, () => t);
  assert.equal(s2.data.team, 'Elves'); assert.equal(s2.nextIndex(), 1); assert.equal(s2.score(), 150);
});
test('empty team rejected', () => assert.throws(() => createState(memStore()).register('   ')));
test('finish is idempotent and encodes elapsed', () => {
  let t = 0; const s = createState(memStore(), () => t); s.register('A'); t = 61_500;
  const c1 = s.finish(); t = 999_999; const c2 = s.finish();
  assert.equal(c1, c2); assert.equal(decodeScore(c1).data.e, 61); assert.equal(decodeScore(c1).data.n, 0);
  s.recordScene('s01', 100, true, true); assert.equal(s.nextIndex(), 0);
});
test('works when localStorage throws', () => {
  const throwing = { getItem(){throw 1}, setItem(){throw 1}, removeItem(){throw 1} };
  const s = createState(throwing); s.register('A'); s.recordScene('s01', 70, false, false); assert.equal(s.score(), 70);
});
```

- [ ] **Step 2:** Run `npm test` and expect it to FAIL.
- [ ] **Step 3:** Implement `js/state.js`. Wrap every storage call in try/catch, so a throwing store behaves as no persistence.
- [ ] **Step 4:** Run `npm test` and expect it to PASS.
- [ ] **Step 5:** Commit: `feat: team state with resume`

### Task 5: Scene state machine

**Files:** Create `js/scene-run.js`, test `tests/scene-run.test.js`

**Interfaces:**
- Consumes: `spotPoints`, `FIX_POINTS`
- Produces: `createSceneRun(scene: {fix:{answer:number}}) => Run` with:
  - `.phase`, one of `'spot' | 'fix' | 'learn'`
  - `.clickHot(kind: 'correct'|'decoy') => {event:'wrong'|'spotted'|'revealed'|'ignored', points?:number}`. Correct in the spot phase gives `spotted` with `points = spotPoints(wrong,false)` and moves to `fix`. A decoy gives `wrong`, and the third decoy gives `revealed` with 30 and moves to `fix`. Anything outside the spot phase gives `ignored`.
  - `.chooseFix(i: number) => {event:'right'|'wrong'|'ignored', answer:number}`. Only the first call in the `fix` phase counts, and it moves to `learn`.
  - `.result() => {spot:number, fixed:boolean, clean:boolean}`, where `clean` = spotted without reveal.

- [ ] **Step 1: Write failing tests**

```js
const sc = { fix: { answer: 2 } };
test('clean spot + right fix', () => { const r = createSceneRun(sc);
  assert.deepEqual(r.clickHot('correct'), {event:'spotted', points:100});
  assert.equal(r.clickHot('correct').event, 'ignored');
  assert.equal(r.chooseFix(2).event, 'right'); assert.equal(r.chooseFix(0).event, 'ignored');
  assert.deepEqual(r.result(), {spot:100, fixed:true, clean:true}); assert.equal(r.phase, 'learn'); });
test('two wrong then correct = 50', () => { const r = createSceneRun(sc); r.clickHot('decoy'); r.clickHot('decoy');
  assert.equal(r.clickHot('correct').points, 50); });
test('third wrong reveals for 30, not clean', () => { const r = createSceneRun(sc);
  r.clickHot('decoy'); r.clickHot('decoy'); assert.deepEqual(r.clickHot('decoy'), {event:'revealed', points:30});
  assert.equal(r.phase, 'fix'); r.chooseFix(1); assert.deepEqual(r.result(), {spot:30, fixed:false, clean:false}); });
test('fix before spot ignored', () => assert.equal(createSceneRun(sc).chooseFix(2).event, 'ignored'));
```

- [ ] **Step 2:** Run `npm test` and expect it to FAIL.
- [ ] **Step 3:** Implement `js/scene-run.js`.
- [ ] **Step 4:** Run `npm test` and expect it to PASS.
- [ ] **Step 5:** Commit: `feat: scene state machine`

### Task 6: Scene content (16 scenes and the practice scene)

**Files:** Create `js/scenes.js`, test `tests/scenes.test.js`

**Interfaces:**
- Produces: `SCENES: Scene[]` (16, in the spec's table order) and `PRACTICE: Scene`, where
  `Scene = {id:'s01'..'s16'|'practice', title, domain:'1'..'5', domainName, objective:'2.2', topic, prompt, art:string, fix:{question, options:string[], answer:number}, why:string, answerKey:string}`.
  - `art` is an HTML string for a mock-up (email client, router admin page, terminal, photo frame, door scene and so on), built with HTML/CSS/inline SVG. Exactly one element has `data-hot="correct"`, and at least 2 have `data-hot="decoy"`. Every distinct visible item a player might reasonably click is marked as either correct or decoy.
  - `domainName` uses the SY0-701 names: 1 General security concepts, 2 Threats, vulnerabilities and mitigations, 3 Security architecture, 4 Security operations, 5 Security program management and oversight.
- The content comes from the spec's scene table: the spot, the correct fix and the domain/objective, with the objective numbers checked against the official SY0-701 objectives and corrected if needed. Wrong options are plausible. `why` is 1–2 plain sentences. `answerKey` is one line for the instructor. The practice scene is the "Free reindeer upgrade!" pop-up (the spot is the fake download button, the fix is to close it and not download, domain 2).

- [ ] **Step 1: Write failing tests**

```js
test('16 scenes, unique ids s01..s16', () => assert.deepEqual(SCENES.map(s=>s.id), Array.from({length:16},(_, i)=>'s'+String(i+1).padStart(2,'0'))));
for (const s of [...SCENES, PRACTICE]) test(`scene ${s.id} well-formed`, () => {
  assert.equal((s.art.match(/data-hot="correct"/g)||[]).length, 1);
  assert.ok((s.art.match(/data-hot="decoy"/g)||[]).length >= 2);
  assert.ok(s.fix.options.length >= 3 && s.fix.options.length <= 4);
  assert.ok(Number.isInteger(s.fix.answer) && s.fix.answer >= 0 && s.fix.answer < s.fix.options.length);
  assert.ok(['1','2','3','4','5'].includes(s.domain) && s.objective.startsWith(s.domain + '.'));
  for (const k of ['title','prompt','why','answerKey','topic','domainName']) assert.ok(s[k]?.trim(), k);
  assert.doesNotMatch(s.title + s.prompt + s.why + s.fix.question + s.fix.options.join(' '), /\b(flag|CTF|payload)\b/i);
});
test('answers not all in the same slot', () => assert.ok(new Set(SCENES.map(s=>s.fix.answer)).size >= 3));
```

- [ ] **Step 2:** Run `npm test` and expect it to FAIL.
- [ ] **Step 3:** Write `js/scenes.js`. Art classes are prefixed `sc-` and styled in `css/style.css` (create the file now if Task 7 hasn't).
- [ ] **Step 4:** Run `npm test` and expect it to PASS.
- [ ] **Step 5:** Commit: `feat: 16 scenes + practice scene`

### Task 7: Game page (sky, scene view, controller)

**Files:** Create `index.html`, `css/style.css`, `js/sky.js`, `js/scene-view.js`, `js/game.js`

**Interfaces:**
- Consumes: `createState`, `createSceneRun`, `SCENES`, `FIX_POINTS`, `MAX_SCORE`
- Produces: `renderScene(container: HTMLElement, scene: Scene, {onDone(result), scored=true}) => void` in `scene-view.js`. It is reused by the instructor briefing with `scored:false`, which hides points. It shows the prompt and art. Clicks are delegated: `closest('[data-hot]')` is checked, and anything else is ignored. A wrong click shakes the card (`.shake`, 400ms). Spotting or revealing adds `.found` to the correct element and shows the fix question with buttons. After the fix, the buttons show right/wrong and the learn card shows the domain/objective/topic and `why`, with a *Fly on* button that calls `onDone(run.result())`.
- Produces: `createSky(container: HTMLElement) => {flyTo(index:number, total:number): Promise<void>, land(): Promise<void>}` in `sky.js`. It draws the SVG Santa, sleigh and reindeer, twinkling stars, falling snow and parallax rooftops, plus a 16-stop route bar. `flyTo` animates about 2.5s, or 0s under `prefers-reduced-motion`. Snow and parallax are off under reduced motion.
- Game flow (`game.js`): no team gives the register screen (team name input plus *Take off*). Then, while `nextIndex() < 16` and not finished: `flyTo`, dim the sky, `renderScene`, `recordScene`, and continue. At the end it calls `land()` and shows the finish screen: team, score out of 2,400, fixes, time, the code in large monospace text and a *Copy* button (clipboard, with a "select and copy" fallback). The header shows the team, score, time and a *Finish now* link (confirm). The footer has a *Start over* link (confirm, then `reset()` and reload). If the state is already finished on load, it goes straight to the finish screen.

- [ ] **Step 1:** Build the three modules and `index.html` (title "Santa's Security Flight").
- [ ] **Step 2:** Run `npm test` and expect everything to still PASS.
- [ ] **Step 3: Browser check.** Serve with `python3 -m http.server 8765` and open `http://127.0.0.1:8765/` with Playwright MCP. Check:
  - There are no console errors (a favicon 404 is fine).
  - Register "Test <b>Elves</b>". The name shows literally, not bold.
  - On scene 1, click a decoy and see the shake. Click correct and the fix appears. Pick the right fix and the learn card shows; the score is 70+50.
  - Click the correct hotspot twice quickly; it scores once.
  - Reload mid-game; it resumes at scene 2 with the score at 120.
  - Clicking *Finish now* then confirming shows the finish screen with a code, and `decodeScore` on it is ok with `n:1`.
  - Take a screenshot at 1280×720 of the sky, a scene, and the finish screen.
- [ ] **Step 4:** Do a full run, clicking correct and the right fix on all 16. The final score is 2400 and the code decodes with `n:16, s:16, f:16`.
- [ ] **Step 5:** Re-run the check with reduced motion emulated (`browser_emulate_media` reducedMotion) and confirm the game is still playable.
- [ ] **Step 6:** Commit: `feat: game page`

### Task 8: Instructor page (briefing, projector URL, leaderboard, answer key)

**Files:** Create `instructor.html`, `js/instructor.js`. Modify `css/style.css` (slide styles).

**Interfaces:**
- Consumes: `renderScene`, `PRACTICE`, `SCENES`, `extractCodes`, `rankCodes`
- Produces: `escapeHtml(s: string) => string` exported from `js/instructor.js`, plus a test in `tests/instructor.test.js`. The test is `assert.equal(escapeHtml('<b>"x"&\'</b>'), '&lt;b&gt;&quot;x&quot;&amp;&#39;&lt;/b&gt;')`. Import guards keep the DOM wiring from running under Node (`typeof document !== 'undefined'`).
- Layout: three tabs, **Briefing**, **Projector** and **Leaderboard and answers**.
  - **Briefing:** the 8 slides from the spec section "Mission briefing", in that order and with that content. Use ←/→/Space/click to move, a slide counter, and a *Fullscreen* button (`requestFullscreen`). Slide 6 embeds `renderScene(el, PRACTICE, {scored:false, onDone: () => next slide})`. Slides 1 and 8 show the game URL.
  - **Game URL:** `new URL('./', location.href).href`, shown huge on slide 8 and on the Projector tab.
  - **Leaderboard:** a textarea and a *Rank teams* button. It renders a table of rank, team, score/2400, scenes, fixes, time (mm:ss) and status, plus a "Not counted" list for rejected codes with the reason. All text goes through `escapeHtml`.
  - **Answer key:** a collapsed `<details>` listing each scene's title, domain/objective/topic and `answerKey`.

- [ ] **Step 1:** Write the `escapeHtml` test, then run `npm test` and expect it to FAIL.
- [ ] **Step 2:** Implement the page and the module. Run `npm test` and expect it to PASS.
- [ ] **Step 3: Browser check.** Open `/instructor.html`. Check:
  - Click through all 8 slides, both with the arrow keys and by clicking.
  - Play the practice scene on slide 6, and confirm no points are shown.
  - The URL on slide 8 is `http://127.0.0.1:8765/`.
  - Paste the full-run code from Task 7, a code for team `<img src=x onerror=alert(1)>`, and a tampered code. The ranking is right, the evil name shows as text and no dialog fires, and the tampered code shows under "Not counted".
  - There are no console errors.
- [ ] **Step 4:** Commit: `feat: instructor page`

### Task 9: README and final end-to-end check

**Files:** Rewrite `README.md`.

- [ ] **Step 1:** Rewrite the README for the instructor. Cover what the game is; running a session (1 hour: 15 min briefing, about 40 min play, debrief; one computer per team; collecting codes); publishing on GitHub Pages (create a repo, push, Settings → Pages → deploy from `main` / root); and testing locally with `python3 -m http.server`. Include the scene list with Security+ topics, but **no answers** (the repo is public; answers live in the instructor page). Add a note that the classic version is in `classic/` and kept private.
- [ ] **Step 2:** Run `npm test` and expect all tests to PASS. Then `git ls-files | grep -c classic/` should print `0`.
- [ ] **Step 3: End-to-end check.** Run two teams in two browser contexts (one full run, one *Finish now* after 5 scenes). Paste both codes into the instructor leaderboard and confirm the ordering and values.
- [ ] **Step 4:** Commit: `docs: README for new game`
