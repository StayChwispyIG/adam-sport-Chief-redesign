/* The full-screen menu: names that stretch, scenes that wipe across at the angle of the hero shapes. */
import { animate, createTimeline, stagger } from 'animejs';
import { create } from './globe.js';

const SLANT = .42;   // how far the wipe leans, as a share of the height
const INK = { light: ['#141414', '#f5f3ee'], dark: ['#f5f3ee', '#141414'] };

export function menu(root, opts) {
  const $ = s => [...root.querySelectorAll(s)], names = $('.mg-n'), scenes = $('.mg-s'), rise = $('.mg-up');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches || root.clientWidth < 861;
  const wide = names.map(() => ({ w: 62 })), runs = new Set(), back = document.activeElement;
  let now = -1, depth = 1, timer = 0, globe = null, busy = false, dead = false;
  const play = a => { runs.add(a); return a; };
  const wipe = (el, p) => {
    const w = root.clientWidth, lean = root.clientHeight * SLANT, x = w - p * (w + lean);
    el.style.clipPath = p >= 1 ? 'none' : `polygon(${x}px 0, 101% 0, 101% 101%, ${x + lean}px 101%)`;
  };
  const stretch = i => names.forEach((el, k) => {
    const o = wide[k], to = k === i ? 125 : 62, set = () => { el.style.fontStretch = o.w + '%'; };
    if (o.a) o.a.pause(); if (o.w === to) return set(); if (calm) { o.w = to; return set(); }
    o.a = play(animate(o, { w: to, duration: k === i ? 720 : 420, ease: k === i ? 'outBack(1.25)' : 'outCubic', onUpdate: set }));
  });
  const enter = i => {   // each scene arrives its own way
    if (calm) return; const art = scenes[i].querySelectorAll('.mg-art'), card = scenes[i].querySelector('.mg-c');
    const from = [{ scale: [.82, 1] }, { x: ['-34%', '0%'], rotate: [-3, 0] }, { rotate: [-26, 0], y: ['18%', '0%'] }, { x: ['-46%', '0%'], y: ['-55%', '0%'] }][i];
    play(animate(art, { ...from, duration: 1050, delay: stagger(90), ease: 'outExpo' }));
    if (card) play(animate(card, { y: [46, 0], opacity: [0, 1], duration: 620, delay: 260, ease: 'outCubic' }));
  };
  function show(i, first) {
    if (i === now || dead) return; const old = scenes[now], next = scenes[i]; now = i;
    names.forEach((el, k) => el.classList.toggle('on', k === i)); stretch(i);
    const ink = INK[next.dataset.ink || (next.className.includes('mg-dk') ? 'dark' : 'light')]; root.style.setProperty('--m-fg', ink[0]); root.style.setProperty('--m-bg', ink[1]);
    next.style.display = 'block'; next.style.zIndex = ++depth;
    const canvas = next.querySelector('canvas'); if (canvas && !globe) globe = create(canvas, { spots: [], total: opts.total });
    const done = () => scenes.forEach((s, k) => { if (k !== now) s.style.display = 'none'; });
    if (first || calm) { next.style.clipPath = 'none'; done(); } else {
      const o = { p: 0 }; wipe(next, 0); play(animate(o, { p: 1, duration: 780, ease: 'inOutQuart', onUpdate: () => wipe(next, o.p), onComplete: () => { wipe(next, 1); if (scenes[now] === next) done(); } }));
    }
    enter(i);
  }
  const rest = () => { clearInterval(timer); timer = 0; };
  const pick = i => () => { rest(); if (!busy) show(i); };
  const offs = []; const on = (el, t, f, o) => { el.addEventListener(t, f, o); offs.push(() => el.removeEventListener(t, f, o)); };
  names.forEach((el, i) => { on(el, 'pointerenter', e => { if (e.pointerType === 'mouse') pick(i)(); }); on(el, 'focus', () => { if (el.matches(':focus-visible')) pick(i)(); }); on(el, 'pointerdown', pick(i)); });
  on(root, 'keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); return opts.onClose(); }
    const k = names.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); names[(k < 0 ? now : k + d + names.length) % names.length].focus(); }
    if (e.key === 'Tab') { const f = $('a,button').filter(x => x.offsetParent), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  show(0, true);
  if (!calm) {
    busy = true; const o = { p: 0 }; wipe(root, 0);
    play(createTimeline({ onComplete: () => { busy = false; } }).add(o, { p: 1, duration: 860, ease: 'inOutQuart', onUpdate: () => wipe(root, o.p), onComplete: () => wipe(root, 1) }, 0)
      .add(names.map(n => n.firstElementChild), { y: ['112%', '0%'], duration: 820, delay: stagger(75), ease: 'outExpo' }, 330)
      .add(rise, { y: [28, 0], opacity: [0, 1], duration: 520, delay: stagger(60), ease: 'outCubic' }, 720));
    if (touch) timer = setInterval(() => show((now + 1) % scenes.length), 3600);   // no hover on a phone, so the menu shows itself off until it is touched
  }
  if (opts.focus !== false) { const x = root.querySelector('.mg-x'); if (x) x.focus({ preventScroll: true }); }
  const api = {
    show, get scene() { return now; },
    close(then) {
      rest(); const end = () => { then(); if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); };
      if (calm) return end(); if (busy === 'out') return; busy = 'out'; const o = { p: 1 };
      play(animate(o, { p: 0, duration: 560, ease: 'inOutQuart', onUpdate: () => wipe(root, Math.min(.9999, o.p)), onComplete: end }));
    },
    destroy() { dead = true; rest(); runs.forEach(a => a.pause()); offs.forEach(f => f()); if (globe) globe.destroy(); }
  };
  return api;
}
