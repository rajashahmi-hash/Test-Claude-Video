import {Composition} from 'remotion';
import {Reel} from './Reel';
import edl from './edl.json';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ViltroxReel"
    component={Reel}
    durationInFrames={edl.total + 45}
    fps={30}
    width={1080}
    height={1920}
  />
);
