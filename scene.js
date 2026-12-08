// The hero scene: the scroll through the pinned section (0 to 1) drives the phone and the calls around it.
// 0 - .38   one person on one call; the calls around ring and go unanswered
// .38 - .48 Voz IA switches on
// .48 - .78 six calls at once on the screen; every call around turns answered, nearest first
// .80 - .92 the answered calls gather into the phone; the tally reads all answered
// .90 -     the large buttons to hear or call the agent take the tally's place
const scene = document.querySelector('[data-scene]');

if (scene) {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => scene.querySelector(s);
  const $$ = (s) => [...scene.querySelectorAll(s)];

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const calls = $$('.nt');
  const holds = $$('[data-hold]');
  const lines = $$('.ph__calls li');
  const okEl = $('[data-ok]');
  const okLabel = $('[data-ok-l]');
  const missEl = $('[data-miss]');
  const busy = $('[data-busy]');
  const timeA = $('[data-time-a]');
  const sum = $('[data-sum]');
  const live = $('[data-live]');
  const bars = lines.map((li) => {
    const em = li.querySelector('[data-bars]');
    em.innerHTML = '<i></i>'.repeat(5);
    return [...em.children];
  });

  const RING = (i) => 0.02 + i * 0.026;     // when each call starts ringing
  const MISS = 0.045;                         // how long it rings before it is lost
  const ON = 0.38, B = 0.47, DONE = 0.80, GONE = 0.82;
  const HOLD_AT = [0.05, 0.12, 0.19];
  const TOTAL = calls.length + 1;

  // the calls turn answered nearest the phone first
  const near = calls
    .map((el, i) => ({ i, d: Math.hypot(parseFloat(el.style.getPropertyValue('--x')) - 50, parseFloat(el.style.getPropertyValue('--y')) - 50) }))
    .sort((a, b) => a.d - b.d)
    .map((o) => o.i);
  const OK_AT = new Array(calls.length);
  near.forEach((i, k) => { OK_AT[i] = 0.50 + k * 0.022; });

  let speaking = false;
  let last = -1;

  // a phone has no room beside the phone for the calls: they come down over its top as notifications,
  // the newest first, at most three while they ring out and two once Voz IA answers them
  const stacked = matchMedia('(max-width: 639px)');
  const phone = $('.ph');
  function stack(p) {
    if (!stacked.matches) {
      calls.forEach((el) => { el.classList.remove('is-off'); el.style.order = ''; });
      return;
    }
    const live = calls
      .map((el, i) => ({ el, t: Math.max(p >= RING(i) ? RING(i) : -1, p >= OK_AT[i] ? OK_AT[i] : -1) }))
      .filter((e) => e.t >= 0 && !e.el.classList.contains('is-gone'))
      .sort((a, b) => b.t - a.t);
    calls.forEach((el) => el.classList.add('is-off'));
    // a short phone (under 520px) keeps two, so the call on its screen stays in sight
    const room = p >= ON || phone.offsetHeight < 520 ? 2 : 3;
    live.slice(0, room).forEach((e, k) => { e.el.style.order = k; e.el.classList.remove('is-off'); });
  }

  function render(p) {
    if (p === last) return;
    last = p;
    const ia = p >= ON;

    let missed = 0, ok = 1;
    calls.forEach((el, i) => {
      const inn = p >= RING(i);
      const miss = inn && p >= RING(i) + MISS;
      const done = p >= OK_AT[i];
      el.classList.toggle('is-in', inn || done);
      el.classList.toggle('is-miss', miss && !done);
      el.classList.toggle('is-ok', done);
      el.classList.toggle('is-gone', p >= GONE + (near.indexOf(i)) * 0.006);
      if (done) ok++;
      else if (miss) missed++;
      const small = el.querySelector('small');
      const text = done ? `Atendida · ${small.dataset.b}` : miss ? `Llamada perdida · ${small.dataset.a}` : 'Llamada entrante';
      if (small.textContent !== text) small.textContent = text;
    });
    stack(p);
    okEl.textContent = ok;
    okLabel.textContent = ok === 1 ? 'atendida' : 'atendidas';
    missEl.textContent = missed;
    scene.classList.toggle('is-done', ok === TOTAL);

    holds.forEach((h, i) => h.classList.toggle('is-in', p >= HOLD_AT[i]));
    busy.textContent = missed ? `${missed} llamadas sin atender` : '';
    timeA.textContent = mmss(134 + Math.round(60 * span(p, 0, ON)));

    scene.style.setProperty('--zoom', (0.88 + 0.1 * ease(span(p, 0, 0.5))).toFixed(4));
    const on = p < ON ? 0 : p < 0.43 ? span(p, ON, 0.41) : 1 - span(p, 0.45, B);
    scene.style.setProperty('--on', on.toFixed(3));
    scene.classList.toggle('is-b', p >= B);

    lines.forEach((li) => li.classList.toggle('is-done', p >= DONE));
    speaking = p >= B && p < DONE;
    live.textContent = p >= DONE ? 'Todas gestionadas' : '6 llamadas a la vez';
    sum.textContent = `${ok} de ${TOTAL} atendidas · 0 perdidas`;
    sum.classList.toggle('is-in', ok === TOTAL);
    scene.classList.toggle('is-end', p >= 0.9);
  }

  // the six voices on the screen move while their calls are live
  let visible = true;
  function tick(t) {
    bars.forEach((row, r) => row.forEach((b, i) => {
      const v = speaking ? 0.2 + 0.8 * Math.abs(Math.sin(t / 160 + i * 1.1 + r * 2.3) * Math.sin(t / 430 + r)) : 0.15;
      b.style.scale = `1 ${v.toFixed(3)}`;
    }));
    if (visible && !reduce) requestAnimationFrame(tick);
  }

  if (reduce) {
    render(1);
    calls.forEach((el) => el.classList.remove('is-gone'));
    tick(0);
  } else {
    html.classList.add('scene-on');
    const progress = () => {
      const r = scene.getBoundingClientRect();
      const travel = scene.offsetHeight - innerHeight;
      return travel > 0 ? clamp(-r.top / travel) : 0;
    };
    let queued = false;
    const update = () => { queued = false; render(Math.round(progress() * 1000) / 1000); };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    stacked.addEventListener('change', () => { last = -1; queue(); });
    update();
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) requestAnimationFrame(tick);
    }).observe(scene);
    requestAnimationFrame(tick);
  }
}
