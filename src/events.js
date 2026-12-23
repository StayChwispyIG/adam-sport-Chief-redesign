/* Events: month, list and map, with search and filters. */
import { Site, EVENTS, TODAY, COUNTIES, toS, fmt, clock, range, on, short, long, gather, spotOf, detail } from './common.js';

const Q = new URLSearchParams(location.search).get('q') || ''; // the home page search hands its words over here

export class Events extends Site {
  constructor(p) {
    super(p);
    this.state = {
      view: Q ? 'list' : 'month',
      month: TODAY.slice(0, 7),
      sel: TODAY,
      q: Q,
      c: '',
      k: '',
      spot: '',
      far: true,
      shown: 10,
      ev: null,
    };
    this.globeWith(() => ({
      onMode: m => this.setState({ far: m === 'world' }),
      onCounty: c => {
        this.flown = c;
        this.setState({ c, spot: '' });
      },
      onSpot: id => this.setState({ spot: id }),
    }));
    this.globeUp = () => {
      this.flown = '';
      this.sent = null;
      this.componentDidUpdate();
    };
  }
  componentDidUpdate() {
    const g = this.globe,
      s = this.state;
    if (!g || !this.up) return;
    const key = [s.q, s.c, s.k].join('|');
    if (key !== this.sent) {
      this.sent = key;
      g.spots(gather(this.up), this.up.length);
    }
    if (s.c !== this.flown) {
      this.flown = s.c;
      if (s.c) g.county(s.c);
      else if (g.mode !== 'world') g.area();
    }
  }
  row(e, time) {
    return {
      t: e.title,
      city: e.city,
      time,
      open: x => {
        if (x && x.stopPropagation) x.stopPropagation();
        this.setState({ ev: e });
      },
    };
  }
  vals() {
    const s = this.state,
      set = o => () => this.setState(o),
      q = s.q.trim().toLowerCase(),
      LAST = EVENTS[EVENTS.length - 1].date;
    const f = EVENTS.filter(
      e =>
        (!s.c || e.county === s.c) &&
        (!s.k || e.kind === s.k) &&
        (!q || (e.title + ' ' + e.address + ' ' + e.city).toLowerCase().includes(q)),
    );
    const up = f.filter(e => (e.until || e.date) >= TODAY),
      ym = s.month.split('-').map(Number),
      n = new Date(ym[0], ym[1], 0).getDate(),
      lead = new Date(ym[0], ym[1] - 1, 1).getDay();
    const mon = i => {
      const m = toS(new Date(ym[0], ym[1] - 1 + i, 1)).slice(0, 7);
      let d = m + '-01';
      if (d < TODAY) d = TODAY;
      return () => this.setState({ month: m, sel: d });
    };
    const cells = [];
    for (let i = 0; i < Math.ceil((lead + n) / 7) * 7; i++) {
      const x = i - lead + 1;
      if (x < 1 || x > n) {
        cells.push({ st: 'blank' + (i % 7 ? '' : ' s'), n: '', ev: [], dots: [], more: '' });
        continue;
      }
      const d = s.month + '-' + String(x).padStart(2, '0'),
        l = on(f, d);
      cells.push({
        n: String(x),
        label: fmt(d, long) + ', ' + l.length + ' events',
        st: [i % 7 ? '' : 's', d < TODAY ? 'past' : '', d === TODAY ? 'now' : '', d === s.sel ? 'sel' : ''].join(' '),
        pick: set({ sel: d }),
        dots: l.slice(0, 3).map((e, j) => ({ j })),
        ev: l.slice(0, l.length > 3 ? 2 : 3).map(e => this.row(e, '')),
        more: l.length > 3 ? l.length - 2 + ' more' : '',
      });
    }
    this.up = up;
    const day = on(f, s.sel),
      first = e => (e.date < TODAY ? TODAY : e.date),
      dl = [...new Set(up.map(first))].sort();
    const at = {};
    up.forEach(e => {
      const id = spotOf(e);
      if (id) (at[id] = at[id] || []).push(e);
    });
    const spot = s.spot && at[s.spot] ? at[s.spot] : up,
      on1 = {},
      lab = {},
      pick = {};
    COUNTIES.forEach(c => {
      const k = c.replace(/ /g, ''),
        y = c === s.c;
      on1[k] = y ? 'on' : '';
      lab[k] = y && c !== 'Orange' ? 'on-t' : '';
      pick[k] = set({ c: y ? '' : c, spot: '' });
    });
    return {
      ...this.shared(),
      q: s.q,
      fc: s.c,
      fk: s.k,
      setQ: e => this.setState({ q: e.target.value, spot: '', view: e.target.value && s.view === 'month' ? 'list' : s.view }),
      setC: e => this.setState({ c: e.target.value, spot: '' }),
      setK: e => this.setState({ k: e.target.value, spot: '' }),
      vMonth: s.view === 'month' ? 'on' : '',
      vList: s.view === 'list' ? 'on' : '',
      vMap: s.view === 'map' ? 'on' : '',
      goMonth: set({ view: 'month' }),
      goList: set({ view: 'list' }),
      goMap: set({ view: 'map' }),
      isMonth: s.view === 'month',
      isList: s.view === 'list' && up.length > 0,
      isMap: s.view === 'map' && up.length > 0,
      empty: s.view !== 'month' && !up.length,
      status:
        up.length + ' upcoming ' + (up.length === 1 ? 'event' : 'events') + ' through ' + fmt(LAST, { month: 'long', day: 'numeric' }),
      monthName: fmt(s.month + '-01', { month: 'long', year: 'numeric' }),
      prevM: mon(-1),
      nextM: mon(1),
      noPrevM: s.month === TODAY.slice(0, 7),
      noNextM: s.month === LAST.slice(0, 7),
      cells,
      dayName: fmt(s.sel, long),
      dayEv: day.map(e => this.row(e, clock(e.start))),
      dayNone: !day.length,
      list: dl
        .slice(0, s.shown)
        .map(d => ({
          n: String(+d.slice(8)),
          wd: d === TODAY ? 'Today' : fmt(d, { weekday: 'long' }) + ', ' + fmt(d, { month: 'long' }),
          ev: up.filter(e => first(e) === d).map(e => this.row(e, range(e))),
        })),
      moreDays: dl.length > s.shown,
      showMore: set({ shown: s.shown + 10 }),
      globeRef: this.globeRef,
      globeSay: s.far ? 'Fly to the events' : 'Back to the globe',
      globeGo: () => {
        if (!this.globe) return;
        if (s.far) this.globe.area();
        else {
          this.flown = '';
          this.globe.home();
          this.setState({ spot: '', c: '' });
        }
      },
      spotName: s.spot && at[s.spot] ? spot[0].city : s.c ? s.c + ' County' : 'Coming up',
      spotEv: spot.slice(0, 7).map(e => this.row(e, fmt(e.date, short) + ', ' + clock(e.start))),
      on: on1,
      lab,
      pick,
      ev: s.ev ? detail(s.ev) : null,
      close: set({ ev: null }),
    };
  }
}
