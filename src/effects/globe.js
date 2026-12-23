/* Events globe: d3-geo draws the earth on a canvas, anime.js drives every movement. */
import { animate, createTimeline, stagger } from 'animejs';
import { geoOrthographic, geoPath, geoDistance, geoContains } from 'd3-geo';
import GEO from '../data/geo.json';
import MESH from '../data/mesh.json';

const COLOR = { sea: '#211c18', land: '#65432c', us: '#7a5236', county: '#8d6241', on: '#d3aa79', line: '#141414', bone: '#f5f3ee', char: '#141414', tan: '#d3aa79' };
const AREA = [-117.2, 33.6];
const LABELS = { 'Los Angeles': [-118.95, 33.74], Ventura: [-119.1, 34.6], Orange: [-118.35, 33.28], 'San Diego': [-116.5, 33.02], Riverside: [-115.9, 33.6], 'San Bernardino': [-116.2, 34.6], Imperial: [-115.18, 33.3] };
const CLOSE = { 'Los Angeles': [-118.22, 34.15, 1.7], Orange: [-117.8, 33.7, .8], 'San Diego': [-116.95, 33.02, 1.6], Riverside: [-116.6, 33.75, 2.3], 'San Bernardino': [-116.8, 34.45, 2.7], Ventura: [-119.05, 34.35, 1.3], Imperial: [-115.4, 33.02, 1.4] };
const RAD = Math.PI / 180, TILT = 40, WORLD = { lon: -98, lat: 24 };
const poly = p => ({ c: p[0], r: p[1], g: { type: 'Polygon', coordinates: p[2] } });
const world = GEO.world.map(poly), states = GEO.states.map(poly);
const counties = GEO.counties.map(c => ({ n: c.n, polys: c.p.map(poly) }));
// the wires: every line is a run of points on a unit sphere, so both sides of the globe can be drawn
const wire = (kind, at, a, b, step) => {
  const o = []; for (let q = a; ; q = Math.min(b, q + step)) { const lon = (kind ? q : at) * RAD, lat = (kind ? at : q) * RAD; o.push(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)); if (q >= b) break; }
  return Float32Array.from(o);
};
const GRID = []; for (let l = -180; l < 180; l += 10) GRID.push(wire(0, l, -80, 80, 4)); for (let l = -80; l <= 80; l += 10) GRID.push(wire(1, l, -180, 180, 4));
const LAND = MESH.map(m => wire(m[0], m[1], m[2] / 4, m[3] / 4, 3)), LAND5 = LAND.filter((_, i) => MESH[i][1] % 5 === 0);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((q, i) => Math.round(q + (y[i] - q) * t))})`; };
const wrap = d => ((d + 540) % 360) - 180;

export function create(canvas, opts) {
  const ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const v = { lon: WORLD.lon, lat: WORLD.lat, z: 0, tilt: 0 };   // z is the log of the globe's radius
  const beat = { t: 0 };
  let w = 0, h = 0, spots = [], total = 0, mode = 'world', county = '', spot = '', flight, spin, pulse, fling, grow, seen = false, dirty = false, frame = 0, dead = false;
  const proj = geoOrthographic().clipAngle(90).precision(.6), path = geoPath(proj, ctx);

  const small = () => Math.log(Math.min(w, h) * .43);
  const fit = deg => Math.log(Math.min(w / (deg * 1.18 * RAD * Math.cos(34 * RAD)), h / (deg * .98 * RAD * Math.cos(TILT * RAD))));
  const near = () => { const r = small(); return Math.max(0, Math.min(1, (v.z - r) / (fit(4.05) - r))); };  // 0 whole globe, 1 Southern California
  const aim = () => {
    const R = Math.exp(v.z);
    proj.scale(R).rotate([-v.lon, -(v.lat - v.tilt)]).translate([w / 2, h / 2 - h * .02 * (1 - near()) + R * Math.sin(v.tilt * RAD)]).clipExtent([[-20, -20], [w + 20, h + 20]]);
    return R;
  };
  const draw = () => { if (!frame && !dead) frame = requestAnimationFrame(paint); };

  function paint() {
    frame = 0; if (!w) return;
    const dpr = canvas.width / w, R = aim(), n = near(), [cx, cy] = proj.translate(), mid = [v.lon, v.lat - v.tilt];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.lineJoin = 'round';
    const solid = Math.max(0, Math.min(1, (n - .12) / .4)), air = Math.max(0, 1 - n / .34);   // wires far away, a filled map up close
    if (air) {
      const land = Math.min(w, h) < 500 ? LAND5 : LAND;
      strand(GRID, -1, R, cx, cy, mid, `rgba(101,67,44,${.2 * air})`, 1); strand(land, -1, R, cx, cy, mid, `rgba(101,67,44,${.26 * air})`, 1);
      strand(GRID, 1, R, cx, cy, mid, `rgba(20,20,20,${.3 * air})`, 1); strand(land, 1, R, cx, cy, mid, `rgba(101,67,44,${.85 * air})`, 1);
      ctx.strokeStyle = `rgba(20,20,20,${air})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    if (solid) { ctx.fillStyle = solid < .5 ? mix(COLOR.bone, '#a5815c', solid * 2) : mix('#a5815c', COLOR.sea, solid * 2 - 1); ctx.fillRect(0, 0, w, h); }
    // skip anything the camera cannot see
    const reach = n > .3 ? Math.asin(Math.min(1, Math.hypot(w, h) * 1.1 / R)) : Math.PI / 2, eye = n > .3 ? [v.lon, v.lat] : mid;
    const vis = p => geoDistance(p.c, eye) < reach + p.r;
    const layer = (list, fill, lw) => { ctx.beginPath(); for (const p of list) if (vis(p)) path(p.g); if (solid) { ctx.globalAlpha = solid; ctx.fillStyle = fill; ctx.fill(); ctx.globalAlpha = 1; } ctx.strokeStyle = COLOR.line; ctx.lineWidth = lw; ctx.stroke(); };
    layer(world, COLOR.land, 1.2 - n * .6); layer(states, COLOR.us, .8 + n * .4);
    if (n > .1) for (const c of counties) layer(c.polys, c.n === county && n > .4 ? COLOR.on : COLOR.county, .3 + n * 1.2);
    ctx.restore();
    if (n < .55) beacon(1 - n / .55, mid); 
    if (n > .5) { if (n > .84) names(Math.min(1, (n - .84) * 7)); pins(); }
  }

  function strand(lines, side, R, cx, cy, mid, color, lw) {
    const a = mid[0] * RAD, b = mid[1] * RAD, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    for (const l of lines) for (let i = 0, on = false; i < l.length; i += 3) {
      const X = l[i], Y = l[i + 1], Z = l[i + 2], f = X * ca + Y * sa;
      if ((f * cb + Z * sb) * side < 0) { on = false; continue; }
      const x = cx + R * (Y * ca - X * sa), y = cy - R * (Z * cb - f * sb);
      if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; }
    }
    ctx.stroke();
  }

  function beacon(a, mid) {
    if (geoDistance(AREA, mid) > 80 * RAD) return;
    const p = proj(AREA), edge = Math.min(1, (80 * RAD - geoDistance(AREA, mid)) * 4); if (!p) return;
    ctx.save(); ctx.globalAlpha = a * edge;
    for (const o of [0, .5]) { const t = (beat.t + o) % 1; ctx.strokeStyle = `rgba(20,20,20,${1 - t})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 7 + t * 30, 0, 7); ctx.stroke(); }
    ctx.fillStyle = COLOR.char; ctx.beginPath(); ctx.arc(p[0], p[1], 7.5, 0, 7); ctx.fill(); ctx.strokeStyle = COLOR.bone; ctx.lineWidth = 2; ctx.stroke();
    const text = total + (total === 1 ? ' event' : ' events');
    ctx.font = '700 15px Archivo, sans-serif'; const tw = ctx.measureText(text).width + 24, x = p[0] + 20 + tw > w ? p[0] - 20 - tw : p[0] + 20;
    ctx.fillStyle = COLOR.char; ctx.beginPath(); ctx.roundRect(x, p[1] - 17, tw, 34, 3); ctx.fill();
    ctx.fillStyle = COLOR.bone; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 12, p[1] + 1); ctx.restore();
  }

  function names(a) {
    ctx.save(); ctx.font = `650 ${w < 500 ? 12 : 16}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const n in LABELS) { const p = proj(LABELS[n]); if (!p) continue; ctx.globalAlpha = a; ctx.fillStyle = n === county && n !== 'Orange' && n !== 'Los Angeles' ? COLOR.char : COLOR.bone; ctx.fillText(n, p[0], p[1]); }
    ctx.restore();
  }

  const tall = s => (9 + 6 * Math.sqrt(s.n)) * (w < 500 ? .8 : 1.15) * s.up;
  function pins() {
    const list = spots.map(s => [s, proj([s.lon, s.lat])]).filter(x => x[1] && x[0].up > .01).sort((a, b) => (a[0].id === spot) - (b[0].id === spot) || a[1][1] - b[1][1]);
    for (const [s, p] of list) {
      const on = s.id === spot, y = p[1] - tall(s), r = on ? 9 : 5 + Math.min(3.5, Math.sqrt(s.n) * .7);
      s.x = p[0]; s.y = y; s.base = p[1];
      if (on) { const t = beat.t; ctx.strokeStyle = `rgba(20,20,20,${1 - t})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p[0], p[1], 6 + t * 30, (6 + t * 30) * Math.cos(TILT * RAD), 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = 'rgba(20,20,20,.45)'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 6, 3.6, 0, 0, 7); ctx.fill();
      ctx.lineCap = 'round'; ctx.strokeStyle = COLOR.char; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], y); ctx.stroke();
      ctx.strokeStyle = COLOR.bone; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], y, r, 0, 7); ctx.fillStyle = on ? COLOR.char : COLOR.bone; ctx.fill(); ctx.strokeStyle = on ? COLOR.bone : COLOR.char; ctx.lineWidth = on ? 4 : 2; ctx.stroke();
    }
    const s = spots.find(x => x.id === spot); if (!s || s.x == null) return;
    const text = s.city + ', ' + s.n + (s.n === 1 ? ' event' : ' events'); ctx.font = '700 15px Archivo, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(text).width + 24, x = Math.max(8, Math.min(w - tw - 8, s.x - tw / 2)), y = s.y - 54;
    ctx.fillStyle = COLOR.char; ctx.beginPath(); ctx.roundRect(x, y, tw, 36, 3); ctx.fill(); ctx.fillStyle = COLOR.bone; ctx.fillText(text, x + 12, y + 19);
  }

  /* ---- movement, all of it anime.js ---- */
  const halt = () => { for (const a of [flight, spin, fling]) if (a) a.pause(); flight = spin = fling = null; };
  const idle = () => {
    if (spin) { spin.pause(); spin = null; }
    if (!seen || calm.matches || mode !== 'world') return;
    spin = animate(v, { lon: v.lon - 360, duration: 64000, ease: 'linear', loop: true, onUpdate: draw });
  };
  const beatOn = () => {
    const want = seen && !calm.matches && (mode === 'world' || spot);
    if (want && !pulse) pulse = animate(beat, { t: [0, 1], duration: 2200, ease: 'outQuad', loop: true, onUpdate: draw });
    if (!want && pulse) { pulse.pause(); pulse = null; beat.t = .4; }
  };
  const raise = () => {
    if (grow) grow.pause(); if (!spots.length) return draw();
    if (calm.matches) { spots.forEach(s => { s.up = 1; }); return draw(); }
    const order = spots.slice().sort((a, b) => a.lon - b.lon);
    grow = animate(order, { up: 1, duration: 900, delay: stagger(16), ease: 'outBack(1.8)', onUpdate: draw });
  };
  function fly(to, next) {
    halt(); const from = mode, far = from === 'world', home = next === 'world'; mode = next;
    v.lon = wrap(v.lon); const goal = { lon: v.lon + wrap(to.lon - v.lon), lat: to.lat, tilt: home ? 0 : TILT, z: to.z };
    if (opts.onMode && from !== next) opts.onMode(next);
    beatOn();
    if (calm.matches || !seen) { Object.assign(v, goal); spots.forEach(s => { s.up = home ? 0 : 1; }); return draw(); }
    flight = createTimeline({ onUpdate: draw, onComplete: () => { flight = null; if (home) idle(); } });
    if (far && !home) {          // turn to face it, then dive
      const turn = 700 + Math.min(900, Math.abs(goal.lon - v.lon) * 9);
      flight.add(v, { lon: goal.lon, lat: goal.lat, duration: turn, ease: 'inOutCubic' }, 0)
        .add(v, { z: goal.z, duration: 2100, ease: 'inOutQuart' }, turn * .55)
        .add(v, { tilt: goal.tilt, duration: 1500, ease: 'inOutCubic' }, turn * .55 + 700)
        .call(raise, turn * .55 + 1500);
    } else if (home) {
      if (grow) grow.pause(); grow = animate(spots, { up: 0, duration: 260, ease: 'inQuad', onUpdate: draw });
      flight.add(v, { z: goal.z, duration: 1700, ease: 'inOutQuart' }, 100).add(v, { lat: goal.lat, tilt: 0, duration: 1500, ease: 'inOutCubic' }, 200);
      if (from) flight.add(v, { lon: goal.lon, duration: 1500, ease: 'inOutCubic' }, 200);
    } else {                     // hop: lift off a little, travel, settle
      const dist = Math.hypot(goal.lon - v.lon, goal.lat - v.lat), lift = Math.min(.55, dist * .22);
      flight.add(v, { lon: goal.lon, lat: goal.lat, tilt: TILT, duration: 1100, ease: 'inOutCubic' }, 0)
        .add(v, { z: [{ to: Math.min(v.z, goal.z) - lift, duration: 480, ease: 'inOutQuad' }, { to: goal.z, duration: 720, ease: 'inOutCubic' }] }, 0);
      if (spots.some(s => s.up < 1)) raise();
    }
  }
  const areaView = () => ({ lon: AREA[0], lat: AREA[1], z: fit(4.05) });
  const api = {
    area() { county = ''; spot = ''; fly(areaView(), 'area'); },
    home() { county = ''; spot = ''; fly({ ...WORLD, z: small() }, 'world'); },
    county(n) { if (!n) return api.area(); county = n; spot = ''; const c = CLOSE[n]; fly({ lon: c[0], lat: c[1], z: fit(c[2]) }, 'county'); },
    spot(id) { const s = spots.find(x => x.id === id); if (!s) return; spot = id; county = s.co || county; fly({ lon: s.lon, lat: s.lat + .04, z: fit(.85) }, 'spot'); },
    spots(list, count) {
      total = count == null ? list.reduce((a, s) => a + s.n, 0) : count;
      const was = new Map(spots.map(s => [s.id, s.up])), up = mode === 'world' ? 0 : 1; if (grow) grow.pause();
      spots = list.map(s => ({ ...s, up: was.has(s.id) ? up : 0 })); if (!spots.some(s => s.id === spot)) spot = '';
      if (up && spots.some(s => !s.up)) raise(); draw();
    },
    get mode() { return mode; }, view: v,
    destroy() { dead = true; halt(); for (const a of [pulse, grow]) if (a) a.pause(); cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); calm.removeEventListener('change', settle); }
  };

  /* ---- hands ---- */
  let drag = null;
  const at = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * w / b.width, (e.clientY - b.top) * h / b.height]; };
  const pinAt = (x, y) => { let best = null, d = 24; if (mode !== 'world') for (const s of spots) { if (s.x == null || s.up < .5) continue; const q = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(s.x - x, s.base - y) + 6); if (q < d) { d = q; best = s; } } return best; };
  const onGlobe = (x, y) => { const c = proj.translate(); return Math.hypot(x - c[0], y - c[1]) < proj.scale(); };
  const countyAt = (x, y) => { const ll = proj.invert([x, y]); if (!ll) return ''; const c = counties.find(k => k.polys.some(p => geoContains(p.g, ll))); return c ? c.n : ''; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; const p = at(e); aim(); if (!onGlobe(p[0], p[1])) return; drag = { p, q: p, t: performance.now(), vx: 0, moved: false, id: e.pointerId }; });
  canvas.addEventListener('pointermove', e => {
    const p = at(e);
    if (!drag) { aim(); canvas.style.cursor = mode === 'world' ? (onGlobe(p[0], p[1]) ? 'grab' : '') : pinAt(p[0], p[1]) || countyAt(p[0], p[1]) ? 'pointer' : 'grab'; return; }
    if (!drag.moved && Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) < 6) return;
    if (!drag.moved) { drag.moved = true; halt(); try { canvas.setPointerCapture(drag.id); } catch (_) {} canvas.style.cursor = 'grabbing'; }
    const k = 1 / (Math.exp(v.z) * RAD), now = performance.now(), dx = (p[0] - drag.q[0]) * k, dy = (p[1] - drag.q[1]) * k;
    v.lon -= dx / Math.max(.3, Math.cos(v.lat * RAD)); v.lat = Math.max(-65, Math.min(75, v.lat + dy / Math.cos(v.tilt * RAD)));
    drag.vx = .7 * drag.vx + .3 * dx / Math.max(8, now - drag.t) * 1000; drag.q = p; drag.t = now; draw();
  });
  const drop = e => {
    if (!drag) return; const d = drag; drag = null; canvas.style.cursor = '';
    if (d.moved) {
      if (mode === 'world' && !calm.matches) fling = animate(v, { lon: v.lon - (performance.now() - d.t < 80 ? d.vx * .9 : 0), lat: WORLD.lat, duration: 1500, ease: 'outCubic', onUpdate: draw, onComplete: () => { fling = null; idle(); } });
      return;
    }
    if (e.type !== 'pointerup') return;
    if (mode === 'world') return api.area();
    aim(); const s = pinAt(d.p[0], d.p[1]); if (s) { api.spot(s.id); if (opts.onSpot) opts.onSpot(s.id); return; }
    const c = countyAt(d.p[0], d.p[1]); if (c) { api.county(c); if (opts.onCounty) opts.onCounty(c); }
  };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  /* ---- housekeeping ---- */
  const settle = () => { halt(); idle(); beatOn(); draw(); };
  const size = () => {
    const nw = canvas.clientWidth, nh = canvas.clientHeight; if (!nw || !nh || (nw === w && nh === h)) return;
    const first = !w, was = first ? 0 : v.z - small(); w = nw; h = nh; const dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    v.z = small() + was; draw();
  };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const io = new IntersectionObserver(l => { const now = l[l.length - 1].isIntersecting; if (now === seen) return; seen = now; if (seen) { if (mode === 'world' && !flight) idle(); beatOn(); draw(); } else { if (spin) { spin.pause(); spin = null; } beatOn(); } }, { threshold: .05 }); io.observe(canvas);
  calm.addEventListener('change', settle); if (document.fonts) document.fonts.ready.then(draw);
  if (opts.spots) api.spots(opts.spots, opts.total);
  return api;
}
