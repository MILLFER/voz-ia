// The demo buttons: [data-listen] plays a recording, [data-call] dials the demo number. Until the
// client's files and number exist, the buttons say so in the note beside them instead of failing silently.
let toastTimer;
const note = (el, text) => {
  const box = el.closest('.wrap')?.querySelector('[data-note]');
  if (box) { box.textContent = text; return; }
  if (!text) return;
  // no note beside the button (the header's): a short toast at the foot of the screen
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('p');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.textContent = text;
  requestAnimationFrame(() => toast.classList.add('is-on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 4000);
};

// one click handler for every [data-listen], so a button added later (the case's diagram) plays too
const audios = new WeakMap();
let playing = null;
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-listen]');
  if (!btn) return;
  const label = (btn.dataset.label ??= btn.lastChild.textContent);
  let audio = audios.get(btn);
  if (!audio) {
    audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('ended', () => { btn.lastChild.textContent = label; playing = null; });
    audios.set(btn, audio);
  }
  if (playing === audio) {
    audio.pause();
    btn.lastChild.textContent = label;
    playing = null;
    return;
  }
  if (playing) playing.pause();
  if (!audio.src) audio.src = btn.dataset.listen;
  try {
    await audio.play();
    playing = audio;
    btn.lastChild.textContent = 'Pausar';
    note(btn, '');
  } catch {
    note(btn, 'La grabación estará disponible muy pronto.');
  }
});

document.querySelectorAll('[data-call]').forEach((link) => {
  const tel = link.dataset.tel.trim();
  if (tel) {
    link.href = `tel:${tel}`;
    return;
  }
  link.addEventListener('click', (e) => {
    e.preventDefault();
    note(link, 'El número de prueba estará disponible muy pronto. Mientras, descarga tu informe en el simulador.');
  });
});

// the case's diagram: the real call's play button hangs on its Voz IA node. The diagram draws itself
// after load and again on resize, so the button goes back whenever the node is a new one.
const casePanel = document.querySelector('[data-case-call]');
if (casePanel) {
  const place = () => {
    const core = casePanel.querySelector('.dg-node--core, .dg-node--core-pill');
    if (!core || core.querySelector('.dg-play')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dg-play';
    btn.dataset.listen = casePanel.dataset.caseCall;
    btn.innerHTML = '<svg class="play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8z"/></svg>Escuchar llamada real';
    core.append(btn);
  };
  new MutationObserver(place).observe(casePanel, { childList: true, subtree: true });
  place();
}

// the floating header tightens once the page leaves the top
const scrolled = () => document.documentElement.classList.toggle('nav-scrolled', scrollY > 10);
addEventListener('scroll', scrolled, { passive: true });
scrolled();
