/* ============================================================
   SKYVYON STUDIO — main.js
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
   Segment A — "spark"  : light and liquid opening, crossfading into B (18 frames)
   Segment B — "frame"  : perfume / headphones / watch product shoot (226 frames)
------------------------------------------------- */
const BRAND_FRAMES = 18;
const PRODUCT_FRAMES = 226;
const TOTAL_FRAMES = BRAND_FRAMES + PRODUCT_FRAMES;
const framePath = (i) => i < BRAND_FRAMES
  ? `assets/frames/spark_${String(i+1).padStart(4,'0')}.webp`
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
  /* still loading? show the closest earlier frame instead of freezing */
  let img = null;
  for(let k = index; k >= 0 && !img; k--){ const f = images[k]; if(f && f.complete && f.naturalWidth) img = f; }
  if(!img) return;
  const cw = canvas.width, ch = canvas.height;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = cw / ch;
  // Landscape screens: full-bleed cover. Portrait: 55% of the height, so the
  // product reads at a comfortable size, with feathered top and bottom edges.
  const portrait = cr < 1;
  const s = portrait ? ch * .55 / img.naturalHeight : Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s, dx = (cw - dw) / 2, dy = (ch - dh) / 2;
  ctx.clearRect(0,0,cw,ch);
  ctx.drawImage(img, dx, dy, dw, dh);
  if(portrait){
    const g = ctx.createLinearGradient(0, dy, 0, dy + dh);
    g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.22,'#000'); g.addColorStop(.78,'#000'); g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
  }
}
function loadFrame(i){
  return new Promise((resolve) => {
    if(images[i]){ resolve(); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { loadedCount++; if(i === 0 || i <= seq.frame) drawFrame(seq.frame); resolve(); };
    img.onerror = () => resolve();
    img.src = framePath(i);
    images[i] = img;
  });
}

/* phase label per frame range */
const phases = [
  { name:'SPARK',       from:0,                       to:BRAND_FRAMES-1 },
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

function initSequence(){
  resizeCanvas();
  /* the intro never waits longer than this, however slow the network is */
  const ready = () => introFinish();
  const watchdog = setTimeout(ready, 3000);
  const priority = [0,1,2,3,4,5, BRAND_FRAMES, BRAND_FRAMES+1, BRAND_FRAMES+2];
  let i = 6;
  function loadBatch(){
    const batchEnd = Math.min(i + 10, TOTAL_FRAMES);
    const jobs = [];
    for(; i < batchEnd; i++) jobs.push(loadFrame(i));
    Promise.all(jobs).then(() => {
      introProgress(loadedCount / 20);
      if(i < TOTAL_FRAMES) (window.requestIdleCallback ? requestIdleCallback(loadBatch) : setTimeout(loadBatch, 50));
    });
  }
  const first = priority.map((n) => loadFrame(n).then(() => introProgress(loadedCount / 20)));
  Promise.race([Promise.all(first), new Promise((r) => setTimeout(r, 3000))]).then(loadBatch);

  const check = setInterval(() => {
    if(loadedCount >= 20){ clearInterval(check); clearTimeout(watchdog); ready(); }
  }, 100);

  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: '+=320%',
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

/* ---------------- Intro: "the coronation" ----------------
   Gold seam draws -> crest rises out of blur with a shine pass -> SKYVYON letters
   settle -> roles cycle while the counter follows real frame loading ->
   screen splits open along the seam into the hero. */
const intro = { shown:0, target:0, minDone:false, loaded:false, finished:false, tl:null };
function introProgress(r){ intro.target = Math.max(intro.target, Math.min(1, r)); if(r >= 1) intro.loaded = true; }
function introStart(){
  if(prefersReduced){ intro.minDone = true; return; }
  const tl = gsap.timeline({ defaults:{ ease:'power3.out' }, onComplete:() => { intro.minDone = true; introMaybeExit(); } });
  intro.tl = tl;
  tl.to('#ldBar', { scaleX:1, duration:1.1, ease:'power4.inOut' })
    .fromTo('.ld-crest img', { yPercent:110, scale:1.25, filter:'blur(14px) drop-shadow(0 0 0 rgba(0,0,0,0))' },
      { yPercent:0, scale:1, filter:'blur(0px) drop-shadow(0 0 26px rgba(232,184,80,.35))', duration:1.2, ease:'expo.out' }, '-=.55')
    .to('.ld-shine', { xPercent:200, duration:1.1, ease:'power2.inOut' }, '-=.55')
    .fromTo('.ld-word span', { yPercent:105, opacity:0 }, { yPercent:0, opacity:1, duration:.9, stagger:.06, ease:'expo.out' }, '-=1.05')
    .fromTo('.ld-word', { letterSpacing:'1.1em' }, { letterSpacing: window.innerWidth < 600 ? '.26em' : '.38em', duration:1.4, ease:'expo.out' }, '<')
    .from('.ld-foot > *', { opacity:0, y:20, duration:.8, stagger:.1 }, '-=1');
  const roles = gsap.utils.toArray('.ld-roles span');
  const rtl = gsap.timeline({ repeat:-1, delay:1.2 });
  roles.forEach((r) => {
    rtl.fromTo(r, { yPercent:110 }, { yPercent:0, duration:.35, ease:'power3.out' })
       .to(r, { yPercent:-110, duration:.35, ease:'power3.in' }, '+=.3');
  });
  intro.roles = rtl;
}
function introTick(){
  if(intro.finished) return;
  const goal = intro.loaded ? 1 : intro.target * .99;
  intro.shown += (goal - intro.shown) * .08;
  if(goal - intro.shown < .002) intro.shown = goal;
  if(ldNum) ldNum.textContent = String(Math.round(intro.shown * 100)).padStart(3,'0');
  if(intro.shown >= 1) introMaybeExit();
}
gsap.ticker.add(introTick);
function introFinish(){ intro.loaded = true; intro.target = 1; introMaybeExit(); }
function introMaybeExit(){
  if(intro.finished || !intro.minDone || !intro.loaded || intro.shown < 1) return;
  intro.finished = true;
  gsap.ticker.remove(introTick);
  if(ldNum) ldNum.textContent = '100';
  const done = () => { if(intro.roles) intro.roles.kill(); loader.classList.add('done'); loader.style.display = 'none'; };
  if(prefersReduced){ gsap.to(loader, { opacity:0, duration:.4, onComplete:() => { done(); playIntro(); } }); return; }
  const tl = gsap.timeline({ onComplete:done });
  tl.to('.ld-stage', { scale:1.08, opacity:0, filter:'blur(8px)', duration:.6, ease:'power2.in' })
    .to('.ld-foot', { opacity:0, y:20, duration:.4, ease:'power2.in' }, '<')
    .to('#ldBar', { scaleY:3, opacity:1, duration:.2 }, '-=.15')
    .to('.ld-top', { yPercent:-100, duration:1.1, ease:'expo.inOut' }, '+=.05')
    .to('.ld-bot', { yPercent:100, duration:1.1, ease:'expo.inOut' }, '<')
    .to('.ld-seam', { opacity:0, duration:.5 }, '<.2')
    .call(playIntro, null, '<.35')
    .fromTo('#hero-canvas-wrap', { scale:1.18 }, { scale:1, duration:1.6, ease:'expo.out', clearProps:'transform' }, '<');
}
introStart();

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
    if(isLight){ root.removeAttribute('data-theme'); localStorage.setItem('skyvyon-theme','dark'); }
    else{ root.setAttribute('data-theme','light'); localStorage.setItem('skyvyon-theme','light'); }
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

/* ---------------- Redesign: dossier, showcase, lab, services, process, finale ---------------- */
function initRedesign(){
  /* 01 — carved wordmark: split into letters, rise in, orange fill scrubs with scroll */
  const word = document.querySelector('.carved-word');
  if(word){
    const text = word.textContent;
    word.innerHTML = [...text].map(c => `<span class="ch">${c}</span>`).join('');
    if(!prefersReduced){
      gsap.from(word.querySelectorAll('.ch'), {
        yPercent:110, rotate:8, opacity:0, stagger:.06, duration:1.1, ease:'power4.out',
        scrollTrigger:{ trigger:word, start:'top 85%' }
      });
    }
    gsap.fromTo(word, { '--fill':'0%' }, {
      '--fill':'100%', ease:'none',
      scrollTrigger:{ trigger:'.dossier', start:'top 60%', end:'40% 40%', scrub:.8 }
    });
  }

  /* dossier collage: each card drifts at its own depth */
  if(!prefersReduced){
    gsap.utils.toArray('.dossier-board [data-depth]').forEach((el) => {
      const d = parseFloat(el.dataset.depth) || 0;
      gsap.to(el, { yPercent: d * -120, ease:'none',
        scrollTrigger:{ trigger:'.dossier-board', start:'top bottom', end:'bottom top', scrub:true } });
    });
    gsap.from('.dossier-board > *', {
      opacity:0, y:80, scale:.92, stagger:.09, duration:1.1, ease:'power3.out',
      scrollTrigger:{ trigger:'.dossier-board', start:'top 75%' }
    });
  }

  /* 02 — bento cards rise in */
  gsap.utils.toArray('.bento-card').forEach((el, i) => {
    gsap.fromTo(el, { opacity:0, y: prefersReduced ? 0 : 60 }, {
      opacity:1, y:0, duration:1, delay:(i % 3) * .08, ease:'power3.out',
      scrollTrigger:{ trigger:el, start:'top 90%' }
    });
  });

  /* 03 — pinned horizontal showcase (desktop only) */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (min-height: 561px)', () => {
    const pin = document.querySelector('.showcase-pin');
    const track = document.querySelector('.showcase-track');
    if(!pin || !track) return;
    const bar = document.querySelector('.sc-bar');
    const cur = document.querySelector('.sc-current');
    const panels = gsap.utils.toArray('.sc-panel');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(), ease:'none',
      scrollTrigger:{
        trigger:pin, pin:true, scrub:.8, start:'top top', end: () => '+=' + dist(),
        invalidateOnRefresh:true, anticipatePin:1, refreshPriority:-1,
        onUpdate:(self) => {
          if(bar) bar.style.transform = `scaleX(${self.progress})`;
          if(cur){
            const mid = window.innerWidth / 2;
            let idx = 0;
            panels.forEach((p, i) => { if(p.getBoundingClientRect().left < mid) idx = i; });
            cur.textContent = String(idx + 1).padStart(2, '0');
          }
        }
      }
    });
    panels.forEach((p) => {
      const ghost = p.querySelector('.sc-ghost');
      if(ghost) gsap.fromTo(ghost, { xPercent:40 }, { xPercent:-40, ease:'none',
        scrollTrigger:{ trigger:p, containerAnimation:tween, start:'left right', end:'right left', scrub:true } });
    });
  });

  /* 04 — lab: columns drift at different speeds */
  if(!prefersReduced){
    gsap.utils.toArray('.lab-item[data-speed]').forEach((el) => {
      const s = parseFloat(el.dataset.speed) || 1;
      gsap.fromTo(el, { y: (s - 1) * 300 }, { y: (1 - s) * 300, ease:'none',
        scrollTrigger:{ trigger:'.lab-grid', start:'top bottom', end:'bottom top', scrub:true } });
    });
    gsap.fromTo('.lab-word', { xPercent:-62 }, { xPercent:-38, ease:'none',
      scrollTrigger:{ trigger:'.lab', start:'top bottom', end:'bottom top', scrub:true } });
  }

  /* 05 — sticker sheet slaps in */
  gsap.from('.sheet', { rotate:-6, y:100, opacity:0, duration:1.2, ease:'power3.out',
    scrollTrigger:{ trigger:'.sheet', start:'top 85%' } });

  /* 06 — services: image follows the cursor over each row */
  const float = document.querySelector('.svc-float');
  if(float && !isTouch){
    const img = float.querySelector('img');
    const xTo = gsap.quickTo(float, 'x', { duration:.6, ease:'power3' });
    const yTo = gsap.quickTo(float, 'y', { duration:.6, ease:'power3' });
    document.querySelectorAll('.svc').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        const src = row.dataset.img;
        if(src && img.getAttribute('src') !== src){
          img.style.display = '';
          img.onerror = () => { img.style.display = 'none'; };
          img.src = src;
        }
        gsap.to(float, { opacity:1, scale:1, rotate:-4, duration:.5, ease:'power3.out' });
      });
      row.addEventListener('mouseleave', () => gsap.to(float, { opacity:0, scale:.6, rotate:0, duration:.4 }));
      row.addEventListener('mousemove', (e) => { xTo(e.clientX + 40); yTo(e.clientY); });
    });
  }
  gsap.utils.toArray('.svc').forEach((el) => {
    gsap.fromTo(el, { opacity:0, x: prefersReduced ? 0 : -60 }, { opacity:1, x:0, duration:1, ease:'power3.out',
      scrollTrigger:{ trigger:el, start:'top 90%' } });
  });

  /* 07 — stacking process cards shrink slightly as the next one lands */
  if(!prefersReduced){
    const cards = gsap.utils.toArray('.pcard');
    cards.forEach((card, i) => {
      if(i === cards.length - 1) return;
      gsap.to(card, { scale:.94, filter:'brightness(.75)', ease:'none',
        scrollTrigger:{ trigger:cards[i + 1], start:'top 85%', end:'top 30%', scrub:true } });
    });
  }

  /* 08 — finale headline lines rise */
  if(!prefersReduced){
    gsap.from('.finale-title .fl', { yPercent:60, opacity:0, stagger:.12, duration:1.1, ease:'power4.out',
      scrollTrigger:{ trigger:'.finale-title', start:'top 85%' } });
    gsap.fromTo('.finale-bg', { scale:1.15 }, { scale:1, ease:'none',
      scrollTrigger:{ trigger:'#contact', start:'top bottom', end:'bottom bottom', scrub:true } });
  }

  const resort = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
  window.addEventListener('load', resort);
  setTimeout(resort, 1500);
}
initRedesign();

/* ---------------- Motion layer: progress, word reveals, velocity tickers, spotlight ---------------- */
function initMotionLayer(){
  /* top scroll progress */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden','true');
  document.body.appendChild(bar);
  gsap.to(bar, { scaleX:1, ease:'none', scrollTrigger:{ start:0, end:'max', scrub:.3 } });

  /* word-mask reveal on the big poster headings (keeps <em>/<br>, readable by screen readers) */
  const heads = document.querySelectorAll('.split-head h2, .sc-intro h2, .proc-side h2, .sheet-head h2, .sc-outro p');
  heads.forEach((h) => {
    if(h.dataset.splitDone) return;
    h.dataset.splitDone = '1';
    if(/^H[1-6]$/.test(h.tagName)) h.setAttribute('aria-label', h.innerHTML.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim());
    const frag = document.createDocumentFragment();
    [...h.childNodes].forEach((n) => {
      if(n.nodeType === 3){
        n.textContent.split(/(\s+)/).forEach((part) => {
          if(!part) return;
          if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden','true');
          const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
          w.appendChild(wi); frag.appendChild(w);
        });
      } else if(n.nodeName === 'BR'){
        frag.appendChild(n.cloneNode());
      } else {
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden','true');
        const wi = document.createElement('span'); wi.className = 'wi'; wi.appendChild(n.cloneNode(true));
        w.appendChild(wi); frag.appendChild(w);
      }
    });
    h.textContent = ''; h.appendChild(frag);
    gsap.killTweensOf(h); gsap.set(h, { opacity:1, y:0 });
    if(prefersReduced) return;
    gsap.from(h.querySelectorAll('.wi'), {
      yPercent:115, rotate:4, duration:1.1, ease:'power4.out', stagger:.07,
      scrollTrigger:{ trigger:h, start:'top 85%' }
    });
  });

  if(prefersReduced) return;

  /* tickers: speed up / reverse / lean with scroll velocity */
  const bands = gsap.utils.toArray('.ticker-band');
  const anims = bands.map((b) => b.querySelector('.ticker-track').getAnimations()[0]).filter(Boolean);
  const base = bands.map((b) => gsap.getProperty(b, 'rotate') || 0);
  let settle;
  ScrollTrigger.create({
    start:0, end:'max',
    onUpdate:(self) => {
      const v = self.getVelocity();
      const rate = gsap.utils.clamp(-6, 6, 1 + v / 450);
      anims.forEach((a) => { a.playbackRate = Math.abs(rate) < 1 ? (rate < 0 ? -1 : 1) : rate; });
      const skew = gsap.utils.clamp(-6, 6, v / -260);
      bands.forEach((b) => gsap.to(b, { skewY:skew, duration:.4, ease:'power2.out', overwrite:'auto' }));
      clearTimeout(settle);
      settle = setTimeout(() => {
        anims.forEach((a) => { a.playbackRate = 1; });
        bands.forEach((b) => gsap.to(b, { skewY:0, duration:.8, ease:'elastic.out(1,.5)' }));
      }, 160);
    }
  });

  /* image clip-path reveals */
  gsap.utils.toArray('.lab-item, .bento-card.img-slot, .d-desk, .d-studio').forEach((el) => {
    gsap.fromTo(el, { clipPath:'inset(110% -15% -15% -15%)' }, {
      clipPath:'inset(-15% -15% -15% -15%)', duration:1.3, clearProps:'clipPath', ease:'power4.inOut',
      scrollTrigger:{ trigger:el, start:'top 88%' }
    });
  });

  /* tool stickers pop in */
  gsap.from('.sticker-cloud li', {
    scale:0, rotate:() => gsap.utils.random(-30, 30), duration:.9, ease:'elastic.out(1,.5)', stagger:.06,
    clearProps:'transform', scrollTrigger:{ trigger:'.sticker-cloud', start:'top 88%' }
  });

  /* process numbers count with a flick */
  gsap.utils.toArray('.pc-n').forEach((n) => {
    gsap.from(n, { yPercent:60, opacity:0, duration:.9, ease:'power3.out', scrollTrigger:{ trigger:n, start:'top 85%' } });
  });

  if(isTouch) return;

  /* bento spotlight + tilt */
  document.querySelectorAll('.bento-card:not(.b-tools)').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100) + '%');
      card.style.setProperty('--my', (y * 100) + '%');
      gsap.to(card, { rotateY:(x - .5) * 8, rotateX:(.5 - y) * 8, transformPerspective:900, duration:.5, ease:'power2.out' });
    });
    card.addEventListener('mouseleave', () => gsap.to(card, { rotateX:0, rotateY:0, duration:.8, ease:'elastic.out(1,.5)' }));
  });

  /* magnetic pills */
  document.querySelectorAll('.sheet-cta, .sc-gh, .sc-copy a.vlink').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x:(e.clientX - r.left - r.width/2) * .3, y:(e.clientY - r.top - r.height/2) * .4, duration:.4, ease:'power2.out' });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { x:0, y:0, duration:.6, ease:'elastic.out(1,.4)' }));
  });
}
initMotionLayer();
/* paragraphs cannot carry an aria-label, so their split words stay readable */
document.querySelectorAll('.sc-outro p .w').forEach((w) => w.removeAttribute('aria-hidden'));

/* manifesto banner: scale-settle on scroll + one gold shine pass */
(function(){
  const m = document.querySelector('.manifesto');
  if(!m) return;
  ScrollTrigger.create({ trigger:m, start:'top 80%', once:true, onEnter:() => m.classList.add('shine') });
  if(prefersReduced) return;
  gsap.fromTo(m, { clipPath:'inset(12% 8% 12% 8% round 22px)', opacity:.4 }, {
    clipPath:'inset(0% 0% 0% 0% round 22px)', opacity:1, ease:'power3.out', duration:1.4,
    scrollTrigger:{ trigger:m, start:'top 85%' }
  });
  gsap.fromTo(m.querySelector('img'), { scale:1.12 }, { scale:1, ease:'none',
    scrollTrigger:{ trigger:m, start:'top bottom', end:'bottom top', scrub:true } });
})();
