# Santa's Security Flight: design

Date: 2026-12-09
Status: approved by the instructor, 2026-12-09

## Intent and the why

The existing Secure Santa CTF (`secure-santa-ctf.html`) works, but it is too complicated. It relies on
real tools such as DevTools, hex editors, hash crackers and CyberChef. It uses CTF jargon ("flags"), and it
involves printing QR codes and passing files around. The instructor wants a game for the CN6003 Computer and
Network Security lab that is **easy and fun to join**, while still teaching a **good range of security issues
tied to CompTIA Security+**.

The new game: Santa flies across an animated night sky and runs into security problems. Students **spot**
each problem for points, then **fix** it for bonus points. A short card ties each one to its Security+ topic.

## Goals

- A team can go from typing the URL on the projector to playing in under 30 seconds: no install, no account, no file.
- **One computer per team** (lab PC or laptop). The team plays together and gets one score code.
- About 16 scenes covering the same breadth as the old challenges (see the scene list).
- Every scene names its Security+ (SY0-701) domain and topic, and explains the issue in one or two sentences.
- Built for computers with a mouse, at 1280×720 and up, in current Chrome, Edge, Safari and Firefox. Phones are not a
  target, but the page should not break on a tablet.
- Hosted on GitHub Pages: static files only.
- The instructor can rank teams at the end without any server.

## Non-goals

- No database, backend or live leaderboard (the instructor chose this).
- No real hacking tools, downloads, decoding or typing of answers. Every interaction is a click.
- No printed or physical parts.
- Not cheat-proof. Answers live in the page's JavaScript, so a student who reads the source can find them. This is
  acceptable for a classroom game (if anything, it is on-theme).

## Anti-goals (failure even if it technically works)

- Students need an instructions page, or the instructor has to explain it for more than a minute.
- A wall of text in any scene. Scenes should be visual: you look at the picture and find the problem.
- Jargon with no explanation (no "flag", "CTF" or "payload" in the student-facing UI).
- Art that copies an existing game or character. Santa, the reindeer and all scenes are original, drawn in SVG/CSS.

## Approaches considered

1. **GitHub Pages and Firebase, with a live leaderboard.** The most exciting option, but it needs a Google account and
   setup. **Rejected by the instructor** ("keep it simple, no DB").
2. **One HTML file handed out, one PC per team (like the old game).** No hosting, but there's a file to distribute
   and a link is easier than handing out files. Superseded.
3. **GitHub Pages, static, with score codes (chosen).** Each team opens the link shown on the projector, on one
   computer per team. At the end each team gets a short score code and sends it to the instructor, who pastes
   the codes into an instructor page that ranks them. It needs no accounts and keeps working if one device drops.

## How it plays

1. **Join.** The projector shows the instructor page with the game URL in very large text. Each team types it into
   one computer, enters a team name and clicks *Take off*. The clock starts.
2. **Fly.** Santa's sleigh flies over a scrolling, parallax night sky (stars, snowy rooftops, moon). A progress bar
   along the top shows the route: 16 stops, one per scene.
3. **Scene.** At each stop the sky dims and a scene card opens. It is an illustrated mock-up of something in Santa's
   world (an inbox, a router admin page, a log, a photo, the workshop door), with a one-line prompt like
   *"Something in this email is off. Click it."*
4. **Spot (up to +100).** The team clicks the problem area. There is one correct hotspot per scene, and possibly a
   few decoy hotspots. Spot points depend on wrong clicks before the correct one: 0 wrong clicks gives 100, 1 gives 70,
   2 gives 50. A third wrong click auto-highlights the problem and awards 30, so nobody gets stuck. A wrong click shakes
   the card. Clicks on empty background don't count as wrong.
5. **Fix (+50 bonus).** Three or four answer buttons ask how to fix it. One try: correct gives +50, wrong gives 0
   and shows the right answer.
6. **Learn.** A card shows the Security+ domain and topic, and a one or two sentence "why it matters". *Fly on*
   returns to the sky, and Santa continues to the next stop.
7. **Finish early.** A *Finish now* button is always available, behind a confirm step. It ends the run with the
   scenes played so far, so teams still mid-route when time is called can get a code.
8. **Finish.** After the last scene (or *Finish now*) Santa lands on a rooftop and the screen shows the team's score, scenes fixed,
   time taken, and the **score code** with a *Copy* button. The code is also shown large enough to read out or
   photograph.

The maximum score is 16 × 150 = 2,400. Ties go to the shortest total time.

The scenes are played in a fixed order, which keeps it simple and fair. Progress is saved in `localStorage` after every
scene, so a refresh or a closed tab resumes where the team left off. A small *Start over* link (with a confirm step)
clears it.

## Scenes (16)

| # | Scene | Spot (click this) | Fix (correct answer) | Security+ SY0-701 |
|---|---|---|---|---|
| 1 | Santa's inbox | Sender `it-support@northpo1e-helpdesk.xyz` | Report it as phishing, don't click | 2.2 Social engineering (phishing) |
| 2 | USB stick in the stable | USB labelled "Naughty list 2026 – CONFIDENTIAL" | Hand it to IT, never plug it in | 2.2 Social engineering (baiting) |
| 3 | Workshop door | Stranger walking in behind an elf | Badge check, one person per swipe | 1.2 Physical security (tailgating) |
| 4 | Elf's desk | Sticky note with password on monitor | Password manager plus MFA | 4.6 Identity and access management |
| 5 | Santa's laptop | Unlocked screen, Santa away | Lock screen and auto-lock policy | 4.1 Secure baselines / hardening |
| 6 | Router admin page | Login still `admin` / `admin` | Change default credentials | 2.3 Vulnerabilities (default config) |
| 7 | Workshop Wi-Fi settings | Security set to WEP | Use WPA3 | 4.1 Wireless security |
| 8 | Network sniffer | Telnet packet showing `PASS Sn0wfl4ke!` | Replace Telnet with SSH | 3.2 Secure protocols |
| 9 | Login log | 300 failures from 203.0.113.66, then success | Account lockout, block IP, MFA | 4.9 Indicators (brute force) |
| 10 | Password database | `santa : 3d4fe7a0…` (unsalted MD5) | Salted slow hash (bcrypt/Argon2) | 1.4 Cryptography (hashing) |
| 11 | "Secret" message | `TlB7c2VjcmV0fQ==` labelled "encrypted" | Use real encryption (AES); Base64 is just encoding | 1.4 Cryptography (encoding ≠ encryption) |
| 12 | Naughty-or-Nice search | Search box containing `' OR 1=1 --` | Parameterised queries / input validation | 2.3 Application attacks (SQL injection) |
| 13 | Workshop web page source | `<!-- admin pw: tinsel123 -->` comment | Remove secrets from client-side code | 2.3 Application vulnerabilities |
| 14 | Toy-order form | Hidden field `role=elf` changed to `santa` | Server-side authorization checks | 2.3 Application vulnerabilities |
| 15 | Port scan of sleigh server | Port 21 running `vsftpd 2.3.4` | Patch / update; close unused ports | 4.3 Vulnerability management |
| 16 | Gift-list server | Ransom note "Pay 50 BTC or no Christmas" | Restore from offline backup, isolate host | 3.4 Resilience and recovery (backups) |

The domains use SY0-701 numbering: 1 General security concepts, 2 Threats, vulnerabilities and mitigations,
3 Security architecture, 4 Security operations, 5 Security program management. The builder should confirm each
objective number against the official SY0-701 objectives list and correct any that don't match. The topic matters more
than the exact sub-number.

Scene content (wrong fix answers, decoy hotspots, "why it matters" text) is left to the builder, following these
rules: wrong answers must be plausible, not silly, and the explanations must use plain language a first-time student
would understand.

## Mission briefing (presented by the instructor)

The session is about one hour: a **10–15 minute briefing**, about **40 minutes of play**, then a short debrief.

The briefing is a slide show inside `instructor.html` that the instructor clicks through on the projector
(arrow keys / click, plus a fullscreen button). It needs no extra files. There are 6–8 slides:

1. **Title:** "Santa's Security Flight", the North Pole SOC, and the date.
2. **The story:** it's 23 December, and the Krampus Collective has been probing every North Pole system. Santa
   is about to fly, and your team is his security crew.
3. **How to play:** one computer per team, open the URL, enter a team name, take off. At each stop, click the
   problem, then pick the fix.
4. **Scoring:** spot = up to 100, fix = +50, wrong clicks cost points, ties go to the fastest time. *Finish now*
   gives a code at any time.
5. **What you'll meet:** the Security+ domains the scenes cover, as a simple visual (social engineering,
   physical, passwords and identity, network, crypto, web apps, vulnerabilities, recovery).
6. **Practice scene (live):** a 17th, non-scoring scene embedded in the slide (for example a "Free reindeer
   upgrade!" pop-up). The instructor asks the room where the problem is, clicks it, then picks the fix. It shows
   the exact spot → fix → learn flow students will see. It reuses the game's scene component.
7. **Rules of engagement:** work as a team, don't sabotage other teams, and reading the page source counts as
   cheating, though it is a fine security lesson.
8. **Go:** the game URL in huge text, and "The clock starts when you click Take off."

After the briefing, the instructor page switches to its projector view (URL) and leaderboard.

## Score code and instructor page

- **Score code** format: `SANTA-` plus a URL-safe Base64 payload plus `-` plus a short checksum. The payload holds
  the team name, score, scenes played, number of spots, number of fixes, total time, and finish timestamp. The checksum is a hash
  of the payload with a fixed salt, so casual edits show as "tampered". This is light protection, not real security
  (the salt is in the source), and the same is true of the old game.
- **`instructor.html`**:
  - A **Briefing** button opens the slide show (see Mission briefing).
  - The top half is a **projector view**: the game title and the game URL in very large text (worked out from
    `location`, so it works on any GitHub Pages URL). There's no QR code, since teams play on computers.
  - Below that is a **leaderboard box**: paste score codes (one per line, or mixed with chat text, extracting
    anything that matches `SANTA-…`). *Rank* shows a table (rank, team, score, fixes, time, valid/tampered), sorted by
    score and then by time. Duplicates of the same team keep the highest valid score.
  - There is no passphrase. The instructor page holds nothing secret worth protecting, since the answers are in the
    game anyway.
  - A link to an **answer key** (`answers.html` or a collapsible section) lists each scene, its answer and its
    Security+ topic, for the instructor's debrief.

## Look and feel

- A dark navy night sky, warm gold and red accents, white snow. It should be festive but readable on a projector.
- Santa, the sleigh and the reindeer are original, simple flat SVG illustrations, animated with CSS/JS (bobbing
  flight, twinkling stars, falling snow, parallax rooftops). Respect `prefers-reduced-motion`: keep scene logic, and
  drop parallax and snow.
- Comfortable click targets and text that's readable from a little distance, since 3–5 people share one screen.
- Light sound effects are optional and **off by default**, with a mute toggle. (Builder's call whether to include them.)

## Constraints

- Static files only, deployable to GitHub Pages from the repository root. No build step needed to run it. Plain HTML,
  CSS and JavaScript with no framework and no CDN dependencies (lab networks may block CDNs).
- Works offline once loaded, so a Wi-Fi drop mid-game doesn't stop play.
- No tracking, analytics or external requests.

## Files

- `index.html`: the game (may load `game.js`, `scenes.js` and `style.css` alongside it; builder's call).
- `instructor.html`: the briefing slides, the projector URL, the leaderboard and the answer key.
- The old game (`secure-santa-ctf.html`, `src/`) moves unchanged into `classic/`, which is **listed in `.gitignore`**
  so it is never published. A public GitHub Pages repo would otherwise expose its flags and instructor passphrase.
  The README is rewritten for the new game, with no old flags in it.
- The project is not yet a git repository. Deployment (git init, push, enable Pages) is a step to do with the
  instructor and is not part of the build.

## Decided by the instructor

- An animated flying Santa who runs into security issues. Students spot them for points and solve them for extra points.
- A broad range of challenges like the original, tied to CompTIA Security+.
- Hosted on GitHub Pages, with no database and no live leaderboard.
- One device per team, played on a computer, not on phones.
- A one-hour session that opens with a 10–15 minute mission briefing, which the instructor presents from the
  projector as slides inside the instructor page.

## Calls made by the designer (open to change)

- Scoring: spot 100/70/50 by wrong clicks, auto-reveal for 30 on the third wrong click, fix +50 with one try.
- A *Finish now* button, so unfinished teams still get a code. The score code records how many scenes were played.
- The old game is kept out of the public repo (`classic/` is gitignored).
- 16 scenes in a fixed order, with the list above.
- Team name only (no member list), and progress saved in the team's browser.
- About 40 minutes of play (roughly 2.5 minutes per scene). Scenes are single-picture and focused, not multi-step.
- The briefing slide content and the practice scene listed above.
- Score codes copied by students and pasted by the instructor. No passphrase on the instructor page.

## Left to the builder

- The exact visuals and animation of each scene, decoy hotspots, wrong-answer wording, and explanation text.
- The file split, the code structure and the checksum algorithm (anything small, such as the existing inline SHA-256).
- Whether to add sound.
