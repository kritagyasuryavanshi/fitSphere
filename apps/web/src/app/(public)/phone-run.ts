const routes = [
  '/',
  '/start',
  '/learn',
  '/programs',
  '/exercises',
  '/search?q=squat&type=exercise',
  '/coaches',
  '/nutrition',
  '/nutrition/protein',
  '/nutrition/water',
  '/help',
  '/about',
  '/legal/privacy',
  '/legal/terms',
  '/form-check?trial=2',
];
const key = 'fitsphere.public-audit.v1';
type Session = { index: number; expires: number; results: string[] };

export function mount(signal: AbortSignal) {
  const box = document.createElement('aside');
  box.setAttribute('aria-label', 'Phone audit');
  box.style.cssText =
    'position:fixed;top:calc(env(safe-area-inset-top) + 10px);left:4%;right:4%;max-width:460px;margin:auto;z-index:10000;border-radius:16px;background:#101916;color:#fff;padding:16px;font:16px/1.4 system-ui;max-height:65dvh;overflow:auto;box-shadow:0 5px 20px #0004';
  document.body.append(box);
  let stopped = false;
  const clear = () => {
    try {
      sessionStorage.removeItem(key);
    } catch {}
  };
  const close = () => {
    stopped = true;
    clear();
    box.remove();
    history.replaceState(history.state, '', location.pathname + location.search);
  };
  signal.addEventListener(
    'abort',
    () => {
      stopped = true;
      box.remove();
    },
    { once: true },
  );
  const line = (text: string) => {
    const p = document.createElement('p');
    p.textContent = text;
    p.style.cssText =
      'white-space:pre-line;overflow-wrap:anywhere;margin:0 0 8px;user-select:text;-webkit-user-select:text';
    box.append(p);
    return p;
  };
  const button = (label: string, action: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = action;
    b.style.cssText =
      'margin:4px 6px 0 0;border-radius:20px;background:#dcff70;color:#111;padding:10px 16px;min-height:44px;font-weight:600';
    box.append(b);
    return b;
  };
  const go = (state: Session) => {
    if (stopped) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
      location.replace(routes[state.index] + '#phone-step');
    } catch {
      box.replaceChildren();
      line('Safari could not store the test progress in this tab.');
      button('Close', close);
    }
  };
  if (location.hash === '#phone-audit') {
    line('FitSphere phone audit');
    line(
      'Visit 15 public pages in this tab. Test layout, search, calculators and controls with sample values. No sign-in, camera access or saved workouts. Keep this tab visible. Copy the results at the end.',
    );
    button('Start phone audit', () => go({ index: 0, expires: Date.now() + 300000, results: [] }));
    button('Skip to video', close);
    return;
  }
  let state: Session;
  try {
    state = JSON.parse(sessionStorage.getItem(key) ?? 'null');
  } catch {
    close();
    return;
  }
  if (
    !state ||
    !Number.isInteger(state.index) ||
    state.index < 0 ||
    state.index >= routes.length ||
    !Array.isArray(state.results) ||
    state.results.length !== state.index ||
    !(state.expires > Date.now()) ||
    routes[state.index] !== location.pathname + location.search
  ) {
    close();
    return;
  }
  const route = routes[state.index]!;
  line('Checking ' + (state.index + 1) + ' of ' + routes.length + ' · ' + route.split('?')[0]);
  button('Stop', close);
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const flags: string[] = [];
  const issues = () => {
    if (!flags.includes('page error')) flags.push('page error');
  };
  window.addEventListener('error', issues, { signal });
  window.addEventListener('unhandledrejection', issues, { signal });
  async function check() {
    await wait(750);
    for (let i = 0; i < 12 && !stopped && !document.querySelector('main h1'); i++) await wait(150);
    if (stopped) return;
    const root = document.querySelector('main') ?? document.body;
    if (!root.querySelector('h1')?.textContent?.trim()) flags.push('heading missing');
    if (document.documentElement.scrollWidth > innerWidth + 1) flags.push('horizontal overflow');
    if (!document.querySelector('a[href]')) flags.push('no navigation links');
    if (
      [...root.querySelectorAll('img')].some(
        (img) => img.complete && !img.naturalWidth && img.getBoundingClientRect().width > 1,
      )
    )
      flags.push('broken image');
    if (route === '/help') {
      const element = root.querySelector('details');
      element?.querySelector('summary')?.click();
      if (!element?.open) flags.push('FAQ did not open');
      if (element) element.open = false;
    }
    if (route.startsWith('/search?') && !root.querySelector('a[href*="/exercises/"]'))
      flags.push('check squat search results');
    if (route.startsWith('/nutrition/')) {
      const input = root.querySelector<HTMLInputElement>('input[inputmode="decimal"]');
      const result = route.endsWith('protein')
        ? 'dl[aria-label="Your protein range"]'
        : 'dl[aria-label="Your water plan"]';
      if (!input || input.value || input.form) {
        flags.push('calculator skipped');
        return;
      }
      const fill = async (value: string) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await wait(160);
      };
      await fill('70');
      if (stopped) return;
      if (!root.querySelector(result + ' dd')) flags.push('calculator output missing');
      await fill('1');
      if (stopped) return;
      if (root.querySelector(result) || !root.textContent?.includes('35')) flags.push('check invalid weight');
      await fill('');
    }
    if (route.startsWith('/form-check')) {
      const toggle = (mode: string) =>
        root.querySelector<HTMLInputElement>('input[name="mode"][value="' + mode + '"]')?.click();
      if (!root.querySelector('#form-video')) {
        flags.push('file picker missing');
        return;
      }
      toggle('live');
      await wait(220);
      if (stopped) return;
      if (!root.textContent?.includes('Start counting')) flags.push('live controls missing');
      toggle('video');
      await wait(200);
      if (!root.querySelector('#form-video')) flags.push('video mode did not return');
    }
  }
  void check()
    .catch(issues)
    .then(() => {
      if (stopped) return;
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const time = nav?.domContentLoadedEventEnd;
      state.results.push(
        route.split('?')[0] +
          ' · ' +
          (flags.join(', ') || 'OK') +
          (time ? ' · DOM ' + Math.round(time) + ' ms' : ''),
      );
      state.index++;
      if (state.index < routes.length) {
        go(state);
        return;
      }
      clear();
      box.replaceChildren();
      const summary =
        'FitSphere public checks · ' + innerWidth + ' x ' + innerHeight + '\n' + state.results.join('\n');
      line('Review flagged items. OK covers only the automated checks.');
      const copy = button('Copy report', async () => {
        try {
          await navigator.clipboard.writeText(summary);
          copy.textContent = 'Copied';
        } catch {
          copy.textContent = 'Select the report below';
        }
      });
      button('Close and test video', close);
      line(summary);
    });
}
