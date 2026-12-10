var TM_CUTS=(()=>{let d=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,-1],[-1,1,1],[1,-1,1],[-1,-1,-1]],a=.47,b=.83,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),order=[2,8,4,11,0,13,6,3,9,5,12,1,7,10];
return order.map((i,k)=>{let[x,y,z]=d[i],l=Math.hypot(x,y,z);x/=l,y/=l,z/=l;let y1=y*ca-z*sa,z1=y*sa+z*ca,x2=x*cb+z1*sb,z2=-x*sb+z1*cb;return[x2,y1,z2,.3+.25*((k*.618034)%1)]})})();
/* ---------- Base asset library (토대 도형) ----------
   Five ways of making, read off the references: tube (sweep a circle along a path), mass (melt spheres), solid (cut with planes),
   radial (repeat around a centre), frame (hollow lattice). Each asset takes two own parameters a, b in [0,1]; the shared modifiers
   (bend/twist/taper/stretch/facet...) are applied on top by ag(). Distances are kept close to 1-Lipschitz so meshing stays clean. */
const tmSmin=(a,b,k)=>{let h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},tmSmax=(a,b,k)=>-tmSmin(-a,-b,k);
function tmSeg(x,y,z,ax,ay,az,bx,by,bz){let px=x-ax,py=y-ay,pz=z-az,dx=bx-ax,dy=by-ay,dz=bz-az,h=(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz);h=h<0?0:h>1?1:h;px-=dx*h;py-=dy*h;pz-=dz*h;return Math.sqrt(px*px+py*py+pz*pz)}
const TM_KNOT=(()=>{let n=144,P=new Float32Array(n*3);for(let i=0;i<n;i++){let t=i/n*Math.PI*2;P[i*3]=(Math.sin(t)+2*Math.sin(2*t))*.29;P[i*3+1]=(Math.cos(t)-2*Math.cos(2*t))*.29+.08;P[i*3+2]=-Math.sin(3*t)*.36}return P})();
function tmPathDist(P,x,y,z){/* closed polyline: coarse pass every 6th point, then fine segments around the two best coarse hits */
let n=P.length/3,st=6,best=1e9,bi=0,second=1e9,si=0;
for(let i=0;i<n;i+=st){let j=(i+st)%n,d=tmSeg(x,y,z,P[i*3],P[i*3+1],P[i*3+2],P[j*3],P[j*3+1],P[j*3+2]);if(d<best){second=best;si=bi;best=d;bi=i}else if(d<second){second=d;si=i}}
if(best>.45)return best;let m=1e9;for(const c of[bi,si])for(let k=-st;k<2*st;k++){let i=((c+k)%n+n)%n,j=(i+1)%n,d=tmSeg(x,y,z,P[i*3],P[i*3+1],P[i*3+2],P[j*3],P[j*3+1],P[j*3+2]);if(d<m)m=d}return m}
const TM_POLY=(()=>{const f=(1+Math.sqrt(5))/2,g=1/f,N=a=>a.map(v=>{let l=Math.hypot(...v);return v.map(c=>c/l)}),oct=[];for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1])oct.push([x,y,z]);
const dod=[];for(const s of[1,-1])for(const t of[1,-1]){dod.push([0,s,t*f],[s,t*f,0],[t*f,0,s])}
const ico=[...oct];for(const s of[1,-1])for(const t of[1,-1]){ico.push([0,s*g,t*f],[s*g,t*f,0],[t*f,0,s*g])}
return[[N([[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]),.5],[N([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]),.7],[N(oct),.74],[N(dod),.8],[N(ico),.84]]})();
const TM_FIB=n=>{let o=[],g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){let y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=g*i;o.push([Math.cos(t)*r,y,Math.sin(t)*r])}return o};
let tmFibCache={};
function tmRoundExtrude(d2,z,th,rr){let wx=d2+rr,wy=Math.abs(z)-th+rr;return Math.min(Math.max(wx,wy),0)+Math.hypot(Math.max(wx,0),Math.max(wy,0))-rr}
function tmHex(x,y,r){x=Math.abs(x);y=Math.abs(y);let kx=-.8660254,ky=.5,kz=.57735027,d=2*Math.min(kx*x+ky*y,0);x-=d*kx;y-=d*ky;let cx=Math.max(-kz*r,Math.min(kz*r,x));x-=cx;y-=r;return Math.hypot(x,y)*Math.sign(y)}
function tmAsset(k,x,y,z,t,a,b){switch(k){
case 8:{let L=.3+.5*a,r=.3+.22*b;return tmSeg(x,y,z,0,-L,0,0,L,0)-r}/* capsule 알약 */
case 9:{/* arch U, optional ball tips */let w=.42,r=.17,leg=.2+.7*a,rb=b*.34,yc=(leg+rb-w)*.5-.05,qy=y-yc,dA=qy>=0?Math.hypot(Math.hypot(x,qy)-w,z):1e9,
dL=Math.min(tmSeg(x,y,z,-w,yc,0,-w,yc-leg,0),tmSeg(x,y,z,w,yc,0,w,yc-leg,0)),d=Math.min(dA,dL)-r;
if(rb>.02)d=tmSmin(d,Math.min(Math.hypot(x+w,y-(yc-leg),z),Math.hypot(x-w,y-(yc-leg),z))-rb,.14);return d}
case 10:{/* coil spring */let turns=2+3*a,R=.56,r=.11+.09*b,H=1.55,pitch=H/turns,th=Math.atan2(z,x),s0=(th+Math.PI)/(Math.PI*2),k0=Math.round((y+H/2)/pitch-s0),m=1e9;
for(let k=k0-1;k<=k0+1;k++){let s=Math.max(0,Math.min(turns,s0+k)),an=s*Math.PI*2-Math.PI,d=Math.hypot(x-R*Math.cos(an),y-(-H/2+pitch*s),z-R*Math.sin(an));if(d<m)m=d}return m-r}
case 11:{let L=Math.hypot(x,y,z);if(L>1.6)return L-1.25;return tmPathDist(TM_KNOT,x,y,z)-(.13+.1*a)}/* trefoil knot 매듭 */
case 12:{/* two linked rings 사슬 */let R=.46,r=.13+.09*b,o=.3+.1*a;return Math.min(Math.hypot(Math.hypot(x+o,y)-R,z),Math.hypot(Math.hypot(x-o,z)-R,y))-r}
case 13:{/* peanut / dumbbell 땅콩 */let g=.32+.3*a,r1=.5,r2=.5*(.62+.38*b);return tmSmin(Math.hypot(x,y-g,z)-r1,Math.hypot(x,y+g,z)-r2,.32-.18*a)}
case 14:{/* cluster 뭉치: centre + octahedral six */let sp=.42+.16*a,r=.36,kk=.06+.2*b,d=Math.hypot(x,y,z)-.42;for(const[u,v,w]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])d=tmSmin(d,Math.hypot(x-u*sp,y-v*sp,z-w*sp)-r,kk);return d}
case 15:{/* ribbed sphere 주름구: smooth narrow grooves, round lobes */let n=Math.round(6+10*a),L=Math.hypot(x,y*1.08,z)+1e-9,rho=Math.hypot(x,z),ph=Math.atan2(z,x),gr=Math.pow((1-Math.cos(n*ph))*.5,2.2),dep=(.06+.12*b)*gr*(rho/L);return(L-(.9-dep))*.7}
case 16:{/* polyhedron 다면체: smooth max of face planes */let[N,ri]=TM_POLY[Math.min(4,Math.floor(a*5))],kk=.015+.07*b,m=-1e9,v=[];for(const n of N){let q=n[0]*x+n[1]*y+n[2]*z;v.push(q);if(q>m)m=q}let s=0;for(const q of v)s+=Math.exp((q-m)/kk);return m+kk*Math.log(s)-ri}
case 17:{/* stacked discs 원판 쌓기 */let n=2+Math.round(2*a),h=.1+.08*b,gap=.07,tot=n*2*h+(n-1)*gap,R=.72,rr=.07,m=1e9;for(let i=0;i<n;i++){let yc=-tot/2+h+i*(2*h+gap),dx=Math.hypot(x,z)-R+rr,dy=Math.abs(y-yc)-h+rr,d=Math.min(Math.max(dx,dy),0)+Math.hypot(Math.max(dx,0),Math.max(dy,0))-rr;if(d<m)m=d}return m}
case 18:{/* twisted prism 비튼 기둥 */let m=3+Math.round(3*a),an=y*(.8+1.6*b),c=Math.cos(an),s=Math.sin(an),u=x*c-z*s,w=x*s+z*c,ap=.46,d=-1e9;for(let i=0;i<m;i++){let q=i/m*Math.PI*2,e=u*Math.cos(q)+w*Math.sin(q)-ap;d=i?tmSmax(d,e,.08):e}return tmSmax(d,Math.abs(y)-.78,.1)*.8}
case 19:{/* sparkle star 반짝 별: pillowy concave star — 4 points in plane, or 6 points in 3D */let n=.78-.26*b,X=Math.abs(x),Y=Math.abs(y),Z=Math.abs(z);if(a<.5){let q=Math.pow(Math.pow(X,n)+Math.pow(Y,n),1/n),zs=.42+.2*a;return(Math.sqrt(q*q+(z/zs)*(z/zs))-1.05)*.42}let g=Math.pow(X,n)+Math.pow(Y,n)+Math.pow(Z,n);return(Math.pow(g,1/n)-1.08)*.36}
case 20:{/* burst 성게 — spikes grow out of the body: radius tapers along a concave curve (wide, soft root → thin round tip)
   and each spike is melted in with a wide fillet, so the joins read as one organic piece instead of cones stuck on a ball. */
let N=Math.round(10+22*a),dirs=tmFibCache[N]||(tmFibCache[N]=TM_FIB(N)),h=.48+.38*b,R=.46,r1=.19-.0035*N,r2=.052,d=Math.hypot(x,y,z)-R,k=.14+.06*(1-b);
for(const[u,v,w]of dirs){let al=x*u+y*v+z*w-(R-.12),L=h+.12;if(al<-.2)continue;let px=x-u*(al+R-.12),py=y-v*(al+R-.12),pz=z-w*(al+R-.12),pr=Math.sqrt(px*px+py*py+pz*pz);
 let t=Math.min(1,Math.max(0,al/L)),rad=r2+(r1-r2)*Math.pow(1-t,1.5),e=al<0?Math.hypot(pr,al)-r1:al>L?Math.hypot(pr,al-L)-r2:(pr-rad)*.9;d=tmSmin(d,e,k)}return d}
case 21:{/* flower 꽃 */let n=Math.round(5+5*a),rho=Math.hypot(x,y),th=Math.atan2(y,x),r=.5+.38*Math.pow(Math.abs(Math.cos(n*th/2)),.7);return tmRoundExtrude((rho-r)*.55,z,.17+.12*b,.13)}
case 22:{/* box frame 큐브 프레임 */let B=.7,e=.08+.08*b,px=Math.abs(x)-B,py=Math.abs(y)-B,pz=Math.abs(z)-B,qx=Math.abs(px+e)-e,qy=Math.abs(py+e)-e,qz=Math.abs(pz+e)-e,
f=(u,v,w)=>Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,Math.max(v,w)),0);return Math.min(f(px,qy,qz),f(qx,py,qz),f(qx,qy,pz))-.03}
case 23:{/* honeycomb 벌집 */let C=a<.34?[[0,0],[1,0],[0,1]]:a<.67?[[0,0],[1,0],[0,1],[1,1]]:[[0,0],[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],rh=a<.67?.36:.27,sx=Math.sqrt(3)*rh,cx=0,cy=0;
let P=C.map(([q,r])=>[sx*(q+r/2),1.5*rh*r]);for(const[u,v]of P)cx+=u/P.length,cy+=v/P.length;let w=.045+.05*b,m=1e9;for(const[u,v]of P){let d=Math.abs(tmHex(y-(v-cy),x-(u-cx),rh*.866))-w;if(d<m)m=d}return tmRoundExtrude(m,z,.16,.04)}
case 24:{/* disc 원판: one round-edged disc, the unit a stack is made of */let R=.9,h=.13+.1*b,rr=.08+.06*a,dx=Math.hypot(x,z)-R+rr,dy=Math.abs(y)-h+rr;return Math.min(Math.max(dx,dy),0)+Math.hypot(Math.max(dx,0),Math.max(dy,0))-rr}
}return 0}
function tmBase(k,x,y,z,t,a,b){if(k>=8)return tmAsset(k,x,y,z,t,a,b);switch(k){
case 1:{let X=x*.82,Y=y*1.75,Z=z*.82,f=Math.sqrt(X*X+Y*Y+Z*Z)-1.045,d=(Math.abs(X)+Math.abs(Y)+Math.abs(Z)-1.48)*.577350269;return Pn(f,d,t)/1.75}
case 2:{let r=.42*(1-t)+.03,b=.84-r,qx=Math.abs(x)-b,qy=Math.abs(y)-b,qz=Math.abs(z)-b,ox=Math.max(qx,0),oy=Math.max(qy,0),oz=Math.max(qz,0);return Math.sqrt(ox*ox+oy*oy+oz*oz)+Math.min(Math.max(qx,qy,qz),0)-r}
case 3:{let r=.32*(1-t)+.03,dx=Math.sqrt(x*x+z*z)-(.8-r),dy=Math.abs(y)-(.95-r);return Math.min(Math.max(dx,dy),0)+Math.hypot(Math.max(dx,0),Math.max(dy,0))-r}
case 4:{let r=.2*(1-t)+.01,q=Math.sqrt(x*x+z*z),side=(q*1.87+(y-1.02))/2.1206,bottom=-.85-y;return rg(side+r,bottom+r,.3*(1-t)+.04)-r}
case 5:{let qx=Math.hypot(x,y)-.72,len=Math.hypot(qx,z),ch=Math.max(Math.abs(qx),Math.abs(z))*1.15;return Pn(len,ch,t)-.3}
case 6:{let e=(Math.sqrt(x*x/.62+y*y/1.15+z*z/.62)-1)*.8,hx=Math.max(Math.abs(x)*.866+Math.abs(z)*.5,Math.abs(z)),d=(hx+Math.abs(y)*.78-.92)*.8;return Pn(e,d,.55+.45*t)}
case 7:{let r=Math.sqrt(x*x+y*y+z*z)+1e-9,ax=Math.abs(x)/r,ay=Math.abs(y)/r,az=Math.abs(z)/r,m=Math.max(ax,ay,az,(ax+ay+az)*.57735),k=5+20*t;return(r-(.6+.58*Math.pow(m,k)))*.55}
}return 0}
/* Task SDF. World-level: weight (settle/spread/flat seat). Shape-level: flip, stretch, taper, twist, bend (bow sideways, used by the app's 휨), fold symmetry, base primitive.
   Then the original five axes, and cohesion fills from a shared core. Planar cuts (facet) are applied on the GPU, not here. */
function ag(i){let t=Math.pow(fh(0,1,i.angularity),2),coh=i.cohesion||0,e=(1-i.regularity)*(1-.45*coh)*((i.prim|0)?.55:1),n=fh(0,1,i.entanglement),s=.235*Math.sqrt(i.porosity),r=Math.pow(i.texture,1.15)*(1-.6*coh),
sag=fh(.35,1,i.weight||0),cut=-1.02+.34*sag,coreR=.22+.66*coh,pr=i.prim|0,pa=i.pa??.5,pb=i.pb??.5,fold=i.fold|0,flip=!!i.flip,st=Math.pow(2,((i.stretch??.5)-.5)*1.2),sq=Math.sqrt(st),tk=((i.taper??.5)-.5)*2,tw=(i.twist||0)*2.4,bd=i.bend||0,bg=((i.bulge??.5)-.5)*2,ln=(i.lean||0)*.5,dn=i.dent||0,bu=i.bump||0;
function tf(o,c,l){
if(sag>1e-4){c=(c+.1*sag)*(1+.24*sag);let bl=fh(.5,-1.1,c),sp=1+.34*sag*bl;o/=sp;l/=sp}
let gw=c;
if(flip)c=-c;
if(st!==1){c/=st;o*=sq;l*=sq}
if(Math.abs(tk)>1e-3){let f=1+1.5*Math.abs(tk)*Math.max(0,(tk>0?c:-c)+1)*.5;o*=f;l*=f}
if(Math.abs(bg)>1e-3){let cc=Math.max(-1,Math.min(1,c/.95)),f=1+(bg>0?.42:.34)*bg*(1-cc*cc);o/=f;l/=f}
if(ln>1e-4)o-=ln*c;
if(tw>1e-4){let a=tw*c,ca=Math.cos(a),sa=Math.sin(a),x=o*ca-l*sa;l=o*sa+l*ca;o=x}
if(Math.abs(bd)>1e-4){let cc=Math.max(-1,Math.min(1,c));o-=bd*.55*(1-cc*cc)}
if(fold>=2){let rr=Math.hypot(o,l),a=Math.atan2(l,o),sec=2*Math.PI/fold;a=Math.abs((a%sec+sec)%sec-sec/2);o=rr*Math.cos(a);l=rr*Math.sin(a)}
return[o,c,l,gw]}
function core(o,c,l){
let h=o,p=c,u=l;e>1e-4&&(h+=e*.3*Math.sin(c*2.7+.8)*Math.cos(l*2.9),p+=e*.3*Math.sin(l*2.5-.7)*Math.cos(o*2.3),u+=e*.3*Math.sin(o*2.8+1.4)*Math.cos(c*2.6));
let S=pr?tmBase(pr,h,p,u,t,pa,pb):Pn(Math.sqrt(h*h+p*p+u*u)-1.045,(Math.abs(h)+Math.abs(p)+Math.abs(u)-1.48)*.577350269,t);
if(n>1e-4){let f=Math.atan2(p,h),d=Math.sqrt(h*h+p*p),M=1.5*f,w=.325*Math.cos(M),b=.325*Math.sin(M),T=d-.765-w,A=u-b,m=d-.765+w,y=u+b,N=Math.min(Math.sqrt(T*T+A*A),Math.sqrt(m*m+y*y)),I=Math.min(Math.abs(T)+Math.abs(A),Math.abs(m)+Math.abs(y))*.78;S=Pn(S,Pn(N,I,t)-.215,n)}
if(e>1e-4&&(S+=e*.12*Math.sin(o*2.9+.7)*Math.sin(c*2.6-.4)*Math.sin(l*2.8+1.2)),r>1e-4){let f=h*17.5+p*4+1.35*Math.sin(p*2.6)+.75*Math.sin(u*3.2),d=Math.sin(f),M=Math.sin(f*2+.55)*.12,w=.06*r*(1-i.porosity*.22);S+=w*(d+M)}
if(i.porosity>.003){let f=il(h,.76),d=il(p,.76),M=il(u,.76),w=Math.sqrt(Math.min(f*f+d*d,d*d+M*M,M*M+f*f))-s;S=rg(S,-w,.065)}
if(coh>.01&&pr!==5&&![9,10,11,12,22,23].includes(pr)){let rr=Math.sqrt(o*o+c*c+l*l)-coreR,k=.32,q=Math.max(k-Math.abs(S-rr),0)/k;S=Math.min(S,rr)-q*q*k*.25}
return S}
const seat=(S,gw)=>sag>1e-4?rg(S,cut-gw,.16*sag+.02):S;
/* dent (눌린 자국): a soft round press into the upper front; bump (돋음): seven soft swellings spread over the surface */
const DN=[.3,.42,.86],BU=TM_FIB(7);
function post(S,o,c,l){if(dn>.01){let k=1.55-.6*dn;S=tmSmax(S,-(Math.hypot(o-DN[0]*k,c-DN[1]*k,l-DN[2]*k)-.62),.2)}
 if(bu>.01){let L=Math.hypot(o,c,l)+1e-6,g=0;for(const[u,v,w]of BU){let e=Math.exp(-(1-(o*u+c*v+l*w)/L)*16);if(e>g)g=e}S-=bu*.17*g}return S}
const one=(x,y,z)=>{let[o,c,l,gw]=tf(x,y,z);return seat(post(core(o,c,l),o,c,l),gw)};
/* count (개수) and arrange (조합): the base shape is ONE unit (one disc, one ring, one ball); a task is that unit n times, put together in one
   of these ways: 0 cluster 뭉치기 · 1 row 일렬 · 2 stack 쌓기 · 3 circle 둘러앉기 · 4 one big with small ones · 5 chain 걸기 (hollow units hook into
   each other) · 6 shrinking stack 줄어들며 쌓기. fuse: 0 = the pieces stand apart, 1 = they sink into each other and melt.
   The vocabulary follows the usual SDF kits (hg_sdf's pMod / pModPolar and fOpUnionRound, fogleman/sdf's repeat / circular_array / blend). */
const LAY=tmLayout(Math.round(i.count||1),i.arrange|0,TM_EXT[pr]||[1,1,1],i.fuse??.5);if(LAY.length<2)return one;
const fk=.03+.16*(i.fuse??.5),EX=TM_EXT[pr]||[1,1,1],thin=Math.min(1,Math.min(EX[0],EX[1],EX[2])/.45);
return function(x,y,z){let d=1e9;for(const[a,b,c,s,r,rx]of LAY){let px=(x-a)/s,py=(y-b)/s,pz=(z-c)/s;
if(r){let cr=Math.cos(r),sr=Math.sin(r),t=px*cr-pz*sr;pz=px*sr+pz*cr;px=t}if(rx){let t=py;py=-pz;pz=t}
d=tmSmin(d,one(px,py,pz)*s,fk*thin*Math.min(1,s*1.6))}return d}}
/* half extents of one unit (x, y, z) at rest, so pieces are spaced by their real size */
const TM_EXT={0:[1.05,1.05,1.05],1:[1.27,.6,1.27],2:[.84,.84,.84],3:[.8,.95,.8],5:[1.02,1.02,.3],7:[1.1,1.1,1.1],8:[.41,.96,.41],9:[.59,.62,.2],10:[.72,.93,.72],11:[1,1,.62],15:[.9,.84,.9],16:[.86,.86,.86],21:[.88,.88,.26],22:[.73,.73,.73],24:[.9,.18,.9]};
function tmLayout(n,ar,E,fuse){n=Math.max(1,Math.min(6,n|0));if(n<2)return[[0,0,0,1,0,0]];
const g=1.14-.34*fuse,flat=E[2]<.6*Math.min(E[0],E[1]),T=k=>k*2.39996,L=[];
if(ar===5&&n>1){const w=2*E[0]*.66;for(let k=0;k<n;k++)L.push([(k-(n-1)/2)*w,0,0,1,0,k%2])}
else if(ar===1||(ar===3&&n<3)){const w=2*E[0]*g;for(let k=0;k<n;k++)L.push([(k-(n-1)/2)*w,0,0,1,flat?0:T(k),0])}
else if(ar===2||ar===6){const h=flat?E[2]:E[1],q=ar===6?.76:1;let y=0,sc=1;for(let k=0;k<n;k++){if(k)y+=(h*sc/q+h*sc)*g;L.push([0,y,0,sc,T(k)*.25,flat?1:0]);sc*=q}const m=y/2;for(const e of L)e[1]-=m}
else if(ar===3){const R=E[0]*g/Math.sin(Math.PI/n);for(let k=0;k<n;k++){const a=k/n*Math.PI*2+Math.PI/2;L.push([Math.cos(a)*R,Math.sin(a)*R,0,1,0,0])}}
else if(ar===4){const M=Math.max(E[0],E[1]),R=M*(1+.4*g);L.push([0,0,0,1,0,0]);for(let k=1;k<n;k++){const a=(k-1)/(n-1)*Math.PI*2+.9;L.push([Math.cos(a)*R,Math.sin(a)*R,.2*Math.sin(a*2),.4,T(k),0])}}
else{const M=(E[0]+E[1]+E[2])/3,D=n===2?[[-1,0,0],[1,0,0]]:n===3?[[-1,-.58,0],[1,-.58,0],[0,1.15,0]]:TM_FIB(n),R=M*g*(n===2?1:n===3?1:1.02);for(let k=0;k<n;k++){const[u,v,w]=D[k],q=Math.hypot(u,v,w)||1;L.push([u/q*R*(n===3?1.15:1),v/q*R*(n===3?1.15:1),w/q*R,1,T(k),0])}}
/* fit the whole group in about the room one unit takes, so pages that frame one shape frame the group too */
let m=0,ME=Math.max(E[0],E[1],E[2]);for(const[a,b,c,s,r,rx]of L){const ex=rx?[E[0],E[2],E[1]]:E;m=Math.max(m,Math.abs(a)+ex[0]*s,Math.abs(b)+ex[1]*s,Math.hypot(a,b,c)+Math.min(ex[0],ex[1],ex[2])*s)}
const k=Math.min(1,1.14/m);return L.map(([a,b,c,s,r,rx])=>[a*k,b*k,c*k,s*k,r,rx])}
/* Planar cuts (facet). The smooth surface is meshed first, then cut by real planes on the CPU: triangles crossing a plane are split
   exactly on it, the cut-away part is dropped, and each opening is closed by a flat cap (one normal per plane). Curved parts keep
   their smooth normals, so every crease between a cut face and the curved body is a true edge, independent of mesh resolution. */
function tmTri2D(X,Y,loops){/* ear clipping with hole bridging; loops[0] outer CCW, rest holes CW; returns index triples into X/Y */
let poly=loops[0].slice(),cr=(a,b,c)=>(X[b]-X[a])*(Y[c]-Y[a])-(Y[b]-Y[a])*(X[c]-X[a]);
let holes=loops.slice(1).map(h=>{let m=0;for(let k=1;k<h.length;k++)if(X[h[k]]>X[h[m]])m=k;return{h,m}}).sort((a,b)=>X[b.h[b.m]]-X[a.h[a.m]]);
for(let{h,m}of holes){let M=h[m],mx=X[M],my=Y[M],bx=1e18,bi=-1;
for(let k=0;k<poly.length;k++){let a=poly[k],b=poly[(k+1)%poly.length],ya=Y[a],yb=Y[b];if((ya>my)===(yb>my))continue;let x=X[a]+(my-ya)/(yb-ya)*(X[b]-X[a]);if(x>=mx&&x<bx){bx=x;bi=X[a]>X[b]?k:(k+1)%poly.length}}
if(bi<0)continue;let P=poly[bi],best=bi,bt=Infinity;
for(let k=0;k<poly.length;k++){let q=poly[k];if(X[q]<mx)continue;let ins=(x,y)=>{let d1=(bx-mx)*(y-my)-0*(x-mx),d2=(X[P]-bx)*(y-my)-(Y[P]-my)*(x-bx),d3=(mx-X[P])*(y-Y[P])-(my-Y[P])*(x-X[P]);return(d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
if(q!==P&&ins(X[q],Y[q])){let t=Math.abs(Y[q]-my)/(X[q]-mx+1e-12);if(t<bt){bt=t;best=k}}}
let seg=[];for(let k=0;k<=h.length;k++)seg.push(h[(m+k)%h.length]);poly.splice(best+1,0,...seg,poly[best])}
let out=[],V=poly,guard=V.length*V.length+50;
while(V.length>3&&guard-->0){let n=V.length,done=false;
for(let i=0;i<n;i++){let a=V[(i+n-1)%n],b=V[i],c=V[(i+1)%n];if(cr(a,b,c)<=1e-14)continue;let ok=true;
for(let k=0;k<n;k++){let q=V[k];if(q===a||q===b||q===c)continue;let qx=X[q],qy=Y[q];if((qx===X[a]&&qy===Y[a])||(qx===X[b]&&qy===Y[b])||(qx===X[c]&&qy===Y[c]))continue;
if(cr(a,b,q)>0&&cr(b,c,q)>0&&cr(c,a,q)>0){ok=false;break}}
if(ok){out.push(a,b,c);V.splice(i,1);done=true;break}}
if(!done){let bi=0,bv=-Infinity;for(let i=0;i<n;i++){let v=cr(V[(i+n-1)%n],V[i],V[(i+1)%n]);if(v>bv){bv=v;bi=i}}if(bv>0)out.push(V[(bi+n-1)%n],V[bi],V[(bi+1)%n]);V.splice(bi,1)}}
if(V.length===3&&cr(V[0],V[1],V[2])>0)out.push(V[0],V[1],V[2]);return out}
function tmCutMesh(L,H,U,I,fc){
/* weld positions so shared edges are recognised across separate render vertices */
let pid=new Int32Array(L.length/3),PX=[],key=new Map,q=k=>Math.round(k*2e5);
for(let v=0;v<pid.length;v++){let k=q(L[v*3])+","+q(L[v*3+1])+","+q(L[v*3+2]),id=key.get(k);if(id===void 0){id=PX.length/3;key.set(k,id);PX.push(L[v*3],L[v*3+1],L[v*3+2])}pid[v]=id}
let RP=Array.from(pid),RN=H.slice(),RU=U.slice(),T=I.slice();
let cx=0,cy=0,cz=0,np=PX.length/3;for(let k=0;k<np;k++)cx+=PX[k*3],cy+=PX[k*3+1],cz+=PX[k*3+2];cx/=np,cy/=np,cz/=np;
const n=Math.min(14,Math.round(3+11*fc));
for(let c=0;c<n;c++){let[dx,dy,dz,j]=TM_CUTS[c],sup=-1e9;np=PX.length/3;
for(let k=0;k<np;k++){let t=dx*PX[k*3]+dy*PX[k*3+1]+dz*PX[k*3+2];if(t>sup)sup=t}
let lo=dx*cx+dy*cy+dz*cz,D=sup-(sup-lo)*fc*j*.6,S=new Float64Array(np);
for(let k=0;k<np;k++){let s=dx*PX[k*3]+dy*PX[k*3+1]+dz*PX[k*3+2]-D;S[k]=Math.abs(s)<1e-7?1e-7:s}
let eP=new Map,eR=new Map,NT=[],cap=new Map;
const cut=(ra,rb)=>{let a=RP[ra],b=RP[rb];if(a>b){let t=a;a=b,b=t;t=ra;ra=rb,rb=t}let kk=a*1e7+b,p=eP.get(kk),t=S[a]/(S[a]-S[b]);
if(p===void 0){p=PX.length/3;PX.push(PX[a*3]+(PX[b*3]-PX[a*3])*t,PX[a*3+1]+(PX[b*3+1]-PX[a*3+1])*t,PX[a*3+2]+(PX[b*3+2]-PX[a*3+2])*t);eP.set(kk,p)}
let rk=Math.min(ra,rb)*1e7+Math.max(ra,rb),r=eR.get(rk);if(r!==void 0)return r;
let tr=RP[ra]===a?t:1-t,x=RN[ra*3]+(RN[rb*3]-RN[ra*3])*tr,y=RN[ra*3+1]+(RN[rb*3+1]-RN[ra*3+1])*tr,z=RN[ra*3+2]+(RN[rb*3+2]-RN[ra*3+2])*tr,l=Math.hypot(x,y,z)||1;
r=RP.length;RP.push(p);RN.push(x/l,y/l,z/l);RU.push(RU[ra*2]+(RU[rb*2]-RU[ra*2])*tr,RU[ra*2+1]+(RU[rb*2+1]-RU[ra*2+1])*tr);eR.set(rk,r);return r};
for(let t=0;t<T.length;t+=3){let r=[T[t],T[t+1],T[t+2]],ins=r.map(x=>S[RP[x]]<0),m=ins[0]+ins[1]+ins[2];
if(m===3){NT.push(r[0],r[1],r[2]);continue}if(m===0)continue;
let o=[],isC=[];for(let e=0;e<3;e++){let a=r[e],b=r[(e+1)%3];if(ins[e]){o.push(a);isC.push(0)}if(ins[e]!==ins[(e+1)%3]){o.push(cut(a,b));isC.push(1)}}
for(let k=1;k+1<o.length;k++)NT.push(o[0],o[k],o[k+1]);
for(let k=0;k<o.length;k++){let k2=(k+1)%o.length;if(isC[k]&&isC[k2]){let u=RP[o[k]],w=RP[o[k2]];if(u!==w){let a=cap.get(w);a?a.push(u):cap.set(w,[u])}}}}
T=NT;
/* chain cap edges into closed loops (by welded position id) */
let loops=[];for(let[s0]of cap){while(cap.get(s0)&&cap.get(s0).length){let lp=[s0],cur=cap.get(s0).pop(),ok=false;for(let g=0;g<1e5;g++){if(cur===s0){ok=true;break}lp.push(cur);let nx=cap.get(cur);if(!nx||!nx.length)break;cur=nx.pop()}if(ok&&lp.length>2)loops.push(lp)}}
if(!loops.length)continue;
let ax=Math.abs(dx)<.9?[1,0,0]:[0,1,0],e1=[dy*ax[2]-dz*ax[1],dz*ax[0]-dx*ax[2],dx*ax[1]-dy*ax[0]],l1=Math.hypot(...e1);e1=e1.map(v=>v/l1);let e2=[dy*e1[2]-dz*e1[1],dz*e1[0]-dx*e1[2],dx*e1[1]-dy*e1[0]];
let X=[],Y=[],map=new Map,id=p=>{let k=map.get(p);if(k===void 0){k=X.length;map.set(p,k);X.push(PX[p*3]*e1[0]+PX[p*3+1]*e1[1]+PX[p*3+2]*e1[2]);Y.push(PX[p*3]*e2[0]+PX[p*3+1]*e2[1]+PX[p*3+2]*e2[2])}return k};
let L2=loops.map(lp=>{let o=[];for(let p of lp){let k=id(p);if(!o.length||X[o[o.length-1]]!==X[k]||Y[o[o.length-1]]!==Y[k])o.push(k)}return o}).filter(o=>o.length>2);
let area=o=>{let s=0;for(let k=0;k<o.length;k++){let a=o[k],b=o[(k+1)%o.length];s+=X[a]*Y[b]-X[b]*Y[a]}return s/2};
let inside=(x,y,o)=>{let c=false;for(let k=0,m=o.length-1;k<o.length;m=k++){let a=o[k],b=o[m];if((Y[a]>y)!==(Y[b]>y)&&x<(X[b]-X[a])*(y-Y[a])/(Y[b]-Y[a])+X[a])c=!c}return c};
let info=L2.map(o=>({o,A:Math.abs(area(o)),a:area(o)})).filter(z=>z.A>1e-10);
for(let z of info){let p=z.o[0];z.par=info.filter(w=>w!==z&&w.A>z.A&&inside(X[p],Y[p],w.o));z.depth=z.par.length}
let rmap=new Map,rv=p=>{let r=rmap.get(p);if(r===void 0){r=RP.length;RP.push(p);RN.push(dx,dy,dz);let k=map.get(p);RU.push(.5+X[k]*.35,.5+Y[k]*.35);rmap.set(p,r)}return r},inv=new Map;map.forEach((k,p)=>inv.set(k,p));
for(let z of info){if(z.depth%2)continue;let outer=z.a>0?z.o:z.o.slice().reverse(),hs=info.filter(w=>w.depth===z.depth+1&&w.par.includes(z)).map(w=>w.a<0?w.o:w.o.slice().reverse());
let tri=tmTri2D(X,Y,[outer,...hs]);for(let k=0;k<tri.length;k+=3)T.push(rv(inv.get(tri[k])),rv(inv.get(tri[k+1])),rv(inv.get(tri[k+2])))}}
/* compact */
let used=new Int32Array(RP.length).fill(-1),l=[],h=[],p=[],u=[];
for(let t of T){if(used[t]<0){used[t]=l.length/3;let q=RP[t];l.push(PX[q*3],PX[q*3+1],PX[q*3+2]);h.push(RN[t*3],RN[t*3+1],RN[t*3+2]);p.push(RU[t*2],RU[t*2+1])}u.push(used[t])}
return{l,h,p,u}}

/* Clean surfaces for icon use: pull each vertex onto the true zero set (Newton step on the SDF) and take the normal from the
   analytic gradient instead of the grid, so silhouettes and highlights stay smooth at modest grid sizes. */
function tmRefine(F,L,H,cell){const e=cell*.25;for(let v=0;v<L.length;v+=3){let x=L[v],y=L[v+1],z=L[v+2],gx=0,gy=0,gz=1;
for(let it=0;it<3;it++){let f=F(x,y,z);gx=(F(x+e,y,z)-F(x-e,y,z))/(2*e);gy=(F(x,y+e,z)-F(x,y-e,z))/(2*e);gz=(F(x,y,z+e)-F(x,y,z-e))/(2*e);let g2=gx*gx+gy*gy+gz*gz;if(g2<1e-10)break;let st=f/g2,mx=Math.hypot(gx,gy,gz)*Math.abs(st);if(mx>cell*.75)st*=cell*.75/mx;x-=gx*st;y-=gy*st;z-=gz*st;if(Math.abs(f)<cell*1e-3)break}
let l=Math.hypot(gx,gy,gz)||1;L[v]=x;L[v+1]=y;L[v+2]=z;H[v]=gx/l;H[v+1]=gy/l;H[v+2]=gz/l}}

/* Drop stray bits: split the mesh into connected pieces (welded by position) and keep only pieces with at least 3% of the
   total surface area. Floating specks and flecks from thin features disappear; real multi-part shapes (two linked rings,
   a disc stack) are made of large pieces and stay. Returns a new index list; unused vertices are harmless. */
function tmCullSpecks(L,U,frac=.03){const nv=L.length/3,nt=U.length/3;if(nt<8)return U;
const key=new Map,wid=new Int32Array(nv),q=k=>Math.round(k*2e5);
for(let v=0;v<nv;v++){const k=q(L[v*3])+","+q(L[v*3+1])+","+q(L[v*3+2]);let id=key.get(k);if(id===void 0){id=key.size;key.set(k,id)}wid[v]=id}
const par=new Int32Array(key.size);for(let i=0;i<par.length;i++)par[i]=i;
const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[a]=b};
for(let t=0;t<nt;t++){const a=wid[U[t*3]],b=wid[U[t*3+1]],c=wid[U[t*3+2]];join(a,b);join(b,c)}
const area=new Map,ta=new Float64Array(nt);let tot=0;
for(let t=0;t<nt;t++){const i=U[t*3]*3,j=U[t*3+1]*3,k=U[t*3+2]*3,ux=L[j]-L[i],uy=L[j+1]-L[i+1],uz=L[j+2]-L[i+2],vx=L[k]-L[i],vy=L[k+1]-L[i+1],vz=L[k+2]-L[i+2];
 const A=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);ta[t]=A;tot+=A;const r=find(wid[U[t*3]]);area.set(r,(area.get(r)||0)+A)}
if(area.size<2)return U;const min=tot*frac,out=[];
for(let t=0;t<nt;t++)if(area.get(find(wid[U[t*3]]))>=min)out.push(U[t*3],U[t*3+1],U[t*3+2]);return out}

/* "아이콘화" (0–1): an approximate tidy-up for icon use.
   1) noisy ingredients are damped (surface grain, pits, irregular wobble; a little of the angularity),
   2) the sampled field is low-passed on the grid, so thin flaps, slits and small pits melt together,
   3) the mesh is Taubin-smoothed (shrink-free), which rounds lumps into soft, clean volumes.
   Planar cuts run after this, so facets stay crisp. */
/* 아이콘화 pulls the values that scatter a shape toward one shared icon target, so every record lands in the same boundary:
   base shape + its two params + common deforms survive; surface grain, holes, tangles, mood melt (weight/cohesion) go to 0
   and regularity rises to at least .85 (fully there from .8 up; the app look sits at .85). Smoothing (blur grid + Taubin) only finishes the result. */
function tmIconAxes(e){const t=e.icon||0;if(t<=.01)return e;const r=Math.min(1,t/.8),k=1-r;e.texture*=k;e.porosity*=k;e.entanglement*=k;
e.regularity+=Math.max(0,.85-e.regularity)*r;e.angularity*=1-.35*r;e.weight=(e.weight||0)*k;e.cohesion=(e.cohesion||0)*k;return e}
function tmBlurGrid(c,s,t){const a=s*s,n=c.length,tmp=new Float32Array(n),passes=t>.6?2:1,w=.25+.35*t;
for(let p=0;p<passes;p++){for(let z=0;z<s;z++)for(let y=0;y<s;y++)for(let x=0;x<s;x++){const i=z*a+y*s+x,
 sum=c[x>0?i-1:i]+c[x<s-1?i+1:i]+c[y>0?i-s:i]+c[y<s-1?i+s:i]+c[z>0?i-a:i]+c[z<s-1?i+a:i];tmp[i]=c[i]*(1-w)+sum/6*w}c.set(tmp)}}
function tmTaubin(L,H,U,iters){const nv=L.length/3,key=new Map,wid=new Int32Array(nv),q=k=>Math.round(k*2e5);
for(let v=0;v<nv;v++){const k=q(L[v*3])+","+q(L[v*3+1])+","+q(L[v*3+2]);let id=key.get(k);if(id===void 0){id=key.size;key.set(k,id)}wid[v]=id}
const m=key.size,P=new Float64Array(m*3),nb=Array.from({length:m},()=>new Set);
for(let v=0;v<nv;v++){const w=wid[v];P[w*3]=L[v*3];P[w*3+1]=L[v*3+1];P[w*3+2]=L[v*3+2]}
for(let t=0;t<U.length;t+=3){const a=wid[U[t]],b=wid[U[t+1]],c=wid[U[t+2]];if(a===b||b===c||a===c)continue;nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)}
const N=nb.map(s=>[...s]),D=new Float64Array(m*3);
const step=f=>{for(let i=0;i<m;i++){const l=N[i];if(!l.length){D[i*3]=D[i*3+1]=D[i*3+2]=0;continue}let x=0,y=0,z=0;for(const j of l){x+=P[j*3];y+=P[j*3+1];z+=P[j*3+2]}const k=l.length;D[i*3]=f*(x/k-P[i*3]);D[i*3+1]=f*(y/k-P[i*3+1]);D[i*3+2]=f*(z/k-P[i*3+2])}for(let i=0;i<m*3;i++)P[i]+=D[i]};
for(let it=0;it<iters;it++){step(.5);step(-.53)}
const NN=new Float64Array(m*3);
for(let t=0;t<U.length;t+=3){const a=wid[U[t]],b=wid[U[t+1]],c=wid[U[t+2]],ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2],
 nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const w of[a,b,c]){NN[w*3]+=nx;NN[w*3+1]+=ny;NN[w*3+2]+=nz}}
const flip=(()=>{let s=0;for(let v=0;v<nv;v++){const w=wid[v];s+=NN[w*3]*H[v*3]+NN[w*3+1]*H[v*3+1]+NN[w*3+2]*H[v*3+2]}return s<0?-1:1})();
for(let v=0;v<nv;v++){const w=wid[v],x=NN[w*3]*flip,y=NN[w*3+1]*flip,z=NN[w*3+2]*flip,l=Math.hypot(x,y,z)||1;L[v*3]=P[w*3];L[v*3+1]=P[w*3+1];L[v*3+2]=P[w*3+2];H[v*3]=x/l;H[v*3+1]=y/l;H[v*3+2]=z/l}}
