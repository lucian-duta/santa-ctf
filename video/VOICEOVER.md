# Voice-over script: Santa's Security Flight intro

Record **one file per scene**, named exactly as shown (`s01.mp3` … `s11.mp3`), and put them in `video/public/voiceover/`.
Each scene in the video stretches or shrinks to fit your recording, so read at a natural pace. There is no need to hit a time.

## Using ElevenLabs

**Option A: with emotion tags ([excited], [whispers], [chuckles] …), model Eleven v4 (or v3).**
1. Paste the whole of **`elevenlabs-v4-one-paste.txt`**. There are no headings to read out; scenes are separated by
   `[long pause] [long pause]`, and pauses inside a scene are only "…", so the scene breaks are the longest silences.
2. Download the MP3, then run `node record/voiceover.mjs split ~/Downloads/<your-file>.mp3`. If the breaks don't stand
   out clearly from other pauses it refuses rather than cutting mid-sentence: regenerate, or make that scene alone.
3. To redo a single scene, use **`elevenlabs-redo-one-scene.txt`** (copy only the text under the heading).

**Option B: one paste, no emotion tags, model Eleven Multilingual v2 (or Flash/Turbo).**
1. Paste the whole of **`VOICEOVER-elevenlabs.txt`**. It has a `<break time="3.0s" />` pause between scenes.
2. Download the MP3, then run `node record/voiceover.mjs split ~/Downloads/<your-file>.mp3`. It cuts the recording at
   the 10 three-second pauses into `public/voiceover/s01.mp3` … `s11.mp3` (and refuses, rather than guessing, if the
   pauses aren't there).

If you change any scene text below, run `node record/voiceover.mjs script` so the Option B file matches, and edit
`elevenlabs-v4-one-paste.txt` and `elevenlabs-redo-one-scene.txt` by hand.

## Recording yourself

Tips:

- A quiet room and a phone held 20–30 cm away is fine. Leave half a second of silence at each end.
- MP3 is easiest. If your recorder makes .m4a or .wav, convert it first (for example: `ffmpeg -i s01.m4a s01.mp3`).
- If a scene is missing, the video still works: that scene uses its estimated length with the on-screen text only.

## s01.mp3: Cold open

> It's the twenty-third of December, and Santa's about to take off. But this year, someone's been busy.

## s02.mp3: The mission

> For weeks, a group called the Krampus Collective has been probing every North Pole system: the workshop network, Santa's inbox, the sleigh servers. At every stop on tonight's route, something is wrong. You're Santa's security crew. Your job: find it, and fix it.

## s03.mp3: Getting started

> One computer per team. Open the game, type your team name and click Take off. The clock starts straight away, and it keeps running, so make every minute count.

## s04.mp3: How a stop works

> Each stop shows you something from Santa's world: an email, a router, a log. Click the problem. Get it first time for a hundred points. Every wrong click costs you: seventy, then fifty, and after three misses we show you, for thirty. Then pick the fix, for up to a hundred more. Every stop ends with a short card on why it matters, and which Security Plus objective it covers.

## s05.mp3: Hints and skipping

> Stuck? A hint costs a quarter of that stop's points. Or skip it, but a skip scores nothing, and you can't come back to it.

## s06.mp3: The route

> The route has three legs, and it gets harder as you go. Leg one is a warm-up. In leg two, each stop hides two problems. In leg three, three, and nobody tells you where to look. You don't have to go in order: click any marker at the top to fly there, and come back later. Your progress is saved.

## s07.mp3: Leg two example

> Here's leg two. The attacker got into the sleigh server, and you've got two hundred lines of logs. Use the filter: type the attacker's address, and the break-in jumps out.

## s08.mp3: Leg three example

> Leg three gets technical. Here you build a firewall: choose the rules, put them in the right order, and test them before you commit. Careful: the first matching rule wins.

## s09.mp3: The mini-games

> Between the legs are four mini-games. Firewall rush: allow or block every packet before it hits the wall. DDoS defence: read the traffic and place the right protection before each wave. Network zones: put every device in the right segment. And the finale: a ransomware attack, where every decision counts. Each one opens with its rules, so take the time to read them. Not happy with your score? Try again. Only your best attempt counts.

## s10.mp3: Scoring and finishing

> There are five thousand eight hundred and fifty points on the route. Highest score wins; on a tie, the fastest team. When time's called, click Finish now, copy your score code, and send it to your instructor.

## s11.mp3: Outro

> Spot it. Fix it. Save Christmas. Good luck, crew.

