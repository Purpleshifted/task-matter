/* ===== Looks: one setting shared by every page (lab, app, device) =====
   A look is how a task's blob is drawn. "lab" is the lab as it always was (nothing below runs for it). The other three keep the same
   mechanism (shell = the task's shape, inside = the kind of burden, the five values act on it) and change only the picture:
     sphere   구 속 덩어리   the blob floats in a thin glass sphere; 무게 sinks it, the five values act on the inside
     gradient 그라데이션     the blob becomes a grainy colour blur on paper; 무게 lets the colour sag, 끌림 widens the haze
     chroma   크로마토그래피 the blob is an ink mark whose colours separate into bands as they bleed; 무게 = drip, 끌림 = wider bleed
   The setting lives in localStorage (tm-look-v1), so every page on the site reads the same one, and a change on one page reaches
   the others (storage event). window.TMLook.get/set/on; ?look=sphere|gradient|chroma|lab in a page's URL sets it on load.
   A renderer can still be told one look for itself with appearance.look (e.g. to compare two side by side). */
var TM_LOOKS=["lab","sphere","gradient","chroma"],
TM_LOOK_DEF={sphere:{size:.5,frost:.25,film:.5,rim:.5,sink:1,heat:.5,bg:0},gradient:{spread:.5,grain:.45,sat:.55,form:.15,mix:.6,core:.5,offset:0,rings:0,sparkle:0,rays:0,edge:0,inner:0,lines:0,colors:.5,angle:.5,bg:0},chroma:{spread:.5,bands:.5,ink:.6,fiber:.5,drip:.5,dir:0,texture:.3333,crisp:.3,layers:0,cut:0,bg:0}},
TM_LOOK_KEY="tm-look-v1",
TMLook=(()=>{const W=typeof window!=="undefined"?window:null,copy=o=>JSON.parse(JSON.stringify(o));let fns=[],cur;
  const clean=o=>{const c={look:TM_LOOKS.includes(o&&o.look)?o.look:"lab",p:{}};for(const k in TM_LOOK_DEF){c.p[k]={};for(const j in TM_LOOK_DEF[k]){const v=o&&o.p&&o.p[k]?o.p[k][j]:null;c.p[k][j]=v!=null&&v!==""&&Number.isFinite(+v)?Math.min(1,Math.max(0,+v)):TM_LOOK_DEF[k][j]}}return c};
  const load=()=>{try{cur=clean(JSON.parse(W.localStorage.getItem(TM_LOOK_KEY)||"null"))}catch(_){cur=clean(null)}};load();
  const save=()=>{try{W.localStorage.setItem(TM_LOOK_KEY,JSON.stringify(cur))}catch(_){}},tell=()=>{for(const f of fns)try{f(cur)}catch(e){console.warn(e)}};
  const api={looks:TM_LOOKS,defaults:copy(TM_LOOK_DEF),get:()=>cur,
    set(patch){const n={look:patch&&patch.look||cur.look,p:copy(cur.p)};if(patch&&patch.p)for(const k in patch.p)n.p[k]={...(n.p[k]||{}),...patch.p[k]};cur=clean(n);save();tell();return cur},
    reset(look){const n=copy(cur);n.p[look]=copy(TM_LOOK_DEF[look]);cur=clean(n);save();tell();return cur},
    on(f){fns.push(f);return()=>{fns=fns.filter(x=>x!==f)}},
    /* short text that changes whenever the picture would: pages use it in their image caches */
    sig(o){const c=o||cur;return c.look==="lab"?"lab":c.look+":"+Object.values(c.p[c.look]).map(v=>(+v).toFixed(2)).join(",")}};
  if(W){W.addEventListener("storage",e=>{if(e.key===TM_LOOK_KEY){load();tell()}});
    try{const q=new URLSearchParams(W.location.search).get("look");if(q&&TM_LOOKS.includes(q)&&q!==cur.look){cur={...cur,look:q};save()}}catch(_){}
    W.TMLook=api}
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
uniform float uMix;uniform vec4 uR;uniform vec4 uS;uniform float uKind;uniform vec4 uV;uniform float uCoh;uniform float uT;uniform float uBeat;uniform vec2 uRes;uniform vec3 uDisc;uniform float uAspect;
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
void main(){vec2 uv=vUv;float grain=h2(gl_FragCoord.xy+fract(uT*7.1)*vec2(31.,17.))-.5;vec3 o;
if(uMode<1.5){
  /* sphere: the scene already holds the glass and its paper; 서리 blurs what is seen inside the sphere */
  vec2 d=(uv-uDisc.xy)*vec2(uAspect,1.);float r=length(d),inside=1.-smoothstep(uDisc.z*.86,uDisc.z*.98,r);
  vec3 s=texture2D(srcMap,uv).rgb,m=texture2D(midMap,uv).rgb;o=tm2d(mix(s,m,clamp(uP.y*1.6,0.,1.)*inside));o+=grain*.035;
  /* a token: outside the sphere is the token paper, so the token comes out as a round marble */
  if(uMix>.5)o=mix(uPaper,o,1.-smoothstep(uDisc.z*.995,uDisc.z*1.02,r));
}else if(uMode<2.5){
  /* gradient: colour of the blob, blurred wide, sprayed on paper with grain. 무게 sags it, 끌림 widens it, 긴장 shivers the edge,
     급함 pulses it, 뭉침 tightens the edge */
  vec2 j=uV.z*.006*vec2(n2(uv*40.+uT*3.)-.5,n2(uv*40.-uT*2.7+5.)-.5);float drip=.16*uV.x*uV.x;vec4 F=vec4(0.);
  for(int k=0;k<5;k++){float t=float(k)/4.;vec4 q=texture2D(bigMap,uv+j+vec2(0.,drip*t));F=max(F,q*(1.-.35*t*t));}
  vec3 col=F.rgb/max(F.a,1e-3);float a=F.a*(1.+.22*uBeat*uV.w);
  float lo=mix(.01,.12,uCoh),hi=mix(.6,.28,uCoh)*mix(1.,.7,uP.x);float cov=smoothstep(lo,hi,a);
  float drift=fb(uv*3.+vec2(uT*.05,0.));vec3 tint=mix(cA,cC,smoothstep(.25,.75,drift+(.5-uv.y)*.4));
  float lum=dot(col,vec3(.299,.587,.114));vec3 pal=mix(tint,cB,.35*smoothstep(.5,1.,a));col=sat(mix(col,pal*(.55+.9*min(lum,1.2)),uQ.x),1.+2.2*uP.z)*(.8+.5*smoothstep(.2,1.,a))*(uNight>.5?1.:.62);
  vec3 ink=tm2d(col);vec4 s=texture2D(srcMap,uv);vec3 form=tm2d(s.rgb/max(s.a,1e-3));ink=mix(ink,form,uP.w*.85*smoothstep(.3,.9,s.a));
  /* the variations found across the references (sheet "그라데이션"), drawn around the blob: q = blob coordinates, 1 = blob radius */
  vec2 q=(uv-uDisc.xy)*vec2(uAspect,1.)/max(uDisc.z,1e-3);float r=length(q),th=atan(q.y,q.x),px=1.5/(uRes.y*max(uDisc.z,1e-3));
  vec2 cs=vec2(cos(th),sin(th));float L=dot(ink,vec3(.299,.587,.114));
  /* 색 수: one colour and white (135) … the blob's own colours … a rainbow (99, 120) */
  vec3 mono=mix(sg(cA)*1.05,vec3(1.),pow(L,1.6)*.55),rb=.5+.5*cos(6.2832*(1.5*fb(q*1.05+vec2(uT*.02,0.))+.18*q.y+vec3(0.,.33,.67)));
  ink=uS.y<.5?mix(ink,mono,(.5-uS.y)*2.):mix(ink,mix(rb,vec3(1.),.12)*(.6+.55*L),(uS.y-.5)*1.7);
  /* 안쪽 무늬: 0 = from the felt burden (the same rule as the sphere's inside), then smooth, radial burst, colonies, mottle */
  float pat=floor(uR.w*4.+.5);if(pat<.5)pat=uKind>6.5?2.:(uKind>4.5&&uKind<5.5?4.:(uKind>1.5&&uKind<2.5?3.:(uKind>2.5&&uKind<3.5?5.:1.)));
  float inside=smoothstep(.08,.5,cov);
  if(pat>1.5&&pat<2.5){float k=fract(th/6.2832*30.+.15*n2(vec2(r*4.,th*3.))),id=floor(th/6.2832*30.);float m3=mod(id,3.);
    vec3 sc=m3<.5?sg(cA):(m3<1.5?sg(cB):sg(cC));sc=sat(sc,1.3);float spoke=smoothstep(.0,.12,k)*smoothstep(.62,.5,k),len=smoothstep(1.1,.55+.35*h2(vec2(id,3.)),r);
    ink=mix(ink,mix(ink*.35,sc,spoke),inside*len*.7*smoothstep(.06,.22,r));ink=mix(ink,vec3(1.,.97,.9),smoothstep(.22,.05,r)*inside);}
  else if(pat>2.5&&pat<3.5){float cl=smoothstep(.5,.62,fb(q*2.6+3.))*smoothstep(.25,.6,r)*smoothstep(1.1,.75,r),sp=h2(floor(q*80.));
    vec3 cc=sp>.8?vec3(.97,.95,.93):(sp>.6?sg(vec3(.1,.3,.06)):sat(sg(cC),1.3)*(.8+.4*sp));ink=mix(ink,cc,cl*inside*.95);ink=mix(ink,vec3(1.),step(.97,h2(floor(q*110.)))*inside*.6);}
  else if(pat>3.5&&pat<4.5){vec2 wq=q*1.5+vec2(fb(q*2.+1.),fb(q*2.+5.))*1.3+uT*.015;float m=smoothstep(.4,.6,fb(wq)+grain*.25);
    ink=mix(ink,mix(sat(sg(cA),1.2),sat(sg(cC),1.2),m)*(.8+.3*L),.72*inside);}
  /* 동심원 띠 (124, 120): bands around the middle; 뭉침 makes their edges crisp */
  if(uQ.w>.001){float N=1.+uQ.w*3.5,band=.5+.5*cos(6.2832*(r*N-uT*.02)),sf=mix(.45,.12,uCoh),bv=smoothstep(.5-sf,.5+sf,band);
    ink=mix(ink,mix(sat(sg(cA),1.15),mix(sat(sg(cC),1.15),vec3(1.),.25),bv),min(1.,uQ.w*1.4)*.6*inside);}
  /* 핵: a bright or dark core, off the middle (139); 끌림 brightens it, 무게 pulls it down */
  float an=1.5708+uS.z*3.1416;vec2 oc=vec2(cos(an),sin(an))*uQ.z*.6+vec2(0.,-.4*uV.x*uV.x*uQ.z);
  float cf=exp(-dot(q-oc,q-oc)/mix(.22,.42,uP.x)),ce=clamp(uQ.y+(uV.y-.5)*.3,0.,1.);
  if(ce<.5){vec3 deep=sat(sg(mix(cA,cB,.5)*.22),1.5)*.55;ink=mix(ink,deep,pow(cf,.7)*(.5-ce)*2.*.95*inside);}
  else{float gl=smoothstep(.1,1.,cf);ink=mix(ink,vec3(1.,.985,.95),gl*gl*(ce-.5)*2.);cov=max(cov,gl*gl*(ce-.5)*1.6);}
  float g=grain*(.025+.2*uP.y)*(.4+.6*cov);
  o=uNight>.5?uPaper+ink*cov*1.15+g*cov:mix(uPaper,ink,cov*.97)+g;
  /* 반짝이 and 빛줄기 (91, 124): star dust that 급함 makes twinkle, and rays from the middle */
  if(uR.x>.001){vec2 gq=q*9.,ci=floor(gq);float hh=h2(ci+17.);vec2 jt=vec2(h2(ci+3.),h2(ci+9.))-.5;float dd=length(fract(gq)-.5-jt*.6);
    float tw=.55+.45*sin(uT*(2.+6.*uV.w)+hh*60.);float st=step(1.-uR.x*.45,hh)*(smoothstep(.09,.0,dd)+.5*smoothstep(.02,.0,min(abs(fract(gq).x-.5-jt.x*.6),abs(fract(gq).y-.5-jt.y*.6)))*smoothstep(.35,.0,dd));
    float fall=smoothstep(1.6,.2,r);o+=vec3(1.,.98,.94)*st*tw*fall*(uNight>.5?1.:.85);o+=step(1.-uR.x*.015,h2(floor(gl_FragCoord.xy*.7)))*fall*.6;}
  if(uR.y>.001){float ray=pow(fb(cs*9.+vec2(3.,uT*.05)),5.)*6.;float rl=exp(-r*mix(3.2,1.3,uR.y))*smoothstep(.02,.25,r)*(1.-smoothstep(1.,1.6,r));o+=vec3(1.,.97,.92)*ray*rl*(.25+.4*uR.y)*(1.+.3*uBeat*uV.w);}
  /* 선 (129): thin ellipses and a dot drawn over the blur */
  float ln=uS.x*(.35+.65*uS.w)+(pat>4.5?.5:0.);
  if(ln>.001){float K=1.+floor(ln*5.);float st=0.;for(int i=0;i<6;i++){float fi=float(i);if(fi>=K)break;
      float h1=h2(vec2(fi,7.)),h3=h2(vec2(fi,11.)),h4=h2(vec2(fi,13.));float ra=.45+.7*h1,rb2=.18+.55*h3,rot=h4*3.1416+uV.z*.06*sin(uT*3.+fi);
      vec2 c0=(vec2(h2(vec2(fi,2.)),h2(vec2(fi,5.)))-.5)*.5;vec2 e=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*(q-c0);float ev=length(e/vec2(ra,rb2));
      st=max(st,1.-smoothstep(px*.6,px*1.6,abs(ev-1.)*min(ra,rb2)));}
    vec2 dc=(vec2(h2(vec2(K,21.)),h2(vec2(K,23.)))-.5)*1.1;float dot1=smoothstep(.13+px,.13,length(q-dc));
    vec3 lc=uNight>.5?vec3(.92):vec3(.05,.05,.07);o=mix(o,lc,max(st*.85,dot1*min(1.,ln*2.)));}
  /* 테 (120, 133, 135): no frame, a glass dish, a dotted rim, or a soft pale disc; the blur stays inside it */
  float ed=floor(uR.z*3.+.5);
  if(ed>.5){float D=1.05+.45*uP.x,inD=1.-smoothstep(D-px,D+px,r);vec3 wash=mix(uPaper,sat(sg(mix(cA,cC,.5)),.7),uNight>.5?.12:.22);
    vec3 dish=uNight>.5?wash+ink*cov*1.1:mix(wash,ink,cov*.97);dish+=g;
    if(ed<1.5){float rim=smoothstep(D-.09,D-.02,r)*(1.-smoothstep(D-.02,D,r));dish=mix(dish,vec3(1.),rim*.55);dish=mix(dish,dish*.82,smoothstep(D-.03,D-.005,r)*inD);
      dish+=.18*rb*smoothstep(D-.16,D-.06,r)*(1.-smoothstep(D-.06,D-.02,r));}
    if(ed>2.5){float soft=1.-smoothstep(D-.18,D+.02,r);dish=mix(uPaper,uNight>.5?dish:mix(mix(uPaper,vec3(1.),.6),ink,cov*.97)+g,soft);inD=1.;}
    o=mix(uPaper+g*.6,dish,inD);
    if(ed>1.5&&ed<2.5){float dots=step(fract(th/6.2832*110.),.45)*(1.-smoothstep(px*.5,px*1.6,abs(r-D-.035)));o=mix(o,uNight>.5?vec3(.7):vec3(.62,.6,.6),dots*.8);}
    if(ed<1.5)o=mix(o,uNight>.5?vec3(.85):vec3(.35,.33,.36),(1.-smoothstep(0.,px*1.3,abs(r-D)))*.55);}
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
/* paper colours (display space) for each look: light and night */
var TM_LOOK_PAPER={sphere:["#e8e5ef","#09090c"],gradient:["#ebe9e4","#0c0c0f"],chroma:["#f3f1ea","#0d0d10"]};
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
