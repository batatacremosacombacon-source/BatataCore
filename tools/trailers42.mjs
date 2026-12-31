// node tools/trailers42.mjs CAMINHO_FFMPEG DIRETORIO_COM_ORIGINAIS
// Fontes e licenças em docs/midia-42.md. Os originais são vídeos sem trilha.
import {Resvg} from '@resvg/resvg-js';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const [exe,folder]=process.argv.slice(2);
const films=[
  ['orbita','Noite de telescópios','ASTRONOMIA   /   SERRA DA MANTIQUEIRA','Observe a Lua nascer','#ffc76e',0],
  ['mare','Cinema na maré','CINEMA AO AR LIVRE   /   RECIFE','Uma viagem sobre o recife','#87f7de',29],
  ['luzes','Luzes na orla','FESTIVAL   /   BELO HORIZONTE','Cor e movimento no céu','#ffb286',4]
];
for(const [name,title,kind,phrase,accent,offset] of films){
  const layer=(key,contents)=>{
    const path=join(folder,name+'-'+key+'.png');
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
      <defs><linearGradient id="shadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#041730" stop-opacity="0"/><stop offset="1" stop-color="#041730" stop-opacity=".91"/></linearGradient></defs>
      <g font-family="Arial" font-weight="bold" fill="white">${contents}</g></svg>`;
    writeFileSync(path,new Resvg(svg).render().asPng());return path;
  };
  const titlePath=layer('intro',`<rect y="255" width="1280" height="465" fill="url(#shadow)"/>
    <rect x="68" y="62" width="295" height="46" rx="23" fill="#0b2548"/>
    <text x="94" y="93" font-size="21">BatataCore  /  EXEMPLO</text>
    <rect x="68" y="505" width="60" height="8" rx="4" fill="${accent}"/>
    <text x="68" y="564" fill="${accent}" font-size="25" letter-spacing="3">${kind}</text>
    <text x="64" y="648" font-size="77" letter-spacing="-3">${title}</text>`);
  const end=layer('fim',`<rect y="420" width="1280" height="300" fill="url(#shadow)"/>
    <text x="64" y="599" fill="${accent}" font-size="23" letter-spacing="4">BATATACORE   /   EVENTO FICTÍCIO</text>
    <text x="62" y="663" font-size="54" letter-spacing="-1">${phrase}</text>`);
  const args=['-y','-loglevel','error','-loop','1','-framerate','24','-t','3','-i','web/assets/'+name+'.webp',
    '-i',titlePath,'-ss',String(offset),'-t','8.2','-i',join(folder,name+'.webm'),'-i',end,
    '-filter_complex',[
      '[0:v]scale=1280:720,setsar=1[photo]',
      '[photo][1:v]overlay,format=yuv420p,fade=t=out:st=2.55:d=0.45,setpts=PTS-STARTPTS[title]',
      '[2:v]fps=24,scale=1280:720,setsar=1,trim=duration=8,setpts=PTS-STARTPTS[shot]',
      "[shot][3:v]overlay=enable='gte(t,5.1)',format=yuv420p,fade=t=in:st=0:d=.35,fade=t=out:st=7.5:d=.5[footage]",
      '[title][footage]concat=n=2:v=1:a=0[v]'].join(';').replaceAll('d=.','d=0.'),
    '-map','[v]','-an','-r','24','-c:v','libx264','-crf','23','-maxrate','1800k','-bufsize','2800k',
    '-threads','3','-movflags','+faststart','web/filmes/'+name+'.mp4'];
  execFileSync(exe,args,{windowsHide:true,stdio:'inherit'});
}
