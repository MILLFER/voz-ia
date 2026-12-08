// The report form under the simulator: once name, company and email are valid, the downloadable report
// (informe.html) opens in a new tab with the visitor's simulation, and the lead is posted to the form's
// data-endpoint (enviar-informe.php, which emails it to Nuberu). system.js checks the fields and shows
// their errors; a relative endpoint is left to this script, so the page never navigates away.
const form = document.querySelector('form[data-report]');
const sim = document.getElementById('sim-form');

if (form) {
  const status = form.querySelector('[data-form-status]');
  const say = (text) => { if (status) status.textContent = text; };
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const valid = () => [...form.querySelectorAll('[required]')].every((el) => el.value.trim() && (el.type !== 'email' || email.test(el.value.trim())));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!valid()) return;
    const data = new FormData(form);
    const payload = {
      nombre: data.get('nombre'), empresa: data.get('empresa'), email: data.get('email'),
      telefono: data.get('telefono') || '', fecha: new Date().toISOString(),
      sim: JSON.parse(sim?.dataset.sim || '{}'),
    };
    const tab = window.open(`informe.html#${encodeURIComponent(JSON.stringify(payload))}`, '_blank');
    if (!tab) say('Tu navegador ha bloqueado la pestaña nueva. Permite las ventanas emergentes de esta web y pulsa otra vez.');

    const endpoint = (form.dataset.endpoint || '').trim();
    if (!endpoint) return;
    const button = form.querySelector('[type="submit"]');
    if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
    try {
      const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      if (tab) say(form.dataset.sent);
      form.reset();
    } catch {
      if (tab) say(form.dataset.failed);
    } finally {
      if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
    }
  });
}

// "Recupera ese dinero" on the result card: the page scrolls to the study form, the name field takes the focus
document.querySelector('[data-go-study]')?.addEventListener('click', () => {
  setTimeout(() => document.getElementById('f-name')?.focus({ preventScroll: true }), 600);
});
