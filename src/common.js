/* What every page shares: the events, dates, the globe, the menu and the footer buttons. */
import { Page } from './runtime.js';
import ALL from './data/events.json';
import { create } from './effects/globe.js';
import { menu } from './effects/menu.js';
import { play } from './effects/play.js';

export const EVENTS = ALL;
const last = EVENTS[EVENTS.length - 1].date,
  now = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
// "today" in Southern California. The list is a snapshot, so it never runs past the last event in it
export const TODAY = now > last ? last : now;
export const COMING = EVENTS.filter(e => (e.until || e.date) >= TODAY);
export const KIND = {
  ride: 'Group ride',
  meet: 'Bike night or meet',
  coffee: 'Breakfast or coffee',
  show: 'Show or swap',
  track: 'Track or skills',
  charity: 'Charity',
  social: 'Club or social',
};
export const COUNTIES = ['Los Angeles', 'Orange', 'San Diego', 'Riverside', 'San Bernardino', 'Ventura', 'Imperial'];
export const toD = s => {
  const p = s.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
};
export const toS = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const plus = (s, n) => {
  const d = toD(s);
  d.setDate(d.getDate() + n);
  return toS(d);
};
export const fmt = (s, o) => toD(s).toLocaleDateString('en-US', o);
export const clock = t => {
  if (!t) return 'All day';
  const p = t.split(':').map(Number);
  return (p[0] % 12 || 12) + (p[1] ? ':' + String(p[1]).padStart(2, '0') : '') + (p[0] < 12 ? ' am' : ' pm');
};
export const range = e => (e.start && e.end && e.end !== e.start && !e.until ? clock(e.start) + ' to ' + clock(e.end) : clock(e.start));
export const on = (l, d) => l.filter(e => e.date === d || (e.until && e.date <= d && d <= e.until));
export const short = { weekday: 'short', month: 'short', day: 'numeric' },
  long = { weekday: 'long', month: 'long', day: 'numeric' };

export const spotOf = e => (e.at ? e.at.join() : '');
export const gather = l => {
  const m = {};
  l.forEach(e => {
    const id = spotOf(e);
    if (id) (m[id] = m[id] || { id, lon: e.at[0], lat: e.at[1], city: e.city, co: e.county, n: 0 }).n++;
  });
  return Object.values(m);
};
export const detail = e => {
  const g = s => s.replace(/-/g, ''),
    u = encodeURIComponent,
    t = s => s.replace(':', '') + '00';
  return {
    t: e.title,
    a: e.address || "See the organizer's page",
    date: fmt(e.date, long) + (e.until && e.until !== e.date ? ' to ' + fmt(e.until, long) : ''),
    when: range(e),
    kind: KIND[e.kind],
    link: e.link || 'https://teamup.com/ksit1tbasszz1rc1t7',
    linkText: e.link ? "See the organizer's page" : 'See the calendar listing',
    dir: 'https://www.google.com/maps/search/?api=1&query=' + u(e.address),
    gcal:
      'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
      u(e.title) +
      '&dates=' +
      (e.start
        ? g(e.date) + 'T' + t(e.start) + '/' + g(e.until || e.date) + 'T' + t(e.end || e.start)
        : g(e.date) + '/' + g(plus(e.date, 1))) +
      '&ctz=America/Los_Angeles&location=' +
      u(e.address),
  };
};

const SOON = COMING.slice(0, 3).map(e => ({
  t: e.title,
  when:
    (e.date > TODAY ? fmt(e.date, { weekday: 'short' }) : e.start >= '17:00' ? 'Tonight' : 'Today') +
    (e.start ? ', ' + clock(e.start) : ''),
}));

/* a ref that builds an effect when its element appears and removes it when the element goes */
const holder = (c, name, make) => el => {
  if (el) c[name] = make(el);
  else if (c[name]) {
    c[name].destroy();
    c[name] = null;
  }
};

export class Site extends Page {
  constructor(p) {
    super(p);
    this.menuRef = holder(this, 'big', el => menu(el, { total: COMING.length, onClose: () => this.shutMenu() }));
    this.playRef = holder(this, 'toys', el => play(el));
    this.openMenu = () => this.setState({ menu: true });
    this.shutMenu = () => {
      const off = () => this.setState({ menu: false });
      if (this.big) this.big.close(off);
      else off();
    };
  }
  globeWith(make) {
    this.globeRef = holder(this, 'globe', el => {
      const g = create(el, make());
      if (this.globeUp) queueMicrotask(() => this.globeUp());
      return g;
    });
  }
  shared() {
    return {
      menuRef: this.menuRef,
      playRef: this.playRef,
      menuOpen: !!this.state.menu,
      openMenu: this.openMenu,
      shutMenu: this.shutMenu,
      soon: SOON,
      soonCount: COMING.length,
    };
  }
  vals() {
    return this.shared();
  }
}
