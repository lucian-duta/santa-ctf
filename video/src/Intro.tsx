// The intro video: 11 scenes in a row with soft cross-fades. Each scene lasts as long as its voice-over recording
// (public/voiceover/s01.mp3 … s11.mp3) or, until it is recorded, an estimate from the script.
import { Audio } from '@remotion/media';
import { fade } from '@remotion/transitions/fade';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny';
import { CalculateMetadataFunction, staticFile, useVideoConfig } from 'remotion';
import { estimateSeconds, SCRIPT, type SceneId } from './script';
import { ColdOpen, GettingStarted, Hints, HowAStopWorks, LogHunt, MiniGames, Mission, Outro, Route, RuleBuilder, Scoring } from './scenes/Scenes';

export const FADE = 12;   // frames of cross-fade between scenes

export type IntroProps = {
  gameUrl: string;
  // Filled in by calculateMetadata: seconds per scene, and which scenes have a recording.
  seconds?: Partial<Record<SceneId, number>>;
  voiced?: Partial<Record<SceneId, boolean>>;
};

const SCENES: Record<SceneId, React.FC<{ d: number; gameUrl: string }>> = {
  s01: ColdOpen, s02: Mission, s03: GettingStarted, s04: HowAStopWorks, s05: Hints, s06: Route,
  s07: LogHunt, s08: RuleBuilder, s09: MiniGames, s10: Scoring, s11: Outro,
};

async function recordedSeconds(id: SceneId): Promise<number | null> {
  try {
    const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(`voiceover/${id}.mp3`)) });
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
    seconds[s.id] = rec !== null ? rec + 0.8 : estimateSeconds(s.line);   // a breath after each recorded line
  }
  const frames = SCRIPT.map((s) => Math.ceil(seconds[s.id]! * fps) + FADE);
  return { durationInFrames: frames.reduce((a, b) => a + b, 0) - FADE * (SCRIPT.length - 1), props: { ...props, seconds, voiced } };
};

export const Intro: React.FC<IntroProps> = ({ gameUrl, seconds = {}, voiced = {} }) => {
  const { fps } = useVideoConfig();
  return (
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
  );
};
