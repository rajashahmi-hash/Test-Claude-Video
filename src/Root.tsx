import {Composition} from 'remotion';
import {Reel} from './Reel';
import edl from './edl.json';
import {UgreenReel, edl as ugreenEdl} from './ugreen/UgreenReel';
import {TnwReel, edl as tnwEdl} from './tnw/TnwReel';
import {END_CARD} from './engine/edl';

const common = {fps: 30, width: 1080, height: 1920} as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ViltroxReel" component={Reel} durationInFrames={edl.total + 45} {...common} />
    <Composition id="UgreenReel" component={UgreenReel} durationInFrames={ugreenEdl.total + END_CARD} {...common} />
    <Composition id="TnwReel" component={TnwReel} durationInFrames={tnwEdl.total + END_CARD} {...common} />
  </>
);
