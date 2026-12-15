/* tm-i18n.js — English for the lab and the app pages, built by build/i18n/build.py from en.tsv and patterns.tsv. Do not edit tm-i18n.js.
   The pages are written in Korean. When tm-lang is "en" (the same site-wide setting as TMLang), this swaps every Korean text node and
   the placeholder/title/aria-label/alt attributes for their English line, and keeps doing it as the page redraws (MutationObserver).
   Switching back to Korean puts the original text back. Text without an entry stays Korean. Any [data-tm-lang] button toggles the language. */
(()=>{const D=__DICT__,P=__PATTERNS__.map(p=>[new RegExp('^'+p[0]+'$'),p[1]]),K="tm-lang",HAN=/[가-힣]/,
  ATTRS=["placeholder","title","aria-label","alt"],SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1},
  orig=new WeakMap(),wrote=new WeakMap(),aorig=new WeakMap();
  let en=false;
  /* 2026-12-14 (Hesse): the whole site is English only. The setting is pinned to "en" for every page that still reads tm-lang, and no switch is shown. */
  try{localStorage.setItem(K,"en")}catch(_){}
  try{const st=document.createElement("style");st.textContent="#tm-lang,[data-tm-lang],.tm-lang-switch{display:none!important}";(document.head||document.documentElement).appendChild(st)}catch(_){}
  const lang=()=>"en";
  const norm=s=>s.replace(/\s+/g," ").trim();
  function tr(s){const k=norm(s);if(!k||!HAN.test(k))return null;const e=D[k];if(e!=null)return e;
    for(const[re,rep]of P){const m=k.match(re);if(m)return rep.replace(/\$(\d)/g,(_,i)=>{const g=m[i]||"";const t=D[g]!=null?D[g]:tr(g);return t!=null?t:g})}return null}
  const keep=(src,t)=>{const a=src.match(/^\s*/)[0],b=src.match(/\s*$/)[0];return a+t+b};
  function text(n){const p=n.parentNode;if(!p||SKIP[p.nodeName]||(p.closest&&p.closest("[data-no-i18n]")))return;
    const v=n.nodeValue;let src=orig.get(n);if(src!=null&&v!==wrote.get(n)){src=null;orig.delete(n)}
    if(en){const from=src!=null?src:v;if(!HAN.test(from))return;const t=tr(from);if(t==null)return;const out=keep(from,t);if(src==null)orig.set(n,from);wrote.set(n,out);if(v!==out)n.nodeValue=out}
    else if(src!=null){orig.delete(n);if(v!==src)n.nodeValue=src}}
  function attrs(el){if(!el.getAttribute||(el.closest&&el.closest("[data-no-i18n]")))return;let o=aorig.get(el);
    for(const a of ATTRS){const v=el.getAttribute(a);if(v==null)continue;const rec=o&&o[a];
      if(rec&&v!==rec.w){delete o[a]}
      const src=o&&o[a]?o[a].s:null;
      if(en){const from=src!=null?src:v;if(!HAN.test(from))continue;const t=from.includes("\n")?from.split("\n").map(l=>{const x=tr(l);return x!=null?x:l}).join("\n"):tr(from);if(t==null)continue;if(!o){o={};aorig.set(el,o)}o[a]={s:from,w:t};if(v!==t)el.setAttribute(a,t)}
      else if(src!=null){delete o[a];if(v!==src)el.setAttribute(a,src)}}}
  function walk(root){if(!root)return;if(root.nodeType===3){text(root);return}if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
    if(root.nodeType===1){if(SKIP[root.nodeName])return;attrs(root)}
    const w=document.createTreeWalker(root,5);let n;while((n=w.nextNode())){if(n.nodeType===3)text(n);else if(!SKIP[n.nodeName])attrs(n)}}
  let busy=false;
  const mo=new MutationObserver(list=>{if(busy)return;busy=true;try{for(const m of list){if(m.type==="characterData")text(m.target);else if(m.type==="attributes")attrs(m.target);else for(const n of m.addedNodes)walk(n)}}finally{busy=false}});
  function apply(){const want=lang()==="en";if(want===en&&apply.done)return;en=want;apply.done=1;busy=true;try{document.documentElement.lang=en?"en":"ko";walk(document.documentElement)}finally{busy=false}
    for(const b of document.querySelectorAll("[data-tm-lang]"))b.setAttribute("aria-pressed",en?"true":"false")}
  function toggle(){apply()}
  const T=s=>en&&typeof s==="string"?(tr(s)!=null?tr(s):s.split("\n").map(l=>{const t=tr(l);return t!=null?keep(l,t):l}).join("\n")):s;
  const _c=window.confirm,_a=window.alert,_p=window.prompt;window.confirm=m=>_c.call(window,T(m));window.alert=m=>_a.call(window,T(m));window.prompt=(m,d)=>_p.call(window,T(m),d);
  window.TMi18n={t:T,tr,on:()=>en,apply,toggle};
  function start(){apply();mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
    document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tm-lang]");if(b){e.preventDefault();toggle()}});
    document.addEventListener("tm-lang",apply);window.addEventListener("storage",e=>{if(e.key===K)apply()})}
  if(document.documentElement)start();else document.addEventListener("DOMContentLoaded",start)})();
