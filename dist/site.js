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
  const people = root.querySelector('.people');
  const reel = root.querySelector('.reel-wrap');
  const spark = root.querySelector('.spark');
  const float = document.querySelector('#sigma-floating');
  const peopleLinks = [...root.querySelectorAll('.person')];
  const page = root.querySelector('.page');
  let queued = false;
  let lastPeople = false;
  function render() {
    const y = window.scrollY;
    const h = innerHeight;
    const column = document.querySelector('main').getBoundingClientRect();
    const readLine = h * .58;
    words.forEach(w => {
      const r = w.getBoundingClientRect();
      const horizontal = Math.max(0, Math.min(1, (r.left - column.left) / column.width));
      const progress = y < 3 ? 0 : Math.max(0, Math.min(1, (readLine - r.top - horizontal * 72) / 105));
      const grey = Math.round(200 - 165 * progress);
      w.style.color = `rgb(${grey},${grey},${grey})`;
      w.classList.toggle('read', progress > .92);
    });
    specials.forEach(el => {
      const r = el.getBoundingClientRect();
      el.classList.toggle('active', y > 5 && r.top < readLine - 20);
    });
    const p = people.getBoundingClientRect();
    const showPeople = people.contains(document.activeElement) || y > 55 && (p.top < readLine - 40 || lastPeople && y > 90);
    if (showPeople !== lastPeople) {
      people.classList.toggle('revealed', showPeople); people.setAttribute('aria-hidden', String(!showPeople));
      peopleLinks.forEach(link => { link.tabIndex = showPeople ? 0 : -1; });
      lastPeople = showPeople;
    }
    reel.classList.toggle('revealed', y > 60 && reel.getBoundingClientRect().top < h * .76);
    spark.classList.toggle('revealed', y > 60 && spark.getBoundingClientRect().top < readLine + 20);
    const visible = y > 140;
    float.classList.toggle('visible', visible); float.tabIndex = visible ? 0 : -1;
    queued = false;
  }
  function requestRender() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  addEventListener('scroll', requestRender, { passive:true });
  addEventListener('resize', requestRender);
  people.addEventListener('focusin', requestRender);
  people.addEventListener('focusout', requestRender);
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
