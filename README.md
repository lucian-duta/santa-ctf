# Santa's Security Flight

A Christmas security game for the CN6003 Computer and Network Security lab, mapped to CompTIA Security+ (SY0-701).

Santa flies across an animated night sky and stops at 16 places on his route. Each stop has one security problem hidden in a picture. Teams **click the problem** for up to 100 points, then **pick the fix** for 50 more. A short card then explains the issue and names its Security+ objective.

It runs entirely in the browser: no accounts, no installs, no database.

## Pages

| Page | Who uses it |
|---|---|
| `index.html` | Teams. The game itself. |
| `instructor.html` | You. Briefing slides, the game address for the projector, the leaderboard and the answer key. |

## Running a session (about one hour)

1. **Before class:** open `instructor.html` on the projector PC.
2. **Briefing, 10–15 minutes:** click through the 8 slides (arrow keys, or click the slide). Slide 6 is a practice stop: ask the room where the problem is, click it, and pick the fix together.
3. **Play, about 40 minutes:** the last slide shows the game address in large text. Each team opens it on **one computer**, types a team name and clicks *Take off*. Progress is saved in that browser, so a refresh or closed tab picks up where the team left off.
4. **Call time:** teams that haven't finished click *Finish now*. Every team gets a score code, which they paste into the class chat.
5. **Rank:** open *Leaderboard and answers*, paste in all the messages, and click *Rank teams*. Highest score wins, and ties go to the faster team. Codes edited after they were issued are listed under "Not counted".
6. **Debrief:** the *Answer key* section lists every stop with its Security+ objective and answer.

To reuse a lab PC for another team, click *Start over* in the bottom corner of the game.

## Scoring

| | Points |
|---|---|
| Spot it first time | 100 |
| After one wrong click | 70 |
| After two wrong clicks | 50 |
| Third wrong click: the problem is shown | 30 |
| Right fix (one try) | +50 |

16 stops, 2,400 points maximum.

## The stops

| # | Stop | Security+ topic |
|---|---|---|
| 1 | Santa's inbox | 2.2 Phishing |
| 2 | Something in the stable | 2.2 Removable media and baiting |
| 3 | The workshop door | 1.2 Physical security |
| 4 | Elf Pepper's desk | 4.6 Identity and access management |
| 5 | Santa's office | 5.6 Security awareness |
| 6 | Workshop router settings | 2.5 Hardening |
| 7 | Workshop Wi-Fi | 4.1 Wireless security |
| 8 | Network traffic | 4.5 Secure protocols |
| 9 | Login log | 2.4 Indicators of malicious activity |
| 10 | Password database | 1.4 Hashing and salting |
| 11 | The "secret" message | 1.4 Encoding vs encryption |
| 12 | Naughty-or-Nice search | 2.3 Web vulnerabilities |
| 13 | Workshop website source | 2.3 Secrets in client code |
| 14 | Toy order form | 4.1 Server-side validation |
| 15 | Sleigh server scan | 4.3 Vulnerability management |
| 16 | Gift-list server | 3.4 Resilience and recovery |

Answers are deliberately not in this README, because the repository is public. They're in the instructor page's answer key.

## Publishing on GitHub Pages

1. Create a new repository on GitHub and push this folder to it (`git remote add origin …`, then `git push -u origin main`).
2. In the repository, go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. After a minute the game is live at `https://<your-username>.github.io/<repo-name>/`, and the instructor page is at `…/instructor.html`.

The game must be opened from a web address, not by double-clicking the file, because it uses JavaScript modules.

## Testing locally

```bash
python3 -m http.server 8000
# game:       http://localhost:8000/
# instructor: http://localhost:8000/instructor.html
npm test   # unit tests for scoring, score codes, leaderboard, progress and scene rules (Node 20+)
```

## Note on honesty

Everything runs in the browser, so a determined student can find the answers in the page source, and the score code check only catches casual edits. The briefing's rules slide says digging through the source counts as cheating.

## The classic version

The earlier CTF-style version of this challenge (flags, QR codes, file forensics) is kept in `classic/`. That folder is excluded from git so its answers are never published.
