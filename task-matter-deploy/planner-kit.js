/* Task Matter planner kit — loaded by the demo planner (task-matter-demo.vercel.app, also served as /planner on the lab).
 *
 * Puts the person's own chunks from the lab in place of the planner's placeholder renders, by task type.
 *   1. The lab's records in this browser (localStorage, same site): the lab is the demo and never writes to an account.
 *   2. Otherwise an older published kit: ?kit=<12-char id> (read only, remembered in localStorage), ?kit=off to go back.
 * It also carries the sign-in chip: signed in, the planner's App mode (#app) and /tasks save to the account; #demo never does.
 * Inside one type, each planner task takes the chunk whose task text is closest (character bigrams).
 *
 * The planner only needs three hooks, all optional (it works unchanged without this script):
 *   tok(t,size)  → window.TMKit?.tok(t,size,esc) || <placeholder img>
 *   axis icon    → window.TMKit?.axis(axisId) || tokenURL(...)
 *   window.__tmRender = () => render()   (so the kit can redraw once it has loaded)
 */
(() => {
  const LAB_ORIGIN = 'https://task-matter-psi.vercel.app';
  /* served from the page's own site (the lab, or one of its preview deployments): its own /api. Only a page elsewhere calls the lab's site. */
  const OWN_SITE = (() => { try { return new URL(document.currentScript.src).origin === location.origin; } catch { return false; } })();
  const LAB = OWN_SITE || location.origin === LAB_ORIGIN ? '' : LAB_ORIGIN;
  const K = { kit: null, source: null, clerk: null, user: null, count: 0, busy: false };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
  const grams = s => { s = String(s || '').replace(/\s+/g, ''); const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); if (s.length === 1) o.add(s); return o; };
  const sim = (a, b) => { const A = grams(a), B = grams(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.max(1, A.size + B.size - n); };
  const escHTML = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function pick(axis, name) {
    const L = K.kit && K.kit.kinds && K.kit.kinds[axis]; if (!L || !L.length) return null;
    let best = L[0], bs = -1; for (const r of L) { const v = sim(r.task, name); if (v > bs) { bs = v; best = r; } } return best;
  }
  const redraw = () => { try { window.__tmRender && window.__tmRender(); } catch {} paint(); };

  window.TMKit = {
    tok(t, size, esc) { const r = t && pick(t.axis, t.name); if (!r) return null; const e = esc || escHTML;
      return `<img draggable="false" alt="${e(t.name)}" class="kit" title="${e(r.task)}" style="width:${size}px;height:${size}px;object-fit:contain" src="${r.thumb}">`; },
    axis(a) { const r = pick(a, ''); return r ? r.thumb : null; },
    /* the record itself (task, final = the values the lab saved). The pages draw it live from `final`; the saved picture
       (tok, axis above) sits on the lab's own dark ground and is no longer pasted into a page. */
    rec(t) { return (t && pick(t.axis, t.name)) || null; },
    get state() { return { source: K.source, signedIn: !!K.user, kinds: K.kit ? Object.fromEntries(Object.entries(K.kit.kinds).map(([k, l]) => [k, l.length])) : {} }; },
  };

  /* ---- loading ---- */
  async function loadPublished(id) {
    const r = await fetch(LAB + '/api/kit?id=' + encodeURIComponent(id)); if (!r.ok) throw new Error(r.status);
    const k = await r.json(); if (!k || !k.kinds) throw new Error('empty'); return k;
  }
  /* The lab's records in this browser (same origin only): newest six per task type, the transparent chip when there is one. */
  const REC_KEY = 'task-matter:records:v1';
  const KIND_RX = [['classes', /수업|강의|과제|레포트|리포트|시험|퀴즈|읽기\s*자료|lecture|homework/i], ['chores', /빨래|청소|설거지|장보기|분리수거|쓰레기|세탁|요리|화분|이불|욕실|냉장고|필터|집\s*정리/], ['weekly', /주간|회고|이메일|메일|답장|정산|미팅|회의|보고|일정|계획|가계부|예약|연락/]];
  const guessKind = t => { for (const [k, rx] of KIND_RX) if (rx.test(t || '')) return k; return 'project'; };
  function loadLocal() {
    let list = []; try { list = JSON.parse(store.get(REC_KEY) || '[]'); } catch {} if (!Array.isArray(list)) return null;
    const kinds = {};
    for (const r of list.slice().sort((a, b) => (b.at || 0) - (a.at || 0))) {
      const thumb = r && typeof r.task === 'string' && (r.chip || r.thumb); if (!thumb || !/^data:image\//.test(thumb)) continue;
      const k = ['project', 'weekly', 'chores', 'classes'].includes(r.kind) ? r.kind : guessKind(r.task);
      (kinds[k] ||= []); if (kinds[k].length < 6) kinds[k].push({ task: r.task, thumb, family: r.family?.name || null, at: r.at || null, final: r.final && r.final.geo ? r.final : null });
    }
    return Object.keys(kinds).length ? { v: 1, kinds } : null;
  }
  async function refresh() {
    const q = new URLSearchParams(location.search).get('kit');
    if (q === 'off') store.set('tm-kit-id', null);
    let kit = null, source = null;
    if (q !== 'off') { kit = loadLocal(); if (kit) source = 'local'; }
    if (!kit && q !== 'off') {
      const id = (q && /^[A-Za-z0-9]{12}$/.test(q)) ? q : store.get('tm-kit-id');
      if (id) { try { kit = await loadPublished(id); source = 'published'; store.set('tm-kit-id', id); } catch { if (q) store.set('tm-kit-id', null); } }
    }
    K.kit = kit; K.source = source; K.count = kit ? Object.values(kit.kinds).reduce((n, l) => n + l.length, 0) : 0;
    redraw();
  }

  /* ---- account (same Clerk app as the lab; on the lab's /planner the sign-in is already shared) ---- */
  const loadScript = (src, attrs = {}) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v); s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function initAccount() {
    try {
      const cfg = await (await fetch(LAB + '/api/config')).json();
      if (!cfg.auth || !cfg.db || !cfg.clerkPublishableKey) return;
      const pk = cfg.clerkPublishableKey, host = atob(pk.split('_')[2] || '').replace(/\$$/, ''); if (!/^[a-z0-9.-]+$/i.test(host)) return;
      if (!window.Clerk) {
        await loadScript('https://' + host + '/npm/@clerk/ui@1/dist/ui.browser.js');
        await loadScript('https://' + host + '/npm/@clerk/clerk-js@6/dist/clerk.browser.js', { 'data-clerk-publishable-key': pk });
      }
      const C = window.Clerk; if (!C) return;
      if (!C.loaded) await C.load({ ui: { ClerkUI: window.__internal_ClerkUICtor } });
      K.clerk = C; K.user = C.user || null; paint();
      C.addListener(({ user }) => { K.user = user || null; paint(); });
    } catch (e) { console.info('planner account:', e && e.message); }
  }

  /* ---- UI: one chip in the planner's top bar, one line under its notes ---- */
  function ensureUI() {
    let chip = document.getElementById('tm-acct');
    if (!chip) {
      const bar = document.querySelector('.bar'); if (!bar) return null;
      const st = document.createElement('style');
      st.textContent = '#tm-acct{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--dim,#6B7180);margin-left:auto;margin-right:10px}'
        + '#tm-acct button{border:none;background:var(--card,#fff);color:var(--fg,#1B1E25);border-radius:10px;padding:6px 12px;font-weight:600;font-size:12.5px;box-shadow:var(--sh,0 1px 2px rgba(0,0,0,.08));cursor:pointer}'
        + '#tm-acct .dot{width:7px;height:7px;border-radius:50%;background:#7EE0A0;display:inline-block}#tm-acct a{color:inherit}'
        + '#tm-kitnote{display:block;margin-top:6px;color:var(--accent,#5B4FA8)}#tm-kitnote a{color:inherit}';
      document.head.appendChild(st);
      chip = document.createElement('div'); chip.id = 'tm-acct';
      const nav = bar.querySelector('nav'); nav ? bar.insertBefore(chip, nav) : bar.appendChild(chip);
    }
    let note = document.getElementById('tm-kitnote');
    if (!note) { const host = document.querySelector('.note'); if (host) { note = document.createElement('span'); note.id = 'tm-kitnote'; host.appendChild(note); } }
    return chip;
  }
  function paint() {
    const chip = ensureUI(); if (!chip) return;
    const kinds = K.kit ? Object.entries(K.kit.kinds).filter(([, l]) => l.length).map(([k]) => ({ project: '프로젝트', weekly: '주간', chores: '집안일', classes: '수업' }[k] || k)) : [];
    chip.replaceChildren();
    const demo = location.hash === '#demo';
    if (K.clerk && !K.user) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = demo ? '데모 · 이 브라우저에만' : '로그인하면 계정에 저장';
      b.title = '데모는 로그인해도 계정에 저장하지 않아요. 앱 모드와 형태 만들기만 계정에 저장해요.';
      b.onclick = () => K.clerk.openSignIn({}); chip.append(b);
    } else if (K.user) {
      const s = document.createElement('span'); s.innerHTML = '<i class="dot"></i> '; s.append(demo ? '데모 · 계정에 저장하지 않음' : '로그인됨 · 계정에 저장');
      const out = document.createElement('a'); out.href = '#'; out.textContent = '로그아웃'; out.onclick = e => { e.preventDefault(); K.clerk.signOut(); };
      chip.append(s, out);
    }
    const note = document.getElementById('tm-kitnote');
    if (note) note.innerHTML = K.kit ? `지금은 ${K.source === 'local' ? '이 브라우저의 랩 기록에' : '보내 온 키트에'} 저장된 덩어리가 ${kinds.join('·')} 자리에 들어가 있어요. 그 유형 안에서 할 일 이름이 가장 비슷한 덩어리를 골라요(색·재질은 실험실에서 정한 그대로). <a href="?kit=off${location.hash}">임시 렌더로 보기</a>` : '';
  }

  // the lab (another tab) saving or redrawing a record updates the chunks here; the chip follows App/Demo
  addEventListener('storage', e => { if (e.key === REC_KEY) refresh(); });
  addEventListener('hashchange', paint);
  const start = async () => { paint(); await refresh(); await initAccount(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
