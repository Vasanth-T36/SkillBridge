import { chromium } from 'playwright';

const BASE = 'http://localhost:8081';
const results = { passed: [], failed: [], warnings: [] };

function pass(name) {
  results.passed.push(name);
  console.log(`✓ ${name}`);
}

function fail(name, err) {
  results.failed.push({ name, err: String(err) });
  console.log(`✗ ${name}: ${err}`);
}

function warn(name, msg) {
  results.warnings.push({ name, msg });
  console.log(`⚠ ${name}: ${msg}`);
}

async function guestLogin(page) {
  await page.goto(`${BASE}/auth`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Enter Demo Mode/i }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  try {
    // Landing page
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: /Get started/i }).first().waitFor({ timeout: 10000 });
    pass('Landing page loads with Get started CTA');

    await page.goto(`${BASE}/auth?demo=true`, { waitUntil: 'networkidle' });
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    pass('Demo login via /auth?demo=true navigates to dashboard');

    // Sign out and test auth guest button
    await page.goto(`${BASE}/auth`, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await guestLogin(page);
    pass('Auth "Enter Demo Mode" button works');

    // Dashboard content
    await page.getByText(/Welcome back/i).waitFor({ timeout: 10000 });
    pass('Dashboard greeting renders');

    const navRoutes = [
      { label: 'Dashboard', path: '/dashboard', check: /Recommended projects|Welcome back/i },
      { label: 'Feed', path: '/feed', check: /For you|Share|Feed/i },
      { label: 'Projects', path: '/projects', check: /Discover projects/i },
      { label: 'Messages', path: '/messages', check: /Messages|Inbox|conversation/i },
      { label: 'Notifications', path: '/notifications', check: /Notifications/i },
      { label: 'Credits', path: '/credits', check: /Credits|Earn|Spend/i },
      { label: 'College', path: '/college', check: /College|campus/i },
      { label: 'Profile', path: '/profile', check: /Profile|Skills|Portfolio/i },
      { label: 'Settings', path: '/settings', check: /Settings|Account/i },
    ];

    for (const route of navRoutes) {
      await page.locator(`aside a[href="${route.path}"]`).first().click();
      await page.waitForURL(`**${route.path}`, { timeout: 10000 });
      await page.getByText(route.check).first().waitFor({ timeout: 10000 });
      pass(`Sidebar nav: ${route.label}`);
    }

    // New project button
    await page.getByRole('link', { name: /New project/i }).first().click();
    await page.waitForURL('**/projects/new', { timeout: 10000 });
    pass('Topbar "New project" link works');

    // Project detail
    await page.goto(`${BASE}/projects`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    const projectLink = page.locator('a[href*="/projects/p"]').first();
    if (await projectLink.count()) {
      await projectLink.click();
      await page.waitForURL('**/projects/p*', { timeout: 10000 });
      pass('Project card opens project detail');
    } else {
      warn('Projects list', 'No project cards found to click (may still be loading or empty in guest mock)');
    }

    // Project workspace
    await page.goto(`${BASE}/projects/p1/workspace`, { waitUntil: 'networkidle' });
    const workspaceText = await page.locator('body').innerText();
    if (/workspace|tasks|chat|board/i.test(workspaceText)) {
      pass('Project workspace page renders');
    } else {
      fail('Project workspace page', 'Expected workspace content not found');
    }

    // Profile edit
    await page.goto(`${BASE}/profile/edit`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Save changes/i }).waitFor({ timeout: 10000 });
    pass('Profile edit form loads with save button');

    // Messages conversation switch
    await page.goto(`${BASE}/messages`, { waitUntil: 'networkidle' });
    const convButtons = page.locator('aside button');
    if (await convButtons.count() > 1) {
      await convButtons.nth(1).click();
      pass('Messages conversation switch works');
    }

    // Feed tabs
    await page.goto(`${BASE}/feed`, { waitUntil: 'networkidle' });
    for (const tab of [/Saved/i, /Your posts/i, /For you/i]) {
      const tabBtn = page.getByRole('button', { name: tab }).first();
      if (await tabBtn.count()) {
        await tabBtn.click();
        pass(`Feed tab: ${tab}`);
      }
    }

    // Settings buttons
    await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Account' }).click();
    pass('Settings section buttons are clickable');

    await page.goto(`${BASE}/applications`, { waitUntil: 'networkidle' });
    await page.getByText(/Applications/i).first().waitFor({ timeout: 10000 });
    pass('Applications page loads');

    // Auth mode toggle
    await page.goto(`${BASE}/auth`, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Create an account/i }).click();
    await page.getByPlaceholder('Full name').waitFor({ timeout: 5000 });
    pass('Auth sign-up mode toggle works');

    await page.getByRole('button', { name: /Sign in/i }).last().click();
    await page.getByPlaceholder(/Password/i).waitFor({ timeout: 5000 });
    pass('Auth sign-in mode toggle works');

    // Landing FAQ accordion
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const faq = page.locator('details summary').first();
    if (await faq.count()) {
      await faq.click();
      pass('Landing FAQ accordion expands');
    }

    // Sign out
    await guestLogin(page);
    const signOutBtn = page.locator('button[title="Sign out"]');
    await signOutBtn.click();
    await page.waitForURL('**/auth', { timeout: 10000 });
    pass('Sign out button redirects to auth');

    // Protected route redirect
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
    await page.waitForURL('**/auth', { timeout: 10000 });
    pass('Unauthenticated /dashboard redirects to /auth');

    if (consoleErrors.length) {
      warn('Console errors', consoleErrors.slice(0, 5).join(' | '));
    } else {
      pass('No browser console errors during smoke test');
    }

    if (pageErrors.length) {
      fail('Page errors', pageErrors.join(' | '));
    } else {
      pass('No uncaught page errors during smoke test');
    }
  } catch (err) {
    fail('Smoke test runner', err);
  } finally {
    await browser.close();
  }

  console.log('\n--- SUMMARY ---');
  console.log(`Passed: ${results.passed.length}`);
  console.log(`Failed: ${results.failed.length}`);
  console.log(`Warnings: ${results.warnings.length}`);
  if (results.failed.length) {
    console.log('\nFailures:');
    for (const f of results.failed) console.log(`  - ${f.name}: ${f.err}`);
  }
  process.exit(results.failed.length ? 1 : 0);
}

run();
