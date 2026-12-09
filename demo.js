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

// "Prueba Voz IA": the demo number comes from <meta name="demo-tel">. A phone dials it. A computer (a mouse
// that hovers) can't, so the button turns lime and shows the number on hover or focus, and copies it on click.
const TEL = (document.querySelector('meta[name="demo-tel"]')?.content || '').trim();
const SOON = 'El número de prueba estará disponible muy pronto. Mientras, descarga tu informe en el simulador.';
const desk = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('[data-call]').forEach((link) => {
  const label = link.querySelector('[data-call-label]');
  const text = label?.textContent;
  if (TEL) link.href = `tel:${TEL.replace(/[^\d+]/g, '')}`;
  const show = (on) => {
    if (!desk.matches || !label) return;
    link.classList.toggle('is-num', on);
    label.textContent = on ? (TEL || 'Muy pronto') : text;
  };
  link.addEventListener('mouseenter', () => show(true));
  link.addEventListener('mouseleave', () => show(false));
  link.addEventListener('focus', () => show(true));
  link.addEventListener('blur', () => show(false));
  link.addEventListener('click', async (e) => {
    if (TEL && !desk.matches) return;   // a phone: the tel: link dials
    e.preventDefault();
    if (!TEL) { note(link, SOON); return; }
    try {
      await navigator.clipboard.writeText(TEL);
      note(link, `Número copiado: ${TEL}. Llámanos desde tu móvil.`);
    } catch {
      note(link, `Llámanos al ${TEL} desde tu móvil.`);
    }
  });
});

// the case's diagram: the real call's play button hangs from the panel itself (outside the diagram, which
// redraws on resize), centred at its top on a laptop and at its foot on a phone
const casePanel = document.querySelector('[data-case-call]');
if (casePanel) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dg-play dg-play--panel';
  btn.dataset.listen = casePanel.dataset.caseCall;
  btn.innerHTML = '<svg class="play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8z"/></svg>Escucha cómo atiende';
  casePanel.append(btn);
}

// the floating header tightens once the page leaves the top, slides away while the page scrolls down
// and comes back on the first scroll up
let lastY = scrollY;
const scrolled = () => {
  const html = document.documentElement;
  const y = scrollY;
  html.classList.toggle('nav-scrolled', y > 10);
  if (y < 120 || y < lastY - 4) html.classList.remove('nav-hidden');
  else if (y > lastY + 4) html.classList.add('nav-hidden');
  if (Math.abs(y - lastY) > 4) lastY = y;
};
addEventListener('scroll', scrolled, { passive: true });
scrolled();
