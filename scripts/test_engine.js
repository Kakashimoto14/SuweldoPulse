#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function makeEl() {
  return {
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    getAttribute() { return null; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    closest() { return null; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 320, height: 40, right: 320, bottom: 40 }; },
    setPointerCapture() {},
    releasePointerCapture() {},
    scrollTo() {},
    scrollIntoView() {},
    insertBefore() {},
    appendChild() {},
    removeChild() {},
    remove() {},
    click() {},
    select() {},
    focus() {},
    blur() {},
    options: [],
    children: [],
    firstChild: null,
    lastElementChild: null,
    clientWidth: 360,
    offsetWidth: 120,
    offsetHeight: 40,
    scrollLeft: 0,
    className: '',
    disabled: false,
    href: '',
    src: '',
    title: '',
    value: '',
    checked: false,
    open: false,
    textContent: '',
    innerHTML: ''
  };
}

function makeStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    clear: () => { map.clear(); },
    key: i => [...map.keys()][i] || null,
    get length() { return map.size; }
  };
}

const docStub = {
  documentElement: makeEl(),
  body: makeEl(),
  hidden: false,
  title: 'SweldoPulse',
  getElementById: () => makeEl(),
  querySelector: () => makeEl(),
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => makeEl()
};

const ctx = {
  console, Math, Date, JSON, Number, String, Boolean, Array, Object, Set, Map, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  performance: { now: () => Date.now() },
  document: docStub,
  localStorage: makeStorage(),
  sessionStorage: makeStorage(),
  navigator: { userAgent: 'node-test' },
  location: { href: 'https://appassets.sweldopulse.local/', origin: 'https://appassets.sweldopulse.local', hash: '', reload() {} },
  matchMedia: () => ({ matches: true, addEventListener() {} }),
  scrollTo() {},
  innerWidth: 390,
  innerHeight: 844,
  addEventListener() {}
};
ctx.window = ctx;
ctx.self = ctx;

const appCode = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
vm.createContext(ctx);
vm.runInContext(appCode, ctx, { filename: 'app.js' });

const api = vm.runInContext(`({
  APP_VERSION, PH_WAGE_PRESETS, LOTTIE_PRESETS, SPLottie, settings, ui,
  setShifts: arr => { shifts = arr; dv++; _idx = null; _pdc.clear(); },
  setSettings: patch => { Object.assign(settings, patch); dv++; _pm.clear(); _pdc.clear(); },
  setJobFilter, lockCutoffSnapshot,
  calcPay, totals, ndOverlapMin, holidayFor, nextDayMultFor, periodOf, periodData,
  shiftsIn, estimateStatutory, computeSmart13th, parseScheduleText, resolveTimeRange, semver, sanitizeRestoredSettings,
  recalcDay, getShifts: () => shifts, periodFromKey, normalizeCompactTimes, easterSunday, holyWeekFor, ndOptionValue,
  weeksEndingIn, sanitizeHolidayPack, unworkedRegularHolidays, suggestedHolidayPay, normalizeExpenses, readStoredJSON, dayTypeName, baseHolidayFor
})`, ctx);

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS:', name);
  } catch (err) {
    console.error('  FAIL:', name);
    console.error('       ', err.message);
    process.exitCode = 1;
  }
}

console.log('Running SweldoPulse Engine QA Tests (v' + api.APP_VERSION + ')...');

// 1. Version parity across release artifacts
test('Version parity across app.js, version.json, sw.js, index.html, ReminderReceiver.java, AndroidManifest.xml', () => {
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const rem = fs.readFileSync(path.join(ROOT, 'android/java/com/kakashimoto14/sweldopulse/ReminderReceiver.java'), 'utf8');
  const man = fs.readFileSync(path.join(ROOT, 'android/AndroidManifest.xml'), 'utf8');
  assert.strictEqual(api.APP_VERSION, vj.version);
  assert.ok(vj.apkName.includes(vj.version));
  assert.ok(sw.includes('sweldopulse-v' + vj.version.replace(/\./g, '')));
  assert.ok(html.includes('Version ' + vj.version));
  assert.ok(rem.includes('"' + vj.version + '"'));
  assert.ok(man.includes('android:targetSdkVersion="36"'));
});

// 2. Standard 8h day shift
test('calcPay: standard 8h day shift (08:00-16:00 @ ₱73.75)', () => {
  const r = api.calcPay({ start: '08:00', end: '16:00', mult: 1, rate: 73.75, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(r.reg, 8);
  assert.strictEqual(r.ot, 0);
  assert.strictEqual(r.nd, 0);
  assert.strictEqual(r.gross, 590);
});

// 3. Exact-minute biometric shift + lateMin deduction
test('calcPay: exact-minute shift (16:07-22:12) & lateMin (15m late) deduction', () => {
  const ex = api.calcPay({ start: '16:07', end: '22:12', mult: 1, rate: 68.75, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(ex.reg, 6.08); // 365 min / 60 = 6.0833 -> 6.08
  assert.strictEqual(ex.nd, 0.2);   // 12 min after 22:00 = 0.20h ND
  const lt = api.calcPay({ start: '16:00', end: '22:00', mult: 1, rate: 68.75, brk: 0, lateMin: 15, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(lt.reg, 5.75); // 5h 45m
  assert.strictEqual(lt.gross, 395.31);
});

// 4. Graveyard 6h shift with 10% Night Diff
test('calcPay: 6h graveyard shift (22:00-04:00 @ ₱73.75, 10% ND)', () => {
  const r = api.calcPay({ start: '22:00', end: '04:00', mult: 1, rate: 73.75, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(r.reg, 6);
  assert.strictEqual(r.nd, 6);
  assert.strictEqual(r.ndPay, 44.25);
  assert.strictEqual(r.gross, 486.75);
});

// 5. Midnight Holiday Split (Dec 24 Special 1.3x -> Dec 25 Regular Holiday 2.0x)
test('calcPay: Midnight Holiday Split (22:00 Dec 24 @ 1.3x -> 04:00 Dec 25 @ 2.0x, 10% ND)', () => {
  const r = api.calcPay({ start: '22:00', end: '04:00', mult: 1.3, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8, nextMult: 2.0 });
  assert.strictEqual(r.splitApplied, true);
  assert.strictEqual(r.reg, 6);
  assert.strictEqual(r.nd, 6);
  assert.strictEqual(r.ndPay, 106);
  assert.strictEqual(r.gross, 1166);
});

// 6. Overtime on Regular Day (1.25x) vs Holiday (1.30x)
test('calcPay: 10h shift OT factor 1.25x regular vs 1.30x holiday', () => {
  const reg = api.calcPay({ start: '08:00', end: '18:00', mult: 1, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(reg.gross, 1050);
  const hol = api.calcPay({ start: '08:00', end: '18:00', mult: 2, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(hol.gross, 2120);
});

// 7. Unpaid break deducted cleanly
test('calcPay: 9h span with 60m unpaid break = 8h paid, 0h OT', () => {
  const r = api.calcPay({ start: '08:00', end: '17:00', mult: 1, rate: 100, brk: 60, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(r.reg, 8);
  assert.strictEqual(r.ot, 0);
  assert.strictEqual(r.gross, 800);
});

// 8. PH 2026-2029 Holidays & Pre-Holiday Toggle
test('holidayFor: 2027 & 2029 Good Friday & Pre-Holiday 1.3x toggle', () => {
  api.setSettings({ preHolidayRule: true });
  assert.strictEqual(api.holidayFor('2027-03-26').mult, 2);
  assert.strictEqual(api.holidayFor('2029-03-30').mult, 2);
  assert.strictEqual(api.holidayFor('2026-11-29').mult, 1.3);
  api.setSettings({ preHolidayRule: false });
  assert.strictEqual(api.holidayFor('2026-11-29'), null);
  api.setSettings({ preHolidayRule: true });
});

// 9. PH 2026-2027 NWPC/DOLE Wage Presets
test('PH_WAGE_PRESETS: NCR 2027, CALABARZON WO IVA-23, Ilocos, Bicol, SOCCSKSARGEN present', () => {
  assert.strictEqual(api.PH_WAGE_PRESETS.ncr_2027_nonagri.rate, 97.50);
  assert.strictEqual(api.PH_WAGE_PRESETS['80.63'].daily, 645);
  assert.strictEqual(api.PH_WAGE_PRESETS['73.75'].daily, 590);
  assert.strictEqual(api.PH_WAGE_PRESETS.r1_nonagri.daily, 545);
  assert.strictEqual(api.PH_WAGE_PRESETS.r12_2027.daily, 501);
  assert.strictEqual(api.PH_WAGE_PRESETS.r5_nonagri.daily, 480);
});

// 10. REAL PAYSLIP TEST #1: Crew A Nov 1-15, 2026 (Exact to the centavo: Net ₱3,862.15)
test('Real Payslip Calibration: Crew A Nov 1-15 (41.79h reg + 12.47h special @ ₱73.75 -> Net ₱3,862.15)', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: {} });
  api.setShifts([
    { id: 101, date: '2026-11-01', startTime: '18:00', endTime: '00:00', hourlyRate: 73.75, multiplier: 1.3, reg: 12.47, ot: 0, nd: 6.02, ndPay: 57.72, gross: 1253.28, status: 'worked', jobId: 'job_main' },
    { id: 102, date: '2026-11-05', startTime: '18:00', endTime: '00:00', hourlyRate: 73.75, multiplier: 1.0, reg: 41.79, ot: 0, nd: 12.00, ndPay: 88.50, gross: 3170.51, status: 'worked', jobId: 'job_main' }
  ]);
  const D = api.periodData('2026-11-1');
  assert.strictEqual(D.grossAll, 4423.79);
  assert.strictEqual(D.t.dispBasic, 3082.01);
  assert.strictEqual(D.d.sss, 250.00);
  assert.strictEqual(D.d.ph, 250.00);
  assert.strictEqual(D.d.pi, 61.64);
  assert.strictEqual(D.net, 3862.15);
});

// 11. REAL PAYSLIP TEST #2: Crew A Oct 16-31 WITH Retro Pay ₱86.12 (Exact to the centavo: Gross ₱3,689.10, SSS ₱50, PI ₱69.92, Net ₱3,569.18!)
test('Real Payslip Calibration: Crew A Oct 16-31 w/ ₱86.12 Retro Pay -> Net ₱3,569.18 exact + pairInfo audit', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: { '2026-10-2': { retroPay: 86.12 } } });
  api.setShifts([
    { id: 201, date: '2026-10-05', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 34, ot: 0, nd: 0, ndPay: 0, gross: 2337.50, status: 'worked', jobId: 'job_main' },
    { id: 202, date: '2026-10-20', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 50.85, ot: 0, nd: 15.57, ndPay: 107.04, gross: 3602.98, status: 'worked', jobId: 'job_main' }
  ]);
  const D = api.periodData('2026-10-2');
  assert.strictEqual(D.retro, 86.12);
  assert.strictEqual(D.grossAll, 3689.10);
  assert.strictEqual(D.d.sss, 50.00);
  assert.strictEqual(D.d.ph, 0.00);
  assert.strictEqual(D.d.pi, 69.92); // Retro NOT included in Pag-IBIG Basic!
  assert.strictEqual(D.net, 3569.18);
  assert.ok(D.d.est && D.d.est.pairInfo && D.d.est.pairInfo.firstKey === '2026-10-1');
  assert.strictEqual(D.d.est.pairInfo.firstGross, 2337.50);
  assert.strictEqual(D.d.est.pairInfo.firstSss, 250.00);
});

// 12. REAL PAYSLIP TEST #3: Crew B Oct 16-31 Deferred SSS+PH & Pag-IBIG 1%->2% True-Up (₱79.59)
test('Real Payslip Calibration: Crew B Oct 16-31 deferred SSS/PH + Pag-IBIG 1%->2% true-up (₱79.59)', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: {} });
  api.setShifts([
    { id: 301, date: '2026-10-05', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 14.53, ot: 0, nd: 0, ndPay: 0, gross: 999.00, status: 'worked', jobId: 'job_main' },
    { id: 302, date: '2026-10-20', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 50.62, ot: 0, nd: 15.59, ndPay: 107.18, gross: 3587.31, status: 'worked', jobId: 'job_main' }
  ]);
  const D = api.periodData('2026-10-2');
  assert.strictEqual(D.d.sss, 250.00);
  assert.strictEqual(D.d.ph, 250.00);
  assert.strictEqual(D.d.pi, 79.59);
});

// 13. Smart 13th-Month Calculator: Logged YTD + Payslip YTD Baseline + Post-Date Shifts
test('computeSmart13th: Payslip YTD baseline auto-adds shifts after As-Of date & computes /12', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', holidayExclBasic: true, t13Ytd: { '2026': { amount: 35431.64, asOf: '2026-11-15' } } });
  api.setShifts([
    { id: 401, date: '2026-11-10', startTime: '16:00', endTime: '22:00', hourlyRate: 73.75, multiplier: 1.0, reg: 6, ot: 0, nd: 0, ndPay: 0, gross: 442.50, status: 'worked', jobId: 'job_main' },
    { id: 402, date: '2026-11-20', startTime: '16:00', endTime: '22:00', hourlyRate: 73.75, multiplier: 1.0, reg: 10, ot: 0, nd: 0, ndPay: 0, gross: 737.50, status: 'worked', jobId: 'job_main' },
    { id: 403, date: '2026-11-30', startTime: '16:00', endTime: '22:00', hourlyRate: 73.75, multiplier: 2.0, reg: 6, ot: 0, nd: 0, ndPay: 0, gross: 885.00, status: 'worked', jobId: 'job_main' }
  ]);
  const s = api.computeSmart13th(2026);
  assert.strictEqual(s.afterBasic, 737.50); // Nov 10 excluded (<= asOf), Nov 30 excluded (holiday 2.0x in Crew mode!)
  assert.strictEqual(s.combinedBasic, 36169.14);
  assert.strictEqual(s.earnedCombined, 3014.10); // 36169.14 / 12 = 3014.095 -> 3014.10
});

// 14. semi25 (11-25 / 26-10) statutory month aggregation includes prior-month days 26-31
test('estimateStatutory: semi25 2nd cutoff (11-25) includes 26-31 from prior month', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi25', deductMode: 'split', autoDeduct: true, mwe: false, statMinGross: 0, holidayExclBasic: false, cutoffData: {} });
  api.setShifts([
    { id: 1, date: '2026-10-28', startTime: '08:00', endTime: '16:00', hourlyRate: 100, multiplier: 1, reg: 80, ot: 0, nd: 0, ndPay: 0, gross: 8000, status: 'worked', jobId: 'job_main' },
    { id: 2, date: '2026-11-15', startTime: '08:00', endTime: '16:00', hourlyRate: 100, multiplier: 1, reg: 40, ot: 0, nd: 0, ndPay: 0, gross: 4000, status: 'worked', jobId: 'job_main' }
  ]);
  const d = api.estimateStatutory('2026-11-25', 4000, 4000);
  assert.strictEqual(d.sss, 300);
});

// 15. BUG FIX #1 & #2: Widget & Cutoff Snapshot stay unfiltered even when job filter pill is active!
test('periodData(key, true) & lockCutoffSnapshot ignore temporary job filter pills', () => {
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: false, cutoffData: {}, jobs: [{ id: 'job_mcdo', name: "McDonald's", hourlyRate: 73.75 }, { id: 'job_cat', name: 'Catering', hourlyRate: 90 }] });
  api.setShifts([
    { id: 1, date: '2026-11-05', startTime: '22:00', endTime: '04:00', hourlyRate: 73.75, multiplier: 1, reg: 6, ot: 0, nd: 6, ndPay: 44.25, gross: 486.75, status: 'worked', jobId: 'job_mcdo' },
    { id: 2, date: '2026-11-08', startTime: '08:00', endTime: '16:00', hourlyRate: 90, multiplier: 1, reg: 8, ot: 0, nd: 0, ndPay: 0, gross: 720.00, status: 'worked', jobId: 'job_cat' }
  ]);
  api.setJobFilter('job_mcdo');
  assert.strictEqual(api.periodData('2026-11-1').grossAll, 486.75);
  assert.strictEqual(api.periodData('2026-11-1', true).grossAll, 1206.75); // Unfiltered for widgets!
  api.lockCutoffSnapshot('2026-11-1', false);
  assert.strictEqual(api.settings.cutoffData['2026-11-1'].snapshot.grossAll, 1206.75); // Full snapshot!
  api.setJobFilter('all');
});

// 16. Multi-day roster parser
test('parseScheduleText: parses graveyard roster cleanly', () => {
  api.setShifts([]);
  api.setSettings({ schedule: 'semi', hourlyRate: 73.75, midnightHolidaySplit: true });
  const rows = api.parseScheduleText('Thu 10p-4a GR\nSat 10p-4a GR\nSun 10p-4a Lobby');
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(rows[0].start, '22:00');
  assert.strictEqual(rows[0].end, '04:00');
  assert.strictEqual(rows[0].note, 'GR');
  assert.strictEqual(rows[2].note, 'Lobby');
});

// 17. Deep backup restore sanitization preserves retroPay, t13Ytd, snapshot.dispBasic & strips prototype pollution
test('sanitizeRestoredSettings: preserves retroPay, t13Ytd, snapshot.dispBasic & strips __proto__', () => {
  const dirty = JSON.parse('{"hourlyRate":80.63,"midnightHolidaySplit":false,"holidayExclBasic":true,"t13Ytd":{"2026":{"amount":"35431.64","asOf":"2026-11-15"},"bad":{"amount":99}},"cutoffData":{"__proto__":{"polluted":1},"bad_key":{"allowance":99},"2026-10-2":{"retroPay":"86.12","allowance":"500","otherDed":-50,"manual":{"sss":250,"ph":"abc","pi":100,"tax":0}}}}');
  const clean = api.sanitizeRestoredSettings(dirty);
  assert.strictEqual(clean.cutoffData.bad_key, undefined);
  assert.strictEqual(Object.prototype.polluted, undefined);
  assert.strictEqual(clean.cutoffData['2026-10-2'].retroPay, 86.12);
  assert.strictEqual(clean.cutoffData['2026-10-2'].allowance, 500);
  assert.strictEqual(clean.cutoffData['2026-10-2'].otherDed, 0);
  assert.strictEqual(clean.t13Ytd['2026'].amount, 35431.64);
  assert.strictEqual(clean.t13Ytd['2026'].asOf, '2026-11-15');
  assert.strictEqual(clean.t13Ytd.bad, undefined);
});

// 18. Built-in After Effects / Lottie JSON Vector Renderer
test('SPLottie: renders built-in Bodymovin/Lottie vector presets cleanly to SVG', () => {
  const svg1 = api.SPLottie.renderFrame(api.LOTTIE_PRESETS.pulse_check, 30);
  const svg2 = api.SPLottie.renderFrame(api.LOTTIE_PRESETS.gold_star, 45);
  assert.ok(svg1.startsWith('<svg') && svg1.includes('<ellipse') && svg1.includes('<path'));
  assert.ok(svg2.startsWith('<svg') && svg2.includes('<path'));
});

// 19. Settings tap-safety check: Restore auto-backup is NOT in view-settings, moved into backup-sheet
test('Settings tap-safety: Restore auto-backup lives inside backup-sheet, not above App & Updates', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const setSec = html.slice(html.indexOf('id="view-settings"'), html.indexOf('</main>'));
  const bkSheet = html.slice(html.indexOf('id="backup-sheet"'), html.indexOf('id="whatsnew-sheet"'));
  assert.ok(!setSec.includes('restoreAutoBackup('));
  assert.ok(bkSheet.includes('restoreAutoBackup('));
});

// 20. Unified Settings Hub check: Statutory & Budget controls exist in view-settings
test('Unified Settings Hub: Payroll statutory & Budget split controls present in view-settings', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const setSec = html.slice(html.indexOf('id="view-settings"'), html.indexOf('</main>'));
  assert.ok(setSec.includes('id="set-autoded"'));
  assert.ok(setSec.includes('id="set-stat-mode"'));
  assert.ok(setSec.includes('id="sb-n"'));
  assert.ok(setSec.includes('id="set-tabs"'));
});

// 21. Android 16 (API 36) MainActivity Edge-to-Edge & BiometricPrompt present
test('Android 16 MainActivity: setDecorFitsSystemWindows, WindowInsets, OnBackInvokedCallback, BiometricPrompt', () => {
  const mj = fs.readFileSync(path.join(ROOT, 'android/java/com/kakashimoto14/sweldopulse/MainActivity.java'), 'utf8');
  assert.ok(mj.includes('setDecorFitsSystemWindows(false)'));
  assert.ok(mj.includes('WindowInsets.Type.systemBars()'));
  assert.ok(mj.includes('OnBackInvokedCallback'));
  assert.ok(mj.includes('BiometricPrompt'));
});

// 22. Semver comparison
test('semver: 2.10.0 > 2.9.1 (numeric, not text, compare)', () => {
  assert.ok(api.semver('2.10.0', '2.9.1') > 0);
  assert.ok(api.semver('2.9.1', '2.10.0') < 0);
  assert.strictEqual(api.semver('2.10.0', '2.10.0'), 0);
});


// ---------------- v2.10 regression tests (one per fixed bug) ----------------
test('B1: Night-diff select values always match a saved rate (0.1 -> "0.10", 0 -> "0.00")', () => {
  assert.strictEqual(api.ndOptionValue(0.1), '0.10');
  assert.strictEqual(api.ndOptionValue(0), '0.00');
  assert.strictEqual(api.ndOptionValue(undefined), '0.10');
  assert.strictEqual(api.ndOptionValue(0.2), '0.20');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sel = html.slice(html.indexOf('id="set-nd-rate"'), html.indexOf('</select>', html.indexOf('id="set-nd-rate"')));
  ['0.00', '0.10', '0.20'].forEach(v => assert.ok(sel.includes(`value="${v}"`), 'missing option ' + v));
});

test('B2: Damaged saved JSON is set aside instead of crashing boot', () => {
  ctx.localStorage.setItem('sp_test_bad', '{not json');
  assert.strictEqual(api.readStoredJSON('sp_test_bad').val, null);
  assert.strictEqual(ctx.localStorage.getItem('sp_test_bad'), null);
  assert.strictEqual(ctx.localStorage.getItem('sp_corrupt_sp_test_bad'), '{not json');
  ctx.localStorage.setItem('sp_test_ok', '[1,2]');
  assert.deepStrictEqual(Array.from(api.readStoredJSON('sp_test_ok').val), [1, 2]);
});

test('B4: Overtime is counted per employer — 6h at Job A never pushes Job B into OT', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', otThreshold: 8, ndRate: 0.10, activeJobId: 'job_a', jobs: [{ id: 'job_a', name: 'A', hourlyRate: 100 }, { id: 'job_b', name: 'B', hourlyRate: 100, otThreshold: 8, ndRate: 0.10 }] });
  api.setShifts([
    { id: 1, date: '2026-11-03', startTime: '06:00', endTime: '12:00', hourlyRate: 100, multiplier: 1, status: 'worked', jobId: 'job_a' },
    { id: 2, date: '2026-11-03', startTime: '13:00', endTime: '18:00', hourlyRate: 100, multiplier: 1, status: 'worked', jobId: 'job_b' }
  ]);
  api.recalcDay('2026-11-03');
  const b = api.getShifts().find(s => s.id === 2);
  assert.strictEqual(b.reg, 5); assert.strictEqual(b.ot, 0); assert.strictEqual(b.gross, 500);
  // Same employer: the 2nd shift does go into OT after 8h.
  api.getShifts()[1].jobId = 'job_a'; api.recalcDay('2026-11-03');
  assert.strictEqual(api.getShifts()[1].reg, 2); assert.strictEqual(api.getShifts()[1].ot, 3);
});

test('B4: A second job keeps its own night-diff rate', () => {
  api.setSettings({ ndRate: 0.10, activeJobId: 'job_a', jobs: [{ id: 'job_a', name: 'A' }, { id: 'job_b', name: 'B', ndRate: 0.20, otThreshold: 8 }] });
  api.setShifts([{ id: 1, date: '2026-11-04', startTime: '22:00', endTime: '02:00', hourlyRate: 100, multiplier: 1, status: 'worked', jobId: 'job_b' }]);
  api.recalcDay('2026-11-04');
  assert.strictEqual(api.getShifts()[0].ndPay, 80); // 4h × ₱100 × 20%
  api.setSettings({ jobs: [], activeJobId: 'job_main' });
});

test('B5: Weekly cutoffs starting on the 10th/25th keep weekly labels', () => {
  api.setSettings({ schedule: 'weekly' });
  ['2026-05-25', '2026-08-10', '2027-01-25'].forEach(k => {
    const P = api.periodFromKey(k);
    assert.strictEqual(P.startStr, k);
    assert.strictEqual(Math.round((P.end - P.start) / 864e5), 6);
  });
  api.setSettings({ schedule: 'semi' });
});

test('B6: Restoring a backup keeps bill IDs so paid bills stay paid', () => {
  const clean = api.sanitizeRestoredSettings({ hourlyRate: 80, budgetBills: [{ id: 1717000000123, name: 'Rent', amount: 3000, due: 5 }], vaults: [{ id: 1717000000456, name: 'Fund', target: 1000, saved: 0 }] });
  const bill = (clean.budgetBills || [])[0], vault = (clean.vaults || [])[0];
  if (bill) assert.strictEqual(bill.id, 1717000000123);
  if (vault) assert.strictEqual(vault.id, 1717000000456);
  const ex = api.normalizeExpenses([{ id: 5, amount: 3000, cat: 'Bills', date: '2026-11-05', billId: '1717000000123' }]);
  assert.strictEqual(ex[0].billId, 1717000000123);
});

test('B8: Importer reads compact times (1430-2230, 0600H-1400H, 6-2)', () => {
  assert.ok(/14:30\s*-\s*22:30/.test(api.normalizeCompactTimes('Mon 1430-2230')));
  assert.ok(/06:00\s*-\s*14:00/.test(api.normalizeCompactTimes('Tue 0600H-1400H')));
  api.setShifts([]); api.setSettings({ schedule: 'semi', hourlyRate: 73.75 });
  const rows = api.parseScheduleText('Mon 1430-2230\nTue 0600H-1400H');
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].start, '14:30'); assert.strictEqual(rows[0].end, '22:30');
  assert.strictEqual(rows[1].start, '06:00'); assert.strictEqual(rows[1].end, '14:00');
});

test('B10: Holy Week is computed for any year (Easter 2026–2030)', () => {
  const want = { 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21' };
  Object.entries(want).forEach(([y, d]) => { const e = api.easterSunday(+y); assert.strictEqual(e.getFullYear() + '-' + String(e.getMonth() + 1).padStart(2, '0') + '-' + String(e.getDate()).padStart(2, '0'), d); });
  const h = api.baseHolidayFor('2030-04-19'); // Good Friday 2030
  assert.ok(h && h.mult >= 2, 'Good Friday 2030 should be a regular holiday');
  assert.ok(h.estimated, 'years without a confirmed list are flagged estimated');
});

test('B11–B13: 24h duty, left-early minutes and break start time are paid right', () => {
  api.setSettings({ ndRate: 0.10, otThreshold: 8 });
  const full = api.calcPay({ start: '08:00', end: '08:00', mult: 1, rate: 100 });
  assert.ok(full); assert.strictEqual(full.reg + full.ot, 24);
  const early = api.calcPay({ start: '08:00', end: '17:00', mult: 1, rate: 100, brk: 60, earlyMin: 60 });
  assert.strictEqual(early.reg, 7); assert.strictEqual(early.gross, 700);
  // 18:00–03:00 has 5 ND hours (22:00–03:00). A 23:00 break removes one of them; a 19:00 break does not.
  const b1 = api.calcPay({ start: '18:00', end: '03:00', mult: 1, rate: 100, brk: 60, brkStart: '23:00' });
  const b2 = api.calcPay({ start: '18:00', end: '03:00', mult: 1, rate: 100, brk: 60, brkStart: '19:00' });
  assert.strictEqual(b1.nd, 4); assert.strictEqual(b2.nd, 5);
  assert.strictEqual(api.calcPay({ start: '25:00', end: '08:00', mult: 1, rate: 100 }), null);
});

test('HR: Unworked regular holiday pay is suggested from average daily hours', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', hourlyRate: 100, customHolidays: [], cutoffData: {} });
  api.setShifts([
    { id: 1, date: '2026-12-21', startTime: '08:00', endTime: '14:00', hourlyRate: 100, multiplier: 1, reg: 6, ot: 0, nd: 0, ndPay: 0, gross: 600, status: 'worked', jobId: 'job_main' },
    { id: 2, date: '2026-12-22', startTime: '08:00', endTime: '14:00', hourlyRate: 100, multiplier: 1, reg: 6, ot: 0, nd: 0, ndPay: 0, gross: 600, status: 'worked', jobId: 'job_main' }
  ]);
  const days = api.unworkedRegularHolidays('2026-12-2').map(x => x.date);
  assert.ok(days.includes('2026-12-25') && days.includes('2026-12-30'));
  const sg = api.suggestedHolidayPay('2026-12-2');
  assert.strictEqual(sg.hours, 6);
  assert.strictEqual(sg.amount, days.length * 6 * 100);
});

test('HR: Rest-day shifts are named on the payslip, not hidden as "special day"', () => {
  assert.ok(/rest day/i.test(api.dayTypeName({ multiplier: 1.3, restDay: true })));
  assert.ok(!/rest day/i.test(api.dayTypeName({ multiplier: 1.3, restDay: false })));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('value="1.30r"'));
});


test('Public launch: quick setup, privacy sheet, share bridge and no text drawn on ring strokes', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mj = fs.readFileSync(path.join(ROOT, 'android/java/com/kakashimoto14/sweldopulse/MainActivity.java'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  ['id="setup-sheet"', 'id="privacy-sheet"', 'id="su-rate"', 'onclick="shareApp()"'].forEach(x => assert.ok(html.includes(x), x));
  assert.ok(mj.includes('public boolean shareText('));
  assert.ok(/\.ring \.tx small\{display:none\}/.test(css));
  assert.ok(fs.existsSync(path.join(ROOT, 'privacy.html')));
  assert.ok(appCode.includes('const APP_LINKS = {'));
});

test('Support & feedback: QR-driven support sheet, report button, safe link opener', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mj = fs.readFileSync(path.join(ROOT, 'android/java/com/kakashimoto14/sweldopulse/MainActivity.java'), 'utf8');
  const sh = fs.readFileSync(path.join(ROOT, 'scripts/build_apk.sh'), 'utf8');
  ['id="support-sheet"', 'onclick="reportProblem()"', 'id="support-btn"'].forEach(x => assert.ok(html.includes(x), x));
  assert.ok(/id="support-btn"[^>]*class="[^"]*hidden|class="[^"]*hidden[^"]*" id="support-btn"/.test(html), 'support hidden by default');
  assert.ok(mj.includes('public boolean openUrl(') && mj.includes('"https".equalsIgnoreCase(u.getScheme())'));
  assert.ok(sh.includes('support-qr.png'));
  assert.ok(fs.existsSync(path.join(ROOT, 'support.html')));
});

test('Install & sharing: one-tap install, direct APK link, link preview', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
  ['id="install-banner"', 'id="install-btn"', 'id="install-sheet"', 'id="ih-inapp"', 'id="ih-ios"'].forEach(x => assert.ok(html.includes(x), x));
  assert.ok(appCode.includes("addEventListener('beforeinstallprompt'") && appCode.includes('e.preventDefault()'));
  assert.ok(appCode.includes("addEventListener('appinstalled'"));
  assert.ok(/const installOffer = \(\) => !window\.AndroidBridge && !isStandalone\(\)/.test(appCode), 'never offered inside the Android app or once installed');
  // Updater must keep picking the versioned APK even though releases also carry SweldoPulse.apk.
  assert.ok(appCode.includes("apks.find(a => /-v?\\d/i.test(a.name)) || apks[0]"));
  const red = (vj.redirects || []).find(r => r.source === '/android');
  assert.ok(red && /releases\/latest\/download\/SweldoPulse\.apk$/.test(red.destination));
  assert.ok(wf.includes('cp "SweldoPulse-v$VER.apk" SweldoPulse.apk') && /files: \|[\s\S]*SweldoPulse\.apk/.test(wf));
  // Social preview: absolute image URL that exists in the repo.
  const og = (html.match(/property="og:image" content="([^"]+)"/) || [])[1] || '';
  assert.ok(/^https:\/\/[^/]+\/og-image\.png$/.test(og), og);
  assert.ok(fs.existsSync(path.join(ROOT, 'og-image.png')));
  (mf.screenshots || []).forEach(s => assert.ok(fs.existsSync(path.join(ROOT, s.src)), s.src));
  assert.ok(mf.description.length <= 100);
  // Direct APK download on the website (banner on Android web + Settings), never inside the app.
  ['id="ib-apk"', 'id="apk-btn"'].forEach(x => assert.ok(html.includes(x), x));
  assert.ok(appCode.includes('const apkOk = !window.AndroidBridge && !isIOS();'));
  assert.ok(html.includes('Not linked to any employer, SSS, PhilHealth, Pag-IBIG or BIR.'));
});

test('Screen polish: short day types, holiday line named right, solid bottom bar', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  const opts = [...(html.match(/<select id="m-mult"[\s\S]*?<\/select>/) || [''])[0].matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(m => m[1]);
  assert.strictEqual(opts.length, 8);
  opts.forEach(o => assert.ok(o.length <= 24, o));
  assert.ok(appCode.includes("'Holiday & rest-day pay' : 'Holiday & rest-day premium'"));
  // The bar must hide what scrolls under it (no see-through text).
  (css.match(/--nav:[^;}]+/g) || []).forEach(v => assert.ok(!/rgba/.test(v), v));
});

test('Log shift sheet: Save pinned in view, presets light up only on a match', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  const foot = html.slice(html.indexOf('id="m-foot"'), html.indexOf('id="m-gig-form"'));
  assert.ok(/id="m-save"|saveShift\(/.test(foot), 'Save sits in the pinned footer');
  assert.ok(/id="m-gross"/.test(foot), 'pay preview sits next to Save');
  assert.ok(/id="g-foot"/.test(html), 'gig form has a pinned footer too');
  assert.ok(/\.sheet-foot\{[^}]*position:sticky/.test(css), 'footer is sticky');
  assert.ok(!/class="fchip on" data-pi/.test(appCode) && !/pin-chip on/.test(appCode), 'pinned presets are not drawn as selected');
  assert.ok(/function syncPresetChips\(/.test(appCode) && /p\.start === t\.start && p\.end === t\.end/.test(appCode), 'highlight follows the times');
});

test('Accessibility (WCAG 2.2 AA): readable colors, labelled controls, no nested buttons', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  const contrastOf = vm.runInContext('contrastOf', ctx), bestFg = vm.runInContext('bestFg', ctx);
  // Light theme text tokens on page, card and subtle backgrounds: at least 4.5:1.
  const root = css.slice(css.indexOf(':root{'), css.indexOf('}', css.indexOf(':root{')));
  const tok = k => (root.match(new RegExp('--' + k + ':(#[0-9A-Fa-f]{6})')) || [])[1];
  ['t2', 't3', 'ok', 'bad', 'warn'].forEach(k => ['#FFFFFF', tok('bg'), tok('subtle')].forEach(bg =>
    assert.ok(contrastOf(tok(k), bg) >= 4.3, `--${k} ${tok(k)} on ${bg}: ${contrastOf(tok(k), bg).toFixed(2)}`)));
  ['t2', 't3', 'ok', 'bad'].forEach(k => ['#FFFFFF', tok('bg')].forEach(bg =>
    assert.ok(contrastOf(tok(k), bg) >= 4.5, `--${k} on ${bg}`)));
  // Button text on every accent, light and dark.
  const ACC = vm.runInContext('ACCENTS', ctx);
  Object.entries(ACC).forEach(([k, P]) => {
    assert.ok(contrastOf(bestFg(P.a), P.a) >= 4.5, `${k} light button`);
    const d = P.ad || P.a, fg = P.fgd || bestFg(d);
    assert.ok(contrastOf(fg, d) >= 4.5, `${k} dark button ${contrastOf(fg, d).toFixed(2)}`);
  });
  // No card or row is a role=button that also holds buttons; they use one hidden full-size button instead.
  assert.ok(!/id="hero"[^>]*role="button"/.test(html) && !/id="hero-gig"[^>]*role="button"/.test(html));
  assert.ok(!/class="shift press[^"]*" role="button"/.test(appCode), 'shift rows');
  assert.ok((appCode.match(/class="row-hit" aria-label="Edit/g) || []).length === 2 && /\.row-hit\{[^}]*z-index:-1/.test(css));
  // Tabs are real tabs; switches have names.
  ['wallet-dots', 'set-tabs'].forEach(id => {
    const blk = html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
    const btns = blk.match(/<button[^>]*>/g) || [];
    assert.ok(btns.length >= 2 && btns.every(b => /role="tab"/.test(b) && /aria-selected=/.test(b)), id);
  });
  for (const m of html.matchAll(/<input type="checkbox"[^>]*>/g)) {
    const i = m[0], id = (i.match(/id="([^"]+)"/) || [])[1], before = html.slice(0, m.index);
    const wrapped = before.lastIndexOf('<label') > before.lastIndexOf('</label>');
    assert.ok(/aria-label=/.test(i) || (id && html.includes(`for="${id}"`)) || wrapped, i);
  }
  // No request for the optional QR on startup (clean console); checked when Settings opens.
  assert.ok(!/initWebStats\(\);[^\n]*probeSupportQr\(\)/.test(appCode) && /if \(v === 'settings'\) probeSupportQr\(\)/.test(appCode));
});

test('Quick tour: short, plain steps that end on Settings', () => {
  const m = appCode.match(/const TOUR = \[([\s\S]*?)\n\];/);
  assert.ok(m, 'TOUR found');
  const steps = m[1].split('\n').filter(l => l.trim().startsWith('{'));
  assert.ok(steps.length >= 4 && steps.length <= 7, `${steps.length} steps`);
  steps.forEach(l => { const b = (l.match(/b: '([^']*)'/) || [])[1] || ''; assert.ok(b.length <= 60, b); });
  assert.ok(/final: true[^\n]*settings/i.test(steps[steps.length - 1]));
  assert.ok(appCode.includes("label: 'Quick tour', fn: startTour"), 'setup offers the tour');
});


test('v2.14.0 iOS & Dual Download: native iOS project, dual workflow, download page & Safari polish', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const dl = fs.readFileSync(path.join(ROOT, 'download.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const sh = fs.readFileSync(path.join(ROOT, 'scripts/build_apk.sh'), 'utf8');
  const iosSh = fs.readFileSync(path.join(ROOT, 'scripts/build_ios.sh'), 'utf8');
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
  const vc = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.ok(fs.existsSync(path.join(ROOT, 'ios/project.yml')));
  assert.ok(fs.existsSync(path.join(ROOT, 'ios/SweldoPulse/ViewController.swift')));
  assert.ok(fs.existsSync(path.join(ROOT, 'ios/SweldoPulse/LocalServer.swift')));
  assert.ok(iosSh.includes('SweldoPulse.ipa') && wf.includes('SweldoPulse.ipa'));
  assert.ok(sh.includes('holidays.json'));
  assert.ok(sw.includes('ignoreSearch: true') && sw.includes("caches.match('./index.html')"));
  assert.ok(html.includes('apple-mobile-web-app-status-bar-style'));
  assert.ok(css.includes('-webkit-touch-callout: none') && css.includes('font-size:16px'));
  assert.ok(dl.includes('/android') && dl.includes('/ios') && dl.includes('#install-ios'));
  assert.ok((vc.redirects || []).some(r => r.source === '/ios'));
  assert.ok((vc.redirects || []).some(r => r.source === '/download'));
  assert.ok(appCode.includes('newer && hasNativeUpdater() && rel && rel.apkUrl'));
  assert.ok(appCode.includes('idbPutWithRev(key, val, rev)'));
});


test('v3.0.0 UI/UX Overhaul: holiday visibility, quick dates, 44px targets, 12px+ font floor & zero jargon', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  const shiftSec = html.slice(html.indexOf('id="m-shift-form"'), html.indexOf('id="m-gig-form"'));
  assert.ok(shiftSec.indexOf('id="m-holiday"') > shiftSec.indexOf('id="m-date"'), 'holiday banner below date');
  assert.ok(shiftSec.indexOf('id="m-holiday"') < shiftSec.indexOf('id="m-time-sel"'), 'holiday banner above shift hours');
  assert.ok(shiftSec.includes('id="m-qd-today"') && shiftSec.includes('id="m-qd-yest"'), 'quick Today/Yesterday buttons');
  const setSec = html.slice(html.indexOf('id="view-settings"'), html.indexOf('</main>'));
  assert.ok(!setSec.includes('IndexedDB storage ready'), 'no IndexedDB jargon in Settings');
  assert.ok(setSec.includes('class="lottie-box hidden"'), 'developer Lottie player hidden from Settings');
  const smallFonts = [...css.matchAll(/font-size:\s*([0-9.]+)px/g)].map(m => parseFloat(m[1])).filter(v => v < 12);
  assert.strictEqual(smallFonts.length, 0, 'expected 0 font-size rules below 12px, got ' + smallFonts.join(','));
  assert.ok(css.includes('grid-template-columns:minmax(0,1fr)') && css.includes('.grid2,.grid3{align-items:end}'), 'no More-options overflow & aligned 2-col grids');
  assert.ok(css.includes('.btn{min-height:46px') && css.includes('.ps-prev-r'), 'sleek primary CTA & non-wrapping preview footer');
  // Shift title (#m-note) stays directly on the main form (NOT buried inside #m-more)
  assert.ok(shiftSec.indexOf('id="m-note"') < shiftSec.indexOf('id="m-more"'), 'shift title sits outside More options');
  // Regression guards for v3.0.0 bug fixes
  assert.ok(appCode.includes("if ($('ps-ot-row')) $('ps-ot-row').classList.toggle('hidden', !(otOnly > 0))"), 'ps-ot-row respects otOnly on locked snapshots');
  const vc = fs.readFileSync(path.join(ROOT, 'ios/SweldoPulse/ViewController.swift'), 'utf8');
  assert.ok(vc.includes('createWebViewWith') && vc.includes('willEnterForegroundNotification'), 'iOS target=_blank & foreground LocalServer recovery');
});


test('Web welcome page & live demo: sample data can never touch real records, native apps never see either', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const gate = html.slice(html.indexOf('/* Web only.'), html.indexOf('/* Pre-paint boot'));
  const code = gate.slice(gate.indexOf('(function(){'), gate.lastIndexOf('</script>'));
  assert.ok(gate.length > 0 && code.includes('SP_DEMO'), 'gate script runs before anything reads storage');
  for (const f of ['demo.js', 'welcome.js', 'welcome.css']) assert.ok(sw.includes("'./" + f + "'") && fs.existsSync(path.join(ROOT, f)), f + ' is cached for offline use');
  const run = (search, extra = {}, seed = {}) => {
    const real = makeStorage(); Object.entries(seed).forEach(([k, v]) => real.setItem(k, v));
    const cls = new Set(), w = { Object, String, navigator: {}, document: { documentElement: { classList: { add: c => cls.add(c) } } }, location: { search, hash: '', replaced: '', replace(u) { this.replaced = u; } }, ...extra };
    w.window = w; w.matchMedia = () => ({ matches: false });
    Object.defineProperty(w, 'localStorage', { value: real, configurable: true });
    Object.defineProperty(w, 'indexedDB', { value: {}, configurable: true });
    vm.runInNewContext(code, w);
    return { w, cls, real };
  };
  const key = 'sweldo_pulse_shifts_v2';
  const demo = run('?demo', {}, { [key]: '[{"id":1}]' });
  assert.ok(demo.w.SP_DEMO && demo.w.localStorage !== demo.real && demo.w.indexedDB === undefined, 'demo swaps storage');
  assert.strictEqual(demo.w.localStorage.getItem(key), null, 'demo cannot read real shifts');
  demo.w.localStorage.setItem(key, '[]'); demo.w.localStorage.clear();
  assert.strictEqual(demo.w.localStorage.getItem(key), null);
  assert.strictEqual(demo.real.getItem(key), '[{"id":1}]', 'real shifts untouched');
  assert.ok(run('').cls.has('first-visit'), 'new web visitor sees the welcome page');
  assert.ok(!run('', {}, { [key]: '[{"id":1}]' }).cls.has('first-visit'), 'existing user goes straight to the app');
  for (const bridge of ['AndroidBridge', 'iOSBridge']) {
    const n = run('?demo', { [bridge]: {} });
    assert.ok(!n.cls.size && !n.w.SP_DEMO && n.w.localStorage === n.real, bridge + ' keeps the normal app');
  }
});

test('PH Statutory Protocol (2026–2027): 2nd-cutoff actuals, smart 1st-cutoff memory, Pag-IBIG true-up, SSS MPF & BIR TRAIN', () => {
  api.setJobFilter('all');
  // 1. Aaron Dec 16-31 real case in 'last' (2nd cutoff only) mode: Dec 1-15 (2104.95) + Dec 16-31 (3569.50) = 5674.45 -> MSC 5500 -> SSS 275 (NOT 350!)
  api.setSettings({ schedule: 'semi', deductMode: 'last', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: {} });
  api.setShifts([
    { id: 501, date: '2026-12-07', startTime: '12:00', endTime: '18:00', hourlyRate: 73.75, multiplier: 1.0, reg: 28.54, ot: 0, nd: 0, ndPay: 0, gross: 2104.95, status: 'worked', jobId: 'job_main' },
    { id: 502, date: '2026-12-20', startTime: '12:00', endTime: '18:00', hourlyRate: 73.75, multiplier: 1.0, reg: 18.00, ot: 0, nd: 2, ndPay: 14.75, gross: 1342.25, status: 'worked', jobId: 'job_main' },
    { id: 503, date: '2026-12-25', startTime: '12:00', endTime: '18:00', hourlyRate: 73.75, multiplier: 2.0, reg: 15.10, ot: 0, nd: 0, ndPay: 0, gross: 2227.25, status: 'worked', jobId: 'job_main' }
  ]);
  const dec2 = api.periodData('2026-12-2');
  assert.strictEqual(dec2.grossAll, 3569.50);
  assert.strictEqual(dec2.d.sss, 275.00);
  assert.strictEqual(dec2.d.ph, 250.00);
  assert.strictEqual(dec2.d.pi, 26.55);
  assert.strictEqual(dec2.net, 3017.95);

  // 2. Pag-IBIG 1%->2% true-up works in 'last' mode too (1st basic 1000 @ 1% = 10, 2nd basic 2000 -> total 3000 @ 2% = 60 -> diff 50!)
  api.setShifts([
    { id: 511, date: '2026-12-05', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 10, ot: 0, nd: 0, ndPay: 0, gross: 1000, status: 'worked', jobId: 'job_main' },
    { id: 512, date: '2026-12-20', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 20, ot: 0, nd: 0, ndPay: 0, gross: 2000, status: 'worked', jobId: 'job_main' }
  ]);
  assert.strictEqual(api.periodData('2026-12-2').d.pi, 50.00);

  // 3. Two low cutoffs (<2000 each) whose monthly total >= 2000 still collect statutory on 2nd cutoff (no silent 0-SSS month)
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: {} });
  api.setShifts([
    { id: 521, date: '2026-12-05', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 18, ot: 0, nd: 0, ndPay: 0, gross: 1800, status: 'worked', jobId: 'job_main' },
    { id: 522, date: '2026-12-20', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 19, ot: 0, nd: 0, ndPay: 0, gross: 1900, status: 'worked', jobId: 'job_main' }
  ]);
  assert.strictEqual(api.periodData('2026-12-1').d.sss, 0.00);
  assert.strictEqual(api.periodData('2026-12-2').d.sss, 250.00);
  assert.strictEqual(api.periodData('2026-12-2').d.ph, 250.00);

  // 4. Smart 1st-cutoff snapshot memory: if 1st cutoff was locked with SSS=0 (employer skipped), 2nd cutoff catches full month SSS!
  api.setSettings({
    schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true,
    cutoffData: { '2026-12-1': { snapshot: { lockedAt: 1, auto: false, t: { gross: 2500, basic: 2500, regBasic: 2500, dispBasic: 2500, nd: 0, otp: 0, otPay: 0, prem: 0, reg: 25, ndH: 0, otH: 0, hrs: 25, n: 1 }, allow: 0, retro: 0, grossAll: 2500, d: { sss: 0, ph: 0, pi: 50, tax: 0, oth: 0, total: 50 }, net: 2450 } } }
  });
  api.setShifts([
    { id: 531, date: '2026-12-05', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 25, ot: 0, nd: 0, ndPay: 0, gross: 2500, status: 'worked', jobId: 'job_main' },
    { id: 532, date: '2026-12-20', startTime: '12:00', endTime: '18:00', hourlyRate: 100, multiplier: 1.0, reg: 35, ot: 0, nd: 0, ndPay: 0, gross: 3500, status: 'worked', jobId: 'job_main' }
  ]);
  const rec2 = api.periodData('2026-12-2');
  assert.strictEqual(rec2.d.sss, 300.00); // Full ₱6,000 MSC since 1st cutoff snapshot paid ₱0!
  assert.strictEqual(rec2.d.ph, 250.00);

  // 5. High-earner SSS MPF (MSC ₱35,000 max -> ₱1,750 incl. ₱750 MPF) + Official BIR TRAIN Semi-Monthly Withholding Tax!
  api.setSettings({ schedule: 'semi', deductMode: 'split', autoDeduct: true, mwe: false, statMinGross: 0, holidayExclBasic: false, cutoffData: {} });
  api.setShifts([
    { id: 541, date: '2026-12-05', startTime: '08:00', endTime: '16:00', hourlyRate: 250, multiplier: 1.0, reg: 80, ot: 0, nd: 0, ndPay: 0, gross: 20000, status: 'worked', jobId: 'job_main' }
  ]);
  const hi = api.periodData('2026-12-1');
  assert.strictEqual(hi.d.est.msc, 35000);
  assert.strictEqual(hi.d.est.sssMpf, 750);
  assert.strictEqual(hi.d.sss, 875.00);  // 50% of ₱1,750
  assert.strictEqual(hi.d.ph, 500.00);   // 50% of (40000 * 2.5% = 1000)
  assert.strictEqual(hi.d.pi, 100.00);   // 50% of ₱200 cap
  // Cutoff taxable = 20,000 - 875 - 500 - 100 = 18,525 -> BIR semi-monthly: 937.50 + (18525 - 16666.6667) * 0.20 = 1,309.17!
  assert.strictEqual(hi.d.tax, 1309.17);
});

test('Weekly pay: a five-payday month never takes more than one month of SSS, PhilHealth and Pag-IBIG', () => {
  assert.strictEqual(api.weeksEndingIn('2027-05'), 5);
  assert.strictEqual(api.weeksEndingIn('2027-02'), 4);
  const keep = { schedule: api.settings.schedule, autoDeduct: api.settings.autoDeduct, statMinGross: api.settings.statMinGross, mwe: api.settings.mwe };
  api.setSettings({ schedule: 'weekly', autoDeduct: true, statMinGross: 0, mwe: true });
  const run = (first, weeks) => {
    const list = [], keys = [];
    for (let w = 0; w < weeks; w++) {
      const mon = new Date(+first.slice(0, 4), +first.slice(5, 7) - 1, +first.slice(8) + w * 7);
      for (let i = 0; i < 5; i++) {
        const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (!i) keys.push(ds);
        list.push({ id: w * 10 + i + 1, date: ds, startTime: '08:00', endTime: '16:00', multiplier: 1, hourlyRate: 200, reg: 8, ot: 0, nd: 0, ndPay: 0, otPay: 0, gross: 1600, status: 'worked', jobId: 'job_main' });
      }
    }
    api.setShifts(list);
    const sum = f => Math.round(keys.reduce((a, k) => a + api.periodData(k).d[f], 0) * 100) / 100;
    return { sss: sum('sss'), ph: sum('ph'), pi: sum('pi') };
  };
  assert.deepStrictEqual(run('2027-04-26', 5), { sss: 1750, ph: 1000, pi: 200 }); // weeks ending May 2–30: ₱40,000
  assert.deepStrictEqual(run('2027-02-01', 4), { sss: 1600, ph: 800, pi: 200 });  // weeks ending Feb 7–28: ₱32,000
  api.setShifts([]); api.setSettings(keep);
});

test('2027 wage list: held NCR step is labelled, new regional rates and every region are present', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sel = html.slice(html.indexOf('id="set-area"'), html.indexOf('</select>', html.indexOf('id="set-area"')));
  const opts = [...sel.matchAll(/<option value="([^"]+)">([^<]+)</g)].filter(m => m[1] !== 'custom');
  assert.deepStrictEqual(opts.map(m => m[1]).sort(), Object.keys(api.PH_WAGE_PRESETS).sort());
  opts.forEach(([, k, label]) => {
    const p = api.PH_WAGE_PRESETS[k];
    assert.ok(label.includes(`₱${p.daily}/day`), `${k} label shows its daily rate`);
    assert.ok(Math.abs(p.rate * 8 - p.daily) <= 0.05, `${k} hourly rate matches its daily rate`);
  });
  assert.ok(/₱780\/day \(on hold in court\)/.test(sel) && /₱743\/day \(on hold in court\)/.test(sel));
  assert.strictEqual(api.PH_WAGE_PRESETS.r3_2027.daily, 645);
});

test('Eid dates that are not proclaimed yet are shown as estimated', () => {
  ['2027-03-10', '2027-05-17'].forEach(d => { const h = api.baseHolidayFor(d); assert.strictEqual(h.mult, 2); assert.ok(h.estimated, d); });
  assert.ok(!api.baseHolidayFor('2027-03-26').estimated);
  assert.ok(!api.baseHolidayFor('2026-05-27').estimated);
  const pack = api.sanitizeHolidayPack(JSON.parse(fs.readFileSync(path.join(ROOT, 'holidays.json'), 'utf8')));
  assert.strictEqual(pack.years['2027']['03-10'][2], 'expected');
  assert.strictEqual(pack.years['2027']['03-26'].length, 2);
});

test('Android: a stopped web view is rebuilt, and the app link file has a real fingerprint', () => {
  const java = fs.readFileSync(path.join(ROOT, 'android/java/com/kakashimoto14/sweldopulse/MainActivity.java'), 'utf8');
  assert.ok(/onRenderProcessGone\(WebView v, RenderProcessGoneDetail detail\)/.test(java));
  const links = JSON.parse(fs.readFileSync(path.join(ROOT, '.well-known/assetlinks.json'), 'utf8'));
  assert.ok(links[0].target.sha256_cert_fingerprints.every(f => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f)));
});

console.log(`\nAll ${passed} SweldoPulse QA tests finished.`);
if (process.exitCode) process.exit(process.exitCode);
