// Menu, floating contact, photo viewer, partner map and flavor filter.
// Plain DOM code: keeps working when the 3D scene cannot load.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 899px)');
  const behavior = () => (calm.matches ? 'instant' : 'smooth');

  /* Menu */
  const header = $('.site-header'), nav = $('.site-nav'), toggle = $('.nav-toggle'), fab = $('.fab');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
    root.classList.toggle('menu-open', open);
    for (const el of [$('main'), $('footer'), fab]) el.inert = open;
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  matchMedia('(max-width: 1099px)').addEventListener('change', () => setMenu(false));

  // The bar steps aside while reading down and returns on the way up
  const links = $$('a', nav), targets = links.map((a) => $(a.getAttribute('href')));
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    if (Math.abs(y - last) > 6 || y < 40) {
      header.classList.toggle('away', y > last && y > 120);
      header.classList.toggle('solid', y > innerHeight * 0.4);
      root.classList.toggle('bar-shown', !header.classList.contains('away'));
      last = y;
    }
    let now = -1;
    targets.forEach((t, i) => { if (t.getBoundingClientRect().top <= innerHeight * 0.35) now = i; });
    links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    $('.progress').style.transform = `translateY(${(y / (root.scrollHeight - innerHeight)) * (innerHeight - 14)}px)`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Floating contact: out of the way on the contact section and over poster prices */
  const fabToggle = $('.fab-toggle');
  const setFab = (open) => { fab.classList.toggle('open', open); fabToggle.setAttribute('aria-expanded', open); };
  fabToggle.addEventListener('click', () => {
    setFab(!fab.classList.contains('open'));
    if (fab.classList.contains('open')) $('.fab-item').focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => { if (!fab.contains(e.target) || e.target.closest('.fab-item')) setFab(false); });
  const covering = new Set();
  const fabWatch = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? covering.add(e.target) : covering.delete(e.target)));
    fab.classList.toggle('hide', [...covering].some((el) => narrow.matches || !el.matches('.poster')));
  }, { rootMargin: '-85% 0px 0px' });
  $$('.ground, footer, .poster').forEach((el) => fabWatch.observe(el));

  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
    if (fab.classList.contains('open')) { setFab(false); fabToggle.focus(); }
  });

  /* Partner map: cards and pins light each other up */
  const map = $('.pmap'), pins = $$('.pin'), cards = $$('.pcard');
  const light = (id) => [...pins, ...cards].forEach((el) => el.classList.toggle('active', el.dataset.place === id));
  const mapWatch = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { map.classList.add('dropped'); mapWatch.disconnect(); }
  }, { threshold: 0.3 });
  mapWatch.observe(map);
  cards.forEach((c) => {
    const id = c.dataset.place;
    c.addEventListener('mouseenter', () => light(id));
    c.addEventListener('focus', () => light(id));
    c.addEventListener('click', () => { light(id); if (narrow.matches) map.scrollIntoView({ behavior: behavior(), block: 'center' }); });
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
  });
  pins.forEach((p) => {
    const id = p.dataset.place;
    p.addEventListener('mouseenter', () => light(id));
    p.addEventListener('click', () => {
      light(id);
      if (narrow.matches) cards.find((c) => c.dataset.place === id).scrollIntoView({ behavior: behavior(), block: 'center' });
    });
  });
  $('.plist').addEventListener('mouseleave', () => light(null));

  /* Flavor filter */
  const chips = $$('.chips button'), groups = $$('.group');
  const showCategory = (cat) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.cat === cat));
    groups.forEach((g) => { g.hidden = cat !== 'all' && g.dataset.cat !== cat; });
    window.ScrollTrigger?.refresh();
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    const bar = c.parentElement, stuck = bar.getBoundingClientRect().top < 100;
    showCategory(c.dataset.cat);
    if (stuck) scrollTo({ top: $('.groups').getBoundingClientRect().top + scrollY - 150, behavior: 'instant' });
    bar.scrollTo({ left: c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2, behavior: behavior() });
  }));
  // A link to one flavor must always find it on the page
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#flv-"]');
    if (a && $(a.getAttribute('href')).closest('.group').hidden) showCategory('all');
  });

  /* Photo viewer: tap to open, tap again to zoom in on that spot */
  const box = $('.lightbox'), stage = $('.lb-stage'), big = $('.lb-img');
  let opener = null, down = null, drag = null;
  const fit = () => { stage.classList.remove('zoomed'); big.style.width = ''; };
  $$('.zoom').forEach((b) => b.addEventListener('click', () => {
    opener = b;
    Object.assign(big, { src: b.dataset.full, alt: $('img', b).alt });
    big.setAttribute('width', b.dataset.w);
    big.setAttribute('height', b.dataset.h);
    document.body.classList.add('lb-open');
    box.showModal();
  }));
  stage.addEventListener('pointerdown', (e) => {
    down = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' && stage.classList.contains('zoomed')) drag = [e.clientX, e.clientY, stage.scrollLeft, stage.scrollTop];
  });
  stage.addEventListener('pointermove', (e) => {
    if (drag) stage.scrollTo(drag[2] - e.clientX + drag[0], drag[3] - e.clientY + drag[1]);
  });
  addEventListener('pointerup', () => { drag = null; });
  big.addEventListener('dragstart', (e) => e.preventDefault());
  stage.addEventListener('click', (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const zoomed = stage.classList.contains('zoomed');
    if (zoomed) return fit();
    if (e.target !== big) return box.close();
    const r = big.getBoundingClientRect(), k = 2.5;
    const x = ((e.clientX - r.left) / r.width) * r.width * k, y = ((e.clientY - r.top) / r.height) * r.height * k;
    stage.classList.add('zoomed');
    big.style.width = `${r.width * k}px`;
    stage.scrollTo(x - stage.clientWidth / 2, y - stage.clientHeight / 2);
  });
  $('.lb-close').addEventListener('click', () => box.close());
  box.addEventListener('close', () => { document.body.classList.remove('lb-open'); fit(); big.removeAttribute('src'); opener?.focus({ preventScroll: true }); });
})();
