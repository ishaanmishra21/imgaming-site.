const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

(async () => {
  const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], { stdio: 'ignore' });
  let browser;
  try {
    await delay(1200);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
    if (!response || !response.ok()) throw new Error('Homepage did not return HTTP 200');
    await page.waitForSelector('.game-card');
    const cards = await page.locator('.game-card:visible').count();
    if (cards !== 7) throw new Error('Expected 7 visible game cards, found ' + cards);
    const gullyLink = page.locator('.game-card[data-name="gully masti"] a.play-btn');
    if (await gullyLink.getAttribute('href') !== 'https://tulxwekjblguactwbopq.supabase.co/functions/v1/imgaming-public-site/gully-masti.html') {
      throw new Error('Gully Masti preview link is missing or incorrect');
    }
    await page.locator('#gameSearch').fill('Gully Masti');
    if (await page.locator('.game-card:visible').count() !== 1) throw new Error('Game search did not filter to Gully Masti');
    await page.locator('#gameSearch').fill('no-such-game');
    if (!(await page.locator('#noGames').isVisible())) throw new Error('Empty-search message did not appear');
    await page.locator('#gameSearch').fill('');
    await page.locator('[data-filter="puzzle"]').click();
    if (await page.locator('.game-card:visible').count() !== 2) throw new Error('Puzzle filter should show two games');
    await page.setViewportSize({ width: 390, height: 844 });
    if (!(await page.locator('header nav a').first().isVisible())) throw new Error('Mobile navigation link is not visible');
    if (errors.length) throw new Error('Browser JavaScript errors: ' + errors.join(' | '));
    console.log('PASS: homepage, 7 game cards, Gully Masti link, search, empty state, genre filter, mobile navigation, no page errors');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exit(1); });
