/* Sample data for the live demo (/?demo).
   Loaded before boot(), only when index.html has already swapped localStorage for an in-memory copy.
   Dates are relative to today so the demo always shows a cutoff in progress. Pay is left out on purpose:
   loadState() prices every shift with the real payroll engine. */
function seedDemo() {
  if (!window.SP_DEMO) return;
  const now = pd(today()), day = n => dstr(addDays(now, n));
  const put = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  const RATE = 94.38;
  let id = 1000;

  Object.assign(settings, {
    themeMode: 'dark', accentTheme: 'mono', cardStyle: 'obsidian', schedule: 'semi',
    hourlyRate: RATE, calabarzonArea: 'ncr_nonagri', workProfile: 'fulltime', autoDeduct: true, deductMode: 'split',
    statMinGross: 0, mwe: true, holidayExclBasic: false, goal: 9500, haptics: false,
    budgetNeeds: 60, budgetWants: 20, budgetSavings: 20
  });

  // Mon, Tue, Thu, Fri and Sat are work days: two opening shifts, two mid shifts, one closing shift with night pay.
  const WEEK = {
    1: ['08:00', '17:00', 'Opening'], 2: ['08:00', '17:00', 'Opening'],
    4: ['11:00', '20:00', 'Mid'], 5: ['11:00', '20:00', 'Mid'], 6: ['15:00', '01:00', 'Closing']
  };
  const demoShifts = [];
  for (let n = -92; n <= 6; n++) {
    const date = day(n), w = WEEK[pd(date).getDay()];
    if (!w || n === 0 || (n < -7 && n % 17 === 0)) continue;
    const hol = holidayFor(date);
    demoShifts.push({ id: id++, date, startTime: w[0], endTime: w[1], note: w[2], hourlyRate: RATE, multiplier: hol ? hol.mult : 1, breakMin: 60 });
  }
  put(SHIFTS_KEY, demoShifts);

  put(GIGS_KEY, [
    [-3, 'Freelance', 'Logo for a café', 1800, 'pending', 6], [-6, 'Tutoring', 'Grade 9 math, 2 sessions', 900, 'paid'],
    [-13, 'Freelance', 'Menu layout', 1200, 'paid'], [-20, 'Tutoring', 'Grade 9 math, 2 sessions', 900, 'paid'],
    [-34, 'Online selling', 'Pre-loved shoes', 1450, 'paid'], [-48, 'Freelance', 'Event poster', 1500, 'paid']
  ].map(([n, stream, title, amount, status, due]) => ({ id: id++, date: day(n), stream, title, amount, status, dueDate: due ? day(due) : '' })));

  settings.bills = [
    { id: id++, name: 'Room rent', amount: 1750, cycle: 'both', cat: 'needs' },
    { id: id++, name: 'Phone and data', amount: 299, cycle: 'both', cat: 'needs' }
  ];
  settings.vaults = [
    { id: id++, name: 'Emergency fund', target: 15000, saved: 8400 },
    { id: id++, name: 'New laptop', target: 32000, saved: 11250 }
  ];
  put(EXP_KEY, [
    [-1, 'needs', 'Groceries', 640], [-2, 'wants', 'Milk tea with friends', 185], [-4, 'needs', 'Jeep and MRT', 320],
    [-5, 'wants', 'Movie night', 360], [-7, 'needs', 'Laundry', 180], [-18, 'needs', 'Groceries', 910], [-22, 'wants', 'Sneaker sale', 1290]
  ].map(([n, cat, note, amount]) => ({ id: id++, date: day(n), cat, note, amount })));
  put(DEBTS_KEY, [
    { id: id++, kind: 'paylater', name: 'Phone installment', amount: 780, dueDate: day(9), paidTerms: 4, totalTerms: 12, note: '' },
    { id: id++, kind: 'owed', name: 'Lent to a coworker', amount: 500, dueDate: day(5), note: 'Half paid', paidAmount: 250 }
  ]);

  put(SETTINGS_KEY, settings);
  put(BK_KEY, String(Date.now()));
  put(TOUR_KEY, APP_VERSION);
  put('sp_seen_version', APP_VERSION);
  put('sp_support_asked', '1');
  put(INSTALL_HIDE_KEY, String(Date.now()));
}
