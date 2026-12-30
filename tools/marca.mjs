import woff from 'wawoff2';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Resvg} from '@resvg/resvg-js';
import {openSync} from 'fontkit';
import gif from 'gifenc';
const {GIFEncoder,quantize,applyPalette}=gif;

const base='web/assets/',out='src/adapters/pdf/';
mkdirSync(out,{recursive:true});
const ink='#071e46',cream='#fff9ef',gold='#ffae12',orange='#ef6816';
const fred=openSync('node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2');
const glyphs=fred.layout('BatataCore');
const svg=(w,h,content)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
const png=(code,w)=>new Resvg(code,{fitTo:{mode:'width',value:w}}).render();
function word(phase=1){
  let x=0;
  return glyphs.glyphs.map((glyph,i)=>{
    const step=Math.max(0,Math.min(1,(phase-i*.047)*3));
    const drop=phase===1?0:(1-step)*20-6*Math.sin(Math.PI*step);
    const label=`<g transform="translate(${128+x*.079} ${85+drop}) scale(.079 -.079)"><path opacity="${step}" fill="${i<6?orange:ink}" d="${glyph.path.toSVG()}"/></g>`;
    x+=glyphs.positions[i].xAdvance;
    return label;
  }).join('');
}
const eye=(x,blink)=>`<g transform="translate(${x} 2) scale(1 ${blink})"><ellipse fill="${ink}" rx="6" ry="9"/><circle cx="2" cy="-3" r="1.9" fill="white"/></g>`;
function head(blink=1,tilt=0,grin=1){
  return `<g transform="rotate(${tilt})" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-41 4C-38-40 29-43 40 0C53 49-55 52-41 4Z" fill="${gold}" stroke="${ink}" stroke-width="4"/>
    <path d="M-38 16Q-7 44 38 14Q30 35 0 34Q-31 34-38 16" fill="#f28b0c"/>
    <path d="M-39-7C-41-24-22-34-8-36C18-40 37-27 35-14C32-5 20-16 15-14C1-9 2-20-7-19Q-19-19-22-9Q-24-1-29-5Q-32-11-39-7" fill="${cream}" stroke="${ink}" stroke-width="4"/>
    <g stroke="${ink}" stroke-width="3.6" fill="#ff5722"><path d="M-25-39Q-20-49-10-44L4-38Q27-35 23-28L13-24L-17-34Z"/><path d="M-22-29Q-28-36-13-38L10-47Q20-49 23-41Q30-36 7-33L-7-27Q-15-23-22-29Z"/></g>
    <path d="M-14-33L16-42" stroke="#ffaf45" stroke-width="3"/>
    <path d="M-22-21l4-2M12-25l5 1M2-39l3 2" stroke="#58a832" stroke-width="3.6"/>
    ${eye(-14,blink)}${eye(14,blink)}
    <ellipse cx="-26" cy="13" rx="6" ry="3.8" fill="#ff5861"/><ellipse cx="26" cy="13" rx="6" ry="3.8" fill="#ff5861"/>
    <g transform="translate(0 14) scale(1 ${grin})"><path d="M-10-1Q0 2 10-1Q9 12 0 12Q-9 12-10-1Z" fill="${ink}" stroke="${ink}" stroke-width="2.5"/><path d="M-6 7Q0 2 6 7Q0 15-6 7" fill="#ff5368"/></g>
  </g>`;
}
function logo(t=1,animated=false) {
  const style=animated?`<style>@media(prefers-reduced-motion:no-preference){#face{transform-origin:62px 63px;animation:hello 1.8s ease-in-out 2}#type{animation:pop .55s ease-out} @keyframes hello{0%,100%,60%{transform:rotate(-6deg)}18%{transform:translateY(-5px) rotate(8deg)}38%{transform:rotate(-12deg)}}@keyframes pop{from{transform:translateX(-14px);opacity:.25}to{transform:none;opacity:1}}}</style>`:'';
  const tilt=t===1?-6:-6+12*Math.sin(t*4*Math.PI);
  return svg(552,120,`${style}<g id="face"><g transform="translate(61 66) scale(1.14)">${head(t>.69&&t<.76?.13:1,tilt)}</g></g><g id="type">${word(t)}</g>`);
}
function mascot(t,jump){
  const pi=Math.PI;
  const cycle=t*2*pi;
  const air=Math.max(0,1-((t-.45)/.33)**2);
  const up=jump?air*35:2*Math.sin(cycle);
  const swing=jump?air:Math.sin(3*cycle)*.9;
  const lift=jump?air:0;
  const hand=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-6 6Q-17 2-13-5Q-11-8-7-4L-8-14Q-6-20-2-14L0-7L2-16Q5-20 7-15L7-6Q12-11 13-5Q15 3 6 7Z" fill="${cream}" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/></g>`;
  const foot=s=>`<g transform="translate(${s*19} 28) scale(${s} 1) rotate(${-lift*(s===1?56:-33)})">
    <path d="M0 0Q-2 10 4 16" fill="none" stroke="${ink}" stroke-width="6"/>
    <path d="M-3 13Q8 9 11 13Q21 12 21 22L-3 22Z" fill="${cream}" stroke="${ink}" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M-2 18H18" stroke="${orange}" stroke-width="3"/></g>`;
  const sparks=Array.from({length:13},(_,i)=>{
    const a=2*pi*i/13;
    const r=58+10*Math.sin(cycle+a*2);
    const x=Math.cos(a)*r*1.21,y=Math.sin(a)*r;
    return `<rect x="-2" y="-5" width="4" height="10" rx="2" fill="${[orange,'#6750c3','#00ada7',gold][i%4]}" transform="translate(${x} ${y}) rotate(${i*37+t*360})"/>`;
  }).join('');
  const reach=jump?-33*swing:24*swing;
  return svg(212,212,`<ellipse cx="106" cy="181" rx="${45-up*.5}" ry="6" fill="#edd4a9"/>
    <g transform="translate(106 ${128-up}) rotate(${jump?-10*lift:3*Math.sin(cycle)})">
      ${jump?sparks:''}${foot(-1)}${foot(1)}
      <path d="M-35 10Q-56 24-61-7" stroke="${ink}" fill="none" stroke-width="7"/>
      <g transform="translate(-61 -17) rotate(${-16+Math.sin(cycle)*6})">
        <rect x="-20" y="-11" width="39" height="23" rx="4" fill="#18c4ee" stroke="${ink}" stroke-width="3.5"/>
        <path d="M0-8L3-3L8-2L4 2L5 7L0 4L-5 7L-4 2L-8-2L-3-3Z" fill="${cream}"/>
      </g><circle cx="-59" cy="-7" r="7.5" fill="${cream}" stroke="${ink}" stroke-width="3"/>
      <g transform="translate(39 9) rotate(${reach})">
        <path d="M-6 0Q19 6 22-23" stroke="${ink}" stroke-width="7" fill="none"/>
        ${hand(22,-25,14+reach)}
      </g>
      ${head(t>.78&&t<.87?.12:1,-6-8*swing,.78+.22*Math.cos(2*cycle))}
    </g>`);
}
function exportGif(name,width,draw,background){
  const encoder=GIFEncoder();
  const frames=40;
  for(let i=0;i<frames;i++){
    const source=draw(i/frames).replace(/(<svg[^>]*>)/,'$1<rect width="100%" height="100%" fill="'+background+'"/>');
    const {pixels,width:w,height:h}=png(source,width);
    const palette=quantize(pixels,100);
    const index=applyPalette(pixels,palette);
    encoder.writeFrame(index,w,h,{palette,delay:i===frames-1?600:50,repeat:0});
  }
  encoder.finish();
  writeFileSync(base+name+'.gif',encoder.bytes());
}
for(const weight of [400,800]){
  const file='node_modules/@fontsource/nunito-sans/files/nunito-sans-latin-'+weight+'-normal.woff2';
  writeFileSync(out+'nunito-'+weight+'.ttf',await woff.decompress(readFileSync(file)));
}
writeFileSync(base+'assinatura.svg',logo(1,true));
writeFileSync(base+'marca-estatica.svg',logo());
writeFileSync(base+'icone.svg',svg(112,112,'<g transform="translate(56 63) scale(1.13)">'+head(1,-5)+'</g>'));
writeFileSync(out+'marca.png',png(logo(),890).asPng());
writeFileSync(base+'aceno.svg',mascot(.02,false));
writeFileSync(base+'salto.svg',mascot(.45,true));
exportGif('aceno',300,t=>mascot(t,false),'#fffaf1');
exportGif('salto',300,t=>mascot(t,true),'#fffaf1');
exportGif('assinatura',472,t=>logo(Math.min(1,t*1.16)),'#fffaf1');
