import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { C } from '../theme';

// The aurora night sky from the game: drifting aurora ribbons over a star field.
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: random(`x${i}`) * 1920, y: random(`y${i}`) * 700, r: random(`r${i}`) * 1.8 + 0.6, p: random(`p${i}`) * 6.28 }));

export const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.night} 0%, #0f2a44 55%, ${C.night2} 100%)`, overflow: 'hidden' }}>
      <AbsoluteFill style={{ filter: 'blur(60px)', opacity: 0.55, mixBlendMode: 'screen' }}>
        <div style={{ position: 'absolute', left: '5%', top: '12%', width: '60%', height: '26%', borderRadius: '50%', background: C.aurora, rotate: '-8deg',
          translate: `${interpolate(frame, [0, 600], [-60, 90], { extrapolateRight: 'extend' })}px 0px` }} />
        <div style={{ position: 'absolute', left: '45%', top: '6%', width: '55%', height: '20%', borderRadius: '50%', background: C.violet, rotate: '6deg',
          translate: `${interpolate(frame, [0, 600], [40, -80], { extrapolateRight: 'extend' })}px 0px` }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fffbe6" opacity={0.45 + 0.55 * Math.abs(Math.sin(s.p + frame / 40))} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
