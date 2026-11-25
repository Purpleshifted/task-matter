import json
from PIL import Image, ImageDraw, ImageFont, ImageChops
F=json.load(open('forms.json'))
keep=[0,3,4,5,7,8,11,12,13,14,16,18]
def font(w,s): return ImageFont.truetype(f'/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc',s,index=1)
def inter(w,s): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
def clean(i):
    im=Image.open(f'w{i:02d}.png').convert('RGB');w,h=im.size
    # sample background from the corners and scale it to pure white
    m=int(w*.04);im=im.crop((m,m,w-m,h-m));w,h=im.size
    bg=[sorted(im.getpixel(p)[c] for p in [(4,4),(w-4,4),(4,h-4),(w-4,h-4),(w//2,4)])[2] for c in range(3)]
    im=Image.merge('RGB',[ch.point(lambda v,b=b:min(255,round(v*255/b))) for ch,b in zip(im.split(),bg)])
    diff=ImageChops.difference(im,Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>10 else 0)
    box=diff.getbbox();cx,cy=(box[0]+box[2])/2,(box[1]+box[3])/2;r=max(box[2]-box[0],box[3]-box[1])/2*1.08
    return im,(cx,cy,r)
W,H=2400,3200;P=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(P)
ink=(26,24,32);mute=(140,136,150);faint=(205,202,212)
M=170
d.text((M,M-10),'TASK MATTER',font=inter('SemiBold',34),fill=ink)
d.text((W-M,M-10),'12 tasks, in form',font=inter('Regular',34),fill=mute,anchor='ra')
d.text((M,M+70),'할 일에, 형태를 입히다.',font=font('Medium',92),fill=ink)
d.text((M,M+205),'더 나누지 않는 하나의 행동을 떠올리면, 마음의 무게·끌림·긴장·급함·또렷함이 모양과 재질이 됩니다.',font=font('Regular',34),fill=mute)
cols,rows=4,3;top=560;bottom=H-250;cw=(W-2*M)/cols;rh=(bottom-top)/rows;icon=int(cw*.86)
C=[clean(i) for i in keep];R=max(c[1][2] for c in C)*1.02
for k,i in enumerate(keep):
    im,(cx,cy,r)=C[k];pad=Image.new('RGB',(im.width+4*int(R),im.height+4*int(R)),'white');o=2*int(R);pad.paste(im,(o,o))
    crop=pad.crop((int(cx-R)+o,int(cy-R)+o,int(cx+R)+o,int(cy+R)+o)).resize((icon,icon),Image.LANCZOS)
    x0=M+(k%cols)*cw;y0=top+(k//cols)*rh
    P.paste(crop,(int(x0+(cw-icon)/2),int(y0+20)))
    tx=x0+cw/2;ty=y0+20+icon+28
    d.text((tx,ty),F[i]['task'],font=font('Medium',38),fill=ink,anchor='ma')
    d.text((tx,ty+58),F[i]['note'],font=font('Regular',29),fill=mute,anchor='ma')
d.line((M,H-200,W-M,H-200),fill=faint,width=2)
d.text((M,H-160),'가벼움 → 위로 · 무거움 → 아래로 넓게 · 긴장 → 각과 가시 · 끌림 → 광택과 부드러움 · 막연함 → 번짐',font=font('Regular',30),fill=mute)
d.text((W-M,H-160),'Task Matter · 2026',font=inter('Regular',30),fill=mute,anchor='ra')
P.save('task-matter-poster.png',optimize=True)
P.convert('RGB').save('task-matter-poster.pdf',resolution=300)
Image.open('task-matter-poster.png').resize((900,1200),Image.LANCZOS).save('/tmp/prev.png')
