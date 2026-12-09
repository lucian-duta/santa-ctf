# Intro video: Santa's Security Flight

A ~3-minute walkthrough of the game for the briefing, made with [Remotion](https://www.remotion.dev).
It uses real footage of the game and a voice-over you record.

## Preview and edit

```bash
npm install          # once
npm run dev          # opens Remotion Studio: composition "IntroVideo"
```

## Add the voice-over

Read [VOICEOVER.md](VOICEOVER.md) and record one MP3 per scene into `public/voiceover/` (`s01.mp3` … `s11.mp3`).
Each scene's length follows its recording automatically. Scenes without a recording use an estimated length.
Set the game address shown at the end with the `gameUrl` prop in Studio.

## Re-record the game footage

If the game changes, serve it (`python3 -m http.server 8000` in the repo root) and run `node record/record.mjs`.
That replaces `public/footage/` with fresh stills and clips; the video picks them up automatically.

## Render the MP4

In Studio, use the Render button, or:

```bash
npx remotion render IntroVideo out/intro.mp4
```

The recorded footage and your voice-over files are kept out of git.
