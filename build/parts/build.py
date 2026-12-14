"""Merge: user's edited Task Matter (their bundle, fur fibres, 5 axes) + mood / geometry / surfaces / research layer."""
import pathlib, sys

HERE = pathlib.Path(__file__).parent
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
out = pathlib.Path(sys.argv[2])
read = lambda n: (HERE / n).read_text(encoding='utf-8')


def swap(s, old, new):
    assert s.count(old) == 1, (old[:90], s.count(old))
    return s.replace(old, new)


def pigment(P, A, B, C, POS):
    """Colour patterns shared by the surface shader and the fur fibres. Contrast pulls the pattern toward its mean colour."""
    return f"""vec3 mp={POS};vec3 pigment;
if({P}>5.5){{float fa=tmF(mp*3.1),fb=tmF(mp*3.1+vec3(5.2,1.3,7.7));
 pigment=mix({A},{B},smoothstep(.42,.58,fa));pigment=mix(pigment,{C},smoothstep(.45,.75,fb)*.7);}}
else if({P}>2.5){{float pat;
 if({P}<3.5){{pat=step(.5,fract(mp.y*3.4+.18*sin(mp.x*2.3+mp.z*1.7)));}}
 else if({P}<4.5){{vec3 mc=fract(mp*3.2)-.5;pat=1.-step(.24,length(mc));}}
 else{{vec3 mg=abs(fract(mp*3.)-.5);pat=step(.43,max(mg.x,max(mg.y,mg.z)));}}
 pigment=mix({A},{B},pat);}}
else{{float wave=sin(mp.x*2.7+mp.y*1.8+sin(mp.z*3.3))*.5+.5;float waveB=sin(mp.z*2.3-mp.y*2.9+mp.x)*.5+.5;
 if({P}>1.5){{wave=smoothstep(.45,.55,wave);waveB=smoothstep(.45,.55,waveB);}}
 pigment=mix({A},{B},wave);pigment=mix(pigment,{C},waveB*.68);
 if({P}<.5)pigment={A};}}
if({P}>.5)pigment=mix(({A}+{B}+{C})/3.,pigment,uContrast);"""


MOOD = """if(uMoodTint>.5){float mLum=dot(pigment,vec3(.299,.587,.114));vec3 mCool=mix(vec3(mLum),vec3(mLum)*vec3(.8,.9,1.12),.55);
vec3 mWarm=clamp(pigment*vec3(1.18,1.,.8)+vec3(.08,.035,0.),0.,1.);
vec3 mTint=uPull<.5?mix(mCool,pigment,uPull*2.):mix(pigment,mWarm,(uPull-.5)*2.);
float mL2=dot(mTint,vec3(.299,.587,.114));mTint=max(mix(vec3(mL2),mTint,1.+.7*max(uPull-.5,0.)),0.);
pigment=mTint;}pigment*=mix(1.,.6,uWeight*uWeight*uMoodTint);"""

s = src
# 1. SDF defaults + new SDF + resolution/primitive pass-through
s = swap(s, 'uh=Object.freeze({angularity:.18,regularity:.7,entanglement:0,porosity:0,texture:.08})',
         'uh=Object.freeze({angularity:.18,regularity:.7,entanglement:0,porosity:0,texture:.08,weight:0,cohesion:0,twist:0,bend:0,taper:.5,stretch:.5,facet:0,pa:.5,pb:.5,icon:0,bulge:.5,lean:0,dent:0,bump:0,fuse:.4})')
a = s.index('function ag(i){'); b = s.index('function ph(i={}){')
s = s[:a] + read('sdf.js') + s[b:]
s = swap(s, 'let b=new ke;return b.setAttribute("position",new he(l,3))', 'if(i.refine&&!(e.icon>.01))tmRefine(n,l,h,o);if(e.icon>.01)tmTaubin(l,h,u,Math.round(2+10*e.icon));if(e.facet>.03)({l,h,p,u}=tmCutMesh(l,h,p,u,e.facet));u=tmCullSpecks(l,u);let b=new ke;return b.setAttribute("position",new he(l,3))')
s = swap(s, 'let n=ag(e),s=hh,', 'e.prim=i.prim|0,e.fold=i.fold|0,e.flip=i.flip?1:0,e.count=Math.max(1,Math.min(6,Math.round(i.count||1))),e.arrange=i.arrange|0;let n=ag(e),s=i.res||hh,')

# 2. Fur fibres share the pattern + mood tint
a = s.index('  vec3 mp=vFurRoot;'); b = s.index('pigment=furPattern<.5?furColorA:pigment;') + len('pigment=furPattern<.5?furColorA:pigment;')
s = s[:a] + pigment('furPattern', 'furColorA', 'furColorB', 'furColorC', 'vFurRoot') + '\n' + MOOD + s[b:]
noise = read('renderer.js').split('var TM_NOISE="')[1].split('";')[0]
s = swap(s, 'uniform float furPattern;', 'uniform float furPattern;uniform float uPull;uniform float uWeight;uniform float uContrast;uniform float uMoodTint;\n' + noise)

# 3. Surface library, renderer
a = s.index('var Fa={'); b = s.index('pg="varying', a)
s = s[:a] + read('defaults.js') + s[b:]
a = s.index('var rl=class{'); b = s.index('window.MatterRenderer=rl;})();')
r = read('look.js') + read('task-blob.js') + read('renderer.js').replace('__PIG_MAIN__', pigment('matterPattern', 'matterColorA', 'matterColorB', 'matterColorC', 'vMatterPosition').replace('`', '')).replace('__MOOD_PIGMENT__', MOOD)
s = s[:a] + r + s[b:]

# 4. CSS, markup, app
s = swap(s, '<!-- Bundled dependency', '<style>\n' + read('extra.css') + '\n</style>\n<!-- Bundled dependency')
a = s.index('<header class="topbar">'); b = s.index('<div class="toast"')
s = s[:a] + read('body.html') + '\n  ' + s[b:]
a = s.index("  <script>(() => {\n  'use strict';"); b = s.index('</script>', a) + len('</script>')
s = s[:a] + '  <script>\n' + read('app.js') + '\n</script>' + s[b:]
s = swap(s, '<meta name="description" content="다섯 가지 형태와 표면의 축을 조절해, 해야 할 일에 나만의 형태를 입혀 보세요.">',
         '<meta name="description" content="마음의 무게와 기하 요소, 다섯 가지 형태 축, 겉과 속의 재질로 하나의 행동에 형태를 입혀 보세요.">')
s = swap(s, 'e.arrange=i.arrange|0;let n=ag(e)', 'e.arrange=i.arrange|0;tmIconAxes(e);let n=ag(e)')
s = swap(s, 'for(let I=0;I<s;I++)c[N+I]=n(I*o-Jn,y,A)}}let l=[]', 'for(let I=0;I<s;I++)c[N+I]=n(I*o-Jn,y,A)}}if(e.icon>.01)tmBlurGrid(c,s,e.icon);let l=[]')

# 5. Keep the original mesher and room scene, and bind their engine names to WebGL 1-capable Three.js.
#    The lab loads it with <script src>, and /tasks + /planner draw their tokens with the same window.MatterRenderer.
a = s.index('<script>(()=>{/**\n * @license'); b = s.index('</script>', a) + len('</script>')
core = s[a + len('<script>'):b - len('</script>')]
assert core.rstrip().endswith('window.MatterRenderer=rl;})();'), core[-80:]
vendor = HERE.parent / 'vendor'
license_text = (vendor / 'three-LICENSE').read_text(encoding='utf-8')
engine = (vendor / 'three-r160.min.js').read_text(encoding='utf-8')
# r160's internal transmission buffer is independent of our scene targets.
# The player samples it with explicit linear taps, so avoid generating a
# half-float mip chain on each frame. 1006 is LinearFilter in r160.
# The minified name D is shadowed by the canvas width in this scope.
transmission = 'generateMipmaps:!0,type:ht.has("EXT_color_buffer_half_float")?V:F,minFilter:O,samples:s?4:0'
assert engine.count(transmission) == 1 and 'D=1006,N=1007,O=1008,F=1009' in engine
engine = engine.replace(transmission,
    'stencilBuffer:!!S.tmDevice,generateMipmaps:!S.tmDevice,type:S.tmDevice?F:ht.has("EXT_color_buffer_half_float")?V:F,minFilter:S.tmDevice?1006:O,samples:s?4:0')
# On VC4, enclosed opaque objects have already been drawn
# into the refraction buffer. Everything is inside the glass.
engine = swap(engine, 'r.length>0&&Kt(r,e,n),s.length>0&&Kt(s,e,n)',
              'r.length>0&&(!S.tmEnclosed||!s.length)&&Kt(r,e,n),s.length>0&&Kt(s,e,n)')
# The default WebGL 1 path rounds 384 down to 256. Our VC4 target uses
# non-mipmapped linear sampling and clamp-to-edge, so it can match the canvas.
engine = swap(engine, 'rt.setSize(he(at.x),he(at.y))',
              'S.tmEnclosed?rt.setSize(Math.min(384,at.x),Math.min(384,at.y)):rt.setSize(he(at.x),he(at.y))')
core = (f'/*!\n{license_text}\n*/\n' + engine + '\n(()=>{\n' + read('webgl1.js')
        + core[core.index('var Da=class extends kn'):])
s = s[:a] + '<script src="/matter-core.js"></script>' + s[b:]
(out.parent / 'matter-core.js').write_text(core, encoding='utf-8', newline='\n')
out.write_text(s, encoding='utf-8', newline='\n')
print('wrote', out, len(s), 'and matter-core.js', len(core))
