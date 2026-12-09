# Santa's Security Flight

A Christmas security game for the CN6003 Computer and Network Security lab (third year), mapped to CompTIA Security+ (SY0-701).

Santa flies an animated route over the North Pole. Along the way, teams find security problems in **15 stops** and play **4 mini-games**. The route gets harder as it goes:

| Leg | What teams do | Then |
|---|---|---|
| 1. Leaving the North Pole | 5 warm-up stops: one problem each, and the question says where to look | **Firewall rush**: allow or block packets against a rule sheet, against the clock |
| 2. Over the cities | 5 stops with two problems each: raw email headers, a 200-line log hunt, a packet capture with a decoder, password hashes | **DDoS defence**: read the traffic monitor and place defences on a budget across 4 attack waves (1 minute to plan each one; waves 3 and 4 need two defences at once) |
| 3. The last chimneys | 5 harder stops: SQL injection in web logs, a broken certificate, Linux privilege escalation, building firewall rules, a tampered firmware update | **Network zones** (segment the network), then the finale, **Incident response** (ransomware, six decisions in order) |

Everything runs in the browser: no accounts, no installs, no database.

## Pages

| Page | Who uses it |
|---|---|
| `index.html` | Teams: the game. |
| `instructor.html` | You: briefing slides, the game address for the projector, the leaderboard and the answer key. Locked with your instructor PIN (only a fingerprint of it is stored in `js/pin.js`, which explains how to change it). The PIN keeps casual visitors out; it can't hide the answers the game itself needs, which a determined student could dig out of the game's code. |

## Running a session (one hour)

1. **Before class:** open `instructor.html` on the projector PC and do the rehearsal checklist below.
2. **Briefing, 10–15 minutes:** click through the 9 slides (arrow keys, or click the slide). Slide 7 is a practice stop: ask the room where the problem is, click it, and pick the fix together.
3. **Play, about 40 minutes:** the last slide shows the game address in large text. Each team opens it on **one computer**, types a team name and clicks *Take off*.
   - Most teams will not finish everything, and that is by design: rank by points.
   - Teams can click the route markers at the top to jump to any unfinished stop or mini-game and come back later; progress inside each is kept. Clicking a finished marker shows that part's answer and explanation.
   - Mini-games can be retried as often as teams like; the best attempt counts. Leaving a mini-game partway ends that attempt with the points earned so far.
   - Progress is saved as they go. A refresh, a closed tab or a crashed browser picks up exactly where the team left off. Refreshing never gives a retry: a mini-game interrupted by a reload ends with the points scored so far.
4. **Call time:** teams click *Finish now* (it keeps the points from the stop they are on) and paste their score code into the class chat.
5. **Rank:** open *Leaderboard*, paste in all the chat messages and click *Rank teams*. Highest score wins, and equal scores go to the faster team.
   - Every code carries a part-by-part breakdown. Codes that were edited, or claim numbers the game cannot produce, are listed under "Not counted" with the reason.
   - Codes that are possible but odd (finished faster than humanly possible, finished on another day, or from a computer whose saved game was edited) are ranked but marked **⚠ check**, with the reason below the table. Ask that team to show you their finish screen.
   - Rows marked ⚑ share a team name with another row: two teams picked the same name, or one team started over.
   - There is no server, so a determined student who reads the source could still forge a believable code. The checks make that hard; checking the top three teams' screens before announcing closes the gap.
6. **Debrief:** the *Answer key* lists all 19 parts with their Security+ objectives and answers.

To reuse a lab PC for another class, click *Start over* in the bottom corner of the game.

If anything ever goes wrong inside a stop or mini-game, the team sees "Something went wrong at this stop. Your points so far are saved." and a *Continue* button. The flight always carries on.

## Scoring

| | Points |
|---|---|
| Each problem found first time | 100 |
| After one / two wrong clicks | 70 / 50 |
| Shown after too many wrong clicks | 30 |
| Right fix (one try) | +50 in leg 1, +100 in legs 2 and 3 |
| Hint | −25% of that stop per hint |
| Skip | 0 for that part, with no way back |
| Mini-game retries | unlimited, best attempt counts |
| Firewall rush / DDoS defence / Network zones / Incident response | up to 300 / 400 / 400 / 500 |

**5,850 points maximum.**

Answers are deliberately not in this README, because the repository is public. They are in the instructor page's answer key.

## Instructor run sheet

- Open the instructor page from the **GitHub Pages address**, not from your own computer's address: otherwise the Go slide shows a red warning and an address students can't use. Unlock once with your PIN and keep that tab: a new tab asks again.
- A 1920×1080 projector is best. Slides also fit 1280×720.
- Clicker: Page Down and the arrow keys always work. On the practice slide, after the class has clicked, use Page Down (or click "Got it") to move on.
- Tell students: **Skip** gives a stop or mini-game 0, even points already scored in it. To come back later, click another marker on the route instead.
- Collecting codes: paste the chat into the *Leaderboard* box; the board updates as you paste. Before announcing, read the yellow "Worth a look" box and "Not counted", and ask flagged teams to show their finish screen. "Two different codes for this one run" means one was edited.
- Projecting the results: click **Show results only**. The answers are on their own *Answers* tab: open it only for the debrief.

## Rehearsal checklist (do this before every session)

- [ ] Play the first few stops and one mini-game on an actual lab PC, in **each browser the lab has** (Chrome, Edge, Firefox).
- [ ] Open `instructor.html` on the projector at full screen. Check the slides and the game address are readable from the back of the room.
- [ ] Paste the score code from your test run into the leaderboard and check it ranks.
- [ ] Click *Start over* on every PC you tested on, so students start fresh.
- [ ] If you edited anything, run the automated tests (below) before class.

## Publishing on GitHub Pages

1. Create a repository on GitHub and push this folder to it: `git remote add origin …`, then `git push -u origin main`.
2. In the repository, go to **Settings → Pages**, choose **Deploy from a branch**, select branch `main` and folder `/ (root)`, and save.
3. After a minute the game is live at `https://<your-username>.github.io/<repo-name>/`, with the instructor page at `…/instructor.html`.

The game must be opened from a web address, not by double-clicking the file, because it uses JavaScript modules.

## Testing

```bash
python3 -m http.server 8000      # then open http://localhost:8000/ and /instructor.html

npm install                      # once: installs Playwright (used for tests only, never by the game)
npx playwright install chromium firefox webkit
npm test                         # unit tests: every scoring rule, plus random-play tests for every stop and mini-game
npm run test:e2e                 # plays the whole game in Chromium, Firefox and WebKit
npm run test:all                 # both
```

The browser tests include:

- a perfect run (exactly 5,850)
- an everything-skipped run
- an everything-wrong run
- a refresh in the middle of every one of the 19 parts
- *Finish now* at several points
- a reduced-motion run
- a small-window check

They fail on any JavaScript error.

## The classic version

The earlier CTF-style version of this challenge (flags, QR codes, file forensics) is kept in `classic/`. That folder is excluded from git, so its answers and passphrase are never published.
