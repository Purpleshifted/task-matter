import json
from PIL import Image, ImageDraw, ImageFont, ImageChops
A=json.load(open('/tmp/assets.json'))
fam_order=[('관','원을 경로를 따라 쓸어 만든'),('덩이','공을 녹여 붙인'),('면','평면으로 깎은'),('방사','중심에서 되풀이한'),('틀','속을 비운 골조')]
def font(w,s): return ImageFont.truetype(f'/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc',s,index=1)
def inter(w,s): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
def obj(id):
    im=Image.open(f'grad/{id}.png').convert('RGB');w,h=im.size;m=int(w*.04);im=im.crop((m,m,w-m,h-m))
    bg=im.getpixel((5,5));im=Image.merge('RGB',[ch.point(lambda v,b=b:min(255,round(v*255/b))) for ch,b in zip(im.split(),bg)])
    diff=ImageChops.difference(im,Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>8 else 0)
    x0,y0,x1,y1=diff.getbbox();return im.crop((x0,y0,x1,y1))
W=2400;M=150;cols=6;cw=(W-2*M-260)/cols;row_h=400;top=470
H=top+len(fam_order)*row_h+170
P=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(P);ink=(24,22,30);mute=(140,136,150);faint=(222,220,228)
d.text((M,M-20),'TASK MATTER — BASE SHAPES',font=inter('SemiBold',32),fill=ink)
d.text((W-M,M-20),'19 shapes · 5 families',font=inter('Regular',32),fill=mute,anchor='ra')
d.text((M,M+50),'기본 도형 · 그라데이션',font=font('Medium',88),fill=ink)
d.text((M,M+175),'모든 할 일은 이 도형 중 하나에서 출발해 휨·비틂·비율·면 깎기로 변형돼요. 두 색 그라데이션 버전: 도형마다 기준색과 옆 색상(약 40°)을 섞었어요.',font=font('Regular',31),fill=mute)
for r,(fam,desc) in enumerate(fam_order):
    y=top+r*row_h
    d.line((M,y,W-M,y),fill=faint,width=2)
    d.text((M,y+40),fam,font=font('Medium',46),fill=ink)
    d.text((M,y+105),desc,font=font('Regular',25),fill=mute)
    items=[a for a in A if a[1]==fam]
    for k,(id,_,name,par,col) in enumerate(items):
        cx=M+260+cw*k+cw/2;box=int(min(cw,row_h)*.62)
        o=obj(id);s=box/max(o.size);o=o.resize((max(1,int(o.width*s)),max(1,int(o.height*s))),Image.LANCZOS)
        P.paste(o,(int(cx-o.width/2),int(y+40+box/2-o.height/2+20)))
        d.text((cx,y+row_h-95),name,font=font('Medium',30),fill=ink,anchor='ma')
        d.text((cx,y+row_h-52),id,font=inter('Regular',22),fill=mute,anchor='ma')
d.line((M,H-130,W-M,H-130),fill=faint,width=2)
d.text((M,H-95),'각 도형마다 고유 조절값 2개(예: 아치 = 다리 길이·끝 공, 별 = 평면/입체·뾰족함) + 공통 변형(휨·비틂·가늘어짐·비율·면 깎기)',font=font('Regular',27),fill=mute)
P.save('base-shapes-gradient.png',optimize=True)
P.resize((W//2,H//2),Image.LANCZOS).save('/tmp/bsg_prev.png')
print(P.size)
