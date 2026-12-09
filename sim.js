// The benefit simulator. Voz IA resolves 80 % of the calls, so the yearly saving = people on the phone x the
// share of their day the role spends on calls x 80 % x monthly cost of the role x 12. The share comes from the role:
// a call-centre agent lives on the phone, a receptionist splits the day, technical staff take calls between
// other work (the range shown under the saving). Recovered calls = monthly calls x share lost today.
// Yearly income recovered = recovered calls x average ticket x 12.
const SECTORS = {
  taxi: { name: 'Radiotaxi', lost: 8, model: '1900', ticket: 15 },
  sanit: { name: 'Transporte sanitario', lost: 10, model: '1900', ticket: 40 },
  hosp: { name: 'Hospital/Clínica', lost: 18, model: '2200', ticket: 75 },
  taller: { name: 'Taller/Desguace', lost: 25, model: '2200', ticket: 180 },
  seguro: { name: 'Aseguradora', lost: 12, model: '2200', ticket: 250 },
  otro: { name: 'Otro sector', lost: 15, model: '2200', ticket: 50 },
};

// the role's monthly cost (the chip's value) -> its share of the day on the phone: typical and range, %
const ROLES = {
  1900: { name: 'Teleoperador', phone: 100, low: 90, high: 100 },
  2200: { name: 'Recepción', phone: 60, low: 50, high: 70 },
  2800: { name: 'Personal técnico', phone: 30, low: 20, high: 40 },
};

const IA = 80;   // share of the calls Voz IA resolves on its own, %

const form = document.getElementById('sim-form');
if (form) {
  const $ = (id) => document.getElementById(id);
  // es-ES leaves four-digit numbers ungrouped (3200); the page groups them all (3.200)
  const num = (v, d = 0) => { const [i, f] = v.toFixed(d).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? `,${f}` : ''); };
  const eur = (v) => `${num(Math.round(v / 100) * 100)} €`;
  const whole = (v) => num(Math.round(v));

  // the results count to their new value (450ms, easing out) instead of jumping, so moving a slider
  // reads as cause and effect; under reduced motion they change at once
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const shown = new Map();
  const count = (id, to, fmt) => {
    const el = $(id);
    const from = shown.has(id) ? shown.get(id) : to;
    shown.set(id, to);
    cancelAnimationFrame(el._count);
    if (reduce.matches || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 450);
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) el._count = requestAnimationFrame(step);
    };
    el._count = requestAnimationFrame(step);
  };

  const f = { get: (n) => (form.querySelector(`input[name="${n}"]:checked`) || form.querySelector(`input[name="${n}"]`)).value };
  const render = () => {
    const calls = +f.get('calls'), staff = +f.get('staff'), lost = +f.get('lost');
    const cost = +f.get('model');
    const role = ROLES[cost] || ROLES[2200];
    const phone = role.phone;
    const ticket = +f.get('ticket');
    const sector = SECTORS[f.get('sector')] || SECTORS.otro;
    const year = (share) => staff * (share / 100) * (IA / 100) * cost * 12;
    const save = year(phone);
    // hours of phone work Voz IA takes over each month (160 working hours a month per person)
    const hours = staff * (phone / 100) * (IA / 100) * 160;
    const rec = (calls * lost) / 100;
    const rev = rec * ticket * 12;

    // the slider ends at 100.000: a busier line is "100.000 o más"
    $('o-calls').textContent = calls >= 100000 ? '100.000 o más' : num(calls);
    $('o-staff').textContent = num(staff);
    $('o-lost').textContent = `${lost} %`;
    $('o-ticket').textContent = `${num(ticket)} €`;
    count('o-rev', rev, eur);
    count('o-total', save + rev, eur);
    count('o-save', save, eur);
    $('o-range').textContent = role.low === role.high ? '' : `De ${num(Math.round(year(role.low) / 100) * 100)} a ${eur(year(role.high))}`;
    count('o-hours', hours, whole);
    count('o-rec', rec, whole);

    // the figures the downloadable report (report.js, informe.html) is built from
    form.dataset.sim = JSON.stringify({ sector: sector.name, role: role.name, calls, staff, lost, phone, ia: IA, cost, ticket,
      save, low: year(role.low), high: year(role.high), hours, rec, rev });
    $('f-sim').value = `${sector.name}; ${calls >= 100000 ? '100.000 o más' : num(calls)} llamadas/mes; ${staff} personas; coste ${num(cost)} €/mes; ` +
      `${lost} % perdidas; ${role.name}, ${phone} % de la jornada al teléfono; la IA resuelve el ${IA} %; ahorro ${eur(save)}/año; ` +
      `ticket medio ${num(ticket)} €; ingresos recuperados ${eur(rev)}/año`;
  };

  form.addEventListener('input', (e) => {
    // a new sector brings its own defaults for lost calls, the role and the average ticket
    if (e.target.name === 'sector') {
      const s = SECTORS[e.target.value];
      if (s) {
        form.querySelector('input[name="lost"]').value = s.lost;
        form.querySelector(`input[name="model"][value="${s.model}"]`).checked = true;
        form.querySelector('input[name="ticket"]').value = s.ticket;
      }
    }
    render();
  });
  render();
}
