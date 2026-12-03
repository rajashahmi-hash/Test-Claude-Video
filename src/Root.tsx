import {Composition} from 'remotion';
import {Reel} from './Reel';
import edl from './edl.json';
import {makeUgreenReel} from './ugreen/UgreenReel';
import {makeTnwReel} from './tnw/TnwReel';
import ugreenJson from './ugreen/edl.json';
import ugreen60Json from './ugreen/edl60.json';
import tnwJson from './tnw/edl.json';
import tnw60Json from './tnw/edl60.json';
import {Viltrox60, edl as viltrox60Edl} from './viltrox60/Viltrox60';
import {makeRkReel} from './rk/RkReel';
import rkJson from './rk/edl.json';
import rk60Json from './rk/edl60.json';
import {makeVivaReel} from './viva/VivaReel';
import vivaJson from './viva/edl.json';
import {makeDdpaiReel} from './ddpai/DdpaiReel';
import ddpaiJson from './ddpai/edl.json';
import {UgreenCar, UGREEN_CAR_FRAMES} from './ugreencar/UgreenCar';
import {Cover, COVERS} from './covers/Covers';
import {PowerbankReel, POWERBANK_FRAMES} from './powerbank/PowerbankReel';
import {ChargerReel, CHARGER_FRAMES} from './charger/ChargerReel';
import {ChairReel, CHAIR_FRAMES} from './chair/ChairReel';
import {BagReel, BAG_FRAMES} from './bag/BagReel';
import {DrillReel, DRILL_FRAMES} from './drill/DrillReel';
import {BagV2, BAGV2_FRAMES} from './bag2/BagV2';
import {END_CARD} from './engine/edl';
import {PRODUCTS} from './templates/registry';

const common = {fps: 30, width: 1080, height: 1920} as const;
const ugreen = makeUgreenReel(ugreenJson);
const ugreen60 = makeUgreenReel(ugreen60Json);
const tnw = makeTnwReel(tnwJson);
const tnw60 = makeTnwReel(tnw60Json);
const rk = makeRkReel(rkJson);
const rk60 = makeRkReel(rk60Json);
const viva = makeVivaReel(vivaJson);
const ddpai = makeDdpaiReel(ddpaiJson);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ViltroxReel" component={Reel} durationInFrames={edl.total + 45} {...common} />
    <Composition id="UgreenReel" component={ugreen.Comp} durationInFrames={ugreen.edl.total + END_CARD} {...common} />
    <Composition id="TnwReel" component={tnw.Comp} durationInFrames={tnw.edl.total + END_CARD} {...common} />
    <Composition id="Viltrox60" component={Viltrox60} durationInFrames={viltrox60Edl.total + END_CARD} {...common} />
    <Composition id="Ugreen60" component={ugreen60.Comp} durationInFrames={ugreen60.edl.total + END_CARD} {...common} />
    <Composition id="Tnw60" component={tnw60.Comp} durationInFrames={tnw60.edl.total + END_CARD} {...common} />
    <Composition id="RkReel" component={rk.Comp} durationInFrames={rk.edl.total + END_CARD} {...common} />
    <Composition id="Rk60" component={rk60.Comp} durationInFrames={rk60.edl.total + END_CARD} {...common} />
    <Composition id="VivaReel" component={viva.Comp} durationInFrames={viva.edl.total + END_CARD} {...common} />
    <Composition id="DdpaiReel" component={ddpai.Comp} durationInFrames={ddpai.edl.total + END_CARD} {...common} />
    <Composition id="UgreenCar" component={UgreenCar} durationInFrames={UGREEN_CAR_FRAMES} {...common} />
    <Composition id="PowerbankReel" component={PowerbankReel} durationInFrames={POWERBANK_FRAMES} {...common} />
    <Composition id="ChargerReel" component={ChargerReel} durationInFrames={CHARGER_FRAMES} {...common} />
    <Composition id="ChairReel" component={ChairReel} durationInFrames={CHAIR_FRAMES} {...common} />
    <Composition id="BagReel" component={BagReel} durationInFrames={BAG_FRAMES} {...common} />
    <Composition id="DrillReel" component={DrillReel} durationInFrames={DRILL_FRAMES} {...common} />
    <Composition id="BagV2" component={BagV2} durationInFrames={BAGV2_FRAMES} {...common} />
    {/* Config-driven products (products/<id>/product.json), registered automatically. */}
    {PRODUCTS.map((p) => (
      <Composition key={p.id} id={`Product-${p.id}`} component={p.Comp} durationInFrames={p.frames} {...common} />
    ))}
    {PRODUCTS.map((p) => (
      <Composition key={`c-${p.id}`} id={`ProductCover-${p.id}`} component={p.CoverComp} durationInFrames={1} {...common} />
    ))}
    {Object.entries(COVERS).map(([id, props]) => (
      <Composition key={id} id={`Cover-${id}`} component={Cover} defaultProps={props} durationInFrames={1} {...common} />
    ))}
  </>
);
