// One-off generator for public/og-default.png (1200×630). Re-run: PW_CHANNEL=msedge node scripts/make-og.mjs
// (satori is the planned replacement for per-page share images in a later phase.)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/og-default.png');
const card = (r, s, red) => `<div class="c ${red ? 'r' : ''}">${r}${s}<span>${s}</span></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:radial-gradient(ellipse at 30% 20%,#2a160c 0%,#0d0b0a 70%);
color:#f3ead6;font-family:Georgia,'Times New Roman',serif;display:flex;flex-direction:column;justify-content:center;padding:0 90px;position:relative;overflow:hidden;
border:6px solid #4d3d1a}
.brand{font-size:30px;letter-spacing:.3em;color:#e6c77a;font-weight:700}
h1{font-size:84px;line-height:1.05;margin:28px 0 24px;max-width:760px}
p{font:600 28px system-ui,Segoe UI,sans-serif;color:#bfb39a;margin:0;letter-spacing:.02em}
.gold{color:#c9a24a}
.cards{position:absolute;right:80px;top:150px;display:flex;gap:14px;transform:rotate(-6deg)}
.c{width:130px;height:182px;background:#fffaf0;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.6);color:#1b1b1b;font:700 38px system-ui,sans-serif;padding:12px 14px;position:relative}
.c.r{color:#b8262a}.c span{position:absolute;right:14px;bottom:8px;font-size:64px}
</style><div class="brand">MINDORIO</div><h1>Classic mind games, beautifully made.</h1>
<p><span class="gold">Free</span> · Solitaire · Sudoku · Word search · Riddles · Brain test</p>
<div class="cards">${card('A', '♠︎', false)}${card('K', '♥︎', true)}${card('Q', '♦︎', true)}</div>`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: out });
await browser.close();
console.log('wrote', out);
