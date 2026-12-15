/* ===== shape kit (shared by the planner and /tasks): 19 base shapes x 4 style kits (+ 겉 surfaces, view angle), rendered once per value set ===== */
const SK=(()=>{
const SHAPES = [
 {id:'capsule',ko:'알약',fam:'관',a:'길이',b:'굵기',ad:'긴',bd:'통통한'},
 {id:'arch',ko:'아치',fam:'관',a:'다리 길이',b:'끝 공',ad:'다리 긴',bd:'공 달린'},
 {id:'ring',ko:'고리',fam:'관',a:'굵기',b:'납작함',ad:'굵은',bd:'납작한'},
 {id:'coil',ko:'스프링',fam:'관',a:'감김 수',b:'굵기',ad:'촘촘한',bd:'굵은'},
 {id:'knot',ko:'매듭',fam:'관',a:'굵기',b:'꼬임',ad:'굵은',bd:'더 꼬인'},
 {id:'link',ko:'사슬',fam:'관',a:'겹침',b:'굵기',ad:'꽉 물린',bd:'굵은'},
 {id:'peanut',ko:'땅콩',fam:'덩이',a:'간격',b:'아래 크기',ad:'길쭉한',bd:'아래 큰'},
 {id:'cluster',ko:'뭉치',fam:'덩이',a:'퍼짐',b:'녹아 붙음',ad:'흩어진',bd:'녹아 붙은'},
 {id:'ribbed',ko:'주름구',fam:'덩이',a:'홈 수',b:'홈 깊이',ad:'잔주름',bd:'깊게 팬'},
 {id:'box',ko:'둥근 큐브',fam:'면',a:'비율',b:'모서리 둥글기',ad:'길쭉한',bd:'말랑한'},
 {id:'gem',ko:'다면체',fam:'면',a:'면 수',b:'모서리 둥글기',ad:'면 많은',bd:'무딘'},
 {id:'cone',ko:'뿔',fam:'면',a:'높이',b:'밑면 각',ad:'높은',bd:'각진'},
 {id:'stack',ko:'원판 쌓기',fam:'면',a:'장수',b:'두께',ad:'높이 쌓인',bd:'두꺼운'},
 {id:'twistbar',ko:'비튼 기둥',fam:'면',a:'각 수',b:'비틂',ad:'각 많은',bd:'많이 비튼'},
 {id:'sparkle',ko:'반짝 별',fam:'방사',a:'입체',b:'뾰족함',ad:'입체',bd:'뾰족한'},
 {id:'burst',ko:'성게',fam:'방사',a:'가시 수',b:'가시 길이',ad:'가시 많은',bd:'가시 긴'},
 {id:'flower',ko:'꽃',fam:'방사',a:'꽃잎 수',b:'두께',ad:'겹꽃',bd:'도톰한'},
 {id:'frame',ko:'큐브 틀',fam:'틀',a:'살 두께',b:'비율',ad:'굵은',bd:'길쭉한'},
 {id:'honeycomb',ko:'벌집',fam:'틀',a:'칸 수',b:'벽 두께',ad:'칸 많은',bd:'벽 두꺼운'},
];
const SH = Object.fromEntries(SHAPES.map(s=>[s.id,s]));
const FAMS = ['관','덩이','면','방사','틀'];
const PAL = {
  vivid:['#3D5BD9','#2BB3E0','#2FC49E','#F08A24','#E0457B','#8A5CF0','#B9CE2E','#E5533D','#F2C230','#3A3F4C'],
  pastel:['#8FA2E8','#93D3EA','#93DDC6','#F4BE8A','#EE9FBB','#BCA6F2','#D6E28C','#EE9F92','#F5DB8E','#9CA1AE'],
};
const MIND = [
  {k:'w',ko:'무게',s:['깃털','가벼움','보통','묵직','바위']},
  {k:'a',ko:'끌림',s:['피하고 싶음','시큰둥','그럭저럭','궁금','설렘']},
  {k:'t',ko:'긴장',s:['평온','살짝','신경 쓰임','조마조마','숨 막힘']},
  {k:'u',ko:'급함',s:['언젠가','이번 달','이번 주','내일','오늘']},
  {k:'o',ko:'하나됨',s:['날것','흩어짐','윤곽만','거의 됨','완결된 하나']},
];
const KITS = [
  {id:'flock',ko:'플로킹',d:'보송한 벨벳 표면, 빛을 부드럽게 먹음'},
  {id:'gloss',ko:'광택',d:'코팅된 플라스틱, 또렷한 하이라이트'},
  {id:'ceramic',ko:'얼룩 도자',d:'유약 바른 도자기에 잔 얼룩'},
  {id:'matte',ko:'무광 기하',d:'면이 보이는 무광, 가장 차분함'},
];
/* 겉 (surface): the lab's surfaces (same parameters as the lab's material table). 'none' keeps the kit default.
   털/이끼/가시 grow as shells over the body; 유리/서리 유리/젤리 let light through (transmission). */
const SURFS = [
  {id:'none',ko:'키트 그대로'},{id:'plastic',ko:'반무광'},{id:'flock',ko:'플로킹'},{id:'pearl',ko:'진주광'},{id:'cobalt',ko:'유광'},
  {id:'chrome',ko:'거울 금속'},{id:'obsidian',ko:'흑요석'},{id:'ceramic',ko:'무광 안료'},{id:'glass',ko:'유리'},{id:'frost',ko:'서리 유리'},
  {id:'jelly',ko:'젤리'},{id:'velvet',ko:'벨벳'},{id:'fur',ko:'털'},{id:'moss',ko:'이끼'},{id:'thorn',ko:'가시'},
];
const SURF_P = {
  plastic:{roughness:.48,metalness:0,clearcoat:.22,clearcoatRoughness:.4,envMapIntensity:.5},
  flock:{roughness:1,metalness:0,sheen:1,sheenRoughness:.42,sheenColor:'#ffffff',envMapIntensity:.55},
  pearl:{roughness:.23,metalness:.32,clearcoat:1,clearcoatRoughness:.12,iridescence:.85,iridescenceIOR:1.38,iridescenceThicknessRange:[180,480]},
  cobalt:{roughness:.14,metalness:.3,clearcoat:1,clearcoatRoughness:.07},
  chrome:{roughness:.07,metalness:1,clearcoat:.4,clearcoatRoughness:.08,envMapIntensity:1.2},
  obsidian:{roughness:.05,metalness:.15,clearcoat:1,clearcoatRoughness:.03,dark:.35},
  ceramic:{roughness:.83,metalness:0,clearcoat:.06,sheen:.15,sheenRoughness:.9},
  glass:{roughness:.06,metalness:0,transmission:.97,thickness:.9,ior:1.46,clearcoat:1,clearcoatRoughness:.05,attenuationDistance:.9,envMapIntensity:1.4,iridescence:.25,iridescenceIOR:1.3},
  frost:{roughness:.39,metalness:0,transmission:.96,thickness:.9,ior:1.36,clearcoat:.22,clearcoatRoughness:.3,attenuationDistance:1.2},
  jelly:{roughness:.2,metalness:0,transmission:.9,thickness:1.5,ior:1.34,attenuationDistance:.6,clearcoat:.7,clearcoatRoughness:.12,sheen:.3,sheenRoughness:.5},
  velvet:{roughness:.9,metalness:0,sheen:1,sheenRoughness:.4,sheenTint:.6},
  fur:{roughness:1,metalness:0,envMapIntensity:.5,sheen:.35,sheenRoughness:1,under:.5},
  moss:{roughness:1,metalness:0,sheen:.3,sheenRoughness:.8,sheenColor:'#e9ffd0',under:.6},
  thorn:{roughness:.55,metalness:0,clearcoat:.4,clearcoatRoughness:.3},
};
const SHELL = {
  moss: {n:12,len:.08,dens:26,w:.66,taper:.8,sparse:.1,shade:.5,vary:.65},
  thorn:{n:28,len:.34,dens:6,w:.3,taper:1.25,sparse:.4,shade:.4,vary:.3},
};
const SEE=['glass','frost','jelly'];
/* 털: the lab's own fur ("curved alpha fibers", same shader): thin tapered ribbons rooted on the surface, bent and curled per strand,
   darker at the root. Shells looked like stiff grass. */
const FUR_N=52000;
const FUR_V=`
attribute vec3 furRoot;attribute vec3 furNormal;attribute vec4 furRandom;uniform float furLength;uniform float furViewportHeight;
varying vec2 vFurUv;varying vec3 vFurRoot;varying vec2 vFurVariation;
`;
const FUR_BEGIN=`
  float t=uv.y;vec3 rootNormal=normalize(furNormal);vec3 reference=abs(rootNormal.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.);
  vec3 tangent=normalize(cross(reference,rootNormal));vec3 bitangent=cross(rootNormal,tangent);float angle=furRandom.x*6.2831853;
  vec3 bend=tangent*cos(angle)+bitangent*sin(angle);vec3 curl=cross(rootNormal,bend);
  float strandLength=mix(.018,.155,furLength)*mix(.55,1.15,furRandom.y);
  float wave=sin(t*5.8+furRandom.z*6.2831853)-sin(furRandom.z*6.2831853);
  vec3 center=furRoot+rootNormal*(t*strandLength-.0015)+bend*(t*t*strandLength*.64)+curl*(wave*t*strandLength*.14);
  vec3 fiberTangent=normalize(rootNormal+bend*(t*1.28)+curl*((wave+cos(t*5.8+furRandom.z*6.2831853)*t*5.8)*.14));
  vec3 viewDirection=normalize(-(modelViewMatrix*vec4(center,1.)).xyz);
  vec3 localView=normalize(vec3(dot(viewDirection,modelViewMatrix[0].xyz),dot(viewDirection,modelViewMatrix[1].xyz),dot(viewDirection,modelViewMatrix[2].xyz)));
  vec3 ribbonSide=normalize(cross(fiberTangent,localView)+tangent*.0001);float taper=pow(max(.035,1.-t),.55);
  float pixelWidth=2.*max(.001,-(modelViewMatrix*vec4(center,1.)).z)/(max(1.,furViewportHeight)*projectionMatrix[1][1]);
  float width=max(mix(.0045,.0070,furRandom.w)*taper,pixelWidth*.85*taper);
  vec3 transformed=center+ribbonSide*((uv.x-.5)*width);vFurUv=uv;vFurRoot=furRoot;vFurVariation=vec2(furRandom.w,furRandom.z);
`;
const FUR_F=`
uniform vec3 furColorA;uniform vec3 furColorB;uniform vec3 furColorC;uniform vec2 furSpan;varying vec2 vFurUv;varying vec3 vFurRoot;varying vec2 vFurVariation;
`;
const FUR_COLOR=`
  vec3 mp=vFurRoot;float s=smoothstep(0.,1.,clamp((mp.y-furSpan.x)/max(.001,furSpan.y-furSpan.x),0.,1.));
  float waveB=sin(mp.z*2.3-mp.y*2.9+mp.x)*.5+.5;vec3 pigment=mix(furColorB,furColorA,s);pigment=mix(pigment,furColorC,waveB*.22);
  float rootShade=mix(.33,.87,smoothstep(0.,.9,vFurUv.y));diffuseColor.rgb*=pigment*rootShade*mix(.82,1.0,vFurVariation.x);
  float edge=abs(vFurUv.x*2.-1.);float feather=1.-smoothstep(.65,1.,edge);float tip=1.-smoothstep(.91,1.,vFurUv.y);diffuseColor.a*=feather*tip;
`;
function furMesh(meshes,hex,hex2,len,size){const tris=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();let area=0;const box=new THREE.Box3();
  for(const m of meshes){m.updateMatrixWorld(true);const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,I=g.index?.array,cnt=Math.floor((I?I.length:P.count)/3),mw=m.matrixWorld,nm=new THREE.Matrix3().getNormalMatrix(mw);
    for(let w=0;w<cnt;w++){const ids=[0,1,2].map(k=>I?I[w*3+k]:w*3+k);const v=ids.map(i=>new THREE.Vector3().fromBufferAttribute(P,i).applyMatrix4(mw)),nn=ids.map(i=>new THREE.Vector3().fromBufferAttribute(N,i).applyMatrix3(nm).normalize());
      a.subVectors(v[1],v[0]);b.subVectors(v[2],v[0]);area+=a.cross(b).length()*.5;tris.push({v,nn,cum:area});v.forEach(x=>box.expandByPoint(x))}}
  const rnd=mulberry(699052913),R=new Float32Array(FUR_N*3),Nn=new Float32Array(FUR_N*3),U=new Float32Array(FUR_N*4);
  for(let w=0;w<FUR_N;w++){const x=rnd()*area;let lo=0,hi=tris.length-1;while(lo<hi){const mid=lo+hi>>>1;tris[mid].cum<x?lo=mid+1:hi=mid}const T=tris[lo],I=Math.sqrt(rnd()),L=1-I,Z=I*(1-rnd()),H=1-L-Z;
    c.copy(T.v[0]).multiplyScalar(L).addScaledVector(T.v[1],Z).addScaledVector(T.v[2],H);n.copy(T.nn[0]).multiplyScalar(L).addScaledVector(T.nn[1],Z).addScaledVector(T.nn[2],H).normalize();
    c.toArray(R,w*3);n.toArray(Nn,w*3);for(let k=0;k<4;k++)U[w*4+k]=rnd()}
  const g=new THREE.InstancedBufferGeometry(),S=[],UV=[],NO=[],IX=[],NA=5;for(let w=0;w<=NA;w++)for(let k=0;k<2;k++){S.push(k-.5,w/NA,0);UV.push(k,w/NA);NO.push(0,0,1)}for(let w=0;w<NA;w++){const k=w*2;IX.push(k,k+1,k+2,k+1,k+3,k+2)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(S,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(NO,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
  g.setAttribute('furRoot',new THREE.InstancedBufferAttribute(R,3));g.setAttribute('furNormal',new THREE.InstancedBufferAttribute(Nn,3));g.setAttribute('furRandom',new THREE.InstancedBufferAttribute(U,4));g.setIndex(IX);g.instanceCount=FUR_N;
  g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=.3;
  const A=new THREE.Color(hex),B=new THREE.Color(hex2||hex),C=A.clone().lerp(new THREE.Color('#ffffff'),.35);
  const un={furLength:{value:len},furViewportHeight:{value:size},furColorA:{value:A},furColorB:{value:B},furColorC:{value:C},furSpan:{value:new THREE.Vector2(box.min.y,box.max.y)}};
  const mat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.98,metalness:0,envMapIntensity:.35,specularIntensity:.2,sheen:.22,sheenColor:A.clone().lerp(new THREE.Color('#ffffff'),.5),sheenRoughness:1,side:THREE.DoubleSide,alphaTest:.12,transparent:true,depthWrite:true});
  mat.onBeforeCompile=e=>{Object.assign(e.uniforms,un);e.vertexShader=FUR_V+e.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(furNormal);').replace('#include <begin_vertex>',FUR_BEGIN);
    e.fragmentShader=FUR_F+e.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+FUR_COLOR).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;')};
  mat.customProgramCacheKey=()=>'tm-fur-fiber';const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;return mesh}
const GLASS_FRAG=`#ifdef USE_TRANSMISSION
 material.transmission=transmission;material.transmissionAlpha=1.0;material.thickness=thickness;material.attenuationDistance=attenuationDistance;material.attenuationColor=attenuationColor;
 vec3 pos=vWorldPosition;vec3 v=normalize(cameraPosition-pos);vec3 n=inverseTransformDirection(normal,viewMatrix);
 vec4 transmitted=getIBLVolumeRefraction(n,v,material.roughness,material.diffuseColor,material.specularColor,material.specularF90,pos,modelMatrix,viewMatrix,projectionMatrix,material.ior,material.thickness,material.attenuationColor,material.attenuationDistance);
 float tmB=dot(transmitted.rgb*transmitted.a,vec3(.2126,.7152,.0722));vec3 tmSeen=transmitted.rgb*transmitted.a+totalDiffuse*.9*(1.-smoothstep(.04,.45,tmB));
 material.transmissionAlpha=max(mix(1.,transmitted.a,material.transmission),.9);totalDiffuse=mix(totalDiffuse,tmSeen,material.transmission);
#endif`;
const VIEW0 = {yaw:-.35,pitch:0,roll:0};
const R = 256;
let renderer=null, scene, cam, envTex, speckle, keyL, WEBP=false, kitTried=false;
/* the three.js kit renderer below is only the fallback now (no /matter-core.js, or the lab renderer failed): made on first need */
function initKit(){if(kitTried)return;kitTried=true;
try{
  renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(1); renderer.setSize(R,R);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(new RoomEnvironment(),0.04).texture;
  scene.environment = envTex;
  const key = new THREE.DirectionalLight(0xffffff,1.6); key.position.set(1.2,5,2); scene.add(key); keyL=key;
  const fill = new THREE.DirectionalLight(0xdfe6ff,.5); fill.position.set(-3,1.5,-2); scene.add(fill);
  /* no ground shadow: tokens sit on cards and piles as they are (the kit rule: 그림자 없음) */
  try{WEBP=document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp')}catch(_){}
  scene.add(new THREE.HemisphereLight(0xffffff,0xb8bccc,.7));
  cam = new THREE.PerspectiveCamera(28,1,.1,50); cam.position.set(2.6,2.0,4.2); cam.lookAt(0,0,0);
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,256,256);let rnd=mulberry(7);
  for(let i=0;i<900;i++){g.fillStyle=`rgba(40,30,30,${.15+rnd()*.5})`;g.beginPath();g.arc(rnd()*256,rnd()*256,.6+rnd()*1.8,0,7);g.fill();}
  for(let i=0;i<14;i++){g.fillStyle=`rgba(255,255,255,${.25*rnd()})`;g.beginPath();g.arc(rnd()*256,rnd()*256,6+rnd()*16,0,7);g.fill();}
  speckle=new THREE.CanvasTexture(c);speckle.wrapS=speckle.wrapT=THREE.RepeatWrapping;speckle.repeat.set(2,2);speckle.colorSpace=THREE.SRGBColorSpace;
}catch(e){renderer=null;console.warn('WebGL unavailable',e)}}

function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* kit = the default setting; trans (비침) and rough (표면 거칠기) adjust it; grad = vertex colours carry a two-colour gradient */
function material(kit,hex,o={}){const m=surfMaterial(o.surf,hex)||baseMaterial(kit,hex);const trans=+o.trans||0;
  if(o.grad){m.vertexColors=true;m.color.set('#ffffff');if(m.sheenColor)m.sheenColor.set('#ffffff').lerp(new THREE.Color(hex),.4)}
  if(Number.isFinite(o.rough)){m.roughness=Math.max(.04,o.rough);if('clearcoat' in m&&m.clearcoat)m.clearcoatRoughness=Math.min(1,o.rough*.6)}
  if(trans>0){m.transparent=true;m.opacity=1-trans*.72;m.depthWrite=trans<.5;if('clearcoat' in m){m.clearcoat=Math.max(m.clearcoat,trans);m.clearcoatRoughness=Math.min(m.clearcoatRoughness??.1,.15)}if(!Number.isFinite(o.rough))m.roughness=Math.min(m.roughness,.35+(1-trans)*.4)}
  return m}
function surfMaterial(surf,hex){const P=SURF_P[surf];if(!P)return null;const col=new THREE.Color(hex);
  const {dark,under,sheenTint,sheenColor,...q}=P;const m=new THREE.MeshPhysicalMaterial({...q,color:col});
  if(dark)m.color.multiplyScalar(dark);if(under)m.color.multiplyScalar(under);
  if(sheenColor)m.sheenColor.set(sheenColor);else if(q.sheen)m.sheenColor.copy(col).lerp(new THREE.Color('#ffffff'),sheenTint??.5);
  if(q.transmission){m.attenuationColor.copy(col).lerp(new THREE.Color('#ffffff'),.4);m.attenuationDistance=Math.max(1.4,q.attenuationDistance||1.4);m.color.lerp(new THREE.Color('#ffffff'),.25);
    /* as in the lab: on a see-through icon the refracted view is mostly empty (dark), so the shell's own lit colour is added back there;
       brighter things inside (the 속) still show through */
    m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <transmission_fragment>',GLASS_FRAG)};
    m.customProgramCacheKey=()=>'tmglass'}
  return m}
/* one shell = the body pushed out along its normals by h·length; fragments away from a strand (nearest cell point, 3D) are dropped */
function shellMaterial(base,cfg,h,len,dens){const m=base.clone();m.transparent=false;m.opacity=1;m.depthWrite=true;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uH:{value:h},uLen:{value:len},uDens:{value:dens},uW:{value:cfg.w},uTaper:{value:cfg.taper},uSparse:{value:cfg.sparse},uShade:{value:cfg.shade},uVary:{value:cfg.vary||0}});
    sh.vertexShader='uniform float uH,uLen,uDens;\nvarying vec3 vSP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSP=position*uDens;\ntransformed+=normalize(objectNormal)*uLen*uH;');
    sh.fragmentShader='uniform float uH,uW,uTaper,uSparse,uShade,uVary;\nvarying vec3 vSP;\nvec3 tmHash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\n'+sh.fragmentShader
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec3 c=floor(vSP);float best=9.;vec3 hit=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 q=c+vec3(i,j,k);vec3 r=tmHash3(q);float d=length(vSP-(q+r));if(d<best){best=d;hit=r;}}\n float rad=uW*pow(max(0.,1.-uH),uTaper)*(.75+.5*hit.y);if(best>rad||hit.z<uSparse||uH>1.-uVary*hit.x)discard;}')
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.-uShade,1.12,uH);')};
  m.customProgramCacheKey=()=>'tmshell'+(m.flatShading?'f':'')+(m.vertexColors?'v':'');return m}
function baseMaterial(kit,hex){
  const col=new THREE.Color(hex);
  if(kit==='gloss') return new THREE.MeshPhysicalMaterial({color:col,roughness:.28,metalness:0,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1});
  if(kit==='matte') return new THREE.MeshStandardMaterial({color:col,roughness:.92,metalness:0,flatShading:true,envMapIntensity:.6});
  if(kit==='flock'){const sc=col.clone().lerp(new THREE.Color('#ffffff'),.55);return new THREE.MeshPhysicalMaterial({color:col,roughness:1,metalness:0,sheen:1,sheenRoughness:.35,sheenColor:sc,envMapIntensity:.45});}
  return new THREE.MeshPhysicalMaterial({color:col,roughness:.38,clearcoat:.7,clearcoatRoughness:.25,map:speckle,envMapIntensity:.9});
}

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/* rounded box on an even grid: the stock RoundedBoxGeometry leaves each flat face as two triangles, which fold when the shape is bent or twisted */
function roundBox(w,h,d,r,n=22){const g=new THREE.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position,v=new THREE.Vector3(),c=new THREE.Vector3();r=Math.min(r,w/2,h/2,d/2)*.999;const hx=w/2-r,hy=h/2-r,hz=d/2-r,cl=(x,a)=>Math.max(-a,Math.min(a,x));
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(cl(v.x,hx),cl(v.y,hy),cl(v.z,hz));v.sub(c);if(v.lengthSq()>1e-12)v.setLength(r);v.add(c);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
function tube(points,r,closed=false,seg=160){const c=new THREE.CatmullRomCurve3(points,closed);return new THREE.TubeGeometry(c,seg,r,28,closed)}
function star(n,ro,ri,round=true){const s=new THREE.Shape();for(let i=0;i<=n*2;i++){const a=i/(n*2)*Math.PI*2+Math.PI/2;const r=i%2?ri:ro;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}return s}

function geoms(id,pa,pb){
  const out=[]; const add=(g,m)=>{if(m)g.applyMatrix4(m);out.push(g)};
  const M=()=>new THREE.Matrix4();
  switch(id){
  case 'capsule':{const g=new THREE.CapsuleGeometry(.28+pb*.24,.35+pa*1.1,16,48);add(g,M().makeRotationZ(-.9));break}
  case 'arch':{const L=.15+pa*.9,r=.62;const pts=[V(-r,-L,0)];for(let i=0;i<=16;i++){const a=Math.PI-i/16*Math.PI;pts.push(V(Math.cos(a)*r,Math.sin(a)*r,0))}pts.push(V(r,-L,0));const tr=.2;add(tube(pts,tr,false,120));if(pb>.25){const br=tr+.04+pb*.2;add(new THREE.SphereGeometry(br,32,24),M().makeTranslation(-r,-L,0));add(new THREE.SphereGeometry(br,32,24),M().makeTranslation(r,-L,0))}break}
  case 'ring':{const g=new THREE.TorusGeometry(.62,.14+pa*.18,32,96);add(g,M().makeRotationX(-.35).multiply(M().makeScale(1,1,1-pb*.5)));break}
  case 'coil':{const turns=2+Math.round(pa*5),pts=[];const N=turns*24;for(let i=0;i<=N;i++){const t=i/N;const a=t*turns*Math.PI*2;pts.push(V(Math.cos(a)*.48,(t-.5)*1.5,Math.sin(a)*.48))}add(tube(pts,.07+pb*.11,false,N*3));break}
  case 'knot':{add(new THREE.TorusKnotGeometry(.55,.13+pa*.16,220,28,2,3+Math.round(pb*2)));break}
  case 'link':{const t=.09+pb*.09,off=.62-pa*.3;add(new THREE.TorusGeometry(.42,t,24,72),M().makeTranslation(-off/2,0,0));add(new THREE.TorusGeometry(.42,t,24,72),M().makeTranslation(off/2,0,0).multiply(M().makeRotationX(Math.PI/2)));break}
  case 'peanut':{const gap=.35+pa*.55,r1=.5,r2=.5*(.75+pb*.55);add(new THREE.SphereGeometry(r1,48,32),M().makeTranslation(0,gap/2,0));add(new THREE.SphereGeometry(r2,48,32),M().makeTranslation(0,-gap/2,0));add(new THREE.CylinderGeometry(r1*.62,r2*.62,gap,40),null);break}
  case 'cluster':{const rnd=mulberry(11);const n=6;for(let i=0;i<n;i++){const d=V(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(i?(.28+pa*.45)*(1.15-pb*.5):0);add(new THREE.SphereGeometry(.3+rnd()*.14+pb*.06,36,24),M().makeTranslation(d.x,d.y,d.z))}break}
  case 'ribbed':{const g=new THREE.SphereGeometry(.75,128,72);const p=g.attributes.position,n=4+Math.round(pa*10),dep=.04+pb*.14;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i));const ph=Math.atan2(v.z,v.x);const lat=Math.sqrt(1-Math.min(1,(v.y/.75)**2));v.multiplyScalar(1-dep*(.5+.5*Math.cos(ph*n))*lat);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();add(g);break}
  case 'box':{const s=1.05;add(roundBox(s,s*(.7+pa*.8),s,.06+pb*.36));break}
  case 'gem':{const f=[4,6,8,12,20][Math.min(4,Math.floor(pa*5))];let g=f===4?new THREE.TetrahedronGeometry(.8):f===6?new THREE.BoxGeometry(1,1,1,6,6,6):f===8?new THREE.OctahedronGeometry(.8):f===12?new THREE.DodecahedronGeometry(.75):new THREE.IcosahedronGeometry(.75);if(g.index)g=g.toNonIndexed();g.computeVertexNormals();add(g);break}
  case 'cone':{add(new THREE.ConeGeometry(.62,.9+pa*1.1,pb>.5?Math.max(3,Math.round(9-pb*6)):72,24));break}
  case 'stack':{const n=2+Math.round(pa*4),h=.1+pb*.18,rnd=mulberry(5);for(let i=0;i<n;i++){const r=.62-i*.03;add(new THREE.CylinderGeometry(r,r,h,64,4),M().makeTranslation((rnd()-.5)*.12,(i-(n-1)/2)*(h+.05),(rnd()-.5)*.12))}break}
  case 'twistbar':{const sides=3+Math.round(pa*5);/* each flat side split into strips: one wide quad per side shows ridges once twisted */const sh=new THREE.Shape();for(let i=0;i<sides;i++){const a0=i/sides*Math.PI*2,a1=(i+1)/sides*Math.PI*2;for(let k=0;k<10;k++){const t=k/10,x=(Math.cos(a0)*(1-t)+Math.cos(a1)*t)*.42,y=(Math.sin(a0)*(1-t)+Math.sin(a1)*t)*.42;i||k?sh.lineTo(x,y):sh.moveTo(x,y)}}let g=new THREE.ExtrudeGeometry(sh,{depth:1.7,steps:80,bevelEnabled:false});g.translate(0,0,-.85);g.rotateX(-Math.PI/2);const p=g.attributes.position,tw=(.3+pb*1.6)*Math.PI;for(let i=0;i<p.count;i++){const y=p.getY(i),a=y/1.7*tw,x=p.getX(i),z=p.getZ(i);p.setX(i,x*Math.cos(a)-z*Math.sin(a));p.setZ(i,x*Math.sin(a)+z*Math.cos(a))}g.computeVertexNormals();add(g);break}
  case 'sparkle':{const sh=star(4,.95,.18+(1-pb)*.2);const o={depth:.12,steps:3,bevelEnabled:true,bevelThickness:.12,bevelSize:.08,bevelSegments:5,curveSegments:12};const g=new THREE.ExtrudeGeometry(sh,o);g.center();add(g);if(pa>.5){const g2=g.clone();add(g2,M().makeRotationY(Math.PI/2));const g3=new THREE.ExtrudeGeometry(star(4,.7,.16),o);g3.center();add(g3,M().makeRotationX(Math.PI/2))}break}
  case 'burst':{add(new THREE.SphereGeometry(.42,40,28));const n=10+Math.round(pa*26),len=.3+pb*.55;const ga=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-i/(n-1)*2,r=Math.sqrt(1-y*y),a=i*ga;const d=V(Math.cos(a)*r,y,Math.sin(a)*r);const g=new THREE.ConeGeometry(.07,len,12);g.translate(0,.4+len/2,0);const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d);add(g,M().makeRotationFromQuaternion(q))}break}
  case 'flower':{const k=4+Math.round(pa*4);const s=new THREE.Shape();for(let i=0;i<=240;i++){const a=i/240*Math.PI*2;const r=.45+.45*Math.abs(Math.cos(k*a/2));const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}const g=new THREE.ExtrudeGeometry(s,{depth:.06+pb*.22,steps:3,bevelEnabled:true,bevelThickness:.12,bevelSize:.1,bevelSegments:6,curveSegments:4});g.center();add(g,M().makeRotationX(-.5));break}
  case 'frame':{const t=.045+pa*.09,h=.55*(.8+pb*.6),w=.55;const cs=[];for(const x of[-w,w])for(const y of[-h,h])for(const z of[-w,w])cs.push(V(x,y,z));for(const c of cs)add(new THREE.SphereGeometry(t*1.25,20,14),M().makeTranslation(c.x,c.y,c.z));for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const a=cs[i],b=cs[j];const d=a.clone().sub(b);const nz=[d.x,d.y,d.z].filter(v=>Math.abs(v)>1e-6).length;if(nz!==1)continue;const len=d.length();const g=new THREE.CylinderGeometry(t,t,len,16);const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());const m=M().makeRotationFromQuaternion(q);m.setPosition(a.clone().add(b).multiplyScalar(.5));add(g,m)}break}
  case 'honeycomb':{const n=[3,4,7][Math.min(2,Math.floor(pa*3))],R0=.36,wall=.05+pb*.1;const hex=(r)=>{const s=new THREE.Shape();for(let i=0;i<=6;i++){const a=i/6*Math.PI*2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}return s};const cells=[[0,0]];const dx=R0*1.5,dy=R0*Math.sqrt(3)/2;const ring=[[dx,dy],[dx,-dy],[0,-2*dy],[-dx,-dy],[-dx,dy],[0,2*dy]];const order=n===3?[0,1]:n===4?[0,1,2]:[0,1,2,3,4,5];for(const i of order)cells.push(ring[i]);for(const[x,y]of cells){const s=hex(R0);const h=new THREE.Path();for(let i=0;i<=6;i++){const a=i/6*Math.PI*2,r=R0-wall;i?h.lineTo(Math.cos(a)*r,Math.sin(a)*r):h.moveTo(Math.cos(a)*r,Math.sin(a)*r)}s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth:.45,steps:4,bevelEnabled:true,bevelThickness:.02,bevelSize:.015,bevelSegments:2});add(g,M().makeTranslation(x,y,-.22))}const m=M().makeRotationX(-.9);out.forEach(g=>g.applyMatrix4(m));break}
  }
  return out;
}

/* deformation types kept apart (as in the lab): bend = bow sideways, twist = about the vertical axis, taper = narrows toward the top
   (tflip: toward the bottom), ratio = vertical stretch. Old saves had one 'bend' doing both bend and twist: twist undefined → twist = bend. */
function deform(gs,o){const twist=o.twist??(o.bend||0),bend=o.twist==null?(o.bend||0)*.35:(o.bend||0),taper=o.taper||0,ratio=o.ratio??.5;
  const box=new THREE.Box3();gs.forEach(g=>{g.computeBoundingBox();box.union(g.boundingBox)});
  const h=Math.max(.001,box.max.y-box.min.y);const ry=.7+ratio*.6;
  for(const g of gs){const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=(y-box.min.y)/h,u=o.tflip?1-t:t;const s=1-taper*.7*u;x*=s;z*=s;
      const tw=twist*Math.PI*.9*(t-.5);const X=x*Math.cos(tw)-z*Math.sin(tw),Z=x*Math.sin(tw)+z*Math.cos(tw);p.setXYZ(i,X+bend*.6*(1-(2*t-1)**2),y*ry,Z)}g.computeVertexNormals();p.needsUpdate=true}
}
/* normals after deforming: smooth across the surface, sharp only at real edges (> 40°), so twisted or bent faces don't show stripes or creases */
function smoothNormals(gs){if(typeof toCreasedNormals!=='function')return gs;return gs.map(g=>{const out=toCreasedNormals(g,40*Math.PI/180);if(out!==g)g.dispose();return out})}
/* 면 깎기: blend smooth normals toward face normals (0 = smooth, 1 = every triangle flat) */
function facetize(gs,f){if(!(f>0))return gs;return gs.map(g0=>{let g=g0.index?g0.toNonIndexed():g0;if(g!==g0)g0.dispose();const p=g.attributes.position,n=g.attributes.normal;if(!n)return g;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),fn=new THREE.Vector3(),v=new THREE.Vector3();
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);fn.subVectors(c,b).cross(v.subVectors(a,b)).normalize();
    for(let k=0;k<3;k++){v.fromBufferAttribute(n,i+k).lerp(fn,f).normalize();n.setXYZ(i+k,v.x,v.y,v.z)}}n.needsUpdate=true;return g})}
/* gradient: hex at the top → hex2 at the bottom, by height over the whole object */
function paint(gs,hex,hex2){const box=new THREE.Box3();gs.forEach(g=>{g.computeBoundingBox();box.union(g.boundingBox)});const h=Math.max(.001,box.max.y-box.min.y);
  const A=new THREE.Color(hex).convertSRGBToLinear(),B=new THREE.Color(hex2).convertSRGBToLinear(),c=new THREE.Color();
  for(const g of gs){const p=g.attributes.position,arr=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const t=(p.getY(i)-box.min.y)/h,s=t*t*(3-2*t);c.copy(B).lerp(A,s);arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(arr,3))}}
/* 속 (core), seen through 비침: 불씨 = a glowing ember, 알갱이 = loose grains, 실타래 = a tangle of thread */
const CORES=[{id:'none',ko:'없음'},{id:'ember',ko:'불씨'},{id:'grains',ko:'알갱이'},{id:'thread',ko:'실타래'}];
function coreMeshes(kind,hex,hex2){const out=[],c2=new THREE.Color(hex2||hex);
  if(kind==='ember'){out.push(new THREE.Mesh(new THREE.SphereGeometry(.26,32,24),new THREE.MeshStandardMaterial({color:'#ffd27a',emissive:'#ff8a2a',emissiveIntensity:2.2,roughness:.6})))}
  else if(kind==='grains'){const rnd=mulberry(3),m=new THREE.MeshStandardMaterial({color:c2,roughness:.5,emissive:c2,emissiveIntensity:.25});for(let i=0;i<9;i++){const g=new THREE.SphereGeometry(.07+rnd()*.05,16,12);g.translate((rnd()-.5)*.6,(rnd()-.5)*.6,(rnd()-.5)*.6);out.push(new THREE.Mesh(g,m))}}
  else if(kind==='thread'){out.push(new THREE.Mesh(new THREE.TorusKnotGeometry(.2,.025,160,8,3,7),new THREE.MeshStandardMaterial({color:c2,roughness:.45,emissive:c2,emissiveIntensity:.3})))}
  return out}


/* ===== Tokens are drawn by the lab's own renderer =====
   /matter-core.js (built from build/parts, the same file the lab page loads) defines window.MatterRenderer: the lab's mesher
   (SDF → grid → mesh → smoothing → real planar cuts), its materials, shader patch (3D colour patterns), lights and camera.
   A task's values are translated into the lab's values here, so a token is what the lab would draw for that task:
   - shape → the lab primitive of the same id; pa/pb, twist, taper(+tflip), ratio → stretch, facet → facet (real cuts), bend → bend;
   - 마음 (0–4) → the lab's mood axes (0–1), which settle, melt and tint the shape as in the lab;
   - kit + 겉 → the lab material, 비침 → see, 표면 거칠기 → rough, 속 → the lab cores, colours → the lab's custom colours;
   - LAB_ICON tidies a little (the lab chip's .85 flattened every task to the same clean icon; .4 keeps the lab's organic feel).
   Alpha comes from a white and a black render (as the lab chip does), then the token is cropped by visible area. */
/* The task → renderer translation itself lives in matter-core (window.TMBlob, build/parts/task-blob.js) so the app, the lab and the
   device draw a task the same way. Kept here: the renderer instance, read-back and caching. */
let lab=null;
function labRenderer(){if(lab!==null)return lab;
  try{if(typeof window.MatterRenderer!=='function')return lab=false;const c=document.createElement('canvas');lab=new window.MatterRenderer(c,{onError:e=>{console.warn('lab renderer lost',e);lab=false}});lab.setMotion(false);lab.setTime(0);lab.quality=64;return lab}
  catch(e){console.warn('lab renderer unavailable',e);return lab=false}}
const labPatch=(o,kit)=>window.TMBlob.fromTask(o,kit);
let labBlack=null,labWhite=null;
const labDirect=o=>window.TMBlob.fromLab(o);
/* The lab composites in linear HDR and tone-maps last, so alpha has to come from the linear buffer: reading the 8-bit output
   (as before) bent every see-through pixel (fur tips, glass) and left fur dull and grey. We read the HDR source target on a
   white and a black backdrop, take alpha and straight colour there, then apply the same exposure + ACES + sRGB the lab uses. */
const TOK_EXP=.7;
let labRead=null;
function readLinear(L,N){const gl=L.renderer,ctx=gl.getContext(),T=L.sourceTarget,fb=gl.properties.get(T).__webglFramebuffer;
  if(!fb)return null;
  /* WebGL 2 (matter-core.js): half-float targets, read as floats. WebGL 1 (matter-core-pi.js, the Pi): 8-bit targets, read as bytes */
  if(ctx.getExtension('EXT_color_buffer_float')){
  const buf=(labRead&&labRead.length===N*N*4&&labRead instanceof Float32Array)?labRead:(labRead=new Float32Array(N*N*4));
  ctx.bindFramebuffer(ctx.FRAMEBUFFER,fb);ctx.readPixels(0,0,N,N,ctx.RGBA,ctx.FLOAT,buf);const err=ctx.getError();ctx.bindFramebuffer(ctx.FRAMEBUFFER,null);
  return err?null:buf.slice()}
  const b8=(labRead&&labRead.length===N*N*4&&labRead instanceof Uint8Array)?labRead:(labRead=new Uint8Array(N*N*4));
  ctx.bindFramebuffer(ctx.FRAMEBUFFER,fb);ctx.readPixels(0,0,N,N,ctx.RGBA,ctx.UNSIGNED_BYTE,b8);const e8=ctx.getError();ctx.bindFramebuffer(ctx.FRAMEBUFFER,null);
  return e8?null:Float32Array.from(b8,v=>v/255)}
const fitACES=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),toS=c=>c<=0?0:c>=1?255:255*(c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055);
function labLinear(L,N,gx,out){const bg=L.scene.background;labWhite=labWhite||bg.clone().setRGB(1,1,1);labBlack=labBlack||bg.clone().setRGB(0,0,0);
  L.scene.background=labWhite;L.render();const A=readLinear(L,N);L.scene.background=labBlack;L.render();const B=A&&readLinear(L,N);L.scene.background=bg;
  if(!B||!(A[0]>.9&&A[0]<1.1))return null;   // backdrop must read back as 1.0, or this GPU can't give us the HDR buffer
  const d=out.data,k=TOK_EXP/.6;let x0=N,y0=N,x1=-1,y1=-1,area=0;
  for(let i=0;i<N*N;i++){const j=i*4;let a=1-Math.max(A[j]-B[j],A[j+1]-B[j+1],A[j+2]-B[j+2]);if(a<.02)continue;if(a>1)a=1;
    const r=B[j]/a*k,g=B[j+1]/a*k,b=B[j+2]/a*k,R=fitACES(.59719*r+.35458*g+.04823*b),G=fitACES(.076*r+.90834*g+.01566*b),C=fitACES(.0284*r+.13383*g+.83777*b);
    const u=i%N,v=N-1-((i/N)|0),q=(v*N+u)*4;   // GL rows run bottom-up
    d[q]=toS(1.60475*R-.53108*G-.07367*C);d[q+1]=toS(-.10208*R+1.10813*G-.00605*C);d[q+2]=toS(-.00327*R-.07276*G+1.07602*C);d[q+3]=Math.round(255*a);
    if(a>.5){area++;if(u<x0)x0=u;if(u>x1)x1=u;if(v<y0)y0=v;if(v>y1)y1=v}}
  return {x0,y0,x1,y1,area}}
/* fallback for GPUs without float read-back: the old 8-bit white/black difference */
function labBytes(L,N,gx,out){const gl=L.renderer,exp=gl.toneMappingExposure,cv=L.canvas,lk=L.lookName()!=='lab';
  const grab=()=>{gx.clearRect(0,0,N,N);gx.drawImage(cv,0,0,N,N);return gx.getImageData(0,0,N,N).data};
  const bg=L.scene.background,W=bg.clone().setRGB(24,24,24),K=bg.clone().setRGB(0,0,0);
  if(lk){L.lookMix=true;L.lookPaper='#ffffff';L.render();var A=grab();L.lookPaper='#000000';L.render();var B=grab();L.lookPaper=null;L.lookMix=false}
  else{gl.toneMappingExposure=.45;L.scene.background=W;L.render();var A=grab();L.scene.background=K;L.render();var B=grab();L.scene.background=bg;gl.toneMappingExposure=exp}
  const d=out.data;let x0=N,y0=N,x1=-1,y1=-1,area=0;
  for(let i=0;i<N*N;i++){const j=i*4,a=1-Math.max(A[j]-B[j],A[j+1]-B[j+1],A[j+2]-B[j+2])/255;if(a<.02)continue;
    d[j]=Math.min(255,B[j]/a);d[j+1]=Math.min(255,B[j+1]/a);d[j+2]=Math.min(255,B[j+2]/a);d[j+3]=Math.round(255*a);
    if(a>(lk?.12:.5)){area++;const u=i%N,v=(i/N)|0;if(u<x0)x0=u;if(u>x1)x1=u;if(v<y0)y0=v;if(v>y1)y1=v}}
  return {x0,y0,x1,y1,area}}
function labURL(o,kit,size){const L=labRenderer();if(!L)return null;
  try{const P=o.lab?labDirect(o):labPatch(o,kit),N=size;if(L.width!==N||L.height!==N)L.setSize(N,N,1);
    L.setAxes(P.axes);L.setAppearance(P.appearance);L.setRotation(P.yaw,P.pitch,P.roll);
    const g=document.createElement('canvas');g.width=g.height=N;const gx=g.getContext('2d',{willReadFrequently:true});
    let out=gx.createImageData(N,N),box=L.lookName()==='lab'?labLinear(L,N,gx,out):null;if(!box){out=gx.createImageData(N,N);box=labBytes(L,N,gx,out)}
    const {x0,y0,x1,y1,area}=box;if(x1<x0)return null;
    gx.putImageData(out,0,0);const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
    const s=Math.min(Math.sqrt(N*N*.34/area),N*.86/Math.max(x1-x0+1,y1-y0+1)),cx=(x0+x1)/2,cy=(y0+y1)/2;
    x.imageSmoothingQuality='high';x.drawImage(g,N/2-cx*s,N/2-cy*s,N*s,N*s);
    let url=c.toDataURL('image/webp',.9);if(!url.startsWith('data:image/webp'))url=c.toDataURL('image/png');return url}
  catch(e){console.warn('lab token failed',e);return null}}
/* drawn tokens survive a reload (the lab mesher is heavier than the kit): small ones only, newest 90 */
const STORE='tm-tok-v2|';
try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('tm-tok-v1|'))localStorage.removeItem(k)}}catch(_){}  // v1 tokens had the dull fur
function stored(k){try{return localStorage.getItem(STORE+k)}catch(_){return null}}
function store(k,u){if(u.length>60000)return;try{localStorage.setItem(STORE+k,u);const L=JSON.parse(localStorage.getItem(STORE+'#')||'[]').filter(x=>x!==k);L.push(k);
  while(L.length>90)localStorage.removeItem(STORE+L.shift());localStorage.setItem(STORE+'#',JSON.stringify(L))}catch(_){}}

const cache=new Map();
/* the look is one setting for the whole site (matter-core TMLook): when it changes here or on another page, drop the drawn tokens and
   tell the page (event 'tm-look'), which draws its blobs again */
if(window.TMLook)TMLook.on(()=>{cache.clear();document.dispatchEvent(new Event('tm-look'))});
/* a type's base shape was picked or changed (here, in another tab, or read from the account): every blob of that type is drawn again */
document.addEventListener('tm-axes',()=>{cache.clear();document.dispatchEvent(new Event('tm-look'))});
const f2=v=>v==null||v===''?'-':(+v).toFixed(2);
function keyOf(o,kit){return [kit,o.shape,f2(o.pa),f2(o.pb),f2(o.bend||0),f2(o.twist),f2(o.taper||0),o.tflip?1:0,f2(o.ratio??.5),f2(o.facet||0),f2(o.trans||0),f2(o.rough),o.hex,o.hex2||'',o.core||'',o.surf||'',f2(o.grow),f2(o.yaw),f2(o.pitch),f2(o.roll),['w','a','t','u','o'].map(k=>o.mind?.[k]??'-').join(''),o.lab?labSig(o.lab):'',window.TMBlob&&TMBlob.lock&&((o.base||TMBlob.basePrim(o.axis||(o.lab&&o.lab.axis&&o.lab.axis.kind))||'')+':'+(o.lab?'':o.mins??'')+':'+(TMBlob.mapSig?TMBlob.mapSig():''))||'',o.burden??'',o.inner?1:'',window.TMLook?TMLook.sig():'lab'].join('|')}
const labSig=l=>{const t=JSON.stringify(l);let h=7;for(let i=0;i<t.length;i++)h=h*31+t.charCodeAt(i)|0;return 'L'+(h>>>0).toString(36)}
function shapeURL(o,kit,size){size=size>300?512:R;
  const k=keyOf(o,kit)+'|'+size; if(cache.has(k)){const u=cache.get(k);cache.delete(k);cache.set(k,u);return u}
  let url=stored(k)||labURL(o,kit,size);if(url){if(size<=R)store(k,url)}
  else if(initKit(),!renderer){url=fallbackSVG(o)}else{
    let gs=geoms(o.shape,o.pa,o.pb);deform(gs,o);gs=smoothNormals(gs);gs=facetize(gs,+o.facet||0);const grad=!!(o.hex2&&o.hex2!==o.hex);if(grad)paint(gs,o.hex,o.hex2);
    const box=new THREE.Box3();gs.forEach(g=>{g.computeBoundingBox();box.union(g.boundingBox)});
    const c=box.getCenter(new THREE.Vector3());const sz=box.getSize(new THREE.Vector3());const sc=1.85/Math.max(sz.x,sz.y,sz.z);
    const grp=new THREE.Group();const mat=material(kit,o.hex,{trans:o.trans,rough:o.rough==null||o.rough===''?NaN:+o.rough,grad,surf:o.surf});
    for(const g of gs){const m=new THREE.Mesh(g,mat);m.position.copy(c).multiplyScalar(-sc);m.scale.setScalar(sc);m.renderOrder=1;grp.add(m)}
    const cfg=SHELL[o.surf],shells=[];if(cfg){const gr=o.grow==null||o.grow===''?.5:+o.grow,len=cfg.len*(.35+1.3*gr)/sc,dens=cfg.dens*sc;
      const sm=material(kit,o.hex,{rough:o.rough==null||o.rough===''?NaN:+o.rough,grad,surf:o.surf});
      for(let i=1;i<=cfg.n;i++){const m=shellMaterial(sm,cfg,i/cfg.n,len,dens);shells.push(m);for(const g of gs){const s=new THREE.Mesh(g,m);s.position.copy(c).multiplyScalar(-sc);s.scale.setScalar(sc);grp.add(s)}}sm.dispose()}
    let fur=null;if(o.surf==='fur'){fur=furMesh(grp.children.slice(),o.hex,grad?o.hex2:o.hex,o.grow==null||o.grow===''?.55:+o.grow,size);grp.add(fur)}
    const core=((+o.trans||0)>.15||SEE.includes(o.surf))&&o.core&&o.core!=='none'?coreMeshes(o.core,o.hex,o.hex2):[];core.forEach(m=>{m.scale.multiplyScalar(Math.min(1.4,sc*.9));grp.add(m)});
    const num=(v,d)=>v==null||v===''||!Number.isFinite(+v)?d:+v;grp.rotation.order='ZXY';grp.rotation.set(num(o.pitch,VIEW0.pitch),num(o.yaw,VIEW0.yaw),num(o.roll,VIEW0.roll));scene.add(grp);
    if(renderer.getSize(new THREE.Vector2()).x!==size)renderer.setSize(size,size);renderer.render(scene,cam);url=WEBP?renderer.domElement.toDataURL('image/webp',.92):renderer.domElement.toDataURL('image/png');scene.remove(grp);gs.forEach(g=>g.dispose());mat.dispose();shells.forEach(m=>m.dispose());if(fur){fur.geometry.dispose();fur.material.dispose()}core.forEach(m=>{m.geometry.dispose();m.material.dispose()});
  }
  cache.set(k,url);while(cache.size>260)cache.delete(cache.keys().next().value);return url;
}
function fallbackSVG(o){return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="${o.hex}"/></svg>`)}

/* ===== Live tokens (Hesse 2026-12-09: "그대로 따와야 … 그냥 직접 그려내게 해") =====
   A blob in the app is no longer a cut-out picture: SK.live() puts a <canvas class="tml"> where the blob sits and the lab's own
   renderer draws it there every frame, with the lab's stage, light and motion (the gradient look: its paper and grain). Nothing is
   matted, cropped to the silhouette, or stored.
   How: a few hidden MatterRenderers, each kept on one blob (switching a renderer to another blob rebuilds its surface and inside, so
   a blob keeps its renderer while it is on screen); each frame every visible canvas gets its renderer's picture. A blob shown small
   and big gets one of each. More blobs on screen than renderers: the rest take turns and hold their last picture in between.
   The framing is the lab's own, seen a little closer (LIVE_Z), since a 50px tile has no room for the lab's margins. */
const LIVE={reg:new Map(),pool:[],snap:new Map(),raf:0,frame:0,turn:0,dead:false,img:new Map()};
/* the phone app draws every live blob in the lab's 3D look, whatever look the lab page is set to (Hesse 2026-12-12: the flat
   gradient blobs in the app read as the old version) */
const LIVE_Z={lab:1.5,gradient:1.45},LIVE_MAX={S:6,B:2},LIVE_BIG=340;
function liveMake(cls){try{const c=document.createElement('canvas'),p={L:null,cls,k:null,W:0,H:0,at:0,since:0,frame:-1,base:null};
    p.L=new window.MatterRenderer(c,{onError:e=>{console.warn('live renderer lost',e);const i=LIVE.pool.indexOf(p);if(i>=0)LIVE.pool.splice(i,1)}});
    p.L.setMotion(true);p.L.quality=cls==='B'?64:48;p.L.geoKeep=12;p.base={...p.L.appearance};delete p.base.coreRich;delete p.base.coreRichAsk;return p}
  catch(e){console.warn('live renderer unavailable',e);return null}}
/* The ground a live blob is drawn on. In the lab look on an app page the page stays light (the slot is the embossed tray), so the
   renderer draws the blob straight onto the colour of whatever it sits on: the nearest background colour behind the canvas.
   Nothing is cut out afterwards. Other looks and dark surfaces keep the renderer's own ground. */
function liveGround(c,ts){if(c._gt&&ts-c._gt<1200)return c._g;c._gt=ts||1;c._g=null;
  for(let el=c.parentElement;el;el=el.parentElement){const m=/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/.exec(getComputedStyle(el).backgroundColor||'');
    if(m&&(m[4]===undefined||+m[4]>.5)){c._g='#'+[m[1],m[2],m[3]].map(v=>Math.round(+v).toString(16).padStart(2,'0')).join('');break}}
  return c._g}
/* On a page surface only the blob itself is put down. The renderer has just drawn the picture on the surface's colour (so glass bends that colour);
   it then draws the same scene once more with no ground, which gives the blob's own coverage, and the picture is kept only where the blob is.
   So there is no tile behind a blob and blobs that overlap in a pile do not cover each other with their canvases. Returns null when the renderer cannot. */
function liveOnly(p,sw,sh){const L=p.L;if(typeof L.renderCover!=='function')return null;const w=Math.max(4,Math.round(sw)),h=Math.max(4,Math.round(sh)),sx=(p.W-sw)/2,sy=(p.H-sh)/2;
  const o=p.o||(p.o=document.createElement('canvas')),m=p.m||(p.m=document.createElement('canvas'));if(o.width!==w||o.height!==h){o.width=m.width=w;o.height=m.height=h}
  const ox=o.getContext('2d'),mx=m.getContext('2d',{willReadFrequently:true});
  ox.globalCompositeOperation='copy';ox.drawImage(L.canvas,sx,sy,sw,sh,0,0,w,h);
  if(!L.renderCover())return null;
  mx.globalCompositeOperation='copy';mx.drawImage(L.canvas,sx,sy,sw,sh,0,0,w,h);const im=mx.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4)d[i+3]=d[i];
  mx.putImageData(im,0,0);ox.globalCompositeOperation='destination-in';
  /* the coverage comes without anti-aliasing: a soft edge of about one pixel keeps the outline from stepping */
  ox.filter='blur('+Math.max(.5,w/320).toFixed(2)+'px)';ox.drawImage(m,0,0);ox.filter='none';return o}
function liveSet(p,k,id){const e=LIVE.reg.get(id);if(!e)return false;const P=e.P||(e.P=window.TMBlob.of(e.o,e.kit,true));
  p.L.setAxes(P.axes);p.L.setAppearance({...p.base,gradDots:null,lookJ:null,inner:null,burden:null,...P.appearance,coreRich:P.appearance.coreRich??null,look:'lab'});p.L.setRotation(P.yaw,P.pitch,P.roll);
  p.k=k;p.g=undefined;p.own=P.appearance.background||'dark';p.ph=(parseInt(id.slice(1,5),36)||0)%997/97;return true}
function liveTick(ts){LIVE.raf=requestAnimationFrame(liveTick);if(document.hidden)return;
  const cs=document.querySelectorAll('canvas.tml');if(!cs.length)return;LIVE.frame++;
  const dpr=Math.min(window.devicePixelRatio||1,3),vis=[],want=new Set(),z0=LIVE_Z.lab;
  for(const c of cs){const r=c.getBoundingClientRect();if(r.width<2||r.height<2)continue;const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr),id=c.dataset.tml;
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;c._tml=0}
    if(!c._tml){const s=LIVE.snap.get(id);if(s&&s!==c&&s.width>4){c.getContext('2d').drawImage(s,0,0,w,h);c._tml=1}}
    if(r.bottom>-80&&r.top<innerHeight+80&&r.right>-80&&r.left<innerWidth+80){const cls=Math.max(w,h)>LIVE_BIG?'B':'S';c._k=id+'|'+cls;c._cls=cls;vis.push(c);want.add(c._k)}}
  if(LIVE.dead){for(const c of vis)if(!c._tml)liveStill(c);return}
  let costly=0;
  for(const c of vis){const id=c.dataset.tml,k=c._k,cls=c._cls;let p=LIVE.pool.find(q=>q.k===k);
    if(!p){if(costly)continue;   // one new renderer or one switch a frame: the rest keep their last picture and come next
      const mine=LIVE.pool.filter(q=>q.cls===cls);
      if(mine.length<LIVE_MAX[cls]){p=liveMake(cls);if(!p){if(!LIVE.pool.length)LIVE.dead=true;continue}LIVE.pool.push(p)}
      else{p=mine.filter(q=>!want.has(q.k)).sort((a,b)=>a.at-b.at)[0];
        if(!p){if(c._tml&&ts-LIVE.turn<700)continue;p=mine.sort((a,b)=>a.since-b.since)[0];LIVE.turn=ts}}
      if(!liveSet(p,k,id))continue;p.since=ts;costly=1}
    /* a canvas may ask for a wider view (data-z): a shape of several pieces then shows whole on a canvas larger than its slot */
    const z=+c.dataset.z||z0;
    const cw=c.width,ch=c.height,cap=cls==='B'?1400:720,f=Math.min(1,cap/(Math.max(cw,ch)*z)),W=Math.max(8,Math.round(cw*z*f)),H=Math.max(8,Math.round(ch*z*f));
    {const g=liveGround(c,ts)||p.own;if(p.g!==g){p.L.setAppearance({background:g});p.g=g;p.frame=-1}}
    const sw=p.W/z,sh=p.H/z,x2=c.getContext('2d');
    if(p.frame!==LIVE.frame){if(p.W!==W||p.H!==H){p.L.setSize(W,H,1);p.W=W;p.H=H}p.L.setTime(ts/1000+p.ph);p.L.render();p.out=p.g===p.own?null:liveOnly(p,sw,sh);p.frame=LIVE.frame;p.at=ts}
    if(!p.out!==!c._only)c.classList.toggle('only',c._only=!!p.out);
    if(p.out){x2.clearRect(0,0,cw,ch);x2.drawImage(p.out,0,0,cw,ch)}else x2.drawImage(p.L.canvas,(p.W-sw)/2,(p.H-sh)/2,sw,sh,0,0,cw,ch);c._tml=2;
    if(LIVE.snap.get(id)!==c){LIVE.snap.delete(id);LIVE.snap.set(id,c);if(LIVE.snap.size>90)LIVE.snap.delete(LIVE.snap.keys().next().value)}}}
/* no WebGL for the lab renderer on this machine: the old drawn picture, once */
function liveStill(c){const e=LIVE.reg.get(c.dataset.tml);c._tml=1;if(!e)return;const u=shapeURL(e.o,e.kit,256);if(!u)return;const im=new Image();im.onload=()=>{const x=c.getContext('2d'),s=Math.min(c.width,c.height);x.drawImage(im,(c.width-s)/2,(c.height-s)/2,s,s)};im.src=u}
/* the HTML for one live blob. size: px (a square) or null when the page's CSS sizes it. opt: {cls, alt, style} */
function live(o,kit,size,opt){opt=opt||{};kit=kit||'gloss';const e2=s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const wh=typeof size==='number'?`width:${size}px;height:${size}px;`:'';
  if(typeof window.MatterRenderer!=='function'||!window.TMBlob)return `<img class="${e2(opt.cls||'')}" draggable="false" alt="${e2(opt.alt)}" style="${wh}object-fit:contain;${opt.style||''}" src="${shapeURL(o,kit,256)}">`;
  const id=labSig(keyOf(o,kit)),had=LIVE.reg.get(id);LIVE.reg.delete(id);LIVE.reg.set(id,had||{o,kit,P:null});if(LIVE.reg.size>400)LIVE.reg.delete(LIVE.reg.keys().next().value);
  if(!LIVE.raf)LIVE.raf=requestAnimationFrame(liveTick);
  return `<canvas class="tml${opt.cls?' '+e2(opt.cls):''}" data-tml="${id}"${opt.z?` data-z="${+opt.z}"`:''} role="img" aria-label="${e2(opt.alt)}" width="4" height="4" style="${wh}${opt.style||''}"></canvas>`}

return {SHAPES,SH,FAMS,PAL,MIND,KITS,CORES,SURFS,SURF_P,SEE,VIEW0,url:(o,kit,size)=>shapeURL(o,kit||'gloss',size),live,lab:(o,kit)=>window.TMBlob.of(o,kit),ok:()=>!!labRenderer()||(initKit(),!!renderer)};
})();
/* ===== end shape kit ===== */
