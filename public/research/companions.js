import {BottomDetour} from './bottom-detour.js';
const button = document.querySelector('#companion-toggle');
const detour = new BottomDetour();
const habitat = document.querySelector('#about');
const storageKey = 'david-academic-companions-v1';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let preference = null;
try { preference = localStorage.getItem(storageKey); } catch {}
let enabled = preference === 'on' || (preference !== 'off' && !motion.matches);
let resident = null;
let revision = 0;

// Only spacious headings and image edges are seats; body copy stays readable.
for (const el of habitat.querySelectorAll('.name, .section-copy > h2, .papertitle, .paper-image img, .portrait')) {
  el.setAttribute('data-perch', '');
  if (el.matches('.paper-image img')) el.setAttribute('data-climb', '');
  if (el.matches('.portrait')) el.setAttribute('data-perch-center', '');
}
habitat.querySelector('.name').setAttribute('data-resident-start', '');

function updateControl() {
  button.setAttribute('aria-checked', String(enabled));
  button.querySelector('[data-companion-state]').textContent = enabled ? 'On' : 'Off';
  button.title = enabled ? 'Put the little things away' : 'Let the little things out';
  detour.setEnabled(enabled);
}

async function render() {
  const current = ++revision;
  updateControl();
  // Disconnecting also cancels animation and removes every viewport canvas.
  if (!enabled) { resident?.remove(); resident = null; return; }
  if (resident) return;
  try {
    await import('/snippets/page-creatures.js');
    if (!enabled || current !== revision) return;
    resident = document.createElement('page-creatures');
    resident.setAttribute('bird-count', '4');
    resident.setAttribute('ink-aligned', '');
    habitat.append(resident);
  } catch {
    enabled = false;
    updateControl();
    button.title = 'The little things could not load. Click to try again.';
  }
}

button.addEventListener('click', () => {
  enabled = !enabled;
  preference = enabled ? 'on' : 'off';
  try { localStorage.setItem(storageKey, preference); } catch {}
  render();
});
window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  preference = event.newValue;
  enabled = preference === 'on' || (preference !== 'off' && !motion.matches);
  render();
});
motion.addEventListener('change', () => {
  if (preference === null) { enabled = !motion.matches; render(); }
  else resident?.setPaused(motion.matches);
});
button.hidden = false;
render();
