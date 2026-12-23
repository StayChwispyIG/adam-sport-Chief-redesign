/* The four play buttons in the footer: Turbo, Hammer, Gravity, Runaway.
   Nothing here changes the page for good. Every mode puts back what it moved. */
import { animate } from 'animejs';
import Matter from 'matter-js';

const INK = '#141414', TAN = '#d3aa79', BONE = '#f5f3ee';
const SVG = 'http://www.w3.org/2000/svg', LEAN = 115, SPAN = 1500, SHIFT = SPAN / Math.sin(LEAN * Math.PI / 180);
const CSS = `
.pf-b{transition:flex-grow .45s cubic-bezier(.2,.9,.25,1.15),background-color .2s,color .2s}
.pf-b span{transition:font-stretch .45s cubic-bezier(.2,.9,.25,1.15)}
.pf-b[aria-pressed=true]{flex-grow:1.7!important;background:${BONE}!important;color:${INK}!important;border-color:${BONE}!important}
.pf-b[aria-pressed=true] span{font-stretch:125%!important}
@media(hover:hover){.pf-b:hover{flex-grow:1.7!important}.pf-b:hover span{font-stretch:125%!important}}
.pz{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.pz-dock{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:29;display:flex;flex-direction:column;gap:8px;align-items:center;font-family:Archivo,'Helvetica Neue',Arial,sans-serif}
.pz-pill{display:flex;align-items:center;gap:6px;padding:6px 6px 6px 22px;border-radius:32px;background:${BONE};color:${INK};box-shadow:0 14px 34px rgb(0 0 0/.42);font-size:16px;font-weight:650;white-space:nowrap;user-select:none;-webkit-user-select:none}
.pz-pill p{margin:0 12px 0 0;min-width:92px}
.pz-pill button{min-height:46px;padding:0 20px;border:0;border-radius:24px;background:${INK};color:${BONE};font:inherit;font-weight:750;font-stretch:112%;cursor:pointer}
.pz-pill button+button{background:#e6dccd;color:${INK}}
.pz-pill button:hover{background:#65432c;color:${BONE}}
.pz-pill button:focus-visible{outline:3px solid #65432c;outline-offset:2px}
.pz-bow{position:absolute;top:0;bottom:0;left:-${Math.ceil(SHIFT)}px;right:0;background:repeating-linear-gradient(${LEAN}deg,#ff1f3d 0,#ff8a00 ${SPAN / 6}px,#ffe600 ${SPAN / 3}px,#14d65c ${SPAN / 2}px,#0a9bff ${SPAN / 1.5}px,#9b2cff ${SPAN / 1.2}px,#ff1f3d ${SPAN}px);animation:pz-run var(--pz-t) linear infinite;will-change:transform}
.pz-bow.a{mix-blend-mode:color}.pz-bow.b{opacity:.42}
@keyframes pz-run{to{transform:translateX(${SHIFT}px)}}
.pz-line{position:absolute;left:0;height:3px;border-radius:3px;background:linear-gradient(90deg,rgb(255 255 255/0),rgb(255 255 255/.85))}
[data-turbo] :is(h1,h2,h3){transform:skewX(-12deg);transform-origin:0 100%}
[data-turbo] :is(h1,h2,h3),[data-turbo-out] :is(h1,h2,h3){transition:transform .5s cubic-bezier(.2,.9,.25,1.3)}
[data-hammer],[data-hammer] *{user-select:none;-webkit-user-select:none}
@media(hover:hover){[data-hammer] *{cursor:none!important}[data-hammer] .pf,[data-hammer] .pf *{cursor:pointer!important}}
.pz-ham{position:fixed;left:0;top:0;width:104px;height:104px;margin:-30px 0 0 -18px;z-index:28;pointer-events:none;transform-origin:88% 92%;filter:drop-shadow(0 8px 8px rgb(0 0 0/.4))}
.pz-crk{position:absolute;left:0;top:0;z-index:24;pointer-events:none;overflow:hidden}
.pz-crk svg{position:absolute;left:0;top:0;width:100%;height:100%}
.pz-sh{position:absolute}
[data-fell]{visibility:hidden!important}
.pz-fall{pointer-events:none;z-index:25}
.pz-it{position:absolute!important;left:0!important;top:0!important;margin:0!important;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;will-change:transform;animation:none!important;transition:none!important}
.pz-it *{pointer-events:none!important;animation:none!important;transition:none!important}
.pz-it.held{cursor:grabbing}
[data-run-in]{display:inline-block!important}
`;
const HAMMER = `<svg viewBox="0 0 104 104" width="104" height="104"><path d="M40 36 96 92a7 7 0 0 1-10 10L30 46z" fill="#65432c" stroke="${INK}" stroke-width="3"/><path d="M70 66 96 92a7 7 0 0 1-10 10L60 76z" fill="${INK}"/><path d="M12 40 40 12l8 8-4 6 8 8-20 20-8-8-6 4z" fill="#c9c4bb" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M52 34 70 16c-8-9-20-10-28-6l4 10z" fill="#8f8a82" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const vis = c => c && c !== 'transparent' && !/^rgba\(.*, 0\)$/.test(c);
const lum = c => { const [r, g, b] = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return (r * .3 + g * .59 + b * .11) / 255; };
function surface(el) { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (vis(c)) return c; } return INK; }

export function play(row) {
  const page = row.parentElement, root = document.documentElement, body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const btns = [...row.querySelectorAll('button')], NAMES = ['turbo', 'hammer', 'gravity', 'runaway'], on = {};
  const css = mk('style'); css.textContent = CSS; document.head.append(css);
  const dock = mk('div', 'pz-dock'); body.append(dock);

  const listen = () => { const offs = []; const f = (el, t, fn, o) => { el.addEventListener(t, fn, o); offs.push(() => el.removeEventListener(t, fn, o)); }; f.off = () => offs.forEach(x => x()); return f; };
  function pill(text, acts) {
    const p = mk('div', 'pz-pill'), t = mk('p'); t.setAttribute('role', 'status'); t.textContent = text; p.append(t);
    for (const [label, fn] of acts) { const b = mk('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; p.append(b); }
    dock.append(p); if (!calm) animate(p, { y: [70, 0], opacity: [0, 1], duration: 480, ease: 'outBack(1.4)' });
    return { say: s => { if (t.textContent !== s) t.textContent = s; }, el: p, off: () => p.remove() };
  }
  const jolt = n => { if (!calm) animate(page, { x: [n, -n * .7, n * .4, 0], y: [n * .6, -n * .4, 0], duration: 230, ease: 'linear', onComplete: () => { page.style.transform = ''; } }); };

  /* ---------- Turbo ---------- */
  function turbo() {
    const box = mk('div', 'pz'), p = pill('Turbo is on', [['Stop', () => set('turbo', false)]]); box.setAttribute('aria-hidden', 'true'); box.style.zIndex = 26;
    // one full rainbow takes 3 seconds to pass, so no spot on the page flickers fast enough to be a seizure risk
    box.style.setProperty('--pz-t', calm ? '20s' : '3s');
    // blending only reaches the page if each colour layer sits directly on it
    const wrap = c => { const w = mk('div', 'pz'); w.setAttribute('aria-hidden', 'true'); w.style.zIndex = 26; if (c === 'a') w.style.mixBlendMode = 'color'; w.append(mk('div', 'pz-bow ' + (c === 'b' ? 'b' : ''))); w.style.setProperty('--pz-t', calm ? '20s' : '3s'); body.append(w); return w; };
    const layers = [wrap('a'), wrap('b')]; body.append(box);
    const cut = q => { const w = innerWidth, lean = Math.min(innerHeight, 1400) * .42, x = q * (w + lean); for (const l of layers) l.style.clipPath = q >= 1 ? 'none' : `polygon(0 0, ${x}px 0, ${x - lean}px 100%, 0 100%)`; };
    let lines = null;
    if (!calm) {
      page.dataset.turbo = ''; const o = { q: 0 }; cut(0); animate(o, { q: 1, duration: 700, ease: 'inQuart', onUpdate: () => cut(o.q), onComplete: () => { cut(1); jolt(9); } });
      const n = innerWidth < 861 ? 9 : 16, els = [...Array(n)].map(() => { const l = mk('i', 'pz-line'); l.style.width = rnd(160, 460) + 'px'; l.style.top = rnd(0, 100) + '%'; l.style.opacity = rnd(.25, .7); box.append(l); return l; });
      lines = els.map(l => animate(l, { x: [-500, innerWidth + 100], duration: rnd(420, 900), delay: rnd(500, 1500), loop: true, loopDelay: rnd(150, 900), ease: 'linear', onLoop: () => { l.style.top = rnd(0, 100) + '%'; } }));
    }
    return () => {
      p.off(); if (lines) lines.forEach(l => l.pause()); delete page.dataset.turbo; page.dataset.turboOut = ''; setTimeout(() => { delete page.dataset.turboOut; }, 600);
      const all = [box, ...layers]; if (calm) return all.forEach(e => e.remove()); animate(all, { opacity: 0, duration: 320, ease: 'linear', onComplete: () => all.forEach(e => e.remove()) });
    };
  }

  /* ---------- Hammer ---------- */
  function hammer() {
    const L = listen(), hurt = new Map(), box = mk('div', 'pz-crk'), svg = document.createElementNS(SVG, 'svg'), tool = mk('div', 'pz-ham', HAMMER); let hits = 0, swing = null, gone = 0;
    box.setAttribute('aria-hidden', 'true'); tool.setAttribute('aria-hidden', 'true'); tool.style.opacity = 0; box.append(svg); body.append(box, tool); page.dataset.hammer = '';
    const size = () => { const r = page.getBoundingClientRect(); box.style.width = r.width + 'px'; box.style.height = r.height + 'px'; }; size();
    const p = pill('Hit anything', [['Reset', () => mend()], ['Stop', () => set('hammer', false)]]);
    const mine = e => e.target instanceof Element && page.contains(e.target) && !row.contains(e.target) && !e.target.closest('.mg');
    const place = (x, y) => { tool.style.left = x + 'px'; tool.style.top = y + 'px'; };
    const chop = () => { if (swing) swing.pause(); tool.style.opacity = 1; swing = animate(tool, { rotate: calm ? [0, 0] : [38, -14, 0], duration: 260, ease: 'outQuad' }); };

    function skin(el) {   // what a broken piece is made of: the photo under the hammer, or the flat colour
      if (el.localName !== 'img') { const c = surface(el); return { c, at: () => `background:${c}` }; }
      const b = el.getBoundingClientRect(), s = getComputedStyle(el), nw = el.naturalWidth || 1, nh = el.naturalHeight || 1, k = s.objectFit === 'cover' ? Math.max(b.width / nw, b.height / nh) : s.objectFit === 'contain' ? Math.min(b.width / nw, b.height / nh) : 0;
      const w = k ? nw * k : b.width, h = k ? nh * k : b.height, ox = b.left + scrollX + (b.width - w) / 2, oy = b.top + scrollY + (b.height - h) / 2, c = surface(el.parentElement);
      return { c: 'photo', at: (x, y) => `background:url("${el.currentSrc || el.src}") ${ox - x}px ${oy - y}px/${w}px ${h}px no-repeat ${c}` };
    }
    function crack(x, y, el) {
      const s = skin(el), photo = s.c === 'photo', light = !photo && lum(s.c) > .45, line = light ? INK : BONE, under = light ? BONE : INK, hole = light ? '#0d0b09' : TAN;
      const n = Math.round(rnd(9, 13)), rays = [], g = document.createElementNS(SVG, 'g'), big = rnd(.85, 1.25);
      for (let i = 0; i < n; i++) { const a = (i + rnd(-.3, .3)) / n * Math.PI * 2, len = rnd(95, 230) * big, pts = []; let t = a; for (const r of [rnd(13, 25), rnd(38, 58), rnd(78, 104), len]) { t += rnd(-.13, .13); pts.push([x + Math.cos(t) * r * big, y + Math.sin(t) * r * big]); } rays.push(pts); }
      const P = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1), poly = a => 'M' + a.map(P).join('L') + 'Z'; let d = '', thin = '', out = poly(rays.map(r => r[0])); const bits = [rays.map(r => r[0])];
      rays.forEach((r, i) => { const z = rays[(i + 1) % n]; d += 'M' + r.slice(0, 3).map(P).join('L'); thin += 'M' + P(r[2]) + 'L' + P(r[3]); if (Math.random() < .5) { const f = Math.atan2(r[3][1] - r[1][1], r[3][0] - r[1][0]) + rnd(-.8, .8), q = rnd(24, 62); thin += 'M' + P(r[2]) + 'L' + P([r[2][0] + Math.cos(f) * q, r[2][1] + Math.sin(f) * q]); }
        if (Math.random() < .42) { const a = [r[0], r[1], z[1], z[0]]; out += poly(a); bits.push(a); } else if (Math.random() < .7) d += 'M' + P(r[1]) + 'L' + P(z[1]); if (Math.random() < .45) thin += 'M' + P(r[2]) + 'L' + P(z[2]); });
      const add = (dd, st, w, o, fill, mv) => { const e = document.createElementNS(SVG, 'path'); e.setAttribute('d', dd); e.setAttribute('fill', fill || 'none'); if (st) { e.setAttribute('stroke', st); e.setAttribute('stroke-width', w); e.setAttribute('stroke-linejoin', 'round'); } e.setAttribute('opacity', o); if (mv) e.setAttribute('transform', `translate(${mv} ${mv})`); g.append(e); };
      add(d, under, 2.4, .5, 0, 1.4); add(thin, under, 1.4, .4, 0, 1); add(d, line, 2, .92); add(thin, line, 1.1, .75); add(out, line, 1.5, 1, hole);
      svg.append(g); while (svg.childElementCount > 70) svg.firstChild.remove();
      if (calm) return;
      for (let i = 0; i < 9; i++) { const a = rnd(0, 6.3), r = rnd(4, 40), c = [x + Math.cos(a) * r, y + Math.sin(a) * r], q = rnd(4, 11); bits.push([0, 1, 2].map(k => [c[0] + Math.cos(a + k * 2.1) * q, c[1] + Math.sin(a + k * 2.1) * q])); }
      bits.forEach((b, i) => { const X = b.map(q => q[0]), Y = b.map(q => q[1]), l = Math.min(...X), t = Math.min(...Y), e = mk('i', 'pz-sh'); if (!i) return;
        e.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(...X) - l}px;height:${Math.max(...Y) - t}px;clip-path:polygon(${b.map(q => (q[0] - l) + 'px ' + (q[1] - t) + 'px').join()});${s.at(l, t)}`; if (!photo && i % 3 === 0) e.style.filter = 'brightness(1.25)'; box.append(e);
        const o = { x: 0, y: 0, r: 0 }, vx = (l - x) * rnd(1.4, 3.4) + rnd(-60, 60), vy = rnd(-330, -60), vr = rnd(-500, 500); animate(o, { t: [0, 1.15], duration: 1150, ease: 'linear', onUpdate: () => { const t = o.t || 0; e.style.transform = `translate(${vx * t}px,${vy * t + 1050 * t * t}px) rotate(${vr * t}deg)`; }, onComplete: () => e.remove() }); });
    }
    function wound(el, x, y) {   // the thing you hit gives way: knocked loose, then hanging, then off the wall
      const t = el.closest('a,button,h1,h2,h3,p,img,figure,small,time,b,label,select'); if (!t || !page.contains(t) || /inline$/.test(getComputedStyle(t).display)) return;
      const r = t.getBoundingClientRect(), huge = r.width * r.height > innerWidth * Math.min(innerHeight, 1000) * .34, h = hurt.get(t) || { n: 0, r: 0, y: 0, css: ['rotate', 'translate', 'transformOrigin'].map(k => [k, t.style[k]]) }; hurt.set(t, h); h.n++;
      if (h.a) h.a.pause(); const go = (r1, y1, ms, ease, done) => { h.a = animate(h, { r: r1, y: y1, duration: calm ? 1 : ms, ease, onUpdate: () => { t.style.rotate = h.r + 'deg'; if (h.y) t.style.translate = `0 ${h.y}px`; }, onComplete: done }); };
      const side = x < r.left + r.width / 2 ? 1 : -1, soft = Math.min(1, 420 / Math.max(r.width, 1));
      if (huge || h.n < 3) return go(h.r + rnd(.6, 1.7) * (Math.random() < .5 ? -1 : 1) * (huge ? .3 : soft), 0, 420, 'outElastic(1,.4)');
      if (h.n < 5) { if (h.n === 3) t.style.transformOrigin = side > 0 ? '100% 0' : '0 0'; return go((side > 0 ? -1 : 1) * Math.min(24, 5200 / Math.max(r.width, 90)) * (h.n - 1.6) / 1.6, 0, 1500, 'outElastic(1,.28)'); }
      go(h.r * 2.6, 1100, 900, 'inQuad', () => { t.dataset.fell = ''; }); gone++;
    }
    function hit(x, y, touch) {
      const el = document.elementsFromPoint(x, y).find(e => page.contains(e) && !row.contains(e)); if (!el) return; place(x, y); chop(); hits++; size();
      const go = () => { const r = page.getBoundingClientRect(); crack(x - r.left, y - r.top, el); wound(el, x, y); jolt(5); if (navigator.vibrate) try { navigator.vibrate(22); } catch (e) {} p.say(hits + (hits === 1 ? ' hit' : ' hits') + (gone ? `, ${gone} down` : '')); };
      setTimeout(go, calm ? 0 : 70); if (touch) { clearTimeout(tool._t); tool._t = setTimeout(() => { tool.style.opacity = 0; }, 520); }
    }
    function mend() {
      hits = gone = 0; p.say('Hit anything'); const olds = [...svg.childNodes]; if (calm) olds.forEach(g => g.remove()); else if (olds.length) animate(olds, { opacity: 0, duration: 380, ease: 'linear', onComplete: () => olds.forEach(g => g.remove()) });
      hurt.forEach((h, t) => { if (h.a) h.a.pause(); delete t.dataset.fell; animate(h, { r: 0, y: 0, duration: calm ? 1 : 620, ease: 'outBack(1.3)', onUpdate: () => { t.style.rotate = h.r + 'deg'; t.style.translate = `0 ${h.y}px`; }, onComplete: () => { if (hurt.get(t) !== h) for (const [k, v] of h.css) t.style[k] = v; } }); }); hurt.clear();
    }
    L(document, 'pointermove', e => { if (e.pointerType !== 'mouse') return; place(e.clientX, e.clientY); tool.style.opacity = mine(e) ? 1 : 0; }, { passive: true });
    L(document, 'pointerdown', e => { if (!mine(e)) return; e.stopPropagation(); if (e.pointerType === 'mouse' && !e.button) hit(e.clientX, e.clientY); }, true);
    L(document, 'mousedown', e => { if (mine(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
    L(document, 'click', e => { if (!mine(e) || !e.detail) return; e.preventDefault(); e.stopPropagation(); if (e.pointerType && e.pointerType !== 'mouse') hit(e.clientX, e.clientY, true); }, true);
    return () => { L.off(); mend(); p.off(); tool.remove(); delete page.dataset.hammer; setTimeout(() => box.remove(), 450); };
  }

  /* ---------- Gravity ---------- */
  const KEEP = 'display position top right bottom left float width height min-width min-height max-width box-sizing padding-top padding-right padding-bottom padding-left margin-top margin-right margin-bottom margin-left border-top border-right border-bottom border-left border-radius background-color background-image background-size background-position color font-family font-size font-weight font-stretch font-style line-height letter-spacing text-align text-decoration-line text-decoration-thickness text-underline-offset text-transform white-space text-wrap flex-direction flex-wrap flex-grow flex-shrink flex-basis align-items align-self justify-content justify-self gap grid-template-columns grid-column grid-row order object-fit object-position aspect-ratio transform opacity overflow box-shadow fill stroke stroke-width stroke-linecap stroke-linejoin z-index'.split(' ');
  function freeze(a, b) { const s = getComputedStyle(a); b.style.cssText = KEEP.map(k => k + ':' + s.getPropertyValue(k)).join(';'); [...b.attributes].forEach(t => { if (/^(ref|href|id|on.*|data-.*|tabindex)$/i.test(t.name)) b.removeAttribute(t.name); }); if (a.localName === 'canvas') { b.width = a.width; b.height = a.height; try { b.getContext('2d').drawImage(a, 0, 0); } catch (e) {} } if (b.localName === 'img') { b.loading = 'eager'; b.draggable = false; } [...a.children].forEach((c, i) => b.children[i] && freeze(c, b.children[i])); }
  function pieces() {
    const W = innerWidth, out = [], wide = W < 861 ? .97 : .46;
    const seen = r => r.width > 6 && r.height > 6 && r.right > 4 && r.left < W - 4;
    const words = el => { const tw = document.createTreeWalker(el, 4), s = getComputedStyle(el), c = surface(el); for (let t; (t = tw.nextNode());) for (const m of t.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); const r = g.getBoundingClientRect(); if (seen(r)) out.push({ el, r: { left: r.left - 8, top: r.top, width: r.width + 16, height: r.height }, rank: 1, make: () => { const w = mk('div'); w.textContent = m[0]; w.style.cssText = `background:${c};color:${s.color};font:${s.fontWeight} ${s.fontSize}/${r.height}px ${s.fontFamily};font-stretch:${s.fontStretch};letter-spacing:${s.letterSpacing};white-space:nowrap;text-align:center;border-radius:3px`; return w; } }); } };
    const whole = (el, rank) => { const r = el.getBoundingClientRect(); if (!seen(r)) return; const own = vis(getComputedStyle(el).backgroundColor), pic = /^(img|canvas|svg)$/.test(el.localName), pad = own || pic ? 0 : 8, round = el.localName === 'canvas', c = surface(el);
      if (round) { const d = Math.min(r.width, r.height) * .9; return out.push({ el, round, rank: 0, r: { left: r.left + (r.width - d) / 2, top: r.top + (r.height - d) / 2, width: d, height: d }, make: () => { const w = mk('div'), v = mk('canvas'), k = el.width / r.width; v.width = v.height = d * k; v.getContext('2d').drawImage(el, -(r.width - d) / 2 * k, -(r.height - d) / 2 * k); v.style.cssText = 'width:100%;height:100%;display:block'; w.style.cssText = `background:${c};border-radius:50%;overflow:hidden;border:2px solid ${INK}`; w.append(v); return w; } }); }
      out.push({ el, rank, slim: pic && !own ? .84 : 1, r: { left: r.left - pad, top: r.top - pad / 2, width: r.width + pad * 2, height: r.height + pad }, make: () => { const q = el.cloneNode(true); freeze(el, q); q.style.transform = 'none'; q.style.opacity = 1; if (!pad) return q; q.style.position = 'static'; q.style.margin = '0'; q.style.width = r.width + 'px'; q.style.minWidth = '0'; const w = mk('div'); w.style.cssText = `background:${c};padding:${pad / 2}px ${pad}px;border-radius:3px;box-sizing:border-box`; w.append(q); return w; } }); };
    (function walk(el) {
      if (el === row || /^(script|style|template|br)$/.test(el.localName) || (el.classList && (el.classList.contains('mg') || el.classList.contains('shade')))) return; const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return;
      if (/^h[1-3]$/.test(el.localName)) return words(el); if (/^(img|canvas)$/.test(el.localName)) return whole(el, 0);
      const r = el.getBoundingClientRect(), text = [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()), small = r.width < W * wide && r.height < 240;
      if (el !== page && small && /^(a|button|label|svg)$/.test(el.localName)) return whole(el, 2); if (el !== page && small && vis(s.backgroundColor) && r.height > 6) return whole(el, 2);
      if (/^(input|select|svg)$/.test(el.localName) || (text && el !== page)) return whole(el, 3); [...el.children].forEach(walk);
    })(page);
    return out;
  }
  function gravity() {
    const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter, W = innerWidth, H = innerHeight, phone = W < 861, tall = Math.min(H, 1000);
    const L = listen(), box = mk('div', 'pz pz-fall'), all = pieces(), cap = phone ? 62 : 130; box.setAttribute('aria-hidden', 'true');
    const p = pill('Drag anything', [['Reset', () => set('gravity', false)]]);
    const shown = q => q.r.top + q.r.height > 0 && q.r.top < H; all.forEach(q => { q.in = shown(q); q.k = Math.min(1, W * (phone ? .56 : .32) / q.r.width, tall * .42 / q.r.height); });
    // what is on screen falls first, then the best of the rest of the page rains in after it, up to what the screen can hold
    let room = W * tall * .6, n = 0; const picked = [], order = [...all].sort((a, b) => (H <= 1400 ? b.in - a.in : 0) || a.rank - b.rank || Math.random() - .5), pics = { a: 0 };
    for (const q of order) { const a = q.r.width * q.r.height * q.k * q.k; if (n >= cap || (a > room && !(q.in && H <= 1400))) continue; if ((!q.in || H > 1400) && q.rank === 0 && (pics.a += a) > W * tall * .3) continue; room -= a; n++; picked.push(q); }
    const engine = Engine.create({ enableSleeping: true }); engine.gravity.y = 1.15 * clamp(H / 1000, 1, 2.5); const solid = { isStatic: true, friction: .8 };
    const pr = p.el.getBoundingClientRect(), pw = p.el.offsetWidth, ph = p.el.offsetHeight;
    Composite.add(engine.world, [Bodies.rectangle(W / 2, H + 200, W + 2000, 400, solid), Bodies.rectangle(-200, H / 2 - 5000, 400, H + 12000, solid), Bodies.rectangle(W + 200, H / 2 - 5000, 400, H + 12000, solid), Bodies.rectangle(pr.left + pr.width / 2, H - 20 - ph / 2, pw, ph, { ...solid, chamfer: { radius: ph / 2 - 1 } })]);
    let late = 0;
    const items = picked.map(q => { const r = q.r, w = r.width * q.k * (q.slim || 1), h = r.height * q.k * (q.slim || 1), el = q.make(); el.classList.add('pz-it'); el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.boxSizing = 'border-box';
      const home = [r.left + r.width / 2, r.top + r.height / 2], x = clamp(home[0], w / 2 + 2, Math.max(w / 2 + 2, W - w / 2 - 2)), y = q.in ? home[1] : -h / 2 - 40 - rnd(0, 200), opt = { friction: .5, frictionAir: .012, restitution: q.round ? .55 : .18, density: .0012 };
      const b = q.round ? Bodies.circle(x, y, w / 2, opt) : Bodies.rectangle(x, y, w, h, opt); Body.setAngle(b, q.in ? 0 : rnd(-.5, .5));
      const it = { q, el, b, home, at: q.in ? 120 + clamp(1 - home[1] / H, 0, 1) * 520 + rnd(0, 160) : 700 + (late++) * (phone ? 95 : 55), k: q.in ? 1 : q.k }; el._it = it; box.append(el); return it; });
    const paint = it => { const { x, y } = it.b.position; it.el.style.transform = `translate(${x - it.q.r.width / 2}px,${y - it.q.r.height / 2}px) rotate(${it.b.angle}rad) scale(${it.k})`; };
    items.forEach(paint); body.append(box); const hidden = new Set(all.map(q => q.el)); hidden.forEach(e => { e.dataset.fell = ''; });
    const lock = [root.style.overflow, root.style.scrollbarGutter], bar = innerWidth - root.clientWidth; root.style.overflow = 'hidden'; if (bar) root.style.scrollbarGutter = 'stable';
    let raf = 0, last = performance.now(), acc = 0, t = 0, held = null, top = 1; const waiting = new Set(items);
    const frame = now => { raf = requestAnimationFrame(frame); acc = Math.min(acc + now - last, 50); last = now;
      while (acc >= 16.6) { acc -= 16.6; t += 16.6; waiting.forEach(it => { if (t > it.at) { waiting.delete(it); Composite.add(engine.world, it.b); Body.setAngularVelocity(it.b, rnd(-.03, .03)); } }); Engine.update(engine, 16.6); }
      for (const it of items) { if (it.k > it.q.k && !waiting.has(it)) it.k = Math.max(it.q.k, it.k - .03); if (!it.b.isSleeping || it.k !== it.q.k) paint(it); if (it.b.position.y > H + 300) { Body.setPosition(it.b, { x: W / 2, y: -100 }); Body.setVelocity(it.b, { x: 0, y: 0 }); } } };
    raf = requestAnimationFrame(frame);
    const wake = () => Composite.allBodies(engine.world).forEach(b => { if (!b.isStatic) Sleeping.set(b, false); });
    const drop = () => { if (!held) return; Composite.remove(engine.world, held.c); held.it.el.classList.remove('held'); held = null; };
    L(box, 'pointerdown', e => { const it = e.target._it; if (!it || waiting.has(it)) return; e.preventDefault(); drop(); wake(); const c = it.b.position, dx = e.clientX - c.x, dy = e.clientY - c.y;
      held = { it, id: e.pointerId, c: Constraint.create({ pointA: { x: e.clientX, y: e.clientY }, bodyB: it.b, pointB: { x: dx, y: dy }, length: 0, stiffness: .16, damping: .12 }) }; Composite.add(engine.world, held.c); it.el.style.zIndex = ++top; it.el.classList.add('held'); try { it.el.setPointerCapture(e.pointerId); } catch (x) {} });
    L(document, 'pointermove', e => { if (held && e.pointerId === held.id) { Sleeping.set(held.it.b, false); held.c.pointA = { x: clamp(e.clientX, 0, W), y: clamp(e.clientY, 0, H - 6) }; } });
    L(document, 'pointerup', drop); L(document, 'pointercancel', drop); L(window, 'resize', () => { if (Math.abs(innerWidth - W) > 40) set('gravity', false); });
    const api = { items, waiting }; gravity.now = api;
    return () => { L.off(); drop(); cancelAnimationFrame(raf); p.off(); box.style.pointerEvents = 'none'; gravity.now = null;
      const end = () => { box.remove(); hidden.forEach(e => delete e.dataset.fell); [root.style.overflow, root.style.scrollbarGutter] = lock; }; if (calm) return end();
      const o = { q: 0 }, from = items.map(it => [it.b.position.x, it.b.position.y, Math.atan2(Math.sin(it.b.angle), Math.cos(it.b.angle)), it.k]);
      animate(o, { q: 1, duration: 780, ease: 'inOutCubic', onUpdate: () => items.forEach((it, i) => { const f = from[i], q = o.q, y = it.q.in ? it.home[1] : -it.q.r.height, m = (a, b) => a + (b - a) * q; it.el.style.transform = `translate(${m(f[0], it.home[0]) - it.q.r.width / 2}px,${m(f[1], y) - it.q.r.height / 2}px) rotate(${m(f[2], 0)}rad) scale(${m(f[3], it.q.in ? 1 : f[3])})`; }), onComplete: end }); };
  }

  /* ---------- Runaway ---------- */
  function runaway() {
    const L = listen(), items = new Map(), p = pill('Catch a button', [['Stop', () => set('runaway', false)]]); let ptr = null, touch = false, raf = 0, last = 0, caught = 0, tick = 0;
    const gather = () => { for (const [el, it] of items) if (!el.isConnected) items.delete(el);
      page.querySelectorAll('a,button').forEach(el => { if (row.contains(el) || el.closest('.mg')) return; let it = items.get(el); if (!it) { it = { el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, t: 0, css: el.style.translate }; if (getComputedStyle(el).display === 'inline') { el.dataset.runIn = ''; it.inl = true; } items.set(el, it); }
        const r = el.getBoundingClientRect(), z = (el.closest('section,header,footer') || page).getBoundingClientRect(); it.l = r.left + scrollX - it.x; it.o = r.top + scrollY - it.y; it.w = r.width; it.h = r.height; it.z = [z.left + scrollX, z.top + scrollY, z.right + scrollX, z.bottom + scrollY]; }); };
    const flee = (it, now, far) => { const px = ptr.x + scrollX, py = ptr.y + scrollY, pad = 8, z = [Math.max(it.z[0], scrollX) + pad, Math.max(it.z[1], scrollY) + pad, Math.min(it.z[2], scrollX + innerWidth) - pad - it.w, Math.min(it.z[3], scrollY + innerHeight) - pad - it.h]; it.t = now;
      if (it.w > (it.z[2] - it.z[0]) * .75) { it.tx = (px > it.l + it.w / 2 ? -1 : 1) * it.w * .96; it.ty = 0; return; }   // a full-width row has nowhere to hide, so it slides off to the side
      let best = -1e9; for (let i = 0; i < 26; i++) { const a = rnd(0, 6.29), d = rnd(90, far ? 420 : 330), x = clamp(it.l + it.x + Math.cos(a) * d, z[0], Math.max(z[0], z[2])), y = clamp(it.o + it.y + Math.sin(a) * d, z[1], Math.max(z[1], z[3])), gap = Math.hypot(Math.max(x - px, 0, px - x - it.w), Math.max(y - py, 0, py - y - it.h)), s = Math.min(gap, 240) - Math.hypot(x - it.l, y - it.o) * .22; if (s > best) { best = s; it.tx = x - it.l; it.ty = y - it.o; } } };
    const frame = now => { raf = requestAnimationFrame(frame); const dt = Math.min(2.5, (now - last) / 16.7 || 1); last = now; if (now - tick > 450) { tick = now; gather(); }
      for (const it of items.values()) { const y = it.o + it.y - scrollY; if ((y > innerHeight + 300 || y < -300) && !it.x && !it.y) continue;
        if (ptr) { const px = ptr.x + scrollX, py = ptr.y + scrollY, gap = Math.hypot(Math.max(it.l + it.x - px, 0, px - it.l - it.x - it.w), Math.max(it.o + it.y - py, 0, py - it.o - it.y - it.h)); if (gap < (touch ? 46 : 78) && now - it.t > 170) flee(it, now); }
        if ((it.tx || it.ty) && now - it.t > 1500) { const px = ptr ? ptr.x + scrollX : -1e4, py = ptr ? ptr.y + scrollY : -1e4; if (Math.hypot(Math.max(it.l - px, 0, px - it.l - it.w), Math.max(it.o - py, 0, py - it.o - it.h)) > 130) it.tx = it.ty = 0; }
        it.vx = (it.vx + (it.tx - it.x) * .17 * dt) * Math.pow(.7, dt); it.vy = (it.vy + (it.ty - it.y) * .17 * dt) * Math.pow(.7, dt); it.x += it.vx * dt; it.y += it.vy * dt;
        if (!it.tx && !it.ty && Math.abs(it.x) + Math.abs(it.y) + Math.abs(it.vx) + Math.abs(it.vy) < .3) it.x = it.y = it.vx = it.vy = 0; const v = it.x || it.y ? `${it.x.toFixed(1)}px ${it.y.toFixed(1)}px` : it.css; if (v !== it.v) it.el.style.translate = it.v = v; } };
    gather(); raf = requestAnimationFrame(frame);
    const find = e => e.target instanceof Element && items.get(e.target.closest('a,button'));
    L(document, 'pointermove', e => { ptr = { x: e.clientX, y: e.clientY }; touch = e.pointerType !== 'mouse'; }, { passive: true });
    L(document, 'pointerdown', e => { ptr = { x: e.clientX, y: e.clientY }; touch = e.pointerType !== 'mouse'; const it = find(e); if (it) { p.say(++caught === 1 ? 'Caught 1, almost' : `Caught ${caught}, almost`); flee(it, performance.now(), true); } }, true);
    L(document, 'pointerup', e => { if (e.pointerType !== 'mouse') ptr = null; }); L(document, 'pointercancel', () => { ptr = null; }); L(root, 'pointerleave', () => { ptr = null; });
    // a pointer never gets the click, but the keyboard still works
    L(document, 'click', e => { if (e.detail && find(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
    return () => { L.off(); cancelAnimationFrame(raf); p.off(); for (const it of items.values()) { const end = () => { it.el.style.translate = it.css; if (it.inl) delete it.el.dataset.runIn; }; if (calm || (!it.x && !it.y)) end(); else animate(it, { x: 0, y: 0, duration: 520, ease: 'outBack(1.2)', onUpdate: () => { it.el.style.translate = `${it.x}px ${it.y}px`; }, onComplete: end }); } };
  }

  const MODES = { turbo, hammer, gravity, runaway };
  function set(name, want = !on[name]) {
    if (!!on[name] === want) return; const b = btns[NAMES.indexOf(name)]; if (b) b.setAttribute('aria-pressed', want);
    if (!want) { const off = on[name], inside = dock.contains(document.activeElement); on[name] = null; off(); if (inside && b) b.focus({ preventScroll: true }); return; }
    if (name !== 'turbo') NAMES.slice(1).forEach(n => { if (n !== name && on[n]) set(n, false); });   // these three all want the pointer, so one at a time. Turbo runs with any of them
    on[name] = MODES[name]();
  }
  const G = listen(); btns.forEach((b, i) => { b.setAttribute('aria-pressed', 'false'); G(b, 'click', () => set(NAMES[i])); });
  G(document, 'keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.mg')) NAMES.forEach(n => set(n, false)); });
  return { set, on, get fall() { return gravity.now; }, destroy() { NAMES.forEach(n => set(n, false)); G.off(); setTimeout(() => { dock.remove(); css.remove(); }, 900); } };
}
