import { start } from './runtime.js';
import { Site } from './common.js';
import { Home } from './home.js';
import { Events } from './events.js';
import { Build } from './build.js';

start({ index: Home, events: Events, build: Build }[document.body.dataset.page] || Site);
