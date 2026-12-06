(function () {
  const form = document.getElementById('form');
  const roomSel = document.getElementById('room');
  let rooms = [];

  // ---- Rooms dropdown + photo ----
  fetch('rooms.json', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
    rooms = j.rooms;
    rooms.filter((r) => r.available).forEach((r) => {
      const o = document.createElement('option');
      o.value = r.id; o.textContent = r.label + (r.rent ? ` – $${r.rent}/month` : '');
      roomSel.appendChild(o);
    });
    if (!rooms.some((r) => r.available)) roomSel.options[0].textContent = 'No rooms are currently available';
  }).catch(() => { roomSel.options[0].textContent = 'Could not load rooms – please refresh'; });

  roomSel.addEventListener('change', () => {
    const r = rooms.find((x) => x.id === roomSel.value);
    const fig = document.getElementById('roomPhoto');
    if (!r) { fig.hidden = true; return; }
    const img = document.getElementById('roomImg');
    img.src = `rooms/room-${r.id}.jpg`; img.alt = `Photo of ${r.label}`;
    document.getElementById('roomCap').textContent = r.label;
    fig.hidden = false;
  });

  // ---- Conditional sections ----
  function data() {
    const d = {};
    new FormData(form).forEach((v, k) => { d[k] = v; });
    form.querySelectorAll('input[type=checkbox]').forEach((c) => { d[c.name] = c.checked; });
    return d;
  }
  function syncCond() {
    const d = data();
    document.querySelectorAll('.cond').forEach((el) => {
      const [k, v] = el.dataset.show.split('=');
      el.classList.toggle('on', d[k] === v);
    });
  }

  // ---- Errors ----
  function showErrors(errors) {
    form.querySelectorAll('.err').forEach((n) => n.remove());
    form.querySelectorAll('.invalid').forEach((n) => n.classList.remove('invalid'));
    let first = null;
    Object.keys(errors).forEach((k) => {
      const el = form.elements[k];
      const target = el && (el.length && !el.tagName ? el[0] : el);
      if (!target) return;
      const field = target.closest('.field');
      field.classList.add('invalid');
      const msg = document.createElement('div');
      msg.className = 'err'; msg.textContent = errors[k];
      field.appendChild(msg);
      if (!first) first = target;
    });
    return first;
  }
  function liveRemaining() {
    const dd = data();
    document.getElementById('stayNote').hidden = !AppValidate.shortStay(dd.moveIn, dd.moveOut);
    const n = Object.keys(AppValidate.validate(dd, rooms)).length;
    document.getElementById('remaining').textContent = n ? `${n} required item${n === 1 ? '' : 's'} still to complete` : 'Everything is complete – ready to submit';
  }

  function onEdit(ev) {
    const field = ev.target.closest && ev.target.closest('.field');
    if (field && field.classList.contains('invalid')) {
      field.classList.remove('invalid');
      field.querySelectorAll('.err').forEach((n) => n.remove());
    }
    syncCond(); liveRemaining();
  }
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  document.getElementById('signDate').value = new Date().toISOString().slice(0, 10);
  syncCond(); liveRemaining();

  // ---- Submit ----
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const box = document.getElementById('formError'); box.hidden = true;
    const d = data();
    const errors = AppValidate.validate(d, rooms);
    const first = showErrors(errors);
    if (first) {
      box.textContent = 'Please complete all required fields before submitting.';
      box.hidden = false; first.scrollIntoView({ behavior: 'smooth', block: 'center' }); first.focus && first.focus();
      return;
    }
    const btn = document.getElementById('submit'); btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      const res = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { form.hidden = true; document.getElementById('done').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (j.errors) showErrors(j.errors);
      box.textContent = j.error || 'Something went wrong. Please try again.'; box.hidden = false;
    } catch {
      box.textContent = 'Network error. Please check your connection and try again.'; box.hidden = false;
    }
    btn.disabled = false; btn.textContent = 'Submit application';
  });
})();
