// Santa's sleigh flying over the North Pole rooftops, drawn with the game's own artwork and animated frame by frame
// (galloping legs, a gentle bob, rooftops sliding past), so it renders exactly the same every time.
import { interpolate, useCurrentFrame } from 'remotion';
// @ts-ignore: the game's art module is plain JavaScript
import { HILLS_SVG, SLEIGH_SVG, townSvg } from '../../../js/sky.js';
import { Sky } from './Sky';

const TOWN: string = townSvg();

export const Flight: React.FC<{ d: number; from?: number; to?: number; y?: number; width?: number }> = ({ d, from = -700, to = 2100, y = 300, width = 620 }) => {
  const frame = useCurrentFrame();
  const leg = Math.sin(frame / 2.4) * 28;
  const slide = (speed: number) => `${-((frame * speed) % 1920)}px 0px`;
  return (
    <>
      <Sky />
      <style>{`.flight .leg{transform-box:fill-box;transform-origin:50% 0;rotate:${leg}deg}.flight .leg.b{rotate:${-leg}deg}`}</style>
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: 3840, height: 360, display: 'flex', opacity: 0.9, translate: slide(2) }}
        dangerouslySetInnerHTML={{ __html: HILLS_SVG.replace('<svg', '<svg style="width:1920px;height:360px"') + HILLS_SVG.replace('<svg', '<svg style="width:1920px;height:360px"') }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: 3840, height: 280, display: 'flex', translate: slide(5) }}
        dangerouslySetInnerHTML={{ __html: (TOWN + TOWN).replaceAll('<svg', '<svg style="width:1920px;height:280px"') }} />
      <div className="flight" style={{ position: 'absolute', top: y, width,
        left: interpolate(frame, [0, d], [from, to]),
        translate: `0px ${Math.sin(frame / 14) * 12}px`, rotate: `${Math.sin(frame / 14 + 1) * -1.5}deg`,
        filter: 'drop-shadow(0 18px 30px rgba(0,0,0,.35))' }}
        dangerouslySetInnerHTML={{ __html: SLEIGH_SVG }} />
    </>
  );
};
