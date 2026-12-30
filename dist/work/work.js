(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));

  /* Words darken with the scroll, as on the homepage */
  document.querySelectorAll('[data-text]').forEach(el => {
    const content = el.textContent;
    el.textContent = '';
    content.split(/(\s+)/).forEach(text => {
      if (!text.trim()) { el.append(text); return; }
      const word = document.createElement('span'); word.className = 'word'; word.textContent = text; el.append(word);
    });
  });
  const words = [...document.querySelectorAll('.word')];
  const leadWords = document.querySelectorAll('.lead .word');
  const chat = document.querySelector('.chat');
  let queued = false;
  function render() {
    queued = false;
    const y = Math.max(0, scrollY);
    const line = innerHeight * .8;
    // Read every position first, then write, so the browser lays the page out once.
    const seen = words.map(w => { const r = w.getBoundingClientRect(); return clamp((line - r.top - r.left / innerWidth * 60) / 110); });
    // The headline starts on screen, so it follows the first scroll instead of the reading line.
    leadWords.forEach((w, i) => { seen[i] = clamp((y - i * 14) / 70); });
    // The page can end before the last words reach the line. By the bottom, everything is read.
    const left = document.documentElement.scrollHeight - innerHeight - y;
    if (left < 40) seen.fill(1);
    words.forEach((w, i) => { const grey = Math.round(200 - 165 * seen[i]); w.style.color = `rgb(${grey},${grey},${grey})`; });
    const last = seen[seen.length - 1];
    if (last > .6) chat.classList.add('on'); else if (last < .2) chat.classList.remove('on');
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  addEventListener('scroll', request, {passive:true});
  addEventListener('resize', request);

  /* Each project plays one moment when it is well in view, and again after it has left the screen */
  const projects = [...document.querySelectorAll('[data-moment]')];
  const video = document.querySelector('.nivaan video');
  function play(el) {
    if (el.contains(video)) {
      // If the film can't play, as in an iPhone's Low Power Mode, its finished frame stays up as a still.
      const show = () => el.classList.remove('wait');
      if (reduced.matches) { show(); return; }
      if (video.currentTime) video.currentTime = 0;
      video.play().then(show, () => { video.load(); show(); });
      return;
    }
    el.classList.remove('wait', 'play');
    if (reduced.matches) return;
    void el.offsetWidth;
    el.classList.add('play');
    el.playedAt = performance.now();
  }
  function reset(el) {
    el.classList.remove('play');
    el.classList.toggle('wait', !reduced.matches);
    if (el.contains(video)) video.pause();
  }
  projects.forEach(el => {
    reset(el);
    const picture = el.querySelector('.picture');
    let on = false;
    new IntersectionObserver(([entry]) => {
      if (!on && entry.intersectionRatio >= .55) { on = true; play(el); }
      if (on && !entry.isIntersecting) { on = false; reset(el); }
    }, {threshold:[0, .55]}).observe(picture);
    if (el.contains(video)) return;
    picture.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && on && performance.now() - el.playedAt > 7500) play(el); });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
  render();
})();
