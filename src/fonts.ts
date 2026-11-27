import {continueRender, delayRender, staticFile} from 'remotion';

// Fonts are bundled locally (public/fonts) so rendering never depends on network.
const WEIGHTS = ['500', '600', '700', '800', '900'];
const handle = delayRender('Loading Poppins');
Promise.all(
  WEIGHTS.map((w) => {
    const face = new FontFace('Poppins', `url(${staticFile(`fonts/Poppins-${w}.woff2`)}) format('woff2')`, {weight: w});
    document.fonts.add(face);
    return face.load();
  }),
)
  .then(() => continueRender(handle))
  .catch((e) => {
    console.error(e);
    continueRender(handle);
  });
