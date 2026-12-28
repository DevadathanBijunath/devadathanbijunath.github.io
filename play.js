const $ = s => document.querySelector(s);

/* RepVerse: race the ninja */
(() => {
  const GOAL = 15, btn = $('#rep'), say = t => $('#fight').textContent = t;
  const A = { out: $('#mine'), n: 0, t: 9 }, B = { out: $('#his'), n: 0, t: 9 };
  let state = 'idle', raf = 0, last = 0, due = 0;
  // Both ninjas are ready-made frames (16 each, 4 across), drawn only when the frame changes.
  const cv = document.createElement('canvas'), FW = 524, FH = 436, TOP = 152, g = cv.getContext('2d'); cv.width = 936; cv.height = 720; let pics = null, shown = '';
  const pose = () => { const f = [A, B].map(p => Math.floor(Math.min(p.t / .34, 1) * 16) % 16), id = f.join(); if (!pics || id === shown) return; shown = id; g.clearRect(0, 0, 936, 720); pics.forEach((m, i) => g.drawImage(m, f[i] % 4 * FW, (f[i] >> 2) * FH, FW, FH, i * (936 - FW), TOP, FW, FH)); };
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); $('#fighters').append(cv); Promise.all(['you', 'ninja'].map(async n => { return createImageBitmap(await (await fetch(`img/racer-${n}.webp`)).blob()); })).then(m => { pics = m; pose(); cv.classList.add('on'); }); }, { rootMargin: '900px' }).observe($('#fighters'));
  const rep = p => { p.n++; p.t = 0; p.out.textContent = p.n; };
  const finish = won => { state = 'done'; const m = A.n, h = B.n; say(won ? `You beat the ninja ${m} to ${h}. Now try it with real push-ups.` : `The ninja got you, ${h} to ${m}. Go again?`); setTimeout(() => { state = 'idle'; btn.textContent = 'Race again'; }, 1100); };
  const tick = t => {
    const dt = Math.min((t - last) / 1000 || 0, .5); last = t; A.t += dt; B.t += dt;
    if (state === 'race' && (due -= dt) <= 0) { rep(B); due = .36 + Math.random() * .2 - (A.n > B.n ? .05 : 0); if (B.n >= GOAL) finish(false); }
    pose(); raf = state === 'race' || A.t < .35 || B.t < .35 ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const press = () => {
    if (state === 'race') { if (A.t < .09) return; rep(A); if (A.n >= GOAL) finish(true); run(); return; }
    if (state !== 'idle') return;
    state = 'count'; for (const p of [A, B]) { p.n = 0; p.out.textContent = 0; }
    ['3', '2', '1'].forEach((s, i) => setTimeout(() => { btn.textContent = s; say('Get ready'); }, i * 600));
    setTimeout(() => { state = 'race'; due = .7; btn.textContent = 'Push!'; say('First to 15 wins. Tap fast!'); run(); }, 1800);
  };
  btn.addEventListener('pointerdown', e => { if (e.button) return; press(); });
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } });
  btn.addEventListener('click', e => { if (e.detail === 0 && !e.pointerType) press(); });
  pose();
})();
