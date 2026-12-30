"""Recria três vinhetas originais e silenciosas. Python 3, Pillow, imageio-ffmpeg."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from math import sin, cos, pi
from functools import lru_cache
import os, imageio_ffmpeg as ff

DEST=Path(__file__).resolve().parents[1]/'web'/'filmes'
DEST.mkdir(parents=True,exist_ok=True)
W,H,FPS=1280,720,24
FONT=os.environ.get('BATATA_FONT','C:/Windows/Fonts/seguibl.ttf')
FILMES=[
 ('conexao','#101544','#FF7431','#FEC47C',
  [('Conexão','Criativa'),('Do rascunho','ao palco.'),('Ideias que','ganham voz.')]),
 ('design','#492B8E','#FF704D','#FFD883',
  [('Design','na Prática'),('Cor, forma','e textura.'),('Crie o seu','cartaz.')]),
 ('cafe','#092E38','#4BD6AF','#FFC461',
  [('Café com','Código'),('Um projeto.','Muitas mãos.'),('Programe','em dupla.')])]
@lru_cache(maxsize=100)
def font(size):return ImageFont.truetype(FONT,size)
def ease(t):return 1-(1-max(0,min(1,t)))**3
def render(index):
    name,bg,primary,accent,lines=FILMES[index]
    cream='#FFFAED'
    writer=ff.write_frames(str(DEST/(name+'.mp4')),(W,H),fps=FPS,codec='libx264',quality=None,output_params=['-preset','veryfast','-crf','20','-movflags','+faststart','-threads','2'])
    writer.send(None)
    for frame in range(FPS*12):
        time=frame/FPS
        scene=int(time//4)
        local=time%4
        base=Image.new('RGB',(W,H),bg)
        d=ImageDraw.Draw(base)
        x,y=980,349
        if index==0:
            for j in range(24):
                a=pi*2*j/24+.3*time
                r=200+46*sin(time*2+j*.85)+scene*15
                p=[(x+cos(a)*100,y+sin(a)*100),(x+cos(a)*r,y+sin(a)*r)]
                d.line(p,primary if j%3 else accent,16)
            d.ellipse((x-116,y-116,x+116,y+116),accent)
            for j in range(9):
                h=13+48*abs(cos(j*.9+time*5))
                dx=x+(j-4)*18
                d.rounded_rectangle((dx-5,y-h,dx+5,y+h),5,bg)
        elif index==1:
            for j in range(12):
                a=time*.52+j*.14
                w=214-j*13
                p=[(x+cos(a+k*pi/2)*w*1.32,y+sin(a+k*pi/2)*w*1.32) for k in range(4)]
                d.polygon(p,[primary,accent,bg][(j+scene)%3])
            for i in range(9):
                for j in range(3):
                    u=x+66+i*22;v=y+171+j*22+8*sin(time*3+i)
                    d.ellipse((u-5,v-5,u+5,v+5),cream)
        else:
            for j in range(7):
                r=220+j*18
                d.arc((x-r,y-r,x+r,y+r),time*36+j*12,time*36+j*12+175,primary,width=4)
            d.arc((x+50,y-18,x+209,y+120),-90,90,accent,width=32)
            d.rounded_rectangle((x-151,y-22,x+140,y+164),64,accent)
            d.rectangle((x-151,y-36,x+140,y+42),accent)
            d.text((x,y+46),'</>',font=font(66),anchor='mm',fill=bg)
            for j in range(3):
                d.line([(x-62+j*59+sin(k/17+time*3+j)*12,y-70-k) for k in range(126)],primary,10)
        d.text((74,62),'BATATACORE    /    EVENTO DE EXEMPLO',font=font(21),fill=cream)
        d.text((1206,62),f'0{scene+1}   /   03',font=font(21),fill=accent,anchor='ra')
        for j,line in enumerate(lines[scene]):
            op=ease((local-.10*j)/.76)
            f=font(min(109,int(570/font(100).getlength(line)*100)))
            if op>0:
                layer=Image.new('RGBA',(W,180))
                ImageDraw.Draw(layer).text((65,5+135*(1-op)),line,font=f,fill=cream if j==0 else accent)
                base.paste(layer,(0,209+j*129),layer)
        d.line((75,631,1204,631),'#726E80',3)
        d.line((75,631,75+1129*(time/12),631),accent,6)
        transition=ease((local-3.5)/.5) if local>3.5 else ease(local/.52)
        if local>3.5:d.rectangle((W*(1-transition),0,W,H),primary)
        elif local<.52:d.rectangle((0,0,W*(1-transition),H),primary)
        writer.send(base.tobytes())
    writer.close()
    print(name,flush=True)

if __name__=='__main__':
    for i in range(3):render(i)
