(() => {
  const projects = {
    everhope: {name:'Everhope Cancer Centre',period:'2024–2026',funding:'$10M Seed',url:'https://everhope.care/',scope:[
      'Consumer research, brand strategy, positioning and naming',
      'Visual identity, brand guidelines and verbal identity',
      'Clinic branding and patient experience design',
      'Offline marketing, campaigns and activations',
      'Website strategy, SEO and organic content',
      'Social media management, brand films and creative production']},
    hoola: {name:'Hoola Health (formerly BabyMD)',period:'2024–2025',funding:'$5M Seed',url:'https://hoolahealth.in/',scope:[
      'Brand repositioning, narrative and messaging',
      'Creative direction and brand experience',
      'Clinic launches and offline activations',
      'Integrated marketing campaigns',
      'Digital creatives, social media and content production']},
    nivaan: {name:'Nivaan Care',period:'2023–2024',funding:'$7M Series A',url:'https://nivaancare.com/',scope:[
      'Consumer research and audience segmentation',
      'GTM and creative strategy',
      'Performance marketing creatives',
      'Landing page strategy and optimisation',
      'Doctor-led content and video production',
      'Campaign experimentation and marketing communications']}
  };
  const section = document.querySelector('.work-section');
  const stage = document.querySelector('.work-stage');
  const viewport = document.querySelector('.track-window');
  const track = document.querySelector('.work-track');
  const cards = [...document.querySelectorAll('.work-card')];
  const buttons = [...document.querySelectorAll('[data-go]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 1024px) and (min-height: 700px)');
  let travel = 0, pinned = false, queued = false, selected = -1;
  function highlight(index) {
    if (index === selected) return;
    selected = index;
    document.querySelector('#current-project').textContent = String(index + 1).padStart(2,'0');
    buttons.forEach((button,i) => { if(i === index) button.setAttribute('aria-current','true'); else button.removeAttribute('aria-current'); });
  }
  function render() {
    queued = false;
    if (!pinned) { track.style.transform = ''; return; }
    const offset = Math.max(0, Math.min(travel, -section.getBoundingClientRect().top));
    track.style.transform = `translate3d(${-offset}px,0,0)`;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    highlight(Math.min(cards.length - 1,Math.round(offset / step)));
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  function measure() {
    pinned = wide.matches && !reduced.matches;
    section.classList.toggle('is-pinned',pinned);
    track.style.transform = '';
    travel = pinned ? Math.max(0,track.scrollWidth - viewport.clientWidth) : 0;
    section.style.height = pinned ? `${stage.offsetHeight + travel}px` : '';
    render();
  }
  buttons.forEach(button => button.addEventListener('click',() => {
    const index = Number(button.dataset.go);
    if (pinned) {
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      const top = scrollY + section.getBoundingClientRect().top + Math.min(travel,index * step);
      scrollTo({top,behavior:reduced.matches?'auto':'smooth'});
    } else cards[index].scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'center',inline:'center'});
  }));
  track.addEventListener('focusin',event => {
    if (!pinned || !event.target.matches(':focus-visible')) return;
    const card = event.target.closest('.work-card');
    if (!card) return;
    const index = cards.indexOf(card);
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    scrollTo({top:scrollY + section.getBoundingClientRect().top + Math.min(travel,index * step),behavior:'auto'});
    viewport.scrollLeft = 0;
  });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',measure);
  reduced.addEventListener('change',measure);
  wide.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  const dialog = document.querySelector('#scope-dialog');
  let trigger;
  document.querySelectorAll('.scope-button').forEach(button => button.addEventListener('click',() => {
    const project = projects[button.dataset.project];
    trigger = button;
    document.querySelector('#scope-title').textContent = project.name;
    dialog.querySelector('.scope-period').textContent = `${project.period} · ${project.funding} company funding`;
    const list = dialog.querySelector('.scope-list'); list.replaceChildren();
    project.scope.forEach(text => { const li=document.createElement('li');li.textContent=text;list.append(li); });
    dialog.querySelector('.client-website').href=project.url;
    dialog.showModal(); document.body.classList.add('dialog-open');
    dialog.querySelector('.close-dialog').focus({preventScroll:true});
  }));
  function close(){dialog.close();}
  dialog.querySelector('.close-dialog').addEventListener('click',close);
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}});
  dialog.addEventListener('close',()=>{document.body.classList.remove('dialog-open');trigger?.focus({preventScroll:true});});
  dialog.addEventListener('keydown',event=>{if(event.key==='Tab'){const first=dialog.querySelector('.close-dialog'),last=dialog.querySelector('.client-website');if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
  measure();
})();
