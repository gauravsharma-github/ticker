// Hash router. Routes are plain names such as #home, #journal, #habit-<id>, #stats-<id>.
// Keeps an in-app stack so the back arrow knows whether to pop or fall back to home.

const listeners = [];
let stack = [];

export const parse = (hash) => (hash || '').replace(/^#/, '') || 'home';
export const current = () => parse(location.hash);

export function onRoute(fn) { listeners.push(fn); }

function handle(replace = false) {
  const name = current();
  let dir = 'forward';
  if (replace) {
    stack[stack.length ? stack.length - 1 : 0] = name;
    dir = 'none';
  } else if (stack[stack.length - 2] === name) {
    stack.pop();
    dir = 'back';
  } else if (stack[stack.length - 1] !== name) {
    stack.push(name);
  } else {
    dir = 'none';
  }
  listeners.forEach((fn) => fn(name, dir));
}

/** Navigate to a route. replace=true swaps the current entry (used for tab switches). */
export function go(name, { replace = false } = {}) {
  if (current() === name) return;
  if (replace) {
    history.replaceState(null, '', `#${name}`);
    handle(true);
  } else {
    location.hash = name;
  }
}

export function back(fallback = 'home') {
  if (stack.length > 1) history.back();
  else go(fallback, { replace: true });
}

export function startRouter() {
  stack = [current()];
  addEventListener('hashchange', () => handle(false));
  listeners.forEach((fn) => fn(current(), 'none'));
}
