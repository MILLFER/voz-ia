// The meeting request: "Pedir reunión" opens the dialog; the form posts to its data-endpoint
// (enviar-informe.php, which emails it to Nuberu) and says how it went inside the dialog.
const dialog = document.getElementById('reunion');
const form = dialog?.querySelector('form[data-meet]');

if (dialog && form) {
  const status = form.querySelector('[data-meet-status]');
  const say = (text) => { status.textContent = text; };
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.querySelectorAll('[data-meet-open]').forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    btn.closest('.nav')?.classList.remove('is-open');
    document.body.classList.remove('nav-locked');
    say('');
    dialog.showModal();
    form.querySelector('input:not([type="hidden"])')?.focus();
  }));
  form.querySelector('[data-meet-close]').addEventListener('click', () => dialog.close());
  // a click on the dimmed page around the dialog closes it too
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = [...form.querySelectorAll('input[required], input[type="email"]')];
    let first = null;
    fields.forEach((el) => {
      const v = el.value.trim();
      const bad = (el.required && !v) || (el.type === 'email' && v && !email.test(v));
      el.setAttribute('aria-invalid', String(bad));
      if (bad && !first) first = el;
    });
    if (first) {
      say('Revisa los campos marcados.');
      first.focus();
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    say('Enviando…');
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      say(form.dataset.sent);
      form.reset();
    } catch {
      say(form.dataset.failed);
    } finally {
      button.disabled = false;
    }
  });
}
