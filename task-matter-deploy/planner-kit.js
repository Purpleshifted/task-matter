/* Task Matter planner kit — loaded by the demo planner (task-matter-demo.vercel.app, also served as /planner on the lab).
 *
 * Puts the person's own chunks from the lab in place of the planner's placeholder renders, by task type.
 *   1. Signed in (same Clerk account as the lab): reads the account's saved records live (/api/kit?me=1).
 *   2. Otherwise a published kit: ?kit=<12-char id> (remembered in localStorage), ?kit=off to go back.
 * Inside one type, each planner task takes the chunk whose task text is closest (character bigrams).
 *
 * The planner only needs three hooks, all optional (it works unchanged without this script):
 *   tok(t,size)  → window.TMKit?.tok(t,size,esc) || <placeholder img>
 *   axis icon    → window.TMKit?.axis(axisId) || tokenURL(...)
 *   window.__tmRender = () => render()   (so the kit can redraw once it has loaded)
 */
(() => {
  const LAB_ORIGIN = 'https://task-matter-psi.vercel.app';
  const LAB = location.origin === LAB_ORIGIN ? '' : LAB_ORIGIN;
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
    get state() { return { source: K.source, signedIn: !!K.user, kinds: K.kit ? Object.fromEntries(Object.entries(K.kit.kinds).map(([k, l]) => [k, l.length])) : {} }; },
  };

  /* ---- loading ---- */
  async function loadPublished(id) {
    const r = await fetch(LAB + '/api/kit?id=' + encodeURIComponent(id)); if (!r.ok) throw new Error(r.status);
    const k = await r.json(); if (!k || !k.kinds) throw new Error('empty'); return k;
  }
  async function loadMine() {
    const token = await K.clerk?.session?.getToken?.(); if (!token) return null;
    const r = await fetch(LAB + '/api/kit?me=1', { headers: { Authorization: 'Bearer ' + token } }); if (!r.ok) return null;
    const k = await r.json(); return k && k.kinds && Object.keys(k.kinds).length ? k : null;
  }
  async function refresh() {
    const q = new URLSearchParams(location.search).get('kit');
    if (q === 'off') store.set('tm-kit-id', null);
    let kit = null, source = null;
    if (K.user && q !== 'off') { try { kit = await loadMine(); if (kit) source = 'account'; } catch {} }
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
      C.addListener(({ user }) => { const was = K.user?.id; K.user = user || null; if ((user?.id || null) !== (was || null)) refresh(); else paint(); });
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
    if (K.clerk && !K.user) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '로그인하면 내 덩어리로'; b.title = '실험실(Task Matter)과 같은 계정이에요';
      b.onclick = () => K.clerk.openSignIn({}); chip.append(b);
    } else if (K.user) {
      const s = document.createElement('span'); s.innerHTML = '<i class="dot"></i> '; s.append(K.source === 'account' ? `내 덩어리 ${K.count}개` : '계정 연결됨 · 아직 저장한 덩어리 없음');
      const out = document.createElement('a'); out.href = '#'; out.textContent = '로그아웃'; out.onclick = e => { e.preventDefault(); K.clerk.signOut(); };
      chip.append(s, out);
    }
    const note = document.getElementById('tm-kitnote');
    if (note) note.innerHTML = K.kit ? `지금은 ${K.source === 'account' ? '내 계정에' : '보내 온 키트에'} 저장된 덩어리가 ${kinds.join('·')} 자리에 들어가 있어요. 그 유형 안에서 할 일 이름이 가장 비슷한 덩어리를 골라요(색·재질은 실험실에서 정한 그대로). <a href="?kit=off${location.hash}">임시 렌더로 보기</a>` : '';
  }

  const start = async () => { paint(); await refresh(); await initAccount(); if (K.user) await refresh(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
