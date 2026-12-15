// Only injected by preview.py --diagnose. No task data, URLs or cookies.
(()=>{
  const build='__BUILD__', options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'};
  const send=(stage,data={})=>fetch('/_graphics',{...options,method:'POST',
    headers:{'X-Preview':'__TOKEN__','Content-Type':'application/json'},
    body:JSON.stringify({build,stage,...data})}).catch(()=>{});
  window.__tmTaskEvent=send;
  send('open',{browser:navigator.userAgent.match(/Chrom(?:e|ium)\/\d+/)?.[0]});
  let pending='',seen=false,draws=0;
  setInterval(async()=>{
    try{
      const r=await fetch('/_version',options);
      if(!r.ok)return;
      const v=await r.text();
      if(v!==build&&v===pending)location.reload();
      pending=v;
    }catch{}
  },1800);
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
    if(this.id==='live'&&kind==='webgl')this.addEventListener('webglcontextcreationerror',e=>send('creation',{error:e.statusMessage}),{once:true});
    const gl=get.call(this,kind,...args);
    if(seen||this.id!=='live'||kind!=='webgl')return gl;
    seen=true;
    HTMLCanvasElement.prototype.getContext=get;
    if(!gl){send('unavailable');return gl}
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
    send('context',{gpu});
    this.addEventListener('webglcontextlost',()=>send('lost',{draws}));
    const link=gl.linkProgram,draw=gl.drawElements,arrays=gl.drawArrays;
    const detach=()=>{
      for(const [key,fn] of inspect)gl[key]=fn;
      gl.linkProgram=link;gl.drawElements=draw;gl.drawArrays=arrays;
    };
    // Short diagnostic burst on the public intro only. Discard the scanline
    // locally and report aggregate coverage, never task pixels.
    const sampleCount=new URLSearchParams(location.search).has('scan')?48:1;
    let samples=0,line,coverage=[],levels=[];
    const programs=new WeakMap();
    gl.drawElements=function(...a){
      draws++;const v=draw.apply(gl,a);
      if(sampleCount>1&&draws>84&&draws<=96&&window.__tmIntroVisible?.()){
        const [x,y,w,h]=gl.getParameter(gl.VIEWPORT),row=new Uint8Array(w*4);
        gl.readPixels(x,y+(h>>1),w,1,gl.RGBA,gl.UNSIGNED_BYTE,row);
        const bins=[];
        for(let j=0;j<16;j++){
          let peak=0;
          for(let i=j*w>>4;i<((j+1)*w>>4);i++)peak=Math.max(peak,row[4*i],row[4*i+1],row[4*i+2]);
          bins.push(peak);
        }
        send('layer',{draws,width:w,name:programs.get(gl.getParameter(gl.CURRENT_PROGRAM))+' peaks='+bins.join(','),gl:gl.getError().toString(16)});
      }
      if(samples<sampleCount&&draws>=90&&window.__tmIntroVisible?.()&&!gl.getParameter(gl.FRAMEBUFFER_BINDING)){
          const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
          if(line?.length!==w*4)line=new Uint8Array(w*4);
          gl.readPixels(0,h>>1,w,1,gl.RGBA,gl.UNSIGNED_BYTE,line);
          let lit=0,sum=0;
          for(let i=0;i<line.length;i+=4){
            const value=Math.max(line[i],line[i+1],line[i+2]);
            if(value>12)lit++;
            sum+=value;
          }
          coverage.push(lit);levels.push(Math.round(sum/w));samples++;
          if(samples%16===0||samples===sampleCount){
            send('canvas',{name:'lit='+coverage.join(',')+' mean='+levels.join(','),width:w,gl:gl.getError().toString(16)});
            coverage=[];levels=[];
          }
      }
      if(draws===1){
        gl.finish();
        send('first-draw',{draws,gl:gl.getError().toString(16),lost:gl.isContextLost()});
      }
      return v;
    };
    gl.drawArrays=function(...a){draws++;return arrays.apply(gl,a)};
    const inspect=new Map();
    for(const method of ['texImage2D','framebufferTexture2D','renderbufferStorage','framebufferRenderbuffer','clear']){
      const original=gl[method];
      inspect.set(method,original);
      gl[method]=function(...args){
        const out=original.apply(gl,args);
        if(draws===0){
          const code=gl.getError().toString(16);
          send('buffer',{name:method,gl:code,lost:gl.isContextLost(),width:method==='texImage2D'?args[3]:args[2]});
        }
        return out;
      };
    }
    let count=0;
    gl.linkProgram=function(program){
      const prior=gl.getError().toString(16);
      link.call(gl,program);
      const ok=gl.getProgramParameter(program,gl.LINK_STATUS);
      const shaders=gl.getAttachedShaders(program)||[];
      const src=shaders.map(s=>gl.getShaderSource(s)||'');
      const name=src[0]?.match(/#define SHADER_NAME[ \t]+([^\n]+)/)?.[1]||'unnamed';
      programs.set(program,name);
      const status={name,draws,link:ok?'ok':gl.getProgramInfoLog(program)||'fail',
        gl:prior+'/'+gl.getError().toString(16),lost:gl.isContextLost()};
      for(const s of shaders){
        const key=gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.VERTEX_SHADER?'vs':'fs';
        status[key]=gl.getShaderParameter(s,gl.COMPILE_STATUS)?'ok':gl.getShaderInfoLog(s)||'fail';
      }
      if(++count<=15||!ok)send('link',status);
      if(!ok){
        detach();
        // Repeat the exact failed sources in a fresh context without Three.js.
        setTimeout(()=>{
          const g=document.createElement('canvas').getContext('webgl');
          if(!g)return send('fresh-unavailable');
          for(const ext of ['OES_standard_derivatives','EXT_shader_texture_lod','EXT_frag_depth','WEBGL_draw_buffers'])g.getExtension(ext);
          function check(stage,pair){
            const p=g.createProgram(),result={name};
            for(const [key,type] of [['vs',g.VERTEX_SHADER],['fs',g.FRAGMENT_SHADER]]){
              const s=g.createShader(type);
              g.shaderSource(s,pair[key]);g.compileShader(s);
              result[key]=g.getShaderParameter(s,g.COMPILE_STATUS)?'ok':g.getShaderInfoLog(s)||'fail';
              g.attachShader(p,s);g.deleteShader(s);
            }
            g.linkProgram(p);
            result.link=g.getProgramParameter(p,g.LINK_STATUS)?'ok':g.getProgramInfoLog(p)||'fail';
            result.gl=g.getError().toString(16);
            g.deleteProgram(p);send(stage,result);
          }
          check('fresh-base',{vs:'attribute vec4 p;void main(){gl_Position=p;}',
            fs:'precision mediump float;void main(){gl_FragColor=vec4(1.0);}'});
          const vs=src.find(s=>s.includes('gl_Position')),fs=src.find(s=>s!==vs);
          if(vs&&fs)check('fresh-same',{vs,fs});
          g.getExtension('WEBGL_lose_context')?.loseContext();
        },100);
      }
    };

    // Measure the player's actual render cadence, separately from display refresh.
    let times=[],total=0,low=Infinity,high=0,windowStart=0,windows=0,wasMorph;
    window.__tmFrameSample=(dt,width,target,morph)=>{
      if(wasMorph===morph&&windows>=12)return;
      if(wasMorph!==morph){
        wasMorph=morph;times=[];total=0;low=Infinity;high=0;windowStart=draws;windows=0;
        return;
      }
      times.push(dt);total+=dt;
      low=Math.min(low,width);high=Math.max(high,width);
      if(total<5000||times.length<5)return;
      times.sort((a,b)=>a-b);
      const q=k=>times[Math.ceil(times.length*k)-1].toFixed(1);
      const fps=(1000*times.length/total).toFixed(1);
      send('cadence',{name:morph?'start':'task',width:low+'-'+high+'/'+target,draws:windows<2&&draws>windowStart?(draws-windowStart)/times.length:undefined,
        fps:fps+' fps n='+times.length+' p50='+q(.5)+' p95='+q(.95)+' max='+q(1)+' >=80ms='+times.filter(t=>t>=80).length});
      windowStart=draws;times=[];total=0;low=Infinity;high=0;
      windows++;
    };
    for(const ms of [4000,12000,25000])setTimeout(()=>{
      const info=window.__tmLive?.();
      send('frame',{draws,mode:info?(info.direct?'Lite':'Full'):'pending',width:info?.width,
        fps:document.querySelector('output:not(#live-graphics-status)')?.textContent?.match(/[\d.]+ fps/)?.[0],
        error:document.getElementById('live-graphics-status')?.textContent?.slice(0,300),lost:gl.isContextLost()});
      if(ms===25000)detach();
    },ms);
    return gl;
  };
})();
