/* ============================================================
   PRINCE — main.js
   Scroll-controlled frame sequence (real rendered 3D brand mark +
   real product footage), GSAP reveals, magnetic hovers, mobile nav.
   No custom cursor, no fake WebGL sketch — every visual is real footage.
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

/* ---------------- Loader ---------------- */
const loader = document.getElementById('loader');
const ldNum = document.getElementById('ldNum');
const ldBar = document.getElementById('ldBar');

/* ---------------- Frame sequence ----------------
   Two real rendered/filmed clips stitched into one scroll story:
   Segment A — "brand"  : 3D chrome logo-mark reveal (120 frames)
   Segment B — "frame"  : perfume / headphones / watch product shoot (226 frames)
------------------------------------------------- */
const BRAND_FRAMES = 120;
const PRODUCT_FRAMES = 226;
const TOTAL_FRAMES = BRAND_FRAMES + PRODUCT_FRAMES;
const framePath = (i) => i < BRAND_FRAMES
  ? `assets/frames/brand_${String(i+1).padStart(4,'0')}.webp`
  : `assets/frames/frame_${String(i - BRAND_FRAMES + 1).padStart(4,'0')}.webp`;

const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d');
const images = new Array(TOTAL_FRAMES);
let loadedCount = 0;
const seq = { frame: 0 };

function resizeCanvas(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
}
function drawFrame(index){
  const img = images[index];
  if(!img || !img.complete || !img.naturalWidth) return;
  const cw = canvas.width, ch = canvas.height;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = cw / ch;
  // Desktop (ir <= cr): true "cover", full-bleed, no letterbox.
  // Mobile/portrait (ir > cr): scaled down to 65% so the product reads at a
  // comfortable size instead of an extreme edge-to-edge zoom; the feathered
  // vignette (see CSS) blends the resulting margin into the backdrop.
  let dw, dh, dx, dy;
  if(ir > cr){ dh = ch * 0.60; dw = ch * 0.60 * ir; dx = (cw - dw) / 2; dy = (ch - dh) / 2; }
  else{ dw = cw; dh = cw / ir; dx = 0; dy = (ch - dh) / 2; }
  ctx.clearRect(0,0,cw,ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}
function loadFrame(i){
  return new Promise((resolve) => {
    if(images[i]){ resolve(); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { loadedCount++; resolve(); };
    img.onerror = () => resolve();
    img.src = framePath(i);
    images[i] = img;
  });
}

/* phase label per frame range */
const phases = [
  { name:'BRAND',       from:0,                       to:BRAND_FRAMES-1 },
  { name:'PERFUME',     from:BRAND_FRAMES,             to:BRAND_FRAMES+74 },
  { name:'HEADPHONES',  from:BRAND_FRAMES+75,          to:BRAND_FRAMES+149 },
  { name:'WATCH',       from:BRAND_FRAMES+150,         to:BRAND_FRAMES+199 },
  { name:'COLLECTION',  from:BRAND_FRAMES+200,         to:TOTAL_FRAMES-1 },
];
const phaseIdx = document.getElementById('phaseIdx');
const phaseName = document.getElementById('phaseName');
function phaseForFrame(i){
  for(let p=0;p<phases.length;p++){ if(i>=phases[p].from && i<=phases[p].to) return p; }
  return phases.length-1;
}

async function initSequence(){
  resizeCanvas();
  const priority = [0,1,2,3,4,5, BRAND_FRAMES, BRAND_FRAMES+1, BRAND_FRAMES+2];
  await Promise.all(priority.map(loadFrame));
  drawFrame(0);

  const pct = Math.round((loadedCount / 40) * 100);
  ldNum.textContent = String(Math.min(99, pct)).padStart(2,'0');
  ldBar.style.width = Math.min(100, pct) + '%';

  let i = 6;
  function loadBatch(){
    const batchEnd = Math.min(i + 10, TOTAL_FRAMES);
    const jobs = [];
    for(; i < batchEnd; i++) jobs.push(loadFrame(i));
    Promise.all(jobs).then(() => {
      const p = Math.round((loadedCount / TOTAL_FRAMES) * 100);
      if(!loader.classList.contains('done')){
        ldNum.textContent = String(Math.min(99,p)).padStart(2,'0');
        ldBar.style.width = Math.min(100,p) + '%';
      }
      if(i < TOTAL_FRAMES) (window.requestIdleCallback ? requestIdleCallback(loadBatch) : setTimeout(loadBatch, 50));
    });
  }
  loadBatch();

  const ready = () => {
    ldNum.textContent = '00';
    gsap.to(loader, {
      opacity: 0, duration: .6, ease:'power2.out', delay:.15,
      onComplete: () => { loader.classList.add('done'); loader.style.display='none'; playIntro(); }
    });
  };
  const watchdog = setTimeout(ready, 2400);
  const check = setInterval(() => {
    if(loadedCount >= 20){ clearInterval(check); clearTimeout(watchdog); ready(); }
  }, 100);

  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: '+=380%',
    scrub: 0.4,
    pin: true,
    onUpdate: (self) => {
      const frameIndex = Math.min(TOTAL_FRAMES-1, Math.round(self.progress * (TOTAL_FRAMES-1)));
      seq.frame = frameIndex;
      drawFrame(frameIndex);
      const p = phaseForFrame(frameIndex);
      phaseIdx.textContent = String(p+1).padStart(2,'0');
      phaseName.textContent = phases[p].name;
    }
  });

  window.addEventListener('resize', () => { resizeCanvas(); drawFrame(seq.frame); });
}

/* ---------------- Hero intro timeline ---------------- */
function playIntro(){
  const tl = gsap.timeline({ defaults:{ ease:'power3.out' } });
  tl.from('.hero-top-row .eyebrow', { opacity:0, y:14, duration:.7, stagger:.1 })
    .from('.hero-headline .line span', { yPercent:120, duration:1, stagger:.12 }, '-=.4')
    .from('.hero-sub p, .hero-meta', { opacity:0, y:16, duration:.8, stagger:.1 }, '-=.5')
    .from('.scroll-cue, .hero-phase-label', { opacity:0, duration:.6 }, '-=.3');
}

/* ---------------- Scroll reveals ---------------- */
function initReveals(){
  gsap.utils.toArray('.reveal-up').forEach((el) => {
    gsap.fromTo(el, { opacity:0, y: prefersReduced ? 0 : 40 }, {
      opacity:1, y:0, duration:1, ease:'power3.out',
      scrollTrigger:{ trigger: el, start:'top 88%', toggleActions:'play none none none' }
    });
  });

  gsap.utils.toArray('.cap-item, .work-item, .service-row, .logo-cell').forEach((el) => {
    if(el.classList.contains('reveal-up')) return;
    gsap.fromTo(el, { opacity:0, y:30 }, {
      opacity:1, y:0, duration:.9, ease:'power3.out',
      scrollTrigger:{ trigger: el, start:'top 92%' }
    });
  });

  const line = document.getElementById('procLineFill');
  if(line){
    gsap.to(line, {
      strokeDashoffset: 0, ease:'none',
      scrollTrigger:{ trigger:'#process', start:'top 70%', end:'bottom 60%', scrub:.6 }
    });
  }

  gsap.utils.toArray('#aboutOrbit, #contactOrbit').forEach((el) => {
    gsap.to(el, { rotation:360, transformOrigin:'50% 50%', repeat:-1, duration:28, ease:'none' });
  });

  /* Work section: scroll-filled "journey" connector line + active step dots */
  gsap.utils.toArray('.journey').forEach((journey) => {
    const fill = journey.querySelector('.j-fill');
    if(fill){
      gsap.to(fill, {
        height:'100%', ease:'none',
        scrollTrigger:{ trigger: journey, start:'top 80%', end:'bottom 55%', scrub:.6 }
      });
    }
    journey.querySelectorAll('.journey-step').forEach((step) => {
      ScrollTrigger.create({
        trigger: step, start:'top 82%',
        onEnter: () => step.classList.add('in-view')
      });
    });
  });

  /* Logo identity grid: each mark draws itself in, stroke by stroke */
  gsap.utils.toArray('.logo-cell').forEach((cell, i) => {
    const shapes = cell.querySelectorAll('svg path, svg circle');
    shapes.forEach((shape) => {
      const len = shape.getTotalLength ? shape.getTotalLength() : 140;
      shape.style.strokeDasharray = len;
      shape.style.strokeDashoffset = prefersReduced ? 0 : len;
    });
    if(prefersReduced) return;
    gsap.to(shapes, {
      strokeDashoffset:0, duration:1.1, ease:'power2.out', delay: i * 0.07,
      scrollTrigger:{ trigger: cell, start:'top 92%' }
    });
  });

  ScrollTrigger.create({
    trigger: 'body', start:0, end: 'max',
    onUpdate: (self) => {
      const track = document.getElementById('marqueeTrack');
      const speed = 32 - Math.min(18, Math.abs(self.getVelocity())/400);
      track.style.animationDuration = speed + 's';
    }
  });
}

/* ---------------- Magnetic hover (subtle, no cursor overlay) ---------------- */
function initMagnetic(){
  if(isTouch || prefersReduced) return;
  document.querySelectorAll('.vlink, .contact-email, .nav-toggle').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width/2) * 0.25;
      const y = (e.clientY - r.top - r.height/2) * 0.35;
      gsap.to(el, { x, y, duration:.4, ease:'power2.out' });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { x:0, y:0, duration:.5, ease:'elastic.out(1,.4)' }));
  });

  document.querySelectorAll('.cap-item, .logo-cell, .work-visual').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
      gsap.to(el, { rotateX:rx, rotateY:ry, transformPerspective:700, duration:.5, ease:'power2.out' });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { rotateX:0, rotateY:0, duration:.6, ease:'power3.out' }));
  });
}

/* ---------------- Nav + mobile menu ---------------- */
function initNav(){
  const toggle = document.getElementById('navToggle');
  const closeBtn = document.getElementById('closeMobile');
  const mobile = document.getElementById('mobileNav');
  toggle.addEventListener('click', () => mobile.classList.add('open'));
  closeBtn.addEventListener('click', () => mobile.classList.remove('open'));
  mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobile.classList.remove('open')));
  document.getElementById('year').textContent = new Date().getFullYear();
}

/* ---------------- Day / night theme toggle ---------------- */
function initTheme(){
  const root = document.documentElement;
  const toggleTheme = () => {
    const isLight = root.getAttribute('data-theme') === 'light';
    if(isLight){ root.removeAttribute('data-theme'); localStorage.setItem('prince-theme','dark'); }
    else{ root.setAttribute('data-theme','light'); localStorage.setItem('prince-theme','light'); }
  };
  ['themeToggle','themeToggleMobile'].forEach((id) => {
    const btn = document.getElementById(id);
    if(btn) btn.addEventListener('click', toggleTheme);
  });
}

/* ---------------- Boot ---------------- */
initNav();
initTheme();
initSequence();
initReveals();
initMagnetic();
