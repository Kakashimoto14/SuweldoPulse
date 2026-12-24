/* Web welcome page. Loaded by app.js on a first visit only, after the app has booted behind it.
   The calculator uses the app's own payroll functions (calcPay, holidayFor, SSS, PhilHealth, Pag-IBIG and tax),
   so the number a visitor sees here follows the same rules as the payslip inside. */
const WL_SHIFTS = [
  { id: 'day', label: '8 AM to 5 PM', start: '08:00', end: '17:00' },
  { id: 'late', label: '2 to 11 PM', start: '14:00', end: '23:00' },
  { id: 'night', label: '10 PM to 7 AM', start: '22:00', end: '07:00' }
];
const wl = { days: [], on: new Set(), shift: WL_SHIFTS[0], daily: 755, h: [], raf: 0 };

function wlHtml() {
  const P = curPeriod();
  return `
  <div class="wl-wrap">
    <header class="wl-top">
      <div class="wl-brand"><img src="icon.svg" alt="" width="34" height="34">SweldoPulse</div>
      <nav class="wl-links" aria-label="Main"><a href="./?demo">Live demo</a><a href="./download.html">Get the app</a></nav>
    </header>
    <main>
      <section class="wl-hero">
        <h1>Know your real <span class="nb">take-home</span> pay.</h1>
        <div>
          <p class="wl-lead">Log your shifts and see what is left after SSS, PhilHealth, Pag-IBIG and tax, before payday. Free, works offline, no sign-up.</p>
          <div class="wl-cta"><a class="wl-btn main" href="./?demo">Try the live demo</a><button type="button" class="wl-btn line" data-wl-setup>Set up my pay</button></div>
        </div>
      </section>

      <section class="wl-calc" aria-label="Take-home pay calculator">
        <div class="wl-board">
          <div class="wl-bar">
            <h2>Tap the days you work <span>${esc(P.label)}</span></h2>
            <div class="wl-seg" role="group" aria-label="Shift hours">${WL_SHIFTS.map(s => `<button type="button" data-wl-shift="${s.id}" aria-pressed="${s === wl.shift}">${s.label}</button>`).join('')}</div>
          </div>
          <svg class="wl-pulse" id="wl-pulse" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="wlG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0"><stop offset="0" stop-color="#FFE08A"/><stop offset=".55" stop-color="#F5A524"/><stop offset="1" stop-color="#F0643C"/></linearGradient></defs>
            <path fill="none" stroke="url(#wlG)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
          </svg>
          <div class="wl-days" style="--n:${wl.days.length}">${wl.days.map(d => {
            const hol = holidayFor(d), dt = pd(d);
            return `<button type="button" class="wl-day${hol ? ' hol' : ''}" data-wl-day="${d}" aria-label="${fmtDay(d)}${hol ? ', ' + esc(hol.name) : ''}"${hol ? ` title="${esc(hol.name)}"` : ''}><span>${DOW[dt.getDay()].slice(0, 2)}</span><b>${dt.getDate()}</b></button>`;
          }).join('')}</div>
          <p class="wl-hol" id="wl-hol"></p>
          <div class="wl-rate"><label for="wl-daily">Pay per day</label><input type="range" id="wl-daily" min="460" max="2000" step="5" value="${wl.daily}"><output for="wl-daily" id="wl-daily-out"></output></div>
        </div>
        <div class="wl-slip">
          <dl>
            <div class="sum"><dt id="wl-gross-l">Gross pay</dt><dd id="wl-gross"></dd></div>
            <div><dt>SSS</dt><dd id="wl-sss"></dd></div>
            <div><dt>PhilHealth</dt><dd id="wl-ph"></dd></div>
            <div><dt>Pag-IBIG</dt><dd id="wl-pi"></dd></div>
            <div><dt>Withholding tax</dt><dd id="wl-tax"></dd></div>
          </dl>
          <div class="wl-net"><span>Your take-home</span><strong id="wl-net" aria-live="polite"></strong><small>An estimate. Contributions are split over two cutoffs, and minimum wage earners pay no income tax.</small></div>
        </div>
      </section>

      <section class="wl-shots">
        <h2 class="wl-h2">From clock-in to payslip, in one app.</h2>
        <div class="wl-row">
          <figure><figcaption><b>Watch your pay build up</b>Every shift adds to this cutoff, with night pay, overtime and holidays counted for you.</figcaption><div class="frame"><img src="promo/welcome-home.webp" width="780" height="1688" loading="lazy" alt="Home screen with take-home pay so far, a pay goal and recent shifts"></div></figure>
          <figure><figcaption><b>Check your payslip</b>See each amount earned and taken out, then compare it with what you received.</figcaption><div class="frame"><img src="promo/welcome-payslip.webp" width="780" height="1688" loading="lazy" alt="Payslip screen listing regular pay, night pay, overtime and deductions"></div></figure>
          <figure><figcaption><b>Plan where it goes</b>Split your pay into needs, wants and savings, and keep track of bills and dues.</figcaption><div class="frame"><img src="promo/welcome-money.webp" width="780" height="1688" loading="lazy" alt="Money screen with a budget chart and the amount left to spend"></div></figure>
        </div>
      </section>

      <section class="wl-facts">
        <div><h2 class="wl-h2">Private by design.</h2>
          <div class="wl-cta"><a class="wl-btn main" href="./?demo">Try the live demo</a><a class="wl-btn line" href="./download.html">Get the app</a></div></div>
        <dl>
          <div><dt>Your records stay with you</dt><dd>Shifts, pay and budget are saved on your device. There is no account to create.</dd></div>
          <div><dt>Works without signal</dt><dd>Log a shift offline. It only goes online for app updates, the holiday list and an anonymous visit count on the web.</dd></div>
          <div><dt>Philippine pay rules</dt><dd>Regional minimum wages, night differential, overtime, holiday pay, 13th-month pay and government deductions.</dd></div>
          <div><dt>Web, Android and iPhone</dt><dd>Use it in the browser, add it to your home screen, or install the Android app with home-screen widgets.</dd></div>
        </dl>
      </section>
    </main>
    <footer class="wl-foot">
      <span>Not linked to any employer, SSS, PhilHealth, Pag-IBIG or BIR.</span>
      <nav aria-label="Footer"><a href="https://kashimoto.xyz" rel="noopener">Built by Aaron Obsanga</a><a href="https://github.com/${DEFAULT_REPO}" rel="noopener">Source code</a><a href="./privacy.html">Privacy</a></nav>
    </footer>
  </div>`;
}

const wlHourly = () => wl.daily / 8;
function wlDayPay(d) {
  const hol = holidayFor(d), mult = hol ? hol.mult : 1;
  return calcPay({ start: wl.shift.start, end: wl.shift.end, mult, rate: wlHourly(), brk: 60, ndRate: 0.10, otHrs: 8, nextMult: nextDayMultFor(d) });
}
function wlTotals() {
  let gross = 0, basic = 0;
  wl.on.forEach(d => { const p = wlDayPay(d); gross += p.gross; basic += p.reg * wlHourly(); });
  gross = r2(gross);
  if (!gross) return { gross, sss: 0, ph: 0, pi: 0, tax: 0, net: 0 };
  const sss = r2(sssSplitOf(sssMscOf(gross * 2)).total / 2), ph = r2(phMonthlyOf(basic * 2) / 2);
  const pi = r2(Math.min(200, basic * 2 * piRateOf(basic * 2)) / 2);
  const tax = birPeriodTax(r2(Math.max(0, gross - sss - ph - pi)), 24);
  return { gross, sss, ph, pi, tax, net: r2(Math.max(0, gross - sss - ph - pi - tax)) };
}

// One heartbeat per worked day. A day that pays more beats higher.
function wlDrawPulse() {
  const W = 1000, H = 132, base = H - 26, step = W / wl.days.length;
  let d = `M0 ${base}`;
  wl.h.forEach((h, i) => {
    const c = step * (i + 0.5), u = step / 2, a = h * (base - 8);
    d += h < 0.01 ? `L${(c + u).toFixed(1)} ${base}`
      : `L${(c - u * 0.52).toFixed(1)} ${base}L${(c - u * 0.3).toFixed(1)} ${(base + a * 0.1).toFixed(1)}L${c.toFixed(1)} ${(base - a).toFixed(1)}L${(c + u * 0.3).toFixed(1)} ${(base + a * 0.22).toFixed(1)}L${(c + u * 0.52).toFixed(1)} ${base}L${(c + u).toFixed(1)} ${base}`;
  });
  const svg = $('wl-pulse'); if (!svg) return; // closed mid-animation
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.querySelector('path').setAttribute('d', d);
}
function wlAnimate(from, to) {
  cancelAnimationFrame(wl.raf);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { wl.h = to; return wlDrawPulse(); }
  const t0 = performance.now();
  const tick = now => {
    const k = Math.min(1, Math.max(0, (now - t0) / 420)), e = 1 - Math.pow(1 - k, 4);
    wl.h = to.map((v, i) => from[i] + (v - from[i]) * e); wlDrawPulse();
    if (k < 1) wl.raf = requestAnimationFrame(tick);
  };
  wl.raf = requestAnimationFrame(tick);
}
function wlUpdate() {
  const t = wlTotals(), n = wl.on.size, minus = v => (v > 0 ? '−' : '') + peso(v);
  setText($('wl-gross-l'), `Gross pay, ${n} day${n === 1 ? '' : 's'}`);
  setText($('wl-gross'), peso(t.gross)); setText($('wl-sss'), minus(t.sss)); setText($('wl-ph'), minus(t.ph)); setText($('wl-pi'), minus(t.pi)); setText($('wl-tax'), minus(t.tax));
  setText($('wl-net'), peso(t.net));
  setText($('wl-daily-out'), '₱' + wl.daily.toLocaleString('en-PH') + ' a day');
  $$('[data-wl-day]').forEach(b => b.setAttribute('aria-pressed', wl.on.has(b.dataset.wlDay)));
  $$('[data-wl-shift]').forEach(b => b.setAttribute('aria-pressed', b.dataset.wlShift === wl.shift.id));
  const hols = [...wl.on].sort().map(holidayFor).filter(Boolean).sort((a, b) => b.mult - a.mult);
  setText($('wl-hol'), hols.length ? `${hols[0].name} pays ${hols[0].mult}×${hols.length > 1 ? `, and ${hols.length - 1} more holiday${hols.length > 2 ? 's' : ''} counted` : ''}.` : '');
  // Height follows the day's pay, where double pay on a night shift is the tallest beat.
  const top = wl.daily * 2.2;
  wlAnimate(wl.h.slice(), wl.days.map(d => wl.on.has(d) ? Math.min(1, 0.12 + 0.88 * wlDayPay(d).gross / top) : 0));
}

function openWelcome() {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = './welcome.css';
  const show = () => {
    if (!root.classList.contains('first-visit')) return;
    wl.days = dayRange(curPeriod());
    wl.on = new Set(wl.days.filter(d => pd(d).getDay() % 6 !== 0)); // Monday to Friday
    wl.h = wl.days.map(() => 0);
    const el = document.createElement('div'); el.id = 'welcome'; el.innerHTML = wlHtml();
    document.body.insertBefore(el, $('app'));
    const mt = $('meta-theme'); if (mt) mt.setAttribute('content', '#07090D');
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.wlDay) { const d = b.dataset.wlDay; if (!wl.on.delete(d)) wl.on.add(d); wlUpdate(); }
      else if (b.dataset.wlShift) { wl.shift = WL_SHIFTS.find(s => s.id === b.dataset.wlShift); wlUpdate(); }
      else if ('wlSetup' in b.dataset) { closeWelcome(); openSetup(); }
    });
    $('wl-daily').addEventListener('input', e => { wl.daily = +e.target.value; wlUpdate(); });
    wlUpdate();
    dismissSplash();
  };
  css.onload = show; css.onerror = closeWelcome;
  document.head.appendChild(css);
}
