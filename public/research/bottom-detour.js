// A fixed floor behind the document; native scrolling uncovers it.
export class BottomDetour {
  constructor() {
    this.enabled = false;
    this.revision = 0;
  }
  setEnabled(enabled) {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    ++this.revision;
    this.nearby?.disconnect();
    this.resize?.disconnect();
    this.events?.abort();
    cancelAnimationFrame(this.frame);
    this.section?.remove();
    this.runner = this.section = this.shell = this.window = this.loading = null;
    if (!enabled) return;

    const section = this.section = document.createElement('section');
    section.className = 'bottom-detour';
    section.setAttribute('aria-label', 'A little detour');
    section.innerHTML = `<a class="detour-access" href="#little-detour">Explore the dinosaur playground</a>
      <div class="detour-window"><div class="detour-game" id="little-detour"></div></div>`;
    this.shell = section.querySelector('.detour-game');
    this.window = section.querySelector('.detour-window');
    document.querySelector('#about').after(section);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.events = new AbortController();
    const schedule = () => {
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => this.updateReveal(motion.matches));
    };
    window.addEventListener('scroll', schedule, {passive:true,signal:this.events.signal});
    window.addEventListener('resize', schedule, {passive:true,signal:this.events.signal});
    motion.addEventListener('change', schedule, {signal:this.events.signal});
    this.resize = new ResizeObserver(schedule);
    this.resize.observe(document.querySelector('#about'));
    this.resize.observe(this.window);
    // Keyboard focus exposes the full control before it can be used.
    section.addEventListener('focusin', () => {
      if (this.progress < 1) {
        section.scrollIntoView({block:'end',behavior:'instant'});
        this.updateReveal(motion.matches);
      }
    }, {signal:this.events.signal});
    this.updateReveal(motion.matches);
    section.querySelector('a').addEventListener('click', event => {
      event.preventDefault();
      section.scrollIntoView({behavior:'instant',block:'end'});
      this.updateReveal(motion.matches);
      this.load().then(() => this.runner?.shadowRoot.querySelector('canvas').focus({preventScroll:true}));
    });
    this.nearby = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      this.nearby.disconnect();
      this.load();
    }, {rootMargin:'600px 0px'});
    this.nearby.observe(section);
  }
  updateReveal(reduced = false) {
    if (!this.section) return;
    const rect = this.section.getBoundingClientRect();
    this.progress = Math.min(1, Math.max(0, (innerHeight - rect.top) / this.window.offsetHeight));
    // The opaque main content covers the fixed game. Track only how much has
    // been uncovered; never translate the floor or intercept wheel/touch input.
    this.window.inert = this.progress <= 0;
    this.runner?.setSuspended(this.progress <= 0);
    this.section.style.setProperty('--detour-details', reduced ? 1 : Math.min(1, Math.max(0, (this.progress - .58) / .42)));
  }
  load() {
    if (this.runner) return Promise.resolve();
    if (this.loading) return this.loading;
    const revision = this.revision;
    this.loading = import('/snippets/runner-strip.js').then(() => {
      if (!this.enabled || revision !== this.revision) return;
      const runner = this.runner = document.createElement('runner-strip');
      runner.setAttribute('appearance', 'academic');
      runner.setSuspended(true);
      this.shell.replaceChildren(runner);
      this.updateReveal(matchMedia('(prefers-reduced-motion: reduce)').matches);
    }).catch(() => {
      if (!this.enabled || revision !== this.revision) return;
      this.loading = null;
      const retry = document.createElement('button');
      retry.className = 'detour-retry';
      retry.textContent = 'Couldn’t load the dino. Try again';
      retry.addEventListener('click', () => this.load());
      this.shell.replaceChildren(retry);
    });
    return this.loading;
  }
}
