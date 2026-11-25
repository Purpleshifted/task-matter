const TM_NDIR=(()=>{const n=96,o=[],g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=g*i;o.push(Math.cos(t)*r,y,Math.sin(t)*r)}return o})();
/* Shape descriptor for family naming: invariant to rotation, position and size, so "is this a variant of an arch?" depends on form only.
   D2 = distribution of distances between random surface points (Osada et al. 2002); PCA spread ratios; holes and parts from the welded
   mesh topology (Euler characteristic); compactness (area^1.5 / volume); radial spread from the centroid. */
function tmDescriptor(g){
  const P=g.attributes.position.array,I=g.index?g.index.array:null,nT=I?I.length/3:P.length/9,key=new Map,id=new Int32Array(P.length/3),Q=v=>Math.round(v*4e3);
  let nv=0;for(let v=0;v<P.length/3;v++){const k=Q(P[v*3])+","+Q(P[v*3+1])+","+Q(P[v*3+2]);let x=key.get(k);if(x===void 0){x=nv++;key.set(k,x)}id[v]=x}
  const tri=t=>I?[id[I[t*3]],id[I[t*3+1]],id[I[t*3+2]]]:[id[t*3],id[t*3+1],id[t*3+2]],vi=t=>I?[I[t*3],I[t*3+1],I[t*3+2]]:[t*3,t*3+1,t*3+2];
  const par=new Int32Array(nv).map((_,i)=>i),find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};
  const edges=new Set;let area=0,vol=0,cx=0,cy=0,cz=0;const cum=new Float64Array(nT);
  const deg=new Uint8Array(nT),nbin=new Float64Array(TM_NDIR.length/3);let nF=0;for(let t=0;t<nT;t++){const[a,b,c]=tri(t),[ia,ib,ic]=vi(t);if(a===b||b===c||a===c)deg[t]=1;else nF++;if(!deg[t])for(const[u,w]of[[a,b],[b,c],[c,a]]){edges.add(u<w?u*nv+w:w*nv+u);const ru=find(u),rw=find(w);if(ru!==rw)par[ru]=rw}
    const ax=P[ia*3],ay=P[ia*3+1],az=P[ia*3+2],bx=P[ib*3]-ax,by=P[ib*3+1]-ay,bz=P[ib*3+2]-az,qx=P[ic*3]-ax,qy=P[ic*3+1]-ay,qz=P[ic*3+2]-az,nx=by*qz-bz*qy,ny=bz*qx-bx*qz,nz=bx*qy-by*qx,A=Math.hypot(nx,ny,nz)/2;
    area+=A;cum[t]=area;if(A>0&&!deg[t]){let bi=0,bd=-2;for(let k=0;k<TM_NDIR.length;k+=3){const dd=(nx*TM_NDIR[k]+ny*TM_NDIR[k+1]+nz*TM_NDIR[k+2]);if(dd>bd){bd=dd;bi=k/3}}nbin[bi]+=A}vol+=(ax*(P[ib*3+1]*P[ic*3+2]-P[ib*3+2]*P[ic*3+1])-ay*(P[ib*3]*P[ic*3+2]-P[ib*3+2]*P[ic*3])+az*(P[ib*3]*P[ic*3+1]-P[ib*3+1]*P[ic*3]))/6;
    cx+=A*(ax+P[ib*3]+P[ic*3])/3;cy+=A*(ay+P[ib*3+1]+P[ic*3+1])/3;cz+=A*(az+P[ib*3+2]+P[ic*3+2])/3}
  cx/=area;cy/=area;cz/=area;vol=Math.abs(vol);
  /* topology per significant component */
  const comp=new Map;for(let t=0;t<nT;t++){if(deg[t])continue;const r=find(tri(t)[0]);comp.set(r,(comp.get(r)||0)+1)}
  const Vc=new Map,Ec=new Map;for(let v=0;v<nv;v++){const r=find(v);Vc.set(r,(Vc.get(r)||0)+1)}for(const e of edges){const r=find(Math.floor(e/nv));Ec.set(r,(Ec.get(r)||0)+1)}
  let parts=0,holes=0;for(const[r,f]of comp){if(f<nF*.03)continue;parts++;const chi=(Vc.get(r)||0)-(Ec.get(r)||0)+f;holes+=Math.max(0,Math.round((2-chi)/2))}
  /* area-weighted random surface points (seeded) */
  let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296,N=900,pts=new Float64Array(N*3);
  for(let k=0;k<N;k++){let r=rnd()*area,lo=0,hi=nT-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m}const[ia,ib,ic]=vi(lo);let u=rnd(),w=rnd();if(u+w>1){u=1-u;w=1-w}
    for(let d=0;d<3;d++)pts[k*3+d]=P[ia*3+d]+u*(P[ib*3+d]-P[ia*3+d])+w*(P[ic*3+d]-P[ia*3+d])}
  let C=[0,0,0,0,0,0],rs=[];for(let k=0;k<N;k++){const x=pts[k*3]-cx,y=pts[k*3+1]-cy,z=pts[k*3+2]-cz;C[0]+=x*x;C[1]+=x*y;C[2]+=x*z;C[3]+=y*y;C[4]+=y*z;C[5]+=z*z;rs.push(Math.hypot(x,y,z))}
  const ev=tmEig3(C.map(c=>c/N)).sort((a,b)=>b-a),scale=Math.sqrt(ev[0]+ev[1]+ev[2])||1;
  const rm=rs.reduce((a,b)=>a+b,0)/N,rsd=Math.sqrt(rs.reduce((a,b)=>a+(b-rm)*(b-rm),0)/N)/(rm||1);
  const H=new Array(12).fill(0);for(let k=0;k<2400;k++){const a=Math.floor(rnd()*N),b=Math.floor(rnd()*N),d=Math.hypot(pts[a*3]-pts[b*3],pts[a*3+1]-pts[b*3+1],pts[a*3+2]-pts[b*3+2])/scale;H[Math.min(11,Math.floor(d/3.2*12))]++}
  let ent=0,nt=0;for(const x of nbin)nt+=x;for(const x of nbin)if(x>0){const q=x/nt;ent-=q*Math.log(q)}ent/=Math.log(nbin.length);
  return{normalEntropy:ent,d2:H.map(h=>h/2400),pca:[ev[1]/ev[0],ev[2]/ev[0]],holes:Math.min(holes,8),parts:Math.max(1,parts),compact:Math.log(Math.pow(area,1.5)/(vol*10.6347+1e-9)),radial:rsd}}
function tmEig3(c){/* eigenvalues of a symmetric 3x3 (xx,xy,xz,yy,yz,zz) */const[a,b,d,e,f,i]=c,p1=b*b+d*d+f*f,q=(a+e+i)/3;if(p1<1e-14)return[a,e,i];
  const p2=(a-q)**2+(e-q)**2+(i-q)**2+2*p1,p=Math.sqrt(p2/6),B=[(a-q)/p,b/p,d/p,(e-q)/p,f/p,(i-q)/p],det=B[0]*(B[3]*B[5]-B[4]*B[4])-B[1]*(B[1]*B[5]-B[4]*B[2])+B[2]*(B[1]*B[4]-B[3]*B[2]),r=Math.max(-1,Math.min(1,det/2)),ph=Math.acos(r)/3,e1=q+2*p*Math.cos(ph),e3=q+2*p*Math.cos(ph+2*Math.PI/3);return[e1,3*q-e1-e3,e3]}
/* Edge blur ("번짐", brought back from the first draft): the body keeps its core, while its outline and a soft colour halo spread out.
   Separable Gaussian on half-resolution copies of the colour and of a silhouette mask; blur only lands where the mask changes. */
var TM_BLUR_FRAG=`precision highp float; varying vec2 vUv; uniform sampler2D inputMap; uniform vec2 direction;
void main(){vec4 c=vec4(0.);float total=0.;for(int i=-12;i<=12;i++){float f=float(i);float w=exp(-f*f/40.5);c+=texture2D(inputMap,vUv+direction*f)*w;total+=w;}gl_FragColor=c/total;}`,
TM_FINAL_FRAG=`precision highp float; varying vec2 vUv;uniform sampler2D sourceMap;uniform sampler2D softMap;uniform sampler2D maskMap;uniform sampler2D haloMap;uniform float amount;uniform float lightBackground;uniform vec3 tintA;uniform vec3 tintB;
void main(){vec3 source=texture2D(sourceMap,vUv).rgb;vec3 result=source;
if(amount>.005){vec3 soft=texture2D(softMap,vUv).rgb;float m=texture2D(maskMap,vUv).r;float h=texture2D(haloMap,vUv).r;
float edge=smoothstep(.015,.19,abs(m-h));result=mix(source,soft,amount*edge*.92);
float halo=pow(max(h,0.),.65)*(1.-m)*amount;vec3 tint=mix(tintA,tintB,smoothstep(.2,.8,vUv.x));
result=mix(result,result+tint*halo*.55,1.-lightBackground);result=mix(result,tint*.7+vec3(.22),halo*.45*lightBackground);}
gl_FragColor=vec4(result,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/* Valdez & Mehrabian (1994): Pleasure = .69B + .22S, Arousal = -.31B + .60S (standardised). Solve for brightness/saturation from
   the felt pull (pleasure) and max(tension, urgency) (arousal); hue runs blue -> red with arousal (Wilms & Oberfeld 2018). */
function tmMoodPalette(a){let P=(a.pull-.5)*2,A=Math.max(a.tension,a.urgency)*2-1,det=.69*.6+.22*.31,B=(P*.6-.22*A)/det,S=(.69*A+.31*P)/det,
cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),L=cl(.44+.13*B-.14*a.weight,.14,.74),Sa=cl(.6+.26*S,.12,.95),H=((215+160*Math.max(a.tension,a.urgency))%360)/360,
c=(h,s,l)=>"#"+new Ct().setHSL((h+1)%1,cl(s,0,1),cl(l,0,1)).getHexString();return[c(H,Sa,L),c(H+.08,Sa*.9,L+.14),c(H-.07,Sa,L-.12)]}
var TM_NOISE="float tmH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float tmN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(tmH(i),tmH(i+vec3(1,0,0)),f.x),mix(tmH(i+vec3(0,1,0)),tmH(i+vec3(1,1,0)),f.x),f.y),mix(mix(tmH(i+vec3(0,0,1)),tmH(i+vec3(1,0,1)),f.x),mix(tmH(i+vec3(0,1,1)),tmH(i+vec3(1,1,1)),f.x),f.y),f.z);}float tmF(vec3 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*tmN(p);p*=2.03;a*=.5;}return s/.97;}";
var TM_HASH="vec3 mHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}";
var TM_CORE_GEO={};
function tmCoreGeometry(kind){if(!TM_CORE_GEO[kind])TM_CORE_GEO[kind]=kind==="knot"?ph({angularity:.04,regularity:1,entanglement:1,porosity:0,texture:0}):ph({angularity:0,regularity:1,entanglement:0,porosity:0,texture:0});return TM_CORE_GEO[kind]}
/* Shared shader patch: colour pattern, mood tint (pull/weight), tension ripples and shell strands for moss/thorns. */
/* Transmission with the shell's own light kept: three.js shows what is behind the shell (on the default dark stage that is near
   black), so a see-through chunk went dark. Where the refracted view is dark, the shell's lit colour is added back; brighter
   things behind it (the core) still show through. */
const TM_TRANSMISSION=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	float tmBehind = dot( transmitted.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	vec3 tmSeen = transmitted.rgb + totalDiffuse * 0.9 * ( 1.0 - smoothstep( 0.04, 0.45, tmBehind ) );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, tmSeen, material.transmission );
#endif`;
function tmPatch(r,sh,shell,k,under){
Object.assign(r.uniforms,{matterPattern:sh.pattern,matterColorA:sh.colA,matterColorB:sh.colB,matterColorC:sh.colC,uTime:sh.time,uPull:sh.pull,uWeight:sh.weight,uTension:sh.tension,uContrast:sh.contrast,uMoodTint:sh.moodTint,uUnder:{value:under}});
let vh="varying vec3 vMatterPosition;uniform float uTime;uniform float uTension;\n",
fh="varying vec3 vMatterPosition;uniform float matterPattern;uniform vec3 matterColorA;uniform vec3 matterColorB;uniform vec3 matterColorC;uniform float uPull;uniform float uWeight;uniform float uUnder;uniform float uContrast;uniform float uMoodTint;\n"+TM_NOISE+"\n",
vb=`#include <begin_vertex>
vMatterPosition=position;
float mRip=sin(dot(position,vec3(11.3,13.7,9.1))+uTime*10.)*sin(dot(position,vec3(-7.1,5.3,12.9))-uTime*6.7);
transformed+=normal*mRip*.024*uTension*uTension;`,
fb=`#include <color_fragment>
__PIG_MAIN__
__MOOD_PIGMENT__
diffuseColor.rgb*=pigment*uUnder;`;
if(shell){
Object.assign(r.uniforms,{uShell:{value:k},uFurLen:{value:shell.length},uFurDensity:{value:shell.density},uFurDroop:{value:shell.droop},uFurWidth:{value:shell.width},uFurTaper:{value:shell.taper},uFurSparse:{value:shell.sparse},uFurShade:{value:shell.shade}});
vh+="uniform float uShell;uniform float uFurLen;uniform float uFurDroop;\n";
fh+="uniform float uShell;uniform float uFurDensity;uniform float uFurWidth;uniform float uFurTaper;uniform float uFurSparse;uniform float uFurShade;\n"+TM_HASH+"\n";
vb+=`
float mLen=uFurLen*(1.+.45*uTension);
transformed+=normal*uShell*mLen;
transformed.y-=uFurDroop*(1.-.85*uTension)*uShell*uShell*mLen;`;
fb+=`
vec3 mFp=vMatterPosition*uFurDensity;vec3 mRn=mHash(floor(mFp));
float mD=length(fract(mFp)-(.3+.4*mRn));
float mR=uFurWidth*(.75+.5*mRn.x)*pow(max(1.-uShell,0.),uFurTaper);
if(uShell>.001&&(mD>mR||mRn.y<uFurSparse||uShell>.55+.45*mRn.z))discard;
diffuseColor.rgb*=mix(uFurShade,1.06,uShell)*(uShell>.001?.86+.26*mRn.z:1.);`;
}
r.vertexShader=vh+r.vertexShader.replace("#include <begin_vertex>",vb);
r.fragmentShader=fh+r.fragmentShader.replace("#include <color_fragment>",fb).replace("#include <transmission_fragment>",TM_TRANSMISSION);
}
var TM_CORES=["none","glow","beads","knot"],TM_BEADS=[[.2,.14,.06,"#ffd36b"],[-.21,.17,-.07,"#7fd6c9"],[.04,-.2,.19,"#f38db6"],[-.13,-.16,-.19,"#8ea8ff"],[.19,-.06,-.21,"#fff3e8"],[-.04,.3,.13,"#c59cff"],[.02,.02,-.02,"#ffb07a"]];
var rl=class{constructor(t,e={}){this.canvas=t,this.options=e,this.axes={...Fa},this.appearance={material:"pearl",pattern:"gradient",background:"dark",palette:"material",core:"none",cut:!1,...$n},this.geometryKey="",this.lost=!1,this.time=0,this.motion=0,this.bottom=-1.05,this.footprint=2.1,this.ground=-1.25,
this.renderer=new Ia({canvas:t,antialias:!0,alpha:!1,preserveDrawingBuffer:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(1),this.renderer.outputColorSpace=Re,this.renderer.toneMapping=As,this.renderer.toneMappingExposure=1,this.renderer.localClippingEnabled=!0,
this.scene=new kn,this.backgrounds={dark:gh(!1),light:gh(!0),white:new Ct(8,8,8)},this.scene.background=this.backgrounds.dark,this.camera=new Ce(39,1,.1,30),this.camera.position.set(0,0,4.6),
this.floater=new Sn,this.scene.add(this.floater),this.group=new Sn,this.floater.add(this.group),
this.clipPlane=new en(new G(0,0,-1),50),
this.shared={pattern:{value:1},colA:{value:new Ct},colB:{value:new Ct},colC:{value:new Ct},time:{value:0},pull:{value:.5},weight:{value:.3},tension:{value:.1},contrast:{value:.8},moodTint:{value:1}},
this.regenerateEnvironment(),this.scene.environmentIntensity=.95;
let n=new ci("#fff5ef",1.8);n.position.set(3,4,5),this.scene.add(n);let s=new ci("#9fdfff",.8);s.position.set(-4,1,3),this.scene.add(s);
this.rim=new ci("#f6c1ed",1.4);this.rim.position.set(1,3,-4),this.scene.add(this.rim),this.rimCalm=new Ct("#f6c1ed"),this.rimHot=new Ct("#ff6a2b"),this.scene.add(new Es("#c4d3ee",.2));
this.mesh=new ee(new ke,new Tr),this.group.add(this.mesh),this.shells=[],this.coreGroup=new Sn,this.group.add(this.coreGroup);
this.fur=new Ua,this.fur.uniforms.uPull=this.shared.pull,this.fur.uniforms.uWeight=this.shared.weight,this.fur.uniforms.uContrast=this.shared.contrast,this.fur.uniforms.uMoodTint=this.shared.moodTint,this.fur.material.clippingPlanes=[this.clipPlane],this.group.add(this.fur.mesh),this.furBase=this.fur.uniforms.furLength.value;
this.buildSurface();
this.shadowMaterial=new Je({vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vUv;uniform float uOpacity;uniform vec3 uColor;uniform float uSoft;uniform float uGlow;uniform vec3 uGlowColor;void main(){float d=length(vUv-.5)*2.;float core=pow(1.-smoothstep(mix(.4,.05,uSoft),1.,d),1.4)*uOpacity;float pool=(1.-smoothstep(.15,1.,d))*uGlow;gl_FragColor=vec4(mix(uGlowColor,uColor,core/(core+pool+1e-4)),max(core,pool));}",uniforms:{uOpacity:{value:.5},uColor:{value:new Ct(0,0,0)},uSoft:{value:0},uGlow:{value:0},uGlowColor:{value:new Ct(.55,.48,.78)}},transparent:!0,depthWrite:!1,toneMapped:!1}),
this.shadow=new ee(new ri(1,1),this.shadowMaterial),this.shadow.rotation.x=-Math.PI/2,this.shadow.renderOrder=-1,this.scene.add(this.shadow),
this.targets={};for(let k of["source","mask","colorX","colorY","maskX","maskY"])this.targets[k]=new Ne(1,1,{type:Ve,depthBuffer:k==="source"||k==="mask",samples:k==="source"||k==="mask"?4:0});this.sourceTarget=this.targets.source,this.passScene=new kn,this.passCamera=new li(-1,1,1,-1,0,1),this.maskMaterial=new Tr({color:16777215,side:Fe}),this.maskMaterial.clippingPlanes=[this.clipPlane],this.blurMaterial=new Je({vertexShader:pg,fragmentShader:TM_BLUR_FRAG,uniforms:{inputMap:{value:null},direction:{value:new Ot}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.finalMaterial=new Je({vertexShader:pg,fragmentShader:TM_FINAL_FRAG,uniforms:{sourceMap:{value:this.targets.source.texture},softMap:{value:this.targets.colorY.texture},maskMap:{value:this.targets.mask.texture},haloMap:{value:this.targets.maskY.texture},amount:{value:0},lightBackground:{value:0},tintA:{value:new Ct(.21,.65,1)},tintB:{value:new Ct(1,.22,.54)}},depthTest:!1,depthWrite:!1}),this.quad=new ee(new ri(2,2),this.finalMaterial),this.passScene.add(this.quad),
this.onLost=a=>{a.preventDefault(),this.lost=!0,this.environmentTarget?.dispose(),this.environmentTarget=null,e.onError?.(new Error("WebGL context lost"))},this.onRestored=()=>{try{this.regenerateEnvironment(),this.lost=!1,this.geometryKey="",e.onRestored?.()}catch(a){this.lost=!0,e.onError?.(a)}},t.addEventListener("webglcontextlost",this.onLost),t.addEventListener("webglcontextrestored",this.onRestored)}
regenerateEnvironment(){this.environmentTarget?.dispose();let t=new Da,e=new Yi(this.renderer);this.environmentTarget=e.fromScene(t,.04),this.scene.environment=this.environmentTarget.texture,t.dispose(),e.dispose()}
makeMaterial(Mat,params,shell,k,under){let m=new Mat({color:16777215,side:Fe,...params}),sh=this.shared;m.clippingPlanes=[this.clipPlane];m.onBeforeCompile=r=>tmPatch(r,sh,shell,k,under);m.customProgramCacheKey=()=>shell?"matter-v6-shell":"matter-v6";return m}
palette(){let def=sl[this.appearance.material]||sl.pearl,hx=this.appearance.color;if(/^#[0-9a-f]{6}$/i.test(hx||"")){let h2=this.appearance.color2;if(/^#[0-9a-f]{6}$/i.test(h2||""))return[new Ct(hx),new Ct(h2),new Ct(hx).lerp(new Ct(h2),.5).offsetHSL(0,.05,0)];return[new Ct(hx),new Ct(hx).offsetHSL(.012,.02,.07),new Ct(hx).offsetHSL(-.012,0,-.08)]}return this.appearance.palette==="mood"?tmMoodPalette(this.axes):TM_PALETTES[this.appearance.palette]||def.palette}
applyPalette(){let p=this.palette(),fu=this.fur.uniforms,fp=this.appearance.palette==="mood"?p:TM_PALETTES[this.appearance.palette]||zs;let cu=/^#[0-9a-f]{6}$/i.test(this.appearance.color||"");if(cu)fp=p;this.shared.moodTint.value=this.appearance.palette==="mood"||cu?0:1;this.shared.colA.value.set(p[0]),this.shared.colB.value.set(p[1]),this.shared.colC.value.set(p[2]),fu.furColorA.value.set(fp[0]),fu.furColorB.value.set(fp[1]),fu.furColorC.value.set(fp[2]);let m=this.mesh&&this.mesh.material;m&&m.transmission>0&&!(sl[this.appearance.material]||{}).transmission&&m.attenuationColor.copy(this.shared.colA.value).lerp(new Ct(1,1,1),.45)}
applySee(){/* "비침 정도": how much light passes through the shell, so the core shows. Material default when unset. */
let m=this.mesh.material,d=sl[this.appearance.material]||sl.pearl,tr=typeof this.appearance.see==="number"?this.appearance.see:d.transmission||0;if(!m||!m.isMeshPhysicalMaterial)return;
m.transmission=tr;m.metalness=(d.metalness||0)*(1-tr);m.roughness=(d.roughness??.5)*(d.transmission?1:1-.65*tr);if(tr>0){m.thickness=d.thickness??.9;m.ior=d.ior??1.42;if(!d.transmission){m.attenuationColor.copy(this.shared.colA.value).lerp(new Ct(1,1,1),.45);m.attenuationDistance=2.4+3*(1-tr)}}
/* "표면 거칠기": one roughness for the shell; the clear coat follows so a rough setting really loses its gloss. */
let rg=this.appearance.rough;if(typeof rg==="number"){m.roughness=pi.clamp(rg*(1-.5*tr),.02,1);if(m.clearcoat>0)m.clearcoatRoughness=pi.clamp(.04+rg*.9,0,1);m.sheenRoughness!==void 0&&(m.sheenRoughness=pi.clamp(.2+rg*.8,0,1))}else{m.clearcoatRoughness=d.clearcoatRoughness??m.clearcoatRoughness}}
buildSurface(){let def=sl[this.appearance.material]||sl.pearl,{palette:p,shell:f,under:u,strands:st,...params}=def,old=[this.mesh.material,...this.shells.map(s=>s.material)];
for(let s of this.shells)this.group.remove(s);this.shells=[];
this.mesh.material=this.makeMaterial(oi,params,f,0,u??1);
if(f)for(let k=1;k<=f.shells;k++){let m=new ee(this.mesh.geometry,this.makeMaterial(ai,{roughness:params.roughness,metalness:0},f,k/f.shells,1));m.renderOrder=k,this.shells.push(m),this.group.add(m)}
for(let m of old)m&&m.dispose()}
buildCore(){for(let c of[...this.coreGroup.children])this.coreGroup.remove(c),c.material.dispose();this.glow=null;let kind=this.appearance.core;
if(kind==="glow"){let m=new ee(tmCoreGeometry("sphere"),new ai({color:"#fff2dc",emissive:"#ffb15a",emissiveIntensity:2.2,roughness:.4}));m.scale.setScalar(.3),this.coreGroup.add(m),this.glow=m}
else if(kind==="beads")for(let[x,y,z,c]of TM_BEADS){let m=new ee(tmCoreGeometry("sphere"),new oi({color:c,roughness:.16,clearcoat:1,clearcoatRoughness:.08}));m.scale.setScalar(.115),m.position.set(x,y,z),this.coreGroup.add(m)}
else if(kind==="knot"){let m=new ee(tmCoreGeometry("knot"),new oi({color:"#ef6f86",roughness:.38,clearcoat:.6,clearcoatRoughness:.2}));m.scale.setScalar(.4),m.rotation.set(.5,.3,0),this.coreGroup.add(m)}}
setAppearance(t){let a={...this.appearance,...t},e=sl[a.material]?a.material:"pearl",n=TM_PATTERNS[a.pattern]!==void 0?a.pattern:"gradient",s=this.backgrounds[a.background]?a.background:"dark",c=TM_CORES.includes(a.core)?a.core:"none",pal=TM_PALETTES[a.palette]||a.palette==="mood"?a.palette:"material",old=this.appearance;
this.appearance={...a,material:e,pattern:n,background:s,core:c,palette:pal,cut:!!a.cut,furLength:mh(a.furLength,$n.furLength),furDensity:mh(a.furDensity,$n.furDensity),contrast:mh(a.contrast,.8),blur:mh(a.blur,0),color:typeof a.color==="string"?a.color:"",color2:typeof a.color2==="string"?a.color2:"",see:typeof a.see==="number"?pi.clamp(a.see,0,1):null,rough:typeof a.rough==="number"?pi.clamp(a.rough,0,1):null,shadow:a.shadow!==!1};this.shadow&&(this.shadow.visible=this.appearance.shadow);this.renderer.toneMappingExposure=this.appearance.background==="white"?.8:1;this.shared.contrast.value=this.appearance.contrast;
if(e!==old.material||!this.surfaceBuilt)this.buildSurface(),this.surfaceBuilt=!0;if(c!==old.core||!this.coreBuilt)this.buildCore(),this.coreBuilt=!0;
this.applySee(),this.fur.setAppearance(this.appearance),this.fur.uniforms.furPattern.value=TM_PATTERNS[n],this.furBase=this.fur.uniforms.furLength.value,this.applyPalette();
this.shared.pattern.value=TM_PATTERNS[n],this.clipPlane.constant=this.appearance.cut?0:50,this.scene.background=this.backgrounds[s]}
setAxes(t){for(let e of Object.keys(Fa))Number.isFinite(t?.[e])&&(this.axes[e]=TM_INT.includes(e)?Math.round(t[e]):pi.clamp(t[e],0,1))}
setRotation(t,e){this.group.rotation.set(e,t,0)}
setMotion(t){this.motion=t?1:0}
setTime(t){this.time=t}
updatePose(){let a=this.axes,t=this.time,mo=this.motion,w=a.weight,lift=Math.max(0,(.35-w)/.35),ur=a.urgency,te=a.tension*a.tension,
bob=mo*Math.sin(t*1.2)*(.01+.055*lift*lift),rate=1.1+5.6*ur*ur,amp=.005+.022*ur,beat=Math.sin(t*rate),
breathe=1+mo*amp*(ur>.65?Math.pow(Math.max(beat,0),6)*1.8-.25:beat),
jx=mo*te*.016*(Math.sin(t*47.3)+Math.sin(t*31.1+1.3))*.5,jy=mo*te*.012*(Math.sin(t*39.7+.4)+Math.sin(t*27.9+2.1))*.5;
let def=sl[this.appearance.material],fr=def?.shell,reach=fr?fr.length*(1+.6*fr.droop):def?.strands?.155*this.appearance.furLength:0;
this.floater.position.set(jx,this.ground-this.bottom+reach+lift*.24+bob+jy,0),this.floater.scale.setScalar(breathe*(1-.55*reach));
let light=this.appearance.background!=="dark",sx=this.footprint*1.55*(1+.8*lift)*breathe;this.shadow.position.set(jx,this.ground-.01,0),this.shadow.scale.set(sx,sx*.82,1);
let u=this.shadowMaterial.uniforms;u.uOpacity.value=(light?.26+.4*w:.45+.4*w)*(1-.6*lift),u.uSoft.value=lift,u.uColor.value.setRGB(light?.09:0,light?.06:0,light?.14:.01),u.uGlow.value=light?0:.16*(1-.5*lift);
this.appearance.palette==="mood"&&this.applyPalette(),this.shared.time.value=t*mo,this.shared.pull.value=a.pull,this.shared.weight.value=w,this.shared.tension.value=a.tension*(1-(a.icon||0));
this.fur.uniforms.furLength.value=Math.min(1,this.furBase*(1+.35*a.tension));
this.rim.color.copy(this.rimCalm).lerp(this.rimHot,Math.pow(ur,1.4)),this.rim.intensity=1.4+2.6*ur*ur*(mo?.75+.25*Math.max(beat,0):1);
if(this.glow){let gm=this.glow.material,pulse=mo?.5+.5*Math.pow(Math.max(beat,0),3):.6;gm.emissiveIntensity=1.2+1.2*a.pull+1.6*ur*pulse,gm.emissive.setRGB(1,.45+.3*(1-a.pull),.2+.55*(1-a.pull)),this.glow.scale.setScalar(.27+.05*pulse*ur)}}
setSize(t,e,n=1){this.width=t,this.height=e,this.renderer.setPixelRatio(Math.min(n,1.5)),this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.position.z=this.camera.aspect<1?6.1/this.camera.aspect:6.1,this.camera.updateProjectionMatrix();let s=this.renderer.getDrawingBufferSize(new Ot);for(let[k,g]of Object.entries(this.targets)){let f=k==="source"||k==="mask"?1:.5;g.setSize(Math.max(1,Math.round(s.x*f)),Math.max(1,Math.round(s.y*f)))}}
render(){if(this.lost)return;{/* 아이콘화 ≥ .5: no fur, moss or thorn shells */const ih=(this.axes.icon||0)>=.5;for(const sh of this.shells)sh.visible=!ih;if(ih)this.fur.mesh.visible=!1}let Q=this.quality||54,key=TM_GEO.map(r=>(+this.axes[r]).toFixed(3)).join("|")+"|"+Q;
if(key!==this.geometryKey){let r=performance.now(),C=this.geoCache||(this.geoCache=new Map),a=C.get(key);if(a)C.delete(key);else a=ph({...this.axes,res:Q,refine:Q>54});C.set(key,a);
/* keep a few recent geometries so previews and undo don't rebuild */for(let[k,g]of C){if(C.size<=6)break;if(g!==a&&g!==this.mesh.geometry){g.dispose();C.delete(k)}else break}
this.mesh.geometry=a;for(let s of this.shells)s.geometry=a;this.geometryKey=key,this.lastGeometryMs=performance.now()-r;let bb=a.boundingBox;if(bb&&Number.isFinite(bb.min.y))this.bottom=bb.min.y,this.footprint=(bb.max.x-bb.min.x+bb.max.z-bb.min.z)/2}
this.fur.mesh.visible&&this.fur.bindSurface(this.mesh.geometry);
this.updatePose();
let e=this.renderer,T=this.targets,amt=this.appearance.blur||0;e.setRenderTarget(T.source),e.render(this.scene,this.camera);
if(amt>.005){let bg=this.scene.background,hide=[this.shadow,this.fur.mesh,this.coreGroup,...this.shells].filter(o=>o&&o.visible);hide.forEach(o=>o.visible=!1);this.scene.background=null,this.scene.overrideMaterial=this.maskMaterial;let cc=e.getClearColor(new Ct),ca=e.getClearAlpha();e.setClearColor(0,0),e.setRenderTarget(T.mask),e.render(this.scene,this.camera),e.setClearColor(cc,ca),this.scene.overrideMaterial=null,this.scene.background=bg,hide.forEach(o=>o.visible=!0);
let r=.45+amt*1.35;this.blur(T.source.texture,T.colorX,r/T.colorX.width,0),this.blur(T.colorX.texture,T.colorY,0,r/T.colorY.height),this.blur(T.mask.texture,T.maskX,r/T.maskX.width,0),this.blur(T.maskX.texture,T.maskY,0,r/T.maskY.height)}
let F=this.finalMaterial.uniforms;F.amount.value=amt,F.lightBackground.value=this.appearance.background!=="dark"?1:0,F.tintA.value.copy(this.shared.colA.value),F.tintB.value.copy(this.shared.colC.value);this.quad.material=this.finalMaterial,e.setRenderTarget(null),e.render(this.passScene,this.passCamera)}
blur(t,e,n,s){this.quad.material=this.blurMaterial,this.blurMaterial.uniforms.inputMap.value=t,this.blurMaterial.uniforms.direction.value.set(n,s),this.renderer.setRenderTarget(e),this.renderer.render(this.passScene,this.passCamera)}
shapeDescriptor(){let g=this.mesh.geometry;if(!g||!g.attributes.position||!g.attributes.position.count)return null;if(this.descKey!==this.geometryKey){this.desc=tmDescriptor(g);this.descKey=this.geometryKey}return this.desc}
getDiagnostics(){return{engine:"Three.js",revision:"187",webgl2:!0,material:this.appearance.material,core:this.appearance.core,palette:this.appearance.palette,shells:this.shells.length,physicalMaterial:this.mesh.material.isMeshPhysicalMaterial,vertices:this.mesh.geometry.attributes.position?.count||0,triangles:this.mesh.geometry.index?this.mesh.geometry.index.count/3:(this.mesh.geometry.attributes.position?.count||0)/3,geometryMs:Math.round(this.lastGeometryMs||0),axisCount:5,fur:this.fur.getDiagnostics(),lost:this.lost}}
destroy(){this.canvas.removeEventListener("webglcontextlost",this.onLost),this.canvas.removeEventListener("webglcontextrestored",this.onRestored),this.mesh.geometry.dispose(),this.mesh.material.dispose();for(let s of this.shells)s.material.dispose();for(let c of this.coreGroup.children)c.material.dispose();this.fur.dispose(),this.shadow.geometry.dispose(),this.shadowMaterial.dispose(),this.environmentTarget?.dispose(),Object.values(this.backgrounds).forEach(t=>t.dispose&&t.dispose()),Object.values(this.targets).forEach(t=>t.dispose()),this.maskMaterial.dispose(),this.blurMaterial.dispose(),this.finalMaterial.dispose(),this.quad.geometry.dispose(),this.renderer.dispose()}};