/* Draws the <template> blocks in each page. {{ name }} is filled from the page's vals(),
   <sc-for> repeats and <sc-if> shows or hides. Preact updates only what changed. */
import { h, render, Fragment, Component } from 'preact';

const HOLE = /\{\{\s*([\w.$]+)\s*\}\}/g,
  ONE = /^\{\{\s*([\w.$]+)\s*\}\}$/;
const read = (scope, path) => path.split('.').reduce((v, k) => (v == null ? v : v[k]), scope);
const value = (text, scope) => {
  const m = text.trim().match(ONE);
  return m ? read(scope, m[1]) : text.replace(HOLE, (_, p) => read(scope, p) ?? '');
};

function draw(node, scope) {
  if (node.nodeType === 3) return /\{\{/.test(node.data) ? node.data.replace(HOLE, (_, p) => read(scope, p) ?? '') : node.data;
  if (node.nodeType !== 1) return null;
  const tag = node.localName,
    kids = s => [...node.childNodes].map(n => draw(n, s));
  if (tag === 'sc-if') return value(node.getAttribute('value'), scope) ? h(Fragment, null, kids(scope)) : null;
  if (tag === 'sc-for')
    return h(
      Fragment,
      null,
      (value(node.getAttribute('list'), scope) || []).map((item, i) =>
        h(Fragment, { key: i }, kids({ ...scope, [node.getAttribute('as')]: item })),
      ),
    );
  const props = {};
  for (const { name, value: text } of node.attributes) {
    const v = value(text, scope);
    if (name === 'onclick') props.onClick = v;
    else if (name === 'onchange') props[tag === 'input' ? 'onInput' : 'onChange'] = v;
    else props[name] = v;
  }
  return h(tag, props, kids(scope));
}

export class Page extends Component {
  componentDidMount() {
    this.onKey = e => {
      if (e.key === 'Escape' && this.state.ev) this.setState({ ev: null });
    };
    document.addEventListener('keydown', this.onKey);
  }
  componentWillUnmount() {
    document.removeEventListener('keydown', this.onKey);
  }
  vals() {
    return {};
  }
  render() {
    const scope = this.vals(),
      page = document.getElementById(this.props.phone ? 'phone' : 'desktop');
    return h(
      Fragment,
      null,
      [...page.content.childNodes].map(n => draw(n, scope)),
    );
  }
}

export function start(View) {
  const app = document.getElementById('app'),
    small = matchMedia('(max-width:860px)');
  const go = () => render(h(View, { phone: small.matches, key: small.matches ? 'phone' : 'desktop' }), app);
  small.addEventListener('change', go);
  go();
}
