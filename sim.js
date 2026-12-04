// The savings simulator: the same formula as Nuberu's own design.
// Yearly cost the AI takes on = people on the phone x share of their day on calls x share the AI resolves
// x monthly cost of the role x 12. Recovered calls = monthly calls x share lost today.
// Yearly income recovered = recovered calls x average ticket x 12.
const SECTORS = {
  taxi: { name: 'Radiotaxi', lost: 8, model: '1900', ticket: 15 },
  sanit: { name: 'Transporte sanitario', lost: 10, model: '1900', ticket: 40 },
  hosp: { name: 'Hospital/Clínica', lost: 18, model: '2200', ticket: 75 },
  taller: { name: 'Taller/Desguace', lost: 25, model: '2200', ticket: 180 },
  seguro: { name: 'Aseguradora', lost: 12, model: '2200', ticket: 250 },
  otro: { name: 'Otro sector', lost: 15, model: '2200', ticket: 50 },
};

const form = document.getElementById('sim-form');
if (form) {
  const $ = (id) => document.getElementById(id);
  // es-ES leaves four-digit numbers ungrouped (3200); the page groups them all (3.200)
  const num = (v, d = 0) => { const [i, f] = v.toFixed(d).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? `,${f}` : ''); };
  const eur = (v) => `${num(Math.round(v / 100) * 100)} €`;

  const f = { get: (n) => (form.querySelector(`input[name="${n}"]:checked`) || form.querySelector(`input[name="${n}"]`)).value };
  const render = () => {
    const calls = +f.get('calls'), staff = +f.get('staff'), lost = +f.get('lost');
    const phone = +f.get('phone'), ia = +f.get('ia'), cost = +f.get('model');
    const ticket = +f.get('ticket');
    const sector = SECTORS[f.get('sector')] || SECTORS.otro;
    const year = (share) => staff * (phone / 100) * (share / 100) * cost * 12;
    const save = year(ia);
    const fte = staff * (phone / 100) * (ia / 100);
    const rec = (calls * lost) / 100;
    const rev = rec * ticket * 12;

    $('o-calls').textContent = num(calls);
    $('o-staff').textContent = num(staff);
    $('o-lost').textContent = `${lost} %`;
    $('o-phone').textContent = `${phone} %`;
    $('o-ia').textContent = `${ia} %`;
    $('o-ticket').textContent = `${num(ticket)} €`;
    $('o-rev').textContent = eur(rev);
    $('o-total').textContent = eur(save + rev);
    $('o-save').textContent = eur(save);
    $('o-range').textContent = `Entre ${eur(year(Math.max(30, ia - 15)))} y ${eur(year(Math.min(90, ia + 15)))}`;
    $('o-fte').textContent = num(Math.round(fte * 10) / 10, 1);
    $('o-rec').textContent = num(Math.round(rec));

    // the figures the downloadable report (report.js, informe.html) is built from
    form.dataset.sim = JSON.stringify({ sector: sector.name, calls, staff, lost, phone, ia, cost, ticket,
      save, low: year(Math.max(30, ia - 15)), high: year(Math.min(90, ia + 15)), fte, rec, rev });
    $('f-sim').value = `${sector.name}; ${num(calls)} llamadas/mes; ${staff} personas; coste ${num(cost)} €/mes; ` +
      `${lost} % perdidas; ${phone} % jornada al teléfono; ${ia} % resuelve la IA; ahorro ${eur(save)}/año; ` +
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
