# Santa's Security Flight v2: harder, longer, with mini-games

Date: 2026-12-09
Status: approved by the instructor, 2026-12-09
Builds on: `2026-12-09-santa-flight-design.md` (v1, built and working). Everything in v1 stays unless this document changes it.

## Intent and the why

v1 works and looks right, but it's **too easy and too short**: someone who knows the material finished it in **6 minutes**. The players
are **third-year** Computer and Network Security students, and play time is about **40 minutes** inside a one-hour session (the
15-minute briefing is unchanged). The instructor wants the game to **get harder as it goes**, with **interactive mini-games** between
stops (example given: Santa's website is under DDoS and you drag the protections into place), and every part still tied to
CompTIA Security+ SY0-701.

The difficulty has to come from **thinking**, not from tools or setup. The instructor's original CTF was rejected as too complicated,
so everything stays inside the page.

## Goals

- A strong team only just finishes in about 40 minutes; an average team gets through most of it. A knowledgeable solo player
  should need 25 minutes or more.
- Three legs of rising difficulty, with a mini-game after each leg and a final mini-game at the end: 15 stops and 4 mini-games.
- Third-year-level analysis in the later legs: raw email headers, log hunting, packet captures, certificates, Linux permissions,
  firewall rule order and hash verification.
- Paid hints and a skip on every stop, so no team is stuck for long.
- Still one computer per team, a static GitHub Pages site, a score code at the end, and the same instructor leaderboard.

## Non-goals (unchanged from v1, plus)

- No downloads, external tools or typing of free-text answers. Every answer is clicking, dragging, choosing or ordering. A filter box
  in the log stop is allowed, because it is a search tool, not an answer.
- No server, database or live leaderboard.
- Not cheat-proof. Answers live in page JavaScript. **Refreshing must never be a way to retry**: that is a real exploit in a
  competitive room, and v1 already closed it for stops.

## Anti-goals

- Hard because it is confusing. Every stop must say clearly what kind of thing to find ("find the 3 problems"), even when it no
  longer says where.
- Mini-games that reward clicking everything. Each must have a cost for wrong actions (budget, health, spread or points).
- Drag-and-drop that only works with a mouse drag. Every drag also works by **clicking the item, then clicking the target**, which
  is easier on a projector and better for accessibility.
- Losing the warm-up. Leg 1 stays gentle so every team gets going.

## Approaches considered

1. **Extend the v1 engine (chosen).** New stop types, hints and skip in the existing scene view, plus four mini-game modules that
   share the sky, state, scoring, resume and score codes. Reuses tested code.
2. A game framework such as Phaser. Rejected: a large dependency to bundle without a CDN, overkill for drag/click games, and it
   would redo the working v1.
3. Mini-games as separate pages. Rejected: passing progress, time and score between pages is where refresh and score bugs come back.

## Structure and difficulty curve

| Part | Content | How it gets harder | Approx. time (strong team) |
|---|---|---|---|
| Leg 1: Leaving the North Pole | 5 stops (from v1) | One problem; the prompt says where to look | 5 min |
| Mini-game 1 | **Firewall rush** | Speed increases | 1.5 min |
| Leg 2: Over the cities | 5 stops | **Two** problems per stop; the prompt names the kind of thing only; analysis panels appear | 12 min |
| Mini-game 2 | **DDoS defence** | Waves need different defences on a budget | 4 min |
| Leg 3: The last chimneys | 5 stops | **Three** problems or a multi-step task; no hint where to look; heavier analysis | 15 min |
| Mini-game 3 | **Network zones** | Placement plus allowed flows | 4 min |
| Mini-game 4 (final) | **Incident response** | Sequenced decisions; wrong moves spread the infection | 4 min |

The route bar shows 19 markers, with mini-games drawn larger. Leg changes get a short title card in the sky ("Leg 2: Over the cities"),
which is part of the flight animation.

## Scoring

### Stops

- **Finding a problem:** each problem is scored by the wrong clicks made since the last problem found: 100 / 70 / 50. A third wrong
  click reveals the next unfound problem for 30. In the two log-hunting stops (s08, s11), where every line is clickable, the reveal
  comes after the **sixth** wrong click (the points still drop 100 / 70 / 50 / 30 after 0 / 1 / 2 / 3+ wrong clicks). Repeat clicks on
  the same decoy count once (as in v1).
- **A problem can have more than one hotspot.** For example, the certificate's signature-algorithm and key-size fields are both
  "weak cryptography". Clicking any hotspot of a problem finds it; the others then go inert (no wrong click).
- **Fix:** +50 in leg 1, +100 in legs 2 and 3. One try.
- **Analysis stops that aren't "find the problems"** (rule builder, hash check, ordering) have their own scoring, given per stop
  below, with the same maximum as other stops in their leg.
- **Maximum per stop:** leg 1 is 150, leg 2 is 300, leg 3 is 400.

### Hints and skip

- Every stop has hints: **1 in leg 1, 2 in legs 2 and 3**. Each hint is a short nudge, revealed one at a time. **Each hint used takes
  25% off that stop's final score** (two hints means half), rounded to the nearest whole point. The deduction is shown on the hint
  button before it is clicked.
- **Skip** is on every stop and every mini-game, behind a confirm step. **It scores 0 for that part, including any points already
  earned on it** (the instructor's rule: a skip gives no points), and the team cannot return to it.
- Mini-games have no hints: each starts with a short instruction card instead.

### Mini-games

| Mini-game | Max |
|---|---|
| Firewall rush | 300 |
| DDoS defence | 400 |
| Network zones | 400 |
| Incident response | 500 |

**Maximum total: 750 + 1,500 + 2,000 + 1,600 = 5,850.** Ties go to the shorter total time.

## Leg 1: warm-up (5 stops, reused from v1 unchanged except hints)

s01 phishing inbox, s02 USB in the stable, s03 tailgating, s04 sticky-note password, s05 unlocked laptop. Each gains 1 hint.

## Mini-game 1: Firewall rush (Security+ 4.5, firewall rules and implicit deny)

- **Layout:** a rule sheet on the left, always visible:
  1. Allow TCP 443 to web (10.0.1.10) from anywhere
  2. Allow TCP 22 to sleigh (10.0.2.20) only from 10.0.0.0/24
  3. Allow UDP 53 to dns (10.0.1.53) from 10.0.0.0/8
  4. Block TCP 23 everywhere
  5. Everything else: block
- **Play:** packets slide in from the right as labelled cards (protocol, source IP, destination IP, port). The team clicks
  **Allow** or **Block**, or presses A or B. There are 24 packets in 75 seconds, and they speed up. About a third are attacks or
  policy violations; some are tricky (SSH from 10.0.3.5, which is outside 10.0.0.0/24; DNS over TCP; 443 to the wrong host).
- **Points:** +15 per right call; −10 per wrong block of legitimate traffic; −20 per attack let through ("breach"), which flashes the
  screen red. A packet that reaches the wall unanswered is a **miss**: 0 if it was legitimate, and −20 (a breach) if it was an
  attack. Doing nothing therefore scores 0. The running score is clamped to 0–300 (24 × 15 = 360 is possible, so a near-perfect run
  hits the cap). The score only ever builds up from packets already decided, so a refresh can't keep points that weren't earned.
- **End card:** shows every misjudged packet with the rule that decides it.

## Leg 2: analysis begins (5 stops, 2 problems each unless noted, 2 hints each)

| # | Stop | The two problems | Fix question (one try, +100) | Security+ |
|---|---|---|---|---|
| s06 | Router admin, all settings on one page | Admin login `admin/admin` (factory default) **with remote admin from the internet switched on** (one problem; both rows are hotspots of it); Wi-Fi security WEP. Decoys: firmware (current), UPnP off, firewall on, DNS servers | Which plan fixes this router? "Set a strong unique admin password, turn off remote admin, switch Wi-Fi to WPA3" (other options fix only part, or the wrong thing) | 2.5 Hardening / 4.1 Wireless |
| s07 | Raw email headers (a "View original" panel) | The **look-alike envelope domain** `Return-Path: <bounce@northpo1e-helpdesk.xyz>` behind `From: IT <it@northpole.np>`; and `Authentication-Results: spf=pass smtp.mailfrom=northpo1e-helpdesk.xyz; dkim=none; dmarc=fail (p=none) header.from=northpole.np` (DMARC failed but the policy only monitors). Decoys: Received lines, Message-ID, Date, MIME-Version, Subject. The "spf=pass" part is part of the DMARC hotspot, and the brief notes that SPF passing for the attacker's own domain proves nothing | Which change would have stopped it at the gateway? Set northpole.np's DMARC policy to p=reject | 4.5 Email security (SPF/DKIM/DMARC) |
| s08 | Log hunt: 200-line auth.log with a **filter box** (live text filter) and line numbers | Prompt: "The attacker got in. Find the line where they got in, and the line showing what they did next." 2 finds: the **successful** login `Accepted password for jingle from 203.0.113.66` hidden after a burst of failures, and the follow-up `sudo: jingle : COMMAND=/bin/bash`. Every other line is clickable noise (including the failures, which show the attempt, not the break-in) | Best next step: disable jingle's account, block the IP, check what was run as root | 4.9 Log data / 2.4 Indicators |
| s09 | Packet capture list plus a **decoder panel** (Base64 / hex to text) | Telnet packet with `PASS Sn0wfl4ke!`; HTTP packet with `Authorization: Basic c2FudGE6Y2hyaXN0bWFz`. Clicking the HTTP packet opens "What is Santa's password?" with 4 options (needs the decoder; answer `christmas`). The second find only counts once the password is chosen correctly; each wrong password counts as a wrong click for that find (so 100/70/50, then revealed for 30). No extra points, so the maximum stays 300 | Replace Telnet with SSH and HTTP with HTTPS | 4.5 Secure protocols (cleartext credentials) |
| s10 | Password database (5 users: santa, tinsel, sprocket, jingle, holly) | Problem 1: santa's row, `MD5, salt: none`. Problem 2: **tinsel and sprocket have identical hashes** (`SHA-1, salt: none`, so they share a password). Either row finds problem 2, and the other then goes inert. Decoys: jingle (bcrypt, salted) and holly (Argon2id, salted) | Move everyone to a salted slow hash (bcrypt/Argon2) and force password resets for santa, tinsel and sprocket | 1.4 Hashing and salting |

## Mini-game 2: DDoS defence (Security+ 2.4 indicators, 3.2 resilient architecture)

- **Layout:** a network path across the screen: **Internet → [Edge slot] → [Perimeter slot] → [Proxy slot] → Santa's web
  server**, with a server health bar of 100. Traffic is animated as flowing particles, coloured by type.
- **Slots:** each slot holds **one** card. Cards stay in place from wave to wave, and can be removed (full refund) or swapped only
  during planning.
- **Budget:** 10 sleigh-coins. The cards describe what they do **in this game's simplified model**, and each wave is stopped by
  exactly one card:

  | Card | Cost | Slot | In this game it stops |
  |---|---|---|---|
  | Upstream scrubbing (ISP) | 4 | Edge | UDP / amplification floods (wave 1) |
  | Rate limiting per source IP | 2 | Perimeter | floods from a few very noisy IPs (wave 3) |
  | WAF | 3 | Perimeter or Proxy | malicious request patterns such as SQL injection or XSS. No wave here: it's a plausible distractor |
  | SYN cookies | 1 | Proxy | SYN floods (wave 2) |
  | Reverse proxy with timeouts | 2 | Proxy | Slowloris slow connections (wave 4) |
  | Bigger server | 5 | any | nothing: pure distractor ("more capacity doesn't stop a flood") |

- **Waves** (about 25 seconds each, with a 20-second planning phase before each that can be ended early):
  1. UDP amplification (NTP/DNS reflection)
  2. SYN flood (thousands of half-open connections)
  3. HTTP GET flood from 40 IPs, each sending around 500 requests a second
  4. Slowloris (hundreds of connections sending headers very slowly)

  Before each wave the **traffic monitor** shows the indicators for the coming wave: packet rate, protocol mix, half-open
  connection count, requests per IP, and connection durations.
- **Solving it:** the intended solution is scrubbing + SYN cookies, then rate limiting, then swap SYN cookies out (refund 1) for
  the reverse proxy (2). That costs at most 8 coins, so there is room for one mistake.
- **Damage:** a wave counts as **stopped** if its card was in place when the wave began. An unstopped wave costs 35 health
  (health starts at 100), animated as traffic hitting the server.
- **Points, which only build up wave by wave:** 100 for a stopped wave, 25 for a wave survived but not stopped. The maximum is 400.
  If health reaches 0, the server is down and the game ends with the points so far. A refresh during a wave ends the game with the
  points from finished waves only.

## Leg 3: no hints on where to look (5 stops, 2 hints each)

| # | Stop | Task | Scoring (max 400) | Security+ |
|---|---|---|---|---|
| s11 | Web server access log (40 lines) plus the site's error page | Find 3: the `UNION SELECT` request in the access log; the `' OR '1'='1` login request; the error page showing the stack trace and database version (information disclosure). Fix: parameterised queries plus generic error pages | 3 finds (100/70/50/30 each) + fix 100 | 2.3 Web vulnerabilities (SQLi) |
| s12 | Certificate viewer for `sleigh-portal.northpole.np` | Find 3 problems: subject/SAN `*.northpo1e.np` (name mismatch); valid to `2025-12-01` (expired); weak cryptography, which is one problem with two hotspots (signature algorithm `sha1WithRSAEncryption`, public key `RSA 1024 bit`). Decoys: issuer `North Pole Internal CA` (legitimate), serial, valid-from, key usage. Fix: reissue from the internal CA for the correct name, with SHA-256 and a 2048+ bit key | 3 finds + fix 100 | 1.4 PKI / certificates |
| s13 | Linux box: a `/etc/sudoers` excerpt and an `ls -l` listing | Find 3 privilege-escalation paths: `elf ALL=(ALL) NOPASSWD: /usr/bin/vim` (shell escape); `-rwxrwxrwx root /etc/cron.daily/backup.sh` (world-writable root cron); `-rwsr-xr-x root /usr/bin/find` (SUID find). Decoys: normal sudo lines and files. Fix: least privilege (remove the entries, fix permissions) | 3 finds + fix 100 | 2.5 Least privilege / 4.1 Hardening |
| s14 | **Firewall rule builder** | Brief: SSH brute force from 198.51.100.0/24; Santa's admin PC 10.0.0.5 must still SSH to the sleigh server; nothing else should reach port 22. The rule list holds **up to 3** rules, first match wins, and a fixed last line reads "(default) Block everything". Rule cards: A `Allow 10.0.0.5 → 22`, B `Block 198.51.100.0/24 → 22`, C `Allow any → 22`, D `Block 10.0.0.0/8 → 22`, E `Allow 10.0.0.0/24 → 22`. **Test** runs 4 connections (Santa 10.0.0.5, attacker 198.51.100.7, elf PC 10.0.0.77, random internet host 192.0.2.50) and shows allowed or blocked for each. A list **passes** when Santa is allowed and the other three are blocked. Passing lists include [A], [A,B], [B,A], [A,D] and [A,B,D]; failing ones include [D,A] (blocks Santa), any list with C, and any with E before a block for 10.0.0.77 | Submit once: 400 if it passes, 0 if not; the first Test is free and each further Test costs 50 (at most 3 Tests) | 4.5 Firewall rules / ACL order |
| s15 | Toy-firmware update page | Published SHA-256 vs the hash computed for the downloaded file, shown as two 64-character strings that differ in 2 characters in the middle; plus a "signature: not verified" line. Find 2 (the differing hash segment, the unverified signature), plus an extra find: the download URL is plain `http://` from a mirror domain. Fix: don't install; get it from the vendor over HTTPS and verify the signature | 3 finds + fix 100 | 2.2 Supply chain / 1.4 Hashing |

## Mini-game 3: Network zones (Security+ 3.2 segmentation, 1.2 zero trust)

- **Part 1, placement (250):** 10 device cards must be dragged into 5 zones: **Internet-facing (DMZ)**, **Staff**,
  **Workshop machines (OT)**, **Guest Wi-Fi** and **Payments**.
  - Devices and their zones: public website (DMZ), mail relay (DMZ), VPN gateway (DMZ), Santa's laptop (Staff), elf PCs (Staff),
    printer (Staff), toy-assembly robots (OT), robot controller (OT), visitor phones (Guest), card-payment server (Payments).
  - CCTV was dropped because it is disputable without an IoT zone.
  - Each right placement is worth +25. A wrong one at **Check** is shown in red and can be moved once more, for +10.
- **Part 2, flows (150):** a 5×5 grid of which zone may start connections to which. Toggle allow or deny for 6 highlighted pairs,
  exactly: Guest → Staff (deny), Guest → Payments (deny), Internet → OT (deny), OT → Internet (deny), Internet → DMZ (allow),
  Staff → DMZ (allow). +25 per correct pair.

## Mini-game 4 (final): Incident response (Security+ 4.8 incident response process)

- **Story:** the ransom note from v1's s16 appears on the gift-list server at 23:58.
- **Play:** 6 turns. Each turn shows the situation and 4 action cards, and the team picks one. There is one best action per turn,
  in the proper order:
  1. Confirm and scope it: check the EDR alerts and which hosts are affected.
  2. Contain: isolate the server and the 2 other infected hosts from the network. Do not power them off.
  3. Preserve evidence: memory capture plus a disk image, with chain of custody.
  4. Eradicate: remove the malware and close the entry point (RDP exposed to the internet).
  5. Recover: restore from the offline backup and verify integrity.
  6. Lessons learned: write the report and update the playbook.
- **Wrong cards are tempting, but are never a step that is right later in the sequence** (so there's nothing to dispute):
  - Pay the ransom.
  - Power off the server: it loses the memory evidence.
  - Restore over the top without removing the malware: it gets reinfected.
  - Wipe the server before imaging it.
  - Email the ransom note to all staff.
  - Reboot and hope.
- **Infection meter:** a wrong choice spreads the infection to more hosts and shows why it was wrong. The turn's right action is
  then taken automatically so the story continues.
- **Points, which only build up:** +80 for each turn answered right first time, 0 for a wrong turn, and +20 for completing the
  incident. The maximum is 6 × 80 + 20 = 500. A refresh ends the game with the points from completed turns. A visual network map shows infected hosts turning red and
  recovered ones turning green as the story moves on. This is the finale, so it gets the richest motion.

## Persistence and fairness

- As in v1, stop progress is saved as it happens: wrong clicks, finds, hints used, and the fix once answered. A refresh resumes the
  same stop in the same state. It never resets.
- **Mini-games:** the score so far and progress (packet index, wave number, placements, turn) are saved on every scoring event.
  Refreshing mid-game **ends that mini-game** with the saved score and a card saying so. It cannot be replayed.
- *Finish now* during a stop or mini-game records whatever has been earned so far.

## Reliability (instructor requirement: 300+ students, being stuck on a bug is not acceptable)

Load is not the risk: GitHub Pages serves static files, and there is no server to fall over. The risk is a logic or UI bug that
leaves a team stuck, loses a score, or behaves differently in one browser. The build must therefore include:

1. **Pure, unit-tested rules for everything that scores or decides progress.**
   - Each mini-game is split into a pure state machine (no DOM) and a thin view, as v1 does for stops.
   - Every scoring rule in this document gets a unit test, including the edge cases: wrong clicks and reveals with multiple
     problems, hint deductions, clamping, early end, skip, and a refresh mid-game.
2. **Automated browser tests that play the whole game**, using Playwright as a dev-only dependency that is never shipped to
   students. They run in Chromium, Firefox and WebKit (Safari's engine) at 1280×720 and 1920×1080, and cover:
   - a perfect run, checking the exact 5,850 total
   - an all-skip run, checking that every part can be skipped and the game still finishes with a valid code
   - an all-wrong run, checking that every part can be completed while getting everything wrong
   - a refresh at every stop and every mini-game, checking that the team resumes, nothing resets, and the score is unchanged
   - *Finish now* at several points, checking that the code matches the screen
   - reduced motion
   - the instructor flow: briefing, practice scene, and pasting codes from the test runs into the leaderboard
3. **A "monkey" test per mini-game.** Hundreds of random click and drag sequences check that the game always reaches its end and
   never shows an invalid or stuck state.
4. **A safety net in the page.**
   - Any unexpected error inside a stop or mini-game is caught. The team sees "Something went wrong at this stop. Your points so far
     are saved." with a *Continue* button, and the route goes on.
   - A JavaScript error can never block the flight, the HUD, *Finish now* or the score code.
   - Errors are kept in the save, so the instructor can see them on that PC afterwards.
5. **A no-console-errors check** in every browser test.
6. **A rehearsal checklist in the README**: play through on a lab PC, in each browser the lab uses, before the session.

A task is not done until its unit tests and the relevant browser tests pass in all three engines.

## Score code and instructor page

- The payload adds `h` (hints used) and `k` (stops or mini-games skipped). `n` counts the parts played, completed or skipped,
  out of 19. The format is
  otherwise unchanged. There is no need to read v1 codes, since none were issued.
- The leaderboard adds Hints and Skipped columns, and shows the score out of 5,850.
- The answer key lists every stop and mini-game with its solution.
- Briefing slides 3 and 4 (how to play, scoring) are updated for legs, mini-games, hints and skip. A new slide shows the route: three
  legs with their mini-games. That makes 9 slides. The practice scene is unchanged.

## Look and feel (additions)

- Same aurora night palette, type and quiet scene cards as v1. The mini-games are where the extra motion goes:
  - firewall packets sliding and stamping ALLOW or BLOCK
  - DDoS traffic as particle streams, stopped visibly at each defence
  - zone cards snapping into place
  - an infection map spreading red and recovering green
- Mini-games fill the same stage card area (about 1200 × 600). Text stays readable from 2–3 metres, since teams share one screen.
- Reduced motion: mini-games stay playable. Particle streams become static coloured bars, and slide-ins become instant.

## Constraints

Unchanged from v1: static files, no CDN, no build step, vanilla ES modules, works offline once loaded, `classic/` never published.

## Decided by the instructor

- Harder and longer; the target players are third-year students, and an expert finished v1 in 6 minutes.
- Increasing difficulty, with interactive games and puzzles in between.
- All four mini-games: Firewall rush, DDoS defence, Network zones, Incident response.
- Both paid hints and a skip. A skip gives no points.
- Extend the existing game rather than rebuilding it.

## Calls made by the designer (open to change)

- Structure: 3 legs (5 / 5 / 5 stops), with a mini-game after legs 1 and 2 and two at the end, for 15 stops and 4 mini-games.
- Hint cost: 25% of the stop's score per hint. Leg 1 has 1 hint per stop, legs 2 and 3 have 2.
- A skip cannot be undone, and there is no coming back to a skipped stop.
- Point values and the 5,850 maximum, with later parts worth more.
- The specific content of the 10 new stops and the 4 mini-games, as above.
- v1 stops s06–s16 are retired or rebuilt into the new leg 2 and 3 stops. The hidden-form-field, page-source-comment and
  Base64-chat stops are dropped, since their topics are covered at a harder level elsewhere.
- Refreshing mid-mini-game ends it with the points so far.
- Every drag also works by clicking the item, then clicking the target.
- After the builder review:
  - Mini-game scores only build up as you go (Firewall rush per packet, DDoS per wave, Network zones at Check, Incident response
    per turn), so a refresh never keeps unearned points.
  - An unanswered firewall packet earns nothing.
  - DDoS slots hold one card each, and each wave is stopped by exactly one card.
  - The s14 rule list has a default deny and is judged only by whether it passes.
  - s06, s07, s10 and s12 and the network zones were reworded so the answers can't be disputed.
  - Hint deductions are rounded to whole points.

## Left to the builder

- The exact visuals, animation and wording of each stop and mini-game, the decoys and the noise lines in the logs.
- The module split. Suggestion: a `js/games/` folder with one module per mini-game, plus a common interface:
  `start(container, {saved, onProgress, onDone})`.
- How the log filter and decoder panels look.

## Changes after the first build (instructor requests, 2026-12-09)

- **DDoS defence:** 2 minutes of planning before each wave (was 20 seconds), with *Start wave now* to begin early.
- **Mini-games can be retried**, as often as teams like, and the best attempt counts. Skip (0 points) is only offered on the first attempt; later attempts offer "give up this attempt", which keeps the best.
- **Free navigation:** clicking a route marker flies to any unfinished part. Progress inside each part is kept, so teams can come back to it. Finished and skipped parts open a read-only review (points, explanation and answer). Leaving a mini-game mid-attempt ends that attempt with its banked points. After finishing a part, the earliest unfinished part comes next.
- **Look:** route markers are centred on the line, and Santa's face has been redrawn.
