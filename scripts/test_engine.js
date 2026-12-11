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
  shiftsIn, estimateStatutory, computeSmart13th, parseScheduleText, resolveTimeRange, semver, sanitizeRestoredSettings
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

// 10. REAL PAYSLIP TEST #1: Aaron Nov 1-15, 2026 (Exact to the centavo: Net ₱3,862.15)
test('Real Payslip Calibration: Aaron Nov 1-15 (41.79h reg + 12.47h special @ ₱73.75 -> Net ₱3,862.15)', () => {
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

// 11. REAL PAYSLIP TEST #2: Aaron Oct 16-31 WITH Retro Pay ₱86.12 (Exact to the centavo: Gross ₱3,689.10, SSS ₱50, PI ₱69.92, Net ₱3,569.18!)
test('Real Payslip Calibration: Aaron Oct 16-31 w/ ₱86.12 Retro Pay -> Net ₱3,569.18 exact + pairInfo audit', () => {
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

// 12. REAL PAYSLIP TEST #3: Lorraine Oct 16-31 Deferred SSS+PH & Pag-IBIG 1%->2% True-Up (₱79.59)
test('Real Payslip Calibration: Lorraine Oct 16-31 deferred SSS/PH + Pag-IBIG 1%->2% true-up (₱79.59)', () => {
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
test('semver: 2.9.1 > 2.9.0', () => {
  assert.ok(api.semver('2.9.1', '2.9.0') > 0);
  assert.strictEqual(api.semver('2.9.1', '2.9.1'), 0);
});

console.log(`\nAll ${passed} SweldoPulse QA tests finished.`);
if (process.exitCode) process.exit(process.exitCode);
