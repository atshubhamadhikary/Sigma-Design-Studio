(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.querySelector('#sigma-site');
  root.querySelectorAll('[data-text]').forEach(el => {
    const content = el.textContent;
    el.textContent = '';
    content.split(/(\s+)/).forEach(text => {
      if (!text.trim()) { el.append(document.createTextNode(text)); return; }
      const word = document.createElement('span'); word.className = 'word'; word.textContent = text; el.append(word);
    });
  });
  const words = [...root.querySelectorAll('.word')];
  const specials = [...root.querySelectorAll('[data-special]')];
  const faces = [...root.querySelectorAll('.person')];
  const teamWord = root.querySelector('.team-end .word');
  const crew = root.querySelector('.crew');
  const crewMates = [...crew.querySelectorAll('.mate:not(.mate-photo)')];
  const crewPhotos = [...crew.querySelectorAll('.mate-photo')];
  const reel = root.querySelector('.reel-wrap');
  const spark = root.querySelector('.spark');
  const float = document.querySelector('#sigma-floating');
  const page = root.querySelector('.page');
  let queued = false;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => 1 - (1 - n) ** 3;
  // With reduced motion, things switch state once instead of moving with the scroll.
  const scrub = n => reduced.matches ? (n >= .5 ? 1 : 0) : clamp(n);
  function render() {
    const y = Math.max(0, window.scrollY);
    const h = innerHeight;
    const column = document.querySelector('main').getBoundingClientRect();
    // The reading line starts at the first unread word and settles at 58% of the screen,
    // so the text fills in order from the first scroll instead of jumping ahead on tall screens.
    const restLine = h * .58;
    const firstLine = Math.min(restLine, words[0].getBoundingClientRect().top + window.scrollY);
    const readLine = firstLine + (restLine - firstLine) * clamp(y / Math.max(260, restLine - firstLine));
    const progressAt = (top, left) => (readLine - top - clamp((left - column.left) / column.width) * 72) / 105;
    words.forEach(w => {
      const r = w.getBoundingClientRect();
      const progress = clamp(progressAt(r.top, r.left));
      const grey = Math.round(200 - 165 * progress);
      w.style.color = `rgb(${grey},${grey},${grey})`;
      w.classList.toggle('read', progress > .92);
    });
    specials.forEach(el => {
      const r = el.getBoundingClientRect();
      el.classList.toggle('active', y > 5 && r.top < readLine - 20);
    });
    const teamTop = teamWord.getBoundingClientRect().top;
    faces.forEach(face => face.style.setProperty('--p', scrub(progressAt(teamTop, face.getBoundingClientRect().left)).toFixed(3)));
    // One scroll-driven sequence: the client's team lights up, notices us, we roll in, everyone smiles.
    const t = (readLine - crew.getBoundingClientRect().top + 10) / 260;
    crewMates.forEach((mate, i) => mate.style.setProperty('--on', scrub((t - i * .07) / .2).toFixed(3)));
    crewPhotos.forEach((photo, i) => photo.style.setProperty('--in', ease(scrub((t - .3 - i * .16) / .45)).toFixed(3)));
    crew.style.setProperty('--look', (scrub((t - .22) / .15) - scrub((t - .85) / .12)).toFixed(3));
    crew.style.setProperty('--smile', scrub((t - .6) / .3).toFixed(3));
    // Measured on the wrapper, which never scales. The y factor keeps it quiet until the first scroll.
    const reelIn = scrub(Math.min((h * .82 - reel.getBoundingClientRect().top) / (h * .22), y / 180));
    reel.style.setProperty('--p', reelIn.toFixed(3));
    reel.classList.toggle('revealed', reelIn > .98);
    spark.classList.toggle('revealed', y > 60 && spark.getBoundingClientRect().top < readLine + 20);
    const visible = y > 140;
    float.classList.toggle('visible', visible); float.tabIndex = visible ? 0 : -1;
    queued = false;
  }
  function requestRender() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  addEventListener('scroll', requestRender, { passive:true });
  addEventListener('resize', requestRender);
  document.fonts.ready.then(requestRender);
  const observer = new ResizeObserver(requestRender); observer.observe(page);
  const clientStack = root.querySelector('.client-stack');
  const clientCards = [...clientStack.querySelectorAll('.client-card')];
  const clientName = clientStack.querySelector('.client-name');
  let currentClient = 0;
  let labelTimeout;
  clientStack.addEventListener('click', () => {
    const outgoing = clientCards[currentClient];
    const departure = getComputedStyle(outgoing).transform;
    clientCards.forEach(card => card.getAnimations().forEach(animation => animation.cancel()));
    currentClient = (currentClient + 1) % clientCards.length;
    clientCards.forEach((card, index) => {
      card.dataset.slot = (index - currentClient + clientCards.length) % clientCards.length;
    });
    const name = clientCards[currentClient].dataset.company;
    clientName.textContent = name;
    clientStack.setAttribute('aria-label', `${name}. Show next company`);
    clientStack.classList.add('interacted');
    clearTimeout(labelTimeout);
    labelTimeout = setTimeout(() => clientStack.classList.remove('interacted'), 1400);
    if (!reduced.matches) {
      outgoing.animate([
        {transform:departure, opacity:1, zIndex:4},
        {transform:'translateY(-38px) rotate(-18deg) scale(.9)', opacity:0, zIndex:4, offset:.45},
        {transform:'translateY(-16px) rotate(4deg) scale(.86)', opacity:1, zIndex:1}
      ], {duration:440, easing:'cubic-bezier(.22,.75,.36,1)'});
    }
  });
  if (new URL(location.href).searchParams.get('work') === 'open') location.replace(new URL('work/',location.href));
  const mediaObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    const video = entry.target;
    if (entry.isIntersecting && !reduced.matches && !document.hidden) video.play().catch(() => {}); else video.pause();
  }), {threshold:.15});
  root.querySelectorAll('video').forEach(v => mediaObserver.observe(v));
  function pauseForPreference() { document.querySelectorAll('video').forEach(v => { if (reduced.matches || document.hidden) v.pause(); }); }
  reduced.addEventListener('change', pauseForPreference); document.addEventListener('visibilitychange', pauseForPreference);
  render();
})();
