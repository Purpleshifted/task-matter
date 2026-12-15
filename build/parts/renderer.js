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
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	if ( uDispersion > 0.0 ) {
		float spread = ( material.ior - 1.0 ) * 0.025 * uDispersion;
		transmitted.r = getIBLVolumeRefraction(
			n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
			pos, modelMatrix, viewMatrix, projectionMatrix, material.ior - spread, material.thickness,
			material.attenuationColor, material.attenuationDistance ).r;
		transmitted.b = getIBLVolumeRefraction(
			n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
			pos, modelMatrix, viewMatrix, projectionMatrix, material.ior + spread, material.thickness,
			material.attenuationColor, material.attenuationDistance ).b;
	}
	float tmBehind = dot( transmitted.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	vec3 tmSeen = transmitted.rgb + totalDiffuse * 0.9 * max( 0.0, 1.0 - uClear * 1.25 ) * ( 1.0 - smoothstep( 0.04, 0.45, tmBehind ) );
	tmSeen += uClear * ( 1.0 - uSoak ) * pow( 1.0 - abs( dot( n, v ) ), 2.8 ) * mix( vec3( 1.0 ), mix( matterColorB, matterColorA, 0.5 + 0.5 * n.y ), 0.8 ) * 0.5;
	/* gel: the body takes colour, thin in the middle and deep toward the edge, and tints what is seen through it */
	vec3 tmGelC = mix( matterColorB, matterColorA, 0.5 + 0.5 * n.y );
	tmGelC /= max( max( tmGelC.r, tmGelC.g ), max( tmGelC.b, 0.001 ) );
	/* gel: the body colour gathers toward the edge at full strength. A low setting is a thin bright line, a high one a wide band; it never goes dim, because dim colour on black turns to mud */
	tmSeen = tmSeen * mix( vec3( 1.0 ), mix( vec3( 1.0 ), tmGelC, 0.3 ), uGel ) + smoothstep( 0.0, 0.12, uGel ) * tmGelC * pow( 1.0 - abs( dot( n, v ) ), mix( 5.0, 1.3, uGel ) ) * ( 0.8 + 0.2 * n.y ) * 0.9;
	/* soak: on a pale ground a clear body has nothing to shine against, so it takes its colour by soaking up light instead, a little in the middle and deeply toward the edge */
	tmSeen *= mix( vec3( 1.0 ), tmGelC * tmGelC * tmGelC * 0.72, uSoak * ( 0.2 + 0.8 * pow( 1.0 - abs( dot( n, v ) ), 1.4 ) ) );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, tmSeen, material.transmission );
	if ( ! gl_FrontFacing ) totalSpecular *= 1.0 - 0.75 * uClear;
#endif`;
/* appearance.morph: the shell is not any task's shape yet. A round body keeps changing between six soft outlines (ball, pillow, pear, six soft bumps, peanut, flower; none has a sharp face, edge or point),
   one after another without end, with a slow swell on top. Each outline is a distance from the centre per direction, so two can be blended and the
   surface normal follows from two nearby directions. Unset = the shell is drawn exactly as built. */
const TM_MORPH=`float tmMs(int k,vec3 d){vec3 a=abs(d)+1e-4;
if(k==1)return .86*pow(pow(a.x,3.4)+pow(a.y,3.4)+pow(a.z,3.4),-1./3.4);
if(k==2)return .86+.3*pow(max(d.y,0.),3.)-.07*d.y;
if(k==3)return .78+.3*(d.x*d.x*d.x*d.x+d.y*d.y*d.y*d.y+d.z*d.z*d.z*d.z-.333);
if(k==4)return .56+.62*d.y*d.y;
if(k==5)return .92+.15*cos(5.*atan(d.y,d.x))*(1.-d.z*d.z)*(1.-d.z*d.z);
return 1.;}
float tmMr(vec3 d){float u=uTime*.3,f=smoothstep(.1,.9,fract(u));int k=int(mod(floor(u),6.)),k2=int(mod(floor(u)+1.,6.));
return mix(tmMs(k,d),tmMs(k2,d),f)*(1.+.05*sin(dot(d,vec3(2.3,1.7,2.9))*1.6+uTime*1.1)+.035*sin(dot(d,vec3(-1.9,2.6,1.3))*2.4-uTime*.8));}
/* appearance.disp: the shell is one sphere pushed in and out by a displacement map (two layers of value noise). uDisp = depth, frequency, ridge; uDispB = fine layer, flow, seed.
   tmRr is the radius in a direction: the morph outline (if on) times the displacement (if on). */
float tmDh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float tmDn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(tmDh(i),tmDh(i+vec3(1,0,0)),f.x),mix(tmDh(i+vec3(0,1,0)),tmDh(i+vec3(1,1,0)),f.x),f.y),mix(mix(tmDh(i+vec3(0,0,1)),tmDh(i+vec3(1,0,1)),f.x),mix(tmDh(i+vec3(0,1,1)),tmDh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tmDl(vec3 q){float n=.5*(tmDn(q)+tmDn(vec3(.36*q.x+.48*q.y-.8*q.z,-.8*q.x+.6*q.y,.48*q.x+.64*q.y+.6*q.z)*1.31+11.7)),r=1.-sqrt((2.*n-1.)*(2.*n-1.)+.05);return mix((n-.5)*3.2,r*2.6-1.1,uDisp.z);}
float tmDd(vec3 d){vec3 q=d*uDisp.y+uDispB.z*vec3(17.3,-9.1,5.7)+uTime*uDispB.y*vec3(.07,.19,.13);return clamp(tmDl(q)+uDispB.x*.5*tmDl(q*2.9+vec3(3.1,7.7,1.9)),-1.5,1.5);}
float tmRr(vec3 d){float r=1.;if(uMorph>.5)r=tmMr(d);if(uDisp.x>0.)r*=1.+uDisp.x*tmDd(d);return r;}
vec3 tmMp(vec3 d){return d*tmRr(d);}`,
TM_MORPH_N=`#include <beginnormal_vertex>
float tmRadius=1.;
if(uMorph>.5||uDisp.x>0.){vec3 mD=normalize(position),mU=abs(mD.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),mA=normalize(cross(mU,mD)),mB=cross(mD,mA),mP=tmMp(mD);tmRadius=dot(mP,mD);
vec3 mN=normalize(cross(tmMp(normalize(mD+mA*.02))-mP,tmMp(normalize(mD+mB*.02))-mP));objectNormal=dot(mN,mD)<0.?-mN:mN;}`;
// The VC4 can draw an animated mesh without the physical-material postprocessing pipeline.
function tmDirectSurface(shared) {
  return new Je({
    uniforms:{uTime:shared.time,uMorph:shared.morph,colA:shared.colA,colB:shared.colB,
      colC:shared.colC,pattern:shared.pattern,glass:{value:0},rough:{value:.4},innerTint:{value:0},smokeAtlas:{value:tmGetSmokeAtlas()}},
    vertexShader:`uniform float uTime;uniform float uMorph;
      varying vec3 tmPos;varying vec3 tmNormal;varying vec3 tmView;
      ${TM_MORPH.split('/* appearance.disp:')[0]}
      void main(){
        tmPos=position;
        vec3 shape=position;
        vec3 surface=normal;
        if(uMorph>.5){
          vec3 d=normalize(position);
          vec3 a=normalize(cross(abs(d.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),d)),b=cross(d,a);
          float r=tmMr(d);
          shape*=r;
          // Follow the deformed shell, including its moving reflections.
          surface=d*(.02*r)-a*(tmMr(normalize(d+.02*a))-r)-b*(tmMr(normalize(d+.02*b))-r);
        }
        vec4 view=modelViewMatrix*vec4(shape,1.);
        tmNormal=normalMatrix*surface;tmView=-view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec3 tmPos;varying vec3 tmNormal;varying vec3 tmView;
      uniform vec3 colA,colB,colC;uniform float pattern,glass,rough,innerTint,uTime;
      uniform sampler2D smokeAtlas;
      float strip(vec2 p){
        float d=dot(p,p);
        return 1.-smoothstep(.22,1.,d);
      }
      void main(){
        vec3 n=normalize(tmNormal),v=normalize(tmView),l=normalize(vec3(.4,.7,1.));
        float w=.5+.5*sin(tmPos.y*2.7+tmPos.x*1.7);
        float p=.5+.5*sin(tmPos.z*2.4-tmPos.y*1.8);
        if(pattern>2.5)w=step(.5,fract(tmPos.y*3.4+.18*sin(tmPos.x*2.3)));
        vec3 c=pattern<.5?colA:mix(mix(colA,colB,w),colC,p*.42);
        float edge=pow(1.-clamp(dot(n,v),0.,1.),2.5);
        float spot=pow(max(dot(n,normalize(l+v)),0.),mix(52.,7.,rough));
        vec3 lit=c*(.42+.58*max(dot(n,l),0.))+vec3(spot*(.42-.25*rough))+mix(c,vec3(.85,.91,1.),.65)*edge*.52;
        if(glass>0.){
          // Two studio strips and a cool rim, without an environment pass.
          vec3 refl=reflect(-v,n);
          float key=strip((refl.xy-vec2(-.28,.66))*vec2(2.5,8.));
          float kick=strip((refl.xy-vec2(.72,.22))*vec2(11.,3.6));
          vec3 shell=c*(.014+.19*edge)+vec3(.24,.35,.55)*edge*edge;
          shell+=(vec3(1.,.94,.9)*key+vec3(.65,.8,1.)*kick)*max(0.,refl.z)*(1.-rough);
          if(innerTint>0.){
            // Two drifting slices from the full renderer's density atlas.
            vec2 uv=(tmPos.xy*.76+n.xy*.24)+.045*refl.xy;
            vec2 drift=.07*vec2(sin(.46*uTime),cos(.37*uTime));
            vec2 a=texture2D(smokeAtlas,(vec2(48.5,24.5)+23.*clamp(.5+uv*.65+drift,0.,1.))/vec2(144.,96.)).rg;
            vec2 b=texture2D(smokeAtlas,(vec2(72.5,48.5)+23.*clamp(.5+uv.yx*.8-drift,0.,1.))/vec2(144.,96.)).rg;
            float density=smoothstep(.31,.7,.6*a.r+.4*b.r);
            float core=1.-smoothstep(.14,.32,dot(uv,uv)+.07*(.5-density));
            shell+=mix(colA,colB,smoothstep(.44,.72,a.g))*(.16+.91*density)*core;
          }
          lit=mix(lit,shell,glass);
        }
        gl_FragColor=vec4(lit,mix(1.,.32+.65*edge,glass));
        #include <colorspace_fragment>
      }`,
  });
}
// Use view-space refraction on VC4. Keep the actual transmission pass,
// the physical material lights, Snell refraction and Fresnel reflections.
// Avoid three full volume-lighting evaluations and an infinite attenuation distance.
const TM_VC4_GLASS=`
#ifdef USE_TRANSMISSION
  vec3 eye=normalize(vViewPosition);
  vec3 ray=refract(-eye,normal,1.0/max(ior,1.001));
  vec4 clip=projectionMatrix*vec4(-vViewPosition+ray*thickness,1.0);
  vec2 uvGlass=clip.xy/clip.w*.5+.5;
  vec4 surfaceClip=projectionMatrix*vec4(-vViewPosition,1.0);
  vec2 prism=(uvGlass-(surfaceClip.xy/surfaceClip.w*.5+.5))*(.012*uDispersion);
  vec3 inside=texture2D(transmissionSamplerMap,uvGlass).rgb;
  if(uDispersion>0.0){
    inside.r=texture2D(transmissionSamplerMap,uvGlass+prism).r;
    inside.b=texture2D(transmissionSamplerMap,uvGlass-prism).b;
  }
  float grazing=1.0-clamp(abs(dot(eye,normal)),0.0,1.0);
  vec3 tint=mix(matterColorB,matterColorA,.5+.5*normal.y);
  float rim=grazing*grazing;
  vec3 reflected=mix(vec3(1.0),tint,.65)*(.001+.32*rim*grazing);
  vec3 glass=inside*mix(vec3(1.0),tint,uGel*.65)+reflected*uClear*(1.0-uSoak);
  glass+=totalDiffuse*(1.0-uClear)*.05+tint*uGel*rim;
  totalDiffuse=mix(totalDiffuse,glass,transmission);
  material.transmissionAlpha=1.0;
#endif`;
function tmPatch(r,sh,shell,k,under,vc4,pattern,intro){
Object.assign(r.uniforms,{matterPattern:sh.pattern,matterColorA:sh.colA,matterColorB:sh.colB,matterColorC:sh.colC,uTime:sh.time,uPull:sh.pull,uWeight:sh.weight,uTension:sh.tension,uContrast:sh.contrast,uMoodTint:sh.moodTint,uUnder:{value:under},uClear:sh.clear,uDispersion:sh.dispersion,uGel:sh.gel,uSoak:sh.soak,uMorph:sh.morph,uDisp:sh.disp,uDispB:sh.dispB});
let vh="varying vec3 vMatterPosition;uniform float uTime;uniform float uTension;uniform float uMorph;uniform vec3 uDisp;uniform vec3 uDispB;\n"+TM_MORPH+"\n",
fh="varying vec3 vMatterPosition;uniform float matterPattern;uniform vec3 matterColorA;uniform vec3 matterColorB;uniform vec3 matterColorC;uniform float uPull;uniform float uWeight;uniform float uUnder;uniform float uContrast;uniform float uMoodTint;uniform float uClear;uniform float uDispersion;uniform float uGel;uniform float uSoak;\n"+TM_NOISE+"\n",
vb=`#include <begin_vertex>
if(uMorph>.5||uDisp.x>0.)transformed=position*tmRadius;
vMatterPosition=position;
float mRip=sin(dot(position,vec3(11.3,13.7,9.1))+uTime*10.)*sin(dot(position,vec3(-7.1,5.3,12.9))-uTime*6.7);
transformed+=normal*mRip*.024*uTension*uTension;`,
fb=`#include <color_fragment>
__PIG_MAIN__
__MOOD_PIGMENT__
diffuseColor.rgb*=pigment*uUnder;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),uClear);`;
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
if(intro)vh=vh.split("/* appearance.disp:")[0]+"vec3 tmMp(vec3 d){return d*tmMr(d); }\n";
r.vertexShader=vh+r.vertexShader.replace("#include <beginnormal_vertex>",TM_MORPH_N).replace("#include <begin_vertex>",vb);
if(vc4)fb=fb.replace(/\bmatterPattern\b/g,pattern.toFixed(1));
r.fragmentShader=fh+r.fragmentShader.replace("#include <color_fragment>",fb).replace("#include <transmission_fragment>",vc4?TM_VC4_GLASS:TM_TRANSMISSION);
}
/* ===== Rich cores ("속"): what sits inside a see-through shell, built like real things instead of symbols =====
   Used when appearance.coreRich is on (or window.TM_RICH_CORES, which the round device page sets) and always for the four
   newer kinds. The lab's own three cores (glow, beads, knot) are untouched unless that switch is on.
   beads  = many balls dropped into the shell and left to settle (a small relaxation run, cached)
   glow   = lit balls, hot in the middle and deep at the edge, with a soft halo
   knot   = long soft strands wound into a ball
   smoke  = ink hanging in liquid (a short ray march through noise)
   marble = paint swirled on a ball (noise bent by noise, cut into veins)
   frost  = soft lit colour with no edge
   crystal= flat-faced shards around a lit seed
   Everything is built at radius 1; fitCore() scales it to the room inside the current shell. */
var TM_RICH_GEO={},TM_PILE=null;
function tmRand(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function tmBall(small=false){
  const key=small?"speck":"ball";
  if(TM_RICH_GEO[key])return TM_RICH_GEO[key];
  const W=small?8:28,H=small?6:18,P=[],I=[];
  for(let y=0;y<=H;y++){const v=y/H*Math.PI,sy=Math.sin(v),cy=Math.cos(v);for(let x=0;x<=W;x++){const u=x/W*2*Math.PI;P.push(Math.cos(u)*sy,cy,Math.sin(u)*sy)}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=y*(W+1)+x,b=a+W+1;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new ke;g.setAttribute("position",new he(P,3));g.setAttribute("normal",new he(P.slice(),3));g.setIndex(I);return TM_RICH_GEO[key]=g}
/* closed tube along points, with a frame carried along the curve so it never twists */
function tmTube(key,pts,rad,sides){if(TM_RICH_GEO[key])return TM_RICH_GEO[key];const n=pts.length,P=[],N=[],I=[];let nx=0,ny=1,nz=0;
  for(let i=0;i<n;i++){const a=pts[(i+n-1)%n],b=pts[(i+1)%n];let tx=b[0]-a[0],ty=b[1]-a[1],tz=b[2]-a[2];const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
    const d=nx*tx+ny*ty+nz*tz;nx-=d*tx;ny-=d*ty;nz-=d*tz;let nl=Math.hypot(nx,ny,nz);if(nl<1e-4){nx=-ty;ny=tx;nz=0;nl=Math.hypot(nx,ny,nz)||1}nx/=nl;ny/=nl;nz/=nl;
    const bx=ty*nz-tz*ny,by=tz*nx-tx*nz,bz=tx*ny-ty*nx,p=pts[i];
    for(let k=0;k<sides;k++){const w=k/sides*2*Math.PI,c=Math.cos(w),s=Math.sin(w),ox=nx*c+bx*s,oy=ny*c+by*s,oz=nz*c+bz*s;P.push(p[0]+ox*rad,p[1]+oy*rad,p[2]+oz*rad);N.push(ox,oy,oz)}}
  for(let i=0;i<n;i++){const j=(i+1)%n;for(let k=0;k<sides;k++){const l=(k+1)%sides,a=i*sides+k,b=i*sides+l,c=j*sides+k,d=j*sides+l;I.push(a,c,b,b,c,d)}}
  const g=new ke;g.setAttribute("position",new he(P,3));g.setAttribute("normal",new he(N,3));g.setIndex(I);return TM_RICH_GEO[key]=g}
function tmStrand(key,k1,k2,r0,ph,rad){const n=520,pts=[];for(let i=0;i<n;i++){const t=2*Math.PI*i/n,th=Math.PI*(.5+.44*Math.sin(k1*t+ph)),fi=k2*t+.7*Math.sin(3*t+ph),r=r0*(1+.14*Math.sin(5*t+ph*2));
    pts.push([r*Math.sin(th)*Math.cos(fi),r*Math.cos(th),r*Math.sin(th)*Math.sin(fi)])}return tmTube(key,pts,rad,8)}
/* a six-sided shard pointing along +y, flat faces */
function tmShard(){if(TM_RICH_GEO.shard)return TM_RICH_GEO.shard;const P=[],N=[],ring=[];for(let k=0;k<6;k++){const a=k/6*2*Math.PI;ring.push([Math.cos(a),-.25,Math.sin(a)])}
  const tri=(a,b,c)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;for(const p of[a,b,c]){P.push(p[0],p[1],p[2]);N.push(x,y,z)}};
  for(let k=0;k<6;k++){const a=ring[k],b=ring[(k+1)%6];tri([0,1,0],b,a);tri([0,-1,0],a,b)}
  const g=new ke;g.setAttribute("position",new he(P,3));g.setAttribute("normal",new he(N,3));return TM_RICH_GEO.shard=g}
/* balls fall, push each other apart and stay inside radius R: the same small relaxation every time, so the pile is cached */
function tmPile(){if(TM_PILE)return TM_PILE;const rnd=tmRand(3),ga=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2831853*rnd()),U=(a,b)=>a+(b-a)*rnd(),n=130,R=.9,r=[],p=[];
  for(let i=0;i<n;i++){r.push(i<9?U(.22,.29):i<52?U(.12,.2):U(.05,.1));p.push([ga()*.3,ga()*.3,ga()*.3])}
  for(let it=0;it<700;it++){const D=p.map(()=>[0,0,0]);
    for(let i=0;i<n;i++){p[i][1]-=.005;for(let j=i+1;j<n;j++){const dx=p[i][0]-p[j][0],dy=p[i][1]-p[j][1],dz=p[i][2]-p[j][2],rr=r[i]+r[j];if(Math.abs(dx)>rr||Math.abs(dy)>rr||Math.abs(dz)>rr)continue;
        const d=Math.hypot(dx,dy,dz)+1e-9,ov=rr-d;if(ov>0){const k=ov*.25/d;D[i][0]+=dx*k;D[i][1]+=dy*k;D[i][2]+=dz*k;D[j][0]-=dx*k;D[j][1]-=dy*k;D[j][2]-=dz*k}}}
    for(let i=0;i<n;i++){p[i][0]+=D[i][0];p[i][1]+=D[i][1];p[i][2]+=D[i][2];const L=Math.hypot(p[i][0],p[i][1],p[i][2]),ex=L+r[i]-R;if(ex>0){const k=ex/L;p[i][0]-=p[i][0]*k;p[i][1]-=p[i][1]*k;p[i][2]-=p[i][2]*k}}}
  return TM_PILE=p.map((q,i)=>[q[0],q[1],q[2],r[i]])}
const TM_GLOW_V="varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}";
/* a lit ball: hot centre, colour body, deep edge. soft>0 turns it into light with no edge (added on top of what is behind) */
function tmGlowMat(hot,body,edge,gain,soft){return new Je({vertexShader:TM_GLOW_V,
  fragmentShader:"uniform vec3 hot;uniform vec3 body;uniform vec3 edge;uniform float gain;uniform float soft;uniform float face;varying vec3 vN;varying vec3 vV;void main(){float f=clamp(dot(normalize(vN),normalize(vV))*face,0.,1.),e=1.-f;vec3 c=mix(hot,body,smoothstep(0.,.5,e));c=mix(c,edge,smoothstep(.5,.95,e));if(soft>0.){c=(body*pow(f,soft)+hot*pow(f,soft*3.))*.6;}gl_FragColor=vec4(c*gain,1.);}",
  uniforms:{hot:{value:hot},body:{value:body},edge:{value:edge},gain:{value:gain},soft:{value:soft||0},face:{value:1}},blending:soft?2:1,depthWrite:!soft,side:0})}
// WebGL 1 has no 3D textures. Pack a small, static density field into 2D slices.
// The shader moves through the field over time and still lights it through the glass.
let tmSmokeAtlas;
function tmGetSmokeAtlas(){
  if(tmSmokeAtlas)return tmSmokeAtlas;
  const size=24,columns=6,width=size*columns,height=size*4;
  const pixels=new Uint8Array(width*height*4);
  const fract=n=>n-Math.floor(n),mix=(a,b,w)=>a+(b-a)*w,fade=t=>t*t*(3-2*t);
  const hash=(x,y,z)=>fract(Math.sin(127.1*x+311.7*y+74.7*z)*43758.5453);
  function noise(x,y,z){
    const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
    const u=fade(x-a),v=fade(y-b),w=fade(z-c);
    const slice=k=>mix(mix(hash(a,b,k),hash(a+1,b,k),u),mix(hash(a,b+1,k),hash(a+1,b+1,k),u),v);
    return mix(slice(c),slice(c+1),w);
  }
  for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=2*x/(size-1)-1,b=2*y/(size-1)-1,c=2*z/(size-1)-1;
    const hue=noise(1.1*a+1.7,1.1*b,1.1*c);
    const u=2*a+2.6*hue,v=2*b+2.6*noise(1.1*a+5.2,1.1*b,1.1*c),w=2*c+2.6*noise(1.1*a+9.1,1.1*b+9.1,1.1*c+9.1);
    const density=.55*noise(u,v,w)+.28*noise(u*2.03,v*2.03,w*2.03)+.17*noise(u*4.1,v*4.1,w*4.1);
    const i=4*((Math.floor(z/columns)*size+y)*width+(z%columns)*size+x);
    pixels[i]=Math.round(255*density);pixels[i+1]=Math.round(255*hue);pixels[i+3]=255;
  }
  // RG stores this slice, BA stores its neighbour at the same coordinates.
  // Linear filtering of each pair preserves XY interpolation in a single read.
  for(let z=0;z<size;z++){
    const next=Math.min(z+1,size-1);
    const offset=k=>4*size*(Math.floor(k/columns)*width+k%columns);
    const delta=offset(next)-offset(z);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=offset(z)+4*(y*width+x);
      pixels[i+2]=pixels[i+delta];
      pixels[i+3]=pixels[i+delta+1];
    }
  }
  tmSmokeAtlas=new THREE.DataTexture(pixels,width,height);
  tmSmokeAtlas.minFilter=tmSmokeAtlas.magFilter=THREE.LinearFilter;
  tmSmokeAtlas.needsUpdate=true;
  return tmSmokeAtlas;
}
// Only transform the position in the vertex stage. The interpolated local
// position defines a ray through the smoke, and drift is shared by the frame.
const TM_SMOKE_ATLAS_VERTEX=`attribute vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying mediump vec3 vLocal;
void main(){
  vLocal=position;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.0));
}`;
const TM_SMOKE_ATLAS_GLSL=`precision mediump float;
uniform sampler2D smokeAtlas;
uniform vec3 colA,colB,smokeCamera,drift;
uniform float uC,uL;
varying mediump vec3 vLocal;
vec4 sliceAt(vec2 xy,float z){
  float row=floor((z+0.5)/6.0);
  vec2 tile=vec2(z-6.0*row,row);
  return texture2D(smokeAtlas,(tile*24.0+xy+0.5)/vec2(144.0,96.0));
}
vec4 sampleSmoke(vec3 p,float thickness){
  vec3 q=clamp(p*0.5+0.5,0.0,1.0)*23.0;
  float z=floor(q.z);
  vec4 samples=sliceAt(q.xy,z);
  vec2 field=mix(samples.rg,samples.ba,q.z-z);
  float d=smoothstep(0.47,0.68,field.r-uC)*(1.0-smoothstep(0.4,0.82,dot(p,p)));
  float optical=d*thickness;
  float alpha=optical/(1.0+optical);
  vec3 c=mix(colA,colB,smoothstep(0.4,0.6,field.g));
  return vec4(c*(1.35-0.55*d)*alpha,alpha);
}
void main(){
  vec3 dir=normalize(vLocal-smokeCamera);
  float segment=max(-dot(vLocal,dir),0.0);
  vec3 stepVec=dir*(segment*0.86);
  vec3 startPos=vLocal*0.86+drift+0.5*stepVec;
  float thickness=segment*6.0;
  vec4 sum=sampleSmoke(startPos,thickness);
  sum+=(1.0-sum.a)*sampleSmoke(startPos+stepVec,thickness);
  gl_FragColor=vec4(sum.rgb*uL,sum.a);
}`;
// Specks are only a few pixels wide. Evaluate their two highlights at
// vertices instead of running the full physical clearcoat shader per pixel.
// Batch the same 12 spheres into one indexed mesh. Separate centre offsets
// keep the original spread animation independent of each sphere's radius.
function tmSpeckGeometry(){
  if(TM_RICH_GEO.smokeSpecks)return TM_RICH_GEO.smokeSpecks;
  const ball=tmBall(true),n=ball.attributes.position.array;
  const positions=[],centres=[],normals=[],indices=[],rnd=tmRand(7);
  for(let i=0;i<12;i++){
    const u=rnd()*2-1,w=rnd()*6.283,q=Math.sqrt(1-u*u),d=.2+.5*rnd(),r=.014+.03*rnd();
    const x=q*Math.cos(w)*d,y=u*d,z=q*Math.sin(w)*d,offset=positions.length/3;
    for(let j=0;j<n.length;j+=3){
      positions.push(x+n[j]*r,y+n[j+1]*r,z+n[j+2]*r);
      normals.push(n[j],n[j+1],n[j+2]);
      centres.push(x,y,z);
    }
    for(const index of ball.index.array)indices.push(offset+index);
  }
  const geo=new ke();
  geo.setAttribute('position',new he(positions,3));
  geo.setAttribute('normal',new he(normals,3));
  geo.setAttribute('centre',new he(centres,3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=.22;
  return TM_RICH_GEO.smokeSpecks=geo;
}
function tmSmokeSpeck(){
  return new THREE.RawShaderMaterial({
    name:"MatterSmokeSpeck",
    uniforms:{uL:{value:1},spread:{value:1}},
    vertexShader:`attribute vec3 position,normal,centre;
      uniform mat4 projectionMatrix,modelViewMatrix;
      uniform mat3 normalMatrix;
      uniform float uL,spread;
      varying mediump vec3 light;
      void main(){
        vec3 n=normalize(normalMatrix*normal);
        float top=smoothstep(0.55,0.96,dot(n,vec3(-0.4,0.6,0.69)));
        float rim=1.0-abs(n.z);
        light=uL*(vec3(0.12,0.1,0.14)+top*vec3(1.0,0.95,0.86)+rim*rim*vec3(0.4,0.6,0.9));
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position+centre*(spread-1.0),1.0));
      }`,
    fragmentShader:`precision mediump float;
      varying mediump vec3 light;
      void main(){gl_FragColor=vec4(light,1.0);}`
  });
}
function tmSmokeMat(a,b,devicePrecision){
  const uniforms={colA:{value:a},colB:{value:b},uT:{value:0},uC:{value:0},uL:{value:1},smokeCamera:{value:new G}};
  const common={uniforms,blending:5,blendSrc:201,blendDst:205,blendEquation:100,depthWrite:false,side:0};
  if(devicePrecision){
    uniforms.smokeAtlas={value:tmGetSmokeAtlas()};
    uniforms.drift={value:new G};
    return new THREE.RawShaderMaterial({...common,name:"MatterSmokeAtlas",
      vertexShader:TM_SMOKE_ATLAS_VERTEX,fragmentShader:TM_SMOKE_ATLAS_GLSL});
  }
  const density=TM_NOISE+`
float tmD(vec3 p,out float hue){vec3 w=vec3(tmN(p*1.1+vec3(1.7,uT*.07,0.)),tmN(p*1.1+vec3(5.2,0.,uT*.05)),tmN(p*1.1+9.1));hue=w.x;vec3 q=p*2.0+w*2.6;
  float n=.55*tmN(q)+.28*tmN(q*2.03)+.17*tmN(q*4.1);return smoothstep(.47+uC,.68+uC,n)*(1.-smoothstep(.72,.98,length(p)));}`;
  const options={...common,name:"MatterSmoke",defines:{MATTER_SMOKE_STEPS:26},
  vertexShader:"varying vec3 vO;void main(){vO=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  // ShaderMaterial supplies a matched precision declaration for both stages.
  fragmentShader:"uniform vec3 colA;uniform vec3 colB;uniform float uT;uniform float uC;uniform float uL;uniform vec3 smokeCamera;varying vec3 vO;\n"+density+`
void main(){vec3 ro=vO,rd=normalize(vO-smokeCamera);float far=max(-2.*dot(ro,rd),0.),st=far/float(MATTER_SMOKE_STEPS),T=1.;vec3 acc=vec3(0.);vec3 L=normalize(vec3(-.4,.8,.45));
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 p=ro+rd*st*j;
  for(int i=0;i<MATTER_SMOKE_STEPS;i++){float h;float d=tmD(p,h);if(d>.01){
    float h2;float dl=tmD(p+L*.14,h2);float lit=.45+1.5*exp(-dl*3.2);
    vec3 c=mix(colA,colB,smoothstep(.4,.6,h))*lit;float a=1.-exp(-d*st*6.);acc+=T*a*c;T*=1.-a;if(T<.02)break;}p+=rd*st;}
  gl_FragColor=vec4(acc*uL,1.-T);}`,
  };
  return new Je(options);
}
function tmMarbleMat(a,b){const m=new oi({roughness:.1,clearcoat:1,clearcoatRoughness:.03});m.onBeforeCompile=r=>{r.uniforms.mA={value:a};r.uniforms.mB={value:b};
    r.vertexShader="varying vec3 vMb;\n"+r.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvMb=position;");
    r.fragmentShader="varying vec3 vMb;uniform vec3 mA;uniform vec3 mB;\n"+TM_NOISE+"\n"+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
vec3 mq=vMb*1.05;vec3 mw=vec3(tmN(mq*.9+1.7),tmN(mq*.9+5.2),tmN(mq*.9+9.1));float mn=.6*tmN(mq*1.1+mw*3.2)+.4*tmN(mq*2.1+mw*3.2);
vec3 mNavy=mA*.14,mPearl=vec3(.86,.83,.78),mPale=mix(mA,vec3(1.),.3),mc=mNavy;
mc=mix(mc,mA,smoothstep(.30,.34,mn));mc=mix(mc,mPale,smoothstep(.39,.41,mn));mc=mix(mc,mPearl,smoothstep(.435,.445,mn));mc=mix(mc,mA,smoothstep(.465,.475,mn));
mc=mix(mc,mNavy,smoothstep(.50,.51,mn));mc=mix(mc,mB,smoothstep(.53,.537,mn));mc=mix(mc,mPearl,smoothstep(.555,.562,mn));mc=mix(mc,mPale,smoothstep(.59,.60,mn));mc=mix(mc,mA,smoothstep(.635,.645,mn));mc=mix(mc,mPearl,smoothstep(.69,.71,mn));
diffuseColor.rgb=mc;`)};m.customProgramCacheKey=()=>"matter-marble-v1";m.userData.lit=a;return m}
/* an air bubble in gel: nothing but its bright edge and one small highlight, added on top of what is behind */
function tmBubbleMat(c,gain){return new Je({vertexShader:TM_GLOW_V,
  fragmentShader:"uniform vec3 col;uniform float gain;varying vec3 vN;varying vec3 vV;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=clamp(dot(n,v),0.,1.),rim=pow(1.-f,2.6);vec3 h=normalize(v+normalize(vec3(-.45,.8,.5)));float sp=pow(max(dot(n,h),0.),90.);gl_FragColor=vec4((col*rim*.85+vec3(sp)*1.5)*gain,1.);}",
  uniforms:{col:{value:c},gain:{value:gain}},blending:2,depthWrite:!1,side:0})}
/* "mix": grains of several kinds set in gel. The recipe (appearance.mix, every value 0..1) says how many, how big, how varied in size,
   how gathered toward the middle, how many cling to the wall, and the share of each kind: ball, pearl, crystal, bubble, plus thread.
   Pieces are placed by a short relaxation (they push each other apart inside radius R), cached per recipe. */
var TM_MIX_CACHE=new Map;
function tmMixRecipe(x){const c=(v,d)=>Number.isFinite(+v)&&v!==null&&v!==void 0?Math.min(1,Math.max(0,+v)):d;x=x||{};
  return{n:c(x.n,.45),size:c(x.size,.45),vary:c(x.vary,.5),gather:c(x.gather,.3),wall:c(x.wall,.1),ball:c(x.ball,1),pearl:c(x.pearl,.25),crystal:c(x.crystal,0),bubble:c(x.bubble,.2),thread:c(x.thread,0),lit:c(x.lit,.25),two:c(x.two,.3),soft:c(x.soft,0),hue:c(x.hue,0),tone:c(x.tone,0),gloss:c(x.gloss,.5),settle:c(x.settle,0),seed:Math.round(+x.seed||1)}}
function tmMixPile(X){const key=[X.n,X.size,X.vary,X.gather,X.wall,X.ball,X.pearl,X.crystal,X.bubble,X.settle,X.seed].map(v=>(+v).toFixed(3)).join("|");let hit=TM_MIX_CACHE.get(key);if(hit)return hit;
  const rnd=tmRand(101+X.seed*7919),R=.93,n=Math.round(4+X.n*X.n*150),tot=X.ball+X.pearl+X.crystal+X.bubble||1,P=[];
  for(let i=0;i<n;i++){let u=rnd()*tot,k=u<X.ball?0:u<X.ball+X.pearl?1:u<X.ball+X.pearl+X.crystal?2:3,v=rnd(),r=(.05+.27*X.size)*(1+X.vary*(1.9*v*v*v-.45));
    if(k===1)r*=.42;else if(k===3)r*=.3+.7*rnd()*rnd();const w=rnd()<(k===1?Math.min(1,X.wall*2.2+.1):k===3?X.wall*.8+.12:X.wall)?1:0,
    a=rnd()*2-1,b=rnd()*6.2831853,q=Math.sqrt(1-a*a),d=.85*Math.cbrt(rnd());P.push({k,r:Math.max(.018,r),w,x:q*Math.cos(b)*d,y:a*d,z:q*Math.sin(b)*d})}
  let vol=0;for(const p of P)vol+=p.r*p.r*p.r;const lim=.5*R*R*R;if(vol>lim){const f=Math.cbrt(lim/vol);for(const p of P)p.r=Math.max(.016,p.r*f)}
  for(let it=0;it<420;it++){for(let i=0;i<n;i++){const p=P[i];for(let j=i+1;j<n;j++){const o=P[j],dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z,rr=p.r+o.r;if(Math.abs(dx)>rr||Math.abs(dy)>rr||Math.abs(dz)>rr)continue;
        const d=Math.hypot(dx,dy,dz)+1e-9,ov=rr-d;if(ov>0){const m=ov*.3/d;p.x+=dx*m;p.y+=dy*m;p.z+=dz*m;o.x-=dx*m;o.y-=dy*m;o.z-=dz*m}}}
    for(const p of P){if(X.settle>0)p.y+=(p.k===1||p.k===3?.0022:-.0022)*X.settle;const L=Math.hypot(p.x,p.y,p.z)+1e-9,lim=R-p.r;if(p.w){const m=(lim-L)*.25/L;p.x+=p.x*m;p.y+=p.y*m;p.z+=p.z*m}
      else{const g=1-.02*X.gather*(p.k===3?.3:1);p.x*=g;p.y*=g;p.z*=g;const L2=L*g;if(L2>lim){const m=lim/L2;p.x*=m;p.y*=m;p.z*=m}}}}
  if(TM_MIX_CACHE.size>24)TM_MIX_CACHE.delete(TM_MIX_CACHE.keys().next().value);TM_MIX_CACHE.set(key,P);return P}
/* returns {tick(t,axes,pulse,inner)} after filling the group; A and B are the task's two colours */
function tmBuildRich(group,kind,A,B,recipe,devicePrecision){const add=(g,m,s,x,y,z)=>{const o=new ee(g,m);if(typeof s==="number")o.scale.setScalar(s);else o.scale.set(s[0],s[1],s[2]);o.position.set(x||0,y||0,z||0);group.add(o);return o},
  W=new Ct(1,1,1),K=new Ct(0,0,0),mix=(c,d,t)=>c.clone().lerp(d,t),pearl=new Ct(.86,.82,.76),ball=tmBall();let tick=null;
  if(kind==="beads"){const base=[[.32,{color:A,roughness:.3,clearcoat:.35,clearcoatRoughness:.06,sheen:.1,sheenColor:A}],[.08,{color:mix(A,W,.5),roughness:.38,clearcoat:.2,sheen:.4,sheenColor:mix(A,W,.5)}],[.1,{color:mix(A,K,.45),roughness:.22,clearcoat:.6,clearcoatRoughness:.05}],
      [.2,{color:B,roughness:.1,clearcoat:.9,clearcoatRoughness:.04}],[.1,{color:pearl,roughness:.32,clearcoat:.3,sheen:.6,sheenColor:pearl}],[.13,{color:mix(A,W,.3),roughness:.06,metalness:.85,clearcoat:1}],[.04,{color:new Ct(.9,.9,.92),metalness:1,roughness:.05}]],rnd=tmRand(11);
    for(const[x,y,z,r]of tmPile()){let u=rnd(),acc=0,par=null;for(const[w,q]of base){acc+=w;if(u<acc){par=q;break}}
      const depth=Math.hypot(x,y,z)/.9,shade=.5+.5*Math.min(1,Math.max(0,(depth-.2)/.55))*(.82+.18*Math.min(1,Math.max(0,y+.6)));   /* balls deep in the pile sit in each other's shade */
      if(!par){add(ball,new Tr({color:mix(A,W,.5).multiplyScalar(2.6)}),r,x,y,z);continue}
      const m=new oi({...par,color:par.color.clone().multiplyScalar(shade)});if(par.sheenColor)m.sheenColor=par.sheenColor.clone().multiplyScalar(shade);m.envMapIntensity=.18+.42*shade;add(ball,m,r,x,y,z)}}
  else if(kind==="glow"){const deep=mix(B,K,.45),orbs=[];for(const[r,x,y,z,h,c,e,g]of[[.40,-.10,.02,.05,new Ct(1,.93,.6),A,deep,1.7],[.22,.30,-.30,.38,new Ct(1,.85,.8),B,deep,1.6],[.12,.42,.34,-.10,new Ct(1,.95,.7),A,mix(A,K,.5),1.8],[.06,-.40,-.42,.25,new Ct(1,1,.9),A,B,2.2]]){
      orbs.push(add(ball,tmGlowMat(h,c,e,g,0),r,x,y,z));add(ball,tmGlowMat(h,c,e,.22,1.6),r*1.9,x,y,z)}
    const rnd=tmRand(5);for(let i=0;i<16;i++){const u=rnd()*2-1,w=rnd()*6.283,q=Math.sqrt(1-u*u),d=.4+.4*rnd();add(devicePrecision?tmBall(true):ball,new Tr({color:mix(A,W,.6).multiplyScalar(4)}),.007+.009*rnd(),q*Math.cos(w)*d,u*d,q*Math.sin(w)*d)}
    tick=(t,ax,pulse)=>{const k=.8+.3*ax.pull+.7*ax.urgency*pulse;orbs.forEach((o,i)=>{o.material.uniforms.gain.value=(i===3?2.2:1.7)*k})}}
  else if(kind==="knot"){const sm=(c,ro)=>new oi({color:c,roughness:ro,clearcoat:.5,clearcoatRoughness:.15,sheen:.5,sheenColor:c});
    add(tmStrand("s1",13,9,.50,0,.062),sm(A,.25),1);add(tmStrand("s2",9,13,.37,1.3,.052),sm(mix(A,W,.3),.38),1);add(tmStrand("s3",7,5,.62,2.1,.034),sm(B,.14),1)}
  else if(kind==="smoke"){const m=tmSmokeMat(A,B,devicePrecision),smoke=add(ball,m,.92);
    smoke.onBeforeRender=(_renderer,_scene,camera)=>{
      const eye=m.uniforms.smokeCamera.value.setFromMatrixPosition(camera.matrixWorld);
      if(devicePrecision){
        const t=m.uniforms.uT.value;
        m.uniforms.drift.value.set(.12*Math.sin(.31*t),.12*Math.sin(.23*t),.12*Math.cos(.27*t));
      }
      smoke.worldToLocal(eye);
      m.uniformsNeedUpdate=true;
    };
    if(devicePrecision)add(tmSpeckGeometry(),tmSmokeSpeck(),1);
    else {const rnd=tmRand(7);for(let i=0;i<12;i++){const u=rnd()*2-1,w=rnd()*6.283,q=Math.sqrt(1-u*u),d=.2+.5*rnd();add(ball,new oi({name:"MatterSmokeSpeck",color:W,roughness:.02,metalness:.9,clearcoat:1}),.014+.03*rnd(),q*Math.cos(w)*d,u*d,q*Math.sin(w)*d)}}
    tick=(t,ax,pulse,iv)=>{m.uniforms.uT.value=t;m.uniforms.uC.value=iv?(.5-Math.min(1,Math.max(0,+iv.cohesion||0)))*.13:0}}
  else if(kind==="marble")add(ball,tmMarbleMat(A,B),.9);
  else if(kind==="frost")for(const[r,x,y,z,c]of[[.62,-.16,-.14,-.15,A],[.46,.30,.22,.25,B],[.32,-.30,.42,.44,new Ct(.24,.36,1)],[.22,.44,-.44,.2,A]])add(ball,tmGlowMat(mix(c,W,.35),c,c,1.5,2.2),r,x,y,z);
  else if(kind==="crystal"){const rnd=tmRand(9),gm=c=>new oi({color:c,roughness:.04,metalness:.82,clearcoat:1,clearcoatRoughness:.02,iridescence:1,iridescenceIOR:1.5,flatShading:!0}),sh=tmShard();
    for(let i=0;i<22;i++){const u=rnd()*2-1,w=rnd()*6.283,q=Math.sqrt(1-u*u),d=new G(q*Math.cos(w),u,q*Math.sin(w)),L=i?.34+.34*rnd():.66,o=add(sh,gm(i%3===0?mix(B,W,.3):i%3===1?mix(A,W,.4):new Ct(.92,.94,1)),[.13+.1*rnd(),L,.13+.1*rnd()],d.x*L*.45,d.y*L*.45,d.z*L*.45);o.quaternion.setFromUnitVectors(new G(0,1,0),d)}
    add(ball,tmGlowMat(W,B,mix(B,K,.3),3,0),.15)}
  else if(kind==="mix"){const X=tmMixRecipe(recipe),rnd=tmRand(31+X.seed*104729),sh=tmShard(),up=new G(0,1,0);
    /* balls take the bead pile's materials (full-strength colour, a lighter and a darker one, a glossy second colour, a little metal) and sit in each other's shade toward the middle;
       that contrast is what makes the pile read. "lit" balls keep their own light (userData.e0). */
    const Al=mix(A,W,.45),Ad=mix(A,K,.45),cl=v=>Math.min(1,Math.max(0,v)),r2=tmRand(977+X.seed*31337),
      /* colour: "hue" lets each grain drift around its base colour (up to about a sixth of the wheel either way), "tone" spreads lightness */
      tint=c=>{const a=r2(),b=r2();return X.hue>0||X.tone>0?c.clone().offsetHSL((a-.5)*.34*X.hue,0,(b-.66)*.4*X.tone):c},
      /* finish: "gloss" below .5 goes matte and velvety, above .5 wet and glassy; .5 is the bead pile as it was */
      fin=par=>{const g=X.gloss;if(g===.5)return par;const q={...par};if(g<.5){const t=1-g*2;q.roughness=(par.roughness||0)+(.78-(par.roughness||0))*t;q.clearcoat=(par.clearcoat||0)*(1-t);q.sheen=(par.sheen||0)+(.9-(par.sheen||0))*t;q.sheenColor=par.sheenColor||par.color;q.metalness=(par.metalness||0)*(1-t)}
        else{const t=g*2-1;q.roughness=(par.roughness||0)*(1-.85*t);q.clearcoat=(par.clearcoat||0)+(1-(par.clearcoat||0))*t;q.clearcoatRoughness=.03}return q},
      /* shape: "soft" squashes balls like soft bodies pressed together; the short side faces outward, so wall pieces lie flat against the wall */
      squash=(o,p)=>{const a=r2(),b=r2(),c=r2();if(!(X.soft>0))return;const k=X.soft*(.35+.65*a),L=Math.hypot(p.x,p.y,p.z);o.scale.set(p.r*(1+.22*k),p.r*(1-.48*k),p.r*(1+.22*k*(.4+1.2*b)));
        const d=L>.05?new G(p.x/L,p.y/L,p.z/L):new G(0,1,0);d.x+=(c-.5)*.5;d.z+=(a-.5)*.5;o.quaternion.setFromUnitVectors(up,d.normalize())};
    for(const p of tmMixPile(X)){const u=rnd(),second=rnd()<X.two,c0=second?B:A,depth=Math.hypot(p.x,p.y,p.z)/.93,shade=.5+.5*cl((depth-.2)/.55)*(.82+.18*cl(p.y+.6));
      if(p.k===0){const par=second?{color:B,roughness:.1,clearcoat:.9,clearcoatRoughness:.04}:u<.58?{color:A,roughness:.24,clearcoat:.55,clearcoatRoughness:.05,sheen:.1,sheenColor:A}:u<.72?{color:Al,roughness:.38,clearcoat:.2,sheen:.4,sheenColor:Al}:u<.93?{color:Ad,roughness:.22,clearcoat:.6,clearcoatRoughness:.05}:{color:mix(A,W,.3),roughness:.06,metalness:.85,clearcoat:1},
        glow=rnd()<X.lit,fp=fin(par),tc=tint(par.color),m=new oi({...fp,color:tc.clone().multiplyScalar(glow?1:shade)});if(fp.sheenColor)m.sheenColor=(par.sheenColor?tint(fp.sheenColor):tc).clone().multiplyScalar(shade);m.envMapIntensity=.18+.42*shade;if(glow)m.userData.e0=.5,m.userData.lit=tc.clone();squash(add(ball,m,p.r,p.x,p.y,p.z),p)}
      else if(p.k===1){const pc=mix(pearl,c0,.1+.15*rnd()).multiplyScalar(.6+.4*shade),m=new oi({color:pc,roughness:.32,clearcoat:.3,sheen:.6,sheenColor:pc});m.envMapIntensity=.3+.4*shade;add(ball,m,p.r,p.x,p.y,p.z)}
      else if(p.k===2){const a=rnd()*2-1,b=rnd()*6.2831853,q=Math.sqrt(1-a*a),cc=tint(u<.15?mix(c0,W,.6):u<.6?c0.clone():mix(c0,K,.25)),m=new oi({color:cc,roughness:.14,metalness:.9,clearcoat:1,clearcoatRoughness:.03,iridescence:.6,iridescenceIOR:1.5,flatShading:!0}),
        o=add(sh,m,[p.r*.8,p.r*1.5,p.r*.8],p.x,p.y,p.z);m.envMapIntensity=.9;m.userData.lit=cc.clone();o.quaternion.setFromUnitVectors(up,new G(q*Math.cos(b),a,q*Math.sin(b)))}
      else add(ball,tmBubbleMat(mix(c0,W,.75),1.1),p.r,p.x,p.y,p.z)}
    if(X.thread>.02){const sm=(c,ro)=>new oi({color:c,roughness:ro,clearcoat:.5,clearcoatRoughness:.15,sheen:.5,sheenColor:c});
      add(tmStrand("m1",11,7,.56,.4,.022),sm(mix(A,W,.25),.3),1);if(X.thread>.4)add(tmStrand("m2",7,11,.42,1.7,.02),sm(B,.2),1);if(X.thread>.75)add(tmStrand("m3",5,8,.7,2.6,.016),sm(mix(B,W,.4),.3),1)}}
  return{tick}}
var TM_CORES=["none","glow","beads","knot","smoke","marble","frost","crystal","mix"],TM_BEADS=[[.2,.14,.06,"#ffd36b"],[-.21,.17,-.07,"#7fd6c9"],[.04,-.2,.19,"#f38db6"],[-.13,-.16,-.19,"#8ea8ff"],[.19,-.06,-.21,"#fff3e8"],[-.04,.3,.13,"#c59cff"],[.02,.02,-.02,"#ffb07a"]];
var rl=class{constructor(t,e={}){this.canvas=t,this.options=e,this.axes={...Fa},this.appearance={material:"pearl",pattern:"gradient",background:"dark",palette:"material",core:"none",cut:!1,...$n},this.geometryKey="",this.lost=!1,this.time=0,this.motion=0,this.bottom=-1.05,this.footprint=2.1,this.ground=-1.25,
this.renderer=window.TMCreateWebGLRenderer(THREE,{canvas:t,antialias:e.antialias!==false,alpha:!!e.alphaCanvas,preserveDrawingBuffer:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(1),this.renderer.outputColorSpace=Re,this.renderer.toneMapping=As,this.renderer.toneMappingExposure=1,this.renderer.localClippingEnabled=!0;
this.direct=!!e.lightweight||(!e.deviceProfile&&tmUseDirectRendering(this.renderer.getContext()));
if(e.deviceProfile){
  this.renderer.tmDevice=true;
  const gl=this.renderer.getContext(),info=gl.getExtension("WEBGL_debug_renderer_info");
  this.vc4=/\bVC4\b/i.test(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL||gl.RENDERER));
  // Single-colour targets use COLOR_ATTACHMENT0 by default in WebGL 1.
  this.renderer.capabilities.drawBuffers=false;
  this.renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    if(this.shaderFailure)return;
    const vertexSource=gl.getShaderSource(vertex),fragmentSource=gl.getShaderSource(fragment);
    const identify=source=>source?.match(/^#define SHADER_NAME[ \t]+([^\r\n]+)/m)?.[1];
    const failure={
      shader:identify(fragmentSource)||identify(vertexSource)||'(unknown)',
      vertexCompiled:gl.getShaderParameter(vertex,gl.COMPILE_STATUS),
      fragmentCompiled:gl.getShaderParameter(fragment,gl.COMPILE_STATUS),
      program:gl.getProgramInfoLog(program)||'(empty)',
      vertex:gl.getShaderInfoLog(vertex)||'(empty)',
      fragment:gl.getShaderInfoLog(fragment)||'(empty)',
      contextLost:gl.isContextLost(),
    };
    failure.glError=gl.getError();
    const info=gl.getExtension("WEBGL_debug_renderer_info");
    failure.gpu=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
    this.shaderFailure=failure;
    console.error('Task Matter WebGL 1 shader failed',failure);
  };
}
this.scene=new kn,this.backgrounds={dark:e.deviceProfile?new Ct(0):gh(!1),light:e.deviceProfile?new Ct(0xffffff):gh(!0),white:new Ct(8,8,8)},this.scene.background=this.backgrounds.dark,this.camera=new Ce(39,1,.1,30),this.camera.position.set(0,0,4.6),
this.floater=new Sn,this.scene.add(this.floater),this.group=new Sn,this.floater.add(this.group),
this.clipPlane=new en(new G(0,0,-1),50),
this.shared={pattern:{value:1},colA:{value:new Ct},colB:{value:new Ct},colC:{value:new Ct},time:{value:0},pull:{value:.5},weight:{value:.3},tension:{value:.1},contrast:{value:.8},moodTint:{value:1},clear:{value:0},dispersion:{value:0},gel:{value:0},soak:{value:0},morph:{value:0},disp:{value:new G},dispB:{value:new G}},
this.prepareSmokeProgram();
this.regenerateEnvironment(),this.scene.environmentIntensity=.95;
let n=new ci("#fff5ef",1.8);n.position.set(3,4,5),this.scene.add(n);let s=new ci("#9fdfff",.8);s.position.set(-4,1,3),this.scene.add(s);
this.rim=new ci("#f6c1ed",1.4);this.rim.position.set(1,3,-4),this.scene.add(this.rim),this.rimCalm=new Ct("#f6c1ed"),this.rimHot=new Ct("#ff6a2b"),this.scene.add(new Es("#c4d3ee",.2));
this.mesh=new ee(new ke,new Tr),this.group.add(this.mesh),this.shells=[],this.coreGroup=new Sn,this.group.add(this.coreGroup);
this.fur=new Ua,this.fur.uniforms.uPull=this.shared.pull,this.fur.uniforms.uWeight=this.shared.weight,this.fur.uniforms.uContrast=this.shared.contrast,this.fur.uniforms.uMoodTint=this.shared.moodTint,this.fur.material.clippingPlanes=[this.clipPlane],this.group.add(this.fur.mesh),this.furBase=this.fur.uniforms.furLength.value;
this.buildSurface();
this.shadowMaterial=new Je({vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vUv;uniform float uOpacity;uniform vec3 uColor;uniform float uSoft;uniform float uGlow;uniform vec3 uGlowColor;void main(){float d=length(vUv-.5)*2.;float core=pow(1.-smoothstep(mix(.4,.05,uSoft),1.,d),1.4)*uOpacity;float pool=(1.-smoothstep(.15,1.,d))*uGlow;gl_FragColor=vec4(mix(uGlowColor,uColor,core/(core+pool+1e-4)),max(core,pool));}",uniforms:{uOpacity:{value:.5},uColor:{value:new Ct(0,0,0)},uSoft:{value:0},uGlow:{value:0},uGlowColor:{value:new Ct(.55,.48,.78)}},transparent:!0,depthWrite:!1,toneMapped:!1}),
this.shadow=new ee(new ri(1,1),this.shadowMaterial),this.shadow.rotation.x=-Math.PI/2,this.shadow.renderOrder=-1,this.scene.add(this.shadow),
this.targets={};for(let k of["source","mask","colorX","colorY","maskX","maskY","bigX","bigY"])this.targets[k]=new Ne(1,1,{type:TMByteType,depthBuffer:k==="source"||k==="mask",stencilBuffer:!!e.deviceProfile&&(k==="source"||k==="mask")});this.sourceTarget=this.targets.source,this.passScene=new kn,this.passCamera=new li(-1,1,1,-1,0,1),this.maskMaterial=new Tr({color:16777215,side:Fe}),this.maskMaterial.clippingPlanes=[this.clipPlane],this.blurMaterial=new Je({vertexShader:pg,fragmentShader:TM_BLUR_FRAG,uniforms:{inputMap:{value:null},direction:{value:new Ot}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.finalMaterial=new Je({vertexShader:pg,fragmentShader:TM_FINAL_FRAG,uniforms:{sourceMap:{value:this.targets.source.texture},softMap:{value:this.targets.colorY.texture},maskMap:{value:this.targets.mask.texture},haloMap:{value:this.targets.maskY.texture},amount:{value:0},lightBackground:{value:0},tintA:{value:new Ct(.21,.65,1)},tintB:{value:new Ct(1,.22,.54)}},depthTest:!1,depthWrite:!1}),this.quad=new ee(new ri(2,2),this.finalMaterial),this.passScene.add(this.quad),this.lookMat=new Je({vertexShader:pg,fragmentShader:TM_LOOK_FRAG,uniforms:{srcMap:{value:null},midMap:{value:null},bigMap:{value:null},uMode:{value:0},uP:{value:[0,0,0,0]},uQ:{value:[0,0,0,0]},uPaper:{value:new Ct},uNight:{value:0},cA:{value:new Ct},cB:{value:new Ct},cC:{value:new Ct},uV:{value:[0,0,0,0]},uCoh:{value:0},uT:{value:0},uBeat:{value:0},uRes:{value:new Ot},uDisc:{value:new G(.5,.5,.3)},uAspect:{value:1},uMix:{value:0},uR:{value:[0,0,0,0]},uS:{value:[0,0,0,0]},uKind:{value:0},uG:{value:new Array(72).fill(0)},uH:{value:new Array(24).fill(0)},uJ:{value:[0,-1,0,0]}},depthTest:!1,depthWrite:!1}),
this.finalMaterial.name="MatterComposite";
// r160 clears the refraction buffer to white if the renderer clear alpha
// is below 1. Only the last fullscreen quad should emit transparent pixels.
if(e.alphaCanvas)this.renderer.setClearAlpha(1);
if(this.vc4&&e.alphaCanvas){
  // The intro is on black. Only soften the high-contrast silhouette,
  // leaving highlights and smoke in the interior at native resolution.
  this.finalMaterial.uniforms.edgeStep={value:0};
  this.finalMaterial.fragmentShader="uniform float edgeStep;\n"+this.finalMaterial.fragmentShader.replace(
    "vec3 result=source;",`vec3 result=source;
    if(edgeStep>0.){
      vec2 d=vec2(edgeStep,0.);
      vec3 l=texture2D(sourceMap,vUv-d).rgb, r=texture2D(sourceMap,vUv+d).rgb;
      vec3 t=texture2D(sourceMap,vUv+d.yx).rgb, b=texture2D(sourceMap,vUv-d.yx).rgb;
      vec3 lo=min(source,min(min(l,r),min(t,b)));
      vec3 hi=max(source,max(max(l,r),max(t,b)));
      if(max(lo.r,max(lo.g,lo.b))<.002 && max(hi.r,max(hi.g,hi.b))>.03){
        vec3 avg=(l+r+t+b)*.25;
        result=mix(source,avg,0.24);
      }
    }`);
  // Emit premultiplied colour so the compositor can use normal alpha blending.
  this.finalMaterial.fragmentShader=this.finalMaterial.fragmentShader.replace("#include <colorspace_fragment>",
    `#include <colorspace_fragment>
    if(lightBackground<.5)gl_FragColor.a=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));`);

}
this.onLost=a=>{a.preventDefault(),this.lost=!0,this.environmentTarget?.dispose(),this.environmentTarget=null,e.onError?.(new Error("WebGL context lost"))},this.onRestored=()=>{try{this.shaderFailure=null;this.preparedScene=false;this.prepareSmokeProgram();this.regenerateEnvironment(),this.lost=!1,this.geometryKey="",e.onRestored?.()}catch(a){this.lost=!0,e.onError?.(a)}},t.addEventListener("webglcontextlost",this.onLost),t.addEventListener("webglcontextrestored",this.onRestored)}
// r160 caches RawShaderMaterial programs by shader source. Keep an owner
// for the lifetime of this context, including while the active task has no smoke.
prepareSmokeProgram(){
  if(!this.options.deviceProfile||this.direct)return;
  this.smokeOwner?.material.dispose();
  const engine=this.renderer;
  const material=tmSmokeMat(new Ct(),new Ct(),engine.capabilities.precision);
  this.smokeOwner=new ee(tmBall(),material);
  engine.compile(this.smokeOwner,this.camera,this.scene);
  const program=engine.properties.get(material).currentProgram;
  // r160 normally defers link validation until the first draw.
  program.getUniforms();
  this.smokeProgram=program.program;
}
regenerateEnvironment(){this.environmentTarget?.dispose();
  this.environmentTarget=this.direct?null:window.TMRoomEnvironment(THREE,this.renderer,Da);
  this.scene.environment=this.environmentTarget?.texture||null;
}
makeMaterial(Mat,params,shell,k,under){let m=new Mat({name:"MatterSurface",color:16777215,side:Fe,...params}),sh=this.shared;m.clippingPlanes=[this.clipPlane];const vc4=!!this.vc4,pattern=TM_PATTERNS[this.appearance.pattern]??1;
const intro=vc4&&!!this.appearance.introSphere;
m.onBeforeCompile=r=>tmPatch(r,sh,shell,k,under,vc4,pattern,intro);
m.customProgramCacheKey=()=>(shell?"matter-v6-shell":"matter-v6")+(vc4?"-vc4-"+pattern+(intro?"-intro":""):"");
return m}
palette(){let def=sl[this.appearance.material]||sl.pearl,hx=this.appearance.color;if(/^#[0-9a-f]{6}$/i.test(hx||"")){let h2=this.appearance.color2;if(/^#[0-9a-f]{6}$/i.test(h2||""))return[new Ct(hx),new Ct(h2),new Ct(hx).lerp(new Ct(h2),.5).offsetHSL(0,.05,0)];return[new Ct(hx),new Ct(hx).offsetHSL(.012,.02,.07),new Ct(hx).offsetHSL(-.012,0,-.08)]}return this.appearance.palette==="mood"?tmMoodPalette(this.axes):TM_PALETTES[this.appearance.palette]||def.palette}
applyPalette(){let p=this.palette(),fu=this.fur.uniforms,fp=this.appearance.palette==="mood"?p:TM_PALETTES[this.appearance.palette]||zs;let cu=/^#[0-9a-f]{6}$/i.test(this.appearance.color||"");if(cu)fp=p;this.shared.moodTint.value=this.appearance.palette==="mood"||cu?0:1;this.shared.colA.value.set(p[0]),this.shared.colB.value.set(p[1]),this.shared.colC.value.set(p[2]),fu.furColorA.value.set(fp[0]),fu.furColorB.value.set(fp[1]),fu.furColorC.value.set(fp[2]);let m=this.mesh&&this.mesh.material;m&&m.transmission>0&&!(sl[this.appearance.material]||{}).transmission&&m.attenuationColor.copy(this.shared.colA.value).lerp(new Ct(1,1,1),.45)}
applySee(){/* "비침 정도": how much light passes through the shell, so the core shows. Material default when unset. */
this.shared.morph.value=this.appearance.morph?1:0;
/* appearance.disp = {amp, size, ridge, detail, flow, seed}, each 0..1: how deep the sphere is pushed, how big the lumps are (0 fine, 1 a few big ones), smooth lumps or creased ridges,
   how much fine relief rides on top, how fast it drifts. Fine relief is kept shallower so it never turns to spikes. Unset, the shell is untouched. */
{const D=this.appearance.disp,c=(v,f)=>pi.clamp(Number.isFinite(+v)&&v!==null?+v:f,0,1);if(D&&c(D.amp,0)>0){const fq=6*Math.pow(.13,c(D.size,.7)),am=.34*c(D.amp,0)*(1-.55*(fq-.78)/5.22);
this.shared.disp.value.set(am,fq,c(D.ridge,0));this.shared.dispB.value.set(c(D.detail,0),c(D.flow,.3)*2,(Math.round(+D.seed||1)%97)/9.7);this.dispIn=am*(1+.5*c(D.detail,0))}else{this.shared.disp.value.set(0,1,0);this.shared.dispB.value.set(0,0,0);this.dispIn=0}}
let m=this.mesh.material,d=sl[this.appearance.material]||sl.pearl,tr=typeof this.appearance.see==="number"?this.appearance.see:this.rich&&d.transmission?1:d.transmission||0;if(this.direct){
  m.uniforms.glass.value=tr;
  m.uniforms.innerTint.value=this.options.lightweight&&this.appearance.core!=="none"?tr:0;
  m.uniforms.rough.value=this.appearance.rough??d.roughness??.4;
  m.transparent=tr>0&&!this.options.lightweight;
  m.depthWrite=!m.transparent;
  return;
}
if(!m||!m.isMeshPhysicalMaterial)return;
// In r160 a double-sided transmission pass can sample its active framebuffer on WebGL 1.
m.transmission=tr;m.side=tr>0?THREE.FrontSide:Fe;this.shared.dispersion.value=d.dispersion||0;m.metalness=(d.metalness||0)*(1-tr);m.roughness=(d.roughness??.5)*(d.transmission?1:1-.65*tr);if(tr>0){m.thickness=d.thickness??.9;m.ior=d.ior??1.42;if(!d.transmission){m.attenuationColor.copy(this.shared.colA.value).lerp(new Ct(1,1,1),.45);m.attenuationDistance=2.4+3*(1-tr)}}
/* a rich inside wants a thin clear shell: one reflection layer and a calmer room, so the contents are what you see */
let rc=this.rich&&tr>0,cc=rc?0:(d.clearcoat||0);if((m.clearcoat>0)!==(cc>0))m.needsUpdate=!0;m.clearcoat=cc;m.envMapIntensity=rc?.34:(d.envMapIntensity??1);if(rc){m.roughness=Math.min(m.roughness,.05);m.thickness=Math.min(m.thickness,.28);
/* appearance.gel (0..1) turns the clear shell into tinted gel: more of the body colour, a softer surface. appearance.film (0..1) adds a soap-film sheen. Unset, the shell is as before. */
let gel=pi.clamp(+this.appearance.gel||0,0,1),film=pi.clamp(+this.appearance.film||0,0,1);this.shared.clear.value=.8;this.shared.gel.value=gel;{const sk=pi.clamp(+this.appearance.soak||0,0,1);this.shared.soak.value=sk;if(sk>0)m.envMapIntensity=.34*(1-.7*sk)}if(gel>0)m.thickness+=.18*gel;
/* loose grains read badly through a strong lens (a round shell smears them sideways), so the mix inside is seen through a weaker one */
if(this.appearance.core==="mix")m.ior=1.16;
if(film>0||m.iridescence>0){if((m.iridescence>0)!==(film>0))m.needsUpdate=!0;m.iridescence=film;m.iridescenceIOR=1.32;m.iridescenceThicknessRange=[140,520]}}
/* "표면 거칠기": one roughness for the shell; the clear coat follows so a rough setting really loses its gloss. */
let rg=this.appearance.rough;if(typeof rg==="number"){m.roughness=pi.clamp(rg*(1-.5*tr),.02,1);if(m.clearcoat>0)m.clearcoatRoughness=pi.clamp(.04+rg*.9,0,1);m.sheenRoughness!==void 0&&(m.sheenRoughness=pi.clamp(.2+rg*.8,0,1))}else{m.clearcoatRoughness=d.clearcoatRoughness??m.clearcoatRoughness}
}
buildSurface(){let def=sl[this.appearance.material]||sl.pearl,{palette:p,shell:f,under:u,strands:st,dispersion,iridescenceThicknessMinimum:minFilm,iridescenceThicknessMaximum:maxFilm,...params}=def,old=[this.mesh.material,...this.shells.map(s=>s.material)];
for(let s of this.shells)this.group.remove(s);this.shells=[];
if(minFilm!=null&&maxFilm!=null)params.iridescenceThicknessRange=[minFilm,maxFilm];
this.mesh.material=this.direct?tmDirectSurface(this.shared):this.makeMaterial(oi,params,f,0,u??1);
if(f&&!this.direct)for(let k=1;k<=f.shells;k++){let m=new ee(this.mesh.geometry,this.makeMaterial(ai,{roughness:params.roughness,metalness:0},f,k/f.shells,1));m.renderOrder=k,this.shells.push(m),this.group.add(m)}
for(let m of old)m&&m.dispose()}
buildCore(){for(let c of[...this.coreGroup.children])this.coreGroup.remove(c),c.material.dispose();this.glow=null;this.rich=null;this.richGlow=null;this.richLit=null;this.litG=0;this.spreadK=1;this.spreadKey="1";let kind=this.appearance.core;
if(this.options.lightweight){this.fitCore();return}
if(kind!=="none"&&(this.appearance.coreRich||TM_CORES.indexOf(kind)>3)){let p=this.palette();const precision=this.options.deviceProfile?this.renderer.capabilities.precision:null;this.rich=tmBuildRich(this.coreGroup,kind,new Ct(p[0]),new Ct(p[1]),this.appearance.mix,precision);for(let c of this.coreGroup.children)c.userData.p0=c.position.clone();
/* the inner light (끌림), dark until appearance.inner asks for it: the pieces themselves can give off their colour, and behind solid piles sits a soft
   coloured light (drawn on the far side of a ball, so the pieces stand in front of it) */
this.richLit=[];for(let c of this.coreGroup.children){let m=c.material;if(m.isMeshStandardMaterial){m.emissive.copy(m.userData.lit||m.color);m.emissiveIntensity=m.userData.e0||0;this.richLit.push(m)}else if(m.uniforms&&(m.uniforms.uL||(m.uniforms.gain&&kind!=="glow")))this.richLit.push(m),m.userData.g0=m.uniforms.gain?m.uniforms.gain.value:1}
if(kind!=="smoke"&&kind!=="frost"&&kind!=="glow"){let A=new Ct(p[0]),B=new Ct(p[1]),gl=new ee(tmBall(),tmGlowMat(A.clone().lerp(new Ct(1,1,1),.35),A.clone().lerp(B,.5),new Ct(0,0,0),0,1.5));gl.material.side=1;gl.material.uniforms.face.value=-1;gl.visible=!1;this.coreGroup.add(gl);this.richGlow=gl}
this.shared.clear.value=.8;this.fitCore();return}
this.shared.clear.value=0;this.shared.gel.value=0;this.shared.soak.value=0;
if(kind==="glow"){let m=new ee(tmCoreGeometry("sphere"),new ai({color:"#fff2dc",emissive:"#ffb15a",emissiveIntensity:2.2,roughness:.4}));m.scale.setScalar(.3),this.coreGroup.add(m),this.glow=m}
else if(kind==="beads")for(let[x,y,z,c]of TM_BEADS){let m=new ee(tmCoreGeometry("sphere"),new oi({color:c,roughness:.16,clearcoat:1,clearcoatRoughness:.08}));m.scale.setScalar(.115),m.position.set(x,y,z),this.coreGroup.add(m)}
else if(kind==="knot"){let m=new ee(tmCoreGeometry("knot"),new oi({color:"#ef6f86",roughness:.38,clearcoat:.6,clearcoatRoughness:.2}));m.scale.setScalar(.4),m.rotation.set(.5,.3,0),this.coreGroup.add(m)}
for(let c of this.coreGroup.children)c.userData.q0=[c.position.clone(),c.scale.x];this.fitCore()}
setAppearance(t){let a={...this.appearance,...t},e=sl[a.material]?a.material:"pearl",n=TM_PATTERNS[a.pattern]!==void 0?a.pattern:"gradient",s=/^#[0-9a-f]{6}$/i.test(a.background||"")?(this.backgrounds[a.background]||(this.backgrounds[a.background]=tmUnTone(a.background,this.renderer.toneMappingExposure)),a.background)/* a flat ground in the page's own colour: the blob is drawn straight onto a light page, nothing cut out afterwards */:this.backgrounds[a.background]?a.background:"dark",c=TM_CORES.includes(a.core)?a.core:"none",ask=Object.prototype.hasOwnProperty.call(t||{},"coreRich")?t.coreRich:this.appearance.coreRichAsk,rich=ask==null?typeof window!=="undefined"&&!!window.TM_RICH_CORES||this.lookName(a)!=="lab":!!ask,pal=TM_PALETTES[a.palette]||a.palette==="mood"?a.palette:"material",old=this.appearance;
this.appearance={...a,material:e,pattern:n,background:s,core:c,palette:pal,cut:!!a.cut,furLength:mh(a.furLength,$n.furLength),furDensity:mh(a.furDensity,$n.furDensity),contrast:mh(a.contrast,.8),blur:mh(a.blur,0),color:typeof a.color==="string"?a.color:"",color2:typeof a.color2==="string"?a.color2:"",see:typeof a.see==="number"?pi.clamp(a.see,0,1):null,rough:typeof a.rough==="number"?pi.clamp(a.rough,0,1):null,shadow:a.shadow!==!1,coreRich:rich,coreRichAsk:ask==null?null:!!ask};this.shadow&&(this.shadow.visible=this.appearance.shadow);this.renderer.toneMappingExposure=this.appearance.background==="white"?.8:1;this.shared.contrast.value=this.appearance.contrast;
if(e!==old.material||(this.vc4&&(!!a.introSphere!==!!old.introSphere||n!==old.pattern))||!this.surfaceBuilt)this.buildSurface(),this.surfaceBuilt=!0;let ck=c+"|"+rich+"|"+this.appearance.color+"|"+this.appearance.color2+"|"+this.appearance.palette+"|"+e+(c==="mix"?"|"+JSON.stringify(tmMixRecipe(this.appearance.mix)):"");if(ck!==this.coreKey||!this.coreBuilt)this.buildCore(),this.coreBuilt=!0,this.coreKey=ck;
this.applySee(),this.fur.setAppearance(this.appearance),this.fur.uniforms.furPattern.value=TM_PATTERNS[n],this.furBase=this.fur.uniforms.furLength.value,this.applyPalette();
this.shared.pattern.value=TM_PATTERNS[n],this.clipPlane.constant=this.appearance.cut?0:50,this.scene.background=this.backgrounds[s]}
/* room inside the shell for a rich core: the largest ball that stays inside the surface. Looked for along the shape's three axes, and a lower
   spot wins a near tie, so in a peanut or a cone the inside rests in the wide bottom part instead of being squeezed into the middle. */
fitCore(){let g=this.coreGroup;
if(this.options.deviceProfile&&this.appearance.introSphere&&this.appearance.morph&&this.rich){
  const s=1.045*1.05*.5;
  g.scale.setScalar(s);g.position.set(0,0,0);
  this.coreFit={s,x:0,y:0,z:0};return;
}
if(!g.children.length){g.scale.setScalar(1);g.position.set(0,0,0);g.rotation.set(0,0,0);this.coreFit=null;return}
let geo=this.mesh.geometry,P=geo&&geo.attributes.position;if(!P||!P.count)return;geo.boundingBox||geo.computeBoundingBox();let b=geo.boundingBox,c=[(b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2],e=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],A=P.array,NA=geo.attributes.normal&&geo.attributes.normal.array,st=Math.max(1,Math.floor(P.count/900))*3,
/* room at a point = distance to the nearest surface point; NEGATIVE when the point is outside the shell (that surface point's outward normal looks at it). A ring's hole,
   the gap between a knot's strands or the hollow of an arch has plenty of "room" but is not inside the jelly, and an inside must never be put there. */
room=(x,y,z)=>{let m=1e18,j=0;for(let i=0;i+2<A.length;i+=st){let dx=A[i]-x,dy=A[i+1]-y,dz=A[i+2]-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d,j=i}m=Math.sqrt(m);return NA&&m>1e-6&&(x-A[j])*NA[j]+(y-A[j+1])*NA[j+1]+(z-A[j+2])*NA[j+2]>0?-m:m},best=[c[0],c[1],c[2]],br=room(c[0],c[1],c[2]);
for(let ax=0;ax<3;ax++)for(let k=-3;k<=3;k++){if(!k)continue;let q=[c[0],c[1],c[2]];q[ax]+=k*.11*e[ax];let r=room(q[0],q[1],q[2]);if(br<=0?r>br:r>br*1.04||(r>br*.97&&q[1]<best[1]-1e-4)){br=r;best=q}}
/* the deepest places, found from the surface inward: from points spread over the surface, walk in against the normal until the room stops growing. These follow a tube's
   middle line, a ring's core, each lobe of a cluster. One of them takes over when the middle of the shape is outside the jelly or much shallower. */
let M=[];if(NA){let vs=Math.max(1,Math.floor(P.count/160))*3,h=.04*Math.max(e[0],e[1],e[2]);for(let i=0;i+2<A.length;i+=vs){let pr=0,pq=null;for(let k=1;k<=13;k++){let x=A[i]-NA[i]*h*k,y=A[i+1]-NA[i+1]*h*k,z=A[i+2]-NA[i+2]*h*k,r=room(x,y,z);if(r>pr)pr=r,pq=[x,y,z,r];else if(r<pr*.9)break}pq&&M.push(pq)}
let mq=null;for(let m of M)if(!mq||m[3]>mq[3]*1.04||(m[3]>mq[3]*.97&&m[1]<mq[1]-1e-4))mq=m;if(mq&&(br<=0||mq[3]>br*1.25)){best=[mq[0],mq[1],mq[2]];br=mq[3]}}
br=Math.max(br,.02);
if(!this.rich){/* the lab's simple insides (ember, grains, thread) were drawn at the shape's origin at one size whatever the shell. They stay exactly so where they fit; otherwise they move
   to the deepest place and shrink to its room, and in a thin shell (ring, knot, coil, flat stone) the grains string out along the inside instead of huddling as dust. */
let ext=0;for(let ch of g.children){let q=ch.userData.q0;if(!q)continue;ch.position.copy(q[0]);ch!==this.glow&&ch.scale.setScalar(q[1]);let G=ch.geometry;G.boundingSphere||G.computeBoundingSphere();ext=Math.max(ext,q[0].length()+(ch===this.glow?.32:q[1])*G.boundingSphere.radius)}
g.rotation.set(0,0,0);this.coreFit=null;if(room(0,0,0)>=ext*.98){g.scale.setScalar(1);g.position.set(0,0,0);return}
let fs=Math.min(1,.92*br/ext),pcs=g.children.filter(ch=>ch.userData.q0&&ch!==this.glow);
if(fs<.62&&pcs.length>2&&M.length>pcs.length){let C=M.filter(m=>m[3]>=.62*br),T=[[best[0],best[1],best[2],br]];while(T.length<pcs.length&&C.length){let bi=-1,bd=-1;for(let i=0;i<C.length;i++){let d=1e9;for(let t of T)d=Math.min(d,Math.hypot(C[i][0]-t[0],C[i][1]-t[1],C[i][2]-t[2]));d*=.6+.4*C[i][3]/br;if(d>bd)bd=d,bi=i}if(bd<br*.9)break;T.push(C[bi]);C.splice(bi,1)}
if(T.length>=Math.min(pcs.length,4)){g.scale.setScalar(1);g.position.set(0,0,0);pcs.forEach((ch,i)=>{let t=T[i%T.length],k=Math.floor(i/T.length),rr=Math.min(ch.userData.q0[1]*1.25,.5*t[3])/(1+.5*k);ch.position.set(t[0],t[1]+(k?t[3]*.3:0),t[2]);ch.scale.setScalar(rr)});return}}
g.scale.setScalar(fs);g.position.set(best[0],best[1],best[2]);return}
let fs=(br*1.05>=.2?Math.min(1.4,br*1.05):Math.max(.03,br*.98))*(this.appearance.morph?.5:1)*(1-.8*Math.min(.6,this.dispIn||0));g.scale.setScalar(fs);g.position.set(best[0],best[1],best[2]);this.coreFit={s:fs,x:best[0],y:best[1],z:best[2]};
/* "mix" only: its loose pieces spread into the room the shell really has. Places are first stretched along each axis toward the shell's bounding box (coreFit.ext, one factor per side),
   then held back by the shell itself: in the direction a piece ends up, the shell's nearest point within about 20 degrees says how far it may go (coreFit.room).
   So a long or flat shell is filled along its length and nothing passes the wall. Pieces keep their size. */
if(this.appearance.core==="mix"){let V=[];for(let i=0;i+2<A.length;i+=st){let dx=A[i]-best[0],dy=A[i+1]-best[1],dz=A[i+2]-best[2],d=Math.hypot(dx,dy,dz);d>1e-6&&V.push(dx/d,dy/d,dz/d,d)}
this.coreFit.room=(x,y,z)=>{let L=Math.hypot(x,y,z);if(L<1e-6)return 1;x/=L;y/=L;z/=L;let m=1e9;for(let i=0;i<V.length;i+=4)if(V[i+3]<m&&V[i]*x+V[i+1]*y+V[i+2]*z>.94)m=V[i+3];return m>1e8?1:pi.clamp(.9*m/br,.6,3)};
{let h=i=>pi.clamp(.88*i/br,1,3);this.coreFit.ext=[h(b.max.x-best[0]),h(best[0]-b.min.x),h(b.max.y-best[1]),h(best[1]-b.min.y),h(b.max.z-best[2]),h(best[2]-b.min.z)]}this.coreFit.n=this.fitN=(this.fitN||0)+1;this.spreadCore(this.spreadK||1)}}
spreadCore(k){let f=this.coreFit,room=f&&f.room,key=k+(room?"|"+f.n:"");if(key===this.spreadKey)return;this.spreadKey=key;this.spreadK=k;let gm=1;
for(let c of this.coreGroup.children){let q=c.userData.p0;if(!q)continue;if(c.material.uniforms?.spread)c.material.uniforms.spread.value=k;c.position.copy(q).multiplyScalar(k);if(!room||q.lengthSq()<1e-8)continue;
let e=f.ext,P=c.position;P.set(P.x*(P.x>0?e[0]:e[1]),P.y*(P.y>0?e[2]:e[3]),P.z*(P.z>0?e[4]:e[5]));let L=P.length(),lim=room(P.x,P.y,P.z)*Math.max(.08,.95-Math.min(c.scale.x,c.scale.y));L>lim&&P.multiplyScalar(lim/L);let g=P.length()/Math.max(1e-6,q.length()*k);g>gm&&(gm=g)}room&&(f.gm=gm)}
setAxes(t){for(let e of Object.keys(Fa))Number.isFinite(t?.[e])&&(this.axes[e]=TM_INT.includes(e)?Math.round(t[e]):pi.clamp(t[e],0,1))}
setRotation(t,e,r=0){this.group.rotation.order='ZXY';this.group.rotation.set(e,t,r)}
setMotion(t){this.motion=t?1:0}
/* how much of the surface roughness (strands, shells, edge blur) is left at this 아이콘화: 1 at 0, .25 at 100 */
tidyOf(){return 1-.75*pi.clamp(this.axes.icon||0,0,1)}
setTime(t){this.time=t}
updatePose(){let a=this.axes,t=this.time,mo=this.motion,w=a.weight,lift=Math.max(0,(.35-w)/.35),ur=a.urgency,te=a.tension*a.tension,
/* appearance.beat (0..1, unset = 1): how much of the heartbeat shows. 0 = the blob floats and its inside sways, but nothing beats (a task that is not being worked on).
   appearance.flow (0..1, unset = 0): the inside keeps turning slowly inside a still shell. */
bk=this.appearance.beat==null?1:pi.clamp(+this.appearance.beat||0,0,1),bob=mo*Math.sin(t*1.2)*(.01+.055*lift*lift),rate=1.1+5.6*ur*ur,amp=.005+.022*ur,beat=Math.sin(t*rate),
breathe=1+mo*bk*amp*(ur>.65?Math.pow(Math.max(beat,0),6)*1.8-.25:beat),
jx=mo*te*.016*(Math.sin(t*47.3)+Math.sin(t*31.1+1.3))*.5,jy=mo*te*.012*(Math.sin(t*39.7+.4)+Math.sin(t*27.9+2.1))*.5;
/* 아이콘화 also tidies the surface: strands (털), shells (이끼, 가시) and the edge blur shrink with it (tidyOf), so a furry or
   blurred record reads as clean as a smooth one at 아이콘화 100, while it keeps its material and colours. */
let tidy=this.tidyOf(),def=sl[this.appearance.material],fr=def?.shell,reach=fr?fr.length*(1+.6*fr.droop)*tidy:def?.strands?.155*this.appearance.furLength*tidy:0;
if(this.shells.length){let n=this.shells.length;this.shells.forEach((m,k)=>m.visible=(k+1)/n<=Math.max(tidy,2/n)+1e-6)}
/* appearance.size (optional, the lab's 걸릴 것 같음): the whole object bigger or smaller, still standing on the ground */let sz=typeof this.appearance.size==="number"?this.appearance.size:1;
this.floater.position.set(jx,this.ground-this.bottom*sz+reach+lift*.24+bob+jy,0),this.floater.scale.setScalar(breathe*(1-.55*reach)*sz);
let light=this.appearance.background!=="dark",sx=this.footprint*1.55*(1+.8*lift)*breathe;this.shadow.position.set(jx,this.ground-.01,0),this.shadow.scale.set(sx,sx*.82,1);
let u=this.shadowMaterial.uniforms;u.uOpacity.value=(light?.26+.4*w:.45+.4*w)*(1-.6*lift),u.uSoft.value=lift,u.uColor.value.setRGB(light?.09:0,light?.06:0,light?.14:.01),u.uGlow.value=light?0:.16*(1-.5*lift);
this.appearance.palette==="mood"&&this.applyPalette(),this.shared.time.value=t*mo,this.shared.pull.value=a.pull,this.shared.weight.value=w,this.shared.tension.value=a.tension*(1-(a.icon||0));
this.fur.uniforms.furLength.value=Math.min(1,this.furBase*(1+.35*a.tension*(1-(a.icon||0))))*tidy;
this.rim.color.copy(this.rimCalm).lerp(this.rimHot,Math.pow(ur,1.4)),this.rim.intensity=1.4+2.6*ur*ur*(mo&&bk?.75+.25*Math.max(beat,0):1);
if(this.glow){let gm=this.glow.material,pulse=mo&&bk?.5+.5*Math.pow(Math.max(beat,0),3):.6;gm.emissiveIntensity=1.2+1.2*a.pull+1.6*ur*pulse,gm.emissive.setRGB(1,.45+.3*(1-a.pull),.2+.55*(1-a.pull)),this.glow.scale.setScalar(.27+.05*pulse*ur)}
if(this.rich){let ph=t*mo*.5,pulse=mo&&bk?.5+.5*Math.pow(Math.max(beat,0),3):.6,iv=this.appearance.inner||this.autoInner,f=this.coreFit;{let rk=f&&f.gm?1/Math.pow(f.gm,3):1;this.coreGroup.rotation.set(.1*rk*Math.sin(2*ph),.42*rk*Math.sin(ph)+(+this.appearance.flow||0)*t*mo*.55,0)}this.rich.tick&&this.rich.tick(t*mo,a,pulse,iv);
/* appearance.inner = {weight, pull, cohesion} (0..1): the task's values act on the inside instead of the shell. 무게: the inside fills up and settles;
   뭉침: its pieces gather or drift apart; 끌림: a light comes on inside. Without it the inside sits as fitted. */
if(iv&&f){this.innerOn=!0;let w=pi.clamp(+iv.weight||0,0,1),co=pi.clamp(+iv.cohesion||0,0,1),pu=pi.clamp(+iv.pull||0,0,1),k=1.3-.5*co,s=f.s*(1-.36*Math.pow(1-w,1.5))/Math.max(k,1),slack=f.s-s;
this.coreGroup.scale.setScalar(s);this.coreGroup.position.set(f.x,f.y+slack*pi.clamp(.8-3.2*w,-1,.8),f.z);
this.spreadCore(k);
let gn=Math.max(0,pu-.3)/.7,g=this.richGlow;if(g){g.visible=gn>.01;g.material.uniforms.gain.value=.9*gn*(.8+.2*pulse)}this.lightInside(gn)}
else if(f&&this.innerOn){this.innerOn=!1;this.spreadCore(1);this.coreGroup.scale.setScalar(f.s);this.coreGroup.position.set(f.x,f.y,f.z);this.richGlow&&(this.richGlow.visible=!1);this.lightInside(0)}}}
lightInside(gn){if(gn===this.litG||!this.richLit)return;this.litG=gn;for(let m of this.richLit){if(m.isMeshStandardMaterial)m.emissiveIntensity=(m.userData.e0||0)+(m.userData.lit?.28:.6)*gn;else if(m.uniforms.uL)m.uniforms.uL.value=1+.9*gn;else m.uniforms.gain.value=m.userData.g0*(1+.8*gn)}}
/* ----- looks (see look.js). The lab look runs the lab's own path untouched. ----- */
lookName(a){a=a||this.appearance;return TM_LOOKS.includes(a&&a.look)?a.look:TMLook.get().look}
lookParams(n){return{...TM_LOOK_DEF[n],...(TMLook.get().p[n]||{}),...(this.appearance.lookP||{})}}
render(){if(this.lost||this.shaderFailure)return;
if(this.direct){
  this.ensureGeometry();
  this.updatePose();
  this.fur.mesh.visible=false;
  this.renderer.setRenderTarget(null);
  this.renderer.render(this.scene,this.camera);
  return;
}
let n=this.lookName(),ask=this.appearance.coreRichAsk,want=ask==null?typeof window!=="undefined"&&!!window.TM_RICH_CORES||n!=="lab":!!ask;
if(want!==this.appearance.coreRich)this.setAppearance({});
if(n==="lab"){this.autoInner=null;this.lookOn&&this.lookOff();return this.renderLab()}
let A0=this.axes;this.autoInner=this.appearance.inner?null:{weight:A0.weight,pull:A0.pull,cohesion:A0.cohesion};if(this.autoInner)this.axes={...A0,weight:.3,cohesion:.2};
try{this.renderLook(n,A0)}finally{this.axes=A0}}
lookOff(){this.lookOn=!1;this.lookSphere&&(this.lookSphere.visible=!1);this.shadow.visible=this.appearance.shadow}
/* gradient: nothing of the 3D scene is rendered; the picture is a few discs worked out from the task (tmGradLayers in look.js) */
renderGradient(A0){this.lookOn=!0;const n="gradient",P=this.lookParams(n),night0=P.bg>=.5,own=TM_LOOK_PAPER[n][night0?1:0],hex=/^#[0-9a-f]{6}$/i.test(this.lookPaper||"")?this.lookPaper:own,rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),night=.299*rgb[0]+.587*rgb[1]+.114*rgb[2]<.35,
e=this.renderer,U=this.lookMat.uniforms,t=this.time*this.motion,ur=A0.urgency,beat=this.motion?Math.pow(Math.max(Math.sin(t*(1.1+5.6*ur*ur)),0),3):0,S=this.shared,d3=c=>{const k=c.clone().convertLinearToSRGB();return[k.r,k.g,k.b]},ap=this.appearance,
GI={A:A0,P,read:ap.lookJ&&ap.lookJ.gradient,dots:ap.gradDots,c1:d3(S.colA.value),c2:d3(S.colC.value),c3:d3(S.colB.value),b:ap.burden!=null?+ap.burden:.4},L=tmGradLayers({...GI,t,beat,motion:this.motion});this.gradInfo=L;this.gradIn=GI;this.gradDisc=[.5,.5,this.lookMix?.3:.17+.17*P.size];
this.lookSphere&&(this.lookSphere.visible=!1);
U.uG.value=L.g;U.uDisc.value.set(.5,.5+(this.motion?.006*Math.sin(t*1.2):0),this.lookMix?.3:.17+.17*P.size);U.uMode.value=2;U.uP.value=[L.flow,L.flowd,P.grain,L.spray];U.uQ.value=[L.dir[0],L.dir[1],L.dot,P.wob||0];U.uH.value=L.h;U.uJ.value=[L.gd[0],L.gd[1],P.inner??.55,L.merge];U.uR.value=[(A0.weight*7.3+A0.pull*3.1+A0.tension*5.7+A0.urgency*2.3+A0.cohesion*9.1)%1,0,0,0];
U.uPaper.value.setRGB(rgb[0],rgb[1],rgb[2]),U.uNight.value=night&&!this.lookMix?1:0,U.uMix.value=this.lookMix?1:0,U.uV.value=[A0.weight,A0.pull,A0.tension,A0.urgency],U.uCoh.value=A0.cohesion,U.uT.value=t,U.uBeat.value=beat,U.uRes.value.set(this.width||1,this.height||1),U.uAspect.value=(this.width||1)/(this.height||1);
let exp0=e.toneMappingExposure;e.toneMappingExposure=1;this.quad.material=this.lookMat,e.setRenderTarget(null),e.render(this.passScene,this.passCamera);e.toneMappingExposure=exp0}
/* the gradient picture as plain dots, at rest (no beat, no motion) and worked out from the task alone (hand-placed dots left out): what the lab gives the person to move */
gradLayout(){return this.gradIn?tmGradLayers({...this.gradIn,dots:null,t:0,beat:0,motion:!1}).lay:null}
renderLook(n,A0){if(n==="gradient")return this.renderGradient(A0);this.lookOn=!0;this.ensureGeometry();this.fur.mesh.visible&&this.fur.bindSurface(this.mesh.geometry);this.updatePose();
let P=this.lookParams(n),own=TM_LOOK_PAPER[n][P.bg>=.5?1:0],hex=/^#[0-9a-f]{6}$/i.test(this.lookPaper||"")?this.lookPaper:own,rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),night=.299*rgb[0]+.587*rgb[1]+.114*rgb[2]<.35,
e=this.renderer,T=this.targets,U=this.lookMat.uniforms,t=this.time*this.motion,ur=A0.urgency,beat=this.motion?Math.pow(Math.max(Math.sin(t*(1.1+5.6*ur*ur)),0),3):0,
sp=this.lookSphere||(this.lookSphere=tmSphere(),this.scene.add(this.lookSphere),this.lookSphere),bg0=this.scene.background,exp0=e.toneMappingExposure,cc=e.getClearColor(new Ct),ca=e.getClearAlpha(),
bb=this.mesh.geometry.boundingBox,br=bb?Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)/2:1,cy=bb?(bb.min.y+bb.max.y)/2:0,f=this.floater;
e.toneMappingExposure=1;this.shadow.visible=!1;
if(n==="sphere"){const R=1.34,w=A0.weight,fr=.4+.5*P.size,s=fr*R/Math.max(br,.3);sp.visible=!0;sp.scale.setScalar(R);sp.material.iridescence=.1+.9*P.film;
  let eu=sp.userData.edge.material.uniforms;eu.uA.value=(night?.16:.4)*(.2+1.6*P.rim);sp.material.envMapIntensity=.8+2.8*P.rim;eu.uC.value.set(night?"#c9ccff":"#3d3858");{const hv=P.heat*ur*(.55+.45*beat);if(hv>.001){eu.uC.value.lerp(new Ct(night?"#ffb070":"#ff6a1f"),Math.min(1,hv*1.3));eu.uA.value=Math.max(eu.uA.value,.35)*(1+4*hv)}}
  /* 무게: the blob sinks to the bottom of the sphere; light ones float a little above the middle */
  let room=R*.93-fr*R,sink=room*pi.clamp((w-.32)/.6,-.45,1)*(P.sink??1);f.scale.multiplyScalar(s);f.position.set(f.position.x*.4,-sink-cy*f.scale.y+this.motion*.025*Math.sin(t*1.2)*(1-w),0);
  let sh=this.lookMix?own:hex;if(this.paperHex!==sh)this.paperBg=tmUnTone(sh,1),this.paperHex=sh;this.scene.background=this.paperBg;
  e.setRenderTarget(T.source),e.render(this.scene,this.camera);
  let r=.5+P.frost*3.2;this.blur(T.source.texture,T.colorX,r/T.colorX.width,0),this.blur(T.colorX.texture,T.colorY,0,r/T.colorY.height);
  let v=new G(0,0,0).project(this.camera),d=this.camera.position.z,ang=Math.asin(Math.min(.99,R/d)),rad=Math.tan(ang)/Math.tan(pi.degToRad(this.camera.fov/2))*.5;U.uDisc.value.set(v.x*.5+.5,v.y*.5+.5,rad);U.uMode.value=1}
else{sp.visible=!1;f.scale.multiplyScalar(this.lookMix?.6:.78);f.position.set(f.position.x,-cy*f.scale.y+(this.motion?.02*Math.sin(t*1.2):0),0);this.scene.background=null;e.setClearColor(0,0);
  e.setRenderTarget(T.source),e.render(this.scene,this.camera);e.setClearColor(cc,ca);
  this.blur(T.source.texture,T.colorX,.8/T.colorX.width,0),this.blur(T.colorX.texture,T.colorY,0,.8/T.colorY.height);
  /* wide blur twice at quarter size: 끌림 widens it */
  let frac=(n==="gradient"?.03+.11*P.spread:.035+.09*P.spread)*(1+.7*A0.pull)*(this.lookMix?.6:1),r=Math.max(.5,frac*T.bigY.height/4.5);
  this.blur(T.source.texture,T.bigX,r/T.bigX.width,0),this.blur(T.bigX.texture,T.bigY,0,r/T.bigY.height),this.blur(T.bigY.texture,T.bigX,r/T.bigX.width,0),this.blur(T.bigX.texture,T.bigY,0,r/T.bigY.height);
  /* where the blob sits on screen and how big: the radial parts of the 2D looks (core, rings, rim, lines) are drawn around it */
  let fc=f.position.clone().project(this.camera),dz=this.camera.position.z-f.position.z,rr=br*f.scale.x/(dz*Math.tan(pi.degToRad(this.camera.fov/2)))*.5;U.uDisc.value.set(fc.x*.5+.5,fc.y*.5+.5,rr);
  U.uMode.value=n==="gradient"?2:3}
let pv=Object.keys(TM_LOOK_DEF[n]).filter(k=>k!=="bg").map(k=>+P[k]||0);while(pv.length<16)pv.push(0);U.uR.value=pv.slice(8,12),U.uS.value=pv.slice(12,15).concat([A0.entanglement||0]),U.uKind.value=Math.max(0,TM_CORES.indexOf(this.appearance.core));
U.srcMap.value=T.source.texture,U.midMap.value=T.colorY.texture,U.bigMap.value=T.bigY.texture,U.uP.value=pv.slice(0,4),U.uQ.value=pv.slice(4,8),U.uPaper.value.setRGB(rgb[0],rgb[1],rgb[2]),U.uNight.value=night&&!this.lookMix?1:0,U.uMix.value=this.lookMix?1:0,
U.cA.value.copy(this.shared.colA.value),U.cB.value.copy(this.shared.colB.value),U.cC.value.copy(this.shared.colC.value),U.uV.value=[A0.weight,A0.pull,A0.tension,A0.urgency],U.uCoh.value=A0.cohesion,U.uT.value=t,U.uBeat.value=beat,
U.uRes.value.set(this.width||1,this.height||1),U.uAspect.value=(this.width||1)/(this.height||1);
this.quad.material=this.lookMat,e.setRenderTarget(null),e.render(this.passScene,this.passCamera);
this.scene.background=bg0;e.toneMappingExposure=exp0}
setSize(t,e,n=1){this.width=t,this.height=e,this.renderer.setPixelRatio(Math.min(n,this.vc4?1.5:2)),this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.position.z=this.camera.aspect<1?6.1/this.camera.aspect:6.1,this.camera.updateProjectionMatrix();let s=this.renderer.getDrawingBufferSize(new Ot);for(let[k,g]of Object.entries(this.targets)){let f=k==="source"||k==="mask"?1:k.startsWith("big")?.25:.5;g.setSize(Math.max(1,Math.round(s.x*f)),Math.max(1,Math.round(s.y*f)))}}
ensureGeometry(){
const intro=this.options.deviceProfile&&this.appearance.introSphere&&this.appearance.morph;
let Q=this.direct?Math.min(this.quality||36,36):this.quality||54,key=intro?"intro-sphere":TM_GEO.map(r=>(+this.axes[r]).toFixed(3)).join("|")+"|"+Q;
if(key!==this.geometryKey){let r=performance.now(),C=this.geoCache||(this.geoCache=new Map),a=C.get(key);if(a)C.delete(key);else if(intro){
  // The start shape is a sphere deformed entirely by the vertex shader.
  a=new THREE.SphereGeometry(1.045,44,28);
  a.computeBoundingBox();
}else a=ph({...this.axes,res:Q,refine:Q>54});C.set(key,a);
/* keep a few recent geometries so previews and undo don't rebuild */for(let[k,g]of C){if(C.size<=(this.geoKeep||6))break;if(g!==a&&g!==this.mesh.geometry){g.dispose();C.delete(k)}else break}
this.mesh.geometry=a;for(let s of this.shells)s.geometry=a;this.geometryKey=key,this.lastGeometryMs=performance.now()-r;let bb=a.boundingBox;if(bb&&Number.isFinite(bb.min.y))this.bottom=bb.min.y,this.footprint=(bb.max.x-bb.min.x+bb.max.z-bb.min.z)/2;this.fitCore()}}
/* a sheet behind the blob that fills the view and shows a canvas, so see-through shells bend what is drawn on it; null hides it */
setBackdrop(cv){if(!cv){if(this.backdrop&&this.backdrop.visible){this.backdrop.visible=!1;return!0}return!1}
if(!this.backdrop){let t=new gs(cv);t.colorSpace="srgb";this.backdrop=new ee(new ri(1,1),new Tr({map:t,toneMapped:!1,depthWrite:!1}));this.backdrop.renderOrder=-10;this.scene.add(this.backdrop)}
let m=this.backdrop,c=this.camera,z=-2.4,d=c.position.z-z,h=2*d*Math.tan(c.fov*Math.PI/360)*1.004;if(m.material.map.image!==cv){m.material.map.image=cv}m.position.set(c.position.x,c.position.y,z);m.scale.set(h*(c.aspect||1),h,1);m.material.map.needsUpdate=!0;m.visible=!0;return!0}
preparePlayerScene(){
  const r=this.renderer;
  const compile=(obj,cam,scene)=>{
    for(const mat of r.compile(obj,cam,scene)){
      const p=r.properties.get(mat).currentProgram;
      if(p)p.getUniforms();
      if(this.shaderFailure)break;
    }
  };
  this.preparedScene=true;
  compile(this.quad,this.passCamera,this.passScene);
  if(this.shaderFailure)return;
  compile(this.coreGroup,this.camera,this.scene);
  if(this.shaderFailure)return;
  const target=r.getRenderTarget();
  try{
    r.setRenderTarget(this.targets.source);
    if(!this.shaderFailure)compile(this.mesh,this.camera,this.scene);
  }finally{r.setRenderTarget(target)}
}
renderLab(){this.ensureGeometry();this.fur.mesh.visible&&this.fur.bindSurface(this.mesh.geometry);
this.updatePose();
if(this.options.deviceProfile){
  this.renderer.localClippingEnabled=!!this.appearance.cut;
  if(!this.preparedScene)this.preparePlayerScene();
  if(this.shaderFailure)return;
}
let e=this.renderer,T=this.targets,amt=(this.appearance.blur||0)*this.tidyOf();
e.setRenderTarget(T.source);
e.tmEnclosed=!!(this.vc4&&this.rich&&this.coreFit&&!this.shells.length&&!this.fur.mesh.visible&&
  (this.appearance.introSphere||(!this.appearance.morph&&!this.appearance.disp))&&
  !this.appearance.cut&&!this.shadow.visible&&!this.backdrop?.visible&&this.mesh.material.transmission===1);
try{e.render(this.scene,this.camera)}finally{e.tmEnclosed=false}
if(amt>.005){let bg=this.scene.background,hide=[this.shadow,this.fur.mesh,this.coreGroup,...this.shells].filter(o=>o&&o.visible);hide.forEach(o=>o.visible=!1);this.scene.background=null,this.scene.overrideMaterial=this.maskMaterial;let cc=e.getClearColor(new Ct),ca=e.getClearAlpha();e.setClearColor(0,0),e.setRenderTarget(T.mask),e.render(this.scene,this.camera),e.setClearColor(cc,ca),this.scene.overrideMaterial=null,this.scene.background=bg,hide.forEach(o=>o.visible=!0);
let r=.45+amt*1.35;this.blur(T.source.texture,T.colorX,r/T.colorX.width,0),this.blur(T.colorX.texture,T.colorY,0,r/T.colorY.height),this.blur(T.mask.texture,T.maskX,r/T.maskX.width,0),this.blur(T.maskX.texture,T.maskY,0,r/T.maskY.height)}
let F=this.finalMaterial.uniforms;
if(F.edgeStep)F.edgeStep.value=this.appearance.introSphere?1/T.source.width:0;
F.amount.value=amt,F.lightBackground.value=this.appearance.background!=="dark"?1:0,F.tintA.value.copy(this.shared.colA.value),F.tintB.value.copy(this.shared.colC.value);this.quad.material=this.finalMaterial,e.setRenderTarget(null),e.render(this.passScene,this.passCamera)}
blur(t,e,n,s){this.quad.material=this.blurMaterial,this.blurMaterial.uniforms.inputMap.value=t,this.blurMaterial.uniforms.direction.value.set(n,s),this.renderer.setRenderTarget(e),this.renderer.render(this.passScene,this.passCamera)}
/* the blob's own coverage, put on the canvas as grey (white = blob, black = nothing there). It is the same scene with the same materials as the picture,
   drawn with no ground, so fur, ripples, shells and insides are all in it. A page calls it right after render() to lay a live blob on its surface
   with nothing behind it (shapekit liveTick): the blob is drawn, the rest of the canvas stays empty. Lab look only; the lab page never calls it.
   See-through glass counts as fully there (x8): the picture already shows the surface's colour through it, so it must not be thinned a second time. */
renderCover(){if(this.lookName()!=="lab")return!1;this.ensureGeometry();this.fur.mesh.visible&&this.fur.bindSurface(this.mesh.geometry);this.updatePose();
let e=this.renderer,T=this.targets,bg=this.scene.background,cc=e.getClearColor(new Ct),ca=e.getClearAlpha(),hide=[this.shadow,this.backdrop].filter(o=>o&&o.visible);hide.forEach(o=>o.visible=!1);
this.scene.background=null;e.setClearColor(0,0);e.setRenderTarget(T.mask);e.render(this.scene,this.camera);e.setClearColor(cc,ca);this.scene.background=bg;hide.forEach(o=>o.visible=!0);
this.coverMaterial||(this.coverMaterial=new Je({vertexShader:pg,fragmentShader:"precision highp float;varying vec2 vUv;uniform sampler2D inputMap;void main(){float a=clamp(texture2D(inputMap,vUv).a*8.,0.,1.);gl_FragColor=vec4(a,a,a,1.);}",uniforms:{inputMap:{value:null}},depthTest:!1,depthWrite:!1,toneMapped:!1}));
this.coverMaterial.uniforms.inputMap.value=T.mask.texture;this.quad.material=this.coverMaterial;e.setRenderTarget(null);e.render(this.passScene,this.passCamera);return!0}
shapeDescriptor(){let g=this.mesh.geometry;if(!g||!g.attributes.position||!g.attributes.position.count)return null;if(this.descKey!==this.geometryKey){this.desc=tmDescriptor(g);this.descKey=this.geometryKey}return this.desc}
getDiagnostics(){return{engine:"Three.js",revision:THREE.REVISION,webgl2:this.renderer.capabilities.isWebGL2,direct:this.direct,material:this.appearance.material,core:this.appearance.core,palette:this.appearance.palette,shells:this.shells.length,physicalMaterial:this.mesh.material.isMeshPhysicalMaterial,vertices:this.mesh.geometry.attributes.position?.count||0,triangles:this.mesh.geometry.index?this.mesh.geometry.index.count/3:(this.mesh.geometry.attributes.position?.count||0)/3,geometryMs:Math.round(this.lastGeometryMs||0),axisCount:5,fur:this.fur.getDiagnostics(),lost:this.lost}}
destroy(){this.smokeOwner?.material.dispose();this.canvas.removeEventListener("webglcontextlost",this.onLost),this.canvas.removeEventListener("webglcontextrestored",this.onRestored),this.mesh.geometry.dispose(),this.mesh.material.dispose();for(let s of this.shells)s.material.dispose();for(let c of this.coreGroup.children)c.material.dispose();this.fur.dispose(),this.shadow.geometry.dispose(),this.shadowMaterial.dispose(),this.environmentTarget?.dispose(),Object.values(this.backgrounds).forEach(t=>t.dispose&&t.dispose()),Object.values(this.targets).forEach(t=>t.dispose()),this.maskMaterial.dispose(),this.blurMaterial.dispose(),this.finalMaterial.dispose(),this.lookMat.dispose(),this.quad.geometry.dispose(),this.renderer.dispose()}};
