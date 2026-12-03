import {EdlJson} from '../engine/edl';
import {BuiltProduct, makeProductReel} from './ProductReel';
import {ProductConfig} from './types';

/*
 * Discovers every products/<id>/product.json at bundle time (webpack require.context),
 * so a new product needs no Root.tsx edit. A product whose edl.json has not been built
 * yet (python3 scripts/build_product.py <id>) is skipped with a console warning.
 */
type WebpackContext = {keys(): string[]; (key: string): unknown};
type WebpackRequire = {context(dir: string, deep: boolean, re: RegExp): WebpackContext};

const configs = (require as unknown as WebpackRequire).context('../../products', true, /^\.\/[a-z0-9-]+\/product\.json$/);
const edls = (require as unknown as WebpackRequire).context('../../products', true, /^\.\/[a-z0-9-]+\/edl\.json$/);

const folder = (key: string) => key.split('/')[1];

export const PRODUCTS: BuiltProduct[] = configs
  .keys()
  .sort()
  .flatMap((key) => {
    const id = folder(key);
    const edlKey = `./${id}/edl.json`;
    if (!edls.keys().includes(edlKey)) {
      console.warn(`products/${id}: no edl.json — run: python3 scripts/build_product.py ${id}`);
      return [];
    }
    const cfg = configs(key) as ProductConfig;
    if (cfg.id !== id) throw new Error(`products/${id}/product.json: id "${cfg.id}" does not match its folder`);
    return [makeProductReel(cfg, edls(edlKey) as EdlJson)];
  });
