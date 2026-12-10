// The 11 scenes. Every scene gets its length `d` (frames) and places its moments as fractions of it,
// so the whole video stretches to fit the recorded voice-over without retiming anything.
import React from 'react';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Clip } from '../parts/Clip';
import { Flight } from '../parts/Flight';
import { centre, Cursor, Highlight, pad, Pop, rectOf, Shot, type Rect } from '../parts/Shot';
import { Sky } from '../parts/Sky';
import { Chip, Line, Panel } from '../parts/Text';
import { C } from '../theme';
import { ICON_PATHS } from '../icons';

// A Lucide icon (the same set the game uses), sized and coloured by the surrounding text.
const Icon: React.FC<{ name: string }> = ({ name }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
    style={{ verticalAlign: '-0.12em', marginRight: 6 }} aria-hidden dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }} />
);

type SceneProps = { d: number };
const at = (d: number) => (p: number) => Math.round(p * d);
const LEFT: Rect = [70, 150, 1160, 653];          // footage on the left, captions on the right
const BLEED: Rect = [0, 0, 1920, 1080];
const union = (...rs: Rect[]): Rect => {
  const x = Math.min(...rs.map((r) => r[0])), y = Math.min(...rs.map((r) => r[1]));
  return [x, y, Math.max(...rs.map((r) => r[0] + r[2])) - x, Math.max(...rs.map((r) => r[1] + r[3])) - y];
};

// Shows its children between two frames, with a short fade at each end.
const Window: React.FC<{ from: number; to: number; children: React.ReactNode }> = ({ from, to, children }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [from, from + 10, to - 10, to], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return o > 0 ? <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill> : null;
};

const Kicker: React.FC<{ children: React.ReactNode; at?: number }> = ({ children, at: a = 0 }) => (
  <Line at={a} size={34} color={C.aurora} weight={600}>{children}</Line>
);

// 1. Cold open: the real take-off, and the title.
export const ColdOpen: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  return (
    <AbsoluteFill>
      <Flight d={d} from={-650} to={1950} y={250} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(11,30,51,0) 50%, rgba(11,30,51,.8) 100%)' }} />
      <div style={{ position: 'absolute', left: 140, right: 140, bottom: 320, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Line at={t(0.3)} size={38} color={C.aurora}>A Christmas security challenge</Line>
        <Line at={t(0.36)} size={150} serif style={{ textShadow: '0 6px 50px rgba(94,242,194,.45)' }}>Santa's Security Flight</Line>
      </div>
    </AbsoluteFill>
  );
};

// 2. The mission: the story, in words.
export const Mission: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  return (
    <AbsoluteFill>
      <Sky />
      <div style={{ position: 'absolute', left: 160, right: 160, top: 170, display: 'flex', flexDirection: 'column', gap: 26 }}>
        <Line at={t(0.02)} until={t(0.6)} size={40} color={C.aurora}>For weeks,</Line>
        <Line at={t(0.05)} until={t(0.6)} size={120} serif color={C.snow}>the Krampus Collective</Line>
        <Line at={t(0.1)} until={t(0.6)} size={52}>has been probing every North Pole system:</Line>
        <div style={{ display: 'flex', gap: 22, marginTop: 20 }}>
          {[['wrench', 'The workshop network', 0.2], ['mail', "Santa's inbox", 0.29], ['server', 'The sleigh servers', 0.38]].map(([icon, label, p]) => (
            <Line key={label as string} at={t(p as number)} until={t(0.6)} size={40} style={{ background: 'rgba(244,248,251,.1)', border: '2px solid rgba(244,248,251,.25)', borderRadius: 18, padding: '18px 26px' }}>
              <Icon name={icon as string} /> {label}
            </Line>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 160, right: 160, top: 330, display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center', textAlign: 'center' }}>
        <Line at={t(0.62)} size={60}>At every stop tonight, something is wrong.</Line>
        <Line at={t(0.72)} size={130} serif color={C.gold}>You're Santa's security crew.</Line>
        <Line at={t(0.84)} size={60} color={C.aurora}>Find it. Fix it.</Line>
      </div>
    </AbsoluteFill>
  );
};

// 3. Getting started: the real sign-in screen.
export const GettingStarted: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const name = rectOf('register', 'name'), go = rectOf('register', 'go');
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 'register']]} box={LEFT} cams={[[0, BLEED], [t(0.25), [centre(union(name, go))[0] - 700, 110, 1400, 788]]]}>
        <Highlight rect={name} from={t(0.3)} to={t(0.55)} />
        <Cursor keys={[[t(0.3), centre(name)[0] - 60, centre(name)[1] + 10], [t(0.4), centre(name)[0] - 60, centre(name)[1] + 10, true], [t(0.62), ...centre(go), true]]} />
        <Highlight rect={go} from={t(0.6)} label="The clock starts now" />
      </Shot>
      <Panel left={1290} width={570}>
        <Kicker>Getting started</Kicker>
        <Line at={t(0.08)} size={64} serif>One computer per team.</Line>
        <Line at={t(0.3)} size={44}>Type your team name.</Line>
        <Line at={t(0.58)} size={44}>Click <b style={{ color: C.gold }}>Take off</b>. The clock starts and keeps running.</Line>
      </Panel>
    </AbsoluteFill>
  );
};

// 4. How a stop works: the phishing email, from a wrong click to the "why it matters" card.
export const HowAStopWorks: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const subject = rectOf('s01', 'to'), sender = rectOf('s01', 'sender');   // the wrong click is on the To: line
  const right = rectOf('s01-found', 'right'), fix = rectOf('s01-found', 'fix'), learn = rectOf('s01-learn', 'learn');
  const wrong = t(0.17), found = t(0.36), fixed = t(0.6);
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 's01'], [wrong + 2, 's01-wrong'], [found + 2, 's01-found'], [fixed + 2, 's01-learn']]} box={LEFT}
        cams={[[0, BLEED], [t(0.08), pad(union(subject, sender), 260)], [t(0.42), pad(union(sender, fix), 120)], [t(0.66), pad(union(fix, learn), 60)]]}>
        <Cursor keys={[[t(0.1), ...centre(subject)], [wrong, ...centre(subject), true], [t(0.3), ...centre(sender)], [found, ...centre(sender), true], [t(0.52), ...centre(right)], [fixed, ...centre(right), true]]} />
        <Pop at={wrong + 2} x={subject[0] + subject[2] - 40} y={subject[1] + subject[3] / 2 - 18} text="−30" bad />
        <Pop at={found + 2} x={sender[0] + sender[2] - 40} y={sender[1] + sender[3] / 2 - 18} text="+70" />
        <Pop at={fixed + 2} x={centre(right)[0]} y={right[1] - 20} text="+50" />
        <Highlight rect={learn} from={t(0.7)} label="Why it matters" />
      </Shot>
      <Panel left={1290} width={580}>
        <Kicker>How a stop works</Kicker>
        <Line at={t(0.03)} size={56} serif>Click the problem.</Line>
        <Chip at={t(0.1)} value="100" label="first time" />
        <Chip at={t(0.2)} value="70" label="after 1 wrong click" />
        <Chip at={t(0.26)} value="50" label="after 2" />
        <Chip at={t(0.31)} value="30" label="shown after 3 misses" />
        <Chip at={t(0.5)} value="+100" label="the right fix (+50 in leg 1)" color={C.aurora} />
        <Line at={t(0.75)} size={36} color={C.aurora}>Then: why it matters, and its Security+ objective.</Line>
      </Panel>
    </AbsoluteFill>
  );
};

// 5. Hints and skipping.
export const Hints: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const hint = rectOf('s02-hint', 'hint'), text = rectOf('s02-hint', 'hintText'), skip = rectOf('s02-hint', 'skip');   // camera frames the whole stop card
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 's02-hint']]} box={LEFT} cams={[[0, BLEED], [t(0.12), [210, 144, 1500, 840]]]}>
        <Highlight rect={text} from={t(0.15)} to={t(0.5)} />
        <Highlight rect={hint} from={t(0.2)} to={t(0.5)} label="−25% of this stop" />
        <Highlight rect={skip} from={t(0.55)} color={C.red} label="0 points, no way back" />
        <Cursor keys={[[t(0.18), ...centre(hint), true], [t(0.55), ...centre(skip)]]} />
      </Shot>
      <Panel left={1290} width={570}>
        <Kicker>Stuck?</Kicker>
        <Chip at={t(0.15)} value="−25%" label="per hint, for that stop" />
        <Chip at={t(0.55)} value="0" label="skip: you can't come back" color={C.red} />
      </Panel>
    </AbsoluteFill>
  );
};

// 6. The route: three legs that get harder, and flying anywhere with the markers.
export const Route: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const legs = rectOf('route-slide', 'legs');
  const bar = rectOf('route', 'route'), started = rectOf('route', 'started'), now = rectOf('route', 'now');
  return (
    <AbsoluteFill>
      <Sky />
      <Window from={0} to={t(0.56)}>
        <Shot shots={[[0, 'route-slide']]} box={LEFT} cams={[[0, BLEED], [t(0.08), pad(legs, 70)]]} />
        <Panel left={1290} width={570}>
          <Kicker>The route</Kicker>
          <Line at={t(0.04)} size={60} serif>It gets harder as you go.</Line>
          <Chip at={t(0.14)} value="Leg 1" label="warm-up: one problem" />
          <Chip at={t(0.24)} value="Leg 2" label="two problems per stop" />
          <Chip at={t(0.34)} value="Leg 3" label="three, and no clues where" color={C.red} />
        </Panel>
      </Window>
      <Window from={t(0.54)} to={d + 20}>
        <Shot shots={[[0, 'route']]} box={[70, 360, 1780, 230]} cams={[[0, [bar[0] - 220, bar[1] - 60, bar[2] + 260, bar[3] + 120]]]}>
          <Highlight rect={pad(now, 6)} from={t(0.62)} label="You are here" />
          <Highlight rect={pad(started, 6)} from={t(0.74)} label="Started: come back any time" color={C.aurora} />
          <Cursor keys={[[t(0.6), ...centre(now)], [t(0.74), ...centre(started), true]]} />
        </Shot>
        <div style={{ position: 'absolute', left: 120, right: 120, top: 680, textAlign: 'center' }}>
          <Line at={t(0.58)} size={58} serif>Click any marker to fly there. Your progress is saved.</Line>
        </div>
      </Window>
    </AbsoluteFill>
  );
};

// 7. Leg 2 example: the log hunt.
export const LogHunt: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const filter = rectOf('s08', 'filter'), log = rectOf('s08', 'log');
  const count = rectOf('s08-filter', 'count'), login = rectOf('s08-filter', 'login');
  const loginFound = rectOf('s08-found', 'login');
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 's08'], [t(0.36), 's08-filter'], [t(0.72), 's08-found']]} box={LEFT}
        cams={[[0, BLEED], [t(0.12), pad(union(filter, log), 30)], [t(0.55), pad(union(count, login), 80)]]}>
        <Cursor keys={[[t(0.2), ...centre(filter)], [t(0.27), ...centre(filter), true], [t(0.52), ...centre(login)], [t(0.7), ...centre(login), true]]} />
        <Highlight rect={filter} from={t(0.36)} to={t(0.6)} label="203.0.113.66" />
        <Highlight rect={count} from={t(0.42)} to={t(0.65)} label="200 lines → 39" />
        <Highlight rect={loginFound} from={t(0.74)} color={C.ok} label="The break-in" />
        <Pop at={t(0.73)} x={centre(login)[0]} y={login[1] - 10} text="+100" />
      </Shot>
      <Panel left={1290} width={570}>
        <Kicker>Leg 2 example</Kicker>
        <Line at={t(0.04)} size={60} serif>The log hunt</Line>
        <Line at={t(0.14)} size={42}>200 lines of logs.</Line>
        <Line at={t(0.36)} size={42}>Filter for the attacker's address…</Line>
        <Line at={t(0.72)} size={42} color={C.gold}>…and the break-in jumps out.</Line>
      </Panel>
    </AbsoluteFill>
  );
};

// 8. Leg 3 example: the firewall rule builder.
export const RuleBuilder: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const cards = rectOf('s14', 'cards'), slots = rectOf('s14', 'slots'), test = rectOf('s14', 'test');
  const results = rectOf('s14-test', 'results'), bad = rectOf('s14-test', 'bad');
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 's14'], [t(0.5), 's14-test']]} box={LEFT}
        cams={[[0, BLEED], [t(0.1), pad(union(cards, slots), 40)], [t(0.5), pad(union(slots, results), 30)]]}>
        <Highlight rect={cards} from={t(0.14)} to={t(0.32)} label="Rule cards" />
        <Highlight rect={slots} from={t(0.3)} to={t(0.5)} label="Your rules, top to bottom" />
        <Cursor keys={[[t(0.16), cards[0] + 120, cards[1] + 30], [t(0.22), cards[0] + 120, cards[1] + 30, true], [t(0.3), slots[0] + 160, slots[1] + 24, true], [t(0.45), ...centre(test), true]]} />
        <Highlight rect={bad} from={t(0.6)} color={C.red} label="Santa is blocked!" />
      </Shot>
      <Panel left={1290} width={570}>
        <Kicker>Leg 3 example</Kicker>
        <Line at={t(0.04)} size={60} serif>Build the firewall</Line>
        <Line at={t(0.16)} size={42}>Choose rules and put them in order.</Line>
        <Line at={t(0.45)} size={42}>Test before you commit.</Line>
        <Line at={t(0.62)} size={42} color={C.gold}>The first matching rule wins.</Line>
      </Panel>
    </AbsoluteFill>
  );
};

// 9. The four mini-games, in quick cuts of real play, then retries.
const STAGE: Rect = [220, 154, 1480, 820];   // where a mini-game sits in a 1920×1080 recording (the game enlarges it at 1080p)
const GameCard: React.FC<{ n: number; name: string; line: string; from: number }> = ({ n, name, line, from }) => (
  <Panel left={1290} width={570}>
    <Kicker at={from}>Mini-game {n} of 4</Kicker>
    <Line at={from + 2} size={70} serif>{name}</Line>
    <Line at={from + 8} size={42}>{line}</Line>
  </Panel>
);
export const MiniGames: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const cuts = [0, 0.2, 0.4, 0.58, 0.8, 1].map(t);
  return (
    <AbsoluteFill>
      <Sky />
      <Window from={cuts[0]} to={cuts[1] + 8}>
        <Sequence from={cuts[0]} durationInFrames={cuts[1] - cuts[0] + 8}><Clip name="firewall" box={LEFT} view={STAGE} skip={2.5} /></Sequence>
        <GameCard from={cuts[0]} n={1} name="Firewall rush" line="Allow or block every packet before it hits the wall." />
      </Window>
      <Window from={cuts[1]} to={cuts[2] + 8}>
        <Sequence from={cuts[1]} durationInFrames={cuts[2] - cuts[1] + 8}><Clip name="ddos" box={LEFT} view={STAGE} /></Sequence>
        <GameCard from={cuts[1]} n={2} name="DDoS defence" line="Read the traffic. Place the right protection before each wave." />
      </Window>
      <Window from={cuts[2]} to={cuts[3] + 8}>
        <Shot shots={[[0, 'zones']]} box={LEFT} cams={[[0, STAGE]]} />
        <GameCard from={cuts[2]} n={3} name="Network zones" line="Put every device in the right network segment." />
      </Window>
      <Window from={cuts[3]} to={cuts[4] + 8}>
        <Sequence from={cuts[3]} durationInFrames={cuts[4] - cuts[3] + 8}><Clip name="ir" box={LEFT} view={STAGE} /></Sequence>
        <GameCard from={cuts[3]} n={4} name="Incident response" line="The finale: ransomware hits. Every decision counts." />
      </Window>
      <Window from={cuts[4]} to={d + 20}>
        <div style={{ position: 'absolute', left: 160, right: 160, top: 360, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'center' }}>
          <Line at={cuts[4] + 4} size={120} serif>Not happy? Try again.</Line>
          <Line at={cuts[4] + 18} size={60} color={C.gold}>Only your best attempt counts.</Line>
        </div>
      </Window>
    </AbsoluteFill>
  );
};

// 10. Scoring and finishing: the finish screen and the score code.
export const Scoring: React.FC<SceneProps> = ({ d }) => {
  const t = at(d);
  const score = rectOf('finish', 'score'), code = rectOf('finish', 'code'), copy = rectOf('finish', 'copy');
  return (
    <AbsoluteFill>
      <Sky />
      <Shot shots={[[0, 'finish']]} box={LEFT} cams={[[0, BLEED], [t(0.12), pad(union(score, code, copy), 70)]]}>
        <Highlight rect={pad(score, 10)} from={t(0.15)} to={t(0.55)} />
        <Highlight rect={code} from={t(0.6)} label="Your score code" />
        <Cursor keys={[[t(0.62), ...centre(copy)], [t(0.7), ...centre(copy), true]]} />
      </Shot>
      <Panel left={1290} width={580}>
        <Kicker>Scoring</Kicker>
        <Chip at={t(0.05)} value="5,850" label="points on the route" />
        <Chip at={t(0.25)} value="Tie?" label="the fastest team wins" color={C.aurora} />
        <Line at={t(0.5)} size={46} serif>When time's called:</Line>
        <Line at={t(0.55)} size={40}>Finish now → copy your code → send it to your instructor.</Line>
      </Panel>
    </AbsoluteFill>
  );
};

// 11. Outro.
export const Outro: React.FC<SceneProps & { gameUrl: string }> = ({ d, gameUrl }) => {
  const t = at(d);
  return (
    <AbsoluteFill>
      <Flight d={d} from={-650} to={1950} y={90} width={460} />
      <div style={{ position: 'absolute', left: 120, right: 120, top: 400, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 30, alignItems: 'center' }}>
        <Line at={t(0.02)} size={130} serif>Spot it. Fix it.</Line>
        <Line at={t(0.22)} size={130} serif color={C.gold} style={{ textShadow: '0 6px 50px rgba(255,198,92,.35)' }}>Save Christmas.</Line>
        <Line at={t(0.5)} size={46} color={C.aurora}>{gameUrl}</Line>
      </div>
    </AbsoluteFill>
  );
};
