(() => {
  const d = document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const root = d.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sticky offsets follow the real awning height
  const awn = $('.awning');
  const size = () => root.style.setProperty('--awn', awn.offsetHeight + 'px');
  size(); addEventListener('resize', size);
  const roll = () => { root.classList.toggle('scrolled', scrollY > 160 || (root.classList.contains('scrolled') && scrollY > 60)); };
  addEventListener('scroll', roll, { passive: true }); new ResizeObserver(size).observe(awn);

  // Gate: once per session, skipped by any tap, key or scroll
  const gate = $('.gate');
  if (!gate) { try { sessionStorage.setItem('nyls-gate', '1'); } catch (e) {} } // arriving on an inner page: no gate later
  if (gate && !root.classList.contains('no-gate')) {
    root.style.setProperty('--awn-full', awn.getBoundingClientRect().bottom + 'px');
    const end = () => { root.classList.add('no-gate'); root.classList.remove('gating'); ['wheel', 'touchmove', 'keydown'].forEach(e => removeEventListener(e, end)); };
    try { sessionStorage.setItem('nyls-gate', '1'); } catch (e) {}
    gate.addEventListener('click', end); ['wheel', 'touchmove', 'keydown'].forEach(e => addEventListener(e, end, { passive: true }));
    setTimeout(end, 3700);
  }

  // Menu
  const btn = $('.menu-btn'), nav = $('.nav');
  const menu = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; };
  btn.addEventListener('click', () => menu(!nav.classList.contains('open')));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); btn.focus(); } });
  d.addEventListener('click', e => { if (!e.target.closest('.awning')) menu(false); });

  addEventListener('scroll', () => { if (nav.classList.contains('open')) menu(false); }, { passive: true });

  // Phone call bar: only when no other Call button is in view
  const bar = $('.callbar');
  if (bar) {
    const seen = new Set(), typing = () => /INPUT|TEXTAREA|SELECT/.test(d.activeElement?.tagName || '');
    const upd = () => bar.classList.toggle('show', !seen.size && scrollY > 200 && !typing());
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); upd(); }, { rootMargin: '-110px 0px 0px' });
    $$('.call, .foot a[href^="tel"]').forEach(c => { if (!bar.contains(c)) io.observe(c); });
    addEventListener('scroll', upd, { passive: true });
    d.addEventListener('focusin', upd); d.addEventListener('focusout', () => setTimeout(upd, 50));
  }

  // Home: the picture follows the row
  const jobs = $$('.job');
  if (jobs.length) {
    const pics = $$('.job-pics img');
    const show = i => { jobs.forEach((j, n) => j.classList.toggle('on', n === i)); pics.forEach((p, n) => p.classList.toggle('on', n === i)); };
    jobs.forEach((j, i) => { j.addEventListener('pointerenter', () => show(i)); j.addEventListener('focusin', () => show(i)); });
  }

  // Services: one category at a time
  const tabs = $$('.tabs a');
  if (tabs.length) {
    const cats = tabs.map(t => $(t.hash)), bar2 = $('.tabs');
    bar2.querySelector('.wrap').setAttribute('role', 'tablist');
    tabs.forEach((t, i) => { t.setAttribute('role', 'tab'); t.id = 'tab-' + cats[i].id; t.setAttribute('aria-controls', cats[i].id); cats[i].setAttribute('role', 'tabpanel'); cats[i].setAttribute('aria-labelledby', t.id); });
    const pick = (i, move) => {
      tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; cats[n].hidden = n !== i; cats[n].classList.toggle('in', !!move && n === i); });
      const w = bar2.querySelector('.wrap'); const edge = () => bar2.classList.toggle('end', w.scrollLeft + w.clientWidth >= w.scrollWidth - 8); w.onscroll = edge; edge(); w.scrollTo({ left: tabs[i].offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
      if (move) { const y = $('.cats').getBoundingClientRect().top + scrollY - awn.offsetHeight - bar2.offsetHeight; if (scrollY > y) scrollTo({ top: y, behavior: 'auto' }); }
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', t.hash); pick(i, true); });
      t.addEventListener('keydown', e => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const k = (n + tabs.length) % tabs.length; pick(k, true); tabs[k].focus({ preventScroll: true }); });
    });
    const from = () => Math.max(0, tabs.findIndex(t => t.hash === location.hash));
    const hit = location.hash && tabs.some(t => t.hash === location.hash);
    pick(from());
    if (hit) requestAnimationFrame(() => scrollTo({ top: $('.cats').getBoundingClientRect().top + scrollY - awn.offsetHeight - bar2.offsetHeight, behavior: 'auto' }));
    addEventListener('hashchange', () => pick(from(), true));
  }

  // Shop page: today's row in bold, New York time
  const rows = $$('tr[data-day]');
  if (rows.length) { const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'America/New_York' }).format(new Date()); rows.find(r => r.dataset.day === day)?.classList.add('now'); const t = $('tr.now th'); if (t) t.insertAdjacentHTML('beforeend', ' <small>(today)</small>'); }

  // Quote form: checks the fields, never sends
  const form = $('form');
  if (form) {
    const svc = new URLSearchParams(location.search).get('for'), sel = form.elements.service;
    if (svc) [...sel.options].forEach(o => { if (o.text === svc) sel.value = o.value; });
    const msg = { name: 'Please add your name.', phone: 'Please add a phone number with at least 10 digits.', service: 'Please choose one.', email: 'Please add an email like name@example.com.', message: 'Please tell us what you need.', date: 'The shop is closed on weekends. Please pick a coming weekday.' };
    const check = f => { const bad = !f.checkValidity() || (f.name === 'phone' && f.value.replace(/\D/g, '').length < 10); f.setAttribute('aria-invalid', bad); const e = $('#e-' + f.name); if (e) e.textContent = bad ? msg[f.name] : ''; return !bad; };
    const req = ['name', 'phone', 'email', 'service', 'date', 'message'].map(n => form.elements[n]);
    req.forEach(f => f.addEventListener('blur', () => { if (f.value || f.getAttribute('aria-invalid') === 'true') check(f); }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = req.filter(f => !check(f));
      if (bad.length) { $('.done').textContent = ''; bad[0].focus(); setTimeout(() => scrollBy({ top: bad[0].getBoundingClientRect().top - awn.getBoundingClientRect().bottom - 40, behavior: 'auto' }), 60); return; }
      const out = $('.done'); out.textContent = 'This is a prototype, so nothing was sent. On a live site, your request would go straight to the shop.'; out.focus();
    });
    const day = form.elements.date, now = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
    day.min = now;
    day.addEventListener('change', () => { const n = day.value ? new Date(day.value + 'T12:00').getDay() : 1; day.setCustomValidity(n === 0 || n === 6 ? 'weekend' : ''); check(day); });
    // Keep the field and the button above the phone keyboard
    const vv = window.visualViewport, touch = matchMedia('(pointer: coarse)').matches || innerWidth < 641;
    const keep = () => { const a = d.activeElement; if (!touch || !a || !form.contains(a) || /radio|file|submit/.test(a.type)) return;
      const top = awn.getBoundingClientRect().bottom + 36, end = (vv ? vv.offsetTop + vv.height : innerHeight), room = Math.min(end, innerHeight - 340) - 72, r = a.getBoundingClientRect();
      if (r.bottom > room || r.top < top) scrollBy({ top: r.top - top, behavior: 'auto' }); };
    form.addEventListener('focusin', () => setTimeout(keep, 320)); vv?.addEventListener('resize', keep);
  }
})();
