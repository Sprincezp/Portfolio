/* SKYVYON STUDIO additions: smooth scroll, nav state, case studies, team, form. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = window.SKYVYON || {}, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const G = window.gsap, motion = !!(G && window.ScrollTrigger) && !still;

/* ---------- smooth scroll and anchors ---------- */
let lenis = null;
if (motion && fine && window.Lenis) {
  lenis = new Lenis({ lerp: .11 });
  lenis.on('scroll', ScrollTrigger.update);
  G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('skip')) return;
  const t = $(a.getAttribute('href')); if (!t) return;
  e.preventDefault();
  const pin = t.closest('.pin-spacer') || t, y = t.id === 'hero' ? 0 : Math.round(pin.getBoundingClientRect().top + scrollY);
  lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
  history.replaceState(null, '', t.id === 'hero' ? location.pathname : '#' + t.id);
  t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true });
});
const links = $$('.nav-links a');
const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && links.forEach(l => l.classList.toggle('now', l.hash === '#' + e.target.id))), { rootMargin: '-45% 0px -50%' });
$$('section[id]').forEach(s => spy.observe(s));

/* ---------- case studies ---------- */
const open = d => { d.showModal(); d.scrollTop = 0; lenis && lenis.stop(); document.body.style.overflow = 'hidden'; };
$$('.case-open').forEach(b => b.onclick = () => open($('#case-' + b.dataset.case)));
$$('.case').forEach(d => {
  d.setAttribute('data-lenis-prevent', '');
  $('.case-x', d).onclick = () => d.close();
  d.addEventListener('close', () => { if (!$('.case[open]')) { document.body.style.overflow = ''; lenis && lenis.start(); } });
  $('[data-next]', d).onclick = e => { const n = $('#case-' + e.currentTarget.dataset.next); d.close(); open(n); };
});

/* ---------- config: team, quotes, WhatsApp ---------- */
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
(C.team || []).forEach(m => {
  const p = el('article', 'pass'), w = el('div', 'pass-img'), i = el('img'), b = el('div', 'pass-b'), d = el('div');
  i.src = m.photo; i.alt = m.name; i.loading = 'lazy'; w.append(i); d.append(el('h3', '', m.name), el('p', '', m.role)); b.append(d); p.append(w, b);
  $('#crew').insertBefore(p, $('.pass-open'));
});
if ((C.testimonials || []).length) {
  C.testimonials.forEach(q => { const f = el('figure'); f.append(el('blockquote', '', q.quote), el('figcaption', '', [q.name, q.role].filter(Boolean).join(', '))); $('.voices-in').append(f); });
  $('#voices').hidden = false;
}
const wa = String(C.whatsapp || '').replace(/\D/g, '');
const waUrl = t => `https://wa.me/${wa}?text=${encodeURIComponent(t)}`;
if (wa) $$('[data-wa]').forEach(n => { n.hidden = false; const a = n.matches('a') ? n : $('a', n); if (a) a.href = waUrl('Hi Skyvyon Studio, I would like to talk about a project.'); });

/* ---------- form ---------- */
const form = $('#form'), note = $('#note');
const rules = { fn: v => v.trim() ? '' : 'Please add your name.', fe: v => /^\S+@\S+\.\S{2,}$/.test(v.trim()) ? '' : 'Please enter an email we can reply to, like name@company.com.', fm: v => v.trim().length > 9 ? '' : 'Tell us a little more, one sentence is enough.' };
const check = id => { const i = $('#' + id), m = rules[id](i.value); $(`#${id}-e`).textContent = m; i.setAttribute('aria-invalid', !!m); i.setAttribute('aria-describedby', id + '-e'); return !m; };
Object.keys(rules).forEach(id => $('#' + id).addEventListener('input', e => e.target.getAttribute('aria-invalid') === 'true' && check(id)));
form.addEventListener('submit', async e => {
  e.preventDefault(); note.textContent = '';
  const bad = Object.keys(rules).filter(id => !check(id)); if (bad.length) return $('#' + bad[0]).focus();
  const d = new FormData(form), need = d.getAll('need').join(', ') || 'Not sure yet';
  const text = `Hi Skyvyon Studio,\n\n${d.get('message').trim()}\n\nServices: ${need}\nName: ${d.get('name').trim()}\nEmail: ${d.get('email').trim()}`;
  const by = e.submitter && e.submitter.value;
  if (by === 'wa' && wa) { window.open(waUrl(text), '_blank', 'noopener'); note.textContent = 'WhatsApp is opening with your message ready to send.'; return; }
  if (C.formEndpoint) {
    const b = $('[value=mail]', form); b.disabled = true; note.textContent = 'Sending...';
    try { const r = await fetch(C.formEndpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; note.textContent = 'Sent. We will reply to your email.'; form.reset(); }
    catch { note.textContent = `That did not send. Please email us at ${C.email}.`; }
    b.disabled = false; return;
  }
  location.href = `mailto:${C.email}?subject=${encodeURIComponent('Project enquiry: ' + need)}&body=${encodeURIComponent(text)}`;
  note.textContent = `Your email app should open with the message ready. If it does not, write to ${C.email}.`;
});

/* ---------- team cards slide in ---------- */
if (motion) G.from('.pass', { y: 90, rotate: 5, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: .12, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.crew', start: 'top 82%', refreshPriority: -5 } });
window.SKY = { motion, lenis };
})();
