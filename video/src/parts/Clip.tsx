// A real screen recording of the game, framed like the stills, trimmed to where the action starts.
import { Video } from '@remotion/media';
import { staticFile, useVideoConfig } from 'remotion';
import manifest from '../../public/footage/manifest.json';
import { C } from '../theme';
import type { Rect } from './Shot';

const CLIPS = manifest as unknown as Record<string, { file: string; startAt: number }>;

// `view` zooms into part of the 1920×1080 recording, like the camera on stills.
export const Clip: React.FC<{ name: string; box?: Rect; skip?: number; view?: Rect }> = ({ name, box = [120, 80, 1680, 945], skip = 0, view = [0, 0, 1920, 1080] }) => {
  const { fps } = useVideoConfig();
  const s = Math.min(box[2] / view[2], box[3] / view[3]);
  const tx = box[2] / 2 - (view[0] + view[2] / 2) * s, ty = box[3] / 2 - (view[1] + view[3] / 2) * s;
  return (
    <div style={{ position: 'absolute', left: box[0], top: box[1], width: box[2], height: box[3], borderRadius: 26, overflow: 'hidden',
      boxShadow: '0 40px 120px rgba(0,0,0,.55), 0 0 0 2px rgba(244,248,251,.12)', background: C.night }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', translate: `${tx}px ${ty}px`, scale: String(s) }}>
        <Video src={staticFile(`footage/${CLIPS[name].file}`)} muted trimBefore={Math.round((CLIPS[name].startAt + skip) * fps)} objectFit="cover" style={{ width: 1920, height: 1080 }} />
      </div>
    </div>
  );
};
