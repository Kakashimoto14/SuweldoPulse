#!/usr/bin/env node
// How many times each APK was downloaded from GitHub Releases.
// Usage (Termux or PC):  node scripts/user_stats.js [owner/repo]
// Uses GitHub's public API, no login needed (60 requests/hour per IP).
'use strict';
const https = require('https');
const repo = process.argv[2] || 'Kakashimoto14/SuweldoPulse';
const get = path => new Promise((resolve, reject) => {
  https.get({ host: 'api.github.com', path, headers: { 'User-Agent': 'sweldopulse-stats', Accept: 'application/vnd.github+json' } }, res => {
    let body = ''; res.on('data', c => { body += c; });
    res.on('end', () => res.statusCode === 200 ? resolve(JSON.parse(body)) : reject(new Error(`GitHub said ${res.statusCode}: ${body.slice(0, 120)}`)));
  }).on('error', reject);
});
(async () => {
  let page = 1, rows = [];
  for (;;) {
    const rel = await get(`/repos/${repo}/releases?per_page=100&page=${page}`);
    rows = rows.concat(rel.map(r => ({ tag: r.tag_name, date: (r.published_at || '').slice(0, 10), n: r.assets.filter(a => /\.apk$/i.test(a.name)).reduce((s, a) => s + a.download_count, 0) })));
    if (rel.length < 100) break; page++;
  }
  if (!rows.length) return console.log('No releases yet.');
  const w = Math.max(...rows.map(r => r.tag.length));
  rows.forEach(r => console.log(`${r.tag.padEnd(w)}  ${r.date}  ${String(r.n).padStart(6)} downloads`));
  console.log(`${'TOTAL'.padEnd(w)}              ${String(rows.reduce((s, r) => s + r.n, 0)).padStart(6)} downloads`);
  console.log('\nTip: the newest release\'s count ≈ people who installed or updated recently.');
})().catch(e => { console.error(e.message); process.exit(1); });
