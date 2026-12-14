/* ===== One translation from a task to the renderer's values, shared by the app (/planner, /tasks) and the device =====
   window.TMBlob.fromTask(task, kit) → {axes, appearance, yaw, pitch, roll} for MatterRenderer. Before this, the app's shape kit and the
   device each kept their own copy. The rules (Figma core deck + Hesse 2026-12-08):
   - shape (axis) → the lab primitive of the same id, with its handles (pa/pb, twist, taper, ratio, facet, bend): the shell's silhouette
   - colours (project hue + second hue) → the lab's custom colours
   - burden (0..1, felt load) → the KIND of inside, light to heavy: frost, smoke, thread, grains, marble, crystal (coreOf); a task that
     names its inside (task.core) keeps it
   - minutes → size (sizeOf, the deck's curve: grows fast at first, then levels off); pages scale the token by it
   - the five values (task.mind 0..4: w weight, a pull, t tension, u urgency, o cohesion) → the lab's mood axes. In every look but
     "lab" the renderer sends weight, pull and cohesion to the inside (see renderer: autoInner); task.inner asks for that in the
     lab look too. Check-in mood never comes here.
   - a shape made in the lab (task.lab = the record's final values) is drawn with the lab's own values (fromLab).
   - whatever shape a task was saved with, it is drawn on the base shape of its task type (basePrim). */
var TMBlob=(()=>{
  const PRIMS=['blob','pebble','box','pillar','cone','ring','crystal','star','capsule','arch','coil','knot','link','peanut','cluster','ribbed','gem','stack','twistbar','sparkle','burst','flower','frame','honeycomb','disc'];
  const KIT={gloss:{material:'plastic',rough:.26},matte:{material:'ceramic',rough:.85},flock:{material:'flock'},ceramic:{material:'ceramic',rough:.42}};
  /* the app's names for the insides → the renderer's */
  const CORE={ember:'glow',grains:'beads',thread:'knot',smoke:'smoke',marble:'marble',frost:'frost',crystal:'crystal',glow:'glow',beads:'beads',knot:'knot'};
  const KINDS=['frost','smoke','thread','grains','marble','crystal'];
  const SEE=['glass','frost','jelly'],VIEW0={yaw:-.35,pitch:0,roll:0},ICON=.4;
  const num=(v,d)=>v==null||v===''||!Number.isFinite(+v)?d:+v;
  const coreOf=b=>KINDS[Math.min(5,Math.floor(Math.max(0,+b||0)*6))];
  const sizeOf=mins=>(150+170*(1-Math.exp(-Math.max(1,num(mins,25))/40)))/320;
  const look=()=>typeof TMLook!=='undefined'?TMLook.get().look:'lab';
  function inner(o,axes,ap){if(!o.inner){ap.inner=null;return}ap.inner={weight:axes.weight,pull:axes.pull,cohesion:axes.cohesion};axes.weight=.3;axes.cohesion=.2}
  /* ---- the base shape of each task type (축) ----
     The person picks one base shape per task type in the lab (top-level information; the model's reading and the bend sit under
     it). Every task is drawn on its type's base shape, whatever shape it was saved with: old records and tasks follow too, and
     changing the pick changes the whole type. Picks live in this browser (AX_KEY, shared with the lab) and, signed in, in the
     account's prefs.shapes, which the pages hand over with setPicks(). */
  const AX_KEY='task-matter:axis-shapes:v1',BASE=['blob','box','pillar','disc','ring','capsule'],AX_DEFAULT={project:'box',weekly:'ring',chores:'blob',classes:'capsule'};
  let PICKS=null;
  /* LOCK: draw every typed task as its type's unit, put together and bent by its values (see fromLab, fromTask). On everywhere:
     the shape rule is common to the lab, the phone app and the device (Hesse 2026-12-10 "도형 규칙 이건 다 공통"). A task without a
     type is still drawn as it was saved. */
  let LOCK=true;
  const readPicks=()=>{try{const v=JSON.parse(localStorage.getItem(AX_KEY)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(e){return {}}};
  const picks=()=>PICKS||(PICKS=readPicks());
  function basePrim(axis){if(!axis||typeof axis!=='string')return null;const p=picks()[axis];if(BASE.includes(p))return p;if(AX_DEFAULT[axis])return AX_DEFAULT[axis];
    let h=0;for(let i=0;i<axis.length;i++)h=(h*31+axis.charCodeAt(i))>>>0;return BASE[h%BASE.length]}
  function setPicks(map){if(!map||typeof map!=='object')return false;const cur=picks(),next={...cur};for(const[k,v]of Object.entries(map))if(BASE.includes(v))next[k]=v;
    if(JSON.stringify(next)===JSON.stringify(cur))return false;PICKS=next;try{localStorage.setItem(AX_KEY,JSON.stringify(next))}catch(e){}
    try{document.dispatchEvent(new CustomEvent('tm-axes'))}catch(e){}return true}
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key===AX_KEY){PICKS=null;try{document.dispatchEvent(new CustomEvent('tm-axes'))}catch(_){}}});
  /* how the asked values bend the base shape (same numbers as the lab): burden squashes, looked-forward-to raises or narrows,
     due cuts faces, felt length sizes */
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r3=v=>Math.round(v*1e3)/1e3;
  /* 2026-12-10: no more cut faces (facet) or taper; 기대 puffs or pinches, 듀 임박 leans, 긴장 raises soft bumps */
  /* 2026-12-10 (Hesse: keep the base shapes; vary how they are bent, how many there are and how they are put together; "one disc is
     the unit, not three"): a base shape is ONE unit. A task is that unit several times, put together the way that suits the unit
     (COMBO: discs and boxes stack, rings hook into a chain, balls cluster, cylinders pile up shrinking, capsules stand in a row). Six units
     at most (Hesse: more cannot be kept in hand across the form factors), so 쌓임, 사슬, 뭉치, 땅콩 are no longer base
     shapes but what a unit becomes. 걸릴 것 같음 → how many (1 to 5, the five time steps); 하나됨 → how far the pieces melt into one
     (vague = standing apart, one clear action = fused). The numbers are the renderer's count / arrange / fuse. */
  const COMBO={blob:0,box:2,pillar:6,disc:2,ring:5,capsule:1};
  /* 2026-12-10 13:33 (Hesse: "할 일에 대한 심리적 감상 (무거움 어쩌고 저쩌고 이런 거) 이랑 모양 팩터 파라미터 다른 레이어로 받아서 매핑하라고"):
     three things, kept apart.
     FEEL  the impression layer: how the task feels to the person (a record's mood: the guess, corrected by the person).
     FACT  the shape layer: the factors the renderer is given (a record's shape: values + which of them the person set by hand).
     MAP   the table between them, one row per shape factor: which feeling drives it (from, or null = stays at rest), over which
           span of that feeling (in), to which span of the factor (out; out[0] > out[1] turns it round).
     The table is the person's own (this browser + account prefs.map) and the same in the lab, the app and the device. A factor in
     shape.own keeps the value the person gave it; every other factor follows the table from the feelings. */
  const FEEL=[{id:'weight',ko:'부담감',en:'Burden',d:.3},{id:'time',ko:'걸릴 것 같음',en:'Feels long',d:.3},{id:'urgency',ko:'듀 임박',en:'Due near',d:0},
    {id:'pull',ko:'기대',en:'Looking forward',d:.5},{id:'tension',ko:'긴장',en:'Tension',d:.2},{id:'cohesion',ko:'하나됨',en:'One piece',d:.6}];
  const FACT=[{id:'count',ko:'개수',en:'Count',min:1,max:6,nu:1,int:1,lo:'하나',hi:'여럿',elo:'one',ehi:'many'},
    {id:'fuse',ko:'녹아 붙음',en:'Melted together',min:0,max:1,nu:.5,lo:'따로 섬',hi:'한 덩어리',elo:'apart',ehi:'one lump'},
    {id:'stretch',ko:'눌림·길쭉',en:'Squash / stretch',min:.2,max:.8,nu:.5,lo:'납작',hi:'길쭉',elo:'flat',ehi:'tall'},
    {id:'bulge',ko:'잘록·볼록',en:'Pinch / puff',min:0,max:1,nu:.5,lo:'허리 잘록',hi:'볼록',elo:'pinched',ehi:'puffed'},
    {id:'lean',ko:'기울기',en:'Lean',min:0,max:1,nu:0,lo:'곧게',hi:'앞으로 쏠림',elo:'upright',ehi:'leaning'},
    {id:'bump',ko:'울퉁불퉁',en:'Bumps',min:0,max:1,nu:0,lo:'매끈',hi:'울퉁불퉁',elo:'smooth',ehi:'bumpy'},
    {id:'size',ko:'크기',en:'Size',min:.8,max:1.2,nu:1,lo:'작게',hi:'크게',elo:'small',ehi:'large'}];
  const MAP0={count:{from:'time',in:[0,1],out:[1,5]},fuse:{from:'cohesion',in:[0,1],out:[0,1]},stretch:{from:'weight',in:[0,1],out:[.6,.3]},
    bulge:{from:'pull',in:[0,1],out:[.06,.94]},lean:{from:'urgency',in:[.3,1],out:[0,.8]},bump:{from:'tension',in:[.3,.9],out:[0,.75]},size:{from:'time',in:[0,1],out:[.92,1.08]}};
  const MAP_KEY='task-matter:shape-map:v1';
  const cleanRows=m=>{const o={};for(const f of FACT){const d=MAP0[f.id],r=m&&typeof m==='object'&&m[f.id]&&typeof m[f.id]==='object'?m[f.id]:d;
      const from=r.from==null||r.from==='none'?null:FEEL.some(x=>x.id===r.from)?r.from:d.from,pair=(v,dv,a,b)=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(+n))?[r3(cl(+v[0],a,b)),r3(cl(+v[1],a,b))]:[...dv];
      let inn=pair(r.in,d.in,0,1);if(inn[1]-inn[0]<.05)inn=[...d.in];o[f.id]={from,in:inn,out:pair(r.out,d.out,f.min,f.max)}}return o};
  let MAPS=null;
  const readMap=()=>{try{const v=JSON.parse(localStorage.getItem(MAP_KEY)||'null');if(v&&typeof v==='object'&&v.rows)return {at:num(v.at,0),rows:cleanRows(v.rows)}}catch(e){}return {at:0,rows:cleanRows(null)}};
  const mapState=()=>MAPS||(MAPS=readMap());
  const mapTell=()=>{for(const n of['tm-map','tm-axes'])try{document.dispatchEvent(new CustomEvent(n))}catch(e){}};
  /* setMap: the person changed the table here (saved, told to the account through api.mapPusher). mergeMap: a table from the account;
     the newer one stands. */
  function setMap(rows,keep){MAPS={at:rows?Date.now():0,rows:cleanRows(rows)};try{rows?localStorage.setItem(MAP_KEY,JSON.stringify(MAPS)):localStorage.removeItem(MAP_KEY)}catch(e){}
    mapTell();if(!keep&&typeof api.mapPusher==='function')try{api.mapPusher({map:{at:MAPS.at||Date.now(),rows:MAPS.rows}})}catch(e){}return MAPS}
  function mergeMap(v){if(!v||typeof v!=='object'||!v.rows||num(v.at,0)<=mapState().at)return false;MAPS={at:num(v.at,0),rows:cleanRows(v.rows)};try{localStorage.setItem(MAP_KEY,JSON.stringify(MAPS))}catch(e){}mapTell();return true}
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key===MAP_KEY){MAPS=null;mapTell()}});
  const mapOne=(f,row,m)=>{const F=row&&FEEL.find(x=>x.id===row.from);if(!F)return f.nu;
    const x=cl((num(m[F.id],F.d)-row.in[0])/Math.max(1e-6,row.in[1]-row.in[0]),0,1),a=row.out[0],b=row.out[1];
    if(f.int){const A=Math.round(a),B=Math.round(b),n=Math.abs(B-A);return A+Math.sign(B-A)*Math.min(n,Math.floor(x*(n+1)))}
    return r3(cl(a+(b-a)*x,f.min,f.max))};
  /* the shape layer of one task: m = its feelings, prim = its type's unit, S = its own shape layer ({own:[factor ids], v:{values}}) or null */
  const shapeOf=(m,prim,S)=>{const rows=mapState().rows,own=S&&Array.isArray(S.own)?S.own:[],v=S&&S.v&&typeof S.v==='object'?S.v:{},o={taper:.5,facet:0};
    for(const f of FACT){const mine=own.includes(f.id)&&Number.isFinite(+v[f.id]);o[f.id]=mine?(f.int?Math.round(cl(+v[f.id],f.min,f.max)):r3(cl(+v[f.id],f.min,f.max))):mapOne(f,rows[f.id],m||{})}
    o.arrange=own.includes('arrange')&&Number.isFinite(+v.arrange)?cl(Math.round(+v.arrange),0,6):COMBO[prim]||0;return o};
  const deformOf=(m,prim)=>shapeOf(m,prim,null);
  const BASE_AXES={angularity:.18,regularity:.9,entanglement:0,porosity:0,texture:.05};
  /* a task type drawn as its base shape, in the type's colour: what an axis looks like wherever axes are listed */
  function axisBlob(axis,hex){return {axis,hex:hex||null,lab:{mood:{weight:.3,pull:.5,tension:.2,urgency:.2,cohesion:.6},axes:{...BASE_AXES},geo:{prim:basePrim(axis)||'blob',stretch:.5,taper:.5,facet:0},
    appearance:{material:'pearl',pattern:'solid',palette:'own',color:hex||'#8f7cf8',color2:'',background:'dark',core:'none',shadow:false,blur:0}}}}
  /* ---- the example person ----
     One made-up person whose data stands in wherever nobody's own data is there yet (signed out with nothing made), and that
     can be put into a test account from the lab. Four task types with a picked base shape each, and tasks answered on the five
     asked values; every shape follows from those by the rules above, nothing is hand-drawn. Colour = the project's hue. */
  const hslHex=(h,s,l)=>{s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+(((h%360)+360)%360)/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)};
  /* the app's own shape list (shape kit SH) has no entry for some base shapes: a task names the nearest one there for its labels and families; it is still drawn as its base shape */
  const APP_SHAPE={blob:'cluster',pillar:'capsule',pebble:'capsule',star:'cluster',disc:'stack'};
  /* the core deck's "material = burden": light tasks are frosted glass, heavy ones deep cobalt */
  const MAT_OF=w=>w<.2?'frost':w<.4?'pearl':w<.6?'ceramic':w<.8?'flock':'cobalt';
  const PERSONA=(()=>{
    const shapes={project:'disc',weekly:'ring',chores:'blob',classes:'capsule'};
    /* id, type, project, hue, ko, en, 부담감, 걸릴 것 같음, 듀 임박, 기대, 긴장, 하나됨 */
    const rows=[
      ['a1','project','thesis',222,'논문 3장 초안','Thesis ch. 3 draft',.9,.9,.55,.3,.7,.4],
      ['a2','project','port',194,'포트폴리오 사진 고르기','Pick portfolio photos',.3,.5,.2,.85,.2,.6],
      ['a3','project','side',258,'사이드 앱 버그 하나','One side-app bug',.55,.35,.7,.55,.5,.7],
      ['a4','project','thesis',222,'참고문헌 정리','Sort the references',.45,.5,.3,.25,.2,.8],
      ['a5','project','port',194,'포트폴리오 표지 시안','Portfolio cover draft',.4,.5,.35,.8,.3,.6],
      ['b1','weekly','review',14,'주간 회고 쓰기','Weekly review',.3,.3,.45,.5,.2,.7],
      ['b2','weekly','mail',34,'이메일 답장 3개','Reply to 3 emails',.7,.2,.95,.15,.75,.5],
      ['b3','weekly','plan',52,'다음 주 계획 세우기','Plan next week',.4,.35,.3,.7,.3,.6],
      ['b4','weekly','mail',34,'지도교수께 답장','Reply to the advisor',.65,.2,.9,.2,.7,.6],
      ['c1','chores','laundry',142,'빨래 개기','Fold the laundry',.1,.15,.2,.6,.05,.9],
      ['c2','chores','clean',166,'세탁기 필터 청소','Clean washer filter',.35,.1,.1,.3,.1,.9],
      ['c3','chores','shop',188,'장보기','Grocery run',.25,.5,.6,.75,.2,.6],
      ['c4','chores','clean',166,'욕실 청소','Clean the bathroom',.6,.45,.35,.1,.3,.8],
      ['c5','chores','clean',166,'분리수거 내놓기','Take out the recycling',.15,.1,.7,.3,.1,.9],
      ['c6','chores','shop',188,'약국 들르기','Stop by the pharmacy',.2,.1,.5,.4,.15,.8],
      ['d1','classes','read',300,'수업 읽기 자료','Class reading',.6,.6,.5,.45,.4,.5],
      ['d2','classes','assign',324,'과제 2번 문제','Assignment, problem 2',.7,.5,.85,.3,.7,.6],
      ['d3','classes','exam',346,'중간고사 복습','Midterm review',.85,.8,.65,.2,.8,.3],
      ['d4','classes','read',300,'지난주 필기 정리','Tidy last week\'s notes',.25,.3,.2,.5,.1,.8],
      ['d5','classes','assign',324,'발표 슬라이드 고치기','Fix the talk slides',.5,.5,.8,.5,.5,.6],
    ];
    /* ---- what this person did: nine days, the day before today being the last ----
       Each day: the morning and the evening check-in (where the mood dot was put, x 불쾌→쾌, y 0 = 활성; the six indices a-f it
       came to) and the tasks that were started: [task, minutes planned, minutes it took, how it ended, motivation 1-5 said at the start].
       The story: an avoiding start (the urgent emails opened and left, the bathroom thrown out), a first good day on the thesis,
       side quests on a low morning, then guesses that start to come true, so control is handed over twice (to stage 3).
       Check-in mood is its own record; no task's shape reads it. */
    const DAYS=[
      {am:[.30,.62,32,28,30,58,30,35],pm:[.35,.58,38,33,34,52,36,38],did:[['b2',25,12,'Doing',4],['c5',10,9,'Done',2]]},
      {am:[.42,.40,45,55,42,50,38,44],pm:[.30,.34,30,62,30,66,25,33],did:[['d2',45,70,'Doing',4],['b4',25,31,'Done',3],['c4',45,6,'Discarded',3]]},
      {am:[.55,.46,55,52,50,40,48,52],pm:[.52,.56,52,40,48,38,50,50],did:[['a4',45,50,'Done',3],['d4',25,22,'Done',2],['a1',25,8,'Doing',3]]},
      {am:[.68,.36,70,66,68,25,62,70],pm:[.64,.52,66,45,60,28,60,62],did:[['a1',45,52,'Doing',2],['d1',45,40,'Doing',2],['c6',10,12,'Done',4]]},
      {am:[.36,.66,36,24,30,48,34,30],pm:[.44,.62,44,30,38,42,42,36],did:[['a2',25,27,'Doing',2],['c1',10,12,'Doing',2],['b1',25,21,'Doing',3]]},
      {am:[.58,.44,58,54,55,36,52,56],pm:[.60,.50,60,46,56,32,55,55],did:[['d5',45,49,'Done',4],['d2',45,58,'Doing',2],['a3',25,30,'Doing',3],['c2',10,16,'Doing',2]]},
      {am:[.50,.38,48,68,50,46,40,55],pm:[.46,.48,46,52,44,44,42,48],did:[['d3',45,50,'Doing',3],['b2',25,20,'Doing',2],['a1',45,44,'Doing',2]]},
      {am:[.70,.40,72,62,70,22,66,72],pm:[.66,.56,68,42,62,24,64,60],did:[['a5',45,41,'Done',4],['a1',90,78,'Doing',3],['d1',45,47,'Doing',2],['b3',25,24,'Doing',2]]},
      {am:[.54,.50,54,48,50,38,50,52],pm:[.56,.58,56,38,52,34,54,50],did:[['d3',45,52,'Doing',2],['a3',25,31,'Doing',2],['b2',25,23,'Doing',3]]},
    ];
    const q=v=>Math.round(v*4),DAY=864e5,N=DAYS.length,dayKey=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
    /* day n (1..N) at h o'clock, local time, counted back from `now` so the last day is always yesterday */
    const when=(now,n,h)=>{const d=new Date(now);d.setHours(0,0,0,0);return d.getTime()-(N+1-n)*DAY+Math.round(h*36e5)};
    const build=now=>{const hist={};
      DAYS.forEach((D,i)=>D.did.forEach(([id,est,act,v],j)=>{const at=when(now,i+1,10+j*2.4)+act*6e4;(hist[id]||(hist[id]=[])).push({at,v})}));
      return rows.map(([id,axis,proj,h,ko,en,w,time,u,pull,tension,coh],i)=>{const prim=shapes[axis],mood={weight:w,pull,tension,urgency:u,cohesion:coh,time},d=deformOf(mood,prim),hex=hslHex(h,62,66),hex2=hslHex(h-(pull-.5)*160,78,pull>.5?72:56),mat=MAT_OF(w),
        H=hist[id]||[],end=H.length?H[H.length-1]:null,st=!end?'open':end.v==='Done'?'done':end.v==='Discarded'?'dropped':'open',at=when(now,1,9)-(rows.length-i)*DAY/4;
      return {id:'Lpersona-'+id,at,name:en,ko,en,axis,proj,mins:[10,25,45,90,180][Math.min(4,Math.floor(time*5))],shape:APP_SHAPE[prim]||prim,base:prim,pa:.5,pb:.5,bend:0,taper:0,tflip:false,ratio:.5,facet:0,trans:0,rough:null,core:'none',surf:mat,grow:.5,
        hex,hex2,col:0,mind:{w:q(w),a:q(pull),t:q(tension),u:q(u),o:q(coh)},fix:{bend:0},status:st,doneAt:st==='open'?null:end.at,starts:H.length,last:end?end.v:null,
        lab:{mood,axes:{...BASE_AXES},geo:{prim,stretch:d.stretch,taper:d.taper,facet:d.facet,bulge:d.bulge,lean:d.lean,dent:0,bump:d.bump,pa:.5,pb:.5,count:d.count,arrange:d.arrange,fuse:d.fuse},appearance:{material:mat,pattern:'gradient',palette:'own',color:hex,color2:hex2,background:'dark',core:'none',shadow:true,blur:0,size:d.size},
          axis:{kind:axis,base:prim,picked:true,kept:true,...d}},from:'persona-'+id}})};
    const tasks=build(Date.now());
    /* The behaviour, in the shapes the phone app keeps: `log` (one entry per start, as closeOwn writes it), `checkins` (one row per
       finished check-in, marked persona:true; the sentences asked are not made up, only the mood dot and the six indices) and the
       `state` the app would have reached: each day's guesses scored as scoreDay does (motivation ≥3 ↔ Done, minutes within ±30%),
       three days in a row at ≥70% hand one stage over. */
    const behaviour=(now=Date.now())=>{const T=build(now),by=Object.fromEntries(T.map(t=>[t.id.slice(-2),t])),log=[],checkins=[],acc=[.42];let stage=1,streak=0;
      const row=(n,slot,[x,y,a,b,c,d,e,f],h)=>({id:'persona-d'+n+'-'+slot,at:when(now,n,h),day:n,slot,data:{grid:[x,y],items:[],ans:[],skipped:false,idx:{a,b,c,d,e,f},text:[],cues:[],risk:'none',src:[],persona:true}});
      DAYS.forEach((D,i)=>{const n=i+1;checkins.push(row(n,'am',D.am,8.7));let hit=0,m=0;
        D.did.forEach(([id,est,act,v,mo],j)=>{const t=by[id],at=when(now,n,10+j*2.4)+act*6e4;log.push({at,k:dayKey(at),id:'m_'+t.id,ax:t.axis,est,act,v,mo,u:t.mind.u,w:t.mind.w,scored:1});
          m+=2;if((mo>=3)===(v==='Done'))hit++;if(Math.abs(act-est)/est<=.3)hit++});
        checkins.push(row(n,'pm',D.pm,21.5));const r=Math.round(hit/m*100)/100;acc.push(r);streak=r>=.7?streak+1:0;if(streak>=3&&stage<5){stage++;streak=0}});
      return {tasks:T,log,checkins,state:{screen:'am',stage,day:N+1,accHist:acc.slice(-10),streak,records:log.length,log,axes:Object.keys(shapes),ai:{project:.34,weekly:.24,chores:.2,classes:.22}}}};
    return {name:{ko:'서윤',en:'Seoyun'},about:{ko:'대학원 2년차. 논문, 포트폴리오, 사이드 앱을 같이 굴리고 수업도 듣는 사람.',en:'Second-year grad student juggling a thesis, a portfolio, a side app and classes.'},shapes,tasks,days:DAYS,behaviour}})();
  function fromTask(o,kit,live){const m=o.mind||{},q=k=>Math.max(0,Math.min(1,num(m[k],2)/4));
    const bp=LOCK?(BASE.includes(o.base)?o.base:basePrim(o.axis)):null,own=!bp||bp===o.shape,prim=Math.max(0,PRIMS.indexOf(own?o.shape:bp)),pa=own?num(o.pa,.5):.5,pb=own?num(o.pb,.5):.5;
    const twist=o.twist==null?num(o.bend,0):num(o.twist,0),bend=o.twist==null?num(o.bend,0)*.35:num(o.bend,0),taper=num(o.taper,0);
    let ang=.18;if(own){if(o.shape==='box')ang=.15+.7*(1-pb);else if(o.shape==='cone'&&pb>.5)ang=.5+.4*pb;else if(o.shape==='gem')ang=.55}
    const axes={angularity:ang,regularity:bp?.9:.62,entanglement:0,porosity:0,texture:.05,
      weight:q('w'),pull:q('a'),tension:q('t'),urgency:q('u'),cohesion:q('o')*.7,
      prim,fold:0,flip:0,twist:Math.min(1,twist*.6),bend:bend*1.1,taper:o.tflip?.5-taper/2:.5+taper/2,stretch:num(o.ratio,.5),facet:kit==='matte'?Math.max(.3,num(o.facet,0)):num(o.facet,0),pa,pb,icon:ICON};
    /* a typed task made in the app (no lab values): the same rule from what the app knows, its five felt values and its minutes */
    if(bp){const mn=num(o.mins,25),d=deformOf({weight:q('w'),pull:q('a'),tension:q('t'),urgency:q('u'),cohesion:q('o'),time:mn<=10?.1:mn<=25?.3:mn<=45?.5:mn<=90?.7:.9},bp);
      Object.assign(axes,{twist:0,bend:0,taper:.5,facet:0,pa:.5,pb:.5,stretch:d.stretch,bulge:d.bulge,lean:d.lean,dent:0,bump:d.bump,count:d.count,arrange:d.arrange,fuse:d.fuse})}
    const K=KIT[kit]||KIT.gloss,surf=o.surf&&o.surf!=='none'?o.surf:null,trans=num(o.trans,0),rough=o.rough==null||o.rough===''?(surf?null:K.rough??null):num(o.rough,null);
    const two=!!(o.hex2&&o.hex2!==o.hex);
    /* the inside: the task's own pick, else its burden; in the lab look it shows only through a see-through shell (as before),
       in the new looks always (their shell is clear glass) */
    const kind=o.core&&o.core!=='none'?o.core:o.burden!=null?coreOf(o.burden):null,lk=look();
    const showCore=kind&&CORE[kind]&&(lk!=='lab'||trans>.15||SEE.includes(surf)||o.burden!=null);
    const appearance={material:surf||K.material,pattern:'gradient',palette:'material',color:o.hex||'#8FA2E8',color2:two?o.hex2:'',background:live?'dark':'white',gradDots:null,shadow:false,blur:0,contrast:two?1:.8,
      core:showCore?CORE[kind]:'none',see:trans>0?trans:null,rough,furLength:num(o.grow,.55),cut:false,
      /* a task that carries a burden is a new-model blob: its inside is always the rich one */coreRich:o.burden!=null?true:null,
      /* for the looks without 3D: the felt burden as a number, and Jev's reading of the task when the task carries one */burden:o.burden!=null?+o.burden:null,lookJ:o.lookJ||null};
    inner(o,axes,appearance);
    /* the kit camera looked from up-right (2.6, 2, 4.2); the lab camera looks straight on, so the same saved angle is turned by that much */
    return {axes,appearance,yaw:num(o.yaw,VIEW0.yaw)-.55,pitch:num(o.pitch,VIEW0.pitch)+.38,roll:num(o.roll,VIEW0.roll),size:sizeOf(o.mins)}}
  function fromLab(o,live){const L=o.lab,g=L.geo||{},m={...(L.mood||{})};
    if(o.mind)for(const[k,n]of[['w','weight'],['a','pull'],['t','tension'],['u','urgency'],['o','cohesion']])if(Number.isFinite(o.mind[k]))m[n]=o.mind[k]/4;
    /* o.base: a base shape the task itself carries (the example person's own picks), before this browser's picks */
    const bp=LOCK?(BASE.includes(o.base)?o.base:basePrim(o.axis||(L.axis&&L.axis.kind))):null,prim=Math.max(0,PRIMS.indexOf(bp||g.prim));
    /* a task of a known type is that type's base shape bent only by what was asked about it: the primitive stays plain and smooth
       (no symmetry, flip, twist or bend, its own two values in the middle, the five form axes at rest), and the three bends stay
       inside their ranges. A shape made before this rule is drawn the same way. Without a type, the record's own values stand. */
    const ic=live?num(g.icon,0):Math.max(num(g.icon,0),ICON);
    const dd=bp?shapeOf(m,bp,L.shape):null,axes=bp?{...(L.axes||{}),...BASE_AXES,...m,prim,fold:0,flip:0,twist:0,bend:0,taper:.5,stretch:dd.stretch,facet:0,bulge:dd.bulge,lean:dd.lean,dent:0,bump:dd.bump,pa:.5,pb:.5,count:dd.count,arrange:dd.arrange,fuse:dd.fuse,icon:ic}
      :{...(L.axes||{}),...m,prim,fold:num(g.fold,0),flip:g.flip?1:0,twist:num(g.twist,0),bend:num(g.bend,0),taper:num(g.taper,.5),stretch:num(g.stretch,.5),facet:num(g.facet,0),pa:num(g.pa,.5),pb:num(g.pb,.5),bulge:num(g.bulge,.5),lean:num(g.lean,0),dent:num(g.dent,0),bump:num(g.bump,0),count:num(g.count,1),arrange:num(g.arrange,0),fuse:num(g.fuse,.4),icon:ic};
    /* live (drawn where it sits, by the lab's renderer): the record's own stage, shadow and blur stay; the cut-out path needs a white ground */
    const ap={gradDots:null,...(L.appearance||{}),...(live?{}:{background:'white',shadow:false,blur:0})};
    delete ap.size;   // the lab's own size (걸릴 것 같음); pages size a token by its minutes
    if(o.hex){ap.color=o.hex;ap.color2=o.hex2&&o.hex2!==o.hex?o.hex2:''}
    if(o.core&&o.core!=='none'&&CORE[o.core])ap.core=CORE[o.core];else if(o.burden!=null)ap.core=CORE[coreOf(o.burden)];
    ap.coreRich=o.burden!=null?true:null;ap.burden=o.burden!=null?+o.burden:null;if(o.lookJ)ap.lookJ=o.lookJ;inner(o,axes,ap);
    return {axes,appearance:ap,yaw:num(o.yaw,VIEW0.yaw)-.55,pitch:num(o.pitch,VIEW0.pitch)+.38,roll:num(o.roll,VIEW0.roll),size:sizeOf(o.mins)}}
  /* ---- the task types (축): three, fixed, and the person's own groups of similar tasks inside each ----
     Hesse 2026-12-10 10:55 "할 일 유형 유저가 추가하거나 편집할 수 있어야 할듯" then 13:18 "기본 축은 세 개로 고정하고 축에서
     비슷한 일 추가하는 건 축 더블클릭으로 열리도록 해 그냥. 세 개 넘어가면 ui 조작이랑 안 어울리는듯": the axes are always
     project, weekly, chores (renamable, each with its base shape in the picks above); what people add are groups of similar tasks
     inside an axis (subs: the planner's inner disc), opened by double-clicking the axis wherever axes are shown. A task carries its
     group in proj. Kept in this browser (TY_KEY) and, signed in, in the account's prefs.types = {at, list:[{id, name?, h, subs}]}:
     the newer list wins (merge). Pages hand their account call to TMTypes.pusher(prefs) and listen to the document event 'tm-types'.
     A type from before (수업, or one a person made) becomes a group of the same name inside 프로젝트, so nothing filed under it is
     lost: place(axis, proj) says where any task sits now. */
  const TY_KEY='task-matter:types:v1',TY_FIXED=['project','weekly','chores'],TY_SUBMAX=6,TY_ID=/^[A-Za-z][A-Za-z0-9_-]{0,30}$/;
  const TY_BUILT={project:{ko:'프로젝트',en:'Project',h:224},weekly:{ko:'주간',en:'Weekly',h:28},chores:{ko:'집안일',en:'Chores',h:162}};
  const TY_OLD={classes:{ko:'수업',en:'Classes'}};
  const tyText=s=>typeof s==='string'?s.replace(/[\u0000-\u001f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,12):'';
  const tySame=(a,b)=>tyText(a).toLowerCase()===tyText(b).toLowerCase();
  function tySubs(v){const o=[];if(!Array.isArray(v))return o;for(const x of v){if(!x||!TY_ID.test(x.id||'')||o.some(y=>y.id===x.id))continue;const name=tyText(x.name);if(!name)continue;o.push({id:x.id,name});if(o.length>=TY_SUBMAX)break}return o}
  /* always the three axes in their order; anything else from an older list moves into 프로젝트 as a group */
  function tyClean(v){if(!v||typeof v!=='object'||!Array.isArray(v.list))return null;const by={},extra=[];
    for(const x of v.list){if(!x||typeof x!=='object'||!TY_ID.test(x.id||''))continue;
      if(TY_FIXED.includes(x.id)){if(!by[x.id])by[x.id]=x}else if(x.off!==true&&!extra.some(y=>y.id===x.id)){const name=tyText(x.name)||(TY_OLD[x.id]?TY_OLD[x.id].ko:'');if(name)extra.push({id:x.id,name})}}
    const list=TY_FIXED.map(id=>{const x=by[id]||{},name=tyText(x.name),h=Number.isFinite(+x.h)?((Math.round(+x.h)%360)+360)%360:TY_BUILT[id].h;
      const subs=tySubs(x.subs);return {id,...(name?{name}:{}),h,subs}});
    for(const e of extra){const p=list[0];if(p.subs.length<TY_SUBMAX&&!p.subs.some(s=>s.id===e.id||tySame(s.name,e.name)))p.subs.push(e)}
    return {at:Number.isFinite(+v.at)?Math.max(0,Math.floor(+v.at)):0,list}}
  const tyDefault=()=>({at:0,list:TY_FIXED.map(id=>({id,h:TY_BUILT[id].h,subs:[]}))});
  /* before this list existed, the app kept its own axes in the planner (axes, custom {ko, h}, names): taken over once */
  function tyFromPlan(p){if(!p||typeof p!=='object'||!Array.isArray(p.axes)||!p.axes.length)return null;const cu=p.custom||{},nm=p.names||{};
    if(!Object.keys(cu).length&&!Object.keys(nm).length)return null;
    return tyClean({at:1,list:[...TY_FIXED.map(id=>({id,...(nm[id]?{name:nm[id]}:{}),h:TY_BUILT[id].h})),...p.axes.filter(a=>typeof a==='string'&&!TY_FIXED.includes(a)).map(id=>({id,name:nm[id]||cu[id]?.ko||(TY_OLD[id]||{}).ko}))]})}
  let TY=null;
  function tyRead(){let v=null;try{v=tyClean(JSON.parse(localStorage.getItem(TY_KEY)||'null'))}catch(e){}
    if(!v)try{v=tyFromPlan(JSON.parse(localStorage.getItem('tm-plan-axes')||'null'))}catch(e){}return v||tyDefault()}
  const ty=()=>TY||(TY=tyRead());
  const tyLang=()=>{try{return typeof TMLang!=='undefined'&&TMLang.get()==='en'?'en':'ko'}catch(e){return 'ko'}};
  function tyTell(){try{document.dispatchEvent(new CustomEvent('tm-types'))}catch(e){}}
  function tyPut(next,push){TY=next;try{localStorage.setItem(TY_KEY,JSON.stringify(next))}catch(e){}tyTell();
    if(push&&typeof TYPES.pusher==='function')try{TYPES.pusher({types:next})}catch(e){}}
  function tyEdit(f){const cur=ty(),next={at:Date.now(),list:cur.list.map(x=>({...x,subs:x.subs.map(s=>({...s}))}))};if(f(next.list)===false)return false;const c=tyClean(next);if(!c)return false;tyPut(c,true);return true}
  /* a group's hue sits inside its axis's band, spread by its place (as the planner's inner disc always did) */
  const subView=(x,s,i)=>({id:s.id,name:s.name,h:x.h+(i-(x.subs.length-1)/2)*24,axis:x.id});
  const tyView=x=>x&&{id:x.id,name:x.name||TY_BUILT[x.id][tyLang()],h:x.h,builtin:true,renamed:!!x.name,prim:basePrim(x.id),subs:x.subs.map((s,i)=>subView(x,s,i))};
  const tyFind=id=>ty().list.find(x=>x.id===id);
  const subFind=id=>{for(const x of ty().list){const i=x.subs.findIndex(s=>s.id===id);if(i>=0)return subView(x,x.subs[i],i)}return null};
  /* the base shapes a type can stand on, with their names (as in the lab's picker), only those the renderer offers as base shapes */
  const TY_NAMES={blob:['구','Sphere'],box:['상자','Box'],pillar:['원기둥','Cylinder'],disc:['원판','Disc'],ring:['고리','Ring'],capsule:['알약','Capsule'],gem:['보석','Gem'],stack:['쌓임','Stack'],flower:['꽃','Flower'],frame:['틀','Frame'],coil:['스프링','Coil']};
  const TYPES={FIXED:TY_FIXED,MIN:3,MAX:3,SUBMAX:TY_SUBMAX,BUILT:TY_BUILT,get SHAPES(){return BASE.map(p=>[p,...(TY_NAMES[p]||[p,p])])},pusher:null,
    /* the three axes in their order, each with its groups */
    list:()=>ty().list.map(tyView),all:()=>ty().list.map(tyView),ids:()=>[...TY_FIXED],
    get:id=>TY_FIXED.includes(id)?tyView(tyFind(id)):null,
    has:id=>TY_FIXED.includes(id),
    name:id=>{if(TY_FIXED.includes(id))return tyView(tyFind(id)).name;const s=subFind(id);if(s)return s.name;return TY_OLD[id]?TY_OLD[id][tyLang()]:null},
    hue:id=>{if(TY_FIXED.includes(id))return tyFind(id).h;const s=subFind(id);return s?s.h:null},
    /* where a task sits now: its axis (one of the three) and its group in that axis, if any. An axis from before that is now a
       group (수업, a type a person made) puts the task in that group; anything unknown goes to 프로젝트 with no group. */
    place(axis,proj){if(TY_FIXED.includes(axis)){const x=tyFind(axis);return {axis,sub:proj&&x.subs.some(s=>s.id===proj)?proj:null}}
      const s=axis?subFind(axis):null;if(s)return {axis:s.axis,sub:s.id};const p=proj?subFind(proj):null;if(p)return {axis:p.axis,sub:p.id};return {axis:'project',sub:null}},
    subs:axis=>{const x=tyFind(axis);return x?tyView(x).subs:[]},
    sub:id=>subFind(id),
    rename(id,name){name=tyText(name);if(!TY_FIXED.includes(id))return false;return tyEdit(L=>{const x=L.find(y=>y.id===id);
      if(!name||name===TY_BUILT[id].ko||name===TY_BUILT[id].en){delete x.name;return}if(L.some(y=>y!==x&&tySame(tyView(y).name,name)))return false;x.name=name})},
    hueSet(id,h){return tyEdit(L=>{const x=L.find(y=>y.id===id);if(!x||!Number.isFinite(+h))return false;x.h=((Math.round(+h)%360)+360)%360})},
    /* groups of similar tasks inside an axis */
    addSub(axis,name){name=tyText(name);if(!name||!TY_FIXED.includes(axis))return null;let id=null;
      const ok=tyEdit(L=>{const x=L.find(y=>y.id===axis);if(x.subs.length>=TY_SUBMAX||x.subs.some(s=>tySame(s.name,name)))return false;
        id='g'+Date.now().toString(36)+Math.floor(Math.random()*36).toString(36);x.subs.push({id,name})});return ok?id:null},
    renameSub(id,name){name=tyText(name);return tyEdit(L=>{for(const x of L){const s=x.subs.find(y=>y.id===id);if(!s)continue;if(!name||x.subs.some(y=>y!==s&&tySame(y.name,name)))return false;s.name=name;return}return false})},
    removeSub(id){return tyEdit(L=>{for(const x of L){const i=x.subs.findIndex(y=>y.id===id);if(i>=0){x.subs.splice(i,1);return}}return false})},
    /* the base shape of a type (the same picks the lab and the device read) */
    setPrim(id,p){if(!BASE.includes(p))return false;const ch=setPicks({[id]:p});if(ch&&typeof TYPES.pusher==='function')try{TYPES.pusher({shapes:{...picks()}})}catch(e){}return ch},
    /* the account's copy (prefs.types) against this browser's: the newer wins. Returns 'took', 'push' (sent when a pusher is set) or ''. */
    merge(remote,pushIt){const r=tyClean(remote),cur=ty();
      if(r&&r.at>cur.at){if(JSON.stringify(r)!==JSON.stringify(cur))tyPut(r,false);else TY=r;return 'took'}
      if(cur.at>0&&(!r||cur.at>r.at)){if(pushIt!==false&&typeof TYPES.pusher==='function')try{TYPES.pusher({types:cur})}catch(e){}return 'push'}return ''},
    fromPlan(p){if(ty().at>0)return false;const v=tyFromPlan(p);if(!v)return false;tyPut(v,false);return true},
    /* the axes are fixed now: older pages that still offer to add, drop or reorder an axis get a no */
    add:()=>null,remove:()=>false,move:()=>false,
    raw:()=>JSON.parse(JSON.stringify(ty())),
    on(fn){if(typeof fn==='function')document.addEventListener('tm-types',fn)}};
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key===TY_KEY){TY=null;tyTell()}});
  if(typeof window!=='undefined')window.TMTypes=TYPES;
  const api={get lock(){return LOCK},set lock(v){LOCK=!!v;try{document.dispatchEvent(new CustomEvent('tm-axes'))}catch(e){}},PRIMS,KIT,CORE,KINDS,SEE,VIEW0,coreOf,sizeOf,fromTask,fromLab,BASE,AX_DEFAULT,basePrim,setPicks,picks:()=>({...picks()}),deformOf,COMBO,FEEL,FACT,MAP0,shapeOf,map:()=>JSON.parse(JSON.stringify(mapState().rows)),mapState:()=>JSON.parse(JSON.stringify(mapState())),mapSig:()=>String(mapState().at),setMap,mergeMap,mapPusher:null,axisBlob,persona:PERSONA,hslHex,types:TYPES,of:(o,kit,live)=>o&&o.lab?fromLab(o,live):fromTask(o,kit||'gloss',live)};
  if(typeof window!=='undefined')window.TMBlob=api;return api})();
