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
   - a shape made in the lab (task.lab = the record's final values) is drawn with the lab's own values (fromLab). */
var TMBlob=(()=>{
  const PRIMS=['blob','pebble','box','pillar','cone','ring','crystal','star','capsule','arch','coil','knot','link','peanut','cluster','ribbed','gem','stack','twistbar','sparkle','burst','flower','frame','honeycomb'];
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
  function fromTask(o,kit,live){const m=o.mind||{},q=k=>Math.max(0,Math.min(1,num(m[k],2)/4));
    const prim=Math.max(0,PRIMS.indexOf(o.shape)),pa=num(o.pa,.5),pb=num(o.pb,.5);
    const twist=o.twist==null?num(o.bend,0):num(o.twist,0),bend=o.twist==null?num(o.bend,0)*.35:num(o.bend,0),taper=num(o.taper,0);
    let ang=.18;if(o.shape==='box')ang=.15+.7*(1-pb);else if(o.shape==='cone'&&pb>.5)ang=.5+.4*pb;else if(o.shape==='gem')ang=.55;
    const axes={angularity:ang,regularity:.62,entanglement:0,porosity:0,texture:.05,
      weight:q('w'),pull:q('a'),tension:q('t'),urgency:q('u'),cohesion:q('o')*.7,
      prim,fold:0,flip:0,twist:Math.min(1,twist*.6),bend:bend*1.1,taper:o.tflip?.5-taper/2:.5+taper/2,stretch:num(o.ratio,.5),facet:kit==='matte'?Math.max(.3,num(o.facet,0)):num(o.facet,0),pa,pb,icon:ICON};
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
    const prim=Math.max(0,PRIMS.indexOf(g.prim));
    const axes={...(L.axes||{}),...m,prim,fold:num(g.fold,0),flip:g.flip?1:0,twist:num(g.twist,0),bend:num(g.bend,0),taper:num(g.taper,.5),stretch:num(g.stretch,.5),facet:num(g.facet,0),pa:num(g.pa,.5),pb:num(g.pb,.5),icon:live?num(g.icon,0):Math.max(num(g.icon,0),ICON)};
    /* live (drawn where it sits, by the lab's renderer): the record's own stage, shadow and blur stay; the cut-out path needs a white ground */
    const ap={gradDots:null,...(L.appearance||{}),...(live?{}:{background:'white',shadow:false,blur:0})};
    delete ap.size;   // the lab's own size (걸릴 것 같음); pages size a token by its minutes
    if(o.hex){ap.color=o.hex;ap.color2=o.hex2&&o.hex2!==o.hex?o.hex2:''}
    if(o.core&&o.core!=='none'&&CORE[o.core])ap.core=CORE[o.core];else if(o.burden!=null)ap.core=CORE[coreOf(o.burden)];
    ap.coreRich=o.burden!=null?true:null;ap.burden=o.burden!=null?+o.burden:null;if(o.lookJ)ap.lookJ=o.lookJ;inner(o,axes,ap);
    return {axes,appearance:ap,yaw:num(o.yaw,VIEW0.yaw)-.55,pitch:num(o.pitch,VIEW0.pitch)+.38,roll:num(o.roll,VIEW0.roll),size:sizeOf(o.mins)}}
  const api={PRIMS,KIT,CORE,KINDS,SEE,VIEW0,coreOf,sizeOf,fromTask,fromLab,of:(o,kit,live)=>o&&o.lab?fromLab(o,live):fromTask(o,kit||'gloss',live)};
  if(typeof window!=='undefined')window.TMBlob=api;return api})();
