import { createCharacter } from './character.js';

const { gsap, ScrollTrigger } = window;
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const INK = '#4A1F0A', CREAM = '#FFF8EE';
// Backdrop, gelato color (matched by eye to the scoop photos) and the move that brings the flavor in
const FLAVORS = [
  { bg: '#C9D3DE', body: '#B4C3D3', move: 'Hop' },   // Pastel malt
  { bg: '#F3E3B8', body: '#F3EBDC', move: 'Hop' },   // Honey yogurt
  { bg: '#F6CFC4', body: '#E3BE94', move: 'Melt' },  // Straw cheesecake
  { bg: '#F7F1E3', body: '#FBF8F2', move: 'Hop' },   // Hokkaido milk
  { bg: '#3E2A22', body: '#5A3A30', move: 'Melt', dark: true }, // Dark choc
  { bg: '#EBCB8F', body: '#D8B78E', move: 'Hop' },   // Banoffee
  { bg: '#DCC7AE', body: '#E2D7C8', move: 'Hop' },   // Rum raisin
  { bg: '#D5DDA6', body: '#EBDF85', move: 'Turn' },  // Pistachio
  { bg: '#D9AE78', body: '#CDA766', move: 'Hop' },   // Biscoff latte
  { bg: '#E6BC85', body: '#DDC3A6', move: 'Hop' },   // Seasalt caramel
  { bg: '#F2907C', body: '#EE8576', move: 'Melt' },  // Straw passion
  { bg: '#FFB347', body: '#FFA31F', move: 'Turn' },  // Orange sorbet
];
const GELATO = '#FFF4E2';

// Where the character stands: x, y and width as fractions of the screen; ry is its facing
const POSES = {
  wide: {
    hero: [
      [0, { x: 0.66, y: 0.67, w: 0.5, ry: -0.3 }],
      [0.3, { x: 0.52, y: 0.56, w: 0.6, ry: 0.25 }],
      [0.34, { x: 0.52, y: 0.56, w: 0.6, ry: 0.25 }],
      [0.56, { x: 0.89, y: 0.84, w: 0.2, ry: -0.35 }],
    ],
    flavor: { x: 0.52, y: 0.64, w: 0.46, ry: -0.2 },
  },
  tall: {
    hero: [
      [0, { x: 0.5, y: 0.46, w: 0.94, ry: -0.25 }],
      [0.3, { x: 0.54, y: 0.47, w: 1.05, ry: 0.25 }],
      [0.34, { x: 0.54, y: 0.47, w: 1.05, ry: 0.25 }],
      [0.56, { x: 0.68, y: 0.88, w: 0.52, ry: -0.35 }],
    ],
    flavor: { x: 0.5, y: 0.51, w: 0.88, ry: -0.2 },
  },
};
const OPEN = [0.28, 0.6]; // the sun opens into the photo

// The sky over each part of the page, from morning to golden light
const SKY = [
  ['#intro', '#FFF8EE', '#FFF8EE'],
  ['#wholesale', '#FFF8EE', '#FFE3BF'],
  ['#packages', '#FFE3BF', '#FFF8EE'],
  ['#partners', '#FFE3BF', '#FFC27A'],
  ['#catering', '#FFC27A', '#F6861A'],
];

const clamp01 = gsap?.utils.clamp(0, 1);
const span = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));
function keyed(keys, p) {
  const i = keys.findIndex(([at]) => at > p);
  if (i === -1) return keys[keys.length - 1][1];
  if (i === 0) return keys[0][1];
  const [a, from] = keys[i - 1], [b, to] = keys[i];
  return mix(from, to, smooth((p - a) / (b - a)));
}

function start() {
  if (!gsap || !ScrollTrigger) throw new Error('GSAP did not load');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const hero = $('#hero'), top12 = $('#top12'), photo = $('.photo'), list = $('.scoops');
  const heroScreen = $('#hero .back'), top12Screen = $('#top12 .back');
  const names = $$('.names span'), scoops = $$('.scoops li');
  const story = { hero: 0, rise: 0 };
  let character = null, index = 0, calm = false, swipe = false, tall = false;

  /* ---------- Flavors ---------- */
  const dots = FLAVORS.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', names[i].textContent);
    dot.onclick = () => goTo(i);
    $('.dots').append(dot);
    return dot;
  });

  function goTo(i) {
    const behavior = calm ? 'instant' : 'smooth';
    if (swipe) list.scrollTo({ left: i * list.clientWidth, behavior });
    else {
      const top = top12.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + ((i + 0.5) / FLAVORS.length) * (top12.offsetHeight - $('#top12 .back').offsetHeight), behavior });
    }
  }

  function show(next, animate = true) {
    const from = index, dir = next >= from ? 1 : -1, f = FLAVORS[next];
    index = next;
    const duration = animate && !calm ? 0.7 : 0;
    const ease = 'power2.inOut';
    dots.forEach((d, i) => (i === next ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    gsap.to('.names', { backgroundColor: f.bg, duration, ease, overwrite: true });
    gsap.to(top12, { color: f.dark ? CREAM : INK, duration, ease, overwrite: true });
    const swap = (els, distance) => els.forEach((el, i) => {
      if (i === next) {
        gsap.fromTo(el, from === next ? { xPercent: 0, autoAlpha: 1 } : { xPercent: distance * dir, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration, ease, overwrite: true });
      } else if (i === from) gsap.to(el, { xPercent: -distance * dir, autoAlpha: 0, duration, ease, overwrite: true });
      else gsap.set(el, { autoAlpha: 0, overwrite: true });
    });
    swap(names, 40);
    if (swipe) gsap.set(scoops, { clearProps: 'all' });
    else swap(scoops, 60);
    if (animate && !calm && from !== next) character?.play(f.move);
    paint(duration);
  }

  // Cream everywhere, except in TOP12 where the character becomes the flavor
  let painted = '';
  function paint(inFlavors, duration = 0.7) {
    const f = FLAVORS[index], key = inFlavors ? index : 'cream';
    if (!character || key === painted) return;
    painted = key;
    character.paint(inFlavors ? f.body : GELATO, inFlavors && f.dark ? CREAM : INK, calm ? 0 : duration);
  }

  list.addEventListener('scroll', () => {
    if (!swipe) return;
    const i = Math.round(list.scrollLeft / list.clientWidth);
    if (i !== index && FLAVORS[i]) show(i);
  }, { passive: true });

  /* ---------- Sky ---------- */
  const sky = $('.sky'), skies = SKY.map(([id, a, b]) => ({ el: $(id), a, b }));
  const blend = gsap.utils.interpolate;
  function drawSky() {
    let a = skies[0].a, b = skies[0].b;
    for (const s of skies.slice(1)) {
      const k = clamp01(1.1 - s.el.getBoundingClientRect().top / innerHeight);
      if (k > 0) { a = blend(a, s.a, k); b = blend(b, s.b, k); }
    }
    sky.style.setProperty('--sky-top', a);
    sky.style.setProperty('--sky-bottom', b);
  }

  /* ---------- Words ---------- */
  const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal]').forEach((el) => reveal.observe(el));

  /* ---------- Scroll ---------- */
  gsap.matchMedia().add({
    wide: '(min-width: 900px)', tall: '(max-width: 899px)', reduce: '(prefers-reduced-motion: reduce)',
  }, ({ conditions }) => {
    calm = conditions.reduce;
    tall = conditions.tall;
    swipe = calm || tall;
    root.classList.toggle('swipe', swipe);
    root.classList.toggle('still', calm);
    show(index, false);
    if (swipe) list.scrollLeft = index * list.clientWidth;
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: drawSky, onRefresh: drawSky });
    if (calm) return;

    const [left, right] = $$('h1 span');
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
      .to(story, { hero: 1, duration: 1 }, 0)
      .to(left, { x: () => -innerWidth, duration: 0.36, ease: 'power1.in' }, 0.04)
      .to(right, { x: () => innerWidth, duration: 0.36, ease: 'power1.in' }, 0.04)
      .to('.copy', { autoAlpha: 0, y: -24, duration: 0.1 }, 0.14);

    gsap.fromTo('.dusk .sun', { y: 0 }, { y: () => innerHeight * 0.3, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
    if (swipe) return () => Object.assign(story, { hero: 0 });

    ScrollTrigger.create({
      trigger: top12, start: 'top top', end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        const i = Math.min(FLAVORS.length - 1, Math.floor(progress * FLAVORS.length));
        if (i !== index) show(i);
      },
    });
    const strip = $('.strip ul');
    gsap.to(strip, { x: () => innerWidth - strip.offsetWidth, ease: 'none', scrollTrigger: { trigger: '.strip', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true } });

    // Each new photo rises over the last one, and the character on top hops
    $$('.pinned').forEach((section) => {
      const shots = $$('.shot', section), n = shots.length;
      let shown = 0;
      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 0.4 },
        scrollTrigger: {
          trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6,
          onUpdate: ({ progress }) => {
            const now = Math.min(n - 1, Math.floor(progress * n + 0.2));
            if (now !== shown) { shown = now; character?.play('Hop'); }
          },
        },
      });
      shots.slice(1).forEach((shot, i) => {
        tl.fromTo(shot, { clipPath: 'inset(100% 0% 0% 0% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)' }, i + 0.8);
      });
      tl.set({}, {}, n);
      // Only the photo on top may be opened
      tl.eventCallback('onUpdate', () => {
        const topmost = Math.min(n - 1, Math.floor(tl.time()));
        shots.forEach((shot, i) => { $('.zoom', shot).inert = i !== topmost; });
      });
    });
    return () => {
      Object.assign(story, { hero: 0 });
      $$('.zoom').forEach((z) => { z.inert = false; });
    };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());

  /* ---------- Character ---------- */
  // Places to stand, in page order. TOP12 is a whole screen; the rest are .spot elements.
  const stations = $$('main .spot').map((el) => ({ el, ...el.dataset }));
  const flavorStation = { el: top12Screen, flavor: true };
  stations.splice(stations.findIndex((s) => s.el.closest('.menu')), 0, flavorStation);
  stations.forEach((s) => { s.k = 0; });

  function standing(s, W, H, poses) {
    const r = s.el.getBoundingClientRect();
    if (s.flavor) return { ...poses.flavor, y: poses.flavor.y + Math.min(0, r.top) / H, shadow: 1 };
    // The model's floor is 0.236 of its width below its center
    return { x: (r.left + r.width / 2) / W, y: (r.bottom - r.width * 0.236) / H, w: r.width / W, ry: +(s.ry ?? 0), shadow: +(s.shadow ?? 0) };
  }

  function still(W, H, poses) {
    // Reduced motion: the character is a picture in whichever scene is on screen
    const heroTop = heroScreen.getBoundingClientRect().top;
    const all = [{ pose: { ...poses.hero[0][1], y: poses.hero[0][1].y + heroTop / H, shadow: 1 } },
      ...stations.map((s) => {
        const pose = standing(s, W, H, poses);
        if (s.flavor) pose.y = poses.flavor.y + s.el.getBoundingClientRect().top / H;
        return { s, pose };
      })];
    const near = all.reduce((a, b) => (Math.abs(b.pose.y - 0.5) < Math.abs(a.pose.y - 0.5) ? b : a));
    paint(!!near.s?.flavor);
    character.shadow(near.pose.shadow);
    character.render(near.pose, null, 0);
  }

  function frame(dt) {
    const W = character.canvas.clientWidth, H = character.canvas.clientHeight;
    const poses = tall ? POSES.tall : POSES.wide;
    if (calm) return still(W, H, poses);

    const open = span(story.hero, ...OPEN);
    let pose = { ...keyed(poses.hero, story.hero), shadow: 1 - span(open, 0, 0.3) }; // a photo is not a floor
    pose.y += 1 - story.rise + Math.min(0, heroScreen.getBoundingClientRect().top) / H;
    // Hops are tied to the scroll, so the character travels only while the page does
    let hop = null;
    if (story.hero > 0 && story.hero < 0.3) hop = story.hero / 0.3;
    else if (story.hero > 0.34 && story.hero < 0.56) hop = span(story.hero, 0.34, 0.56);

    let inFlavors = false;
    for (const s of stations) {
      const r = s.el.getBoundingClientRect();
      const goal = s.flavor ? clamp01(1 - r.top / H) : clamp01((1.04 - r.bottom / H) / (tall ? 0.22 : 0.32));
      s.k += (goal - s.k) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - s.k) < 0.004) s.k = goal;
      if (s.k === 1 && !s.arrived) { s.arrived = true; if (s.move) character.play(s.move); }
      if (s.k === 0) s.arrived = false;
      if (s.k === 0) continue;
      pose.y = Math.min(1.35, Math.max(-0.35, pose.y)); // enter from just outside the screen
      pose = mix(pose, standing(s, W, H, poses), smooth(s.k));
      hop = s.k < 1 ? (s.flavor ? (s.k * 2) % 1 : s.k) : null;
      if (s.k > 0.45) inFlavors = !!s.flavor || !!s.el.closest('.menu');
    }
    paint(inFlavors);
    character.shadow(pose.shadow);
    character.render(pose, hop, dt);

    if (story.hero > 0 || photo.style.clipPath === '') {
      const sun = character.sun();
      const reach = Math.hypot(Math.max(sun.x, W - sun.x), Math.max(sun.y, H - sun.y)) + 4;
      photo.style.clipPath = open >= 1 ? 'none' : `circle(${(open * open * reach).toFixed(1)}px at ${sun.x.toFixed(1)}px ${sun.y.toFixed(1)}px)`;
    }
  }

  createCharacter($('#mascot'), 'assets/sunset-mascot.glb').then((c) => {
    character = c;
    paint(false, 0);
    gsap.to(story, { rise: 1, duration: calm ? 0 : 1.4, ease: 'power3.out' });
    gsap.ticker.add((_, ms) => frame(Math.min(ms / 1000, 0.05)));
  }).catch((err) => {
    // No WebGL or no model: the page still works, and the photo opens from the center
    console.error(err);
    gsap.ticker.add(() => {
      if (!calm) photo.style.clipPath = `circle(${span(story.hero, ...OPEN) * 75}% at 50% 50%)`;
    });
  });

  window.story = { state: story, show, goTo, frame, stations, get character() { return character; }, get index() { return index; } };
}

try { start(); } catch (err) { console.error(err); root.classList.remove('js'); }
