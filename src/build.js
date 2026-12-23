/* The build: markers on the bike show each part. */
import { Site } from './common.js';
import PINS from './data/pins.json';

export class Build extends Site {
  constructor(p) {
    super(p);
    this.state = { i: 1 };
  }
  vals() {
    const v = { ...this.shared(), part: PINS[this.state.i] };
    PINS.forEach((p, i) => {
      v['p' + i] = i === this.state.i ? 'on' : '';
      v['s' + i] = () => this.setState({ i });
    });
    return v;
  }
}
