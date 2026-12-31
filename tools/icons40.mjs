import {writeFile} from 'node:fs/promises';
import {Resvg} from '@resvg/resvg-js';
import {tato} from '../web/tato.js';

for(const size of [180,192,512]){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#112852"/>
    <circle cx="100" cy="100" r="84" fill="#ffc864"/>
    <style>.wink36,.love36,.grin36,.wow36{display:none}</style>
    <g transform="translate(-6 -23)" stroke="none" fill="none">${tato.slice(tato.indexOf('>')+1,-6)}</g>
  </svg>`;
  const png=new Resvg(svg).render().asPng();
  await writeFile(new URL(`../web/assets/app${size}.png`,import.meta.url),png);
}
