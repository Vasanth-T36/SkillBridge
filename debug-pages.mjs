import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://localhost:8081/auth');
await page.getByRole('button', { name: /Enter Demo Mode/i }).click();
await page.waitForURL('**/dashboard');

for (const path of ['/profile/edit', '/projects', '/feed', '/projects/new', '/applications']) {
  errors.length = 0;
  await page.goto(`http://localhost:8081${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const body = await page.locator('body').innerText();
  const crashed = body.includes("This page didn't load");
  console.log(`\n=== ${path} ===`);
  console.log('Crashed:', crashed);
  console.log('Preview:', body.slice(0, 300).replace(/\n/g, ' | '));
  if (errors.length) console.log('Errors:', errors.slice(0, 3).join(' || '));
}

await browser.close();
