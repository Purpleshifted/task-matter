/* ===== Looks: one setting shared by every page (lab, app, device) =====
   A look is how a task's blob is drawn. "lab" is the lab as it always was (nothing below runs for it). The other three keep the same
   mechanism (shell = the task's shape, inside = the kind of burden, the five values act on it) and change only the picture:
     sphere   구 속 덩어리   the blob floats in a thin glass sphere; 무게 sinks it, the five values act on the inside
     gradient 그라데이션     the blob becomes a grainy colour blur on paper; 무게 lets the colour sag, 끌림 widens the haze
     chroma   크로마토그래피 the blob is an ink mark whose colours separate into bands as they bleed; 무게 = drip, 끌림 = wider bleed
   The setting lives in localStorage (tm-look-v2), so every page on the site reads the same one, and a change on one page reaches
   the others (storage event). window.TMLook.get/set/on; ?look=gradient|lab in a page's URL sets it on load.
   A renderer can still be told one look for itself with appearance.look (e.g. to compare two side by side). */
/* Chromatography is switched off for now (Hesse 2026-12-09: "크로마토그래피는 일단 빼"): it is not offered anywhere, ?look=chroma is ignored and a
   stored choice of it falls back to the lab look. Its shader, defaults and page styles are still here; put "chroma" back in this list to bring it back.
   The sphere look ("버블") is off the same way (Hesse 2026-12-09: "버블은 버리고"); put "sphere" back in this list to bring it back. */
var TM_LOOKS=["lab","gradient"],
TM_LOOK_DEF={sphere:{size:.5,frost:.25,film:.5,rim:.5,sink:1,heat:.5,bg:0},gradient:{comp:0,shape:0,count:0,apart:.25,wob:.15,depth:.5,offset:.6,angle:.5,drag:.2,edge:.5,pulse:.5,size:.5,hue:.5,order:0,sat:.5,contrast:.5,soft:.28,grain:.3,inner:.55,gdir:0,flow:.28,flowd:.3,merge:.4,spray:.14,thru:0,bg:0},chroma:{spread:.5,bands:.5,ink:.6,fiber:.5,drip:.5,dir:0,texture:.3333,crisp:.3,layers:0,cut:0,bg:0}},
TM_LOOK_KEY="tm-look-v2",
TMLook=(()=>{const W=typeof window!=="undefined"?window:null,copy=o=>JSON.parse(JSON.stringify(o));let fns=[],cur;
  const clean=o=>{const c={look:TM_LOOKS.includes(o&&o.look)?o.look:"lab",p:{}};for(const k in TM_LOOK_DEF){c.p[k]={};for(const j in TM_LOOK_DEF[k]){const v=o&&o.p&&o.p[k]?o.p[k][j]:null;c.p[k][j]=v!=null&&v!==""&&Number.isFinite(+v)?Math.min(1,Math.max(0,+v)):TM_LOOK_DEF[k][j]}}return c};
  const load=()=>{try{cur=clean(JSON.parse(W.localStorage.getItem(TM_LOOK_KEY)||"null"))}catch(_){cur=clean(null)}};load();
  const save=()=>{try{W.localStorage.setItem(TM_LOOK_KEY,JSON.stringify(cur))}catch(_){}},tell=()=>{mark();for(const f of fns)try{f(cur)}catch(e){console.warn(e)}};
  /* the page's own UI follows the look too: html[data-tm-look] is what each page's CSS keys on ("lab" = the page as it always was).
     Chromatography sets its headings in a serif, fetched only when that look is on. */
  function mark(){const d=W&&W.document;if(!d||!d.documentElement)return;d.documentElement.dataset.tmLook=cur.look;
    if(cur.look==="chroma"&&d.head&&!d.getElementById("tm-serif")){const l=d.createElement("link");l.id="tm-serif";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500;700&display=swap";d.head.appendChild(l)}}
  const api={looks:TM_LOOKS,defaults:copy(TM_LOOK_DEF),get:()=>cur,
    set(patch){const n={look:patch&&patch.look||cur.look,p:copy(cur.p)};if(patch&&patch.p)for(const k in patch.p)n.p[k]={...(n.p[k]||{}),...patch.p[k]};cur=clean(n);save();tell();return cur},
    reset(look){const n=copy(cur);n.p[look]=copy(TM_LOOK_DEF[look]);cur=clean(n);save();tell();return cur},
    on(f){fns.push(f);return()=>{fns=fns.filter(x=>x!==f)}},
    /* short text that changes whenever the picture would: pages use it in their image caches */
    sig(o){const c=o||cur;return c.look==="lab"?"lab":c.look+":"+Object.values(c.p[c.look]).map(v=>(+v).toFixed(2)).join(",")}};
  if(W){W.addEventListener("storage",e=>{if(e.key===TM_LOOK_KEY){load();tell()}});
    try{const q=new URLSearchParams(W.location.search).get("look");if(q&&TM_LOOKS.includes(q)&&q!==cur.look){cur={...cur,look:q};save()}}catch(_){}
    mark();W.TMLook=api}
  return api})(),
/* Language: one setting for the whole site, like the look. localStorage tm-lang = "ko" | "en"; TMLang.get() gives null while nobody has chosen (each page keeps its own default:
   the lab and the app Korean, the device English); TMLang.set/on,
   and a document event "tm-lang" on every change (also when another page changes it); ?lang=en|ko in a URL sets it on load. */
TMLang=(()=>{const W=typeof window!=="undefined"?window:null,K="tm-lang";let fns=[],cur=null;
  const read=()=>{try{const v=W.localStorage.getItem(K);cur=v==="en"||v==="ko"?v:null}catch(_){cur=null}},tell=()=>{try{W.document.documentElement.lang=cur||"ko"}catch(_){}for(const f of fns)try{f(cur)}catch(e){console.warn(e)}try{W.document.dispatchEvent(new Event("tm-lang"))}catch(_){}};
  const api={get:()=>cur,set(l){cur=l==="en"?"en":"ko";try{W.localStorage.setItem(K,cur)}catch(_){}tell();return cur},on(f){fns.push(f);return()=>{fns=fns.filter(x=>x!==f)}},t:(ko,en)=>cur==="en"?en:ko};
  if(W){read();try{const q=new URLSearchParams(W.location.search).get("lang");if(q==="en"||q==="ko"){cur=q;W.localStorage.setItem(K,q)}}catch(_){}
    W.addEventListener("storage",e=>{if(e.key===K){read();tell()}});W.TMLang=api}
  return api})(),
/* fragment shader for the three looks. Works in display space: tm2d() tone-maps the lab's linear HDR render the way the lab's
   own last pass does, and the paper is mixed in after that, so a look's paper is exactly the colour asked for. */
TM_LOOK_FRAG=`precision highp float;varying vec2 vUv;
uniform sampler2D srcMap;uniform sampler2D midMap;uniform sampler2D bigMap;
uniform float uMode;uniform vec4 uP;uniform vec4 uQ;uniform vec3 uPaper;uniform float uNight;uniform vec3 cA;uniform vec3 cB;uniform vec3 cC;
uniform float uMix;uniform float uG[72];uniform float uH[24];uniform vec4 uJ;uniform vec4 uR;uniform vec4 uS;uniform float uKind;uniform vec4 uV;uniform float uCoh;uniform float uT;uniform float uBeat;uniform vec2 uRes;uniform vec3 uDisc;uniform float uAspect;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 tm2d(vec3 c){
#if defined( TONE_MAPPING )
c=toneMapping(c);
#endif
return linearToOutputTexel(vec4(c,1.)).rgb;}
vec3 sg(vec3 c){return linearToOutputTexel(vec4(clamp(c,0.,1.),1.)).rgb;}
vec3 sat(vec3 c,float k){float l=dot(c,vec3(.299,.587,.114));return max(mix(vec3(l),c,k),0.);}
/* one print of the chromatography bleed at uv: rgb = band colour, a = how much of it covers the paper */
vec4 chromaAt(vec2 uv){
  float flow=(.04+.36*uQ.x)*uV.x*uV.x*(1.-uQ.y)-.3*uQ.y*uQ.y*(.45+.55*uV.y);float A=0.;vec2 w=uV.z*.012*vec2(n2(uv*22.+uT)-.5,n2(uv*22.+7.-uT)-.5);
  for(int k=0;k<6;k++){float t=float(k)/5.;A=max(A,texture2D(bigMap,uv+w+vec2(0.,flow*t)).a*(1.-.5*t*t));}
  float reach=mix(.75,.25,uP.x)*(1.-.25*uV.y)*(1.-.08*uBeat*uV.w);
  vec2 q=(uv-uDisc.xy)*vec2(uAspect,1.)/max(uDisc.z,1e-3);float th=atan(q.y,q.x),tx=floor(uQ.z*3.+.5),amp=uP.w*(.6+.8*uV.z),fib=0.;
  if(tx>.5&&tx<1.5)fib=fb(vec2(uv.x*48.,uv.y*9.)+vec2(0.,uv.x*3.))-.5;
  else if(tx>2.5)fib=.3*sin(th*16.+n2(q*2.)*4.)+(fb(q*4.)-.5)*.7;
  float d0=clamp((.6-A)/(.6-.6*reach*.9),0.,1.),d=d0+fib*amp*.22*(1.-smoothstep(.8,1.,d0));
  float N=2.+floor(uP.y*3.+.5),x=clamp(d,0.,1.)*N,fr=fract(x),idx=floor(x)/max(N-1.,1.);
  vec3 band=idx<.5?mix(cA,cB,idx*2.):mix(cB,cC,idx*2.-1.);band=sat(band,1.35);
  float soft=mix(.55,.04,clamp(.45*uCoh+.7*uQ.w,0.,1.));float dens=mix(.38,.92,smoothstep(1.-soft-.25,1.,fr))*(1.-.45*d);
  if(tx>1.5&&tx<2.5){vec2 g2=uv*uRes/(1.6+1.4*uP.w);vec2 ci=floor(g2);float sp=h2(ci),dd=length(fract(g2)-.5);dens*=smoothstep(.5,.3,dd)*step(.55-.3*amp,sp)*1.5+.15;}
  float tide=smoothstep(.9,.985,fr)*(1.-smoothstep(.985,1.,fr))*.7;float alive=(1.-smoothstep(.93,1.,d))*(1.-step(.999,d0));
  vec3 pc=sg(band*.85);float k=uP.z*1.15;
  if(uNight>.5)return vec4(pc,alive*(dens*.75+tide)*k);
  return vec4(pc*(1.-tide*.45),clamp(alive*(dens*k+tide*k*.6),0.,1.));}
float gDot(vec2 q,float r,float seed){float id=uQ.z,th=atan(q.y,q.x);
  float rw=r*(1.+uQ.w*(.17*sin(3.*th+seed*2.1+uT*.35)+.1*sin(5.*th-seed*1.3-uT*.25)+.05*sin(8.*th+seed*4.)));
  if(id<1.5)return length(q)-rw;
  if(id<2.5)return length(vec2(q.x/1.42,q.y*1.14))-rw;
  if(id<3.5){vec2 dn=normalize(uQ.xy+vec2(1e-5,0.));vec2 p=vec2(abs(dot(q,vec2(-dn.y,dn.x))),-dot(q,dn)+rw*.34);float r1=rw*.86,r2=rw*.1,h=rw*1.3,b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(p,vec2(-b,a));
    return k<0.?length(p)-r1:(k>a*h?length(p-vec2(0.,h))-r2:dot(p,vec2(a,b))-r1);} // drop: round head, tip trailing behind
  if(id<4.5){vec2 d=abs(q)-vec2(rw*.64);return length(max(d,0.))+min(max(d.x,d.y),0.)-rw*.3;}
  float k=1.7320508,sc=rw*.74;vec2 t=q/sc;t.y+=.18;t.x=abs(t.x)-1.;t.y=t.y+1./k;if(t.x+k*t.y>0.)t=vec2(t.x-k*t.y,-k*t.x-t.y)/2.;t.x-=clamp(t.x,-2.,0.);return -length(t)*sign(t.y)*sc-rw*.26;}
void main(){vec2 uv=vUv;float grain=h2(gl_FragCoord.xy+fract(uT*7.1)*vec2(31.,17.))-.5;vec3 o;
if(uMode<1.5){
  /* sphere: the scene already holds the glass and its paper; 서리 blurs what is seen inside the sphere */
  vec2 d=(uv-uDisc.xy)*vec2(uAspect,1.);float r=length(d),inside=1.-smoothstep(uDisc.z*.86,uDisc.z*.98,r);
  vec3 s=texture2D(srcMap,uv).rgb,m=texture2D(midMap,uv).rgb;o=tm2d(mix(s,m,clamp(uP.y*1.6,0.,1.)*inside));o+=grain*.035;
  /* a token: outside the sphere is the token paper, so the token comes out as a round marble */
  if(uMix>.5)o=mix(uPaper,o,1.-smoothstep(uDisc.z*.995,uDisc.z*1.02,r));
}else if(uMode<2.5){
  /* gradient, drawn from nothing but the task (no 3D render): a few soft ink dots stacked back to front, the way the reference
     sheet "30 gradient blurs" (139) is built. A dot = centre, radius, edge blur, colour, and a pull vector: the edge stays crisp
     on the side the vector points to and trails off on the other. With a fade number (last) the dot is instead swept back along
     the vector into a tail or a pill that fades by that much. The layers come from tmGradLayers() below (uG, 12 numbers each, up to
     six layers: an arrangement worked out from the task uses two to four, dots the person placed by hand can be six).
     Inside a dot the colour can run from its own colour to a second one and thin out toward one end (uH: second colour and how far it
     thins, 4 numbers a layer; uJ: the direction it runs in (xy) and how much (z)). That, the wide blur and the overlaid grain are how the
     Figma files Hesse added build theirs (Dreamy Gradient Blur, Blobs Gradients and textures, Holographic Light Gradients):
     an ellipse with a linear gradient to a second or a transparent colour, a layer blur of a quarter to all of its size, a noise tile on top.
     uQ = offset direction (xy), the shape of one dot (z: 1 round, 2 oval, 3 drop, 4 soft square, 5 soft triangle), outline wobble (w). */
  vec2 p=(uv-uDisc.xy)*vec2(uAspect,1.)/max(uDisc.z,1e-3);vec3 col=uPaper;
  /* three things taken from running the gradient plug-ins Hesse pointed to (Generative Gradients, MeshFlow Gradients, Gradient Morph):
     sprayed edge = every pixel looks up the picture a little to one side, by a fixed random step, so edges break into specks (uP.w);
     flow = the place a dot is looked up at is pushed along a smooth noise field, and each dot in front is pushed again on top of the one
     behind it, so the back dot stays calm and the front ones bend and stream (uP.x how far, uP.y how fine the bends, uR.x the task's own seed);
     melting together = where two dots come near, both swell toward each other and join by a neck (uJ.w), a smooth union of their outlines. */
  p+=(vec2(h2(gl_FragCoord.xy+vec2(3.1,7.7)),h2(gl_FragCoord.yx*1.31+vec2(17.7,1.9)))-.5)*uP.w;
  vec2 qv[6];float dd[6];vec2 pw=p;float fq=mix(.5,2.4,uP.y),fa=uP.x/(.6+.55*fq),fo=uR.x*9.7+uT*.05;
  for(int i=0;i<6;i++){float fi=float(i);if(uP.x>.001){vec2 x=pw*fq+vec2(fo+fi*3.7,fi*1.9-fo);pw+=fa*(i==0?.45:1.)*(vec2(n2(x)+.35*n2(x*2.03+7.1),n2(x+vec2(31.7,11.3))+.35*n2(x*2.03+vec2(4.3,23.9)))-.675);}
    vec2 q=pw-vec2(uG[i*12],uG[i*12+1]);q.x/=max(uG[i*12+10],.2);qv[i]=q;dd[i]=uJ.w>.001&&uG[i*12+7]>.002?gDot(q,uG[i*12+2],fi):9.;}
  for(int i=0;i<6;i++){vec4 a=vec4(uG[i*12],uG[i*12+1],uG[i*12+2],uG[i*12+3]),b=vec4(uG[i*12+4],uG[i*12+5],uG[i*12+6],uG[i*12+7]),c=vec4(uG[i*12+8],uG[i*12+9],uG[i*12+10],uG[i*12+11]);
    if(b.w<.002)continue;vec2 q=qv[i];vec4 e=vec4(uH[i*4],uH[i*4+1],uH[i*4+2],uH[i*4+3]);float tg=clamp(.5+dot(q,uJ.xy)/(2.*max(a.z,1e-3)),0.,1.)*uJ.z;
    vec2 dv=c.xy;float dl=length(dv),cov,sd=float(i),nk=0.,fd=1.;
    /* the neck: a dot swells only where the pixel is outside its neighbour, and in the neck its colour gives way to the neighbour's half way across */
    if(uJ.w>.001){float k=uJ.w*.6;for(int j=0;j<6;j++){if(j==i||dd[j]>8.)continue;float h=max(k-abs(dd[i]-dd[j]),0.)/k;nk=max(nk,h*h*k*.25*smoothstep(-.03,.1,dd[j]));if(j<i)fd*=smoothstep(-k*.5,k*.5,dd[j]-dd[i]);}fd=mix(1.,fd,smoothstep(0.,.05,dd[i]));}
    if(c.w>.001){float h=dl>1e-4?clamp(dot(q,-dv)/(dl*dl),0.,1.):0.,d=gDot(q+dv*h,a.z,sd)+a.z-nk,ss=max(a.w*(1.+h*min(dl,.6)*4.*c.w),.004);cov=(1.-smoothstep(a.z-ss,a.z+ss,d))*(1.-c.w*pow(h,2.2))*b.w;}
    else{float d=gDot(q,a.z,sd)+a.z-nk,side=dl>1e-4?max(0.,dot(q/max(length(q),1e-4),-dv/dl)):0.,rr=a.z+side*side*dl*.8,ss=max(a.w+side*dl*.6,.004);cov=(1.-smoothstep(rr-ss,rr+ss,d))*(1.-side*side*min(dl,1.6)*.55)*b.w;}
    cov=clamp(cov,0.,1.)*(1.-e.w*tg)*fd;vec3 lc=mix(b.rgb,e.rgb,tg);
    col=uNight>.5&&i==0?mix(col,lc,cov*.92):mix(col,lc,cov);}
  /* grain laid over as in the borrowed files (a noise tile in Overlay): it shows in the colour and leaves the paper clean */
  float gg=.5+grain*(.04+.5*uP.z);o=mix(2.*col*gg,1.-2.*(1.-col)*(1.-gg),step(.5,col));
}else{
  /* chromatography: dark ink where the blob is; its colours travel out and separate into bands with a tide line at each front.
     Variations from the references (sheet "크로마토그래피"): the bleed runs down (무게) or rises (번짐 방향, 끌림), its grain is smooth,
     fibrous, dotted or frilled (긴장 roughens it), the bands go crisp (하나됨), several offset prints (104; 얽힘 spreads them),
     and a knife-cut outline with the bleed kept inside (84) */
  float core=texture2D(midMap,uv).a,L=1.+floor(uR.x*3.+.5);vec3 o2=uPaper;
  for(int i=0;i<4;i++){float fi=float(i);if(fi>=L)break;
    vec2 off=fi<.5?vec2(0.):(vec2(h2(vec2(fi,4.)),h2(vec2(fi,8.)))-.5)*uDisc.z*vec2(1./uAspect,1.)*(.5+.9*uS.w);
    vec4 c=chromaAt(uv+off);float lw=fi<.5?1.:.55;
    if(uNight>.5)o2+=c.rgb*c.a*lw;else o2=mix(o2,c.rgb,c.a*lw);}
  float k=uP.z*1.15,cut=uR.y>.001?clamp(uR.y+(uCoh-.5)*.4,0.,1.):0.;vec3 inkC=sg(mix(cA*.3,cB*.18,.4));
  float inkAmt=smoothstep(.45,.85,core)*clamp(k,0.,1.)*(1.-cut);
  o=uNight>.5?mix(o2,sg(cA*.6),inkAmt*.8):mix(o2,inkC,inkAmt*.92);
  if(cut>0.){float inM=smoothstep(.4,.52,core);vec3 own=tm2d(texture2D(midMap,uv).rgb/max(core,1e-3));
    vec2 q=(uv-uDisc.xy)*vec2(uAspect,1.)/max(uDisc.z,1e-3);float sw=smoothstep(.45,.6,fb(q*1.8+vec2(fb(q*2.3),fb(q*2.3+4.))*1.4));
    vec3 insideC=mix(sat(own,1.5),mix(inkC,sat(sg(cC),1.3),.25),sw*.8);insideC=mix(insideC,o2,.35);
    o=mix(mix(o,uPaper,cut),insideC,inM*cut);o=mix(o,inkC,(1.-smoothstep(0.,.06,abs(core-.46)))*cut*.5);}
  o+=grain*.05*(1.+uP.w);
}
gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
/* The gradient look's layers, from the task. Learned by copying reference 139 cell by cell: what changes a picture there is
   (1) the colours of the stacked discs and how far apart they are in value, (2) which way and how far the inner disc sits off
   the middle, (3) an edge that is crisp on one side only, (4) how far a disc is dragged (tail, capsule), (5) flatness.
   So the task is put on those, and on nothing else (and on nothing of the old 3D model):
     the task itself (Jev's reading of its text and felt values, o.read; else tmGradRead) → 짜임, how the dots are arranged, and 점 모양
     프로젝트 색 → the dots' colours (second colour behind and pale, first colour in front)
     느끼는 부담 → how deep and how large the front dot is         무게 → the inner dots sit lower and further out
     끌림 → the drag: the body trails off behind                    긴장 → edges go crisp (and tremble a little)
     급함 → the front dot beats                                     하나됨 → the dots gather (low: they sit apart as separate drops)
   Returns {g: 4 layers x 12 numbers (cx cy r blur | r g b a | pullx pully aspect fade), dir, comp, dot, sep}. Colours are display sRGB. */
var TM_GRAD_COMPS=["core","nested","tail","pill","flat","two"],TM_GRAD_DOTS=["round","oval","drop","square","triangle"];
/* What the task itself says about the picture when nobody (Jev or the person) has chosen: read straight from the five felt values.
   Nothing here goes through the old 3D model (base shape, kind of inside). */
function tmGradRead(A){const w=A.weight||0,pl=A.pull||0,tn=A.tension||0,ur=A.urgency||0,co=A.cohesion||0,
  S={core:.5+.5*tn+.3*ur,nested:.62+.2*w,tail:.95*pl+.45*ur-.45*w,pill:.9*co+.3*(1-tn)-.35*w,flat:.85*w+.45*(1-pl)-.4*ur,two:1.05*(1-co)-.1};
  const c01=x=>Math.min(1,Math.max(0,x));
  /* flow = how open and drifting the task is, link = how much its parts hang together, haze = how unclear it still is: Jev answers these from the text; without Jev they are guessed from the five felt values */
  return{comp:Object.keys(S).reduce((a,k)=>S[k]>S[a]?k:a,"core"),dot:tn>.7?"triangle":pl>.72?"drop":w>.72?"oval":co>.8&&tn<.35?"square":"round",flow:c01(.15+.6*pl-.35*tn+.25*(1-co)),link:c01(.25+.6*co),haze:c01(.1+.55*(1-co)+.25*w-.3*tn)}}
function tmGradLayers(o){const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),W=[1,1,1],lum=c=>.299*c[0]+.587*c[1]+.114*c[2],
  sat=(c,k)=>{const l=lum(c);return c.map(v=>cl(l+(v-l)*k))},
  hsl=c=>{const M=Math.max(...c),m=Math.min(...c),l=(M+m)/2,d=M-m;if(d<1e-5)return[0,0,l];const s=d/(1-Math.abs(2*l-1)+1e-6);let h=M===c[0]?((c[1]-c[2])/d)%6:M===c[1]?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4;return[(h*60+360)%360,cl(s),l]},
  rgb=([h,s,l])=>{const C=(1-Math.abs(2*l-1))*s,x=C*(1-Math.abs((h/60)%2-1)),m=l-C/2,k=Math.floor(h/60)%6,t=[[C,x,0],[x,C,0],[0,C,x],[0,x,C],[x,0,C],[C,0,x]][k];return t.map(v=>cl(v+m))},
  turn=(c,deg)=>{const q=hsl(c);q[0]=(q[0]+deg+720)%360;return rgb(q)};
  const A=o.A,P=o.P,R=o.read||{},own=tmGradRead(A),w=A.weight||0,pl=A.pull||0,tn=A.tension||0,ur=A.urgency||0,co=A.cohesion||0,t=o.t||0,mo=o.motion?1:0;
  let comp=Math.round((P.comp||0)*6);if(!comp)comp=TM_GRAD_COMPS.indexOf(R.comp||own.comp)+1||1;
  let dot=Math.round((P.shape||0)*5);if(!dot)dot=TM_GRAD_DOTS.indexOf(R.dot||own.dot)+1||1;
  const b=cl(o.b+((P.depth??.5)-.5)*1.4),c1=sat(o.c1,1.15),c2=(c=>{const l=lum(c);return l>.86?c.map(v=>v*.86/l):c})(sat(o.c2,1.5)),c3=sat(o.c3||o.c1,1.15),light=mx(c2,W,.1),mid=mx(c1,c3,.35),
    deep=mx(c1,[.11,.04,.2],cl((.22+.68*b)*(.5+(P.contrast??.5)))),bright=mx(c3,W,.25);
  let ang=-.6+((P.angle??.5)-.5)*6.2832;ang+=(-1.5708-ang)*w*.8+mo*.06*Math.sin(t*.7);const dx=Math.cos(ang),dy=Math.sin(ang);
  const off=(.16+.55*(P.offset??.6)+.25*w)*(1.3-.95*co)*(1+mo*.04*Math.sin(t*.9)),
    sb=(.02+.2*(P.soft??.28)+.7*(P.soft??.28)*(P.soft??.28))*(1.25-cl(tn*.9+((P.edge??.5)-.5)*1.2)),dg=(P.drag??.2)*1.2*(.25+1.3*pl),
    pu=1+(.03+.2*(P.pulse??.5))*(o.beat||0)*ur,cr=(.36+.16*b)*pu,jit=i=>mo*tn*.012*Math.sin(t*(27+i*4)+i*2);
  const D=(k)=>[dx*dg*k,dy*dg*k];let L;
  /* dots the person placed by hand in the lab (o.dots: x y r s c dx dy a f, c2 = the colour a dot runs into): they are drawn as they are.
     The arrangement, the count, "apart" and the colour rules below are for the picture worked out from the task and do not touch them. */
  const hx=v=>/^#[0-9a-f]{6}$/i.test(v||"")?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255):null,hex=c=>"#"+c.map(v=>Math.round(cl(v)*255).toString(16).padStart(2,"0")).join(""),
    mine=Array.isArray(o.dots)?o.dots.filter(d=>d&&Number.isFinite(+d.x)&&Number.isFinite(+d.y)&&+d.r>0&&hx(d.c)).slice(0,6):[],custom=mine.length>0;
  if(custom)L=mine.map((d,i)=>({c:[cl(+d.x,-2.5,2.5),cl(+d.y,-2.5,2.5)],r:cl(+d.r,.05,1.8)*(i===mine.length-1?pu:1),s:cl(+d.s||0,.004,1.4),col:hx(d.c),c2:hx(d.c2),d:[+d.dx||0,+d.dy||0],a:cl(+d.a||1,.3,3),f:cl(+d.f||0)}));
  else if(comp===2)L=[{c:[0,0],r:1,s:sb*1.3,col:light,d:D(1)},{c:[dx*off*.3,dy*off*.3],r:.78,s:sb,col:mid,d:D(.5)},{c:[dx*off*.62,dy*off*.62],r:.56,s:sb*.8,col:deep,d:D(.3)},{c:[dx*off*.98,dy*off*.98],r:.29*pu,s:sb*.7,col:bright,d:D(.1)}];
  else if(comp===3){const k=1.1+.9*pl+1.2*((P.drag??.2)-.2),r=.5;L=[{c:[dx*.42,dy*.42],r,s:sb*.5,col:mx(c3,c2,.3),d:[dx*k,dy*k],f:.97},{c:[dx*.42,dy*.42],r:r*.97,s:sb*.6,col:mid,d:[dx*k*.42,dy*k*.42],f:1},{c:[dx*(.42+.1*off),dy*(.42+.1*off)],r:r*(.56+.2*b)*pu,s:sb*.7,col:deep,d:[dx*.12,dy*.12]}]}
  else if(comp===4){const len=.85+.3*w+.5*((P.drag??.2)-.2)+.3*pl,r=.44,hy=len/2;L=[{c:[0,hy],r,s:sb*.4,col:c2,d:[0,len],f:.1},{c:[0,hy],r:r*.9,s:sb*.5,col:mid,d:[0,len*.55],f:1},{c:[0,hy+.02],r:r*(.62+.2*b)*pu,s:sb*.7,col:deep,d:[0,.3],f:.9}]}
  else if(comp===5){const sx=dx<0?-1:1;L=[{c:[0,0],r:.6,s:sb*1.2,col:mx(c2,W,.35),d:[sx*dg*.8,0],a:1.75},{c:[sx*off*.55,-.02*w],r:.36,s:sb,col:mx(mid,W,.15),d:[sx*dg*.6,0],a:1.7},{c:[sx*off*.95,-.04*w],r:.2*pu,s:sb*.7,col:mx(c1,deep,.4+.5*b),d:[0,0],a:1.6}]}
  else if(comp===6)L=[{c:[0,0],r:1,s:sb*1.3,col:light,d:D(1)},{c:[dx*off*.2+dy*.26,dy*off*.2-dx*.26],r:.55,s:sb,col:bright,d:D(.4)},{c:[dx*off*.5-dy*.2,dy*off*.5+dx*.2],r:.5*pu,s:sb*.8,col:mx(c1,deep,.3+.6*b),d:D(.2)}];
  else L=[{c:[0,0],r:1,s:sb*1.3,col:light,d:D(1)},{c:[dx*off*.6,dy*off*.6],r:.68,s:sb,col:mid,d:D(.5)},{c:[dx*off,dy*off],r:cr,s:sb*.65,col:deep,d:D(.15)}];
  /* how many dots: as the arrangement has them, or 2, 3, 4 */
  const want=custom?0:[0,2,3,4][Math.round((P.count||0)*3)]||0;
  if(want===2&&L.length>2)L=[L[0],L[L.length-1]];else if(want===3&&L.length>3)L.splice(1,1);
  else if(want===4&&L.length<4){const z=L[L.length-1];L.push({c:[z.c[0]+dx*z.r*.3,z.c[1]+dy*z.r*.3],r:z.r*.42,s:z.s*.8,col:bright,d:[0,0],a:z.a})}
  /* how far the dots sit apart: 0 nested (as composed), 1 separate drops side by side */
  const n=L.length,sep=custom?0:cl((R.apart!=null?R.apart:1-co)*(.2+1.6*(P.apart??.25)));
  if(sep>.01){if(comp===3||comp===4){const v=L[0].d,vl=Math.hypot(v[0],v[1])||1;for(let i=1;i<n;i++){L[i].c=[L[i].c[0]-v[0]/vl*sep*i*.5,L[i].c[1]-v[1]/vl*sep*i*.5];L[i].r*=1-.3*sep;if(L[i].f)L[i].d=[L[i].d[0]*(1-sep),L[i].d[1]*(1-sep)]}}
    else{const Rt=n===2?.52:n===3?.45:.39,rad=n===2?.5:.62;for(let i=0;i<n;i++){const a=ang+Math.PI+i*6.2832/n,T=[Math.cos(a)*rad,Math.sin(a)*rad*(L[i].a?.5:1)],l=L[i];l.c=[l.c[0]+(T[0]-l.c[0])*sep,l.c[1]+(T[1]-l.c[1])*sep];l.r+=(Rt*(i===n-1?.9:1)-l.r)*sep;l.d=[l.d[0]*(1-.6*sep),l.d[1]*(1-.6*sep)]}}}
  /* colours: order (pale outside / deep outside), how far the hues spread from one family to contrasting, saturation */
  let cols=L.map(l=>l.col);if(!custom&&(P.order||0)>=.5)cols.reverse();
  const hue=cl((P.hue??.5)+(R.colours!=null?(R.colours-.5)*.6:0)),TURN=[-62,28,0,150],sk=.4+1.2*(P.sat??.5);
  if(!custom)cols=cols.map((c,i)=>{let k=c;if(hue<.5){const q=hsl(c1),tint=rgb([q[0],Math.max(q[1],.35),cl(lum(c),.12,.92)]);k=mx(c,tint,(.5-hue)*2)}else if(hue>.5)k=turn(c,TURN[i===n-1&&n<4?2:i]*(hue-.5)*2);return sat(k,sk)});
  /* inside a dot: the back dot runs into the third colour (or, when that is far off in hue, a neighbour of its own, so the run stays clean) and thins to half, the others thin out to nothing at one end */
  const fin=c=>{let k=c;if(hue<.5){const q=hsl(c1),tint=rgb([q[0],Math.max(q[1],.35),cl(lum(c),.12,.92)]);k=mx(c,tint,(.5-hue)*2)}return sat(k,sk)},hd=((hsl(c3)[0]-hsl(cols[0])[0]+540)%360)-180,c3f=Math.abs(hd)<=100?fin(mx(c3,W,.12)):mx(turn(cols[0],hd<0?-45:45),W,.12),h=[],ga=(.75+.75*(P.gdir||0))*6.2832;
  for(let i=0;i<6;i++){if(!L[i]){h.push(0,0,0,0);continue}const k=custom?L[i].c2||(i?cols[i]:mx(turn(cols[0],40),W,.12)):i?cols[i]:c3f;h.push(k[0],k[1],k[2],i?(i===n-1?.85:1):.5)}
  const g=[];for(let i=0;i<6;i++){const l=L[i];if(!l){g.push(0,0,0,0,0,0,0,0,0,0,1,0);continue}const k=cols[i];g.push(l.c[0]+(i?jit(i):0),l.c[1]+(i?jit(i+3):0),l.r,Math.max(.004,l.s),k[0],k[1],k[2],i?.96-.5*(P.thru||0):.96,l.d[0],l.d[1],l.a||1,l.f||0)}
  /* flow, melting together and sprayed edges: the slider sets how far each may go, the reading of the task (Jev's, else the five felt values) how much of that is used */
  const rd=(k)=>R[k]!=null?R[k]:own[k],flow=cl((P.flow??.3)*1.5*(.15+1.1*rd("flow")),0,.75),merge=cl((P.merge??.4)*1.6*(.15+1.1*rd("link")),0,.9),spray=cl((P.spray??.2)*1.1*(.1+1.2*rd("haze")),0,.7);
  /* lay = the layers as plain dots (the form o.dots takes), so the lab can hand the picture worked out from the task to the person to move */
  const r3=v=>Math.round(v*1e3)/1e3,lay=L.map((l,i)=>({x:r3(l.c[0]),y:r3(l.c[1]),r:r3(l.r),s:r3(Math.max(.004,l.s)),c:hex(cols[i]),dx:r3(l.d[0]),dy:r3(l.d[1]),a:r3(l.a||1),f:r3(l.f||0)}));
  return{g,h,gd:[Math.cos(ga),Math.sin(ga)],dir:[dx,dy],comp,dot,sep,read:own,flow,flowd:P.flowd??.3,merge,spray,lay,custom}}
/* paper colours (display space) for each look: light and night */
var TM_LOOK_PAPER={sphere:["#e8e5ef","#09090c"],gradient:["#f2f2f4","#0c0c0f"],chroma:["#f3f1ea","#0d0d10"]};
/* scene background that tone-maps to a given display colour (so the sphere's paper matches page colour exactly) */
function tmUnTone(hex,exp){const c=new Ct(hex),t=[c.r,c.g,c.b],fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),
  f=x=>{const k=exp/.6,r=x[0]*k,g=x[1]*k,b=x[2]*k,R=fit(.59719*r+.35458*g+.04823*b),G=fit(.076*r+.90834*g+.01566*b),B=fit(.0284*r+.13383*g+.83777*b);
    return[1.60475*R-.53108*G-.07367*B,-.10208*R+1.10813*G-.00605*B,-.00327*R-.07276*G+1.07602*B].map(v=>Math.min(1,Math.max(0,v)))};
  let x=t.map(v=>v*.9+.001);for(let i=0;i<60;i++){const y=f(x);for(let k=0;k<3;k++){x[k]=Math.max(0,x[k]+(t[k]-y[k])*(1+x[k]*2))}}
  return new Ct(x[0],x[1],x[2])}
/* the glass sphere: additive reflections only (colour black), so whatever sits inside stays visible; thin film = 무지개빛 */
function tmSphere(){const W=72,H=48,P=[],I=[];for(let y=0;y<=H;y++){const v=y/H*Math.PI,sy=Math.sin(v),cy=Math.cos(v);for(let x=0;x<=W;x++){const u=x/W*2*Math.PI;P.push(Math.cos(u)*sy,cy,Math.sin(u)*sy)}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=y*(W+1)+x,b=a+W+1;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new ke;g.setAttribute("position",new he(P,3));g.setAttribute("normal",new he(P.slice(),3));g.setIndex(I);
  const m=new oi({color:0,roughness:.05,metalness:0,clearcoat:1,clearcoatRoughness:.02,iridescence:.5,iridescenceIOR:1.3,iridescenceThicknessMinimum:120,iridescenceThicknessMaximum:520,envMapIntensity:2.2,transparent:!0,depthWrite:!1,blending:2});
  const o=new ee(g,m);o.renderOrder=10;o.visible=!1;o.name="Task Matter / look sphere";
  /* a faint inner edge so the sphere reads on light paper */
  const e=new ee(g,new Je({vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader:"uniform float uA;uniform vec3 uC;varying vec3 vN;varying vec3 vV;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC,uA*pow(f,5.));}",
    uniforms:{uA:{value:.35},uC:{value:new Ct(.25,.22,.38)}},transparent:!0,depthWrite:!1}));e.renderOrder=9;o.add(e);o.userData.edge=e;
  return o}
