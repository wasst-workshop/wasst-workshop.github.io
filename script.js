(() => {
  /* Menu and current-section highlighting */
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.getAttribute('href')));

  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('is-open');
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('is-open', open);
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!document.querySelector('.topbar').contains(event.target)) closeMenu();
  });
  window.matchMedia('(min-width: 861px)').addEventListener('change', closeMenu);

  let queued = false;
  function highlightSection() {
    let current = null;
    sections.forEach(section => {
      if (section && section.getBoundingClientRect().top <= 130) current = section.id;
    });
    links.forEach(link => {
      const active = link.getAttribute('href') === '#' + current;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    queued = false;
  }
  window.addEventListener('scroll', () => {
    if (!queued) {
      requestAnimationFrame(highlightSection);
      queued = true;
    }
  }, { passive: true });
  window.addEventListener('resize', highlightSection);
  highlightSection();

  /* Hero: a small web of linked pages with agents travelling along the links.
     Teal, indigo and rose match the Safety, Security and Trust topic colours. */
  const canvas = document.querySelector('.hero-web');
  const hero = document.querySelector('.hero');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const HUES = ['#08796b', '#3d43d4', '#b32a66'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, nodes = [], agents = [], frame = 0, visible = true, last = 0;

  function seeded(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function build() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const random = seeded(2027);
    const cell = width < 700 ? 74 : 92;
    const columns = Math.ceil(width / cell) + 1;
    const rows = Math.ceil(height / cell) + 1;
    nodes = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (random() < 0.16) continue;
        const coloured = random() < 0.42;
        nodes.push({
          x: (column + 0.15 + random() * 0.7) * cell - cell / 2,
          y: (row + 0.15 + random() * 0.7) * cell - cell / 2,
          r: 1.8 + random() * 2.6,
          hue: coloured ? HUES[Math.floor(random() * 3)] : null,
          links: []
        });
      }
    }
    nodes.forEach((node, index) => {
      const nearest = nodes
        .map((other, otherIndex) => ({ otherIndex, d: Math.hypot(other.x - node.x, other.y - node.y) }))
        .filter(entry => entry.otherIndex !== index && entry.d < cell * 1.9)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2 + (random() < 0.35 ? 1 : 0));
      nearest.forEach(({ otherIndex }) => {
        if (!node.links.includes(otherIndex)) node.links.push(otherIndex);
        if (!nodes[otherIndex].links.includes(index)) nodes[otherIndex].links.push(index);
      });
    });
    const linked = nodes.map((node, index) => index).filter(index => nodes[index].links.length);
    const count = Math.max(6, Math.round(linked.length / 9));
    agents = [];
    for (let i = 0; i < count && linked.length; i++) {
      const from = linked[Math.floor(random() * linked.length)];
      const to = nodes[from].links[Math.floor(random() * nodes[from].links.length)];
      agents.push({ from, to, t: random(), speed: 26 + random() * 30, hue: HUES[i % 3] });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(77, 83, 115, .27)';
    ctx.beginPath();
    nodes.forEach((node, index) => {
      node.links.forEach(other => {
        if (other > index) {
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(nodes[other].x, nodes[other].y);
        }
      });
    });
    ctx.stroke();
    nodes.forEach(node => {
      ctx.globalAlpha = node.hue ? 0.75 : 0.4;
      ctx.fillStyle = node.hue || '#4d5373';
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fill();
    });
    agents.forEach(agent => {
      const a = nodes[agent.from], b = nodes[agent.to];
      const x = a.x + (b.x - a.x) * agent.t, y = a.y + (b.y - a.y) * agent.t;
      const tail = Math.max(0, agent.t - 0.28);
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = agent.hue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * tail, a.y + (b.y - a.y) * tail);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = agent.hue;
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function step(now) {
    const elapsed = Math.min((now - last) / 1000, 0.05);
    last = now;
    agents.forEach(agent => {
      const a = nodes[agent.from], b = nodes[agent.to];
      const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      agent.t += agent.speed * elapsed / distance;
      if (agent.t >= 1) {
        const options = nodes[agent.to].links.filter(index => index !== agent.from);
        const next = options.length ? options[Math.floor(Math.random() * options.length)] : agent.from;
        agent.from = agent.to;
        agent.to = next;
        agent.t = 0;
      }
    });
    draw();
    frame = requestAnimationFrame(step);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reduceMotion.matches || !visible || document.hidden) { draw(); return; }
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); start(); }, 150);
  });
  document.addEventListener('visibilitychange', start);
  reduceMotion.addEventListener('change', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      start();
    }).observe(hero);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { build(); start(); });
  build();
  start();
})();
