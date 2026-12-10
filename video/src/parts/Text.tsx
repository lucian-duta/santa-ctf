// On-screen words: a caption panel beside the footage, and big scene titles. Sized for a projector (1920×1080).
import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { C, SANS, SERIF } from '../theme';

const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const enter = (frame: number, at: number) => ({
  opacity: interpolate(frame, [at, at + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  translate: `0px ${interpolate(frame, [at, at + 18], [28, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE })}px`,
});

// One line of on-screen text that slides in at a given frame (and optionally leaves).
export const Line: React.FC<{ at: number; until?: number; size?: number; serif?: boolean; color?: string; weight?: number; children: React.ReactNode; style?: React.CSSProperties }> =
  ({ at, until = 1e6, size = 52, serif = false, color = C.snow, weight = 600, children, style }) => {
    const frame = useCurrentFrame();
    const e = enter(frame, at);
    const out = interpolate(frame, [until, until + 10], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    // Always takes its place in the layout (hidden until it enters), so lines that appear later never push
    // the ones already on screen: panels are centred and some titles are anchored to the bottom.
    const hidden = frame < at - 1 || out <= 0;
    return <div aria-hidden={hidden} style={{ font: `${weight} ${size}px/1.15 ${serif ? SERIF : SANS}`, color, letterSpacing: serif ? '-0.015em' : 0, ...style, opacity: hidden ? 0 : e.opacity * out, translate: e.translate, visibility: hidden ? 'hidden' : 'visible' }}>{children}</div>;
  };

// A dark glass panel on the right of the frame, for captions next to the footage.
export const Panel: React.FC<{ children: React.ReactNode; left?: number; width?: number }> = ({ children, left = 1260, width = 600 }) => (
  <div style={{ position: 'absolute', left, top: 90, width, bottom: 90, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 }}>{children}</div>
);

// A label with a coloured chip, for points and rules.
export const Chip: React.FC<{ at: number; label: string; value: string; color?: string }> = ({ at, label, value, color = C.gold }) => {
  const frame = useCurrentFrame();
  const e = enter(frame, at);
  const hidden = frame < at - 1;   // keeps its place in the layout before it enters (see Line)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, ...e, visibility: hidden ? 'hidden' : 'visible' }}>
      <span style={{ minWidth: 130, textAlign: 'center', font: `800 44px ${SANS}`, color: C.ink, background: color, borderRadius: 14, padding: '6px 14px' }}>{value}</span>
      <span style={{ font: `600 36px/1.2 ${SANS}`, color: C.snow }}>{label}</span>
    </div>
  );
};
