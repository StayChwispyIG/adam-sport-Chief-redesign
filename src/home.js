/* Home: the search, the seven-day calendar and the globe. */
import { Site, COMING, TODAY, KIND, COUNTIES, plus, fmt, clock, on, short, long, gather, spotOf, detail } from './common.js';

export class Home extends Site {
  constructor(p) {
    super(p);
    this.state = { week: 0, sel: TODAY, county: 'Orange', spot: '', far: true, q: '', ev: null };
    this.globeWith(() => ({
      spots: gather(COMING),
      total: COMING.length,
      onMode: m => this.setState({ far: m === 'world' }),
      onCounty: c => this.setState({ county: c, spot: '' }),
      onSpot: id => {
        const e = COMING.find(x => spotOf(x) === id);
        this.setState({ spot: id, county: e.county || this.state.county });
      },
    }));
  }
  row(e, time) {
    return { t: e.title, city: e.city, time, open: () => this.setState({ ev: e }) };
  }
  vals() {
    const s = this.state,
      start = plus(TODAY, s.week * 7),
      ds = [0, 1, 2, 3, 4, 5, 6].map(i => plus(start, i)),
      k = c => c.replace(/ /g, '');
    const count = {};
    COMING.forEach(e => {
      if (e.county) {
        const c = k(e.county);
        count[c] = (count[c] || 0) + 1;
      }
    });
    COUNTIES.forEach(c => {
      count[k(c)] = count[k(c)] || 0;
    });
    const go = w => () => this.setState({ week: w, sel: plus(TODAY, w * 7) });
    const days = ds.map((d, i) => {
      const l = on(COMING, d);
      return {
        n: String(+d.slice(8)),
        wd: d === TODAY ? 'Today' : fmt(d, { weekday: 'short' }),
        label: fmt(d, long) + ', ' + l.length + ' events',
        st: this.props.phone
          ? d === s.sel
            ? 'sel'
            : l.length
              ? ''
              : 'off'
          : [d === TODAY ? 'now' : '', l.length ? '' : 'off', i === 0 ? 'first' : '', i === 6 ? 'last' : ''].join(' '),
        pick: () => this.setState({ sel: d }),
        ev: l.slice(0, 3).map(e => this.row(e, clock(e.start))),
        more: l.length > 3 ? l.length - 3 + ' more' : '',
        none: !l.length,
      };
    });
    const o = { month: 'short', day: 'numeric' },
      dl = on(COMING, s.sel),
      on1 = {},
      cb = {},
      lab = {},
      pick = {};
    COUNTIES.forEach(c => {
      const y = c === s.county;
      on1[k(c)] = y ? 'on' : '';
      cb[k(c)] = y ? 'on' : '';
      lab[k(c)] = y && c !== 'Orange' ? 'on-t' : '';
      pick[k(c)] = () => {
        this.setState({ county: c, spot: '' });
        if (this.globe) this.globe.county(c);
      };
    });
    const here = COMING.filter(e => (s.spot ? spotOf(e) === s.spot : e.county === s.county));
    const u = COMING.find(e => (e.until || e.date) >= TODAY),
      up = this.row(
        u,
        (u.date > TODAY ? fmt(u.date, long) : u.start >= '17:00' ? 'Tonight' : 'Today') +
          (u.start ? ' at ' + clock(u.start) : '') +
          ' in ' +
          u.city,
      ),
      also = on(COMING, u.date).length - 1;
    up.kind = KIND[u.kind];
    up.more = also > 0 ? also + ' more ' + (u.date > TODAY ? 'that day' : 'today') : '';
    const q = s.q.trim().toLowerCase(),
      found = q ? COMING.filter(e => (e.title + ' ' + e.address + ' ' + e.city).toLowerCase().includes(q)) : [];
    return {
      ...this.shared(),
      allHits: 'events.html?q=' + encodeURIComponent(s.q.trim()),
      q: s.q,
      setQ: x => this.setState({ q: x.target.value }),
      typed: !!q,
      noHits: !!q && !found.length,
      hits: found.slice(0, 3).map(e => this.row(e, fmt(e.date, short) + ', ' + clock(e.start))),
      moreHits: found.length > 3 ? 'See all ' + found.length + ' on the calendar' : '',
      today: { n: String(+TODAY.slice(8)), m: fmt(TODAY, { month: 'short' }), label: 'Next event, ' + fmt(u.date, long) },
      globeRef: this.globeRef,
      globeSay: s.far ? 'Fly to the events' : 'Back to the globe',
      globeGo: () => {
        if (!this.globe) return;
        if (s.far) this.globe.area();
        else {
          this.globe.home();
          this.setState({ spot: '' });
        }
      },
      nearName: s.spot && here[0] ? here[0].city : s.county + ' County',
      up,
      days,
      range: fmt(ds[0], o) + ' to ' + fmt(ds[6], o),
      prev: go(s.week - 1),
      next: go(s.week + 1),
      noPrev: s.week === 0,
      noNext: s.week === 2,
      dayEv: dl.map(e => this.row(e, clock(e.start))),
      dayNone: !dl.length,
      county: s.county,
      count,
      on: on1,
      cb,
      lab,
      pick,
      nearEv: here.slice(0, 4).map(e => this.row(e, fmt(e.date, short) + ', ' + clock(e.start))),
      ev: s.ev ? detail(s.ev) : null,
      close: () => this.setState({ ev: null }),
    };
  }
}
