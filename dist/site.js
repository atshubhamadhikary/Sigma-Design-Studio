(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.querySelector('#adh-site');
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
  const reel = root.querySelector('.reel-wrap');
  const float = document.querySelector('#adh-floating');
  const page = root.querySelector('.page');
  let queued = false;
  const clamp = n => Math.max(0, Math.min(1, n));

  /* ---------- Service words: each one acts out its craft ----------
     Timed, not tied to scroll. start() plays it, stop() returns it to plain text. */
  const letters = text => [...text].map((ch, i) => `<span class="l" style="--i:${i}">${ch}</span>`).join('');
  const heart = '<path d="M12 21C5 15.500 2 12 2 8a5.500 5.500 0 0 1 10-3 5.500 5.500 0 0 1 10 3c0 4-3 7.500-10 13z"/>';
  const build = {
    strategy: t => letters(t),
    identity: t => `<span class="face">${t}</span>`,
    storytelling: t => `<span class="story-plain">${t}</span><span class="story-hand">${t}</span>` +
      Array.from({length:16}, (_, i) => `<span class="crumb" style="--x:${96 - i * 6}%;--y:${46 + i * 37 % 26}%;--d:${(.3 + i * .045).toFixed(2)}s;--dx:${i * 13 % 22 - 6}px"></span>`).join(''),
    campaigns: t => `${t}<span class="poster">${t}</span>`,
    social: t => `${t}<span class="like"><svg viewBox="0 0 24 24">${heart}</svg><span class="like-count">128</span>` +
      [[-10, .5], [12, .75], [2, 1.05]].map(([x, d]) => `<svg class="floater" viewBox="0 0 24 24" style="--dx:${x}px;--d:${d}s">${heart}</svg>`).join('') + '</span>',
    digital: t => `${letters(t)}<span class="select"><i></i><i></i><i></i><i></i><b></b><svg class="cursor-art" viewBox="0 0 32 40"><path d="M3 2 28 25l-12 1-6 10z" fill="#ff7456" stroke="#a63620" stroke-width="1.2"/></svg></span>`
  };
  const faces = ['ADHMono', 'ADHBebas', 'Georgia, serif', 'ADHHand', 'Inter', 'ADHAbril'];
  const acts = {
    strategy(el, later) {
      const ls = [...el.querySelectorAll('.l')];
      // Lay the letters out again in a shuffled order, using their real widths so none overlap.
      const home = ls.map(l => l.offsetLeft);
      const away = [];
      let cursor = 0;
      [4, 6, 1, 7, 2, 0, 5, 3, 8].forEach(i => { away[i] = cursor; cursor += ls[i].offsetWidth; });
      ls.forEach((l, i) => {
        const far = `${away[i] - home[i]}px`;
        const lift = i % 2 ? '-.2em' : '.16em';
        l.animate([
          {transform:'none', easing:'cubic-bezier(.4,0,.2,1)'},
          {transform:`translate(${far},${lift}) rotate(${i % 2 ? -12 : 10}deg)`, offset:.26},
          {transform:`translate(${far},${lift}) rotate(${i % 2 ? -9 : 7}deg)`, offset:.44, easing:'cubic-bezier(.35,0,.15,1)'},
          {transform:'none'}
        ], {duration:1150 + i * 55});
      });
      later(1550, () => el.classList.add('done'));
    },
    identity(el, later) {
      [0, 1, 2, 3, 4, 0, 1, 5].forEach((f, i, all) => later(120 + i * 125, () => {
        setFace(el, f);
        if (i === all.length - 1) {
          el.classList.add('done');
          el.querySelector('.face').animate([{transform:'scale(1.13)'}, {transform:'none'}], {duration:380, easing:'cubic-bezier(.3,1.6,.5,1)'});
        }
      }));
    },
    storytelling() {}, campaigns() {},
    social(el, later) {
      const count = el.querySelector('.like-count');
      count.textContent = 1;
      for (let i = 1; i <= 24; i++) later(420 + i * 55, () => { count.textContent = Math.round(1 + 127 * (i / 24) ** 2); });
    },
    digital(el, later) {
      const tag = el.querySelector('.select b');
      const box = el.querySelector('.select');
      const measure = () => { tag.textContent = `${Math.round(box.offsetWidth)} × ${Math.round(box.offsetHeight)}`; };
      later(380, () => { el.classList.add('picked'); measure(); });
      later(620, () => el.classList.add('dragging', 'stretched'));
      later(1250, () => el.classList.remove('stretched'));
      for (let t = 640; t < 1760; t += 45) later(t, measure);
      later(1900, () => { el.classList.remove('dragging'); el.classList.add('done'); });
    }
  };
  function setFace(el, index) {
    const face = el.querySelector('.face');
    face.style.fontFamily = index === null ? '' : faces[index];
    face.style.fontSize = '';
    if (index === null) return;
    // Every typeface is scaled to the same width, so the words around it never move.
    face.style.fontSize = `${(parseFloat(el.dataset.width) / face.offsetWidth).toFixed(3)}em`;
  }
  specials.forEach(el => {
    const text = el.textContent;
    const kind = el.dataset.special;
    el.innerHTML = `<span class="sr">${text}</span><span class="fx" aria-hidden="true">${build[kind](text)}</span>`;
    el.style.setProperty('--n', text.length - 1);
    el.timers = [];
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && el.classList.contains('active') && !el.busy) { stop(el); void el.offsetWidth; start(el); } });
  });
  function holdWidths() {
    specials.forEach(el => {
      const kind = el.dataset.special;
      const fx = el.querySelector('.fx');
      if (kind === 'identity' && !el.classList.contains('active')) el.dataset.width = fx.offsetWidth;
      if (kind === 'strategy') {
        fx.style.width = ''; fx.style.fontWeight = 700;
        fx.style.width = `${fx.offsetWidth / parseFloat(getComputedStyle(el).fontSize)}em`;
        fx.style.fontWeight = '';
      }
      if (kind === 'storytelling') {
        const hand = el.querySelector('.story-hand');
        hand.style.fontSize = '';
        hand.style.fontSize = `${(el.querySelector('.story-plain').offsetWidth / hand.offsetWidth).toFixed(3)}em`;
      }
    });
  }
  const finish = {identity: el => setFace(el, 5), digital: el => el.classList.add('picked')};
  const length = {strategy:1650, identity:1500, storytelling:2150, campaigns:950, social:1850, digital:2050};
  function start(el) {
    const kind = el.dataset.special;
    el.classList.add('active');
    if (reduced.matches) { finish[kind]?.(el); el.classList.add('done'); return; }
    el.busy = true;
    const later = (ms, fn) => el.timers.push(setTimeout(fn, ms));
    acts[kind](el, later);
    later(length[kind], () => { el.busy = false; });
  }
  function stop(el) {
    el.timers.forEach(clearTimeout); el.timers = []; el.busy = false;
    el.querySelectorAll('.l,.face').forEach(l => l.getAnimations().forEach(a => { if (!(a instanceof CSSTransition)) a.cancel(); }));
    el.classList.remove('active', 'done', 'picked', 'dragging', 'stretched');
    if (el.dataset.special === 'identity') setFace(el, null);
  }

  /* ---------- Inline objects: the text makes room, then they pop in ---------- */
  const objects = [...root.querySelectorAll('[data-obj]')].map(el => {
    const before = words.filter(w => w.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    return {el, cue: before[before.length - 1], on:false, timer:0};
  });
  // A fast scroll can reach several cues at once. Space the starts out so each one gets its beat.
  let lastStart = 0;
  function myTurn(el) {
    if (el.getBoundingClientRect().bottom < 0) return true;
    const now = performance.now();
    if (now - lastStart < 170 && !reduced.matches) { setTimeout(requestRender, 175 - (now - lastStart)); return false; }
    lastStart = now;
    return true;
  }
  function setObject(o, on) {
    if (on === o.on) return;
    o.on = on;
    clearTimeout(o.timer);
    o.el.classList.toggle('on', on);
    o.el.classList.remove('settled');
    o.el.querySelectorAll('a').forEach(a => { a.tabIndex = on ? 0 : -1; });
    if (on) o.since = performance.now();
    if (on) o.timer = setTimeout(() => o.el.classList.add('settled'), 700);
  }
  objects.forEach(o => o.el.querySelectorAll('a').forEach(a => { a.tabIndex = -1; }));
  // Pointing at a service plays its object again.
  root.querySelectorAll('.offer .story').forEach(row => {
    const inner = row.querySelector('.obj-inner');
    row.addEventListener('pointerenter', e => {
      const o = objects.find(o => o.el.contains(inner));
      if (e.pointerType !== 'mouse' || reduced.matches || !o.on || performance.now() - o.since < 1900) return;
      o.since = performance.now();
      inner.classList.add('again'); void inner.offsetWidth; inner.classList.remove('again');
    });
  });
  // The to-do pile is cleared by the next sentence, "That's where we come in.", but never before it has landed.
  const pile = objects.find(o => o.el.matches('.pile'));
  pile.relief = words.slice(words.indexOf(pile.cue)).find(w => w.textContent === 'in.');
  function clearPile(on) {
    if (on === !!pile.clearing) return;
    clearTimeout(pile.clearing);
    pile.clearing = 0;
    pile.el.classList.remove('clearing');
    if (on) pile.clearing = setTimeout(() => pile.el.classList.add('clearing'), reduced.matches ? 0 : Math.max(0, pile.since + 2150 - performance.now()));
  }
  // Break every line where it will break once its gaps are open. The words can then slide
  // along their own line to make room, and none of them ever drops to the next one.
  function lockLines() {
    const opening = [...objects.map(o => o.el), ...specials.filter(el => el.matches('.social,.campaigns'))];
    const stories = [...new Set(opening.map(el => el.closest('.story')))];
    root.querySelectorAll('.lock').forEach(br => br.remove());
    root.classList.add('measuring');
    objects.forEach(o => o.el.classList.add('on'));
    const widened = specials.filter(el => opening.includes(el) && !el.classList.contains('active'));
    widened.forEach(el => el.classList.add('active'));
    const starts = [];
    stories.forEach(p => {
      let line = null;
      p.querySelectorAll('.opening,.brand-object,.word,.special,.reel-wrap').forEach(el => {
        if (getComputedStyle(el).display === 'block') return;
        const rects = el.getClientRects();
        const middle = r => r.top + r.height / 2;
        const top = middle(rects[0]);
        if (line !== null && top - line > 20) starts.push(el.closest('.hold') || el.closest('.cta') || el);
        line = middle(rects[rects.length - 1]);
      });
    });
    [...new Set(starts)].forEach(el => {
      const br = document.createElement('br'); br.className = 'lock';
      if (el.previousElementSibling?.tagName !== 'BR') el.before(br);
    });
    widened.forEach(el => el.classList.remove('active'));
    objects.forEach(o => o.el.classList.toggle('on', o.on));
    void root.offsetWidth;
    root.classList.remove('measuring');
  }

  function render() {
    const y = Math.max(0, window.scrollY);
    const h = innerHeight;
    const column = document.querySelector('main').getBoundingClientRect();
    // The reading line starts at the first unread word and settles at 58% of the screen,
    // so the text fills in order from the first scroll instead of jumping ahead on tall screens.
    const restLine = h * .58;
    const firstLine = Math.min(restLine, words[0].getBoundingClientRect().top + window.scrollY);
    const readLine = firstLine + (restLine - firstLine) * clamp(y / Math.max(260, restLine - firstLine));
    const progressAt = r => clamp((readLine - r.top - clamp((r.left - column.left) / column.width) * 72) / 105);
    const seen = new Map(words.map(w => [w, progressAt(w.getBoundingClientRect())]));
    const specialsSeen = specials.map(el => progressAt(el.getBoundingClientRect()));
    const reelTop = reel.getBoundingClientRect().top;
    seen.forEach((progress, w) => {
      const grey = Math.round(200 - (w.closest('.offer dd') ? 82 : 165) * progress);
      w.style.color = `rgb(${grey},${grey},${grey})`;
    });
    // Different on and off points, so nothing flickers when the scroll rests near the line.
    specials.forEach((el, i) => {
      const active = el.classList.contains('active');
      if (!active && specialsSeen[i] > .6 && myTurn(el)) start(el);
      if (active && specialsSeen[i] < .2) stop(el);
    });
    objects.forEach(o => {
      const p = seen.get(o.cue);
      setObject(o, o.on ? p > .2 || o.el.contains(document.activeElement) : p > .5 && myTurn(o.el));
    });
    clearPile(pile.on && seen.get(pile.relief) > (pile.clearing ? .2 : .5));
    // Wait for the photos: opening their gap moves the reel to its final place.
    reel.classList.toggle('revealed', objects[0].on && y > 60 && reelTop < h * .76);
    const visible = y > 140;
    float.classList.toggle('visible', visible); float.tabIndex = visible ? 0 : -1;
    queued = false;
  }
  function requestRender() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  addEventListener('scroll', requestRender, { passive:true });
  let lastWidth = 0;
  function layout() { if (innerWidth !== lastWidth) { lastWidth = innerWidth; specials.forEach(stop); holdWidths(); lockLines(); } requestRender(); }
  addEventListener('resize', layout);
  // Fetch the display typefaces before they are needed, then measure with the real fonts in place.
  Promise.all(['ADHMono', 'ADHBebas', 'ADHHand', 'ADHAbril'].map(f => document.fonts.load(`40px ${f}`))).catch(() => {}).then(() => document.fonts.ready).then(() => { lastWidth = 0; layout(); });
  const observer = new ResizeObserver(requestRender); observer.observe(page);
  const clientStack = root.querySelector('.client-stack');
  const clientCards = [...clientStack.querySelectorAll('.client-card')];
  const clientName = clientStack.querySelector('.client-name');
  let currentClient = 0;
  let labelTimeout;
  clientStack.addEventListener('click', () => {
    const outgoing = clientCards[currentClient];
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
      // The front card drops away, the next one falls into its place.
      outgoing.animate([
        {transform:'translateY(2px) rotate(8deg) scale(1.04)', opacity:1, zIndex:4},
        {transform:'translateY(16px) rotate(8deg) scale(1)', opacity:0, zIndex:4, offset:.4},
        {transform:'translateY(4px) rotate(9deg) scale(.9)', opacity:0, zIndex:1, offset:.41},
        {transform:'translateY(-1px) rotate(9deg) scale(.96)', opacity:1, zIndex:1}
      ], {duration:420, easing:'ease-out'});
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
  layout();
})();
