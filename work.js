/* Projects: phones lie on a tilted surface; the chosen one stands up in front and the view glides to it.
   All words come from the page itself, so it still reads fine without this script. */
(() => {
  const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches, st = document.querySelector('.stage'), side = st.querySelector('.side'), apps = [...side.querySelectorAll('article')], mod = (a, n) => (a % n + n) % n;
  const SHOTS = apps.flatMap((el, ai) => [...el.querySelectorAll('[data-shot]')].map((li, si) => ({ ai, si, r: +el.dataset.r, src: li.dataset.shot, name: li.querySelector('b').textContent, text: li.querySelector('span').textContent })));
  const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; }, title = a => a.querySelector('h2').textContent, arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const view = el('div', 'view', '<div class="plane"></div>'), plane = view.firstChild, pill = el('div', 'pill', apps.map((a, i) => `<button type="button" data-app="${i}">${title(a)}</button>`).join('')), now = el('div', 'now', '<b></b><p></p>');
  const step = el('div', 'step', `<button type="button" data-go="-1" aria-label="Previous screen">${arrow('M14 6l-6 6 6 6')}</button><button type="button" data-go="1" aria-label="Next screen">${arrow('M10 6l6 6-6 6')}</button>`);
  pill.setAttribute('role', 'group'); pill.setAttribute('aria-label', 'Apps'); now.setAttribute('aria-live', 'polite');
  plane.innerHTML = SHOTS.map(o => `<button type="button" class="ph" style="--r:${o.r}" aria-label="${title(apps[o.ai])}: ${o.name}"><img alt="" decoding="async" draggable="false"></button>`).join('');
  side.append(now, step); st.classList.add('live');
  const ph = [...plane.children], narrow = matchMedia('(max-width:860px)'), dock = () => { if (narrow.matches) st.prepend(pill, view); else { st.prepend(view); side.prepend(pill); } }; dock();
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); ph.forEach((p, i) => p.firstChild.src = SHOTS[i].src); }, { rootMargin: '900px' }).observe(st);
  let at = 0, tx = 0, ty = 0;
  const lay = () => {
    const w = view.clientWidth, h = view.clientHeight, small = narrow.matches, H = small ? 390 : Math.min(620, h * .7), gx = H * .66, gy = H * 1.1, X = small ? w / 2 : w * .67;
    plane.style.transform = `translate3d(${X}px,${h / 2 + (small ? 0 : 6)}px,-260px) rotateX(${34 - ty * 5}deg) rotateZ(${-20 + tx * 5}deg) translate3d(${-SHOTS[at].si * gx}px,0,0)`;
    ph.forEach((p, i) => { const o = SHOTS[i], back = o.ai !== SHOTS[at].ai, on = i === at, x = o.si * gx + (back ? gx * .5 : 0), y = back ? -gy : 0; p.style.setProperty('--h', H + 'px'); p.style.setProperty('--dim', on ? 1 : .42); p.style.transform = `translate3d(${x - H * o.r / 2}px,${y - H / 2}px,0)` + (on ? ` rotateZ(${20 - tx * 5}deg) rotateX(${-34 + ty * 5}deg) rotateY(${-8 + tx * 10}deg) translateZ(260px)` : ''); });
  };
  const go = i => { at = mod(i, SHOTS.length); const o = SHOTS[at]; apps.forEach((a, j) => a.hidden = j !== o.ai); now.children[0].textContent = o.name; now.children[1].textContent = o.text; [...pill.children].forEach((b, j) => b.setAttribute('aria-pressed', j === o.ai)); ph.forEach((p, j) => p.tabIndex = j === at ? 0 : -1); lay(); };
  let x0 = null, moved = false, due = 0;
  view.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
  addEventListener('pointermove', e => {
    if (x0 !== null) { const d = e.clientX - x0; if (Math.abs(d) > 46) { moved = true; go(at + (d < 0 ? 1 : -1)); x0 = e.clientX; } return; }
    if (e.pointerType !== 'mouse' || quiet || due) return; const r = st.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return;
    tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; due = requestAnimationFrame(() => { due = 0; lay(); });
  });
  const up = () => { x0 = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  ph.forEach((p, i) => p.onclick = () => { if (!moved) go(i === at ? at + 1 : i); });
  st.addEventListener('click', e => { const b = e.target.closest('[data-app],[data-go]'); if (b) go(b.dataset.go ? at + +b.dataset.go : SHOTS.findIndex(o => o.ai === +b.dataset.app)); });
  addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], r = st.getBoundingClientRect(); if (d && !e.altKey && !e.metaKey && !e.ctrlKey && r.top < innerHeight * .5 && r.bottom > innerHeight * .5) go(at + d); });
  narrow.addEventListener('change', dock); addEventListener('resize', lay);
  plane.style.transition = 'none'; go(0); plane.offsetWidth; plane.style.transition = '';
})();
