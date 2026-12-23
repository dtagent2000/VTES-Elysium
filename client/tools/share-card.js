#!/usr/bin/env node
'use strict';
/* tools/share-card.js (srv-2.6.60) -- the picture of a shared link, from its drawing into the server.
   A dev tool, never shipped and never run by a gate: share-card.html is drawn in Chrome at 1200 x 630, saved as a JPEG and written into elysium-server.js,
   between the two marks at its end. The server carries the picture itself (GET /share.jpg), so there is no file more to copy at a deploy, and a server that
   somebody runs at home has it too. The page names it in og:image; test-server-dispatch.js holds the size, the shape and the address.

   Usage:  node tools/share-card.js [--out picture.jpg] [--quality 80] [--dry]        (--dry: only --out, the server is left alone)
           PLAYWRIGHT=/path/to/node_modules/playwright  CHROME=/usr/bin/google-chrome  SHARP=/path/to/node_modules/sharp, where they are not found by name
   The two typefaces come from Google's servers, or from files that --fonts <folder of @fontsource packages> names. Look at the result at full size and at 400 px. */
const fs = require('fs'), path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, has = n => process.argv.includes('--' + n);
const need = (names, what) => { for (const n of names.filter(Boolean)) { try { return require(n); } catch (e) { /* the next one */ } } if (what) { console.error('share-card: ' + what + ' is not here'); process.exit(2); } return null; };
const SRV = path.join(__dirname, '..', 'elysium-server.js'), PAGE = path.join(__dirname, 'share-card.html'), A = '/* @@SHARE-BEGIN@@ */', Z = '/* @@SHARE-END@@ */';
(async () => {
  const { chromium } = need([process.env.PLAYWRIGHT, 'playwright', 'playwright-core', '/opt/npm-tools/node_modules/playwright'], 'Playwright'), sharp = need([process.env.SHARP, 'sharp', '/opt/npm-tools/node_modules/sharp']);
  const exe = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined), b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] }), q = +arg('quality', 80);
  try {
    const pg = await b.newPage({ viewport: { width: 1200, height: 630 } }), F = arg('fonts', ''), faces = [['Cinzel', 600], ['Cinzel', 700], ['Spectral', 500]];
    if (F) await pg.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: faces.map(([n, w]) => { const k = n.toLowerCase(), dir = path.join(F, fs.readdirSync(F).find(d => d.includes(k)), 'files'); return "@font-face{font-family:'" + n + "';font-weight:" + w + ";src:url(data:font/woff2;base64," + fs.readFileSync(path.join(dir, k + '-latin-' + w + '-normal.woff2')).toString('base64') + ") format('woff2')}"; }).join('\n') }));
    await pg.goto('file://' + PAGE); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400);
    const got = await pg.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/['"]/g, '') + ' ' + f.weight)); for (const [n, w] of faces) if (!got.includes(n + ' ' + w)) throw new Error('the typeface ' + n + ' ' + w + ' did not load: the picture would be drawn in another one');
    const png = await pg.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } }), jpg = sharp ? await sharp(png).jpeg({ quality: q, mozjpeg: true }).toBuffer() : await pg.screenshot({ type: 'jpeg', quality: q, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    if (arg('out', '')) fs.writeFileSync(arg('out', ''), jpg); console.log('share-card: ' + jpg.length + ' bytes' + (sharp ? '' : ' (without sharp: larger than it need be)')); if (has('dry')) return;
    const s = fs.readFileSync(SRV, 'utf8'), i = s.indexOf(A), j = s.indexOf(Z); if (i < 0 || j < i || s.indexOf(A, i + 1) > 0) throw new Error('the marks are not in the server, or not once');
    fs.writeFileSync(SRV, s.slice(0, i + A.length) + '\nconst SHARE_JPG = Buffer.from(`\n' + jpg.toString('base64').replace(/.{1,180}/g, '$&\n') + '`, \'base64\');\n' + s.slice(j)); console.log('share-card: written into ' + path.basename(SRV));
  } finally { await b.close(); }
})().catch(e => { console.error('share-card: ' + (e && e.message || e)); process.exit(1); });
