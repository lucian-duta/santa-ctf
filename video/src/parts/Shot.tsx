// Real footage of the game, framed as a screen, with a camera that glides to points of interest, plus overlays that live
// in the game's own coordinates (1920×1080 CSS pixels): a cursor, highlight boxes and floating points.
import React from 'react';
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import manifest from '../../public/footage/manifest.json';
import { C, SANS } from '../theme';

export type Rect = [number, number, number, number];
type Still = { file: string; rects: Record<string, Rect | null> };
const STILLS = manifest as unknown as Record<string, Still>;

export const rectOf = (shot: string, key: string): Rect => {
  const r = STILLS[shot]?.rects[key];
  if (!r) throw new Error(`No rect "${key}" in shot "${shot}"`);
  return r;
};
export const centre = (r: Rect): [number, number] => [r[0] + r[2] / 2, r[1] + r[3] / 2];
export const pad = (r: Rect, p: number): Rect => [r[0] - p, r[1] - p, r[2] + 2 * p, r[3] + 2 * p];

const EASE = Easing.bezier(0.45, 0, 0.2, 1);
const FULL: Rect = [0, 0, 1920, 1080];

// Interpolates a list of [frame, value] keyframes (values are arrays of numbers).
function track(frame: number, keys: [number, number[]][]): number[] {
  if (keys.length === 1 || frame <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f0, v0] = keys[i - 1], [f1, v1] = keys[i];
    if (frame <= f1) return v0.map((v, j) => interpolate(frame, [f0, f1], [v, v1[j]], { easing: EASE }));
  }
  return keys[keys.length - 1][1];
}

type Cam = [number, Rect];   // [frame, the part of the page to show]

// A framed "screen" showing one or more stills in sequence (each from a given frame), seen through the camera.
export const Shot: React.FC<{
  shots: [number, string][];
  cams?: Cam[];
  box?: Rect;                       // where the screen sits in the video frame
  children?: React.ReactNode;       // overlays in page coordinates
}> = ({ shots, cams = [[0, FULL]], box = [120, 80, 1680, 945], children }) => {
  const frame = useCurrentFrame();
  const [x, y, w, h] = track(frame, cams.map(([f, r]) => [f, r]));
  const s = Math.min(box[2] / w, box[3] / h);
  const tx = box[2] / 2 - (x + w / 2) * s, ty = box[3] / 2 - (y + h / 2) * s;
  return (
    <div style={{ position: 'absolute', left: box[0], top: box[1], width: box[2], height: box[3], borderRadius: 26, overflow: 'hidden',
      boxShadow: '0 40px 120px rgba(0,0,0,.55), 0 0 0 2px rgba(244,248,251,.12)', background: C.night }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', translate: `${tx}px ${ty}px`, scale: String(s) }}>
        {shots.map(([from, name], i) => {
          const next = shots[i + 1]?.[0] ?? 1e6;
          const opacity = interpolate(frame, [from, from + 5, next, next + 5], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return opacity > 0 ? <Img key={name} src={staticFile(`footage/${STILLS[name].file}`)} style={{ position: 'absolute', inset: 0, width: 1920, height: 1080, opacity: i === 0 && frame < from + 5 ? 1 : opacity }} /> : null;
        })}
        {children}
      </div>
    </div>
  );
};

// A gold glow around part of the page, visible between two frames.
export const Highlight: React.FC<{ rect: Rect; from: number; to?: number; color?: string; label?: string }> = ({ rect, from, to = 1e6, color = C.gold, label }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [from, from + 8, to, to + 8], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (!o) return null;
  return (
    <div style={{ position: 'absolute', left: rect[0] - 8, top: rect[1] - 8, width: rect[2] + 16, height: rect[3] + 16, borderRadius: 14,
      border: `4px solid ${color}`, boxShadow: `0 0 0 8px ${color}33, 0 0 40px ${color}88`, opacity: o,
      scale: String(interpolate(frame, [from, from + 10], [1.08, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE })) }}>
      {label ? <div style={{ position: 'absolute', left: -4, top: -48, background: color, color: C.ink, font: `700 26px ${SANS}`, padding: '4px 12px', borderRadius: 8, whiteSpace: 'nowrap' }}>{label}</div> : null}
    </div>
  );
};

// Points (or a minus) rising from a spot on the page.
export const Pop: React.FC<{ at: number; x: number; y: number; text: string; bad?: boolean }> = ({ at, x, y, text, bad }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + 40) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, translate: `-50% ${interpolate(frame, [at, at + 40], [0, -80])}px`,
      opacity: interpolate(frame, [at, at + 6, at + 30, at + 40], [0, 1, 1, 0]), font: `800 54px ${SANS}`, color: bad ? C.bad : C.ok,
      textShadow: '0 3px 0 #fff, 0 0 18px #fff' }}>{text}</div>
  );
};

// A mouse pointer that glides between points and clicks where asked. Keys: [frame, x, y, click?].
export const Cursor: React.FC<{ keys: [number, number, number, boolean?][] }> = ({ keys }) => {
  const frame = useCurrentFrame();
  const [x, y] = track(frame, keys.map(([f, kx, ky]) => [f, [kx, ky]]));
  const click = keys.filter((k) => k[3]).map((k) => k[0]).find((f) => frame >= f && frame < f + 16);
  const press = click !== undefined ? interpolate(frame - click, [0, 4, 10], [1, 0.82, 1], { extrapolateRight: 'clamp' }) : 1;
  const show = interpolate(frame, [keys[0][0] - 6, keys[0][0]], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <>
      {click !== undefined ? (
        <div style={{ position: 'absolute', left: x, top: y, width: 90, height: 90, marginLeft: -45, marginTop: -45, borderRadius: '50%',
          border: `5px solid ${C.gold}`, opacity: interpolate(frame - click, [0, 16], [0.9, 0]), scale: String(interpolate(frame - click, [0, 16], [0.3, 1.3])) }} />
      ) : null}
      <svg width={44} height={56} viewBox="0 0 22 28" style={{ position: 'absolute', left: x - 4, top: y - 2, opacity: show, scale: String(press), transformOrigin: '4px 2px', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.45))' }}>
        <path d="M2 1 L2 22 L7.5 17 L11 26 L14.5 24.5 L11 15.5 L18.5 15.5 Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </>
  );
};
