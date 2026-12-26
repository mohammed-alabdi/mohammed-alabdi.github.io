/* Mohammed Alabdi · Keep portfolio content in the two JSON files. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const twoColumns = matchMedia('(max-width: 900px)');
  const compactNav = matchMedia('(max-width: 740px)');
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const pad = n => String(n).padStart(2, '0');
  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }
  function onChange(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn);
    else query.addListener(fn);
  }

  /* A standalone review file can supply embedded data in place of fetch. */
  async function readContent(filename) {
    const snapshot = document.getElementById(filename);
    if (snapshot) return JSON.parse(snapshot.textContent);
    const res = await fetch(filename, { cache: 'no-cache' });
    if (!res.ok) throw new Error(filename + ' could not be read');
    return res.json();
  }
  const profileData = readContent('profile.json');
  const projectData = readContent('projects.json');

  const menu = $('.menu-toggle');
  const nav = $('#nav');
  const masthead = $('.masthead');
  menu.hidden = false;
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!masthead.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  onChange(compactNav, () => setMenu(false));
  const sections = $$('nav a').map(link => ({link, section:$(link.hash)}));
  let current = null, pending = false;
  function markCurrent() {
    pending = false;
    let active = null;
    const atEnd = scrollY > 1 && scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    for (const {link, section} of sections) {
      if (!section.hidden && scrollY > 1 && (section.getBoundingClientRect().top <= innerHeight * .34 || atEnd)) active = link;
    }
    if (current !== active) {
      current?.removeAttribute('aria-current');
      active?.setAttribute('aria-current', 'location');
      current = active;
    }
  }
  function markSoon() {
    if (!pending) { pending = true; requestAnimationFrame(markCurrent); }
  }
  window.addEventListener('scroll', markSoon, {passive:true});
  window.addEventListener('resize', markSoon, {passive:true});

  /* A single 30 fps clock drives the cut, the moving keyframe and the waveform. */
  function setupTimeline() {
    const root = $('.timeline');
    const art = $('.art-layer');
    const curve = $('#trajectory',art);
    const curveLength = curve.getTotalLength();
    const diamond = $('.key',art);
    const trace = $('.exposure',art);
    const toggle = $('.motion-toggle');
    const range = $('.scrubber');
    const code = $('.timecode');
    const small = matchMedia('(max-width:740px)');
    let generation = 0;
    let playing = false;
    function wave() {
      const count = small.matches ? 114 : 385;
      let path = '', seed = 72;
      for (let i=0; i<count; i++) {
        const p = i / count;
        seed = (seed * 16807) % 2147483647;
        const envelope = Math.pow(Math.abs(Math.cos(p*27-.52) * Math.sin(p*51+.48)),1.25);
        const detail = Math.abs(Math.sin(p*102+.8));
        const h = 1.65 + (envelope*16 + detail*6) * (.28 + .72*seed/2147483647);
        path += 'M' + (p*1200+1).toFixed(1) + ' ' + (22-h).toFixed(1) + 'v' + (2*h).toFixed(1);
      }
      $$('.wave').forEach(svg => {
        svg.style.strokeWidth = small.matches ? 4.9 : 1.56;
        $('path',svg).setAttribute('d',path);
      });
    }
    wave();
    onChange(small, wave);
    function draw(frame) {
      const portion=frame/300;
      const clock='00:00:' + pad(Math.floor(frame/30)) + ':' + pad(frame%30);
      range.value = frame;
      code.textContent = clock;
      range.setAttribute('aria-valuetext', clock + ' at 30 frames per second');
      root.style.setProperty('--position', (portion*100) + '%');
      const point=curve.getPointAtLength(portion * curveLength);
      diamond.setAttribute('transform', 'translate('+point.x+' '+point.y+')');
      trace.style.strokeDashoffset=1-portion;
      // Keep the path geometry registered to the tooth and the film as the light changes.
      const cycle = Math.cos(portion * Math.PI * 2);
      art.style.setProperty('--zoom',reduce.matches ? 1 : .987 - .024*cycle);
      art.style.setProperty('--light',reduce.matches ? 1 : .98 - .083*cycle);
    }
    function pause() {
      generation++;
      playing = false;
      toggle.setAttribute('aria-label','Play opening graphic');
    }
    function play(to) {
      if (playing) return;
      const run = ++generation;
      const start = performance.now();
      const from = Number(range.value) >= to ? 0 : Number(range.value);
      let last = -1;
      playing = true;
      toggle.setAttribute('aria-label','Pause opening graphic');
      function step(now) {
        if (run !== generation) return;
        const frame = Math.min(to,from + Math.floor(Math.max(0,now-start)*.030));
        if (frame!==last) {draw(frame);last=frame;}
        if (frame<to) requestAnimationFrame(step);
        else pause();
      }
      requestAnimationFrame(step);
    }
    toggle.addEventListener('click', () => playing ? pause() : play(300));
    range.addEventListener('input', () => {pause(); draw(Number(range.value));});
    range.addEventListener('pointerdown',pause);
    document.addEventListener('visibilitychange', () => {if(document.hidden) pause();});
    onChange(reduce, () => {pause();draw(102)});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting && entry.boundingClientRect.bottom < 0) pause();
      }).observe(root);
    }
    if (reduce.matches || location.hash) draw(102);
    else {draw(0);play(102);}
  }
  setupTimeline();

  // Visible by default. A deep link or a missed observation must never hide content.
  const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reduce.matches) entry.target.classList.add('enter');
      revealObserver.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px 28px 0px'}) : null;
  function reveal(el, delay=0) {
    el.classList.add('reveal');
    el.style.setProperty('--delay', delay+'ms');
    revealObserver?.observe(el);
  }
  $$('.reveal').forEach(el=>reveal(el));

  function parseYouTube(value) {
    if (typeof value !== 'string') return null;
    const valid = /^[a-zA-Z0-9_-]{11}$/;
    if (valid.test(value.trim())) return value.trim();
    try {
      const url = new URL(value.trim());
      if (!['https:','http:'].includes(url.protocol)) return null;
      const host = url.hostname.replace(/^(www\.|m\.)/,'');
      const parts = url.pathname.split('/').filter(Boolean);
      let id;
      if (host === 'youtu.be') id = parts[0];
      if (['youtube.com','youtube-nocookie.com'].includes(host)) {
        if (parts[0] === 'watch') id = url.searchParams.get('v');
        else if (['embed','shorts','live'].includes(parts[0])) id = parts[1];
      }
      return id && valid.test(id) ? id : null;
    } catch {return null;}
  }
  function checkedPath(raw) {
    if (!raw || typeof raw !== 'string') return '';
    try {
      const url = new URL(raw.trim(),document.baseURI);
      return url.protocol === 'https:' || url.origin === location.origin && /^https?:$/.test(url.protocol) ? raw.trim() : '';
    } catch {return '';}
  }

  /* Native modal semantics provide keyboard focus containment and background inertness. */
  const dialog = $('.lightbox');
  const screen = $('.screen',dialog);
  const textArea = $('#modal-body');
  const closeButton = $('.close',dialog);
  let invoker, closeTimeout, closing=false;
  function addDetail(value, label) {
    if (!value) return;
    const p=make('p');
    if (label) p.append(make('strong','',label));
    p.append(document.createTextNode(Array.isArray(value) ? value.join(' · ') : value));
    textArea.append(p);
  }
  function openDialog(button, label, title, mode='') {
    invoker = button;
    clearTimeout(closeTimeout);
    closing = false;
    dialog.className = 'lightbox' + (mode ? ' '+mode : '');
    $('#modal-category').textContent=label;
    $('#modal-title').textContent=title;
    textArea.replaceChildren();
    screen.replaceChildren();
    document.documentElement.classList.add('locked');
    dialog.showModal();
    dialog.scrollTop=0;
    $('.details',dialog).scrollTop=0;
    closeButton.focus({preventScroll:true});
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if (dialog.open && !closing) dialog.classList.add('visible');
    }));
  }
  function openProject(button, project, category) {
    const id = parseYouTube(project.youtube);
    if (!id) return;
    openDialog(button,category.title,project.title,project.aspectRatio === '16:9'?'wide':'');
    const player=make('iframe');
    player.title=(project.topic || project.title) + ' — YouTube video';
    player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen=true;
    player.referrerPolicy='strict-origin-when-cross-origin';
    player.src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0&controls=1&fs=1&autoplay='+(reduce.matches?0:1);
    screen.append(player);
    for (const paragraph of project.description.trim().split(/\r?\n\s*\n/)) addDetail(paragraph);
    addDetail(project.language,'Language');
    addDetail(project.responsibilities,'Editing');
    const link=make('a','','Watch on YouTube');
    link.href='https://youtu.be/'+id;
    link.target='_blank';
    link.rel='noopener noreferrer';
    textArea.append(link);
  }
  function cleanUp() {
    screen.replaceChildren();
    document.documentElement.classList.remove('locked');
    invoker?.focus({preventScroll:true});
    closing=false;
  }
  function closeDialog() {
    if (closing || !dialog.open) return;
    closing = true;
    const frame = $('iframe',screen);
    if (frame) frame.remove();
    dialog.classList.remove('visible');
    const finish=()=>{dialog.close();cleanUp()};
    if (reduce.matches) finish();
    else closeTimeout=setTimeout(finish,245);
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
  dialog.addEventListener('click',e=>{if(e.target === dialog) closeDialog()});
  closeButton.addEventListener('click',closeDialog);

  function loadProfile(profile) {
    $$('[data-text]').forEach(el => {
      const text=profile[el.dataset.text];
      if (typeof text === 'string' || typeof text === 'number') {
        el.textContent=String(text);
        el.hidden=!text;
      }
    });
    const pic = $('#portrait-image');
    const portrait = pic.closest('figure');
    if (checkedPath(profile.portrait)) {
      pic.onerror=()=>{portrait.hidden=true};
      pic.alt=profile.portraitAlt||profile.name;
      pic.src=profile.portrait;
      portrait.hidden=false;
    }
    const phone=String(profile.whatsapp||'').replace(/\D/g,'');
    const targets={
      email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ? 'mailto:'+profile.email : '',
      whatsapp:/^\d{7,15}$/.test(phone) ? 'https://wa.me/'+phone : '',
      linkedin:/^https:\/\/(?:[a-z]+\.)?linkedin\.com\//i.test(profile.linkedin) ? profile.linkedin : '',
      cv:checkedPath(profile.cv)
    };
    $$('[data-link]').forEach(el=>{
      const key=el.dataset.link;
      const href=targets[key];
      if (href) {
        el.href=href;
        el.hidden=false;
        if (key==='cv') el.setAttribute('download','');
        if (key!=='email') { el.target='_blank';el.rel='noopener noreferrer'; }
      }
    });
  }

  function completeProject(project) {
    return project && !project.hidden && !project.placeholder &&
      typeof project.title === 'string' && project.title.trim() &&
      typeof project.description === 'string' && project.description.trim() &&
      checkedPath(project.thumbnail) && Boolean(parseYouTube(project.youtube));
  }

  function createCard(project, category) {
    const card=make('button','card');
    if (project.overlay === 'clear-center') card.classList.add('clear-center');
    if (project.coverCredits) card.classList.add('cover-credits');
    card.type='button';
    card.setAttribute('aria-label','Play '+project.title+(project.topic ? ' — '+project.topic : ''));
    card.setAttribute('aria-haspopup','dialog');
    const cover=make('span','cover');
    const image=make('img');
    image.alt='';
    image.width=540;image.height=960;
    image.loading='lazy';
    image.decoding='async';
    image.onerror=()=>{image.onerror=null;image.src='assets/images/dental-motion-sm.webp'};
    image.dataset.thumbnail=project.thumbnail;
    cover.append(image);
    card.append(cover, make('span','card-shade'));
    const disc = make('span','play-disc');
    disc.append(icon('play'));
    const caption=make('span','caption',project.title);
    card.append(disc, caption);
    card.addEventListener('click',()=>openProject(card,project,category));
    return card;
  }

  let interaction = 0;
  ['pointerdown','wheel','keydown','touchstart','hashchange'].forEach(event=>{
    window.addEventListener(event,()=>interaction++,{passive:true,capture:true});
  });
  function renderCategory(category, projects, index) {
    const section=make('section','category');
    const head=make('div','category-head');
    const heading=make('h3');
    heading.id='category-'+index;
    section.setAttribute('aria-labelledby',heading.id);
    heading.append(make('span','number',pad(index+1)),document.createTextNode(category.title));
    head.append(heading);
    if (category.description) head.append(make('p','',category.description));
    reveal(head);
    const first=make('div','grid');
    const extra=make('div','extra');
    extra.id='additional-'+index;
    const clip=make('div','clip');
    const rest=make('div','grid');
    clip.append(rest);extra.append(clip);
    const wrapper=make('div','more-wrapper');
    const toggle=make('button','expand');
    toggle.type='button';
    toggle.setAttribute('aria-controls',extra.id);
    const label=make('span');
    toggle.append(label,icon('more'));
    wrapper.append(toggle);
    section.append(head,first,extra,wrapper);
    let expanded=false;
    const cards=projects.map(project=>createCard(project,category));
    function loadCard(card) {
      const image=$('img',card);
      if (!image.hasAttribute('src')) image.src=image.dataset.thumbnail;
    }
    function updateState() {
      toggle.setAttribute('aria-expanded',String(expanded));
      label.textContent = expanded ? 'Show Less' : 'View More Projects';
      extra.classList.toggle('open',expanded);
      extra.toggleAttribute('inert',!expanded);
      extra.setAttribute('aria-hidden',String(!expanded));
      for (const card of rest.children) {
        if (expanded) loadCard(card);
        card.tabIndex=expanded?0:-1;
      }
    }
    function distribute() {
      const limit=twoColumns.matches?2:3;
      const focused=document.activeElement;
      cards.forEach((card,i)=>{
        card.classList.remove('enter');
        revealObserver?.unobserve(card);
        if (i < limit) {
          loadCard(card);
          first.append(card);card.tabIndex=0;
          reveal(card,i*75);
        } else {
          card.style.setProperty('--delay',Math.min(i-limit,6)*52+65+'ms');
          rest.append(card);
        }
      });
      wrapper.hidden=extra.hidden=cards.length<=limit;
      if (wrapper.hidden) expanded=false;
      updateState();
      if (cards.includes(focused)) (focused.tabIndex<0?toggle:focused).focus({preventScroll:true});
    }
    distribute();
    onChange(twoColumns, distribute);
    toggle.addEventListener('click',()=>{
      expanded=!expanded;
      // Anchor the control during collapse so the next category stays in place.
      const y=toggle.getBoundingClientRect().top;
      const start=performance.now();
      const revision=interaction;
      updateState();
      if (expanded) {
        if (toggle.matches(':focus-visible')) rest.firstElementChild?.focus({preventScroll:true});
        if (extra.getBoundingClientRect().top>innerHeight*.77) {
          section.style.overflowAnchor='none';
          requestAnimationFrame(()=>{
            const top=extra.getBoundingClientRect().top + scrollY - masthead.offsetHeight - 8;
            window.scrollTo({top,behavior:reduce.matches?'instant':'smooth'});
            section.style.overflowAnchor='';
          });
        }
      } else {
        function holdControl() {
          if(expanded || revision!==interaction) return;
          const dy=toggle.getBoundingClientRect().top-y;
          if(Math.abs(dy)>0.5) window.scrollBy({top:dy,behavior:'instant'});
          if (!reduce.matches && performance.now()-start < 620) requestAnimationFrame(holdControl);
        }
        requestAnimationFrame(holdControl);
      }
    });
    return section;
  }

  function renderPortfolio(data) {
    if (!Array.isArray(data.categories)||!Array.isArray(data.projects)) throw new Error('Missing project arrays');
    const container=$('#categories');
    const priority=p=>Number.isFinite(p.priority)?p.priority:Infinity;
    data.categories.forEach((category,index)=>{
      const list=data.projects.filter(p=>completeProject(p) && p.category===category.id)
        .sort((a,b)=>priority(a)-priority(b));
      if (list.length) container.append(renderCategory(category,list,index));
    });
    if (!container.childElementCount) {
      $('#work').hidden=true;
      $('nav a[href="#work"]').hidden=true;
      $('.skip').href='#about';
    }
  }
  const readyProfile=profileData.then(loadProfile).catch(()=>loadProfile({}));
  const readyWork=projectData.then(renderPortfolio).catch(()=>{
    const message=location.protocol==='file:' ? 'Serve this folder over HTTP to load the project files.' : 'The project list could not be loaded. Please try again later.';
    $('#categories').append(make('p','content-error',message));
  }).finally(()=>$('#categories').setAttribute('aria-busy','false'));
  Promise.all([readyProfile,readyWork]).then(()=>{
    markSoon();
    if (['#about','#work','#contact'].includes(location.hash)) {
      $(location.hash).scrollIntoView({behavior:'instant'});
    }
  });
})();
