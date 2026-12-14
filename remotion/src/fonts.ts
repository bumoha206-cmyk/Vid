import {continueRender, delayRender, staticFile} from 'remotion';

export const FONT = 'Cairo';

const ARABIC = 'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0898-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const faces: [string, string, string][] = [
  ['fonts/cairo-arabic-900-normal.woff2', '900', ARABIC],
  ['fonts/cairo-arabic-700-normal.woff2', '700', ARABIC],
  ['fonts/cairo-latin-900-normal.woff2', '900', LATIN],
  ['fonts/cairo-latin-700-normal.woff2', '700', LATIN],
];

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading Cairo font');
  Promise.all(
    faces.map(([file, weight, unicodeRange]) => {
      const face = new FontFace(FONT, `url(${staticFile(file)}) format('woff2')`, {weight, unicodeRange});
      document.fonts.add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
}
