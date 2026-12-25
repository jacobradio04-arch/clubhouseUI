// استخراج مسیرها و کلیدها از باندل‌های Clubdeck (asar خروجی)
// usage: node extract_clubdeck.js /path/to/asar_dir outdir
const fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3] || '/tmp/rea3-clubdeck';
fs.mkdirSync(out, { recursive: true });
const files = ['main.prod.js', 'dist/renderer.prod.js'].map(f => path.join(dir, f)).filter(f => fs.existsSync(f));
const routes = new Set(), keys = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/'\/[a-z_0-9]{4,50}'/g)) routes.add(m[0].slice(1, -1));
  for (const m of s.matchAll(/(pub-c-[0-9a-f-]+|sub-c-[0-9a-f-]+|\b[0-9a-f]{32}\b)/g)) keys.add(m[1]);
}
fs.writeFileSync(path.join(out, 'clubdeck_routes.txt'), [...routes].sort().join('\n'));
fs.writeFileSync(path.join(out, 'clubdeck_keys.txt'), [...keys].sort().join('\n'));
console.log('routes:', routes.size, 'keys:', keys.size);
