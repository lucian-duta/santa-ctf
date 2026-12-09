import { Composition } from 'remotion';
import { calculateIntroMetadata, Intro } from './Intro';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="IntroVideo"
        component={Intro}
        durationInFrames={5790}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ gameUrl: 'Open the game address on the projector' }}
        calculateMetadata={calculateIntroMetadata}
      />
    </>
  );
};
