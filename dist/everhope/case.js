(() => {
  const page = document.querySelector('.case');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  page.querySelectorAll('[data-lit]').forEach(el => {
    const text = el.textContent; el.textContent = '';
    text.split(/(\s+)/).forEach(t => {
      if (!t.trim()) { el.append(t); return; }
      const w = document.createElement('span'); w.className = 'word'; w.textContent = t; el.append(w);
    });
  });
  const words = [...page.querySelectorAll('.word')];
  // logotype breakdown: the page scrolls, the camera moves
  const geo = page.querySelector('[data-geo]'), panel = geo.querySelector('.geo-panel'), svg = geo.querySelector('svg');
  const lines = [...geo.querySelectorAll('.geo-copy p')], guides = [...svg.querySelectorAll('.g')], labels = [...svg.querySelectorAll('text')];
  const circles = [...svg.querySelectorAll('.c')], arcs = [...svg.querySelectorAll('.a')], rule = svg.querySelector('.h'), seeds = [...svg.querySelectorAll('.seed')];
  const drift = [[60, -46, 60], [84, -10, -40], [70, 34, 80], [120, -40, -60]];
  const ease = t => t * t * (3 - 2 * t);
  let step = -1;
  function drawLogo(p) {
    const wide = innerWidth > 760;
    const views = [wide ? [-20, -30, 1130, 460] : [-6, 150, 404, 250], [560, 100, 300, 350], [575, -20, 330, 470], wide ? [-60, -50, 1210, 480] : [-20, -40, 1130, 460]];
    const at = p * 4, now = Math.min(3, Math.floor(at));
    // each step holds, then the camera travels during its last quarter
    const move = now < 3 ? ease(clamp((at - now - .78) / .22)) : 0;
    const a = views[now], b = views[Math.min(3, now + 1)], v = a.map((n, i) => n + (b[i] - n) * move);
    svg.setAttribute('viewBox', v.join(' '));
    const box = svg.getBoundingClientRect(), unit = Math.max(v[2] / box.width, v[3] / box.height) || 1;
    guides.forEach(g => { g.style.strokeWidth = 1.5 * unit; });
    labels.forEach((l, i) => { l.style.fontSize = 15 * unit + 'px'; l.style.opacity = at > 1.3 + i * .12 && at < 2 ? 1 : 0; });
    const draw = (el, t) => { el.style.strokeDashoffset = 1 - clamp(t); };
    draw(rule, at / .3); circles.forEach((c, i) => draw(c, (at - .08 - i * .1) / .3)); arcs.forEach((c, i) => draw(c, (at - 1.05 - i * .15) / .35));
    const fly = reduced.matches ? 0 : 1 - ease(clamp((at - 3) / .7));
    seeds.forEach((s, i) => { const f = at < 3 ? 0 : fly, [x, y, r] = drift[i]; s.style.transform = `translate(${x * f}px,${y * f}px) rotate(${r * f}deg)`; });
    if (now !== step) { step = now; panel.dataset.step = now; lines.forEach((l, i) => { l.classList.toggle('on', i === now); l.setAttribute('aria-hidden', i !== now); }); }
  }
  // voice switcher
  const voice = page.querySelector('[data-voice]'), tabs = [...voice.querySelectorAll('[role=tab]')], said = voice.querySelector('#v-panel');
  const pairs = [['Patients must adhere to their scheduled visit time.', 'We reduce stress. Less waiting, less confusion, more clarity.'],
    ['For all inquiries regarding chemotherapy cycles, please refer to the administrative office.', 'You\u2019re not alone. We\u2019re here to help you focus on what matters most.'],
    ['We know how exhausting cancer can be. We understand exactly what you\u2019re going through.', 'We don\u2019t just provide treatment. We help you shape your path.']];
  const say = i => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    said.setAttribute('aria-labelledby', 'v' + i); said.classList.add('swap');
    setTimeout(() => { said.children[0].textContent = '"' + pairs[i][0] + '"'; said.children[1].textContent = '"' + pairs[i][1] + '"'; said.classList.remove('swap'); }, reduced.matches ? 0 : 180);
  };
  tabs.forEach((t, i) => { t.addEventListener('click', () => say(i)); t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0; if (d) { e.preventDefault(); const n = (i + d) % 3; say(n); tabs[n].focus(); } }); });
  // screening drive: scrolling walks through the campaign, the buttons jump to a stage (Meta ads has two scenes: videos, then statics)
  const drive = page.querySelector('[data-drive]'), scenes = [...drive.querySelectorAll('.scene')], stages = [...drive.querySelectorAll('.drive-nav button')], flip = page.querySelector('[data-flip]');
  let scene = 0;
  const showScene = n => { if (n === scene) return; scene = n; scenes.forEach((s, i) => s.classList.toggle('on', i === n)); stages.forEach((b, i) => i === Math.max(0, n - 1) ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); };
  stages.forEach((b, i) => b.addEventListener('click', () => { const r = drive.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * ([0, 2, 3][i] + .4) / 4, behavior: reduced.matches ? 'auto' : 'smooth' }); }));
  // things that play once wait until they are properly in view, not at the bottom edge; anything already scrolled past plays too
  let waiting = [];
  const arrive = (el, fn) => waiting.push([el, fn]);
  const arrivals = h => { waiting = waiting.filter(([el, fn]) => { const r = el.getBoundingClientRect(); if (!r.height || r.top + Math.min(r.height / 2, h * .25) > h * .72) return true; fn(); return false; }); };
  // figures start at zero and count up
  const countUp = (box, ms) => {
    if (reduced.matches) return;
    const nums = [...box.querySelectorAll('[data-n]')], put = p => nums.forEach(n => { n.textContent = Math.round(n.dataset.n * (1 - (1 - p) ** 3)); });
    nums.forEach(n => { const whole = n.closest('dd, strong'); whole.setAttribute('role', 'img'); whole.setAttribute('aria-label', whole.textContent); });
    put(0);
    arrive(box, () => { const t0 = performance.now(), tick = t => { const p = clamp((t - t0) / ms); put(p); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  };
  page.querySelectorAll('[data-count]').forEach(box => countUp(box, 1600));
  const dock = document.querySelector('.dock');
  const links = [...dock.querySelectorAll('a')];
  const chapters = links.map(a => page.querySelector('[data-chapter="' + a.dataset.to + '"]'));
  // the burden: a dandelion with one seed per person in 100
  const burden = page.querySelector('[data-burden]'), clock = burden.querySelector('.clock'), picks = [...burden.querySelectorAll('.burden-nav button')];
  const spread = Array.from({ length: 100 }, (_, i) => {
    const a = (i * 137.508) % 360, r = 262 * Math.sqrt((i + 12) / 112), rad = (a - 90) * Math.PI / 180;
    const at = (d, turn = 0, fx = 320, fy = 300) => `${(fx + d * Math.cos(rad + turn)).toFixed(1)} ${(fy + d * Math.sin(rad + turn)).toFixed(1)}`;
    const x = 320 + r * Math.cos(rad), y = 300 + r * Math.sin(rad);
    return { a, d: `M${at(26)}L${at(r)}` + [-1.05, -.55, 0, .55, 1.05].map(t => `M${at(r)}L${at(17, t, x, y)}`).join('') };
  }).sort((p, q) => p.a - q.a);
  clock.innerHTML = '<path class="stem" d="M320 326C326 470 300 600 330 760"/><g class="head">' + spread.map((s, k) => `<path style="--k:${k}" d="${s.d}"/>`).join('') + '<circle cx="320" cy="300" r="13" fill="#cf0337"/></g>';
  const dots = [...clock.querySelectorAll('.head path')], big = burden.querySelector('p[data-big]'), line = burden.querySelector('p[data-say]');
  let picked = -1, tour;
  const pick = i => {
    if (i === picked) return; picked = i; const b = picks[i];
    picks.forEach((p, k) => p.setAttribute('aria-pressed', k === i)); dots.forEach((d, k) => d.classList.toggle('hit', k < +b.dataset.litN));
    [[big, b.dataset.big], [line, b.dataset.say]].forEach(([el, text]) => { el.textContent = text; el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); });
  };
  picks.forEach((b, i) => b.addEventListener('click', () => { clearInterval(tour); pick(i); }));
  const seen = (el, fn, threshold) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { threshold }); o.observe(el); };
  // it plays through once, then stays where it is; choosing a figure stops it
  arrive(clock, () => { pick(0); if (!reduced.matches) tour = setInterval(() => { if (picked === picks.length - 1) clearInterval(tour); else pick(picked + 1); }, 3200); });
  const peaks = page.querySelector('[data-draw]'); [...peaks.children].forEach((li, k) => li.style.setProperty('--k', k));
  arrive(peaks, () => peaks.classList.add('drawn'));
  // digital: one dot per page, carousels to choose from, and the old site drifting past as the page scrolls
  const field = page.querySelector('[data-field]');
  field.querySelectorAll('.dots').forEach(d => [...d.children].forEach((x, k) => x.style.setProperty('--k', k)));
  arrive(field.querySelector('ol'), () => field.classList.add('grown'));
  countUp(field.querySelector('.field-head'), 1600);
  const deckBox = page.querySelector('[data-decks]'), deckTabs = [...deckBox.querySelectorAll('.burden-nav button')], decks = [...deckBox.querySelectorAll('.deck')];
  deckTabs.forEach((b, i) => b.addEventListener('click', () => { deckTabs.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); decks.forEach((x, k) => { x.hidden = k !== i; }); decks[i].querySelector('.strip').scrollLeft = 0; }));
  const pans = [...page.querySelectorAll('[data-pan]')], site = page.querySelector('[data-site]');
  page.querySelector('.tally').innerHTML = Array.from({ length: 60 }, (_, i) => i === 37 ? '<i class="in"></i>' : '<i></i>').join('');
  const divides = [...page.querySelectorAll('[data-divide]')];
  let queued = false;
  function render() {
    queued = false;
    if (!page.offsetParent && !page.getClientRects().length) return;
    const h = innerHeight, line = h * .62;
    arrivals(h);
    if (!reduced.matches) {
      words.forEach(w => {
        const r = w.getBoundingClientRect();
        const p = clamp((line - r.top - r.left / innerWidth * 72) / 105);
        const grey = Math.round(200 - 165 * p);
        w.style.color = `rgb(${grey},${grey},${grey})`;
      });
    }
    divides.forEach(d => d.style.setProperty('--p', reduced.matches ? 1 : clamp((h * .95 - d.getBoundingClientRect().top) / (h * .6)).toFixed(4)));
    const g = geo.getBoundingClientRect();
    if (g.top < h && g.bottom > 0) drawLogo(clamp(-g.top / (g.height - h)) * .9999);
    const d = drive.getBoundingClientRect();
    if (d.top < h && d.bottom > 0) showScene(Math.min(3, Math.floor(clamp(-d.top / (d.height - h)) * 4)));
    // the opening screen holds while the devices arrive, then both pages scroll
    const w = site.getBoundingClientRect();
    if (!reduced.matches && w.top < h && w.bottom > 0) { const p = clamp((h * .3 - w.top) / (h * .55)); pans.forEach(x => { x.firstElementChild.style.transform = `translateY(${-(x.firstElementChild.offsetHeight - x.offsetHeight) * p}px)`; }); }
    const f = flip.getBoundingClientRect();
    flip.classList.toggle('done', f.top + f.height / 2 < h * .5);
    const first = chapters[0].getBoundingClientRect().top, end = page.querySelector('.numbers').getBoundingClientRect().top;
    const visible = first < h * .7 && end > h * .3;
    dock.classList.toggle('visible', visible); dock.inert = !visible;
    let now = 0; chapters.forEach((c, i) => { if (c.getBoundingClientRect().top < h * .5) now = i; });
    links.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); chapters[i].scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' }); }));
  page.querySelectorAll('[data-strip]').forEach(box => {
    const strip = box.querySelector('.strip'), [prev, next] = box.querySelectorAll('.arrows button');
    const step = d => strip.scrollBy({ left: d * (strip.firstElementChild.offsetWidth + (parseFloat(getComputedStyle(strip).columnGap) || 0)), behavior: reduced.matches ? 'auto' : 'smooth' });
    const edges = () => { prev.disabled = strip.scrollLeft < 8; next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8; box.querySelector('.arrows').style.visibility = prev.disabled && next.disabled ? 'hidden' : ''; };
    prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1));
    strip.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });
    strip.addEventListener('scroll', edges, { passive: true }); addEventListener('resize', edges); new ResizeObserver(edges).observe(strip); edges();
  });
  // carousels: slides swipe through the phone, and it shows the first swipes itself until someone takes over
  page.querySelectorAll('.feed').forEach((feed, n) => {
    const strip = feed.querySelector('.strip'), slides = [...strip.children], pips = feed.querySelector('.pips');
    pips.innerHTML = slides.map(() => '<i></i>').join('');
    const place = () => {
      const pitch = slides[1].offsetLeft - slides[0].offsetLeft; if (!pitch) return;
      const at = strip.scrollLeft / pitch;
      slides.forEach((s, i) => { s.style.setProperty('--z', 1 - .14 * Math.min(1, Math.abs(i - at))); pips.children[i].className = i === Math.round(at) ? 'on' : ''; });
    };
    strip.addEventListener('scroll', place, { passive: true }); new ResizeObserver(place).observe(strip); place();
    if (n || reduced.matches) return;
    let timer, left = 2; const stop = () => clearInterval(timer);
    seen(feed, () => { timer = setInterval(() => { strip.scrollBy({ left: slides[1].offsetLeft - slides[0].offsetLeft, behavior: 'smooth' }); if (!--left) stop(); }, 1900); }, .7);
    ['pointerdown', 'wheel', 'keydown', 'focusin'].forEach(e => deckBox.addEventListener(e, () => { left = 0; stop(); }, { passive: true }));
  });
  const picture = document.querySelector('#picture'), shown = picture.querySelector('img');
  page.querySelectorAll('.zoom').forEach(b => b.addEventListener('click', () => {
    const img = b.querySelector('img'); shown.src = img.currentSrc || img.src; shown.alt = img.alt; picture.showModal();
  }));
  picture.addEventListener('click', () => picture.close());
  render();
})();
