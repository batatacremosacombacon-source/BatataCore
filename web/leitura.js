// Alguns enquadramentos incluem texto e elementos gráficos perto dos padrões do QR.
// Em caso de falha tente a área do ingresso vertical e o centro da câmera.
export function readCode(decode,data,width,height){
  const first=decode(data,width,height);
  if(first?.data?.startsWith('BC3:'))return first;
  function region(cx,cy,w,h){
    const left=Math.floor(cx-w/2),top=Math.floor(cy-h/2);
    const sample=new Uint8ClampedArray(w*h*4);
    for(let row=0;row<h;row++){
      const index=((top+row)*width+left)*4;
      sample.set(data.subarray(index,index+w*4),row*w*4);
    }
    const qr=decode(sample,w,h);
    return qr?.data?.startsWith('BC3:')?qr:null;
  }
  if(width<100||height<100)return null;
  if(height>width*1.28){
    const ticket=region(width/2,height*.745,Math.round(width*.55),Math.round(height*.27));
    if(ticket)return ticket;
  }
  const size=Math.floor(Math.min(width,height)*.72);
  return region(width/2,height/2,size,size);
}
