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
TM_LOOK_DEF={sphere:{size:.5,frost:.25,film:.5,rim:.5,bg:0},gradient:{spread:.5,grain:.45,sat:.55,form:.15,mix:.6,bg:0},chroma:{spread:.5,bands:.5,ink:.6,fiber:.5,drip:.5,bg:0}},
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
uniform float uMix;uniform vec4 uV;uniform float uCoh;uniform float uT;uniform float uBeat;uniform vec2 uRes;uniform vec3 uDisc;uniform float uAspect;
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
  float g=grain*(.025+.2*uP.y)*(.4+.6*cov);
  o=uNight>.5?uPaper+ink*cov*1.15+g*cov:mix(uPaper,ink,cov*.97)+g;
}else{
  /* chromatography: dark ink where the blob is; its colours travel out and separate into bands with a tide line at each front.
     무게 = the bleed runs down, 끌림 = wider bleed, 긴장 = the fronts waver, 급함 = the bleed breathes, 뭉침 = crisper bands */
  float drip=(.04+.36*uQ.x)*uV.x*uV.x;float A=0.;vec2 w=uV.z*.012*vec2(n2(uv*22.+uT)-.5,n2(uv*22.+7.-uT)-.5);
  for(int k=0;k<6;k++){float t=float(k)/5.;A=max(A,texture2D(bigMap,uv+w+vec2(0.,drip*t)).a*(1.-.5*t*t));}
  float core=texture2D(midMap,uv).a;
  float reach=mix(.75,.25,uP.x)*(1.-.25*uV.y)*(1.-.08*uBeat*uV.w);
  float fib=fb(vec2(uv.x*48.,uv.y*9.)+vec2(0.,uv.x*3.))-.5;
  float d0=clamp((.6-A)/(.6-.6*reach*.9),0.,1.),d=d0+fib*uP.w*.22*(1.-smoothstep(.8,1.,d0));
  float N=2.+floor(uP.y*3.+.5),x=clamp(d,0.,1.)*N,fr=fract(x),idx=floor(x)/max(N-1.,1.);
  vec3 band=idx<.5?mix(cA,cB,idx*2.):mix(cB,cC,idx*2.-1.);band=sat(band,1.35);
  float soft=mix(.5,.06,uCoh);float dens=mix(.38,.92,smoothstep(1.-soft-.25,1.,fr))*(1.-.45*d);
  float tide=smoothstep(.9,.985,fr)*(1.-smoothstep(.985,1.,fr))*.7;float alive=(1.-smoothstep(.93,1.,d))*(1.-step(.999,d0));
  vec3 pc=sg(band*.85);vec3 inkC=sg(mix(cA*.3,cB*.18,.4));
  float k=uP.z*1.15;
  if(uNight>.5){o=uPaper+pc*alive*(dens*.75+tide)*k;o=mix(o,sg(cA*.6),smoothstep(.45,.85,core)*k*.8);}
  else{float al=clamp(alive*(dens*k+tide*k*.6),0.,1.);vec3 P=pc*(1.-tide*.45);o=mix(uPaper,P,al);
    o=mix(o,inkC,smoothstep(.45,.85,core)*clamp(k,0.,1.)*.92);}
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
