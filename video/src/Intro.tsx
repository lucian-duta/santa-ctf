// The intro video: 11 scenes in a row with soft cross-fades. Each scene lasts as long as its voice-over recording
// (public/voiceover/s01.mp3 … s11.mp3) or, until it is recorded, an estimate from the script.
import { Audio } from '@remotion/media';
import { fade } from '@remotion/transitions/fade';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny';
import { CalculateMetadataFunction, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion';
import { estimateSeconds, SCRIPT, type SceneId } from './script';
import { ColdOpen, GettingStarted, Hints, HowAStopWorks, LogHunt, MiniGames, Mission, Outro, Route, RuleBuilder, Scoring } from './scenes/Scenes';

export const FADE = 12;   // frames of cross-fade between scenes

export type IntroProps = {
  gameUrl: string;
  // Filled in by calculateMetadata: seconds per scene, and which scenes have a recording.
  seconds?: Partial<Record<SceneId, number>>;
  voiced?: Partial<Record<SceneId, boolean>>;
  musicSeconds?: number | null;   // length of public/music/christmas.mp3, or null when there is no music
};

// Background music: quiet under the voice, a cross-fade into a second copy so the song's own ending lands on the
// last frame, and a swell for the final seconds after the last line.
const MUSIC = { bed: 0.12, swell: 0.4, fadeIn: 1, crossfade: 3, swellFor: 3.5, songEnd: 137 };

const Music: React.FC<{ songSeconds: number }> = ({ songSeconds }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const total = durationInFrames / fps;
  const songEnd = Math.min(MUSIC.songEnd, songSeconds);
  const vol = (t: number) => interpolate(t, [0, MUSIC.fadeIn, total - MUSIC.swellFor - 1, total - MUSIC.swellFor + 0.5],
    [0, MUSIC.bed, MUSIC.bed, MUSIC.swell], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (total <= songEnd) {
    // The song is long enough: start it so its ending lands on the last frame.
    const skip = songEnd - total;
    return <Audio src={staticFile('music/christmas.mp3')} trimBefore={Math.round(skip * fps)} volume={(f) => vol(f / fps)} />;
  }
  // Two copies: the first from the top, the second cued so its ending lands on the last frame, cross-faded mid-way.
  const switchAt = Math.min(songEnd - 12, total / 2 + 20);
  const secondFrom = songEnd - (total - switchAt);
  const x = MUSIC.crossfade;
  return (
    <>
      <Sequence durationInFrames={Math.round((switchAt + x) * fps)} name="Music 1">
        <Audio src={staticFile('music/christmas.mp3')} volume={(f) => vol(f / fps) * interpolate(f / fps, [switchAt, switchAt + x], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      </Sequence>
      <Sequence from={Math.round(switchAt * fps)} name="Music 2">
        <Audio src={staticFile('music/christmas.mp3')} trimBefore={Math.round(secondFrom * fps)}
          volume={(f) => vol(switchAt + f / fps) * interpolate(f / fps, [0, x], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      </Sequence>
    </>
  );
};

const SCENES: Record<SceneId, React.FC<{ d: number; gameUrl: string }>> = {
  s01: ColdOpen, s02: Mission, s03: GettingStarted, s04: HowAStopWorks, s05: Hints, s06: Route,
  s07: LogHunt, s08: RuleBuilder, s09: MiniGames, s10: Scoring, s11: Outro,
};

async function recordedSeconds(id: SceneId): Promise<number | null> {
  return fileSeconds(`voiceover/${id}.mp3`);
}

async function fileSeconds(file: string): Promise<number | null> {
  try {
    const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(file)) });
    const s = await input.computeDuration();
    input.dispose();
    return s > 0 ? s : null;
  } catch {
    return null;   // not recorded yet
  }
}

export const calculateIntroMetadata: CalculateMetadataFunction<IntroProps> = async ({ props }) => {
  const fps = 30;
  const seconds: Partial<Record<SceneId, number>> = {}, voiced: Partial<Record<SceneId, boolean>> = {};
  for (const s of SCRIPT) {
    const rec = await recordedSeconds(s.id);
    voiced[s.id] = rec !== null;
    seconds[s.id] = rec !== null ? rec + (s.id === 's11' ? 4 : 0.8) : estimateSeconds(s.line);   // a breath after each line; the last one holds for the music to finish
  }
  const frames = SCRIPT.map((s) => Math.ceil(seconds[s.id]! * fps) + FADE);
  return { durationInFrames: frames.reduce((a, b) => a + b, 0) - FADE * (SCRIPT.length - 1), props: { ...props, seconds, voiced, musicSeconds: await fileSeconds('music/christmas.mp3') } };
};

export const Intro: React.FC<IntroProps> = ({ gameUrl, seconds = {}, voiced = {}, musicSeconds = null }) => {
  const { fps } = useVideoConfig();
  return (
    <>
    {musicSeconds ? <Music songSeconds={musicSeconds} /> : null}
    <TransitionSeries>
      {SCRIPT.flatMap((s, i) => {
        const Scene = SCENES[s.id];
        const d = Math.ceil((seconds[s.id] ?? estimateSeconds(s.line)) * fps) + FADE;
        const seq = (
          <TransitionSeries.Sequence key={s.id} name={`${i + 1}. ${s.title}`} durationInFrames={d}>
            <Scene d={d} gameUrl={gameUrl} />
            {voiced[s.id] ? <Audio src={staticFile(`voiceover/${s.id}.mp3`)} /> : null}
          </TransitionSeries.Sequence>
        );
        return i === 0 ? [seq] : [<TransitionSeries.Transition key={`f${s.id}`} presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />, seq];
      })}
    </TransitionSeries>
    </>
  );
};
