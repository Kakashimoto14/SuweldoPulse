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
  setJobFilter,
  calcPay, totals, ndOverlapMin, holidayFor, nextDayMultFor, periodOf, periodData,
  shiftsIn, estimateStatutory, parseScheduleText, resolveTimeRange, semver, sanitizeRestoredSettings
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
test('Version parity across app.js, version.json, sw.js, index.html, ReminderReceiver.java', () => {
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

// 3. Graveyard 6h shift with 10% Night Diff
test('calcPay: 6h graveyard shift (22:00-04:00 @ ₱73.75, 10% ND)', () => {
  const r = api.calcPay({ start: '22:00', end: '04:00', mult: 1, rate: 73.75, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(r.reg, 6);
  assert.strictEqual(r.nd, 6);
  assert.strictEqual(r.ndPay, 44.25);
  assert.strictEqual(r.gross, 486.75);
});

// 4. Midnight Holiday Split (Dec 24 Special 1.3x -> Dec 25 Regular Holiday 2.0x)
test('calcPay: Midnight Holiday Split (22:00 Dec 24 @ 1.3x -> 04:00 Dec 25 @ 2.0x, 10% ND)', () => {
  const r = api.calcPay({ start: '22:00', end: '04:00', mult: 1.3, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8, nextMult: 2.0 });
  assert.strictEqual(r.splitApplied, true);
  assert.strictEqual(r.reg, 6);
  assert.strictEqual(r.nd, 6);
  assert.strictEqual(r.ndPay, 106);
  assert.strictEqual(r.gross, 1166);
});

// 5. Overtime on Regular Day (1.25x) vs Holiday (1.30x)
test('calcPay: 10h shift OT factor 1.25x regular vs 1.30x holiday', () => {
  const reg = api.calcPay({ start: '08:00', end: '18:00', mult: 1, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(reg.gross, 1050);
  const hol = api.calcPay({ start: '08:00', end: '18:00', mult: 2, rate: 100, brk: 0, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(hol.gross, 2120);
});

// 6. Unpaid break deducted cleanly
test('calcPay: 9h span with 60m unpaid break = 8h paid, 0h OT', () => {
  const r = api.calcPay({ start: '08:00', end: '17:00', mult: 1, rate: 100, brk: 60, prior: 0, ndRate: 0.10, otHrs: 8 });
  assert.strictEqual(r.reg, 8);
  assert.strictEqual(r.ot, 0);
  assert.strictEqual(r.gross, 800);
});

// 7. PH 2026 & 2027 Holidays & Pre-Holiday Toggle
test('holidayFor: 2027 Good Friday & Pre-Holiday 1.3x toggle', () => {
  api.setSettings({ preHolidayRule: true });
  assert.strictEqual(api.holidayFor('2027-03-26').mult, 2);
  assert.strictEqual(api.holidayFor('2026-11-29').mult, 1.3);
  api.setSettings({ preHolidayRule: false });
  assert.strictEqual(api.holidayFor('2026-11-29'), null);
  api.setSettings({ preHolidayRule: true });
});

// 8. PH 2027 NCR Tranche 2 Wage Presets
test('PH_WAGE_PRESETS: NCR 2027 Tranche 2 & CALABARZON WO IVA-23 present', () => {
  assert.strictEqual(api.PH_WAGE_PRESETS.ncr_2027_nonagri.rate, 97.50);
  assert.strictEqual(api.PH_WAGE_PRESETS.ncr_2027_nonagri.daily, 780);
  assert.strictEqual(api.PH_WAGE_PRESETS.ncr_2027_retail.rate, 92.88);
  assert.strictEqual(api.PH_WAGE_PRESETS['80.63'].daily, 645);
  assert.strictEqual(api.PH_WAGE_PRESETS['73.75'].daily, 590);
  assert.strictEqual(api.PH_WAGE_PRESETS['68.75'].daily, 550);
});

// 9. REAL PAYSLIP TEST #1: Aaron Nov 1-15, 2026 (Exact to the centavo: SSS=250, PH=250, PI=61.64, Net=3862.15!)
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
  assert.strictEqual(D.d.total, 561.64);
  assert.strictEqual(D.net, 3862.15);
});

// 10. REAL PAYSLIP TEST #2: Aaron Oct 16-31 2nd-Cutoff SSS Bracket Differential (+₱50.00) & Pag-IBIG ₱69.92!
test('Real Payslip Calibration: Aaron Oct 16-31 2nd-cutoff SSS bracket adj (+₱50.00) & Pag-IBIG ₱69.92', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: true, mwe: true, statMinGross: 2000, holidayExclBasic: true, cutoffData: {} });
  api.setShifts([
    { id: 201, date: '2026-10-05', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 34, ot: 0, nd: 0, ndPay: 0, gross: 2337.50, status: 'worked', jobId: 'job_main' },
    { id: 202, date: '2026-10-20', startTime: '18:00', endTime: '00:00', hourlyRate: 68.75, multiplier: 1.0, reg: 50.85, ot: 0, nd: 15.57, ndPay: 107.04, gross: 3602.98, status: 'worked', jobId: 'job_main' }
  ]);
  const D = api.periodData('2026-10-2');
  // Oct 1-15 paid SSS 250 (gross 2337.50 -> MSC 5000). Combined Oct = 5940.48 -> MSC 6000 -> SSS 300 -> Diff = +50.00!
  assert.strictEqual(D.d.sss, 50.00);
  assert.strictEqual(D.d.ph, 0.00);
  assert.strictEqual(D.d.pi, 69.92);
});

// 11. REAL PAYSLIP TEST #3: Lorraine Oct 16-31 Deferred SSS+PH & Pag-IBIG 1%->2% True-Up (+₱9.99 -> ₱79.59!)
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
  // 1st cutoff basic = 998.94 (1% = 9.99); 2nd cutoff basic = 3480.13 -> combined = 4479.07 (2% = 89.58) -> 89.58 - 9.99 = 79.59!
  assert.strictEqual(D.d.pi, 79.59);
});

// 12. semi25 (11-25 / 26-10) statutory month aggregation includes prior-month days 26-31
test('estimateStatutory: semi25 2nd cutoff (11-25) includes 26-31 from prior month', () => {
  api.setJobFilter('all');
  api.setSettings({ schedule: 'semi25', deductMode: 'split', autoDeduct: true, mwe: false, statMinGross: 0, holidayExclBasic: false });
  api.setShifts([
    { id: 1, date: '2026-10-28', startTime: '08:00', endTime: '16:00', hourlyRate: 100, multiplier: 1, reg: 80, ot: 0, nd: 0, ndPay: 0, gross: 8000, status: 'worked', jobId: 'job_main' },
    { id: 2, date: '2026-11-15', startTime: '08:00', endTime: '16:00', hourlyRate: 100, multiplier: 1, reg: 40, ot: 0, nd: 0, ndPay: 0, gross: 4000, status: 'worked', jobId: 'job_main' }
  ]);
  const d = api.estimateStatutory('2026-11-25', 4000, 4000);
  assert.strictEqual(d.sss, 300);
});

// 13. Shift-to-Job Tagging & Per-Job Filtering
test('Shift-to-Job filtering isolates shifts by workplace cleanly', () => {
  api.setSettings({ schedule: 'semi', deductMode: 'first', autoDeduct: false, jobs: [{ id: 'job_mcdo', name: "McDonald's", hourlyRate: 73.75 }, { id: 'job_cat', name: 'Catering', hourlyRate: 90 }] });
  api.setShifts([
    { id: 1, date: '2026-11-05', startTime: '22:00', endTime: '04:00', hourlyRate: 73.75, multiplier: 1, reg: 6, ot: 0, nd: 6, ndPay: 44.25, gross: 486.75, status: 'worked', jobId: 'job_mcdo' },
    { id: 2, date: '2026-11-08', startTime: '08:00', endTime: '16:00', hourlyRate: 90, multiplier: 1, reg: 8, ot: 0, nd: 0, ndPay: 0, gross: 720.00, status: 'worked', jobId: 'job_cat' }
  ]);
  api.setJobFilter('all');
  assert.strictEqual(api.shiftsIn('2026-11-1').length, 2);
  api.setJobFilter('job_mcdo');
  assert.strictEqual(api.shiftsIn('2026-11-1').length, 1);
  assert.strictEqual(api.periodData('2026-11-1').grossAll, 486.75);
  api.setJobFilter('job_cat');
  assert.strictEqual(api.periodData('2026-11-1').grossAll, 720.00);
  api.setJobFilter('all');
});

// 14. Multi-day roster parser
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

// 15. Deep cutoffData restore sanitization strips prototype pollution & invalid keys
test('sanitizeRestoredSettings: strips __proto__ / invalid cutoffData keys & validates numbers', () => {
  const dirty = JSON.parse('{"hourlyRate":80.63,"midnightHolidaySplit":false,"holidayExclBasic":false,"cutoffData":{"__proto__":{"polluted":1},"bad_key":{"allowance":99},"2026-11-2":{"allowance":"500","otherDed":-50,"manual":{"sss":250,"ph":"abc","pi":100,"tax":0}}}}');
  const clean = api.sanitizeRestoredSettings(dirty);
  assert.strictEqual(clean.midnightHolidaySplit, false);
  assert.strictEqual(clean.holidayExclBasic, false);
  assert.strictEqual(clean.cutoffData.bad_key, undefined);
  assert.strictEqual(Object.prototype.polluted, undefined);
  assert.strictEqual(clean.cutoffData['2026-11-2'].allowance, 500);
  assert.strictEqual(clean.cutoffData['2026-11-2'].otherDed, 0);
  assert.strictEqual(clean.cutoffData['2026-11-2'].manual.sss, 250);
  assert.strictEqual(clean.cutoffData['2026-11-2'].manual.ph, 0);
});

// 16. Built-in After Effects / Lottie JSON Vector Renderer
test('SPLottie: renders built-in Bodymovin/Lottie vector presets cleanly to SVG', () => {
  const svg1 = api.SPLottie.renderFrame(api.LOTTIE_PRESETS.pulse_check, 30);
  const svg2 = api.SPLottie.renderFrame(api.LOTTIE_PRESETS.gold_star, 45);
  assert.ok(svg1.startsWith('<svg') && svg1.includes('<ellipse') && svg1.includes('<path'));
  assert.ok(svg2.startsWith('<svg') && svg2.includes('<path'));
});

// 17. Semver comparison
test('semver: 2.9.0 > 2.8.0', () => {
  assert.ok(api.semver('2.9.0', '2.8.0') > 0);
  assert.strictEqual(api.semver('2.9.0', '2.9.0'), 0);
});

console.log(`\nAll ${passed} SweldoPulse QA tests finished.`);
if (process.exitCode) process.exit(process.exitCode);
